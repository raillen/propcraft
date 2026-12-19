import {
  degreesToRadians,
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import {
  BED_DEFAULT_PARAMETERS,
  BED_GENERATOR_ID,
  BED_GENERATOR_VERSION,
  type BedParameters,
} from '../../../model/families/furniture/bed';
import {
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  buildArchPullHandleMesh,
  buildVerticalFrameMesh,
} from '../../shared/detail-primitives';
import { buildCushionLoftMesh } from '../../shared/loft';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
  buildTaperedPostMesh,
} from '../../shared/panel';
import {
  buildTaperedChromeConeFootMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

interface BedBeddingBuildOptions {
  readonly mattressW: number;
  readonly mattressL: number;
  readonly mattressCenterZ: number;
  readonly deckY: number;
  readonly mattressThickness: number;
  readonly pillowCount: number;
  readonly hasBlanket: boolean;
  readonly lod: 0 | 1 | 2;
  readonly style: AssetRecipe<BedParameters>['artisticStyle'];
}

interface BedBeddingMeshes {
  readonly mattressMeshes: MeshData[];
  readonly blanketMeshes: MeshData[];
  readonly pillowMeshes: MeshData[];
}

function buildBeddingTier(opts: BedBeddingBuildOptions): BedBeddingMeshes {
  const {
    mattressW,
    mattressL,
    mattressCenterZ,
    deckY,
    mattressThickness,
    pillowCount,
    hasBlanket,
    lod,
    style,
  } = opts;

  const mattressMeshes: MeshData[] = [];
  const blanketMeshes: MeshData[] = [];
  const pillowMeshes: MeshData[] = [];

  const crownH = Math.min(0.032, mattressThickness * 0.14);
  const bodyT = Math.max(0.09, mattressThickness - crownH);
  const subLod: 0 | 1 | 2 = lod === 0 ? 1 : lod;

  mattressMeshes.push(
    translateMesh(
      buildCushionLoftMesh({
        widthMeters: mattressW,
        depthMeters: mattressL,
        thicknessMeters: bodyT,
        cornerRadiusMeters: Math.min(0.085, mattressW * 0.08),
        crownHeightMeters: crownH,
        yBottomMeters: deckY - 0.002,
        lod,
        style,
      }),
      0,
      0,
      mattressCenterZ,
    ),
  );

  const mattressTopY = deckY + mattressThickness;
  const headZ = mattressCenterZ - mattressL * 0.5;
  const footZ = mattressCenterZ + mattressL * 0.5;

  // Folded duvet / blanket cleanly draped over lower 60% of mattress with +0.01 m clearance (zero Z-fighting)
  if (hasBlanket) {
    const blanketL = mattressL * 0.6;
    const blanketFrontZ = footZ + 0.012;
    const blanketBackZ = blanketFrontZ - blanketL;
    const blanketCenterZ = (blanketBackZ + blanketFrontZ) * 0.5;
    const blanketW = mattressW + 0.022;
    const topThick = 0.028;
    const sideDrop = Math.min(mattressThickness * 0.78, 0.17);
    const sideWallT = 0.016;

    // Top quilted duvet layer resting cleanly above mattress crown
    blanketMeshes.push(
      translateMesh(
        buildCushionLoftMesh({
          widthMeters: blanketW,
          depthMeters: blanketL,
          thicknessMeters: topThick,
          cornerRadiusMeters: 0.055,
          crownHeightMeters: 0.014,
          yBottomMeters: mattressTopY - 0.008,
          lod: subLod,
          style,
        }),
        0,
        0,
        blanketCenterZ,
      ),
    );

    // Side overhanging flaps outside mattress edges (overlap cleanly with foot drape at front corners)
    const flapBottomY = mattressTopY - sideDrop;
    for (const sx of [-1, 1] as const) {
      blanketMeshes.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: sideWallT,
            depthMeters: blanketL + 0.012,
            thicknessMeters: sideDrop,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.006,
            bevelMeters: 0.004,
            lod: subLod,
            style,
            yBottomMeters: flapBottomY,
          }),
          sx * (mattressW * 0.5 + sideWallT * 0.5 + 0.006),
          0,
          blanketCenterZ + 0.004,
        ),
      );
    }

    // Foot overhanging drape at +Z spanning full width across both side flaps
    blanketMeshes.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: mattressW + sideWallT * 2 + 0.012,
          depthMeters: sideWallT,
          thicknessMeters: sideDrop,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.006,
          bevelMeters: 0.004,
          lod: subLod,
          style,
          yBottomMeters: flapBottomY,
        }),
        0,
        0,
        footZ + sideWallT * 0.5 + 0.006,
      ),
    );

    // Folded-back quilt cuff roll along upper seam
    if (lod < 2) {
      blanketMeshes.push(
        translateMesh(
          buildCushionLoftMesh({
            widthMeters: blanketW - 0.01,
            depthMeters: 0.16,
            thicknessMeters: 0.034,
            cornerRadiusMeters: 0.04,
            crownHeightMeters: 0.014,
            yBottomMeters: mattressTopY + 0.012,
            lod: 1,
            style,
          }),
          0,
          0,
          blanketBackZ + 0.085,
        ),
      );
    }
  }

  // Lofted pillows reclined gently against the head end (-Z)
  const count = Math.max(1, Math.min(4, Math.round(pillowCount)));
  const usablePillowSpan = mattressW - 0.12;
  const gap = 0.035;
  const singleW = Math.min(0.64, Math.max(0.28, (usablePillowSpan - gap * (count - 1)) / count));
  const pillowD = Math.min(0.42, mattressL * 0.21);
  const pillowT = 0.095;
  const totalSpan = count * singleW + (count - 1) * gap;
  const pillowZ = headZ + pillowD * 0.58 + 0.035;
  const pillowTilt = degreesToRadians(16);

  for (let i = 0; i < count; i += 1) {
    const px = -totalSpan * 0.5 + (i + 0.5) * singleW + i * gap;
    const rawPillow = buildCushionLoftMesh({
      widthMeters: singleW,
      depthMeters: pillowD,
      thicknessMeters: pillowT,
      cornerRadiusMeters: Math.min(0.08, singleW * 0.18),
      crownHeightMeters: 0.032,
      yBottomMeters: 0,
      lod: subLod,
      style,
    });
    const tilted = rotateMeshEulerXYZ(rawPillow, pillowTilt, 0, 0);
    pillowMeshes.push(translateMesh(tilted, px, mattressTopY + 0.018, pillowZ));
  }

  return { mattressMeshes, blanketMeshes, pillowMeshes };
}

export function generateBedAsset(
  recipe: AssetRecipe<BedParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<BedParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;

  const frameSeed = deriveSubSeedInt(
    recipe.seed,
    BED_GENERATOR_ID,
    BED_GENERATOR_VERSION,
    'frame',
  );
  const mattressSeed = deriveSubSeedInt(
    recipe.seed,
    BED_GENERATOR_ID,
    BED_GENERATOR_VERSION,
    'mattress',
  );
  const beddingSeed = deriveSubSeedInt(
    recipe.seed,
    BED_GENERATOR_ID,
    BED_GENERATOR_VERSION,
    'bedding',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    BED_GENERATOR_ID,
    BED_GENERATOR_VERSION,
    'hardware',
  );

  const isMetalFrame =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';
  const isMetalHardware =
    params.hardwareMaterial.startsWith('metal-') || params.hardwareMaterial === 'fantasy-ornate';

  const rawFrame: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: isMetalFrame ? Math.min(0.55, params.roughness) : params.roughness,
    metalness: params.frameMaterial === 'metal-chrome' ? 0.94 : isMetalFrame ? 0.8 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.frameMaterial === 'metal-iron' && params.wearRatio > 0.4 ? params.wearRatio * 0.2 : 0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: frameSeed,
  };

  const rawMattress: PartMaterialSpec = {
    preset: params.mattressMaterial,
    baseColor: params.mattressColor,
    roughness: 0.88,
    metalness: 0.0,
    textureScale: params.textureScale * 1.8,
    wear: params.wearRatio * 0.35,
    rust: 0,
    colorVariation: params.colorVariation * 0.6,
    finish: 'matte',
    grainDirection: 'horizontal',
    tintSeed: mattressSeed,
  };

  const rawBedding: PartMaterialSpec = {
    preset: params.beddingMaterial,
    baseColor: params.beddingColor,
    roughness: params.beddingMaterial === 'leather-grain' ? 0.58 : 0.86,
    metalness: 0.0,
    textureScale: params.textureScale * 1.6,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: params.colorVariation * 0.8,
    finish: params.beddingMaterial === 'leather-grain' ? 'satin' : 'matte',
    grainDirection: 'horizontal',
    tintSeed: beddingSeed,
  };

  const rawHardware: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness: params.hardwareMaterial === 'metal-chrome' ? 0.16 : 0.32,
    metalness: isMetalHardware ? 0.9 : 0.0,
    textureScale: 1.0,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: 0.03,
    finish: params.hardwareMaterial === 'metal-chrome' ? 'gloss' : 'satin',
    grainDirection: 'vertical',
    tintSeed: hardwareSeed,
  };

  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawFrame, {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.frameColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: BED_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.frameColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: BED_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );

  const mattressMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'gauge-dial',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawMattress, {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.mattressColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio * 0.35,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'mattress'),
    }),
    {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.mattressColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio * 0.35,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'mattress') : undefined,
    },
  );
  // Keep mattress textile matte even when harmonized in atompunk/steampunk
  const resolvedMattressMaterial: PartMaterialSpec = {
    ...mattressMaterial,
    preset: 'fabric-woven',
    roughness: 0.88,
    metalness: 0.0,
    finish: 'matte',
    ...(mattressMaterial.screenPattern !== undefined ? { screenPattern: 'off' as const } : {}),
  };

  const beddingMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-leather',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-fabric', rawBedding, {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.beddingColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'bedding'),
    }),
    {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.beddingColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'bedding') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: BED_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: BED_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const isPlatform = params.bedLayout === 'platform';
  const isBunk = params.bedLayout === 'bunk';
  const isCanopy = params.bedLayout === 'canopy';
  const totalW = params.widthMeters;
  const totalL = params.lengthMeters;
  const halfW = totalW * 0.5;
  const halfL = totalL * 0.5;
  const deckY = params.bedHeightMeters;
  const legH = isPlatform ? 0.05 : params.legHeightMeters;
  const mattressT = params.mattressThicknessMeters;
  const headboardH = params.headboardHeightMeters;
  const hasHeadboard = params.headboardStyle !== 'none';
  const hasFootboard = params.hasFootboard && !isPlatform;
  const hasStorageDrawers = params.hasStorageDrawers && !isPlatform && !isBunk;

  const postW = isBunk ? 0.068 : isCanopy ? 0.062 : 0.056;
  const headThick = hasHeadboard
    ? params.headboardStyle === 'upholstered' || params.headboardStyle === 'winged-upholstered'
      ? 0.095
      : 0.052
    : 0.04;
  const footThick = hasFootboard ? 0.048 : 0.036;
  const sideRailT = 0.036;
  const railBottomY = isPlatform ? Math.max(0.05, deckY * 0.42) : legH;
  const railTopY = deckY + (isPlatform ? 0.0 : 0.028);
  const railH = Math.max(0.08, railTopY - railBottomY);

  const frameParts: MeshData[] = [];
  const headboardUpholsteryParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  const bunkTopPostY = isBunk
    ? params.bunkHeightMeters + mattressT + 0.32
    : 0;
  const footTopY = isBunk
    ? bunkTopPostY
    : isCanopy
      ? params.canopyHeightMeters
      : hasFootboard
        ? Math.min(headboardH * 0.72, deckY + mattressT + 0.14)
        : railTopY;
  const headTopY = isBunk
    ? bunkTopPostY
    : isCanopy
      ? params.canopyHeightMeters
      : hasHeadboard
        ? headboardH
        : railTopY;

  // 1. Structural Base & Legs / Platform (strictly grounded at Y = 0)
  if (isPlatform) {
    const platformBorder = 0.065;
    const platW = totalW + platformBorder * 2;
    const platL = totalL + platformBorder * 1.4;
    const plinthInset = 0.14;
    const plinthH = railBottomY;
    // Recessed shadow plinth resting flush on floor Y = 0
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: Math.max(0.5, platW - plinthInset * 2),
        depthMeters: Math.max(0.8, platL - plinthInset * 2),
        thicknessMeters: plinthH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.03,
        bevelMeters: 0.004,
        lod,
        style,
        designStyle,
        yBottomMeters: 0,
      }),
    );
    // Floating wide platform deck slab
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: platW,
        depthMeters: platL,
        thicknessMeters: Math.max(0.06, deckY - plinthH),
        shape: 'rounded-rectangle',
        cornerRadiusMeters: designStyle === 'atompunk' ? 0.09 : 0.028,
        bevelMeters: 0.008,
        lod,
        style,
        designStyle,
        yBottomMeters: plinthH,
      }),
    );
  } else {
    // 4 Corner Posts grounded strictly at Y = 0
    const postX = halfW - postW * 0.5;
    const postHeadZ = -halfL + postW * 0.5;
    const postFootZ = halfL - postW * 0.5;

    const cornerDefs: readonly { x: number; z: number; topY: number; isHead: boolean }[] = [
      { x: -postX, z: postHeadZ, topY: headTopY, isHead: true },
      { x: postX, z: postHeadZ, topY: headTopY, isHead: true },
      { x: -postX, z: postFootZ, topY: footTopY, isHead: false },
      { x: postX, z: postFootZ, topY: footTopY, isHead: false },
    ];

    const isIronStyle = params.headboardStyle === 'iron-bars';
    const finialSegs = Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));

    for (const c of cornerDefs) {
      if (designStyle === 'atompunk' && !isBunk && !c.isHead) {
        // Space-Age tapered chrome front cone feet up to railBottomY + rounded cap above
        hardwareParts.push(
          buildTaperedChromeConeFootMesh({
            topPosition: [c.x, railBottomY + 0.01, c.z],
            bottomPosition: [c.x, 0, c.z],
            topRadiusMeters: 0.026,
            bottomRadiusMeters: 0.012,
            lod,
            style,
          }),
        );
        frameParts.push(
          buildTaperedPostMesh({
            bottomWidthMeters: postW,
            bottomDepthMeters: postW,
            topWidthMeters: postW,
            topDepthMeters: postW,
            heightMeters: Math.max(0.05, c.topY - railBottomY),
            bottomCenterX: c.x,
            bottomCenterZ: c.z,
            topCenterX: c.x,
            topCenterZ: c.z,
            yBottomMeters: railBottomY,
            isRound: true,
            lod,
            style,
          }),
        );
      } else {
        frameParts.push(
          buildTaperedPostMesh({
            bottomWidthMeters: isIronStyle ? postW * 0.72 : postW * 0.86,
            bottomDepthMeters: isIronStyle ? postW * 0.72 : postW * 0.86,
            topWidthMeters: isIronStyle ? postW * 0.72 : postW,
            topDepthMeters: isIronStyle ? postW * 0.72 : postW,
            heightMeters: c.topY,
            bottomCenterX: c.x,
            bottomCenterZ: c.z,
            topCenterX: c.x,
            topCenterZ: c.z,
            yBottomMeters: 0,
            isRound: isIronStyle,
            lod,
            style,
          }),
        );
      }

      // Decorative spherical brass finials on iron-bar or steampunk posts; beveled timber caps on bunk beds
      if ((isIronStyle || designStyle === 'steampunk') && lod < 2 && (c.isHead || hasFootboard || isBunk)) {
        const finR = postW * 0.56;
        hardwareParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: finR * 0.65 },
                { y: finR * 0.35, radius: finR * 0.45 },
                { y: finR * 1.15, radius: finR },
                { y: finR * 1.9, radius: finR * 0.55 },
                { y: finR * 2.15, radius: 0.004 },
              ],
              radialSegments: finialSegs,
              capBottom: true,
              capTop: true,
            }),
            c.x,
            c.topY - 0.004,
            c.z,
          ),
        );
      } else if ((isBunk || isCanopy) && lod < 2) {
        // Stepped beveled timber post cap on all 4 bunk or canopy corner posts
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: postW + 0.016,
              depthMeters: postW + 0.016,
              thicknessMeters: 0.022,
              shape: 'rounded-rectangle',
              cornerRadiusMeters: 0.006,
              bevelMeters: 0.006,
              lod: 1,
              style,
              yBottomMeters: c.topY - 0.002,
            }),
            c.x,
            0,
            c.z,
          ),
        );
      }
    }

    // Center support leg under wide double/king beds (strictly grounded at Y=0)
    if (totalW >= 1.35) {
      frameParts.push(
        buildTaperedPostMesh({
          bottomWidthMeters: 0.04,
          bottomDepthMeters: 0.04,
          topWidthMeters: 0.046,
          topDepthMeters: 0.046,
          heightMeters: deckY - 0.01,
          bottomCenterX: 0,
          bottomCenterZ: 0,
          topCenterX: 0,
          topCenterZ: 0,
          yBottomMeters: 0,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }

    // Side Rails (left -X, right +X) spanning strictly between front & rear corner posts
    const sideRailLen = Math.max(0.4, totalL - postW * 2);
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: sideRailT,
            depthMeters: sideRailLen,
            thicknessMeters: railH,
            shape: 'rectangle',
            bevelMeters: 0.004,
            lod,
            style,
            designStyle,
            yBottomMeters: railBottomY,
          }),
          sx * (halfW - sideRailT * 0.5 - 0.004),
          0,
          0,
        ),
      );
    }

    // Head & Foot bottom crossbars spanning strictly between corner posts
    const crossLen = Math.max(0.4, totalW - postW * 2);
    for (const sz of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: crossLen,
            depthMeters: sideRailT,
            thicknessMeters: railH,
            shape: 'rectangle',
            bevelMeters: 0.004,
            lod,
            style,
            designStyle,
            yBottomMeters: railBottomY,
          }),
          0,
          0,
          sz * (halfL - postW * 0.5),
        ),
      );
    }

    // Overhead Four-Poster Canopy Perimeter Cornice Rails & Hardware Brackets
    if (isCanopy) {
      const canopyBeamH = 0.042;
      const canopyBeamT = 0.038;
      const canopyBeamY = params.canopyHeightMeters - canopyBeamH - 0.01;
      for (const sx of [-1, 1] as const) {
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: canopyBeamT,
              depthMeters: sideRailLen,
              thicknessMeters: canopyBeamH,
              shape: 'rectangle',
              bevelMeters: 0.003,
              lod: lod === 2 ? 2 : 1,
              style,
              yBottomMeters: canopyBeamY,
            }),
            sx * (halfW - postW * 0.5),
            0,
            0,
          ),
        );
      }
      for (const sz of [-1, 1] as const) {
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: crossLen,
              depthMeters: canopyBeamT,
              thicknessMeters: canopyBeamH,
              shape: 'rectangle',
              bevelMeters: 0.003,
              lod: lod === 2 ? 2 : 1,
              style,
              yBottomMeters: canopyBeamY,
            }),
            0,
            0,
            sz * (halfL - postW * 0.5),
          ),
        );
      }
      if (lod < 2) {
        for (const sx of [-1, 1] as const) {
          for (const sz of [-1, 1] as const) {
            hardwareParts.push(
              translateMesh(
                buildExtrudedPanelMesh({
                  widthMeters: postW + 0.008,
                  depthMeters: postW + 0.008,
                  thicknessMeters: 0.026,
                  shape: 'rectangle',
                  bevelMeters: 0.002,
                  lod: 2,
                  style,
                  yBottomMeters: canopyBeamY + 0.008,
                }),
                sx * (halfW - postW * 0.5),
                0,
                sz * (halfL - postW * 0.5),
              ),
            );
          }
        }
      }
    }

    // Built-In Under-Bed Storage Drawers (2 sliding drawers per exterior side)
    if (hasStorageDrawers) {
      const drawerClearH = Math.max(0.14, railH - 0.044);
      const drawerLen = Math.max(0.45, sideRailLen * 0.44);
      const drawerBaseY = railBottomY + 0.022;
      const drawerZOffsets = [-sideRailLen * 0.24, sideRailLen * 0.24] as const;

      for (const sx of [-1, 1] as const) {
        const frontX = sx * (halfW + 0.004);
        for (const dz of drawerZOffsets) {
          frameParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: 0.018,
                depthMeters: drawerLen,
                thicknessMeters: drawerClearH,
                shape: 'rounded-rectangle',
                cornerRadiusMeters: 0.005,
                bevelMeters: 0.003,
                lod: lod === 2 ? 2 : 1,
                style,
                yBottomMeters: drawerBaseY,
              }),
              frontX,
              0,
              dz,
            ),
          );
          if (lod < 2) {
            const handleSpan = Math.min(0.18, drawerLen * 0.34);
            const handleY = drawerBaseY + drawerClearH * 0.58;
            const arch = buildArchPullHandleMesh({
              spanMeters: handleSpan,
              projectionMeters: 0.022,
              barRadiusMeters: 0.0052,
              horizontal: true,
              lod,
              style,
            });
            hardwareParts.push(
              translateMesh(
                rotateMeshEulerXYZ(arch, 0, sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5, 0),
                frontX + sx * 0.008,
                handleY,
                dz,
              ),
            );
          }
        }
      }
    }

    // Slatted Support Deck beneath mattress
    const slatCount = lod === 2 ? 4 : lod === 1 ? 6 : 9;
    const slatSpanZ = totalL - postW * 2 - 0.08;
    for (let s = 0; s < slatCount; s += 1) {
      const sz = -slatSpanZ * 0.5 + (s / Math.max(1, slatCount - 1)) * slatSpanZ;
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: totalW - sideRailT * 2 - 0.02,
            depthMeters: 0.075,
            thicknessMeters: 0.02,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: deckY - 0.022,
          }),
          0,
          0,
          sz,
        ),
      );
    }
  }

  // 2. Headboard Architecture at -Z
  const innerHeadW = isPlatform ? totalW + 0.06 : Math.max(0.5, totalW - postW * 2);
  const headZ = -halfL + (isPlatform ? 0.028 : postW * 0.5);
  const headBottomY = isPlatform ? deckY : railTopY;
  const headSpanH = Math.max(0.24, (isBunk ? params.bunkHeightMeters - 0.11 : headboardH) - headBottomY);

  if (hasHeadboard) {
    if (params.headboardStyle === 'panel') {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: innerHeadW,
            depthMeters: 0.036,
            thicknessMeters: headSpanH,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: designStyle === 'atompunk' ? 0.05 : 0.012,
            bevelMeters: 0.006,
            lod,
            style,
            designStyle,
            yBottomMeters: headBottomY,
          }),
          0,
          0,
          headZ,
        ),
      );
      // Top crown cap molding
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: innerHeadW + 0.024,
            depthMeters: 0.056,
            thicknessMeters: 0.032,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.01,
            bevelMeters: 0.005,
            lod,
            style,
            yBottomMeters: headBottomY + headSpanH - 0.012,
          }),
          0,
          0,
          headZ,
        ),
      );
      // Recessed Shaker/wainscoting panel molding on front headboard face at LOD0
      if (lod === 0 && headSpanH >= 0.34 && innerHeadW >= 0.65) {
        const panelCount = innerHeadW >= 1.45 ? 3 : 2;
        const insetMargin = 0.075;
        const gapX = 0.04;
        const panelW = (innerHeadW - insetMargin * 2 - gapX * (panelCount - 1)) / panelCount;
        const panelH = Math.max(0.14, headSpanH - 0.14);
        const panelCenterY = headBottomY + headSpanH * 0.48;
        if (panelW >= 0.18) {
          for (let pi = 0; pi < panelCount; pi += 1) {
            const px =
              -innerHeadW * 0.5 + insetMargin + panelW * 0.5 + pi * (panelW + gapX);
            frameParts.push(
              translateMesh(
                buildVerticalFrameMesh({
                  widthMeters: panelW,
                  heightMeters: panelH,
                  borderWidthMeters: 0.026,
                  depthMeters: 0.008,
                  bevelMeters: 0.002,
                  lod: 1,
                  style,
                }),
                px,
                panelCenterY,
                headZ + 0.018,
              ),
            );
          }
        }
      }
    } else if (params.headboardStyle === 'slatted') {
      // Top rail + vertical spaced slats
      const capH = 0.045;
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: innerHeadW,
            depthMeters: 0.044,
            thicknessMeters: capH,
            shape: 'rectangle',
            bevelMeters: 0.004,
            lod,
            style,
            yBottomMeters: headBottomY + headSpanH - capH,
          }),
          0,
          0,
          headZ,
        ),
      );
      const slatCount = Math.max(4, Math.round(innerHeadW / (lod === 2 ? 0.24 : 0.13)));
      const slatW = Math.min(0.068, (innerHeadW / slatCount) * 0.58);
      for (let i = 0; i < slatCount; i += 1) {
        const sx =
          -innerHeadW * 0.46 + (i / Math.max(1, slatCount - 1)) * (innerHeadW * 0.92);
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: slatW,
              depthMeters: 0.024,
              thicknessMeters: Math.max(0.1, headSpanH - capH + 0.01),
              shape: 'rectangle',
              bevelMeters: 0.002,
              lod: lod === 0 ? 1 : lod,
              style,
              yBottomMeters: headBottomY - 0.005,
            }),
            sx,
            0,
            headZ,
          ),
        );
      }
    } else if (params.headboardStyle === 'upholstered' || params.headboardStyle === 'winged-upholstered') {
      const isWinged = params.headboardStyle === 'winged-upholstered';
      // Structural wood backing + plush lofted upholstered headboard panel in front
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: innerHeadW,
            depthMeters: 0.038,
            thicknessMeters: headSpanH,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.02,
            bevelMeters: 0.006,
            lod,
            style,
            yBottomMeters: headBottomY,
          }),
          0,
          0,
          headZ - 0.01,
        ),
      );
      const padH = Math.max(0.2, headSpanH - 0.03);
      const rawPad = buildCushionLoftMesh({
        widthMeters: innerHeadW - 0.02,
        depthMeters: padH,
        thicknessMeters: 0.062,
        cornerRadiusMeters: 0.045,
        crownHeightMeters: 0.018,
        yBottomMeters: 0,
        lod,
        style,
      });
      headboardUpholsteryParts.push(
        translateMesh(
          rotateMeshEulerXYZ(rawPad, Math.PI * 0.5, 0, 0),
          0,
          headBottomY + headSpanH * 0.5,
          headZ + 0.012,
        ),
      );
      // Forward-wrapping upholstered side wings outside pillow zone (-Z corners)
      if (isWinged) {
        const wingReachZ = 0.22;
        const wingCenterX = halfW - 0.014;
        const wingCenterZ = headZ + wingReachZ * 0.5 - 0.01;
        for (const sx of [-1, 1] as const) {
          headboardUpholsteryParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: 0.064,
                depthMeters: wingReachZ,
                thicknessMeters: headSpanH,
                shape: 'rounded-rectangle',
                cornerRadiusMeters: 0.018,
                bevelMeters: 0.008,
                lod: lod === 2 ? 2 : 1,
                style,
                yBottomMeters: headBottomY,
              }),
              sx * wingCenterX,
              0,
              wingCenterZ,
            ),
          );
          if (lod < 2) {
            frameParts.push(
              translateMesh(
                buildExtrudedPanelMesh({
                  widthMeters: 0.018,
                  depthMeters: wingReachZ - 0.02,
                  thicknessMeters: headSpanH - 0.02,
                  shape: 'rounded-rectangle',
                  cornerRadiusMeters: 0.01,
                  bevelMeters: 0.003,
                  lod: 2,
                  style,
                  yBottomMeters: headBottomY + 0.01,
                }),
                sx * (wingCenterX + 0.036),
                0,
                wingCenterZ,
              ),
            );
          }
        }
      }
      // Tufting buttons on upholstered headboard in LOD0/1
      if (lod < 2) {
        const cols = Math.max(3, Math.round(innerHeadW / 0.34));
        const btnMesh = rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.01 },
              { y: 0.008, radius: 0.011 },
              { y: 0.012, radius: 0.004 },
            ],
            radialSegments: 8,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        );
        for (let r = 0; r < 2; r += 1) {
          const ty = headBottomY + headSpanH * (0.34 + r * 0.34);
          for (let c = 0; c < cols; c += 1) {
            const tx = -innerHeadW * 0.38 + (c / Math.max(1, cols - 1)) * (innerHeadW * 0.76);
            hardwareParts.push(translateMesh(btnMesh, tx, ty, headZ + 0.084));
          }
        }
      }
    } else if (params.headboardStyle === 'iron-bars') {
      // Top & mid iron crossbars + vertical round spindles
      const topBarY = headBottomY + headSpanH - 0.028;
      const midBarY = headBottomY + headSpanH * 0.38;
      frameParts.push(
        buildStrutMesh({
          start: [-innerHeadW * 0.5, topBarY, headZ],
          end: [innerHeadW * 0.5, topBarY, headZ],
          widthMeters: 0.024,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
        buildStrutMesh({
          start: [-innerHeadW * 0.5, midBarY, headZ],
          end: [innerHeadW * 0.5, midBarY, headZ],
          widthMeters: 0.016,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
      const spindleCount = Math.max(5, Math.round(innerHeadW / (lod === 2 ? 0.24 : 0.14)));
      for (let i = 0; i < spindleCount; i += 1) {
        const sx = -innerHeadW * 0.44 + (i / Math.max(1, spindleCount - 1)) * (innerHeadW * 0.88);
        frameParts.push(
          buildStrutMesh({
            start: [sx, headBottomY - 0.01, headZ],
            end: [sx, topBarY, headZ],
            widthMeters: 0.014,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
    }
  }

  // 3. Optional Footboard at +Z
  if (hasFootboard && !isBunk) {
    const footZ = halfL - postW * 0.5;
    const footSpanH = Math.max(0.14, footTopY - railTopY);
    if (params.headboardStyle === 'iron-bars') {
      const fBarY = footTopY - 0.024;
      frameParts.push(
        buildStrutMesh({
          start: [-innerHeadW * 0.5, fBarY, footZ],
          end: [innerHeadW * 0.5, fBarY, footZ],
          widthMeters: 0.022,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
      const spCount = Math.max(4, Math.round(innerHeadW / (lod === 2 ? 0.26 : 0.16)));
      for (let i = 0; i < spCount; i += 1) {
        const sx = -innerHeadW * 0.44 + (i / Math.max(1, spCount - 1)) * (innerHeadW * 0.88);
        frameParts.push(
          buildStrutMesh({
            start: [sx, railTopY - 0.01, footZ],
            end: [sx, fBarY, footZ],
            widthMeters: 0.013,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
    } else {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: innerHeadW,
            depthMeters: 0.036,
            thicknessMeters: footSpanH,
            shape: 'rectangle',
            bevelMeters: 0.005,
            lod,
            style,
            yBottomMeters: railTopY,
          }),
          0,
          0,
          footZ,
        ),
      );
    }
  }

  // 4. Lower Mattress, Blanket, and Pillows
  const mattressW = Math.max(0.7, totalW - (isPlatform ? 0.04 : sideRailT * 2 + 0.028));
  const headClear = hasHeadboard ? headThick + 0.02 : 0.04;
  const footClear = hasFootboard ? footThick + 0.02 : 0.04;
  const mattressL = Math.max(1.45, totalL - headClear - footClear);
  const mattressCenterZ = (headClear - footClear) * 0.5;

  const lowerBedding = buildBeddingTier({
    mattressW,
    mattressL,
    mattressCenterZ,
    deckY,
    mattressThickness: mattressT,
    pillowCount: params.pillowCount,
    hasBlanket: params.hasBlanket,
    lod,
    style,
  });

  const allMattressMeshes: MeshData[] = [...lowerBedding.mattressMeshes, ...lowerBedding.pillowMeshes];
  const allBlanketMeshes: MeshData[] = [...lowerBedding.blanketMeshes, ...headboardUpholsteryParts];

  // 5. Two-Tier Bunk Structure, Baluster Safety Guardrails & Bracket-Mounted Side Ladder
  const upperDeckY = params.bunkHeightMeters;
  if (isBunk) {
    const upperRailBottomY = upperDeckY - 0.11;
    const upperRailH = 0.14;
    const upperRailTopY = upperRailBottomY + upperRailH;
    const sideRailLen = Math.max(0.4, totalL - postW * 2);
    const crossLen = Math.max(0.4, totalW - postW * 2);
    const sideX = halfW - sideRailT * 0.5 - 0.004;

    // Matching lower footboard slatted infill (+Z end) for symmetrical furniture craftsmanship
    const lowerFootZ = halfL - postW * 0.5;
    const lowerFootTopY = upperRailBottomY;
    const lowerFootSpanH = Math.max(0.24, lowerFootTopY - railTopY);
    const lowerFootCapH = 0.042;
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: crossLen,
          depthMeters: 0.04,
          thicknessMeters: lowerFootCapH,
          shape: 'rectangle',
          bevelMeters: 0.004,
          lod: lod === 0 ? 1 : lod,
          style,
          yBottomMeters: railTopY + lowerFootSpanH * 0.34,
        }),
        0,
        0,
        lowerFootZ,
      ),
    );
    const footSlatCount = Math.max(4, Math.round(crossLen / (lod === 2 ? 0.24 : 0.14)));
    const footSlatW = Math.min(0.056, (crossLen / footSlatCount) * 0.54);
    for (let i = 0; i < footSlatCount; i += 1) {
      const sx = -crossLen * 0.44 + (i / Math.max(1, footSlatCount - 1)) * (crossLen * 0.88);
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: footSlatW,
            depthMeters: 0.022,
            thicknessMeters: lowerFootSpanH * 0.34 + 0.015,
            shape: 'rectangle',
            bevelMeters: 0.002,
            lod: 2,
            style,
            yBottomMeters: railTopY - 0.006,
          }),
          sx,
          0,
          lowerFootZ,
        ),
      );
    }

    // Upper side & end structural rails with crisp beveled top trim lip
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: sideRailT,
            depthMeters: sideRailLen,
            thicknessMeters: upperRailH,
            shape: 'rectangle',
            bevelMeters: 0.004,
            lod,
            style,
            yBottomMeters: upperRailBottomY,
          }),
          sx * sideX,
          0,
          0,
        ),
      );
      if (lod < 2) {
        // Exterior molding strip on both lower and upper side rails for tactile joinery depth
        for (const railY of [railTopY - 0.024, upperRailTopY - 0.024] as const) {
          frameParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: 0.01,
                depthMeters: sideRailLen,
                thicknessMeters: 0.022,
                shape: 'rectangle',
                bevelMeters: 0.003,
                lod: 2,
                style,
                yBottomMeters: railY,
              }),
              sx * (halfW - 0.002),
              0,
              0,
            ),
          );
        }
      }
    }
    for (const sz of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: crossLen,
            depthMeters: sideRailT,
            thicknessMeters: upperRailH,
            shape: 'rectangle',
            bevelMeters: 0.004,
            lod,
            style,
            yBottomMeters: upperRailBottomY,
          }),
          0,
          0,
          sz * (halfL - postW * 0.5),
        ),
      );
    }

    // Decorative carriage bolt heads at the 4 corner posts on lower & upper rails (LOD0/1)
    if (lod < 2) {
      const boltHead = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.009 },
            { y: 0.005, radius: 0.008 },
            { y: 0.007, radius: 0.004 },
          ],
          radialSegments: 6,
          capBottom: true,
          capTop: true,
        }),
        0,
        0,
        Math.PI * 0.5,
      );
      const postHeadZ = -halfL + postW * 0.5;
      const postFootZ = halfL - postW * 0.5;
      for (const sx of [-1, 1] as const) {
        const bx = sx * (halfW + 0.001);
        for (const pz of [postHeadZ, postFootZ] as const) {
          for (const by of [
            railBottomY + 0.035,
            railTopY - 0.035,
            upperRailBottomY + 0.035,
            upperRailTopY - 0.035,
          ] as const) {
            hardwareParts.push(
              translateMesh(
                sx > 0 ? rotateMeshEulerXYZ(boltHead, 0, Math.PI, 0) : boltHead,
                bx,
                by,
                pz,
              ),
            );
          }
        }
      }
    }

    // Upper slats
    const slatCount = lod === 2 ? 4 : 7;
    const slatSpanZ = totalL - postW * 2 - 0.08;
    for (let s = 0; s < slatCount; s += 1) {
      const sz = -slatSpanZ * 0.5 + (s / Math.max(1, slatCount - 1)) * slatSpanZ;
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: totalW - sideRailT * 2 - 0.02,
            depthMeters: 0.075,
            thicknessMeters: 0.02,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: upperDeckY - 0.022,
          }),
          0,
          0,
          sz,
        ),
      );
    }

    // Upper Safety Guardrails with full vertical balusters & anchored termination post (ZERO floating rails!)
    const guardTopH = 0.044;
    const guardMidH = 0.034;
    const guardY1 = upperDeckY + mattressT + 0.07;
    const guardY2 = bunkTopPostY - guardTopH - 0.03;
    const ladderGapLen = 0.46;
    const rightGuardLen = Math.max(0.4, sideRailLen - ladderGapLen);
    const rightGuardStartZ = -halfL + postW;
    const rightGuardEndZ = rightGuardStartZ + rightGuardLen;
    const rightGuardCenterZ = rightGuardStartZ + rightGuardLen * 0.5;
    const guardSideX = halfW - postW * 0.5;

    // Top & mid horizontal guardrail bars
    const guardBars: readonly { y: number; h: number; w: number }[] = [
      { y: guardY1, h: guardMidH, w: 0.028 },
      { y: guardY2, h: guardTopH, w: 0.038 },
    ];
    for (const bar of guardBars) {
      // Left full guardrail (-X)
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: bar.w,
            depthMeters: sideRailLen,
            thicknessMeters: bar.h,
            shape: 'rectangle',
            bevelMeters: 0.004,
            lod: lod === 0 ? 1 : lod,
            style,
            yBottomMeters: bar.y,
          }),
          -guardSideX,
          0,
          0,
        ),
      );
      // Right partial guardrail (+X) anchored from head corner post to vertical guardrail termination post
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: bar.w,
            depthMeters: rightGuardLen,
            thicknessMeters: bar.h,
            shape: 'rectangle',
            bevelMeters: 0.004,
            lod: lod === 0 ? 1 : lod,
            style,
            yBottomMeters: bar.y,
          }),
          guardSideX,
          0,
          rightGuardCenterZ,
        ),
      );
      // Head (-Z) & Foot (+Z) upper guardrails
      for (const sz of [-1, 1] as const) {
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: crossLen,
              depthMeters: bar.w,
              thicknessMeters: bar.h,
              shape: 'rectangle',
              bevelMeters: 0.004,
              lod: lod === 0 ? 1 : lod,
              style,
              yBottomMeters: bar.y,
            }),
            0,
            0,
            sz * (halfL - postW * 0.5),
          ),
        );
      }
    }

    // Solid vertical guardrail termination post anchoring the ladder-side rails down to the upper side rail
    const guardPostZ = rightGuardEndZ;
    const guardPostTopY = guardY2 + guardTopH + 0.012;
    frameParts.push(
      buildTaperedPostMesh({
        bottomWidthMeters: 0.044,
        bottomDepthMeters: 0.046,
        topWidthMeters: 0.044,
        topDepthMeters: 0.046,
        heightMeters: guardPostTopY - upperRailBottomY,
        bottomCenterX: guardSideX,
        bottomCenterZ: guardPostZ,
        topCenterX: guardSideX,
        topCenterZ: guardPostZ,
        yBottomMeters: upperRailBottomY,
        isRound: false,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );

    // Evenly spaced vertical guardrail balusters on ALL 4 upper sides (connecting upper rail to top guardrail!)
    const balusterH = guardY2 + 0.01 - (upperRailTopY - 0.01);
    const balusterBaseY = upperRailTopY - 0.01;
    const balusterW = 0.024;
    const balusterT = 0.02;

    // Left (-X) full-length balusters
    const leftBalCount = lod === 2 ? 4 : Math.max(6, Math.round(sideRailLen / 0.22));
    for (let i = 1; i <= leftBalCount; i += 1) {
      const bz = -sideRailLen * 0.5 + (i / (leftBalCount + 1)) * sideRailLen;
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: balusterT,
            depthMeters: balusterW,
            thicknessMeters: balusterH,
            shape: 'rectangle',
            bevelMeters: 0.002,
            lod: 2,
            style,
            yBottomMeters: balusterBaseY,
          }),
          -guardSideX,
          0,
          bz,
        ),
      );
    }

    // Right (+X) guardrail balusters up to the entry termination post
    const rightBalCount = lod === 2 ? 3 : Math.max(4, Math.round(rightGuardLen / 0.22));
    for (let i = 1; i <= rightBalCount; i += 1) {
      const bz = rightGuardStartZ + (i / (rightBalCount + 1)) * rightGuardLen;
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: balusterT,
            depthMeters: balusterW,
            thicknessMeters: balusterH,
            shape: 'rectangle',
            bevelMeters: 0.002,
            lod: 2,
            style,
            yBottomMeters: balusterBaseY,
          }),
          guardSideX,
          0,
          bz,
        ),
      );
    }

    // Head (-Z) & Foot (+Z) upper slatted balusters
    const endBalCount = lod === 2 ? 3 : Math.max(4, Math.round(crossLen / 0.16));
    for (const sz of [-1, 1] as const) {
      const endZ = sz * (halfL - postW * 0.5);
      for (let i = 1; i <= endBalCount; i += 1) {
        const bx = -crossLen * 0.5 + (i / (endBalCount + 1)) * crossLen;
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: balusterW,
              depthMeters: balusterT,
              thicknessMeters: balusterH,
              shape: 'rectangle',
              bevelMeters: 0.002,
              lod: 2,
              style,
              yBottomMeters: balusterBaseY,
            }),
            bx,
            0,
            endZ,
          ),
        );
      }
    }

    // Integrated Side Access Ladder on +X front-right, cleanly spaced from corner post & bracket-mounted to bed rails
    const ladderW = 0.36;
    const ladderOffsetOut = 0.036;
    const ladderX = halfW + ladderOffsetOut;
    // Center ladder inside the entry gap with clear clearance from both the front corner post and guardrail post
    const ladderCenterZ = rightGuardEndZ + ladderGapLen * 0.52;
    const ladderTopY = upperDeckY + mattressT * 0.55;
    const stileZ1 = ladderCenterZ - ladderW * 0.5;
    const stileZ2 = ladderCenterZ + ladderW * 0.5;

    for (const lz of [stileZ1, stileZ2] as const) {
      frameParts.push(
        buildTaperedPostMesh({
          bottomWidthMeters: 0.03,
          bottomDepthMeters: 0.052,
          topWidthMeters: 0.03,
          topDepthMeters: 0.052,
          heightMeters: ladderTopY,
          bottomCenterX: ladderX,
          bottomCenterZ: lz,
          topCenterX: ladderX,
          topCenterZ: lz,
          yBottomMeters: 0,
          isRound: false,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
      // Solid steel mounting brackets tying each ladder stile cleanly into both lower and upper bed side rails
      for (const bracketY of [railBottomY + railH * 0.5, upperRailBottomY + upperRailH * 0.5] as const) {
        hardwareParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: ladderOffsetOut + 0.02,
              depthMeters: 0.036,
              thicknessMeters: 0.024,
              shape: 'rectangle',
              bevelMeters: 0.003,
              lod: 2,
              style,
              yBottomMeters: bracketY - 0.012,
            }),
            halfW + ladderOffsetOut * 0.45,
            0,
            lz,
          ),
        );
      }
    }

    // Wide beveled wooden ladder treads mortised between the stiles (with subtle metallic side pin caps)
    const rungCount = 5;
    const rungSpanY = upperRailTopY - 0.14;
    for (let r = 1; r <= rungCount; r += 1) {
      const ry = 0.18 + ((r - 1) / Math.max(1, rungCount - 1)) * (rungSpanY - 0.18);
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.044,
            depthMeters: ladderW - 0.018,
            thicknessMeters: 0.026,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.006,
            bevelMeters: 0.004,
            lod: lod === 0 ? 1 : lod,
            style,
            yBottomMeters: ry,
          }),
          ladderX,
          0,
          ladderCenterZ,
        ),
      );
      if (lod < 2) {
        for (const lz of [stileZ1, stileZ2] as const) {
          hardwareParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: 0.008,
                depthMeters: 0.012,
                thicknessMeters: 0.012,
                shape: 'rectangle',
                bevelMeters: 0.002,
                lod: 2,
                style,
                yBottomMeters: ry + 0.007,
              }),
              ladderX + 0.016,
              0,
              lz,
            ),
          );
        }
      }
    }

    // Upper Bunk Mattress, Blanket & Pillow
    const upperBedding = buildBeddingTier({
      mattressW,
      mattressL,
      mattressCenterZ,
      deckY: upperDeckY,
      mattressThickness: mattressT,
      pillowCount: Math.min(2, params.pillowCount),
      hasBlanket: params.hasBlanket,
      lod,
      style,
    });
    allMattressMeshes.push(...upperBedding.mattressMeshes, ...upperBedding.pillowMeshes);
    allBlanketMeshes.push(...upperBedding.blanketMeshes);
  }

  // 6. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(
    recipe,
    'perimeter-trim',
    designStyle === 'atompunk',
  );
  const statusLightsEnabled = isComponentInstanceEnabled(
    recipe,
    'status-lights',
    designStyle === 'atompunk',
  );

  if (designStyle === 'atompunk' && lod < 2) {
    if (trimEnabled) {
      const trimWidth = readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.014);
      const trimDepth = readComponentParamNumber(recipe, 'perimeter-trim', 'depthMeters', 0.012);
      const profileRaw = readComponentParamString(recipe, 'perimeter-trim', 'profile', 'rounded');
      const profile = profileRaw === 'flat' || profileRaw === 'beveled' ? profileRaw : 'rounded';
      const rimW = isPlatform ? totalW + 0.138 : totalW + 0.012;
      const rimL = isPlatform ? totalL + 0.1 : totalL + 0.012;
      const bezel = buildPerimeterTrimComponent({
        widthMeters: rimW,
        spanMeters: rimL,
        trimThicknessMeters: Math.max(0.006, trimWidth * 0.55),
        trimDepthMeters: Math.max(0.012, trimDepth * 1.4),
        cornerRadiusMeters: isPlatform ? 0.092 : 0.024,
        orientation: 'xz',
        profile,
        lod: 1,
        style,
      });
      hardwareParts.push(translateMesh(bezel, 0, railBottomY + railH * 0.5, 0));
    }

    if (statusLightsEnabled) {
      const cluster = buildLightStripComponent({
        orientation: 'horizontal',
        slotCount: 4,
        slotLengthMeters: 0.036,
        slotWidthMeters: 0.009,
        slotDepthMeters: 0.007,
        spacingMeters: 0.022,
        withChromeSurround: true,
        lod: 1,
        style,
      });
      const lightY = hasHeadboard ? headBottomY + headSpanH * 0.78 : railBottomY + railH * 0.5;
      const lightZ = hasHeadboard ? headZ + 0.028 : halfL + (isPlatform ? 0.05 : 0.006);
      builder.addPart({
        partId: 'atompunk-bed-status-pocket',
        parentId: 'bed-frame',
        label: 'Atompunk Bed Status Pocket',
        materialSlot: 'hardware',
        material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
        mesh: translateMesh(cluster.darkPocketMesh, 0, lightY, lightZ),
      });
      builder.addPart({
        partId: 'atompunk-bed-status-lenses',
        parentId: 'bed-frame',
        label: 'Atompunk Bed Status Lenses',
        materialSlot: 'bedding',
        material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
        mesh: translateMesh(cluster.glowLensMesh, 0, lightY, lightZ),
      });
      if (cluster.bezelMesh) {
        hardwareParts.push(translateMesh(cluster.bezelMesh, 0, lightY, lightZ));
      }
    }
  }

  const sideGearsEnabled = isComponentInstanceEnabled(
    recipe,
    'side-gears',
    designStyle === 'steampunk',
  );
  const steamConduitEnabled = isComponentInstanceEnabled(
    recipe,
    'steam-conduit',
    designStyle === 'steampunk',
  );

  if (designStyle === 'steampunk' && lod < 2) {
    hardwareParts.push(
      buildRivetedCornerBracketsMesh({
        widthMeters: totalW,
        heightMeters: railH,
        depthMeters: totalL,
        yBottomMeters: railBottomY,
        bracketLengthMeters: Math.min(0.08, railH * 0.8),
        thicknessMeters: 0.006,
        includeBottom: true,
        includeTop: false,
      }),
    );

    if (sideGearsEnabled) {
      const gearR = Math.max(
        0.04,
        Math.min(0.095, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.072)),
      );
      const teeth = Math.max(
        8,
        Math.min(16, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 12))),
      );
      const gThick = Math.max(
        0.01,
        Math.min(0.024, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.016)),
      );
      const mainGear = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: gThick,
        teethCount: teeth,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const gearY = railBottomY + railH * 0.52;
      const flankX = halfW + gThick * 0.5 + 0.004;
      for (const sx of [-1, 1] as const) {
        hardwareParts.push(translateMesh(mainGear, sx * flankX, gearY, -halfL * 0.35));
      }
    }

    if (steamConduitEnabled) {
      const pipeR = Math.max(
        0.01,
        Math.min(0.022, readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.014)),
      );
      const pipeX = halfW + pipeR + 0.01;
      const pipeMesh = buildTubeComponent({
        points: [
          [-pipeX, railBottomY + railH * 0.5, -halfL + 0.14],
          [-pipeX, railBottomY + railH * 0.5, halfL - 0.14],
        ],
        pipeRadiusMeters: pipeR,
        lod: 1,
        style,
      });
      builder.addPart({
        partId: 'steampunk-steam-conduit',
        parentId: 'bed-frame',
        label: 'Steampunk Side Steam Conduit',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('burnished-copper', { tintSeed: hardwareSeed }),
        mesh: pipeMesh,
      });
    }
  }

  // 7. Assemble Parts
  builder.addPart({
    partId: 'bed-frame',
    parentId: null,
    label: 'Bed Structural Frame',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameParts),
    pivot: [0, 0, 0],
  });

  builder.addPart({
    partId: 'bed-mattress',
    parentId: 'bed-frame',
    label: 'Mattress & Pillows',
    materialSlot: 'mattress',
    material: resolvedMattressMaterial,
    mesh: mergeMeshes(allMattressMeshes),
  });

  if (allBlanketMeshes.length > 0) {
    builder.addPart({
      partId: 'bed-bedding',
      parentId: 'bed-mattress',
      label: 'Blanket & Upholstery Accents',
      materialSlot: 'bedding',
      material: beddingMaterial,
      mesh: mergeMeshes(allBlanketMeshes),
    });
  }

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'bed-hardware',
      parentId: 'bed-frame',
      label: 'Bed Hardware & Trim',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  // 8. Internal Sockets, Support Surfaces, and World Connectors
  builder.addInternalSocket({
    id: 'frame-perimeter',
    ownerPartId: 'bed-frame',
    socketType: 'edge',
    position: [0, railBottomY + railH * 0.5, 0],
    normal: [0, 1, 0],
    compatibleTags: ['perimeter-trim'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'headboard-front',
    ownerPartId: 'bed-frame',
    socketType: 'surface',
    position: [0, headBottomY + headSpanH * 0.78, headZ + 0.028],
    normal: [0, 0, 1],
    compatibleTags: ['light-strip'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'frame-flanks',
    ownerPartId: 'bed-frame',
    socketType: 'surface',
    position: [halfW, railBottomY + railH * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'tube'],
    isRequired: false,
  });

  const lowerTopY = deckY + mattressT;
  const mHalfW = mattressW * 0.48;
  const mMinZ = mattressCenterZ - mattressL * 0.46;
  const mMaxZ = mattressCenterZ + mattressL * 0.46;
  const mattressPoly: readonly VectorTuple[] = [
    [-mHalfW, lowerTopY, mMinZ],
    [mHalfW, lowerTopY, mMinZ],
    [mHalfW, lowerTopY, mMaxZ],
    [-mHalfW, lowerTopY, mMaxZ],
  ];
  builder.addSupportSurface({
    id: 'mattress-top',
    polygon: mattressPoly,
    normal: [0, 1, 0],
    elevationMeters: lowerTopY,
  });

  if (isBunk) {
    const upperTopY = upperDeckY + mattressT;
    builder.addSupportSurface({
      id: 'upper-mattress-top',
      polygon: [
        [-mHalfW, upperTopY, mMinZ],
        [mHalfW, upperTopY, mMinZ],
        [mHalfW, upperTopY, mMaxZ],
        [-mHalfW, upperTopY, mMaxZ],
      ],
      normal: [0, 1, 0],
      elevationMeters: upperTopY,
    });
  }

  builder.addConnector({
    id: 'floor-anchor',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'ground', 'interior-surface'],
  });
  builder.addConnector({
    id: 'wall-back',
    type: 'surface',
    position: [0, headTopY * 0.5, -halfL],
    rotation: [0, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['wall', 'interior-wall'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
