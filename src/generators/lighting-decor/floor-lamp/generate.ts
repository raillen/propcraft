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
  FLOOR_LAMP_DEFAULT_PARAMETERS,
  FLOOR_LAMP_GENERATOR_ID,
  FLOOR_LAMP_GENERATOR_VERSION,
  type FloorLampParameters,
} from '../../../model/families/lighting-decor/floor-lamp';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildLevelingGlideMesh, buildTurnedKnobMesh } from '../../shared/detail-primitives';
import { buildLightBulbMesh, buildShadeSpiderFitterMesh } from '../../shared/lamp-hardware';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh, buildTaperedPostMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildAnnularRimMesh, buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function sampleCubicBezierYZ(
  p0: readonly [number, number],
  p1: readonly [number, number],
  p2: readonly [number, number],
  p3: readonly [number, number],
  segments: number,
): VectorTuple[] {
  const out: VectorTuple[] = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const omt = 1 - t;
    const y =
      omt * omt * omt * p0[0] +
      3 * omt * omt * t * p1[0] +
      3 * omt * t * t * p2[0] +
      t * t * t * p3[0];
    const z =
      omt * omt * omt * p0[1] +
      3 * omt * omt * t * p1[1] +
      3 * omt * t * t * p2[1] +
      t * t * t * p3[1];
    out.push([0, y, z]);
  }
  return out;
}

function buildWeightedFloorBaseMeshes(options: {
  readonly baseShape: FloorLampParameters['baseShape'];
  readonly baseR: number;
  readonly discH: number;
  readonly centerZ: number;
  readonly radialSegs: number;
  readonly lod: 0 | 1 | 2;
  readonly style: AssetRecipe<FloorLampParameters>['artisticStyle'];
}): { readonly baseParts: MeshData[]; readonly hardwareParts: MeshData[] } {
  const { baseShape, baseR, discH, centerZ, radialSegs, lod, style } = options;
  const baseParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  if (baseShape === 'square-plinth') {
    const plinthW = baseR * 1.88;
    const step1H = discH * 0.72;
    const step2H = discH * 0.34;
    baseParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: plinthW,
          depthMeters: plinthW,
          thicknessMeters: step1H,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.012,
          bevelMeters: 0.004,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        centerZ,
      ),
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: plinthW * 0.74,
          depthMeters: plinthW * 0.74,
          thicknessMeters: step2H,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.01,
          bevelMeters: 0.003,
          lod: 2,
          style,
          yBottomMeters: step1H - 0.002,
        }),
        0,
        0,
        centerZ,
      ),
    );
  } else if (baseShape === 'four-star') {
    const hubH = Math.max(0.052, discH * 1.2);
    baseParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0.018, radius: 0.044 },
            { y: hubH, radius: 0.032 },
          ],
          radialSegments: lod === 2 ? 6 : 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        0,
        centerZ,
      ),
    );
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) * 0.5;
      const gx = Math.cos(ang) * baseR;
      const gz = centerZ + Math.sin(ang) * baseR;
      baseParts.push(
        buildTaperedPostMesh({
          bottomCenterX: gx,
          bottomCenterZ: gz,
          topCenterX: Math.cos(ang) * 0.032,
          topCenterZ: centerZ + Math.sin(ang) * 0.032,
          yBottomMeters: 0.01,
          heightMeters: hubH - 0.02,
          bottomWidthMeters: 0.022,
          bottomDepthMeters: 0.022,
          topWidthMeters: 0.03,
          topDepthMeters: 0.03,
          isRound: false,
          lod: 2,
          style,
        }),
      );
      hardwareParts.push(
        translateMesh(
          buildLevelingGlideMesh({
            radiusMeters: 0.016,
            heightMeters: 0.014,
            lod: 2,
            style,
          }),
          gx,
          0,
          gz,
        ),
      );
    }
  } else {
    baseParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: baseR },
            { y: discH * 0.45, radius: baseR * 0.97 },
            { y: discH * 0.82, radius: baseR * 0.78 },
            { y: discH, radius: baseR * 0.3 },
          ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
        0,
        0,
        centerZ,
      ),
    );
  }

  return { baseParts, hardwareParts };
}

export function generateFloorLampAsset(
  recipe: AssetRecipe<FloorLampParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<FloorLampParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    FLOOR_LAMP_GENERATOR_ID,
    FLOOR_LAMP_GENERATOR_VERSION,
    'body',
  );
  const baseSeed = deriveSubSeedInt(
    recipe.seed,
    FLOOR_LAMP_GENERATOR_ID,
    FLOOR_LAMP_GENERATOR_VERSION,
    'base',
  );
  const shadeSeed = deriveSubSeedInt(
    recipe.seed,
    FLOOR_LAMP_GENERATOR_ID,
    FLOOR_LAMP_GENERATOR_VERSION,
    'shade',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    FLOOR_LAMP_GENERATOR_ID,
    FLOOR_LAMP_GENERATOR_VERSION,
    'hardware',
  );

  const isMetalBody =
    params.bodyMaterial.startsWith('metal-') || params.bodyMaterial === 'fantasy-ornate';
  const isMetalBase =
    params.baseMaterial.startsWith('metal-') || params.baseMaterial === 'fantasy-ornate';
  const isMetalShade =
    params.shadeMaterial.startsWith('metal-') || params.shadeMaterial === 'fantasy-ornate';
  const isGlassShade = params.shadeMaterial === 'glass-clear';

  const rawBody: PartMaterialSpec = {
    preset: params.bodyMaterial,
    baseColor: params.bodyColor,
    roughness: params.roughness,
    metalness: params.bodyMaterial === 'metal-chrome' ? 0.94 : isMetalBody ? 0.84 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.bodyMaterial === 'metal-iron' && params.wearRatio > 0.4 ? params.wearRatio * 0.2 : 0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawBase: PartMaterialSpec = {
    preset: params.baseMaterial,
    baseColor: params.baseColor,
    roughness: params.baseMaterial === 'stone-marble' ? 0.26 : params.roughness,
    metalness: params.baseMaterial === 'metal-chrome' ? 0.94 : isMetalBase ? 0.82 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.8,
    rust: 0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: baseSeed,
  };

  const rawShade: PartMaterialSpec = {
    preset: params.shadeMaterial,
    baseColor: params.shadeColor,
    roughness:
      params.shadeMaterial === 'fabric-woven'
        ? 0.88
        : isGlassShade
          ? 0.14
          : params.roughness,
    metalness: params.shadeMaterial === 'metal-chrome' ? 0.92 : isMetalShade ? 0.8 : 0.0,
    textureScale:
      params.shadeMaterial === 'fabric-woven' ? params.textureScale * 2.0 : params.textureScale,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: params.colorVariation,
    finish: params.shadeMaterial === 'fabric-woven' ? 'matte' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: shadeSeed,
    opacity: isGlassShade ? 0.72 : 1.0,
    ...(params.isLit && (params.shadeMaterial === 'fabric-woven' || isGlassShade)
      ? { emissiveIntensity: Math.min(0.45, params.emissiveStrength * 0.22) }
      : {}),
  };

  const rawHardware: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness: params.hardwareMaterial === 'metal-chrome' ? 0.14 : 0.3,
    metalness: 0.92,
    textureScale: 1.0,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: 0.02,
    finish: params.hardwareMaterial === 'metal-chrome' ? 'gloss' : 'satin',
    grainDirection: 'vertical',
    tintSeed: hardwareSeed,
  };

  const bodyMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'burnished-copper',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawBody, {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: FLOOR_LAMP_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: FLOOR_LAMP_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const baseMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBase, {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.baseColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'base'),
    }),
    {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.baseColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'base') : undefined,
    },
  );

  const shadeMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawShade, {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.shadeColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'shade'),
    }),
    {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.shadeColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'shade') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: FLOOR_LAMP_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: FLOOR_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const bulbMaterial: PartMaterialSpec = params.isLit
    ? designStyle === 'steampunk'
      ? {
          ...createSteampunkMaterial('edison-glow', { tintSeed: bodySeed }),
          emissiveIntensity: params.emissiveStrength,
        }
      : {
          preset: 'display-glass',
          baseColor: params.glowColor,
          roughness: 0.14,
          metalness: 0.0,
          textureScale: 1.0,
          wear: 0.0,
          rust: 0.0,
          colorVariation: 0.0,
          finish: 'gloss',
          screenPattern: 'solid-color',
          emissiveIntensity: params.emissiveStrength,
          grainDirection: 'vertical',
          tintSeed: hardwareSeed,
        }
    : {
        preset: 'glass-clear',
        baseColor: '#d9dfe6',
        roughness: 0.12,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.0,
        finish: 'gloss',
        opacity: 0.72,
        grainDirection: 'vertical',
        tintSeed: hardwareSeed,
      };

  const builder = createAssemblyBuilder();

  const totalH = params.heightMeters;
  const baseR = params.baseRadiusMeters;
  const shadeR = params.shadeRadiusMeters;
  const shadeH = params.shadeHeightMeters;
  const radialSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(20, lod, style, 8)));

  const baseParts: MeshData[] = [];
  const stemParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const localHeadHardwareParts: MeshData[] = [];

  let baseCenterZ = 0;
  let baseTopY = 0.04;
  let collarPos: VectorTuple = [0, totalH * 0.52, 0];
  let headPivot: VectorTuple = [0, totalH - shadeH * 0.5, 0];
  let headSwivelOriginLocalY = 0;
  let headPitchRad = 0;
  let footprintR = baseR;

  // 1. Base & Stem Architecture (strictly grounded at Y = 0)
  if (params.lampStyle === 'arc') {
    const reach = params.arcReachMeters;
    baseCenterZ = -reach * 0.42;
    const headZ = reach * 0.58;
    const plinthH = Math.max(0.16, Math.min(0.32, totalH * 0.16));
    baseTopY = plinthH;
    footprintR = baseR;

    const arcBase = buildWeightedFloorBaseMeshes({
      baseShape: params.baseShape,
      baseR,
      discH: plinthH,
      centerZ: baseCenterZ,
      radialSegs,
      lod,
      style,
    });
    baseParts.push(...arcBase.baseParts);
    hardwareParts.push(...arcBase.hardwareParts);
    // Socket collar exiting counterweight plinth
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.028 },
            { y: 0.045, radius: 0.022 },
          ],
          radialSegments: 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        plinthH - 0.005,
        baseCenterZ,
      ),
    );

    // Smooth cubic Bezier sweeping arc stem terminating cleanly at exterior top swivel knuckle of shade
    const headY = Math.max(plinthH + shadeH + 0.35, totalH - shadeH * 0.65);
    headPivot = [0, headY, headZ];
    const peakY = totalH;
    const arcEndLocalY = params.shadeShape === 'dome' ? shadeH * 0.57 : shadeH * 0.52;
    headSwivelOriginLocalY = arcEndLocalY;
    headPitchRad = -degreesToRadians(params.headTiltDegrees ?? 0);
    const arcSegs = lod === 2 ? 6 : lod === 1 ? 9 : 13;
    const arcPath = sampleCubicBezierYZ(
      [plinthH + 0.02, baseCenterZ],
      [peakY * 0.96, baseCenterZ],
      [peakY * 1.06, headZ - reach * 0.14],
      [headY + arcEndLocalY, headZ],
      arcSegs,
    );
    stemParts.push(
      buildSweepTubeMesh({
        path: arcPath,
        radiusXMeters: 0.015,
        capEnds: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );
    // Exterior swivel knuckle + internal hanging socket strictly ABOVE the downward bulb (rotates cleanly with headTiltDegrees!)
    if (lod < 2) {
      const couplerTopLocalY = arcEndLocalY + 0.008;
      const couplerBotLocalY = params.shadeShape === 'dome' ? shadeH * 0.4 : shadeH * 0.34;
      localHeadHardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.019 },
              { y: Math.max(0.02, couplerTopLocalY - couplerBotLocalY - 0.025), radius: 0.023 },
              { y: Math.max(0.032, couplerTopLocalY - couplerBotLocalY), radius: 0.02 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          couplerBotLocalY,
          0,
        ),
      );
      hardwareParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -0.02, radius: 0.014 },
                { y: 0.02, radius: 0.014 },
              ],
              radialSegments: 8,
              capBottom: true,
              capTop: true,
            }),
            0,
            0,
            Math.PI * 0.5,
          ),
          0,
          headY + arcEndLocalY,
          headZ,
        ),
      );
    }
    const sampledCollar = arcPath[Math.max(1, Math.floor(arcPath.length * 0.35))];
    collarPos = sampledCollar
      ? [sampledCollar[0], sampledCollar[1], sampledCollar[2]]
      : [0, plinthH + (peakY - plinthH) * 0.48, baseCenterZ];
  } else if (params.lampStyle === 'tripod') {
    const spreadR = params.tripodSpreadMeters;
    footprintR = spreadR;
    const hubY = Math.max(0.75, totalH - shadeH - 0.14);
    const topLegR = 0.042;
    baseTopY = 0.02;
    collarPos = [0, hubY, 0];
    headPivot = [0, totalH - shadeH * 0.5, 0];

    // Three symmetrically splayed wooden/metallic tripod legs strictly grounded at Y = 0
    for (let i = 0; i < 3; i += 1) {
      const angle = (i * Math.PI * 2) / 3 - Math.PI * 0.5;
      const bx = Math.cos(angle) * spreadR;
      const bz = Math.sin(angle) * spreadR;
      const tx = Math.cos(angle) * topLegR;
      const tz = Math.sin(angle) * topLegR;

      stemParts.push(
        buildTaperedPostMesh({
          bottomWidthMeters: 0.022,
          bottomDepthMeters: 0.022,
          topWidthMeters: 0.032,
          topDepthMeters: 0.032,
          heightMeters: hubY,
          bottomCenterX: bx,
          bottomCenterZ: bz,
          topCenterX: tx,
          topCenterZ: tz,
          yBottomMeters: 0,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
      // Level metallic foot cap pad at Y = 0
      if (lod < 2) {
        hardwareParts.push(
          translateMesh(
            buildLevelingGlideMesh({
              radiusMeters: 0.0155,
              heightMeters: 0.018,
              lod: 2,
              style,
            }),
            bx,
            0,
            bz,
          ),
        );
      }
    }

    // Central turned hub collar uniting the 3 legs
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.025, radius: 0.046 },
            { y: 0.015, radius: 0.056 },
            { y: 0.045, radius: 0.042 },
            { y: 0.07, radius: 0.024 },
          ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
        0,
        hubY - 0.015,
        0,
      ),
    );
    // Central vertical riser terminating cleanly at the upright E26 socket base inside the shade
    const riserTopY = headPivot[1] - shadeH * 0.34;
    stemParts.push(
      buildTaperedPostMesh({
        bottomWidthMeters: 0.024,
        bottomDepthMeters: 0.024,
        topWidthMeters: 0.02,
        topDepthMeters: 0.02,
        heightMeters: Math.max(0.1, riserTopY - hubY),
        bottomCenterX: 0,
        bottomCenterZ: 0,
        topCenterX: 0,
        topCenterZ: 0,
        yBottomMeters: hubY,
        isRound: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );
    // Gleaming metallic upright E26 socket cup atop the tripod riser
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.008, radius: 0.024 },
            { y: 0.014, radius: 0.027 },
            { y: 0.026, radius: 0.023 },
            { y: 0.052, radius: 0.02 },
          ],
          radialSegments: 12,
          capBottom: true,
          capTop: true,
        }),
        0,
        riserTopY,
        0,
      ),
    );
  } else if (params.lampStyle === 'pharmacy') {
    const reach = params.arcReachMeters;
    baseCenterZ = -reach * 0.26;
    const headZ = baseCenterZ + reach;
    const discH = 0.044;
    baseTopY = discH;
    footprintR = baseR;

    const pharmBase = buildWeightedFloorBaseMeshes({
      baseShape: params.baseShape,
      baseR,
      discH,
      centerZ: baseCenterZ,
      radialSegs,
      lod,
      style,
    });
    baseParts.push(...pharmBase.baseParts);
    hardwareParts.push(...pharmBase.hardwareParts);

    const headY = Math.max(discH + shadeH + 0.35, totalH - shadeH * 0.68);
    const arcEndLocalY = params.shadeShape === 'dome' ? shadeH * 0.57 : shadeH * 0.52;
    headPivot = [0, headY, headZ];
    headSwivelOriginLocalY = arcEndLocalY;
    headPitchRad = -degreesToRadians(params.headTiltDegrees ?? 0);

    const elbowY = Math.min(totalH - 0.02, headY + arcEndLocalY + 0.14);
    collarPos = [0, discH + (elbowY - discH) * 0.52, baseCenterZ];

    // Vertical lower + upper telescoping stem column aligned to baseCenterZ
    stemParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: discH * 0.85, radius: 0.022 },
            { y: collarPos[1], radius: 0.016 },
            { y: collarPos[1] + 0.03, radius: 0.012 },
            { y: elbowY - 0.01, radius: 0.012 },
          ],
          radialSegments: lod === 2 ? 6 : 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        0,
        baseCenterZ,
      ),
    );
    // Locking telescoping clutch collar & upper elbow joint
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.022, radius: 0.019 },
            { y: 0.022, radius: 0.019 },
          ],
          radialSegments: lod === 2 ? 6 : 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        collarPos[1],
        baseCenterZ,
      ),
      ...(lod === 0 && style !== 'retro-ps1'
        ? [
            translateMesh(
              buildTurnedKnobMesh({
                radiusMeters: 0.0085,
                lengthMeters: 0.018,
                axis: 'x',
                fluted: true,
                lod: 2,
                style,
              }),
              0.017,
              collarPos[1],
              baseCenterZ,
            ),
          ]
        : []),
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: -0.02, radius: 0.016 },
              { y: 0.02, radius: 0.016 },
            ],
            radialSegments: lod === 2 ? 6 : 8,
            capBottom: true,
            capTop: true,
          }),
          0,
          0,
          Math.PI * 0.5,
        ),
        0,
        elbowY,
        baseCenterZ,
      ),
    );
    // Cantilevered gooseneck arm descending slightly to the swiveling task head
    const armSegs = lod === 2 ? 4 : 6;
    const armPath = sampleCubicBezierYZ(
      [elbowY, baseCenterZ],
      [elbowY + 0.035, baseCenterZ + reach * 0.32],
      [headY + arcEndLocalY + 0.075, headZ - reach * 0.14],
      [headY + arcEndLocalY, headZ],
      armSegs,
    );
    stemParts.push(
      buildSweepTubeMesh({
        path: armPath,
        radiusXMeters: 0.011,
        capEnds: true,
        lod: lod === 2 ? 2 : 1,
        style,
      }),
    );
    if (lod < 2) {
      hardwareParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -0.018, radius: 0.013 },
                { y: 0.018, radius: 0.013 },
              ],
              radialSegments: 8,
              capBottom: true,
              capTop: true,
            }),
            0,
            0,
            Math.PI * 0.5,
          ),
          0,
          headY + arcEndLocalY,
          headZ,
        ),
      );
    }
  } else if (params.lampStyle === 'tree-multi') {
    const discH = 0.044;
    baseTopY = discH;
    footprintR = baseR;

    const treeBase = buildWeightedFloorBaseMeshes({
      baseShape: params.baseShape,
      baseR,
      discH,
      centerZ: 0,
      radialSegs,
      lod,
      style,
    });
    baseParts.push(...treeBase.baseParts);
    hardwareParts.push(...treeBase.hardwareParts);

    const hubY = totalH * 0.52;
    collarPos = [0, hubY, 0];
    headPivot = [0, totalH - shadeH * 0.5, 0];

    // Central vertical trunk rising to 3-branch splitter manifold
    stemParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: discH * 0.85, radius: 0.026 },
          { y: hubY - 0.02, radius: 0.018 },
          { y: hubY + 0.04, radius: 0.016 },
        ],
        radialSegments: lod === 2 ? 6 : 10,
        capBottom: true,
        capTop: true,
      }),
    );
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.025, radius: 0.026 },
            { y: 0.018, radius: 0.032 },
            { y: 0.052, radius: 0.022 },
          ],
          radialSegments: lod === 2 ? 6 : 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        hubY,
        0,
      ),
    );
  } else {
    // Classic Column or Uplight Torchiere
    const isTorchiere = params.lampStyle === 'torchiere';
    const discH = 0.042;
    baseTopY = discH;
    footprintR = baseR;

    const colBase = buildWeightedFloorBaseMeshes({
      baseShape: params.baseShape,
      baseR,
      discH,
      centerZ: 0,
      radialSegs,
      lod,
      style,
    });
    baseParts.push(...colBase.baseParts);
    hardwareParts.push(...colBase.hardwareParts);

    headPivot = [0, totalH - shadeH * 0.5, 0];
    const stemTopY =
      isTorchiere && params.shadeShape === 'uplight-bowl'
        ? totalH - shadeH + 0.012
        : headPivot[1] - shadeH * 0.34;
    collarPos = [0, discH + (stemTopY - discH) * 0.58, 0];

    // Turned slender column with decorative mid-ring & neck collar
    stemParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: discH * 0.85, radius: 0.026 },
          { y: discH + 0.05, radius: 0.017 },
          { y: collarPos[1] - 0.02, radius: 0.015 },
          { y: collarPos[1], radius: 0.021 },
          { y: collarPos[1] + 0.02, radius: 0.015 },
          { y: stemTopY, radius: 0.014 },
        ],
        radialSegments: Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8))),
        capBottom: true,
        capTop: true,
      }),
    );

    // Upper socket chalice / collar seating the uplight bowl or spider fitter + upright bulb
    const isBowlMounted = isTorchiere && params.shadeShape === 'uplight-bowl';
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: isBowlMounted
            ? [
                { y: -0.016, radius: 0.022 },
                { y: 0.012, radius: Math.max(0.036, shadeR * 0.27) },
                { y: 0.036, radius: 0.024 },
                { y: 0.052, radius: 0.02 },
              ]
            : [
                { y: -0.01, radius: 0.022 },
                { y: 0.014, radius: 0.027 },
                { y: 0.028, radius: 0.023 },
                { y: 0.052, radius: 0.02 },
              ],
          radialSegments: 12,
          capBottom: true,
          capTop: true,
        }),
        0,
        stemTopY,
        0,
      ),
    );

    // Subtle foot dimmer button on base in LOD0/1
    if (lod < 2) {
      hardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.012 },
              { y: 0.012, radius: 0.01 },
            ],
            radialSegments: 8,
            capBottom: true,
            capTop: true,
          }),
          0,
          discH * 0.72,
          baseR * 0.62,
        ),
      );
    }
  }

  // 2. Hollow Shade Profile + Physical 3-Spoke Metallic Spider Wire Fitter
  const isTreeMulti = params.lampStyle === 'tree-multi';
  const shadeWall = 0.006;
  let localShade: MeshData;
  const isArcHanging =
    params.lampStyle === 'arc' || params.lampStyle === 'pharmacy' || isTreeMulti;
  const isUplight = params.shadeShape === 'uplight-bowl';
  const bulbOrientation: 'up' | 'down' = isArcHanging ? 'down' : 'up';

  // Local Y where the bulb's screw collar seats cleanly against the metallic socket
  let bulbSocketLocalY = isArcHanging ? shadeH * 0.34 : -shadeH * 0.34 + 0.048;

  if (params.shadeShape === 'uplight-bowl') {
    const bowlSegs = isTreeMulti
      ? (lod === 2 ? 5 : lod === 1 ? 8 : 10)
      : Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
    const neckR = Math.max(0.03, shadeR * 0.24);
    const outerWall = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.5, radius: neckR },
        { y: -shadeH * 0.15, radius: shadeR * 0.66 },
        { y: shadeH * 0.26, radius: shadeR * 0.94 },
        { y: shadeH * 0.5, radius: shadeR },
      ],
      radialSegments: bowlSegs,
      capBottom: true,
      capTop: false,
    });
    const innerWall = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.44, radius: Math.max(0.018, neckR - shadeWall) },
        { y: -shadeH * 0.12, radius: Math.max(0.02, shadeR * 0.64 - shadeWall) },
        { y: shadeH * 0.24, radius: Math.max(0.02, shadeR * 0.92 - shadeWall) },
        { y: shadeH * 0.5, radius: Math.max(0.02, shadeR - shadeWall) },
      ],
      radialSegments: bowlSegs,
      invertNormals: true,
      capBottom: true,
      capTop: false,
    });
    const topRim = buildAnnularRimMesh({
      yMeters: shadeH * 0.5,
      innerRadiusMeters: Math.max(0.02, shadeR - shadeWall),
      outerRadiusMeters: shadeR,
      radialSegments: bowlSegs,
      normalY: 1,
    });
    localShade = mergeMeshes([outerWall, innerWall, topRim]);
    if (!isArcHanging) {
      bulbSocketLocalY =
        params.lampStyle === 'torchiere' ? -shadeH * 0.5 + 0.06 : -shadeH * 0.34 + 0.048;
    } else {
      // If randomized to arc + uplight-bowl, add top 3-spoke spider fitter hanging from arc coupler
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: shadeH * 0.42,
          outerYMeters: shadeH * 0.44,
          innerCollarRadiusMeters: 0.022,
          outerRimRadiusMeters: shadeR - shadeWall,
          wireRadiusMeters: 0.003,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    }
  } else if (params.shadeShape === 'dome') {
    const domeSegs = isTreeMulti
      ? (lod === 2 ? 5 : lod === 1 ? 8 : 10)
      : lod === 2 ? 6 : Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
    const latRings = isTreeMulti
      ? (lod === 2 ? 2 : lod === 1 ? 3 : 4)
      : lod === 2 ? 3 : lod === 1 ? 6 : 8;
    const baseY = -shadeH * 0.42;
    const outerProfile: { y: number; radius: number }[] = [];
    const innerProfile: { y: number; radius: number }[] = [];
    for (let i = 0; i <= latRings; i += 1) {
      const t = i / latRings;
      const phi = t * Math.PI * 0.5;
      const outerR = Math.max(0.012, Math.cos(phi) * shadeR);
      const innerR = Math.max(0.008, Math.cos(phi) * Math.max(0.02, shadeR - shadeWall));
      outerProfile.push({
        y: baseY + Math.sin(phi) * shadeH,
        radius: outerR,
      });
      innerProfile.push({
        y: baseY + Math.sin(phi) * Math.max(0.04, shadeH - shadeWall),
        radius: innerR,
      });
    }
    const outerDome = buildRevolutionSurfaceMesh({
      profile: outerProfile,
      radialSegments: domeSegs,
      capBottom: false,
      capTop: true,
    });
    const innerDome = buildRevolutionSurfaceMesh({
      profile: innerProfile,
      radialSegments: domeSegs,
      invertNormals: true,
      capBottom: false,
      capTop: true,
    });
    const botRim = buildAnnularRimMesh({
      yMeters: baseY,
      innerRadiusMeters: Math.max(0.02, shadeR - shadeWall),
      outerRadiusMeters: shadeR,
      radialSegments: domeSegs,
      normalY: -1,
    });
    localShade = mergeMeshes([outerDome, innerDome, botRim]);

    if (isArcHanging) {
      bulbSocketLocalY = shadeH * 0.4;
    } else {
      // Upright column/tripod carrying a dome: add physical internal 3-spoke metallic spider support!
      const spiderInnerY = -shadeH * 0.34 + 0.018;
      const spiderOuterY = baseY + shadeH * 0.24;
      const phiSpider = Math.asin(0.24);
      const innerRAtSpider = Math.max(0.04, Math.cos(phiSpider) * (shadeR - shadeWall));
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderInnerY,
          outerYMeters: spiderOuterY,
          innerCollarRadiusMeters: 0.025,
          outerRimRadiusMeters: innerRAtSpider,
          wireRadiusMeters: 0.003,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    }
  } else if (params.shadeShape === 'cone') {
    const coneSegs = isTreeMulti
      ? (lod === 2 ? 5 : lod === 1 ? 8 : 10)
      : lod === 2 ? 6 : Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
    const topR = Math.max(0.048, shadeR * 0.48);
    const innerTopR = Math.max(0.024, topR - shadeWall);
    const innerBotR = Math.max(0.028, shadeR - shadeWall);
    const outerWall = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.5, radius: shadeR },
        { y: shadeH * 0.5, radius: topR },
      ],
      radialSegments: coneSegs,
      capBottom: false,
      capTop: false,
    });
    const innerWall = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.5, radius: innerBotR },
        { y: shadeH * 0.5, radius: innerTopR },
      ],
      radialSegments: coneSegs,
      invertNormals: true,
      capBottom: false,
      capTop: false,
    });
    const topRim = buildAnnularRimMesh({
      yMeters: shadeH * 0.5,
      innerRadiusMeters: innerTopR,
      outerRadiusMeters: topR,
      radialSegments: coneSegs,
      normalY: 1,
    });
    const botRim = buildAnnularRimMesh({
      yMeters: -shadeH * 0.5,
      innerRadiusMeters: innerBotR,
      outerRadiusMeters: shadeR,
      radialSegments: coneSegs,
      normalY: -1,
    });
    localShade = mergeMeshes([outerWall, innerWall, topRim, botRim]);

    // Physical 3-spoke metallic spider wire fitter firmly anchoring the cone shade to the socket collar!
    if (!isTreeMulti) {
      const spiderY = isArcHanging ? shadeH * 0.4 : -shadeH * 0.34 + 0.018;
      const spiderOuterY = isArcHanging ? shadeH * 0.4 : Math.min(shadeH * 0.2, spiderY + 0.015);
      const frac = Math.max(0, Math.min(1, (spiderOuterY + shadeH * 0.5) / Math.max(0.01, shadeH)));
      const innerRAtSpider = innerBotR + (innerTopR - innerBotR) * frac;
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderY,
          outerYMeters: spiderOuterY,
          innerCollarRadiusMeters: 0.025,
          outerRimRadiusMeters: innerRAtSpider,
          wireRadiusMeters: 0.003,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    }
  } else {
    // Linen / Metal Drum Cylinder
    const drumSegs = isTreeMulti
      ? (lod === 2 ? 5 : lod === 1 ? 8 : 10)
      : lod === 2 ? 6 : Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
    const topR = shadeR * 0.96;
    const innerTopR = Math.max(0.025, topR - shadeWall);
    const innerBotR = Math.max(0.025, shadeR - shadeWall);
    const outerWall = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.5, radius: shadeR },
        { y: shadeH * 0.5, radius: topR },
      ],
      radialSegments: drumSegs,
      capBottom: false,
      capTop: false,
    });
    const innerWall = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.5, radius: innerBotR },
        { y: shadeH * 0.5, radius: innerTopR },
      ],
      radialSegments: drumSegs,
      invertNormals: true,
      capBottom: false,
      capTop: false,
    });
    const topRim = buildAnnularRimMesh({
      yMeters: shadeH * 0.5,
      innerRadiusMeters: innerTopR,
      outerRadiusMeters: topR,
      radialSegments: drumSegs,
      normalY: 1,
    });
    const botRim = buildAnnularRimMesh({
      yMeters: -shadeH * 0.5,
      innerRadiusMeters: innerBotR,
      outerRadiusMeters: shadeR,
      radialSegments: drumSegs,
      normalY: -1,
    });
    localShade = mergeMeshes([outerWall, innerWall, topRim, botRim]);

    // Physical 3-spoke metallic spider wire fitter anchoring the drum shade cleanly to the central socket!
    if (!isTreeMulti) {
      const spiderY = isArcHanging ? shadeH * 0.4 : -shadeH * 0.34 + 0.018;
      const frac = Math.max(0, Math.min(1, (spiderY + shadeH * 0.5) / Math.max(0.01, shadeH)));
      const innerRAtSpider = innerBotR + (innerTopR - innerBotR) * frac;
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderY,
          outerYMeters: spiderY,
          innerCollarRadiusMeters: 0.025,
          outerRimRadiusMeters: innerRAtSpider,
          wireRadiusMeters: 0.003,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    }
  }

  // 3. Correctly Oriented Emissive Bulb / Edison Caged Tube
  const uprightDomeHeadroom =
    bulbOrientation === 'up' && params.shadeShape === 'dome'
      ? Math.max(0.055, shadeH * 0.5 - shadeWall - 0.014 - bulbSocketLocalY)
      : Number.POSITIVE_INFINITY;
  const bulbR = Math.max(
    0.016,
    Math.min(shadeR * 0.28, shadeH * 0.28, 0.04, uprightDomeHeadroom / 3.4),
  );
  let localBulbMesh: MeshData;
  let bulbLocalY =
    bulbSocketLocalY + (bulbOrientation === 'up' ? bulbR * 1.4 : -bulbR * 1.4);

  if (designStyle === 'steampunk' && lod < 2 && !isTreeMulti) {
    const edisonH = Math.min(shadeH * 0.58, 0.1, uprightDomeHeadroom * 0.85);
    const edison = buildEdisonFilamentTubeMesh({
      radiusMeters: Math.max(0.016, bulbR * 0.68),
      heightMeters: edisonH,
      lod: 1,
      style,
    });
    const orientHw =
      bulbOrientation === 'down'
        ? rotateMeshEulerXYZ(edison.hardwareMesh, Math.PI, 0, 0)
        : edison.hardwareMesh;
    const orientGlow =
      bulbOrientation === 'down'
        ? rotateMeshEulerXYZ(edison.glowMesh, Math.PI, 0, 0)
        : edison.glowMesh;
    localHeadHardwareParts.push(translateMesh(orientHw, 0, bulbSocketLocalY, 0));
    localBulbMesh = translateMesh(orientGlow, 0, bulbSocketLocalY, 0);
    bulbLocalY = bulbSocketLocalY + (bulbOrientation === 'up' ? edisonH * 0.55 : -edisonH * 0.55);
  } else {
    const bulbSegs = isTreeMulti
      ? (lod === 2 ? 4 : 6)
      : lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 8)));
    const bulb = buildLightBulbMesh({
      radiusMeters: bulbR,
      orientation: bulbOrientation,
      radialSegments: bulbSegs,
      lod: isTreeMulti ? 2 : lod,
    });
    if (lod < 2) {
      localHeadHardwareParts.push(translateMesh(bulb.screwBaseMesh, 0, bulbSocketLocalY, 0));
    }
    localBulbMesh = translateMesh(bulb.glassBulbMesh, 0, bulbSocketLocalY, 0);
  }

  let placedShade: MeshData;
  let bulbMesh: MeshData;

  if (isTreeMulti) {
    const hubY = totalH * 0.52;
    const branchR = Math.max(0.2, shadeR * 1.48);
    const heights = [totalH * 0.82, totalH * 0.91, totalH * 1.0] as const;
    const angles = [-Math.PI * 0.5, -Math.PI * 0.5 + (Math.PI * 2) / 3, -Math.PI * 0.5 + (Math.PI * 4) / 3] as const;
    const branchTilt = degreesToRadians(24);
    const headAnchorY = params.shadeShape === 'dome' ? shadeH * 0.56 : shadeH * 0.5;
    const allShades: MeshData[] = [];
    const allBulbs: MeshData[] = [];
    const branchSegs = lod === 2 ? 3 : 5;

    for (let b = 0; b < 3; b += 1) {
      const ang = angles[b] ?? 0;
      const topY = heights[b] ?? totalH;
      const hY = topY - shadeH * 0.56;
      const socketTopLocal = translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.022, radius: 0.015 },
            { y: 0.016, radius: 0.018 },
            { y: 0.036, radius: 0.013 },
          ],
          radialSegments: lod === 2 ? 5 : 8,
          capBottom: true,
          capTop: true,
        }),
        0,
        headAnchorY - 0.012,
        0,
      );
      const branchShiftedParts = (m: MeshData): MeshData => {
        const tilted = rotateMeshEulerXYZ(
          translateMesh(m, 0, -headAnchorY, 0),
          -branchTilt,
          0,
          0,
        );
        const placedZ = translateMesh(tilted, 0, hY + headAnchorY, branchR);
        return rotateMeshEulerXYZ(placedZ, 0, ang, 0);
      };

      const yzPath = sampleCubicBezierYZ(
        [hubY + 0.03, 0],
        [hubY + (hY - hubY) * 0.62, branchR * 0.28],
        [hY + headAnchorY + 0.14, branchR * 0.78],
        [hY + headAnchorY + 0.025, branchR],
        branchSegs,
      );
      const localTube = buildSweepTubeMesh({
        path: yzPath,
        radiusXMeters: 0.01,
        capEnds: true,
        lod: 2,
        style,
      });
      stemParts.push(rotateMeshEulerXYZ(localTube, 0, ang, 0));
      allShades.push(branchShiftedParts(localShade));
      allBulbs.push(branchShiftedParts(localBulbMesh));
      hardwareParts.push(branchShiftedParts(socketTopLocal));
      for (const hw of localHeadHardwareParts) {
        hardwareParts.push(branchShiftedParts(hw));
      }
    }
    placedShade = mergeMeshes(allShades);
    bulbMesh = mergeMeshes(allBulbs);
  } else {
    const placeInHeadSpace = (mesh: MeshData): MeshData => {
      if (Math.abs(headPitchRad) < 1e-5) {
        return translateMesh(mesh, headPivot[0], headPivot[1], headPivot[2]);
      }
      const shifted = translateMesh(mesh, 0, -headSwivelOriginLocalY, 0);
      const rotated = rotateMeshEulerXYZ(shifted, headPitchRad, 0, 0);
      return translateMesh(
        rotated,
        headPivot[0],
        headPivot[1] + headSwivelOriginLocalY,
        headPivot[2],
      );
    };

    placedShade = placeInHeadSpace(localShade);
    for (const part of localHeadHardwareParts) {
      hardwareParts.push(placeInHeadSpace(part));
    }
    bulbMesh = placeInHeadSpace(localBulbMesh);
  }

  // 4. V2 Design Style Modular Components (compact lod: 1 for <= 4,000 tris simple budget!)
  const lightStripEnabled = isComponentInstanceEnabled(
    recipe,
    'status-lights',
    designStyle === 'atompunk',
  );
  if (designStyle === 'atompunk' && lightStripEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'vertical',
      slotCount: 3,
      slotLengthMeters: 0.024,
      slotWidthMeters: 0.006,
      slotDepthMeters: 0.005,
      spacingMeters: 0.012,
      withChromeSurround: false,
      lod: 1,
      style,
    });
    const stripY = params.lampStyle === 'tripod' ? collarPos[1] : Math.max(0.035, baseTopY * 0.55);
    const stripZ =
      params.lampStyle === 'tripod' ? 0.056 : baseCenterZ + baseR * 0.96;
    builder.addPart({
      partId: 'atompunk-floor-lamp-pocket',
      parentId: 'lamp-body',
      label: 'Atompunk Lamp Indicator Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-floor-lamp-lenses',
      parentId: 'lamp-body',
      label: 'Atompunk Lamp Indicator Lenses',
      materialSlot: 'bulb',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
  }

  const gearEnabled = isComponentInstanceEnabled(
    recipe,
    'side-gears',
    designStyle === 'steampunk',
  );
  const dialEnabled = isComponentInstanceEnabled(
    recipe,
    'pressure-gauge',
    designStyle === 'steampunk',
  );
  if (designStyle === 'steampunk' && lod < 2) {
    if (gearEnabled) {
      const gearR = Math.max(
        0.028,
        Math.min(0.05, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.038)),
      );
      const teeth = Math.max(
        8,
        Math.min(12, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10))),
      );
      const gearMesh = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: 0.009,
        teethCount: teeth,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const gearX = params.lampStyle === 'tripod' ? 0.052 : 0.022;
      hardwareParts.push(
        translateMesh(gearMesh, gearX, collarPos[1], collarPos[2]),
        buildStrutMesh({
          start: [0, collarPos[1], collarPos[2]],
          end: [gearX + 0.006, collarPos[1], collarPos[2]],
          widthMeters: 0.01,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    if (dialEnabled) {
      const dialR = Math.max(
        0.02,
        Math.min(0.032, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.026)),
      );
      const isTripod = params.lampStyle === 'tripod';
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.012,
        includeStem: !isTripod,
        lod: 1,
        style,
      });
      const gx = isTripod ? 0 : baseR * 0.38;
      const gy = isTripod
        ? collarPos[1] + 0.008
        : isArcHanging
          ? baseTopY + dialR * 1.44
          : baseTopY * 0.86 + dialR * 1.44;
      const gz = isTripod ? 0.052 : baseCenterZ + baseR * 0.44;
      hardwareParts.push(translateMesh(gauge.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-floor-lamp-gauge',
        parentId: 'lamp-body',
        label: 'Steampunk Standing Gauge Dial',
        materialSlot: 'bulb',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(gauge.dialMesh, gx, gy, gz),
      });
    }
  }

  // 5. Assemble Parts
  builder.addPart({
    partId: 'lamp-body',
    parentId: null,
    label: 'Lamp Stem & Frame',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(stemParts),
    pivot: [0, 0, 0],
  });

  if (baseParts.length > 0) {
    builder.addPart({
      partId: 'lamp-base',
      parentId: 'lamp-body',
      label: 'Weighted Floor Base',
      materialSlot: 'base',
      material: baseMaterial,
      mesh: mergeMeshes(baseParts),
    });
  }

  builder.addPart({
    partId: 'lamp-shade',
    parentId: 'lamp-body',
    label: 'Floor Lamp Shade',
    materialSlot: 'shade',
    material: shadeMaterial,
    mesh: placedShade,
    pivot: headPivot,
  });

  builder.addPart({
    partId: 'lamp-bulb',
    parentId: 'lamp-shade',
    label: 'Emissive Light Core',
    materialSlot: 'bulb',
    material: bulbMaterial,
    mesh: bulbMesh,
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'lamp-hardware',
      parentId: 'lamp-body',
      label: 'Collars, Switch & Trim',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  // 6. Internal Sockets, Support Surface & World Connectors
  builder.addInternalSocket({
    id: 'base-front',
    ownerPartId: 'lamp-body',
    socketType: 'surface',
    position: [0, Math.max(0.035, baseTopY * 0.55), baseCenterZ + footprintR],
    normal: [0, 0, 1],
    compatibleTags: ['light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'stem-collar',
    ownerPartId: 'lamp-body',
    socketType: 'socket',
    position: collarPos,
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  const footExt = footprintR * 0.9;
  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-footExt, 0, baseCenterZ - footExt],
      [footExt, 0, baseCenterZ - footExt],
      [footExt, 0, baseCenterZ + footExt],
      [-footExt, 0, baseCenterZ + footExt],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  builder.addConnector({
    id: 'floor-anchor',
    type: 'surface',
    position: [0, 0, baseCenterZ],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'ground', 'interior-surface'],
  });
  const relBulbY = bulbLocalY - headSwivelOriginLocalY;
  const lightOrigin: VectorTuple = [
    headPivot[0],
    headPivot[1] + headSwivelOriginLocalY + relBulbY * Math.cos(headPitchRad),
    headPivot[2] + relBulbY * Math.sin(headPitchRad),
  ];
  builder.addConnector({
    id: 'light-origin',
    type: 'socket',
    position: lightOrigin,
    rotation: [headPitchRad, 0, 0],
    normal: isUplight
      ? [0, Math.cos(headPitchRad), Math.sin(headPitchRad)]
      : [0, -Math.cos(headPitchRad), -Math.sin(headPitchRad)],
    compatibleTags: ['light-emitter', 'point-light'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
