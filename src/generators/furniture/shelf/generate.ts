import {
  mergeMeshes,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { createComponentRng } from '../../../core/random/prng';
import {
  getMaterialPresetDescriptor,
  type ArtisticStyleId,
  type AssetLod,
  type AssetRecipe,
  type AssetResult,
  type Diagnostic,
  type MaterialPresetId,
  type MeshData,
  type PartMaterialSpec,
  type VectorTuple,
} from '../../../model/assets/contract';
import {
  computeShelfLayoutMetrics,
  SHELF_GENERATOR_ID,
  SHELF_GENERATOR_VERSION,
  type ShelfParameters,
} from '../../../model/families/furniture/shelf';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildBox(
  w: number,
  h: number,
  d: number,
  cx: number,
  yBottom: number,
  cz: number,
  bevel: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const effectiveStyle: ArtisticStyleId = lod === 2 ? 'realistic-pbr' : style;
  const raw = buildExtrudedPanelMesh({
    widthMeters: Math.max(0.002, w),
    depthMeters: Math.max(0.002, d),
    thicknessMeters: Math.max(0.002, h),
    shape: 'rectangle',
    bevelMeters: lod === 2 ? 0 : Math.min(bevel, Math.min(w, h, d) * 0.2),
    lod,
    style: effectiveStyle,
    yBottomMeters: 0,
  });
  return translateMesh(raw, cx, yBottom, cz);
}

function buildMaterialSpec(
  preset: MaterialPresetId,
  baseColor: string,
  roughness: number,
  metalness: number,
  p: ShelfParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
): PartMaterialSpec {
  const desc = getMaterialPresetDescriptor(preset);
  const isMetal = desc.category === 'metal' || preset === 'fantasy-ornate';
  return {
    preset,
    baseColor,
    roughness: clamp(roughness, 0.1, 0.96),
    metalness: isMetal ? clamp(metalness, 0, 1) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: preset === 'metal-oxidized' ? clamp(p.wearRatio * 0.65, 0, 0.7) : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection,
    tintSeed,
  };
}

function buildNichePolygon(
  xMin: number,
  xMax: number,
  zMin: number,
  zMax: number,
  y: number,
): readonly VectorTuple[] {
  return [
    [xMin, y, zMin],
    [xMax, y, zMin],
    [xMax, y, zMax],
    [xMin, y, zMax],
  ];
}

export function generateShelfAsset(
  recipe: AssetRecipe<ShelfParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<ShelfParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.style;
  const builder = createAssemblyBuilder();
  const metrics = computeShelfLayoutMetrics(p);

  const halfW = p.widthMeters * 0.5;
  const halfD = p.depthMeters * 0.5;
  const t = p.panelThicknessMeters;
  const uprightT = metrics.uprightThicknessMeters;
  const backThick = p.hasBackPanel ? Math.min(0.01, t * 0.4) : 0;
  const bevel = lod === 0 ? Math.min(0.004, t * 0.16) : lod === 1 ? Math.min(0.002, t * 0.1) : 0;

  const frameRng = createComponentRng(recipe.seed, SHELF_GENERATOR_ID, SHELF_GENERATOR_VERSION, 'shelf.frame');
  const frameMat = buildMaterialSpec(
    p.frameMaterial,
    p.frameColor,
    p.frameStyle === 'industrial' ? Math.max(0.24, p.panelRoughness - 0.12) : p.panelRoughness,
    p.frameStyle === 'industrial' ? Math.max(0.5, p.frameMetalness) : p.frameMetalness,
    p,
    'vertical',
    frameRng.nextInt(1, 9999),
  );

  const backingMat = buildMaterialSpec(
    p.backingMaterial,
    p.backingColor,
    p.panelRoughness + 0.06,
    0,
    p,
    'vertical',
    frameRng.nextInt(1, 9999),
  );

  const hwDesc = getMaterialPresetDescriptor(p.hardwareMaterial);
  const hardwareMat = buildMaterialSpec(
    p.hardwareMaterial,
    p.hardwareColor,
    hwDesc.defaultRoughness,
    hwDesc.defaultMetalness,
    p,
    'horizontal',
    frameRng.nextInt(1, 9999),
  );

  // Compute upright X centers (columnCount + 1 verticals spanning -halfW..+halfW)
  const uprightCentersX: number[] = [];
  for (let c = 0; c <= p.columnCount; c += 1) {
    const x = -halfW + uprightT * 0.5 + c * (metrics.nicheWidthMeters + uprightT);
    uprightCentersX.push(x);
  }

  // Compute shelf bottom Y positions (shelfCount levels, index 0 = base shelf, index N-1 = top shelf)
  const shelfBottomsY: number[] = [];
  for (let i = 0; i < p.shelfCount; i += 1) {
    const y = p.baseClearanceMeters + i * (t + metrics.verticalGapMeters);
    shelfBottomsY.push(y);
  }

  const shelfDepth = p.depthMeters - backThick;
  const shelfCenterZ = backThick * 0.5;
  const shelfZMin = -halfD + backThick;
  const shelfZMax = halfD;

  if (p.frameStyle === 'panel') {
    // Solid side panels running full height from Y=0 to heightMeters (flush sides)
    const leftX = uprightCentersX[0] ?? -halfW + uprightT * 0.5;
    const rightX = uprightCentersX[uprightCentersX.length - 1] ?? halfW - uprightT * 0.5;

    builder.addPart({
      partId: 'side-left',
      parentId: null,
      label: 'Left Side Panel',
      materialSlot: 'frame',
      material: frameMat,
      mesh: buildBox(uprightT, p.heightMeters, p.depthMeters, leftX, 0, 0, bevel, lod, style),
    });
    builder.addPart({
      partId: 'side-right',
      parentId: null,
      label: 'Right Side Panel',
      materialSlot: 'frame',
      material: frameMat,
      mesh: buildBox(uprightT, p.heightMeters, p.depthMeters, rightX, 0, 0, bevel, lod, style),
    });

    // Recessed toe-kick plinth skirt when baseClearanceMeters > 0
    if (p.baseClearanceMeters > 0.004) {
      const innerSpanW = p.widthMeters - uprightT * 2;
      const kickThick = Math.min(t, 0.022);
      const kickInsetZ = Math.min(0.04, p.depthMeters * 0.14);
      const plinthMeshes: MeshData[] = [
        buildBox(
          innerSpanW,
          p.baseClearanceMeters,
          kickThick,
          0,
          0,
          halfD - kickInsetZ - kickThick * 0.5,
          0,
          lod,
          style,
        ),
        buildBox(
          innerSpanW,
          p.baseClearanceMeters,
          kickThick,
          0,
          0,
          -halfD + kickThick * 0.5,
          0,
          lod,
          style,
        ),
      ];
      builder.addPart({
        partId: 'base-plinth',
        parentId: null,
        label: 'Recessed Base Plinth',
        materialSlot: 'frame',
        material: frameMat,
        mesh: mergeMeshes(plinthMeshes),
      });
    }

    // Internal vertical column dividers (between bottom shelf top and top shelf bottom)
    const divBottomY = p.baseClearanceMeters + t;
    const divHeight = Math.max(0.02, p.heightMeters - t - divBottomY);
    for (let c = 1; c < p.columnCount; c += 1) {
      const cx = uprightCentersX[c] ?? 0;
      builder.addPart({
        partId: `divider-${c}`,
        parentId: null,
        label: `Column Divider ${c}`,
        materialSlot: 'frame',
        material: frameMat,
        mesh: buildBox(uprightT, divHeight, shelfDepth - 0.004, cx, divBottomY, shelfCenterZ, bevel * 0.7, lod, style),
      });
    }
  } else {
    // Industrial open steel frame: front & rear vertical posts at each upright X, horizontal cross-bars, leveling feet & optional X-brace
    const postSec = uprightT;
    const postFrontZ = halfD - postSec * 0.5;
    const postRearZ = -halfD + postSec * 0.5;
    const footPadH = Math.min(0.012, Math.max(0.006, p.baseClearanceMeters * 0.25));
    const frameMeshes: MeshData[] = [];
    const hardwareMeshes: MeshData[] = [];

    for (let c = 0; c <= p.columnCount; c += 1) {
      const cx = uprightCentersX[c] ?? 0;
      // Front and rear steel upright tubes rising from leveling feet flush to p.heightMeters
      const postH = Math.max(0.05, p.heightMeters - footPadH);
      frameMeshes.push(buildBox(postSec, postH, postSec, cx, footPadH, postFrontZ, bevel * 0.5, lod, style));
      frameMeshes.push(buildBox(postSec, postH, postSec, cx, footPadH, postRearZ, bevel * 0.5, lod, style));

      // Floor leveling pads at Y=0
      const padW = postSec * 1.25;
      hardwareMeshes.push(buildBox(padW, footPadH, padW, cx, 0, postFrontZ, 0, lod, style));
      hardwareMeshes.push(buildBox(padW, footPadH, padW, cx, 0, postRearZ, 0, lod, style));

      // Horizontal side tie-bars under every shelf level
      const tieSpanZ = Math.max(0.02, p.depthMeters - postSec * 2);
      const tieH = Math.min(0.022, postSec * 0.8);
      const tieW = postSec * 0.78;
      for (const yShelf of shelfBottomsY) {
        const tieY = Math.max(footPadH, yShelf - tieH * 0.45);
        frameMeshes.push(buildBox(tieW, tieH, tieSpanZ, cx, tieY, 0, 0, lod, style));
      }
    }

    // Rear X-braces per column when open back (LOD0 and LOD1)
    if (!p.hasBackPanel && lod <= 1) {
      const braceR = Math.max(0.005, postSec * 0.2);
      const yLow = p.baseClearanceMeters + t;
      const yHigh = p.heightMeters - t;
      const zBrace = postRearZ;
      for (let c = 0; c < p.columnCount; c += 1) {
        const xL = (uprightCentersX[c] ?? -halfW) + postSec * 0.3;
        const xR = (uprightCentersX[c + 1] ?? halfW) - postSec * 0.3;
        hardwareMeshes.push(
          buildStrutMesh({
            start: [xL, yLow, zBrace],
            end: [xR, yHigh, zBrace],
            widthMeters: braceR * 2,
            isRound: true,
            lod,
            style,
          }),
          buildStrutMesh({
            start: [xR, yLow, zBrace],
            end: [xL, yHigh, zBrace],
            widthMeters: braceR * 2,
            isRound: true,
            lod,
            style,
          }),
        );
      }
    }

    // Corner gusset plates at LOD0
    if (lod === 0) {
      const gussetS = Math.min(0.055, metrics.verticalGapMeters * 0.3);
      const gussetT = 0.005;
      const yTopUnder = (shelfBottomsY[shelfBottomsY.length - 1] ?? p.heightMeters - t) - gussetS * 0.5;
      for (let c = 0; c <= p.columnCount; c += 1) {
        const cx = uprightCentersX[c] ?? 0;
        const dir = c === p.columnCount ? -1 : 1;
        hardwareMeshes.push(
          buildBox(
            gussetS,
            gussetS * 0.65,
            gussetT,
            cx + dir * (postSec * 0.5 + gussetS * 0.4),
            yTopUnder,
            postFrontZ - postSec * 0.25,
            0,
            lod,
            style,
          ),
        );
      }
    }

    builder.addPart({
      partId: 'industrial-frame',
      parentId: null,
      label: 'Industrial Upright Frame',
      materialSlot: 'frame',
      material: frameMat,
      mesh: mergeMeshes(frameMeshes),
    });

    if (hardwareMeshes.length > 0) {
      builder.addPart({
        partId: 'frame-hardware',
        parentId: 'industrial-frame',
        label: 'Braces & Leveling Feet',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(hardwareMeshes),
      });
    }
  }

  // Horizontal shelves by semantic level index (shelf-0 .. shelf-(N-1))
  const shelfSpanW = p.widthMeters - uprightT * 2;
  for (let i = 0; i < p.shelfCount; i += 1) {
    const yBottom = shelfBottomsY[i] ?? 0;
    const shelfRng = createComponentRng(
      recipe.seed,
      SHELF_GENERATOR_ID,
      SHELF_GENERATOR_VERSION,
      `shelf-${i}.finish`,
    );
    const shelfMat = buildMaterialSpec(
      p.panelMaterial,
      p.panelColor,
      p.panelRoughness,
      p.panelMaterial.startsWith('metal-') ? Math.max(0.4, p.frameMetalness) : 0,
      p,
      'horizontal',
      shelfRng.nextInt(1, 9999),
    );

    // Top shelf on industrial frames spans cleanly between uprights; on panel frames sits flush between side panels
    const isTop = i === p.shelfCount - 1;
    const isBottom = i === 0;
    const sDepth = p.frameStyle === 'industrial' ? shelfDepth - uprightT * 0.25 : shelfDepth;
    const sCenterZ = p.frameStyle === 'industrial' ? shelfCenterZ : shelfCenterZ;

    let shelfMesh: MeshData;
    const splitByColumns =
      p.columnCount > 1 &&
      (p.frameStyle === 'industrial' || (p.frameStyle === 'panel' && !isTop && !isBottom));
    if (splitByColumns) {
      // Split shelves cleanly per column so they never cross internal vertical dividers or intermediate uprights
      const bayMeshes: MeshData[] = [];
      for (let c = 0; c < p.columnCount; c += 1) {
        const xL = (uprightCentersX[c] ?? 0) + uprightT * 0.5;
        const xR = (uprightCentersX[c + 1] ?? 0) - uprightT * 0.5;
        const bayW = Math.max(0.02, xR - xL);
        bayMeshes.push(buildBox(bayW, t, sDepth, (xL + xR) * 0.5, yBottom, sCenterZ, bevel, lod, style));
      }
      shelfMesh = mergeMeshes(bayMeshes);
    } else {
      shelfMesh = buildBox(shelfSpanW, t, sDepth, 0, yBottom, sCenterZ, bevel, lod, style);
    }

    builder.addPart({
      partId: `shelf-${i}`,
      parentId: null,
      label: isBottom ? 'Base Shelf' : isTop ? 'Top Shelf' : `Shelf Level ${i}`,
      materialSlot: 'panel',
      material: shelfMat,
      mesh: shelfMesh,
    });

    // Register local support surface per column niche
    const supportY = yBottom + t;
    if (isTop) {
      builder.addSupportSurface({
        id: 'top',
        polygon: buildNichePolygon(-halfW, halfW, -halfD, halfD, supportY),
        normal: [0, 1, 0],
        elevationMeters: supportY,
      });
    } else {
      for (let c = 0; c < p.columnCount; c += 1) {
        const xL = (uprightCentersX[c] ?? -halfW) + uprightT * 0.5;
        const xR = (uprightCentersX[c + 1] ?? halfW) - uprightT * 0.5;
        builder.addSupportSurface({
          id: `shelf-${i}-column-${c}`,
          polygon: buildNichePolygon(xL, xR, shelfZMin, shelfZMax, supportY),
          normal: [0, 1, 0],
          elevationMeters: supportY,
        });
      }
    }
  }

  // Optional recessed rear backing panel
  if (p.hasBackPanel) {
    const backBottomY = p.baseClearanceMeters;
    const backH = Math.max(0.05, p.heightMeters - backBottomY);
    const backW = p.widthMeters - uprightT * 1.9;
    const backZ = -halfD + backThick * 0.5;
    builder.addPart({
      partId: 'backing',
      parentId: null,
      label: 'Rear Backing Panel',
      materialSlot: 'backing',
      material: backingMat,
      mesh: buildBox(backW, backH, backThick, 0, backBottomY, backZ, 0, lod, style),
    });
  }

  // Shelf support pins at LOD0 on panel style
  if (p.frameStyle === 'panel' && lod === 0 && p.shelfCount > 2) {
    const pinMeshes: MeshData[] = [];
    const pinR = 0.004;
    const pinL = 0.01;
    const pinZOffsets = [shelfZMin + 0.04, shelfZMax - 0.04];
    for (let i = 1; i < p.shelfCount - 1; i += 1) {
      const pinY = (shelfBottomsY[i] ?? 0) - pinR;
      for (let c = 0; c < p.columnCount; c += 1) {
        const xL = (uprightCentersX[c] ?? -halfW) + uprightT * 0.5 + pinL * 0.45;
        const xR = (uprightCentersX[c + 1] ?? halfW) - uprightT * 0.5 - pinL * 0.45;
        for (const pz of pinZOffsets) {
          pinMeshes.push(buildBox(pinL, pinR * 1.6, pinR * 1.6, xL, pinY, pz, 0, lod, style));
          pinMeshes.push(buildBox(pinL, pinR * 1.6, pinR * 1.6, xR, pinY, pz, 0, lod, style));
        }
      }
    }
    if (pinMeshes.length > 0) {
      builder.addPart({
        partId: 'shelf-pins',
        parentId: null,
        label: 'Shelf Support Pins',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(pinMeshes),
      });
    }
  }

  // Modular linear side connectors (left / right) + floor contacts
  builder.addConnector({
    id: 'linear-left',
    type: 'linear',
    position: [-halfW, p.heightMeters * 0.5, 0],
    rotation: [0, -Math.PI * 0.5, 0],
    normal: [-1, 0, 0],
    compatibleTags: ['shelf-module', 'linear-furniture'],
  });
  builder.addConnector({
    id: 'linear-right',
    type: 'linear',
    position: [halfW, p.heightMeters * 0.5, 0],
    rotation: [0, Math.PI * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['shelf-module', 'linear-furniture'],
  });
  builder.addConnector({
    id: 'wall-back',
    type: 'surface',
    position: [0, p.heightMeters * 0.5, -halfD],
    rotation: [0, Math.PI, 0],
    normal: [0, 0, -1],
    compatibleTags: ['wall-flush', 'interior-wall'],
  });

  builder.addGroundContact([-halfW + uprightT * 0.5, 0, -halfD + uprightT * 0.5]);
  builder.addGroundContact([halfW - uprightT * 0.5, 0, -halfD + uprightT * 0.5]);
  builder.addGroundContact([-halfW + uprightT * 0.5, 0, halfD - uprightT * 0.5]);
  builder.addGroundContact([halfW - uprightT * 0.5, 0, halfD - uprightT * 0.5]);

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
