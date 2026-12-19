import {
  degreesToRadians,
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
  computeCrateUsableWallHeight,
  CRATE_DEFAULT_PARAMETERS,
  CRATE_GENERATOR_ID,
  CRATE_GENERATOR_VERSION,
  type CrateParameters,
} from '../../../model/families/containers/crate';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildDomedButtonMesh } from '../../shared/detail-primitives';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildRectBoxMesh(
  width: number,
  height: number,
  depth: number,
  cx: number,
  yBottom: number,
  cz: number,
  bevelMeters: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  // At LOD2 use crisp faceted box geometry across all styles to stay under the 300-tri simple budget
  const effectiveStyle: ArtisticStyleId = lod === 2 ? 'realistic-pbr' : style;
  const raw = buildExtrudedPanelMesh({
    widthMeters: Math.max(0.002, width),
    depthMeters: Math.max(0.002, depth),
    thicknessMeters: Math.max(0.002, height),
    shape: 'rectangle',
    bevelMeters: lod === 2 ? 0 : bevelMeters,
    lod,
    style: effectiveStyle,
    yBottomMeters: 0,
  });
  return translateMesh(raw, cx, yBottom, cz);
}

function buildRectPolygon(
  halfW: number,
  halfD: number,
  yMeters: number,
): readonly VectorTuple[] {
  return [
    [-halfW, yMeters, -halfD],
    [halfW, yMeters, -halfD],
    [halfW, yMeters, halfD],
    [-halfW, yMeters, halfD],
  ];
}

function buildMaterialSpec(
  preset: MaterialPresetId,
  baseColor: string,
  roughness: number,
  metalness: number,
  p: CrateParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
  wearOverride?: number,
): PartMaterialSpec {
  const desc = getMaterialPresetDescriptor(preset);
  const finishAdjust =
    p.finish === 'gloss' ? -0.22 : p.finish === 'satin' ? -0.08 : p.finish === 'raw' ? 0.08 : 0.02;
  return {
    preset,
    baseColor,
    roughness: clamp(roughness + finishAdjust, 0.08, 0.96),
    metalness: clamp(metalness, 0, 1),
    textureScale: p.textureScale,
    wear: wearOverride ?? p.wearRatio,
    rust: desc.category === 'metal' ? clamp(p.wearRatio * 0.45, 0, 0.6) : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection,
    tintSeed,
  };
}

function buildWoodWallSlats(
  isFrontBack: boolean,
  spanMeters: number,
  thicknessMeters: number,
  wallYBottom: number,
  usableWallH: number,
  slatCount: number,
  slatGapMeters: number,
  posX: number,
  posZ: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  // At LOD2 collapse slats into a single clean box panel while preserving exact bounds & hollow cavity.
  if (lod === 2) {
    return buildRectBoxMesh(
      isFrontBack ? spanMeters : thicknessMeters,
      usableWallH,
      isFrontBack ? thicknessMeters : spanMeters,
      posX,
      wallYBottom,
      posZ,
      0,
      lod,
      style,
    );
  }

  const effectiveSlats = style === 'retro-ps1' ? Math.min(slatCount, 3) : slatCount;
  const totalGaps = Math.max(0, effectiveSlats - 1) * slatGapMeters;
  const slatH = Math.max(0.008, (usableWallH - totalGaps) / Math.max(1, effectiveSlats));
  const slatBevel =
    style === 'retro-ps1' || lod >= 1
      ? 0
      : Math.min(0.002, thicknessMeters * 0.12, slatH * 0.1);

  const meshes: MeshData[] = [];
  for (let i = 0; i < effectiveSlats; i += 1) {
    const y0 = wallYBottom + i * (slatH + slatGapMeters);
    meshes.push(
      buildRectBoxMesh(
        isFrontBack ? spanMeters : thicknessMeters,
        slatH,
        isFrontBack ? thicknessMeters : spanMeters,
        posX,
        y0,
        posZ,
        slatBevel,
        lod,
        style,
      ),
    );
  }
  return mergeMeshes(meshes);
}

function buildPlasticSideWallWithHandhold(
  sideSign: -1 | 1,
  innerD: number,
  wallT: number,
  halfW: number,
  wallYBottom: number,
  usableWallH: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const posX = sideSign * (halfW - wallT * 0.5);
  const bevel = style === 'retro-ps1' || lod === 2 ? 0 : Math.min(0.002, wallT * 0.15);

  // At LOD2 or very short crates, use a clean continuous side wall
  if (lod === 2 || usableWallH < 0.14 || innerD < 0.18) {
    return buildRectBoxMesh(wallT, usableWallH, innerD, posX, wallYBottom, 0, bevel, lod, style);
  }

  // Sculpt a genuine recessed through-cutout ergonomic handhold cleanly below the top stacking collar rim
  const rimReserve = clamp(usableWallH * 0.13, 0.016, 0.032);
  const holeW = clamp(innerD * 0.36, 0.075, 0.135);
  const holeH = clamp(usableWallH * 0.17, 0.026, 0.042);
  const topBarH = rimReserve + clamp(usableWallH * 0.06, 0.01, 0.018);
  const holeTopY = wallYBottom + usableWallH - topBarH;
  const holeBotY = holeTopY - holeH;
  const lowerH = Math.max(0.01, holeBotY - wallYBottom);
  const sideWingD = Math.max(0.015, (innerD - holeW) * 0.5);

  const pieces: MeshData[] = [
    // Lower solid wall below handhold cutout
    buildRectBoxMesh(wallT, lowerH, innerD, posX, wallYBottom, 0, bevel, lod, style),
    // Upper grip bar above handhold cutout
    buildRectBoxMesh(wallT, topBarH, innerD, posX, holeTopY, 0, bevel, lod, style),
    // Left and right flanking piers around cutout
    buildRectBoxMesh(wallT, holeH, sideWingD, posX, holeBotY, -(holeW * 0.5 + sideWingD * 0.5), bevel, lod, style),
    buildRectBoxMesh(wallT, holeH, sideWingD, posX, holeBotY, holeW * 0.5 + sideWingD * 0.5, bevel, lod, style),
  ];

  // Subtle molded handhold lower reinforcement lip cleanly framing the cutout at LOD0
  if (lod === 0 && style !== 'retro-ps1') {
    const lipOut = Math.min(wallT * 0.42, 0.006);
    const lipH = 0.007;
    const lipX = sideSign * (halfW + lipOut * 0.5);
    pieces.push(
      buildRectBoxMesh(lipOut, lipH, holeW + 0.016, lipX, holeBotY - lipH, 0, 0, lod, style),
    );
  }

  return mergeMeshes(pieces);
}

function pivotLidAroundRearHinge(
  localLidMesh: MeshData,
  hingeY: number,
  hingeZ: number,
  lidAngleDegrees: number,
): MeshData {
  // Local mesh must be positioned with rear hinge at (0, 0, 0) and lid extending along +Z (0 .. depth)
  const rx = -degreesToRadians(lidAngleDegrees);
  const rotated = Math.abs(rx) > 1e-5 ? rotateMeshEulerXYZ(localLidMesh, rx, 0, 0) : localLidMesh;
  return translateMesh(rotated, 0, hingeY, hingeZ);
}

export function generateCrateAsset(
  recipe: AssetRecipe<CrateParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<CrateParameters> {
  const startTime = typeof performance !== 'undefined' ? performance.now() : 0;
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const assembly = createAssemblyBuilder();

  const bodyRng = createComponentRng(
    recipe.seed,
    CRATE_GENERATOR_ID,
    CRATE_GENERATOR_VERSION,
    'crate.body',
  );
  const trimRng = createComponentRng(
    recipe.seed,
    CRATE_GENERATOR_ID,
    CRATE_GENERATOR_VERSION,
    'crate.trim',
  );
  const hardwareRng = createComponentRng(
    recipe.seed,
    CRATE_GENERATOR_ID,
    CRATE_GENERATOR_VERSION,
    'crate.hardware',
  );

  const halfW = p.widthMeters * 0.5;
  const halfD = p.depthMeters * 0.5;
  const wallT = p.wallThicknessMeters;
  const innerW = Math.max(0.02, p.widthMeters - wallT * 2);
  const innerD = Math.max(0.02, p.depthMeters - wallT * 2);

  const lidT = p.lidStyle === 'open' ? 0 : Math.min(wallT, p.heightMeters * 0.2);
  const wallYBottom = wallT;
  const usableWallH = computeCrateUsableWallHeight(p.heightMeters, wallT, p.lidStyle);
  const wallYTop = wallYBottom + usableWallH;

  const isPs1 = style === 'retro-ps1';
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const baseBevel = isPs1 || lod >= 1 ? 0 : Math.min(0.002, wallT * 0.12);

  const bodyMaterialSlot = p.variant === 'cardboard' ? 'cardboard' : p.variant === 'plastic' ? 'plastic' : 'wood';
  const steampunkBodyRole = p.variant === 'wood' ? 'mahogany-wood' : 'aged-leather';
  const bodyOverride =
    resolveDesignSlotOverride(recipe, bodyMaterialSlot) ?? resolveDesignSlotOverride(recipe, 'body');
  const trimOverride = resolveDesignSlotOverride(recipe, 'trim');
  const hwOverride = resolveDesignSlotOverride(recipe, 'hardware');

  const bodyMatHorizontal = harmonizeSteampunkMaterial(
    designStyle,
    steampunkBodyRole,
    harmonizeRetroFuturistMaterial(
      designStyle,
      'cream-shell',
      buildMaterialSpec(
        p.bodyMaterial,
        p.bodyColor,
        p.bodyRoughness,
        0.0,
        p,
        'horizontal',
        bodyRng.nextInt(1, 999_999),
      ),
      {
        defaultBaseColor: CRATE_DEFAULT_PARAMETERS.bodyColor,
        defaultRoughness: CRATE_DEFAULT_PARAMETERS.bodyRoughness,
        defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
        ...(!isSteampunk ? { condition } : {}),
        ...(!isSteampunk && bodyOverride ? { slotOverride: bodyOverride } : {}),
      },
    ),
    {
      defaultBaseColor: CRATE_DEFAULT_PARAMETERS.bodyColor,
      defaultRoughness: CRATE_DEFAULT_PARAMETERS.bodyRoughness,
      defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && bodyOverride ? { slotOverride: bodyOverride } : {}),
    },
  );
  const bodyMatVertical = harmonizeSteampunkMaterial(
    designStyle,
    steampunkBodyRole,
    harmonizeRetroFuturistMaterial(
      designStyle,
      'cream-shell',
      buildMaterialSpec(
        p.bodyMaterial,
        p.bodyColor,
        p.bodyRoughness,
        0.0,
        p,
        'vertical',
        bodyRng.nextInt(1, 999_999),
      ),
      {
        defaultBaseColor: CRATE_DEFAULT_PARAMETERS.bodyColor,
        defaultRoughness: CRATE_DEFAULT_PARAMETERS.bodyRoughness,
        defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
        ...(!isSteampunk ? { condition } : {}),
        ...(!isSteampunk && bodyOverride ? { slotOverride: bodyOverride } : {}),
      },
    ),
    {
      defaultBaseColor: CRATE_DEFAULT_PARAMETERS.bodyColor,
      defaultRoughness: CRATE_DEFAULT_PARAMETERS.bodyRoughness,
      defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && bodyOverride ? { slotOverride: bodyOverride } : {}),
    },
  );
  const trimDesc = getMaterialPresetDescriptor(p.trimMaterial);
  const trimRoughness =
    p.variant === 'cardboard'
      ? 0.26 // Glossy packing tape contrast against matte kraft cardboard
      : p.variant === 'plastic'
        ? clamp(p.bodyRoughness - 0.04, 0.2, 0.8)
        : clamp(p.bodyRoughness + 0.02, 0.2, 0.92);
  const trimMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(
      designStyle,
      'orange-accent',
      buildMaterialSpec(
        p.trimMaterial,
        p.trimColor,
        trimRoughness,
        trimDesc.category === 'metal' ? p.hardwareMetalness : trimDesc.defaultMetalness,
        p,
        'vertical',
        trimRng.nextInt(1, 999_999),
      ),
      {
        defaultBaseColor: CRATE_DEFAULT_PARAMETERS.trimColor,
        defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
        ...(!isSteampunk ? { condition } : {}),
        ...(!isSteampunk && trimOverride ? { slotOverride: trimOverride } : {}),
      },
    ),
    {
      defaultBaseColor: CRATE_DEFAULT_PARAMETERS.trimColor,
      defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && trimOverride ? { slotOverride: trimOverride } : {}),
    },
  );

  const hwDesc = getMaterialPresetDescriptor(p.hardwareMaterial);
  const hwRoughness =
    hwDesc.category === 'metal' ? clamp(hwDesc.defaultRoughness + p.wearRatio * 0.16, 0.14, 0.85) : clamp(hwDesc.defaultRoughness, 0.2, 0.85);
  const hwMetalness = hwDesc.category === 'metal' ? p.hardwareMetalness : 0.0;
  const hardwareMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(
      designStyle,
      'chrome-trim',
      buildMaterialSpec(
        p.hardwareMaterial,
        p.hardwareColor,
        hwRoughness,
        hwMetalness,
        p,
        'horizontal',
        hardwareRng.nextInt(1, 999_999),
      ),
      {
        defaultBaseColor: CRATE_DEFAULT_PARAMETERS.hardwareColor,
        defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
        ...(!isSteampunk ? { condition } : {}),
        ...(!isSteampunk && hwOverride ? { slotOverride: hwOverride } : {}),
      },
    ),
    {
      defaultBaseColor: CRATE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: CRATE_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && hwOverride ? { slotOverride: hwOverride } : {}),
    },
  );

  // 1. Bottom floor panel (flush at Y = 0)
  const bottomMeshes: MeshData[] = [
    buildRectBoxMesh(p.widthMeters, wallT, p.depthMeters, 0, 0, 0, baseBevel, lod, style),
  ];

  // For plastic Euro crates, add a crisp recessed bottom stacking lip inside the base rim at LOD0
  if (p.variant === 'plastic' && lod === 0 && !isPs1 && innerW > 0.12 && innerD > 0.12) {
    const padH = Math.min(0.005, wallT * 0.4);
    bottomMeshes.push(
      buildRectBoxMesh(innerW * 0.92, padH, innerD * 0.92, 0, wallT, 0, 0, lod, style),
    );
  }

  assembly.addPart({
    partId: 'bottom',
    parentId: null,
    label: 'Crate Bottom Floor',
    materialSlot: bodyMaterialSlot,
    material: bodyMatHorizontal,
    mesh: mergeMeshes(bottomMeshes),
  });

  // 2. Four perimeter walls (real hollow interior cavity)
  if (p.variant === 'wood') {
    const frontMesh = buildWoodWallSlats(
      true,
      p.widthMeters,
      wallT,
      wallYBottom,
      usableWallH,
      p.slatCount,
      p.slatGapMeters,
      0,
      halfD - wallT * 0.5,
      lod,
      style,
    );
    const backMesh = buildWoodWallSlats(
      true,
      p.widthMeters,
      wallT,
      wallYBottom,
      usableWallH,
      p.slatCount,
      p.slatGapMeters,
      0,
      -(halfD - wallT * 0.5),
      lod,
      style,
    );
    const leftMesh = buildWoodWallSlats(
      false,
      innerD,
      wallT,
      wallYBottom,
      usableWallH,
      p.slatCount,
      p.slatGapMeters,
      -(halfW - wallT * 0.5),
      0,
      lod,
      style,
    );
    const rightMesh = buildWoodWallSlats(
      false,
      innerD,
      wallT,
      wallYBottom,
      usableWallH,
      p.slatCount,
      p.slatGapMeters,
      halfW - wallT * 0.5,
      0,
      lod,
      style,
    );

    assembly.addPart({
      partId: 'wall-front',
      parentId: 'bottom',
      label: 'Front Slatted Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: frontMesh,
    });
    assembly.addPart({
      partId: 'wall-back',
      parentId: 'bottom',
      label: 'Back Slatted Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: backMesh,
    });
    assembly.addPart({
      partId: 'wall-left',
      parentId: 'bottom',
      label: 'Left Slatted Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: leftMesh,
    });
    assembly.addPart({
      partId: 'wall-right',
      parentId: 'bottom',
      label: 'Right Slatted Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: rightMesh,
    });

    // Interior corner anchor posts whenever slats have gaps OR reinforcements are active so slats never float
    const needsInnerPosts = (p.slatGapMeters > 0.0005 || p.hasReinforcements) && lod < 2;
    const cornerMeshes: MeshData[] = [];
    if (needsInnerPosts) {
      const postW = clamp(Math.min(wallT * 1.15, innerW * 0.14, innerD * 0.14), 0.012, 0.036);
      const px = halfW - wallT - postW * 0.5;
      const pz = halfD - wallT - postW * 0.5;
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          cornerMeshes.push(
            buildRectBoxMesh(postW, usableWallH, postW, sx * px, wallYBottom, sz * pz, 0, lod, style),
          );
        }
      }
    }

    // Exterior framing cleats, top/bottom rails, and diagonal cargo braces when hasReinforcements is true (omitted at LOD2)
    if (p.hasReinforcements && lod < 2) {
      const cleatOut = clamp(wallT * 0.65, 0.007, 0.015);
      const cleatW = clamp(Math.min(p.widthMeters * 0.095, p.heightMeters * 0.15), 0.022, 0.048);
      const cleatBevel = isPs1 || lod >= 1 ? 0 : 0.0015;

      // Vertical exterior corner framing battens on front/back and left/right
      for (const sz of [-1, 1] as const) {
        const faceZ = sz * (halfD + cleatOut * 0.5);
        for (const sx of [-1, 1] as const) {
          const cx = sx * (halfW - cleatW * 0.5);
          cornerMeshes.push(
            buildRectBoxMesh(cleatW, usableWallH + wallT, cleatOut, cx, 0, faceZ, cleatBevel, lod, style),
          );
        }
        // Horizontal top & bottom frame rails between the vertical cleats
        const spanX = Math.max(0.02, p.widthMeters - cleatW * 2);
        cornerMeshes.push(
          buildRectBoxMesh(spanX, cleatW, cleatOut, 0, 0, faceZ, cleatBevel, lod, style),
          buildRectBoxMesh(spanX, cleatW, cleatOut, 0, wallYTop - cleatW, faceZ, cleatBevel, lod, style),
        );

        // Forged domed corner cleat fasteners at LOD0 on front & back timber frames
        if (lod === 0 && !isPs1 && !isRetro && !isSteampunk) {
          const boltR = clamp(cleatW * 0.15, 0.0035, 0.006);
          const boltRaw = buildDomedButtonMesh({
            radiusMeters: boltR,
            thicknessMeters: 0.0024,
            axis: 'z',
            lod: 2,
            style,
          });
          const boltMesh = sz > 0 ? boltRaw : rotateMeshEulerXYZ(boltRaw, 0, Math.PI, 0);
          const boltZ = sz * (halfD + cleatOut - 0.0004);
          for (const sx of [-1, 1] as const) {
            const bx = sx * (halfW - cleatW * 0.5);
            cornerMeshes.push(
              translateMesh(boltMesh, bx, cleatW * 0.5, boltZ),
              translateMesh(boltMesh, bx, wallYTop - cleatW * 0.5, boltZ),
            );
          }
        }

        // Diagonal timber cross-brace flush inside front & back frame rectangle at LOD0 and LOD1 (omitted on Space-Age & Steampunk)
        if (lod < 2 && !isRetro && !isSteampunk && spanX > 0.08 && usableWallH - cleatW * 2 > 0.06) {
          const braceW = clamp(cleatW * 0.82, 0.018, 0.036);
          const diagHalfX = Math.max(0.02, spanX * 0.5 - braceW * 0.25);
          const diagY0 = cleatW + braceW * 0.25;
          const diagY1 = wallYTop - cleatW - braceW * 0.25;
          if (diagY1 > diagY0 + 0.02) {
            cornerMeshes.push(
              buildStrutMesh({
                start: [-diagHalfX, diagY0, faceZ],
                end: [diagHalfX, diagY1, faceZ],
                // In buildStrutMesh, U (widthMeters) is the outward normal (Z), V (depthMeters) lies in-plane!
                widthMeters: cleatOut * 0.94,
                depthMeters: braceW,
                isRound: false,
                lod,
                style,
              }),
            );
          }
        }
      }

      for (const sx of [-1, 1] as const) {
        const faceX = sx * (halfW + cleatOut * 0.5);
        for (const sz of [-1, 1] as const) {
          const cz = sz * (halfD - cleatW * 0.5);
          cornerMeshes.push(
            buildRectBoxMesh(cleatOut, usableWallH + wallT, cleatW, faceX, 0, cz, cleatBevel, lod, style),
          );
        }
        const spanZ = Math.max(0.02, p.depthMeters - cleatW * 2);
        cornerMeshes.push(
          buildRectBoxMesh(cleatOut, cleatW, spanZ, faceX, 0, 0, cleatBevel, lod, style),
          buildRectBoxMesh(cleatOut, cleatW, spanZ, faceX, wallYTop - cleatW, 0, cleatBevel, lod, style),
        );

        // Side diagonal braces flush inside left & right frame at LOD0 (dropped on retro-ps1, retro-futurist, steampunk & LOD1+)
        if (lod === 0 && !isPs1 && !isRetro && !isSteampunk && spanZ > 0.1 && usableWallH - cleatW * 2 > 0.08) {
          const braceW = clamp(cleatW * 0.78, 0.016, 0.034);
          const diagHalfZ = Math.max(0.02, spanZ * 0.5 - braceW * 0.25);
          const diagY0 = cleatW + braceW * 0.25;
          const diagY1 = wallYTop - cleatW - braceW * 0.25;
          if (diagY1 > diagY0 + 0.02) {
            cornerMeshes.push(
              buildStrutMesh({
                start: [faceX, diagY0, -diagHalfZ],
                end: [faceX, diagY1, diagHalfZ],
                // U (widthMeters) is outward normal (X), V (depthMeters) lies in the YZ wall plane!
                widthMeters: cleatOut * 0.94,
                depthMeters: braceW,
                isRound: false,
                lod,
                style,
              }),
            );
          }
        }
      }
    }

    if (cornerMeshes.length > 0) {
      assembly.addPart({
        partId: 'corner-1',
        parentId: 'bottom',
        label: p.hasReinforcements ? 'Timber Corner Cleats & Braces' : 'Inner Corner Posts',
        materialSlot: 'trim',
        material: trimMat,
        mesh: mergeMeshes(cornerMeshes),
      });
    }

    // Iron L-corner brackets on reinforced wooden crates (dropped at LOD1 for retro-ps1 and at LOD2 for all styles)
    if (p.hasReinforcements && lod < 2 && !(isPs1 && lod >= 1)) {
      const cleatOut = clamp(wallT * 0.65, 0.007, 0.015);
      const plateT = 0.004;
      const plateLen = clamp(Math.min(p.widthMeters, p.depthMeters) * 0.14, 0.032, 0.075);
      const plateH = clamp(p.heightMeters * 0.14, 0.024, 0.052);
      const bracketMeshes: MeshData[] = [];

      const yBands = [0.002, Math.max(0.02, wallYTop - plateH - 0.002)];
      for (const y0 of yBands) {
        for (const sx of [-1, 1] as const) {
          for (const sz of [-1, 1] as const) {
            const outerX = halfW + cleatOut;
            const outerZ = halfD + cleatOut;
            // X-wing along front/back face
            bracketMeshes.push(
              buildRectBoxMesh(
                plateLen,
                plateH,
                plateT,
                sx * (outerX - plateLen * 0.5 + plateT * 0.5),
                y0,
                sz * (outerZ + plateT * 0.5),
                0,
                lod,
                style,
              ),
            );
            // Z-wing along left/right face
            bracketMeshes.push(
              buildRectBoxMesh(
                plateT,
                plateH,
                plateLen,
                sx * (outerX + plateT * 0.5),
                y0,
                sz * (outerZ - plateLen * 0.5 + plateT * 0.5),
                0,
                lod,
                style,
              ),
            );
          }
        }
      }

      if (bracketMeshes.length > 0) {
        assembly.addPart({
          partId: 'hardware-corners',
          parentId: 'bottom',
          label: 'Metal Corner Brackets',
          materialSlot: 'hardware',
          material: hardwareMat,
          mesh: mergeMeshes(bracketMeshes),
        });
      }
    }
  } else if (p.variant === 'cardboard') {
    // Corrugated cardboard: crisp folded walls
    assembly.addPart({
      partId: 'wall-front',
      parentId: 'bottom',
      label: 'Front Corrugated Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatVertical,
      mesh: buildRectBoxMesh(p.widthMeters, usableWallH, wallT, 0, wallYBottom, halfD - wallT * 0.5, baseBevel, lod, style),
    });
    assembly.addPart({
      partId: 'wall-back',
      parentId: 'bottom',
      label: 'Back Corrugated Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatVertical,
      mesh: buildRectBoxMesh(p.widthMeters, usableWallH, wallT, 0, wallYBottom, -(halfD - wallT * 0.5), baseBevel, lod, style),
    });
    assembly.addPart({
      partId: 'wall-left',
      parentId: 'bottom',
      label: 'Left Corrugated Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatVertical,
      mesh: buildRectBoxMesh(wallT, usableWallH, innerD, -(halfW - wallT * 0.5), wallYBottom, 0, baseBevel, lod, style),
    });
    assembly.addPart({
      partId: 'wall-right',
      parentId: 'bottom',
      label: 'Right Corrugated Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatVertical,
      mesh: buildRectBoxMesh(wallT, usableWallH, innerD, halfW - wallT * 0.5, wallYBottom, 0, baseBevel, lod, style),
    });

    // Subtle geometric blank matte shipping label patch on front upper-right face (no brand marks)
    if (lod < 2 && p.widthMeters >= 0.24 && usableWallH >= 0.12) {
      const labelW = clamp(p.widthMeters * 0.24, 0.06, 0.13);
      const labelH = clamp(usableWallH * 0.28, 0.045, 0.095);
      const labelT = 0.002;
      const labelX = halfW - labelW * 0.5 - p.widthMeters * 0.09;
      const labelY = wallYTop - labelH - usableWallH * 0.12;
      const labelMat = buildMaterialSpec(
        'wood-painted',
        '#e6e0d5',
        0.84,
        0.0,
        p,
        'horizontal',
        trimRng.nextInt(1, 999_999),
        p.wearRatio * 0.35,
      );
      assembly.addPart({
        partId: 'shipping-label',
        parentId: 'wall-front',
        label: 'Blank Shipping Label Patch',
        materialSlot: 'label',
        material: labelMat,
        mesh: buildRectBoxMesh(labelW, labelH, labelT, labelX, labelY, halfD + labelT * 0.5, 0, lod, style),
      });
    }
  } else {
    // Plastic molded industrial Euro logistics crate
    assembly.addPart({
      partId: 'wall-front',
      parentId: 'bottom',
      label: 'Front Molded Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: buildRectBoxMesh(p.widthMeters, usableWallH, wallT, 0, wallYBottom, halfD - wallT * 0.5, baseBevel, lod, style),
    });
    assembly.addPart({
      partId: 'wall-back',
      parentId: 'bottom',
      label: 'Back Molded Wall',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: buildRectBoxMesh(p.widthMeters, usableWallH, wallT, 0, wallYBottom, -(halfD - wallT * 0.5), baseBevel, lod, style),
    });
    assembly.addPart({
      partId: 'wall-left',
      parentId: 'bottom',
      label: 'Left Wall with Handhold',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: buildPlasticSideWallWithHandhold(-1, innerD, wallT, halfW, wallYBottom, usableWallH, lod, style),
    });
    assembly.addPart({
      partId: 'wall-right',
      parentId: 'bottom',
      label: 'Right Wall with Handhold',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: buildPlasticSideWallWithHandhold(1, innerD, wallT, halfW, wallYBottom, usableWallH, lod, style),
    });

    // Molded top stacking rim collar + exterior structural ribs when reinforced
    const rimPieces: MeshData[] = [];
    const rimH = clamp(usableWallH * 0.13, 0.016, 0.032);
    const rimOut = clamp(wallT * 0.6, 0.006, 0.014);
    const rimBevel = isPs1 || lod >= 1 ? 0 : 0.002;
    const rimY = wallYTop - rimH;

    // 4 perimeter collar strips forming the continuous Euro stacking rim
    rimPieces.push(
      buildRectBoxMesh(p.widthMeters + rimOut * 2, rimH, rimOut, 0, rimY, halfD + rimOut * 0.5, rimBevel, lod, style),
      buildRectBoxMesh(p.widthMeters + rimOut * 2, rimH, rimOut, 0, rimY, -(halfD + rimOut * 0.5), rimBevel, lod, style),
      buildRectBoxMesh(rimOut, rimH, p.depthMeters, -(halfW + rimOut * 0.5), rimY, 0, rimBevel, lod, style),
      buildRectBoxMesh(rimOut, rimH, p.depthMeters, halfW + rimOut * 0.5, rimY, 0, rimBevel, lod, style),
    );

    // Molded vertical exterior buttress ribs when hasReinforcements is true (reduced at LOD1, omitted at LOD2)
    if (p.hasReinforcements && lod < 2) {
      const ribOut = clamp(rimOut * 0.85, 0.005, 0.012);
      const ribThick = clamp(wallT * 0.65, 0.006, 0.013);
      const ribH = Math.max(0.02, rimY - 0.004);
      const frontRibCount = lod === 0 && !isPs1 ? Math.max(3, Math.min(7, Math.round(p.widthMeters / 0.11))) : 3;
      const sideRibCount = lod === 0 && !isPs1 ? Math.max(2, Math.min(5, Math.round(p.depthMeters / 0.13))) : 2;

      // 4 reinforced corner columns
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          rimPieces.push(
            buildRectBoxMesh(
              ribThick * 1.5,
              ribH,
              ribOut,
              sx * (halfW - ribThick * 0.75),
              0.002,
              sz * (halfD + ribOut * 0.5),
              0,
              lod,
              style,
            ),
            buildRectBoxMesh(
              ribOut,
              ribH,
              ribThick * 1.5,
              sx * (halfW + ribOut * 0.5),
              0.002,
              sz * (halfD - ribThick * 0.75),
              0,
              lod,
              style,
            ),
          );
        }
      }

      // Intermediate ribs along front and back walls (kept on back only under retro-futurist so front holds molded bezel & indicator)
      for (let i = 1; i < frontRibCount; i += 1) {
        const t = i / frontRibCount;
        const rx = -halfW + t * p.widthMeters;
        if (!isRetro) {
          rimPieces.push(
            buildRectBoxMesh(ribThick, ribH, ribOut, rx, 0.002, halfD + ribOut * 0.5, 0, lod, style),
          );
        }
        rimPieces.push(
          buildRectBoxMesh(ribThick, ribH, ribOut, rx, 0.002, -(halfD + ribOut * 0.5), 0, lod, style),
        );
      }

      // Intermediate ribs along left and right walls (kept below handhold zone)
      const sideRibH = Math.max(0.02, ribH * 0.62);
      for (let i = 1; i < sideRibCount; i += 1) {
        const t = i / sideRibCount;
        const rz = -halfD + t * p.depthMeters;
        rimPieces.push(
          buildRectBoxMesh(ribOut, sideRibH, ribThick, halfW + ribOut * 0.5, 0.002, rz, 0, lod, style),
          buildRectBoxMesh(ribOut, sideRibH, ribThick, -(halfW + ribOut * 0.5), 0.002, rz, 0, lod, style),
        );
      }

      // Horizontal mid-belt rib on front/back at LOD0 for authentic Euro-crate grid rigidity
      if (lod === 0 && !isPs1 && ribH > 0.14) {
        const midY = wallYBottom + usableWallH * 0.44;
        if (!isRetro) {
          rimPieces.push(
            buildRectBoxMesh(p.widthMeters, ribThick, ribOut, 0, midY, halfD + ribOut * 0.5, 0, lod, style),
          );
        }
        rimPieces.push(
          buildRectBoxMesh(p.widthMeters, ribThick, ribOut, 0, midY, -(halfD + ribOut * 0.5), 0, lod, style),
        );
      }
    }

    assembly.addPart({
      partId: 'corner-1',
      parentId: 'bottom',
      label: p.hasReinforcements ? 'Molded Rim & Structural Ribs' : 'Molded Top Rim',
      materialSlot: 'trim',
      material: trimMat,
      mesh: mergeMeshes(rimPieces),
    });
  }

  // 3. Lid / Flaps & Articulation Hardware
  const hingeHardwareMeshes: MeshData[] = [];

  if (p.variant === 'cardboard' && p.lidStyle === 'open') {
    // 4 realistic outward-splayed corrugated cardboard flaps around the open mouth
    const flapT = Math.max(0.004, wallT * 0.9);
    const majorFlapLen = clamp(p.depthMeters * 0.46, 0.045, p.heightMeters * 0.62);
    const minorFlapLen = clamp(p.widthMeters * 0.34, 0.04, p.heightMeters * 0.52);
    const flapBevel = 0;

    // Front flap (+Z): build in local hinge coords (extending along +Z), rotate outward-upward (~122° from closed -> opens outward)
    const frontLocal = buildRectBoxMesh(p.widthMeters * 0.99, flapT, majorFlapLen, 0, 0, majorFlapLen * 0.5, flapBevel, lod, style);
    const frontFlap = translateMesh(
      rotateMeshEulerXYZ(frontLocal, -degreesToRadians(38), 0, 0),
      0,
      p.heightMeters - flapT * 0.5,
      halfD - wallT * 0.5,
    );

    // Back flap (-Z): extend along -Z, tilt backward-upward
    const backLocal = buildRectBoxMesh(p.widthMeters * 0.99, flapT, majorFlapLen, 0, 0, -majorFlapLen * 0.5, flapBevel, lod, style);
    const backFlap = translateMesh(
      rotateMeshEulerXYZ(backLocal, degreesToRadians(38), 0, 0),
      0,
      p.heightMeters - flapT * 0.5,
      -(halfD - wallT * 0.5),
    );

    // Right flap (+X): extend along +X, tilt outward-upward around Z
    const rightLocal = buildRectBoxMesh(minorFlapLen, flapT, innerD * 0.96, minorFlapLen * 0.5, 0, 0, flapBevel, lod, style);
    const rightFlap = translateMesh(
      rotateMeshEulerXYZ(rightLocal, 0, 0, degreesToRadians(46)),
      halfW - wallT * 0.5,
      p.heightMeters - flapT * 0.5,
      0,
    );

    // Left flap (-X): extend along -X, tilt outward-upward around Z
    const leftLocal = buildRectBoxMesh(minorFlapLen, flapT, innerD * 0.96, -minorFlapLen * 0.5, 0, 0, flapBevel, lod, style);
    const leftFlap = translateMesh(
      rotateMeshEulerXYZ(leftLocal, 0, 0, -degreesToRadians(46)),
      -(halfW - wallT * 0.5),
      p.heightMeters - flapT * 0.5,
      0,
    );

    assembly.addPart({
      partId: 'lid',
      parentId: 'bottom',
      label: 'Open Cardboard Flaps',
      materialSlot: bodyMaterialSlot,
      material: bodyMatHorizontal,
      mesh: mergeMeshes([frontFlap, backFlap, leftFlap, rightFlap]),
    });
  } else if (p.lidStyle === 'closed' || p.lidStyle === 'hinged') {
    const lidAngle = p.lidStyle === 'hinged' ? p.lidAngleDegrees : 0;

    if (p.variant === 'cardboard' && p.lidStyle === 'closed') {
      // Split meeting corrugated flaps with crisp center seam + glossy packing tape strip
      const seamGap = 0.003;
      const flapDepth = Math.max(0.02, (p.depthMeters - seamGap) * 0.5);
      const frontHalfFlap = buildRectBoxMesh(
        p.widthMeters,
        lidT,
        flapDepth,
        0,
        wallYTop,
        seamGap * 0.5 + flapDepth * 0.5,
        baseBevel,
        lod,
        style,
      );
      const backHalfFlap = buildRectBoxMesh(
        p.widthMeters,
        lidT,
        flapDepth,
        0,
        wallYTop,
        -(seamGap * 0.5 + flapDepth * 0.5),
        baseBevel,
        lod,
        style,
      );

      assembly.addPart({
        partId: 'lid',
        parentId: 'bottom',
        label: 'Closed Folded Cardboard Flaps',
        materialSlot: bodyMaterialSlot,
        material: bodyMatHorizontal,
        mesh: mergeMeshes([frontHalfFlap, backHalfFlap]),
      });

      // Semi-gloss packing tape sealing top seam and wrapping down left/right sides
      const tapeW = clamp(p.depthMeters * 0.18, 0.036, 0.068);
      const tapeT = 0.0022;
      const tapeDrop = clamp(p.heightMeters * 0.24, 0.03, 0.09);
      const tapeMeshes: MeshData[] = [
        // Top center strip along X
        buildRectBoxMesh(p.widthMeters + tapeT * 2, tapeT, tapeW, 0, p.heightMeters, 0, 0, lod, style),
        // Left & right side wrap-down wings
        buildRectBoxMesh(tapeT, tapeDrop, tapeW, -(halfW + tapeT * 0.5), p.heightMeters - tapeDrop, 0, 0, lod, style),
        buildRectBoxMesh(tapeT, tapeDrop, tapeW, halfW + tapeT * 0.5, p.heightMeters - tapeDrop, 0, 0, lod, style),
      ];
      assembly.addPart({
        partId: 'packing-tape',
        parentId: 'lid',
        label: 'Packing Tape Seal',
        materialSlot: 'trim',
        material: trimMat,
        mesh: mergeMeshes(tapeMeshes),
      });
    } else {
      // Wood, Plastic, or Cardboard Hinged Lid built in local hinge coordinates (rear hinge at Z = 0, Y = 0)
      const overhang =
        p.variant === 'plastic'
          ? clamp(wallT * 0.65, 0.006, 0.015)
          : p.variant === 'wood' && p.hasReinforcements
            ? clamp(wallT * 0.4, 0.004, 0.01)
            : 0;
      const lidW = p.widthMeters + overhang * 2;
      const lidD = p.depthMeters + overhang * 2;
      const lidPieces: MeshData[] = [];

      if (p.variant === 'wood' && lod < 2 && p.slatCount >= 2) {
        // Planked wooden lid composed of boards running along X
        const lidBoardCount = clamp(Math.round(p.depthMeters / 0.11), 2, 5);
        const boardGap = Math.min(p.slatGapMeters * 0.5, 0.003);
        const boardD = Math.max(0.02, (lidD - (lidBoardCount - 1) * boardGap) / lidBoardCount);
        for (let i = 0; i < lidBoardCount; i += 1) {
          const cz = -overhang + boardD * 0.5 + i * (boardD + boardGap);
          lidPieces.push(buildRectBoxMesh(lidW, lidT, boardD, 0, 0, cz, baseBevel, lod, style));
        }
        // Two underside lid stiffener battens that nest cleanly inside the crate mouth
        const battenH = Math.min(wallT * 0.7, usableWallH * 0.25);
        const battenW = clamp(innerW * 0.08, 0.016, 0.036);
        const battenD = Math.max(0.03, innerD - 0.012);
        const battenX = Math.max(0.02, innerW * 0.5 - battenW * 0.9);
        lidPieces.push(
          buildRectBoxMesh(battenW, battenH, battenD, -battenX, -battenH, p.depthMeters * 0.5, 0, lod, style),
          buildRectBoxMesh(battenW, battenH, battenD, battenX, -battenH, p.depthMeters * 0.5, 0, lod, style),
        );
      } else if (p.variant === 'plastic') {
        // Molded overhanging plastic snap lid with recessed top stacking panel
        lidPieces.push(
          buildRectBoxMesh(lidW, lidT, lidD, 0, 0, p.depthMeters * 0.5, baseBevel, lod, style),
        );
        if (lod < 2) {
          const skirtH = Math.min(0.014, usableWallH * 0.12);
          const skirtT = Math.min(0.008, wallT * 0.55);
          // Front & side snap overhang lips
          lidPieces.push(
            buildRectBoxMesh(lidW, skirtH, skirtT, 0, -skirtH, p.depthMeters + overhang - skirtT * 0.5, 0, lod, style),
            buildRectBoxMesh(skirtT, skirtH, lidD, -(lidW * 0.5 - skirtT * 0.5), -skirtH, p.depthMeters * 0.5, 0, lod, style),
            buildRectBoxMesh(skirtT, skirtH, lidD, lidW * 0.5 - skirtT * 0.5, -skirtH, p.depthMeters * 0.5, 0, lod, style),
          );
        }
      } else {
        // Clean flat lid (LOD2 wood or hinged cardboard tuck-top lid)
        lidPieces.push(
          buildRectBoxMesh(lidW, lidT, lidD, 0, 0, p.depthMeters * 0.5, baseBevel, lod, style),
        );
        if (p.variant === 'cardboard' && lod < 2) {
          // Front tuck lip on hinged cardboard mailer box
          const tuckH = clamp(usableWallH * 0.18, 0.02, 0.05);
          lidPieces.push(
            buildRectBoxMesh(innerW * 0.96, tuckH, wallT * 0.85, 0, -tuckH, p.depthMeters - wallT * 0.5, 0, lod, style),
          );
        }
      }

      const lidMesh = pivotLidAroundRearHinge(mergeMeshes(lidPieces), wallYTop, -halfD, lidAngle);
      assembly.addPart({
        partId: 'lid',
        parentId: 'bottom',
        label: p.lidStyle === 'hinged' ? 'Hinged Articulated Lid' : 'Closed Crate Lid',
        materialSlot: p.variant === 'plastic' ? 'trim' : bodyMaterialSlot,
        material: p.variant === 'plastic' ? trimMat : bodyMatHorizontal,
        mesh: lidMesh,
        pivot: [0, wallYTop, -halfD],
      });

      // Rear hinge straps & front clasp hardware for hinged wood/plastic crates
      if (p.variant !== 'cardboard' && lod < 2) {
        const hingeSpanX = clamp(p.widthMeters * 0.28, 0.05, halfW - 0.05);
        const hingeW = clamp(p.widthMeters * 0.065, 0.018, 0.04);
        const hingePinR = 0.006;
        const cleatOffset =
          p.variant === 'wood' && p.hasReinforcements
            ? clamp(wallT * 0.65, 0.007, 0.015)
            : p.variant === 'plastic'
              ? clamp(wallT * 0.6, 0.006, 0.014)
              : 0;

        if (p.lidStyle === 'hinged') {
          for (const sx of [-1, 1] as const) {
            const hx = sx * hingeSpanX;
            // Rear hinge knuckle barrel along X
            hingeHardwareMeshes.push(
              buildRectBoxMesh(
                hingeW,
                hingePinR * 2,
                hingePinR * 2,
                hx,
                wallYTop - hingePinR,
                -(halfD + cleatOffset + hingePinR),
                0,
                lod,
                style,
              ),
            );
            // Lower hinge leaf anchored to back wall
            const leafH = clamp(usableWallH * 0.18, 0.024, 0.055);
            hingeHardwareMeshes.push(
              buildRectBoxMesh(
                hingeW * 0.85,
                leafH,
                0.004,
                hx,
                wallYTop - leafH,
                -(halfD + cleatOffset + 0.002),
                0,
                lod,
                style,
              ),
            );
            // Upper hinge strap riding cleanly on the pivoting lid
            const strapLen = clamp(p.depthMeters * 0.16, 0.032, 0.08);
            const localStrap = buildRectBoxMesh(hingeW * 0.85, 0.004, strapLen, hx, lidT, strapLen * 0.5, 0, lod, style);
            hingeHardwareMeshes.push(pivotLidAroundRearHinge(localStrap, wallYTop, -halfD, lidAngle));
          }
        }

        // Front latch / snap-clasp plate
        const claspW = clamp(p.widthMeters * 0.1, 0.026, 0.064);
        const claspH = clamp(usableWallH * 0.16, 0.022, 0.052);
        const frontOuterZ = halfD + cleatOffset + 0.003;
        hingeHardwareMeshes.push(
          buildRectBoxMesh(claspW, claspH, 0.007, 0, wallYTop - claspH * 0.85, frontOuterZ, 0, lod, style),
        );
        // Lid-side catch loop rotating with lid
        const localCatch = buildRectBoxMesh(claspW * 0.7, lidT * 0.9, 0.007, 0, 0, p.depthMeters + overhang + 0.0035, 0, lod, style);
        hingeHardwareMeshes.push(pivotLidAroundRearHinge(localCatch, wallYTop, -halfD, lidAngle));
      }
    }
  }

  if (hingeHardwareMeshes.length > 0) {
    assembly.addPart({
      partId: 'hardware-lid',
      parentId: 'bottom',
      label: p.variant === 'plastic' ? 'Snap Latches & Hinge Knuckles' : 'Strap Hinges & Front Clasp',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(hingeHardwareMeshes),
    });
  }

  // 3b. Atompunk front chrome perimeter bezel & warm-amber status indicator cluster (LOD0/1 only -> preserves LOD2 <= 300 tris)
  if (isRetro && lod < 2 && p.widthMeters >= 0.22 && usableWallH >= 0.12) {
    const frontCleatClearX =
      p.variant === 'wood' && p.hasReinforcements
        ? clamp(Math.min(p.widthMeters * 0.095, p.heightMeters * 0.15), 0.022, 0.048) * 2.4
        : clamp(wallT * 1.5, 0.02, 0.045);
    const bezelW = Math.max(0.08, p.widthMeters - frontCleatClearX - 0.02);
    const topClearY =
      p.variant === 'plastic'
        ? clamp(usableWallH * 0.16, 0.02, 0.04)
        : clamp(usableWallH * 0.18, 0.02, 0.048);
    const bezelH = Math.max(0.04, usableWallH - topClearY - 0.02);
    const bezelCenterY = wallYBottom + (usableWallH - topClearY) * 0.5;
    const trimDepth = 0.007;
    const frontBezel = translateMesh(
      buildPerimeterTrimComponent({
        widthMeters: bezelW,
        spanMeters: bezelH,
        trimThicknessMeters: clamp(Math.min(bezelW, bezelH) * 0.08, 0.005, 0.011),
        trimDepthMeters: trimDepth,
        cornerRadiusMeters: Math.min(bezelW, bezelH) * 0.22,
        orientation: 'xy',
        lod,
        style,
      }),
      0,
      bezelCenterY,
      halfD - trimDepth * 0.35,
    );
    assembly.addPart({
      partId: 'crate-chrome-bezel',
      parentId: 'wall-front',
      label: 'Front Chrome Perimeter Bezel',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: frontBezel,
      pivot: [0, bezelCenterY, halfD],
    });

    if (
      isComponentInstanceEnabled(recipe, 'status-lights', true) &&
      bezelW >= 0.12 &&
      bezelH >= 0.055
    ) {
      const slotCount = Math.round(
        clamp(readComponentParamNumber(recipe, 'status-lights', 'segmentCount', 3), 1, 6),
      );
      const glowStrength = clamp(
        readComponentParamNumber(recipe, 'status-lights', 'emissionStrength', 1.45),
        0.2,
        2.5,
      );
      const glowColor = readComponentParamString(recipe, 'status-lights', 'glowColor', '#ffb347');
      const slotLen = clamp(bezelW * 0.34, 0.036, 0.078);
      const slotWidth = clamp(bezelH * 0.14, 0.007, 0.012);
      const slotDepth = clamp(wallT * 0.45, 0.005, 0.008);
      const amber = buildLightStripComponent({
        orientation: 'horizontal',
        slotCount,
        slotLengthMeters: slotLen,
        slotWidthMeters: slotWidth,
        slotDepthMeters: slotDepth,
        withChromeSurround: false,
        lod,
        style,
      });
      const zFace = halfD - 0.0012;
      assembly.addPart({
        partId: 'crate-amber-recess',
        parentId: 'wall-front',
        label: 'Cargo Status Indicator Recess',
        materialSlot: 'dark-recess',
        material: createRetroFuturistMaterial('dark-recess', {
          tintSeed: bodyRng.seedInt ^ 0x2a14,
        }),
        mesh: translateMesh(amber.darkPocketMesh, 0, bezelCenterY, zFace),
        pivot: [0, bezelCenterY, halfD],
      });
      assembly.addPart({
        partId: 'crate-amber-lights',
        parentId: 'crate-amber-recess',
        label: 'Warm Amber Cargo Lights',
        materialSlot: 'amber-glow',
        material: {
          ...createRetroFuturistMaterial('amber-glow', {
            tintSeed: bodyRng.seedInt ^ 0x5d82,
          }),
          baseColor: glowColor,
          emissiveIntensity: glowStrength,
        },
        mesh: translateMesh(amber.glowLensMesh, 0, bezelCenterY, zFace),
        pivot: [0, bezelCenterY, halfD],
      });
    }
  }

  // 3c. Victorian Steampunk brass corner brackets, front interlocking clockwork gear medallion & side gauge (LOD0/1 only -> preserves LOD2 <= 300 tris)
  if (isSteampunk && lod < 2 && p.widthMeters >= 0.2 && usableWallH >= 0.1) {
    const frontOffset =
      p.variant === 'wood' && p.hasReinforcements
        ? clamp(wallT * 0.65, 0.007, 0.015)
        : p.variant === 'plastic'
          ? clamp(wallT * 0.6, 0.006, 0.014)
          : 0;
    const brassParts: MeshData[] = [
      buildRivetedCornerBracketsMesh({
        widthMeters: p.widthMeters + frontOffset * 2,
        heightMeters: wallYTop,
        depthMeters: p.depthMeters + frontOffset * 2,
        yBottomMeters: 0,
        bracketLengthMeters: clamp(Math.min(p.widthMeters, p.depthMeters, wallYTop) * 0.22, 0.028, 0.085),
        thicknessMeters: 0.0045,
      }),
    ];

    const gearY = wallYBottom + usableWallH * 0.46;
    const gearZ = halfD + frontOffset + 0.006;
    if (isComponentInstanceEnabled(recipe, 'side-gears', true)) {
      const defaultGearR = clamp(Math.min(p.widthMeters * 0.15, usableWallH * 0.26), 0.024, 0.072);
      const gearR = clamp(
        readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', defaultGearR),
        0.018,
        Math.min(p.widthMeters * 0.24, usableWallH * 0.34),
      );
      const gearT = clamp(
        readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.009),
        0.005,
        0.024,
      );
      const teethCount = Math.round(
        clamp(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10), 6, 36),
      );
      const smallR = gearR * 0.62;
      const pairDist = (gearR + smallR) * 0.88;
      brassParts.push(
        translateMesh(
          buildGearComponent({
            outerRadiusMeters: gearR,
            thicknessMeters: gearT,
            teethCount,
            orientation: 'xy',
            lod,
            style,
          }),
          -pairDist * 0.32,
          gearY,
          gearZ,
        ),
        translateMesh(
          buildGearComponent({
            outerRadiusMeters: smallR,
            thicknessMeters: Math.max(0.005, gearT * 0.88),
            teethCount: Math.max(6, Math.round(teethCount * 0.8)),
            orientation: 'xy',
            lod,
            style,
          }),
          pairDist * 0.56,
          gearY + gearR * 0.28,
          gearZ + 0.001,
        ),
      );
    }

    assembly.addPart({
      partId: 'crate-steampunk-brass',
      parentId: 'wall-front',
      label: 'Victorian Brass Corner Brackets & Clockwork Medallion',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(brassParts),
      pivot: [0, gearY, gearZ],
    });

    if (
      isComponentInstanceEnabled(recipe, 'pressure-gauge', true) &&
      p.depthMeters >= 0.24 &&
      usableWallH >= 0.14
    ) {
      const defaultGaugeR = clamp(Math.min(p.depthMeters * 0.12, usableWallH * 0.18), 0.018, 0.044);
      const gaugeR = clamp(
        readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', defaultGaugeR),
        0.015,
        Math.min(p.depthMeters * 0.22, usableWallH * 0.26),
      );
      const gauge = buildAnalogDialComponent({
        radiusMeters: gaugeR,
        includeStem: false,
        lod,
        style,
      });
      const gaugeX = halfW + frontOffset - 0.001;
      const gaugeY = wallYBottom + usableWallH * 0.5;
      assembly.addPart({
        partId: 'crate-steampunk-gauge-housing',
        parentId: 'wall-right',
        label: 'Brass Side Pressure Gauge Housing',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: translateMesh(
          rotateMeshEulerXYZ(gauge.housingMesh, 0, Math.PI * 0.5, 0),
          gaugeX,
          gaugeY,
          0,
        ),
        pivot: [gaugeX, gaugeY, 0],
      });
      assembly.addPart({
        partId: 'crate-steampunk-gauge-dial',
        parentId: 'crate-steampunk-gauge-housing',
        label: 'Brass Side Pressure Gauge Dial',
        materialSlot: 'gauge',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: bodyRng.seedInt ^ 0x71e }),
        mesh: translateMesh(
          rotateMeshEulerXYZ(gauge.dialMesh, 0, Math.PI * 0.5, 0),
          gaugeX,
          gaugeY,
          0,
        ),
        pivot: [gaugeX, gaugeY, 0],
      });
    }
  }

  // 4. Semantic Connectors, Support Surfaces & Ground Contacts (per docs/props/specs/crate.md)
  assembly.addConnector({
    id: 'stack-bottom',
    type: 'stack',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['crate-stack', 'floor-surface', 'pallet-surface'],
  });

  assembly.addConnector({
    id: 'stack-top',
    type: 'stack',
    position: [0, p.heightMeters, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['crate-stack', 'prop-surface'],
  });

  // Interior floor support surface (real cavity bottom)
  assembly.addSupportSurface({
    id: 'interior-bottom',
    polygon: buildRectPolygon(innerW * 0.5, innerD * 0.5, wallT),
    normal: [0, 1, 0],
    elevationMeters: wallT,
  });

  // Lid top support surface whenever lid is closed (or hinged shut <= 2°)
  if (p.lidStyle === 'closed' || (p.lidStyle === 'hinged' && p.lidAngleDegrees <= 2)) {
    assembly.addSupportSurface({
      id: 'lid-top',
      polygon: buildRectPolygon(halfW, halfD, p.heightMeters),
      normal: [0, 1, 0],
      elevationMeters: p.heightMeters,
    });
  }

  // 4 ground contacts at Y = 0
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      assembly.addGroundContact([sx * halfW, 0, sz * halfD]);
    }
  }

  const endTime = typeof performance !== 'undefined' ? performance.now() : startTime;
  return assembly.build(recipe, extraDiagnostics, Math.max(0.01, endTime - startTime));
}
