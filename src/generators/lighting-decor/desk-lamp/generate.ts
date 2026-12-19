import {
  degreesToRadians,
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetLod,
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import {
  DESK_LAMP_DEFAULT_PARAMETERS,
  DESK_LAMP_GENERATOR_ID,
  DESK_LAMP_GENERATOR_VERSION,
  type DeskLampParameters,
} from '../../../model/families/lighting-decor/desk-lamp';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildCableGrommetMesh, buildTurnedKnobMesh } from '../../shared/detail-primitives';
import {
  buildBankerArchTroughMesh,
  buildLightBulbMesh,
  buildShadeSpiderFitterMesh,
} from '../../shared/lamp-hardware';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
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
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function buildHollowDomeMesh(
  shadeR: number,
  shadeH: number,
  shadeWall: number,
  baseY: number,
  domeSegs: number,
  latRings: number,
): MeshData {
  const outerProfile: { y: number; radius: number }[] = [];
  const innerProfile: { y: number; radius: number }[] = [];
  const innerMaxR = Math.max(0.02, shadeR - shadeWall);
  const innerMaxH = Math.max(0.03, shadeH - shadeWall);

  for (let i = 0; i <= latRings; i += 1) {
    const t = i / latRings;
    const phi = t * Math.PI * 0.5;
    outerProfile.push({
      y: baseY + Math.sin(phi) * shadeH,
      radius: Math.max(0.01, Math.cos(phi) * shadeR),
    });
    innerProfile.push({
      y: baseY + Math.sin(phi) * innerMaxH,
      radius: Math.max(0.008, Math.cos(phi) * innerMaxR),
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
    innerRadiusMeters: innerMaxR,
    outerRadiusMeters: shadeR,
    radialSegments: domeSegs,
    normalY: -1,
  });

  return mergeMeshes([outerDome, innerDome, botRim]);
}

function buildHollowFrustumShadeMesh(
  bottomR: number,
  topR: number,
  yBottom: number,
  yTop: number,
  shadeWall: number,
  radialSegs: number,
  closedVentTop: boolean,
): MeshData {
  const innerBotR = Math.max(0.014, bottomR - shadeWall);
  const innerTopR = Math.max(0.012, topR - shadeWall);

  const outerWall = buildRevolutionSurfaceMesh({
    profile: [
      { y: yBottom, radius: bottomR },
      { y: yTop, radius: topR },
    ],
    radialSegments: radialSegs,
    capBottom: false,
    capTop: false,
  });
  const innerWall = buildRevolutionSurfaceMesh({
    profile: [
      { y: yBottom, radius: innerBotR },
      { y: yTop, radius: innerTopR },
    ],
    radialSegments: radialSegs,
    invertNormals: true,
    capBottom: false,
    capTop: false,
  });
  const botRim = buildAnnularRimMesh({
    yMeters: yBottom,
    innerRadiusMeters: innerBotR,
    outerRadiusMeters: bottomR,
    radialSegments: radialSegs,
    normalY: -1,
  });

  if (closedVentTop) {
    // Stepped ventilated architect top cap closing smoothly around the neck swivel
    const capH = Math.max(0.02, (yTop - yBottom) * 0.18);
    const ventCapOuter = buildRevolutionSurfaceMesh({
      profile: [
        { y: yTop, radius: topR },
        { y: yTop + capH * 0.45, radius: topR * 0.92 },
        { y: yTop + capH, radius: Math.max(0.015, topR * 0.56) },
      ],
      radialSegments: radialSegs,
      capBottom: false,
      capTop: true,
    });
    const ventCapInner = buildRevolutionSurfaceMesh({
      profile: [
        { y: yTop, radius: innerTopR },
        { y: yTop + capH * 0.72, radius: Math.max(0.012, innerTopR * 0.65) },
      ],
      radialSegments: radialSegs,
      invertNormals: true,
      capBottom: false,
      capTop: true,
    });
    return mergeMeshes([outerWall, innerWall, botRim, ventCapOuter, ventCapInner]);
  }

  const topRim = buildAnnularRimMesh({
    yMeters: yTop,
    innerRadiusMeters: innerTopR,
    outerRadiusMeters: topR,
    radialSegments: radialSegs,
    normalY: 1,
  });

  return mergeMeshes([outerWall, innerWall, topRim, botRim]);
}

function buildPleatedShadeMesh(
  bottomR: number,
  topR: number,
  yBottom: number,
  yTop: number,
  shadeWall: number,
  radialSegs: number,
  closedVentTop: boolean,
  lod: AssetLod,
): MeshData {
  if (lod === 2) {
    return buildHollowFrustumShadeMesh(
      bottomR,
      topR,
      yBottom,
      yTop,
      shadeWall,
      Math.max(8, radialSegs),
      closedVentTop,
    );
  }
  const pleatCount = lod === 0 ? 14 : 10;
  const steps = pleatCount * 2;
  const pleatAmp = Math.min(0.011, bottomR * 0.085);
  const parts: MeshData[] = [];
  const wallT = Math.max(0.004, shadeWall);
  const segWBot = (2 * Math.PI * bottomR) / steps;
  const segWTop = (2 * Math.PI * topR) / steps;

  // Build crisp pleated shell using staggered angled panel flutes around perimeter
  for (let i = 0; i < steps; i += 1) {
    const a0 = (i / steps) * Math.PI * 2;
    const a1 = ((i + 1) / steps) * Math.PI * 2;
    const r0B = bottomR + (i % 2 === 0 ? pleatAmp : -pleatAmp * 0.55);
    const r1B = bottomR + ((i + 1) % 2 === 0 ? pleatAmp : -pleatAmp * 0.55);
    const r0T = topR + (i % 2 === 0 ? pleatAmp * 0.55 : -pleatAmp * 0.35);
    const r1T = topR + ((i + 1) % 2 === 0 ? pleatAmp * 0.55 : -pleatAmp * 0.35);

    const p0B: VectorTuple = [Math.cos(a0) * r0B, yBottom, Math.sin(a0) * r0B];
    const p1B: VectorTuple = [Math.cos(a1) * r1B, yBottom, Math.sin(a1) * r1B];
    const p0T: VectorTuple = [Math.cos(a0) * r0T, yTop, Math.sin(a0) * r0T];
    const p1T: VectorTuple = [Math.cos(a1) * r1T, yTop, Math.sin(a1) * r1T];

    const midBot: VectorTuple = [
      (p0B[0] + p1B[0]) * 0.5,
      yBottom,
      (p0B[2] + p1B[2]) * 0.5,
    ];
    const midTop: VectorTuple = [
      (p0T[0] + p1T[0]) * 0.5,
      yTop,
      (p0T[2] + p1T[2]) * 0.5,
    ];
    parts.push(
      buildStrutMesh({
        start: midBot,
        end: midTop,
        widthMeters: Math.max(0.012, (segWBot + segWTop) * 0.52),
        depthMeters: wallT,
        isRound: false,
        lod: 2,
        style: 'realistic-pbr',
      }),
    );
  }
  // Bottom and top binding trim rings to close perimeter silhouette cleanly
  const botRing = buildHollowFrustumShadeMesh(
    bottomR + pleatAmp * 0.5,
    bottomR + pleatAmp * 0.3,
    yBottom,
    yBottom + 0.012,
    wallT + pleatAmp * 0.5,
    pleatCount,
    false,
  );
  const topRing = buildHollowFrustumShadeMesh(
    topR + pleatAmp * 0.35,
    topR + pleatAmp * 0.2,
    yTop - 0.012,
    yTop,
    wallT + pleatAmp * 0.35,
    pleatCount,
    closedVentTop,
  );
  parts.push(botRing, topRing);
  return mergeMeshes(parts);
}

export function generateDeskLampAsset(
  recipe: AssetRecipe<DeskLampParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<DeskLampParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    DESK_LAMP_GENERATOR_ID,
    DESK_LAMP_GENERATOR_VERSION,
    'body',
  );
  const shadeSeed = deriveSubSeedInt(
    recipe.seed,
    DESK_LAMP_GENERATOR_ID,
    DESK_LAMP_GENERATOR_VERSION,
    'shade',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    DESK_LAMP_GENERATOR_ID,
    DESK_LAMP_GENERATOR_VERSION,
    'hardware',
  );

  const isMetalBody =
    params.bodyMaterial.startsWith('metal-') || params.bodyMaterial === 'fantasy-ornate';
  const isMetalShade =
    params.shadeMaterial.startsWith('metal-') || params.shadeMaterial === 'fantasy-ornate';
  const isGlassShade = params.shadeMaterial === 'glass-clear';

  const rawBody: PartMaterialSpec = {
    preset: params.bodyMaterial,
    baseColor: params.bodyColor,
    roughness: params.roughness,
    metalness: params.bodyMaterial === 'metal-chrome' ? 0.94 : isMetalBody ? 0.82 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.bodyMaterial === 'metal-iron' && params.wearRatio > 0.4 ? params.wearRatio * 0.2 : 0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawShade: PartMaterialSpec = {
    preset: params.shadeMaterial,
    baseColor: params.shadeColor,
    roughness:
      params.shadeMaterial === 'fabric-woven'
        ? 0.88
        : isGlassShade
          ? 0.1
          : params.roughness,
    metalness: params.shadeMaterial === 'metal-chrome' ? 0.92 : isMetalShade ? 0.78 : 0.0,
    textureScale:
      params.shadeMaterial === 'fabric-woven' ? params.textureScale * 2.0 : params.textureScale,
    wear: params.wearRatio * 0.6,
    rust: 0,
    colorVariation: params.colorVariation,
    finish: params.shadeMaterial === 'fabric-woven' ? 'matte' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: shadeSeed,
    opacity: isGlassShade ? 0.68 : 1.0,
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
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: DESK_LAMP_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: DESK_LAMP_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DESK_LAMP_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: DESK_LAMP_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: DESK_LAMP_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DESK_LAMP_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const shadeMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawShade, {
      defaultBaseColor: DESK_LAMP_DEFAULT_PARAMETERS.shadeColor,
      defaultWear: DESK_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'shade'),
    }),
    {
      defaultBaseColor: DESK_LAMP_DEFAULT_PARAMETERS.shadeColor,
      defaultWear: DESK_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'shade') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: DESK_LAMP_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: DESK_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: DESK_LAMP_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: DESK_LAMP_DEFAULT_PARAMETERS.wearRatio * 0.5,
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
  const upperArmAngle =
    typeof params.upperArmAngleDegrees === 'number'
      ? params.upperArmAngleDegrees
      : DESK_LAMP_DEFAULT_PARAMETERS.upperArmAngleDegrees;
  const radialSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(20, lod, style, 8)));

  // Pre-evaluate modular style accessories so clamp/base geometry always allocates solid mounting room
  const lightStripEnabled = isComponentInstanceEnabled(
    recipe,
    'status-lights',
    designStyle === 'atompunk',
  );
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
  const hasBaseAccessory =
    lod < 2 &&
    ((designStyle === 'steampunk' && dialEnabled) ||
      (designStyle === 'atompunk' && lightStripEnabled));

  // 1. Weighted Desk Base strictly grounded at Y = 0
  const isClamp = params.baseShape === 'clamp';
  const baseH = isClamp ? 0.048 : Math.max(0.022, Math.min(0.045, totalH * 0.08));
  const clampW = Math.max(
    hasBaseAccessory ? 0.078 : 0.066,
    baseR * (hasBaseAccessory ? 1.08 : 0.96),
  );
  const clampBlockZ = -clampW * 0.16;
  const clampBlockD = clampW * 0.76;
  const clampFrontZ = clampBlockZ + clampBlockD * 0.5;
  const baseTopY = isClamp
    ? 0.01 + baseH
    : params.baseShape === 'weighted-square'
      ? baseH * 1.01
      : baseH;

  const bodyParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const localHeadHardwareParts: MeshData[] = [];

  if (params.baseShape === 'weighted-square') {
    const baseSide = baseR * 1.85;
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: baseSide,
        depthMeters: baseSide,
        thicknessMeters: baseH * 0.62,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.012,
        bevelMeters: 0.004,
        lod,
        style,
        yBottomMeters: 0,
      }),
      buildExtrudedPanelMesh({
        widthMeters: baseSide * 0.8,
        depthMeters: baseSide * 0.8,
        thicknessMeters: baseH * 0.45,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.01,
        bevelMeters: 0.004,
        lod,
        style,
        yBottomMeters: baseH * 0.56,
      }),
    );
  } else if (isClamp) {
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: clampW,
        depthMeters: clampW * 1.24,
        thicknessMeters: 0.014,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.006,
        bevelMeters: 0.002,
        lod,
        style,
        yBottomMeters: 0,
      }),
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: clampW * 0.82,
          depthMeters: clampBlockD,
          thicknessMeters: baseH,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.008,
          bevelMeters: 0.002,
          lod,
          style,
          yBottomMeters: 0.01,
        }),
        0,
        0,
        clampBlockZ,
      ),
    );
    // Clamping thumbscrew seated solidly on the front lip (+X side, clear of switch and front-mounted gauge)
    hardwareParts.push(
      translateMesh(
        buildTurnedKnobMesh({
          radiusMeters: 0.01,
          lengthMeters: 0.016,
          axis: 'y',
          fluted: true,
          lod: 2,
          style,
        }),
        clampW * 0.24,
        0.012,
        clampW * 0.42,
      ),
    );
  } else {
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: baseR },
          { y: baseH * 0.35, radius: baseR * 0.98 },
          { y: baseH * 0.72, radius: baseR * 0.86 },
          { y: baseH * 0.92, radius: baseR * 0.68 },
          { y: baseH, radius: baseR * 0.48 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );
  }

  // Toggle switch button strictly embedded into the solid active base surface (never floating or overlapping)
  if (lod < 2) {
    const switchPos: VectorTuple = isClamp
      ? [-clampW * 0.24, 0.012, clampW * 0.42]
      : params.baseShape === 'weighted-square'
        ? [-baseR * 0.38, baseH * 0.96, baseR * 0.46]
        : [-baseR * 0.32, baseH * 0.84, baseR * 0.54];
    hardwareParts.push(
      translateMesh(
        buildTurnedKnobMesh({
          radiusMeters: 0.008,
          lengthMeters: 0.013,
          axis: 'y',
          fluted: true,
          lod: 2,
          style,
        }),
        switchPos[0],
        switchPos[1],
        switchPos[2],
      ),
    );
  }
  // Rear power-cord strain-relief grommet collar at LOD0
  if (lod === 0 && style !== 'retro-ps1') {
    const rearZ = isClamp
      ? clampBlockZ - clampBlockD * 0.48
      : params.baseShape === 'weighted-square'
        ? -baseR * 0.91
        : -baseR * 0.96;
    const grommet = rotateMeshEulerXYZ(
      buildCableGrommetMesh({
        outerRadiusMeters: 0.0085,
        thicknessMeters: 0.009,
        lod: 2,
        style,
      }),
      -Math.PI * 0.5,
      0,
      0,
    );
    hardwareParts.push(translateMesh(grommet, 0, Math.min(0.012, baseH * 0.4), rearZ));
  }

  // 2. Stem, Linkage & Head Pivot
  // Upright styles: classic-shade, mushroom-dome (stem rises from below into upright socket & upward bulb).
  // Hanging styles: articulated-architect, banker, gooseneck, linear-bar.
  const isArchitect = params.lampStyle === 'articulated-architect';
  const isBanker = params.lampStyle === 'banker';
  const isMushroom = params.lampStyle === 'mushroom-dome';
  const isGooseneck = params.lampStyle === 'gooseneck';
  const isLinearBar = params.lampStyle === 'linear-bar';
  const isHangingBulb = isArchitect || isBanker || isGooseneck || isLinearBar;

  let headPivot: VectorTuple = [0, totalH - shadeH * 0.5, 0];
  let headPitchRad = 0;
  let elbowPos: VectorTuple = [0, totalH * 0.5, -0.04];

  const troughW = shadeR * 1.92;
  const troughD = Math.max(0.085, shadeH * 1.28);

  if (isArchitect) {
    const reach = Math.max(0.08, params.armReachMeters);
    const stemBaseZ = isClamp ? clampBlockZ : 0;
    const armTiltRad = degreesToRadians(params.armAngleDegrees);
    const lowerLen = Math.max(0.11, (totalH - baseTopY) * 0.52);
    const elbowY = baseTopY + lowerLen * Math.cos(armTiltRad);
    const elbowZ = stemBaseZ - lowerLen * Math.sin(armTiltRad);
    elbowPos = [0, elbowY, elbowZ];

    // Upper arm pivots around the elbow according to upperArmAngleDegrees while keeping desk clearance.
    const upperPitchRad = degreesToRadians(upperArmAngle);
    const upperLen = Math.max(0.16, Math.min(0.48, reach + 0.09));
    // headPivot sits strictly at the EXTERIOR TOP SWIVEL NECK above the shade cap
    // so the upper arm NEVER enters the shade interior or pierces the bulb!
    const wristY = Math.max(baseTopY + shadeH + 0.06, elbowY + upperLen * Math.sin(upperPitchRad));
    const wristZ = elbowZ + upperLen * Math.cos(upperPitchRad);
    headPivot = [0, wristY, wristZ];
    // Negative X rotation aims the hanging cone mouth forward (+Z) over the workspace
    // while keeping the exterior top swivel cap facing back (-Z) directly toward the upper arm.
    headPitchRad = -degreesToRadians(params.headTiltDegrees);

    // Stem collar squarely seated atop base/clamp top (LOD0/1)
    if (lod < 2) {
      hardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.018 },
              { y: 0.032, radius: 0.015 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          baseTopY - 0.005,
          stemBaseZ,
        ),
      );
    }

    // Parallel twin lower struts (classic architect pantograph silhouette)
    const lowerSpread = 0.014;
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildStrutMesh({
          start: [sx * lowerSpread, baseTopY + 0.016, stemBaseZ],
          end: [sx * lowerSpread, elbowY, elbowZ],
          widthMeters: 0.011,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
    }
    // Upper arm strut terminates strictly at the exterior top swivel joint [0, wristY, wristZ]
    bodyParts.push(
      buildStrutMesh({
        start: [0, elbowY, elbowZ],
        end: [0, wristY, wristZ],
        widthMeters: 0.013,
        isRound: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );

    // Mechanical joint knobs at elbow and exterior top wrist knuckle (LOD0/1)
    if (lod < 2) {
      const jointKnob = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.02, radius: 0.013 },
            { y: 0.02, radius: 0.013 },
          ],
          radialSegments: 8,
          capBottom: true,
          capTop: true,
        }),
        0,
        0,
        Math.PI * 0.5,
      );
      hardwareParts.push(
        translateMesh(jointKnob, 0, elbowY, elbowZ),
        translateMesh(jointKnob, 0, wristY, wristZ),
      );
    }

    // Optional exposed parallel tension spring coils flanking the twin lower struts
    if (params.hasExposedSprings && lod < 2) {
      const springSpread = 0.024;
      for (const sx of [-1, 1] as const) {
        const sStart: VectorTuple = [sx * springSpread, baseTopY + 0.022, stemBaseZ - 0.008];
        const sEnd: VectorTuple = [
          sx * springSpread,
          baseTopY + (elbowY - baseTopY) * 0.68,
          stemBaseZ + (elbowZ - stemBaseZ) * 0.68 - 0.008,
        ];
        hardwareParts.push(
          buildStrutMesh({
            start: sStart,
            end: sEnd,
            widthMeters: 0.0075,
            isRound: true,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [sx * lowerSpread, sStart[1], stemBaseZ],
            end: sStart,
            widthMeters: 0.0045,
            isRound: true,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [sx * lowerSpread, sEnd[1], stemBaseZ + (elbowZ - stemBaseZ) * 0.68],
            end: sEnd,
            widthMeters: 0.0045,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
    }
  } else if (isGooseneck) {
    // Graceful continuous curved flexible gooseneck sweep tube from base ferrule to top swivel wrist
    const reach = Math.max(0.06, params.armReachMeters);
    const stemBaseZ = isClamp ? clampBlockZ : -Math.min(baseR * 0.35, 0.028);
    const armTiltRad = degreesToRadians(params.armAngleDegrees);
    const loopBackZ = stemBaseZ - Math.max(0.055, (totalH - baseTopY) * 0.32 * Math.sin(armTiltRad) + 0.045);
    const loopMidY = baseTopY + (totalH - baseTopY) * 0.56;
    const wristY = Math.max(baseTopY + shadeH + 0.055, totalH - 0.035);
    const wristZ = stemBaseZ + reach * 0.72;
    elbowPos = [0, loopMidY, loopBackZ];
    headPivot = [0, wristY, wristZ];
    headPitchRad = -degreesToRadians(params.headTiltDegrees);

    if (lod < 2) {
      hardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.017 },
              { y: 0.026, radius: 0.013 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          baseTopY - 0.004,
          stemBaseZ,
        ),
      );
    }

    const neckPath = buildFilletedPolyline({
      points: [
        [0, baseTopY + 0.01, stemBaseZ],
        [0, loopMidY, loopBackZ],
        [0, wristY + 0.048, (loopBackZ + wristZ) * 0.52],
        [0, wristY + 0.022, wristZ],
        [0, wristY, wristZ],
      ],
      bendRadiusMeters: 0.045,
      segmentsPerBend: lod === 2 ? 2 : 4,
    });
    bodyParts.push(
      buildSweepTubeMesh({
        path: neckPath,
        radiusXMeters: 0.0095,
        crossSection: 'round',
        capEnds: true,
        lod: lod === 2 ? 2 : 1,
        style,
      }),
    );
  } else if (isLinearBar) {
    // Sleek modern cantilevered architectural aluminum LED light bar arm
    const reach = Math.max(0.1, params.armReachMeters);
    const stemBaseZ = isClamp ? clampBlockZ : -Math.min(baseR * 0.42, 0.036);
    const armTiltRad = degreesToRadians(params.armAngleDegrees);
    const elbowY = Math.max(baseTopY + 0.16, totalH - 0.05);
    const elbowZ = stemBaseZ - Math.max(0.035, (elbowY - baseTopY) * Math.sin(armTiltRad) * 0.65);
    const wristY = elbowY - 0.012;
    const wristZ = elbowZ + Math.max(0.14, reach);
    elbowPos = [0, elbowY, elbowZ];
    headPivot = [0, wristY, wristZ];
    headPitchRad = -degreesToRadians(params.headTiltDegrees);

    bodyParts.push(
      buildStrutMesh({
        start: [0, baseTopY - 0.003, stemBaseZ],
        end: [0, elbowY, elbowZ],
        widthMeters: 0.016,
        depthMeters: 0.022,
        isRound: false,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
      buildStrutMesh({
        start: [0, elbowY, elbowZ],
        end: [0, wristY, wristZ],
        widthMeters: 0.014,
        depthMeters: 0.018,
        isRound: false,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );
    if (lod < 2) {
      hardwareParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.024,
            depthMeters: 0.028,
            thicknessMeters: 0.022,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.005,
            bevelMeters: 0.002,
            lod,
            style,
            yBottomMeters: -0.011,
          }),
          0,
          elbowY,
          elbowZ,
        ),
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.028,
            depthMeters: 0.024,
            thicknessMeters: 0.018,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.005,
            bevelMeters: 0.002,
            lod,
            style,
            yBottomMeters: -0.009,
          }),
          0,
          wristY,
          wristZ,
        ),
      );
    }
  } else if (isBanker) {
    const reach = Math.max(0.04, params.armReachMeters);
    const isTrough = params.shadeShape === 'banker-trough';
    const stemBaseZ = isClamp
      ? clampBlockZ
      : -Math.min(baseR * 0.5, Math.max(0.024, reach * 0.32));

    // Articulated lower stem joint + upper neck joint always feeding the rear U-yoke from behind (-Z)
    const lowerTiltRad = degreesToRadians(params.armAngleDegrees);
    const lowerLen = Math.max(0.08, (totalH - baseTopY - shadeH * 0.5) * 0.52);
    const elbowY = baseTopY + lowerLen * Math.cos(lowerTiltRad);
    const elbowZ = stemBaseZ - lowerLen * Math.sin(lowerTiltRad);
    elbowPos = [0, elbowY, elbowZ];

    const upperPitchRad = degreesToRadians(upperArmAngle);
    const upperLen = Math.max(
      0.07,
      Math.min(0.2, (totalH - baseTopY - shadeH * 0.5) * 0.4 + reach * 0.25),
    );
    const rearShadeClearanceZ =
      (isTrough
        ? Math.max(troughD * 0.56, Math.hypot(troughD * 0.5, shadeH * 0.26))
        : shadeR * 1.06) + 0.018;
    const yokeHubY = Math.max(baseTopY + shadeH + 0.06, elbowY + upperLen * Math.sin(upperPitchRad));
    const yokeHubZ = elbowZ + upperLen * Math.cos(upperPitchRad);
    const pivotY = yokeHubY;
    const pivotZ = yokeHubZ + rearShadeClearanceZ;

    headPivot = [0, pivotY, pivotZ];
    // Negative X pitch aims the shade opening forward (+Z) over the desk and cleanly away from the rear yoke.
    headPitchRad = -degreesToRadians(params.headTiltDegrees);

    // Compute exact shade outer half-width at the stationary pivot axis (localY = 0)
    let shadeSideAnchorX = troughW * 0.5;
    if (!isTrough) {
      if (params.shadeShape === 'dome') {
        shadeSideAnchorX = Math.cos(Math.asin(0.38)) * shadeR;
      } else if (params.shadeShape === 'cone') {
        const coneTopR = Math.max(0.032, shadeR * 0.45);
        shadeSideAnchorX = (shadeR + coneTopR) * 0.5;
      } else {
        shadeSideAnchorX = shadeR * 0.975;
      }
    }
    const yokeHalfX = shadeSideAnchorX + 0.015;

    // Stepped base ferrule + lower brass stem + angled upper neck to rear yoke T-hub (zero shade piercing!)
    if (lod < 2) {
      hardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.017 },
              { y: 0.022, radius: 0.013 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          baseTopY - 0.005,
          stemBaseZ,
        ),
      );
    }
    bodyParts.push(
      buildStrutMesh({
        start: [0, baseTopY - 0.004, stemBaseZ],
        end: [0, elbowY, elbowZ],
        widthMeters: 0.019,
        isRound: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
      buildStrutMesh({
        start: [0, elbowY, elbowZ],
        end: [0, yokeHubY, yokeHubZ],
        widthMeters: 0.016,
        isRound: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );

    // Decorative brass elbow collar & rear yoke T-junction hub
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.012, radius: 0.014 },
            { y: 0, radius: 0.016 },
            { y: 0.012, radius: 0.014 },
          ],
          radialSegments: 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        elbowY,
        elbowZ,
      ),
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.012, radius: 0.013 },
            { y: 0.012, radius: 0.013 },
          ],
          radialSegments: 8,
          capBottom: true,
          capTop: true,
        }),
        0,
        yokeHubY,
        yokeHubZ,
      ),
    );

    // External U-shaped brass yoke wrapping cleanly OUTSIDE the shade + solid side trunnion bolts!
    hardwareParts.push(
      buildStrutMesh({
        start: [-(yokeHalfX + 0.004), yokeHubY, yokeHubZ],
        end: [yokeHalfX + 0.004, yokeHubY, yokeHubZ],
        widthMeters: 0.011,
        isRound: true,
        lod: 2,
        style,
      }),
    );
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        buildStrutMesh({
          start: [sx * yokeHalfX, yokeHubY, yokeHubZ - 0.003],
          end: [sx * yokeHalfX, pivotY, pivotZ + 0.004],
          widthMeters: 0.011,
          isRound: true,
          lod: 2,
          style,
        }),
        buildStrutMesh({
          start: [sx * (yokeHalfX + 0.004), pivotY, pivotZ],
          end: [
            sx * (isTrough ? troughW * 0.5 + 0.002 : Math.max(0.01, shadeSideAnchorX - 0.004)),
            pivotY,
            pivotZ,
          ],
          widthMeters: 0.012,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }
  } else if (isMushroom) {
    // Smooth sculpted mid-century flared trumpet/hourglass stem rising into the hollow dome cavity
    const domeRimY = totalH - shadeH;
    const stemTopY = domeRimY + 0.004;
    elbowPos = [0, baseH + (stemTopY - baseH) * 0.5, 0];
    headPivot = [0, totalH - shadeH * 0.5, 0];

    const stemRBot = Math.min(baseR * 0.46, 0.048);
    const stemRWaist = Math.max(0.017, stemRBot * 0.38);
    const stemSpan = Math.max(0.08, stemTopY - baseH * 0.82);
    const profileRings = lod === 2 ? 5 : 9;
    const stemProfile: { y: number; radius: number }[] = [];
    for (let i = 0; i <= profileRings; i += 1) {
      const t = i / profileRings;
      // Smooth mid-century concave trumpet sweep tapering gracefully from base to neck
      const easeOut = Math.pow(1 - t, 1.85);
      const neckFlare = t > 0.72 ? Math.pow((t - 0.72) / 0.28, 2) * 0.007 : 0;
      const r = stemRWaist + (stemRBot - stemRWaist) * easeOut + neckFlare;
      stemProfile.push({
        y: baseH * 0.82 + t * stemSpan,
        radius: r,
      });
    }
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: stemProfile,
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );

    // Metallic upright E26 socket cup seated atop the flared stem inside the hollow dome
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: stemRWaist + 0.008 },
            { y: 0.01, radius: 0.022 },
            { y: 0.028, radius: 0.019 },
            { y: 0.032, radius: 0.017 },
          ],
          radialSegments: 12,
          capBottom: true,
          capTop: true,
        }),
        0,
        stemTopY - 0.004,
        0,
      ),
    );
  } else {
    // Classic bedside abajur: smooth turned ceramic/metal vase stem rising into upright brass socket
    const shadeBotY = totalH - shadeH;
    const stemTopY = shadeBotY + 0.018;
    elbowPos = [0, baseH + (stemTopY - baseH) * 0.5, 0];
    headPivot = [0, totalH - shadeH * 0.5, 0];

    const vaseR = Math.min(baseR * 0.74, 0.068);
    const vaseSpan = Math.max(0.08, stemTopY - baseH * 0.84);
    const vaseRings = lod === 2 ? 5 : 9;
    const vaseProfile: { y: number; radius: number }[] = [];
    for (let i = 0; i <= vaseRings; i += 1) {
      const t = i / vaseRings;
      // Classic smooth amphora/baluster curve (full belly around t=0.35, tapered neck at top)
      const belly = Math.sin(Math.pow(t, 0.75) * Math.PI);
      const r = 0.017 + (vaseR - 0.017) * (0.28 * (1 - t) + 0.72 * belly);
      vaseProfile.push({
        y: baseH * 0.84 + t * vaseSpan,
        radius: r,
      });
    }
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: vaseProfile,
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );

    // Gleaming metallic neck collar + upright E26 socket cup seated ON TOP of the vase
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.006, radius: 0.024 },
            { y: 0.008, radius: 0.026 },
            { y: 0.018, radius: 0.021 },
            { y: 0.044, radius: 0.019 },
            { y: 0.048, radius: 0.017 },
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
  }

  builder.addPart({
    partId: 'lamp-body',
    parentId: null,
    label: 'Lamp Base & Stem',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(bodyParts),
    pivot: [0, 0, 0],
  });

  // 3. Hollow Lamp Shade + Physical Spider Wire Support + Correctly Oriented Socket & Bulb
  const shadeWall = 0.005;
  let localShade: MeshData;
  let bulbSocketLocalY = 0;
  const bulbOrientation: 'up' | 'down' = isHangingBulb ? 'down' : 'up';

  let isLinearLedStrip = isLinearBar || params.shadeShape === 'linear-bar';
  let linearBarWidth = Math.max(0.24, shadeR * 2.1);

  if (isArchitect || isGooseneck || isLinearBar) {
    // In architect/gooseneck/linear-bar mode, local origin [0, 0, 0] is the EXTERIOR TOP SWIVEL KNUCKLE.
    const topCapY = isLinearBar ? -0.012 : -0.024;
    const mouthY = topCapY - shadeH;

    // External swivel neck stem & internal downward E26 socket housing strictly above the bulb
    if (lod < 2) {
      localHeadHardwareParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: topCapY - (isLinearBar ? 0.012 : 0.032), radius: isLinearBar ? 0.01 : 0.016 },
            { y: topCapY - 0.006, radius: isLinearBar ? 0.012 : 0.02 },
            { y: topCapY + 0.006, radius: isLinearBar ? 0.01 : 0.016 },
            { y: -0.004, radius: 0.011 },
            { y: 0.006, radius: 0.011 },
          ],
          radialSegments: 10,
          capBottom: true,
          capTop: true,
        }),
      );
    }

    if (isLinearLedStrip) {
      const barD = 0.042;
      const barH = Math.min(0.034, Math.max(0.018, shadeH * 0.42));
      localShade = buildExtrudedPanelMesh({
        widthMeters: linearBarWidth,
        depthMeters: barD,
        thicknessMeters: barH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.009,
        bevelMeters: lod === 2 ? 0 : 0.003,
        lod,
        style,
        yBottomMeters: topCapY - barH,
      });
      bulbSocketLocalY = topCapY - barH;
    } else if (params.shadeShape === 'banker-trough') {
      const archSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));
      const banker = buildBankerArchTroughMesh({
        widthMeters: troughW,
        depthMeters: troughD,
        heightMeters: shadeH,
        wallThicknessMeters: shadeWall,
        archSegments: archSegs,
      });
      const offsetArchY = topCapY - shadeH * 0.72;
      localShade = translateMesh(banker.glassShadeMesh, 0, offsetArchY, 0);
      localHeadHardwareParts.push(translateMesh(banker.brassEndCapsMesh, 0, offsetArchY, 0));
      bulbSocketLocalY = topCapY - 0.028;
    } else if (params.shadeShape === 'dome') {
      const domeSegs = lod === 2 ? 6 : Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
      const latRings = lod === 2 ? 3 : lod === 1 ? 6 : 8;
      localShade = buildHollowDomeMesh(shadeR, shadeH, shadeWall, mouthY, domeSegs, latRings);
      bulbSocketLocalY = topCapY - 0.03;
    } else if (params.shadeShape === 'cylinder') {
      const drumSegs = lod === 2 ? 6 : Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
      const topR = shadeR * 0.94;
      localShade = buildHollowFrustumShadeMesh(
        shadeR,
        topR,
        mouthY,
        topCapY,
        shadeWall,
        drumSegs,
        false,
      );
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: topCapY - 0.016,
          outerYMeters: topCapY - 0.016,
          innerCollarRadiusMeters: 0.019,
          outerRimRadiusMeters: topR - shadeWall,
          wireRadiusMeters: 0.0024,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
      bulbSocketLocalY = topCapY - 0.028;
    } else if (params.shadeShape === 'pleated') {
      const topR = Math.max(0.032, shadeR * 0.42);
      const coneTopY = topCapY - shadeH * 0.14;
      localShade = buildPleatedShadeMesh(
        shadeR,
        topR,
        mouthY,
        coneTopY,
        shadeWall,
        radialSegs,
        lod < 2,
        lod,
      );
      bulbSocketLocalY = topCapY - 0.03;
    } else {
      // Classic ventilated architect cone shade with closed stepped vent cap around top swivel neck
      const coneSegs = lod === 2 ? 6 : Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
      const topR = Math.max(0.028, shadeR * 0.36);
      const coneTopY = topCapY - shadeH * 0.16;
      localShade = buildHollowFrustumShadeMesh(
        shadeR,
        topR,
        mouthY,
        coneTopY,
        shadeWall,
        coneSegs,
        lod < 2,
      );
      bulbSocketLocalY = topCapY - 0.03;
    }
  } else if (isBanker) {
    // Banker mode: local origin [0, 0, 0] is the side-cap pivot axis held externally by the U-yoke!
    if (params.shadeShape === 'banker-trough') {
      const archSegs = Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));
      const banker = buildBankerArchTroughMesh({
        widthMeters: troughW,
        depthMeters: troughD,
        heightMeters: shadeH,
        wallThicknessMeters: shadeWall,
        archSegments: archSegs,
      });
      localShade = banker.glassShadeMesh;
      localHeadHardwareParts.push(banker.brassEndCapsMesh);

      // Internal ceiling brass socket mounted strictly underneath the inside glass crown
      const crownInnerY = shadeH * 0.72 - shadeWall - 0.002;
      localHeadHardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: -0.02, radius: 0.014 },
              { y: -0.004, radius: 0.017 },
              { y: 0.002, radius: 0.015 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          crownInnerY,
          0,
        ),
      );
      bulbSocketLocalY = crownInnerY - 0.018;
    } else if (params.shadeShape === 'dome') {
      const domeSegs = Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
      const latRings = lod === 2 ? 4 : lod === 1 ? 6 : 8;
      const baseY = -shadeH * 0.38;
      localShade = buildHollowDomeMesh(shadeR, shadeH, shadeWall, baseY, domeSegs, latRings);
      const apexInnerY = baseY + shadeH - shadeWall - 0.004;
      localHeadHardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: -0.022, radius: 0.015 },
              { y: 0.004, radius: 0.018 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          apexInnerY,
          0,
        ),
      );
      bulbSocketLocalY = apexInnerY - 0.02;
    } else {
      // Cone or cylinder mounted on banker yoke: open top & bottom with 3-spoke spider fitter!
      const segs = Math.max(10, Math.round(resolveCurveSegments(20, lod, style, 10)));
      const topR = params.shadeShape === 'cone' ? Math.max(0.032, shadeR * 0.45) : shadeR * 0.95;
      localShade = buildHollowFrustumShadeMesh(
        shadeR,
        topR,
        -shadeH * 0.5,
        shadeH * 0.5,
        shadeWall,
        segs,
        false,
      );
      const spiderY = shadeH * 0.36;
      const frac = (spiderY + shadeH * 0.5) / Math.max(0.01, shadeH);
      const innerRAtSpider = shadeR + (topR - shadeR) * frac - shadeWall;
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderY,
          outerYMeters: spiderY,
          innerCollarRadiusMeters: 0.018,
          outerRimRadiusMeters: innerRAtSpider,
          wireRadiusMeters: 0.0024,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: -0.024, radius: 0.016 },
              { y: 0.008, radius: 0.019 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          spiderY,
          0,
        ),
      );
      bulbSocketLocalY = spiderY - 0.022;
    }
  } else {
    // Upright styles: mushroom-dome & classic-shade!
    // Shade local coordinates span [-shadeH * 0.5, +shadeH * 0.5].
    // Socket collar sits near the lower inside of the shade and bulb rises UPWARD (+Y)!
    const localSocketTopY = isMushroom
      ? -shadeH * 0.5 + 0.032
      : -shadeH * 0.5 + 0.058;
    const spiderInnerY = localSocketTopY - 0.022;
    bulbSocketLocalY = localSocketTopY - 0.004;

    if (params.shadeShape === 'dome') {
      const domeSegs = Math.max(12, Math.round(resolveCurveSegments(22, lod, style, 10)));
      const latRings = lod === 2 ? 4 : lod === 1 ? 6 : 9;
      const domeBotY = -shadeH * 0.5;
      localShade = buildHollowDomeMesh(shadeR, shadeH, shadeWall, domeBotY, domeSegs, latRings);

      // Physical 3-spoke internal spider wire frame anchoring the hollow dome to the stem socket!
      const spiderOuterY = domeBotY + shadeH * 0.28;
      const phiAtSpider = Math.asin(Math.min(0.95, 0.28));
      const domeInnerRAtSpider = Math.max(0.03, Math.cos(phiAtSpider) * (shadeR - shadeWall));
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderInnerY,
          outerYMeters: spiderOuterY,
          innerCollarRadiusMeters: 0.021,
          outerRimRadiusMeters: domeInnerRAtSpider,
          wireRadiusMeters: 0.0024,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    } else if (params.shadeShape === 'banker-trough') {
      const archSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));
      const banker = buildBankerArchTroughMesh({
        widthMeters: troughW,
        depthMeters: troughD,
        heightMeters: shadeH,
        wallThicknessMeters: shadeWall,
        archSegments: archSegs,
      });
      localShade = banker.glassShadeMesh;
      const yokeHalfX = troughW * 0.5 + 0.015;
      localHeadHardwareParts.push(
        banker.brassEndCapsMesh,
        // Complete U-yoke cradle: lower crossbar through upright socket + vertical side risers + inward pivot pins
        buildStrutMesh({
          start: [-(yokeHalfX + 0.004), spiderInnerY, 0],
          end: [yokeHalfX + 0.004, spiderInnerY, 0],
          widthMeters: 0.0085,
          isRound: true,
          lod: 2,
          style,
        }),
      );
      for (const sx of [-1, 1] as const) {
        localHeadHardwareParts.push(
          buildStrutMesh({
            start: [sx * yokeHalfX, spiderInnerY - 0.003, 0],
            end: [sx * yokeHalfX, 0.004, 0],
            widthMeters: 0.0085,
            isRound: true,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [sx * (yokeHalfX + 0.004), 0, 0],
            end: [sx * (troughW * 0.5 + 0.002), 0, 0],
            widthMeters: 0.011,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
    } else if (params.shadeShape === 'cylinder') {
      const drumSegs = Math.max(12, Math.round(resolveCurveSegments(22, lod, style, 10)));
      const topR = shadeR * 0.96;
      localShade = buildHollowFrustumShadeMesh(
        shadeR,
        topR,
        -shadeH * 0.5,
        shadeH * 0.5,
        shadeWall,
        drumSegs,
        false,
      );
      const frac = (spiderInnerY + shadeH * 0.5) / Math.max(0.01, shadeH);
      const innerRAtSpider = shadeR + (topR - shadeR) * frac - shadeWall;
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderInnerY,
          outerYMeters: spiderInnerY,
          innerCollarRadiusMeters: 0.022,
          outerRimRadiusMeters: innerRAtSpider,
          wireRadiusMeters: 0.0024,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    } else if (params.shadeShape === 'pleated') {
      const topR = Math.max(0.038, shadeR * 0.48);
      localShade = buildPleatedShadeMesh(
        shadeR,
        topR,
        -shadeH * 0.5,
        shadeH * 0.5,
        shadeWall,
        radialSegs,
        false,
        lod,
      );
      const spiderOuterY = Math.min(shadeH * 0.25, spiderInnerY + 0.012);
      const frac = Math.max(0, Math.min(1, (spiderOuterY + shadeH * 0.5) / Math.max(0.01, shadeH)));
      const innerRAtSpider = shadeR + (topR - shadeR) * frac - shadeWall;
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderInnerY,
          outerYMeters: spiderOuterY,
          innerCollarRadiusMeters: 0.022,
          outerRimRadiusMeters: innerRAtSpider,
          wireRadiusMeters: 0.0024,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    } else if (isLinearLedStrip) {
      const barD = 0.042;
      const barH = Math.min(0.034, Math.max(0.018, shadeH * 0.42));
      localShade = buildExtrudedPanelMesh({
        widthMeters: linearBarWidth,
        depthMeters: barD,
        thicknessMeters: barH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.009,
        bevelMeters: lod === 2 ? 0 : 0.003,
        lod,
        style,
        yBottomMeters: -barH * 0.5,
      });
      bulbSocketLocalY = -barH * 0.5;
    } else {
      // Classic tapered cone shade (open top & bottom) + physical 3-spoke metallic Uno spider fitter!
      const coneSegs = Math.max(12, Math.round(resolveCurveSegments(22, lod, style, 10)));
      const topR = Math.max(0.036, shadeR * 0.44);
      localShade = buildHollowFrustumShadeMesh(
        shadeR,
        topR,
        -shadeH * 0.5,
        shadeH * 0.5,
        shadeWall,
        coneSegs,
        false,
      );
      const spiderOuterY = Math.min(shadeH * 0.25, spiderInnerY + 0.012);
      const frac = Math.max(0, Math.min(1, (spiderOuterY + shadeH * 0.5) / Math.max(0.01, shadeH)));
      const innerRAtSpider = shadeR + (topR - shadeR) * frac - shadeWall;
      localHeadHardwareParts.push(
        buildShadeSpiderFitterMesh({
          innerYMeters: spiderInnerY,
          outerYMeters: spiderOuterY,
          innerCollarRadiusMeters: 0.022,
          outerRimRadiusMeters: innerRAtSpider,
          wireRadiusMeters: 0.0024,
          spokeCount: 3,
          includeOuterHoop: true,
          lod,
          style,
        }),
      );
    }
  }

  const placeInHeadSpace = (mesh: MeshData): MeshData =>
    translateMesh(
      rotateMeshEulerXYZ(mesh, headPitchRad, 0, 0),
      headPivot[0],
      headPivot[1],
      headPivot[2],
    );

  const placedShade = placeInHeadSpace(localShade);

  builder.addPart({
    partId: 'lamp-shade',
    parentId: 'lamp-body',
    label: 'Lamp Shade',
    materialSlot: 'shade',
    material: shadeMaterial,
    mesh: placedShade,
    pivot: headPivot,
  });

  // 4. Correctly Oriented Emissive Bulb / Steampunk Edison Caged Tube
  // Guarantee upright bulbs inside a closed dome or banker trough strictly clear the inner ceiling with >= 12mm margin.
  const uprightCeilingLocalY =
    params.shadeShape === 'banker-trough'
      ? shadeH * 0.72 - shadeWall - 0.012
      : shadeH * 0.5 - shadeWall - 0.012;
  const uprightDomeHeadroom =
    bulbOrientation === 'up' && (params.shadeShape === 'dome' || params.shadeShape === 'banker-trough')
      ? Math.max(0.036, uprightCeilingLocalY - bulbSocketLocalY)
      : Number.POSITIVE_INFINITY;
  const maxBulbR =
    isBanker && params.shadeShape === 'banker-trough'
      ? Math.min(shadeH * 0.28, 0.024)
      : Math.min(shadeR * 0.34, shadeH * 0.28, 0.03, uprightDomeHeadroom / 2.6);
  const bulbR = Math.max(0.012, maxBulbR);
  let localBulbMesh: MeshData;
  let bulbCenterLocalY = bulbSocketLocalY + (bulbOrientation === 'up' ? bulbR * 1.4 : -bulbR * 1.4);

  if (isLinearLedStrip) {
    // Continuous recessed LED optical diffuser bar along X on underside of linear light bar
    localBulbMesh = buildExtrudedPanelMesh({
      widthMeters: linearBarWidth * 0.88,
      depthMeters: 0.024,
      thicknessMeters: 0.006,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: 0.004,
      bevelMeters: 0,
      lod: 2,
      style,
      yBottomMeters: bulbSocketLocalY - 0.004,
    });
    bulbCenterLocalY = bulbSocketLocalY - 0.002;
  } else if (designStyle === 'steampunk' && lod < 2) {
    const edisonH = Math.min(shadeH * 0.58, 0.075, uprightDomeHeadroom * 0.85);
    const edison = buildEdisonFilamentTubeMesh({
      radiusMeters: Math.max(0.013, bulbR * 0.72),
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
    bulbCenterLocalY = bulbSocketLocalY + (bulbOrientation === 'up' ? edisonH * 0.55 : -edisonH * 0.55);
  } else {
    const bulbSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 8)));
    const bulb = buildLightBulbMesh({
      radiusMeters: bulbR,
      orientation: bulbOrientation,
      radialSegments: bulbSegs,
      lod,
    });
    if (lod < 2) {
      localHeadHardwareParts.push(translateMesh(bulb.screwBaseMesh, 0, bulbSocketLocalY, 0));
    }
    localBulbMesh = translateMesh(bulb.glassBulbMesh, 0, bulbSocketLocalY, 0);
  }

  // Classic brass beaded pull chain hanging beside socket collar (LOD0 only, clear of bulb glass)
  if (params.hasPullChain && lod === 0 && !isLinearLedStrip) {
    const chainX = 0.022;
    const chainZ = 0.012;
    const chainTopY = bulbSocketLocalY - 0.004;
    const chainLen = Math.min(0.085, shadeH * 0.45);
    localHeadHardwareParts.push(
      buildStrutMesh({
        start: [chainX, chainTopY, chainZ],
        end: [chainX, chainTopY - chainLen, chainZ],
        widthMeters: 0.0024,
        isRound: true,
        lod: 2,
        style,
      }),
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.014, radius: 0.002 },
            { y: -0.007, radius: 0.0055 },
            { y: 0, radius: 0.003 },
          ],
          radialSegments: 7,
          capBottom: true,
          capTop: true,
        }),
        chainX,
        chainTopY - chainLen,
        chainZ,
      ),
    );
  }

  for (const part of localHeadHardwareParts) {
    hardwareParts.push(placeInHeadSpace(part));
  }

  const bulbMesh = placeInHeadSpace(localBulbMesh);

  builder.addPart({
    partId: 'lamp-bulb',
    parentId: 'lamp-shade',
    label: 'Lamp Emissive Bulb',
    materialSlot: 'bulb',
    material: bulbMaterial,
    mesh: bulbMesh,
  });

  // 5. V2 Design Style Modular Components (compact LOD to guarantee <= 4,000 tris simple budget!)
  if (designStyle === 'atompunk' && lightStripEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'vertical',
      slotCount: 3,
      slotLengthMeters: 0.022,
      slotWidthMeters: 0.005,
      slotDepthMeters: 0.005,
      spacingMeters: 0.011,
      withChromeSurround: false,
      lod: 1,
      style,
    });
    const stripY = isClamp
      ? 0.014 + baseH * 0.52
      : params.baseShape === 'weighted-square'
        ? baseH * 0.32
        : baseH * 0.45;
    const stripZ = isClamp
      ? clampFrontZ
      : params.baseShape === 'weighted-square'
        ? baseR * 0.925
        : baseR * 0.96;
    builder.addPart({
      partId: 'atompunk-status-pocket',
      parentId: 'lamp-body',
      label: 'Atompunk Base Indicator Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-status-lenses',
      parentId: 'lamp-body',
      label: 'Atompunk Base Indicator Lenses',
      materialSlot: 'bulb',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (gearEnabled) {
      const reqR = readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.032);
      const gearR = Math.max(0.025, Math.min(0.045, reqR));
      const teeth = Math.max(
        8,
        Math.min(12, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10))),
      );
      const gearMesh = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: 0.008,
        teethCount: teeth,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const gearOffsetX = isArchitect ? 0.021 : 0.017;
      hardwareParts.push(
        translateMesh(gearMesh, gearOffsetX, elbowPos[1], elbowPos[2]),
        // Solid horizontal brass axle pin anchoring the side gear flush into the elbow/stem hub
        buildStrutMesh({
          start: [0, elbowPos[1], elbowPos[2]],
          end: [gearOffsetX + 0.006, elbowPos[1], elbowPos[2]],
          widthMeters: 0.009,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }
    if (dialEnabled) {
      const dialR = Math.max(
        0.014,
        Math.min(
          isClamp ? Math.min(0.016, clampW * 0.21) : 0.024,
          readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.02),
        ),
      );
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: isClamp ? 0.009 : 0.01,
        includeStem: !isClamp,
        lod: 1,
        style,
      });
      // Mount gauge physically ON/IN the active base geometry (zero floating or overlap on clamp, square, or round bases!)
      const gaugePos: VectorTuple = isClamp
        ? [0, 0.014 + baseH * 0.56, clampFrontZ - 0.002]
        : params.baseShape === 'weighted-square'
          ? [baseR * 0.44, baseTopY + dialR * 1.44, baseR * 0.44]
          : [baseR * 0.42, baseH * 0.92 + dialR * 1.44, baseR * 0.36];
      hardwareParts.push(translateMesh(gauge.housingMesh, gaugePos[0], gaugePos[1], gaugePos[2]));
      builder.addPart({
        partId: 'steampunk-gauge-dial',
        parentId: 'lamp-body',
        label: 'Victorian Base Gauge Dial',
        materialSlot: 'bulb',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugePos[0], gaugePos[1], gaugePos[2]),
      });
    }
  }

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'lamp-hardware',
      parentId: 'lamp-body',
      label: 'Lamp Hardware, Spider & Joints',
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
    position: [0, baseH * 0.5, baseR],
    normal: [0, 0, 1],
    compatibleTags: ['light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'arm-elbow',
    ownerPartId: 'lamp-body',
    socketType: 'socket',
    position: elbowPos,
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  const footExtent = baseR * 0.9;
  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-footExtent, 0, -footExtent],
      [footExtent, 0, -footExtent],
      [footExtent, 0, footExtent],
      [-footExtent, 0, footExtent],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  builder.addConnector({
    id: 'desk-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['tabletop', 'desk', 'shelf', 'interior-surface'],
  });

  const lightOrigin: VectorTuple = [
    headPivot[0],
    headPivot[1] + bulbCenterLocalY * Math.cos(headPitchRad),
    headPivot[2] + bulbCenterLocalY * Math.sin(headPitchRad),
  ];
  builder.addConnector({
    id: 'light-origin',
    type: 'socket',
    position: lightOrigin,
    rotation: [headPitchRad, 0, 0],
    normal: [0, -Math.cos(headPitchRad), -Math.sin(headPitchRad)],
    compatibleTags: ['light-emitter', 'point-light'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
