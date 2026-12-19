import {
  mergeMeshes,
  rotateMeshEulerXYZ,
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
  SHELF_DEFAULT_PARAMETERS,
  SHELF_GENERATOR_ID,
  SHELF_GENERATOR_VERSION,
  type ShelfParameters,
} from '../../../model/families/furniture/shelf';
import {
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
  buildTurnedKnobMesh,
  buildVerticalFrameMesh,
} from '../../shared/detail-primitives';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import {
  buildTaperedChromeConeFootMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildRivetedCornerBracketsMesh,
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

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
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const builder = createAssemblyBuilder();
  const metrics = computeShelfLayoutMetrics(p);

  const halfW = p.widthMeters * 0.5;
  const halfD = p.depthMeters * 0.5;
  const t = p.panelThicknessMeters;
  const uprightT = metrics.uprightThicknessMeters;
  const backThick = p.hasBackPanel ? Math.min(0.01, t * 0.4) : 0;
  const bevel = lod === 0 ? Math.min(0.004, t * 0.16) : lod === 1 ? Math.min(0.002, t * 0.1) : 0;

  const isRetroFuturist = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const frameOverride = resolveDesignSlotOverride(recipe, 'frame');
  const backingOverride = resolveDesignSlotOverride(recipe, 'backing');
  const hardwareOverride = resolveDesignSlotOverride(recipe, 'hardware');
  const panelOverride = resolveDesignSlotOverride(recipe, 'panel');

  const frameRng = createComponentRng(recipe.seed, SHELF_GENERATOR_ID, SHELF_GENERATOR_VERSION, 'shelf.frame');
  const rawFrameMat = buildMaterialSpec(
    p.frameMaterial,
    p.frameColor,
    p.frameStyle === 'industrial' ? Math.max(0.24, p.panelRoughness - 0.12) : p.panelRoughness,
    p.frameStyle === 'industrial' ? Math.max(0.5, p.frameMetalness) : p.frameMetalness,
    p,
    'vertical',
    frameRng.nextInt(1, 9999),
  );
  const frameMat = harmonizeSteampunkMaterial(
    designStyle,
    p.frameStyle === 'industrial' ? 'cast-iron' : 'mahogany-wood',
    harmonizeRetroFuturistMaterial(
      designStyle,
      p.frameStyle === 'industrial' ? 'chrome-trim' : 'cream-shell',
      rawFrameMat,
      {
        defaultBaseColor: SHELF_DEFAULT_PARAMETERS.frameColor,
        defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
        ...(isSteampunk ? {} : { condition, ...(frameOverride ? { slotOverride: frameOverride } : {}) }),
      },
    ),
    isSteampunk
      ? {
          defaultBaseColor: SHELF_DEFAULT_PARAMETERS.frameColor,
          defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
          condition,
          ...(frameOverride ? { slotOverride: frameOverride } : {}),
        }
      : undefined,
  );

  const rawBackingMat = buildMaterialSpec(
    p.backingMaterial,
    p.backingColor,
    p.panelRoughness + 0.06,
    0,
    p,
    'vertical',
    frameRng.nextInt(1, 9999),
  );
  const backingMat = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawBackingMat, {
      defaultBaseColor: SHELF_DEFAULT_PARAMETERS.backingColor,
      defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? {} : { condition, ...(backingOverride ? { slotOverride: backingOverride } : {}) }),
    }),
    isSteampunk
      ? {
          defaultBaseColor: SHELF_DEFAULT_PARAMETERS.backingColor,
          defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
          condition,
          ...(backingOverride ? { slotOverride: backingOverride } : {}),
        }
      : undefined,
  );

  const hwDesc = getMaterialPresetDescriptor(p.hardwareMaterial);
  const rawHardwareMat = buildMaterialSpec(
    p.hardwareMaterial,
    p.hardwareColor,
    hwDesc.defaultRoughness,
    hwDesc.defaultMetalness,
    p,
    'horizontal',
    frameRng.nextInt(1, 9999),
  );
  const hardwareMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardwareMat, {
      defaultBaseColor: SHELF_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? {} : { condition, ...(hardwareOverride ? { slotOverride: hardwareOverride } : {}) }),
    }),
    isSteampunk
      ? {
          defaultBaseColor: SHELF_DEFAULT_PARAMETERS.hardwareColor,
          defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
          condition,
          ...(hardwareOverride ? { slotOverride: hardwareOverride } : {}),
        }
      : undefined,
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
    const leftX = uprightCentersX[0] ?? -halfW + uprightT * 0.5;
    const rightX = uprightCentersX[uprightCentersX.length - 1] ?? halfW - uprightT * 0.5;
    const useRetroFeet = isRetroFuturist && p.baseClearanceMeters >= 0.04;
    const useSteampunkFeet = isSteampunk && p.baseClearanceMeters >= 0.04;
    const useRaisedFeet = useRetroFeet || useSteampunkFeet;
    const sideBottomY = useRaisedFeet ? p.baseClearanceMeters : 0;
    const sideHeight = p.heightMeters - sideBottomY;

    builder.addPart({
      partId: 'side-left',
      parentId: null,
      label: 'Left Side Panel',
      materialSlot: 'frame',
      material: frameMat,
      mesh: buildBox(uprightT, sideHeight, p.depthMeters, leftX, sideBottomY, 0, bevel, lod, style),
    });
    builder.addPart({
      partId: 'side-right',
      parentId: null,
      label: 'Right Side Panel',
      materialSlot: 'frame',
      material: frameMat,
      mesh: buildBox(uprightT, sideHeight, p.depthMeters, rightX, sideBottomY, 0, bevel, lod, style),
    });

    // Architectural frieze trim & subtle recessed side panel frames at LOD0
    if (lod === 0 && sideHeight >= 0.45 && p.depthMeters >= 0.22) {
      const trimMeshes: MeshData[] = [];
      const friezeH = Math.min(0.036, Math.max(0.018, t * 1.15));
      const friezeD = Math.min(0.012, t * 0.55);
      const innerSpanW = Math.max(0.04, p.widthMeters - uprightT * 2);
      const topShelfY = shelfBottomsY[shelfBottomsY.length - 1] ?? p.heightMeters - t;
      // Front under-crown frieze rail tucked flush beneath top shelf
      trimMeshes.push(
        buildBox(
          innerSpanW,
          friezeH,
          friezeD,
          0,
          Math.max(sideBottomY + t, topShelfY - friezeH),
          halfD - friezeD * 0.5 - 0.002,
          0.002,
          lod,
          style,
        ),
      );
      // Outer side wainscoting trim frames flush with panel edges (protrudes only 3mm)
      const frameH = sideHeight - 0.12;
      const frameD = p.depthMeters - 0.08;
      if (frameH > 0.24 && frameD > 0.14) {
        const sideFrame = buildVerticalFrameMesh({
          widthMeters: frameD,
          heightMeters: frameH,
          borderWidthMeters: Math.min(0.028, frameD * 0.14),
          depthMeters: 0.003,
          bevelMeters: 0.001,
          lod: 1,
          style,
        });
        const frameY = sideBottomY + sideHeight * 0.5;
        trimMeshes.push(
          translateMesh(rotateMeshEulerXYZ(sideFrame, 0, -Math.PI * 0.5, 0), -halfW, frameY, 0),
          translateMesh(rotateMeshEulerXYZ(sideFrame, 0, Math.PI * 0.5, 0), halfW, frameY, 0),
        );
      }
      builder.addPart({
        partId: 'shelf-architectural-trim',
        parentId: null,
        label: 'Frieze & Side Panel Trim',
        materialSlot: 'frame',
        material: frameMat,
        mesh: mergeMeshes(trimMeshes),
      });
    }

    if (useRetroFeet) {
      const footTopX = Math.max(0.06, halfW - uprightT * 1.3);
      const footBotX = Math.max(footTopX, halfW - uprightT * 0.65);
      const footZ = Math.max(0.05, halfD - Math.max(0.032, uprightT * 1.4));
      const footTopY = p.baseClearanceMeters + t * 0.25;
      const footTopR = Math.min(0.022, Math.max(0.012, uprightT * 0.65));
      const footBotR = footTopR * 0.45;
      builder.addPart({
        partId: 'shelf-feet',
        parentId: null,
        label: 'Space-Age Splayed Chrome Cone Feet',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes([
          buildTaperedChromeConeFootMesh({
            topPosition: [-footTopX, footTopY, footZ],
            bottomPosition: [-footBotX, 0, footZ + 0.01],
            topRadiusMeters: footTopR,
            bottomRadiusMeters: footBotR,
            lod,
            style,
          }),
          buildTaperedChromeConeFootMesh({
            topPosition: [footTopX, footTopY, footZ],
            bottomPosition: [footBotX, 0, footZ + 0.01],
            topRadiusMeters: footTopR,
            bottomRadiusMeters: footBotR,
            lod,
            style,
          }),
          buildTaperedChromeConeFootMesh({
            topPosition: [-footTopX, footTopY, -footZ],
            bottomPosition: [-footBotX, 0, -footZ - 0.01],
            topRadiusMeters: footTopR,
            bottomRadiusMeters: footBotR,
            lod,
            style,
          }),
          buildTaperedChromeConeFootMesh({
            topPosition: [footTopX, footTopY, -footZ],
            bottomPosition: [footBotX, 0, -footZ - 0.01],
            topRadiusMeters: footTopR,
            bottomRadiusMeters: footBotR,
            lod,
            style,
          }),
        ]),
      });
    } else if (useSteampunkFeet) {
      const footX = Math.max(0.06, halfW - uprightT * 1.4);
      const footZ = Math.max(0.05, halfD - Math.max(0.032, uprightT * 1.4));
      const footR = Math.min(0.026, Math.max(0.015, uprightT * 0.85));
      const singleFoot = buildTurnedVictorianFootMesh({
        topRadiusMeters: footR,
        bottomRadiusMeters: footR * 0.72,
        heightMeters: p.baseClearanceMeters + 0.004,
        yBottomMeters: 0,
        lod,
        style,
      });
      builder.addPart({
        partId: 'shelf-feet',
        parentId: null,
        label: 'Turned Victorian Brass Bun Feet',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes([
          translateMesh(singleFoot, -footX, 0, footZ),
          translateMesh(singleFoot, footX, 0, footZ),
          translateMesh(singleFoot, -footX, 0, -footZ),
          translateMesh(singleFoot, footX, 0, -footZ),
        ]),
      });
    } else if (p.baseClearanceMeters > 0.004) {
      // Recessed toe-kick plinth skirt when baseClearanceMeters > 0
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

    if (isRetroFuturist && lod < 2) {
      const bodyH = p.heightMeters - sideBottomY;
      if (isComponentInstanceEnabled(recipe, 'perimeter-trim', true)) {
        const trimW = Math.max(
          0.005,
          Math.min(0.025, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', Math.max(0.007, uprightT * 0.34))),
        );
        const trimD = Math.max(
          0.005,
          Math.min(0.025, readComponentParamNumber(recipe, 'perimeter-trim', 'depthMeters', 0.009)),
        );
        const trimProfile = readComponentParamString(recipe, 'perimeter-trim', 'profile', 'rounded') as 'flat' | 'rounded' | 'beveled';
        const crownInset = trimW * 0.85;
        const frontBezel = translateMesh(
          buildPerimeterTrimComponent({
            widthMeters: Math.max(0.06, p.widthMeters - crownInset),
            spanMeters: Math.max(0.06, bodyH - crownInset),
            trimThicknessMeters: trimW,
            trimDepthMeters: trimD,
            cornerRadiusMeters: Math.min(0.05, uprightT * 1.4),
            profile: trimProfile,
            orientation: 'xy',
            lod,
            style,
          }),
          0,
          sideBottomY + bodyH * 0.5,
          halfD - 0.004,
        );
        builder.addPart({
          partId: 'shelf-chrome-bezel',
          parentId: null,
          label: 'Space-Age Chrome Front Bezel',
          materialSlot: 'hardware',
          material: hardwareMat,
          mesh: frontBezel,
        });
      }

      if (p.depthMeters >= 0.22 && bodyH >= 0.45) {
        const podY = sideBottomY + bodyH * 0.74;
        const cluster = buildLightStripComponent({
          orientation: 'vertical',
          slotCount: 3,
          slotLengthMeters: Math.min(0.085, bodyH * 0.13),
          slotWidthMeters: 0.009,
          slotDepthMeters: 0.006,
          withChromeSurround: true,
          lod,
          style,
        });
        builder.addPart({
          partId: 'shelf-amber-recess',
          parentId: null,
          label: 'Space-Age Side Louver Pocket',
          materialSlot: 'recess',
          material: createRetroFuturistMaterial('dark-recess'),
          mesh: mergeMeshes([
            translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, -Math.PI * 0.5, 0), -halfW + 0.001, podY, 0),
            translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI * 0.5, 0), halfW - 0.001, podY, 0),
          ]),
        });
        builder.addPart({
          partId: 'shelf-amber-lights',
          parentId: null,
          label: 'Space-Age Side Amber Glow Louvers',
          materialSlot: 'amber',
          material: createRetroFuturistMaterial('amber-glow'),
          mesh: mergeMeshes([
            translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, -Math.PI * 0.5, 0), -halfW + 0.001, podY, 0),
            translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI * 0.5, 0), halfW - 0.001, podY, 0),
          ]),
        });
      }
    }

    if (isSteampunk && lod < 2) {
      const bodyH = p.heightMeters - sideBottomY;
      const brassParts: MeshData[] = [
        buildRivetedCornerBracketsMesh({
          widthMeters: p.widthMeters,
          heightMeters: bodyH,
          depthMeters: p.depthMeters,
          yBottomMeters: sideBottomY,
          bracketLengthMeters: Math.min(0.11, Math.min(p.widthMeters, bodyH) * 0.14),
          thicknessMeters: 0.005,
        }),
      ];
      if (isComponentInstanceEnabled(recipe, 'side-gears', true) && p.depthMeters >= 0.22 && bodyH >= 0.45) {
        const gearTeeth = Math.max(6, Math.min(48, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10))));
        const gearR = Math.min(0.09, Math.max(0.03, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', Math.min(0.075, p.depthMeters * 0.22))));
        const gearThick = Math.max(0.006, Math.min(0.025, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.01)));
        const smallR = gearR * 0.62;
        const gy = sideBottomY + bodyH * 0.72;
        const pairDist = (gearR + smallR) * 0.88;
        brassParts.push(
          translateMesh(
            buildGearComponent({
              outerRadiusMeters: gearR,
              thicknessMeters: gearThick,
              teethCount: gearTeeth,
              orientation: 'yz',
              lod,
              style,
            }),
            -halfW - 0.006,
            gy,
            pairDist * 0.35,
          ),
          translateMesh(
            buildGearComponent({
              outerRadiusMeters: smallR,
              thicknessMeters: gearThick * 0.9,
              teethCount: Math.max(6, Math.round(gearTeeth * 0.7)),
              orientation: 'yz',
              lod,
              style,
            }),
            -halfW - 0.007,
            gy + gearR * 0.48,
            -pairDist * 0.45,
          ),
        );
      }
      builder.addPart({
        partId: 'shelf-steampunk-brass',
        parentId: null,
        label: 'Victorian Brass Corner Brackets & Clockwork Gears',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(brassParts),
      });

      if (bodyH >= 0.45) {
        const pipeX = halfW + 0.015;
        builder.addPart({
          partId: 'shelf-steampunk-pipe',
          parentId: null,
          label: 'Burnished Copper Side Steam Pipe',
          materialSlot: 'copper',
          material: createSteampunkMaterial('burnished-copper'),
          mesh: buildTubeComponent({
            points: [
              [halfW - 0.002, sideBottomY + bodyH * 0.14, 0],
              [pipeX, sideBottomY + bodyH * 0.14, 0],
              [pipeX, sideBottomY + bodyH * 0.86, 0],
              [halfW - 0.002, sideBottomY + bodyH * 0.86, 0],
            ],
            pipeRadiusMeters: 0.009,
            addEndCollars: true,
            lod,
            style,
          }),
        });
      }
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

      // Floor leveling pads at Y=0 (chamfered leveling glides at LOD0)
      const padW = postSec * 1.25;
      if (lod === 0) {
        const glide = buildLevelingGlideMesh({
          radiusMeters: padW * 0.54,
          heightMeters: footPadH,
          lod: 1,
          style,
        });
        hardwareMeshes.push(
          translateMesh(glide, cx, 0, postFrontZ),
          translateMesh(glide, cx, 0, postRearZ),
        );
      } else {
        hardwareMeshes.push(buildBox(padW, footPadH, padW, cx, 0, postFrontZ, 0, lod, style));
        hardwareMeshes.push(buildBox(padW, footPadH, padW, cx, 0, postRearZ, 0, lod, style));
      }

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

    // Corner gusset plates with domed bolt heads at LOD0
    if (lod === 0) {
      const gussetS = Math.min(0.055, metrics.verticalGapMeters * 0.3);
      const gussetT = 0.005;
      const yTopUnder = (shelfBottomsY[shelfBottomsY.length - 1] ?? p.heightMeters - t) - gussetS * 0.5;
      const boltHead = buildDomedButtonMesh({
        radiusMeters: 0.004,
        thicknessMeters: 0.003,
        axis: 'z',
        lod: 1,
        style,
      });
      for (let c = 0; c <= p.columnCount; c += 1) {
        const cx = uprightCentersX[c] ?? 0;
        const dir = c === p.columnCount ? -1 : 1;
        const gx = cx + dir * (postSec * 0.5 + gussetS * 0.4);
        const gz = postFrontZ - postSec * 0.25;
        hardwareMeshes.push(
          buildBox(
            gussetS,
            gussetS * 0.65,
            gussetT,
            gx,
            yTopUnder,
            gz,
            0.001,
            lod,
            style,
          ),
          translateMesh(boltHead, gx, yTopUnder + gussetS * 0.32, gz + gussetT * 0.5),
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

    if (isSteampunk && lod < 2) {
      if (isComponentInstanceEnabled(recipe, 'side-gears', true)) {
        const gearTeeth = Math.max(6, Math.min(48, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10))));
        const gearR = Math.min(0.085, Math.max(0.03, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', Math.min(0.068, Math.max(0.036, p.depthMeters * 0.19)))));
        const gearThick = Math.max(0.006, Math.min(0.025, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.01)));
        const gy = p.heightMeters * 0.72;
        hardwareMeshes.push(
          translateMesh(
            buildGearComponent({
              outerRadiusMeters: gearR,
              thicknessMeters: gearThick,
              teethCount: gearTeeth,
              orientation: 'yz',
              lod,
              style,
            }),
            -halfW - 0.006,
            gy,
            0,
          ),
          translateMesh(
            buildGearComponent({
              outerRadiusMeters: gearR * 0.64,
              thicknessMeters: gearThick * 0.9,
              teethCount: Math.max(6, Math.round(gearTeeth * 0.7)),
              orientation: 'yz',
              lod,
              style,
            }),
            -halfW - 0.007,
            gy + gearR * 0.52,
            gearR * 0.72,
          ),
        );
      }
      builder.addPart({
        partId: 'shelf-steampunk-pipe',
        parentId: 'industrial-frame',
        label: 'Burnished Copper Side Steam Pipe',
        materialSlot: 'copper',
        material: createSteampunkMaterial('burnished-copper'),
        mesh: buildTubeComponent({
          points: [
            [halfW - 0.002, p.baseClearanceMeters + 0.08, 0],
            [halfW + 0.016, p.baseClearanceMeters + 0.08, 0],
            [halfW + 0.016, p.heightMeters - 0.1, 0],
            [halfW - 0.002, p.heightMeters - 0.1, 0],
          ],
          pipeRadiusMeters: 0.009,
          addEndCollars: true,
          lod,
          style,
        }),
      });
    }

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
    const rawShelfMat = buildMaterialSpec(
      p.panelMaterial,
      p.panelColor,
      p.panelRoughness,
      p.panelMaterial.startsWith('metal-') ? Math.max(0.4, p.frameMetalness) : 0,
      p,
      'horizontal',
      shelfRng.nextInt(1, 9999),
    );
    const isTop = i === p.shelfCount - 1;
    const isBottom = i === 0;
    const shelfMat = harmonizeSteampunkMaterial(
      designStyle,
      'mahogany-wood',
      harmonizeRetroFuturistMaterial(
        designStyle,
        p.frameStyle === 'industrial' && (isTop || isBottom) ? 'orange-accent' : 'cream-shell',
        rawShelfMat,
        {
          defaultBaseColor: SHELF_DEFAULT_PARAMETERS.panelColor,
          defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
          defaultRoughness: SHELF_DEFAULT_PARAMETERS.panelRoughness,
          ...(isSteampunk ? {} : { condition, ...(panelOverride ? { slotOverride: panelOverride } : {}) }),
        },
      ),
      isSteampunk
        ? {
            defaultBaseColor: SHELF_DEFAULT_PARAMETERS.panelColor,
            defaultWear: SHELF_DEFAULT_PARAMETERS.wearRatio,
            defaultRoughness: SHELF_DEFAULT_PARAMETERS.panelRoughness,
            condition,
            ...(panelOverride ? { slotOverride: panelOverride } : {}),
          }
        : undefined,
    );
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

  // Turned cylindrical shelf support pins at LOD0 on panel style
  if (p.frameStyle === 'panel' && lod === 0 && p.shelfCount > 2) {
    const pinMeshes: MeshData[] = [];
    const pinR = 0.0042;
    const pinL = 0.012;
    const pinZOffsets = [shelfZMin + 0.045, shelfZMax - 0.045];
    const leftPin = buildTurnedKnobMesh({
      radiusMeters: pinR,
      lengthMeters: pinL,
      axis: 'x',
      lod: 1,
      style,
    });
    const rightPin = buildTurnedKnobMesh({
      radiusMeters: pinR,
      lengthMeters: pinL,
      axis: '-x',
      lod: 1,
      style,
    });
    for (let i = 1; i < p.shelfCount - 1; i += 1) {
      const pinY = (shelfBottomsY[i] ?? 0) - pinR * 0.85;
      for (let c = 0; c < p.columnCount; c += 1) {
        const xL = (uprightCentersX[c] ?? -halfW) + uprightT * 0.5;
        const xR = (uprightCentersX[c + 1] ?? halfW) - uprightT * 0.5;
        for (const pz of pinZOffsets) {
          pinMeshes.push(
            translateMesh(leftPin, xL, pinY, pz),
            translateMesh(rightPin, xR, pinY, pz),
          );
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
