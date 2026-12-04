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
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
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
  const radialSegs = Math.max(8, Math.round(resolveCurveSegments(18, lod, style, 8)));

  // 1. Weighted Desk Base strictly grounded at Y = 0
  const baseH = params.baseShape === 'clamp' ? 0.048 : Math.max(0.022, Math.min(0.045, totalH * 0.08));
  const bodyParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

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
        widthMeters: baseSide * 0.76,
        depthMeters: baseSide * 0.76,
        thicknessMeters: baseH * 0.45,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.01,
        bevelMeters: 0.004,
        lod,
        style,
        yBottomMeters: baseH * 0.56,
      }),
    );
  } else if (params.baseShape === 'clamp') {
    // Desk clamp C-bracket resting at Y = 0 with top tightening collar
    const clampW = Math.max(0.05, baseR * 0.9);
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: clampW,
        depthMeters: clampW * 1.2,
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
          widthMeters: clampW * 0.72,
          depthMeters: clampW * 0.72,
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
        -clampW * 0.16,
      ),
    );
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.012 },
            { y: 0.014, radius: 0.012 },
          ],
          radialSegments: 8,
          capBottom: true,
          capTop: true,
        }),
        0,
        0.014,
        clampW * 0.25,
      ),
    );
  } else {
    // Weighted circular spun disc base
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: baseR },
          { y: baseH * 0.36, radius: baseR * 0.98 },
          { y: baseH * 0.76, radius: baseR * 0.84 },
          { y: baseH, radius: baseR * 0.34 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );
  }

  // Toggle switch button on front of base (LOD0/1)
  if (lod < 2) {
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.008 },
            { y: 0.012, radius: 0.0065 },
          ],
          radialSegments: 8,
          capBottom: true,
          capTop: true,
        }),
        0,
        baseH * 0.78,
        baseR * 0.56,
      ),
    );
  }

  // 2. Stem & Articulated Linkage + Compute Head Pivot & Orientation
  let headPivot: VectorTuple = [0, totalH - shadeH * 0.35, 0];
  let headPitchRad = 0;
  let elbowPos: VectorTuple = [0, totalH * 0.5, -0.04];

  if (params.lampStyle === 'articulated-architect') {
    const reach = Math.max(0.08, params.armReachMeters);
    const armTiltRad = degreesToRadians(params.armAngleDegrees);
    const lowerLen = (totalH - baseH) * 0.56;
    const elbowY = baseH + lowerLen * Math.cos(armTiltRad);
    const elbowZ = -lowerLen * Math.sin(armTiltRad);
    elbowPos = [0, elbowY, elbowZ];

    const wristY = Math.max(baseH + shadeH + 0.06, totalH - shadeH * 0.35);
    const wristZ = reach;
    headPivot = [0, wristY, wristZ];
    headPitchRad = degreesToRadians(params.headTiltDegrees);

    // Stem collar at base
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
        baseH * 0.92,
        0,
      ),
    );

    // Parallel twin lower struts (classic architect pantograph silhouette)
    const lowerSpread = 0.014;
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildStrutMesh({
          start: [sx * lowerSpread, baseH + 0.02, 0],
          end: [sx * lowerSpread, elbowY, elbowZ],
          widthMeters: 0.011,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
    }
    // Upper arm strut from elbow to wrist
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

    // Mechanical joint knobs at elbow and wrist
    const jointKnob = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -0.022, radius: 0.014 },
          { y: 0.022, radius: 0.014 },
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
  } else if (params.lampStyle === 'banker') {
    const reach = Math.max(0.04, params.armReachMeters);
    const stemTopY = totalH - shadeH * 0.4;
    const midY = baseH + (stemTopY - baseH) * 0.65;
    elbowPos = [0, midY, -reach * 0.25];
    headPivot = [0, stemTopY, reach * 0.55];
    headPitchRad = degreesToRadians(params.headTiltDegrees);

    bodyParts.push(
      buildStrutMesh({
        start: [0, baseH * 0.9, -reach * 0.25],
        end: [0, midY, -reach * 0.25],
        widthMeters: 0.018,
        isRound: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
      buildStrutMesh({
        start: [0, midY, -reach * 0.25],
        end: [0, stemTopY, reach * 0.55],
        widthMeters: 0.016,
        isRound: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );
    // Brass yoke arms hugging the banker trough
    const yokeHalf = shadeR * 0.96;
    hardwareParts.push(
      buildStrutMesh({
        start: [-yokeHalf, stemTopY, reach * 0.55],
        end: [yokeHalf, stemTopY, reach * 0.55],
        widthMeters: 0.01,
        isRound: true,
        lod: 2,
        style,
      }),
    );
  } else if (params.lampStyle === 'mushroom-dome') {
    const stemTopY = totalH - shadeH * 0.55;
    elbowPos = [0, baseH + (stemTopY - baseH) * 0.5, 0];
    headPivot = [0, stemTopY, 0];
    // Sculpted flared mid-century hourglass stem
    const stemRBot = Math.min(baseR * 0.55, 0.05);
    const stemRMid = Math.max(0.018, stemRBot * 0.45);
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: baseH * 0.8, radius: stemRBot },
          { y: baseH + (stemTopY - baseH) * 0.35, radius: stemRMid },
          { y: baseH + (stemTopY - baseH) * 0.78, radius: stemRMid * 1.15 },
          { y: stemTopY + 0.01, radius: stemRBot * 0.65 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );
  } else {
    // Classic bedside abajur turned vase / column stem
    const stemTopY = totalH - shadeH * 0.48;
    elbowPos = [0, baseH + (stemTopY - baseH) * 0.5, 0];
    headPivot = [0, stemTopY, 0];
    const vaseR = Math.min(baseR * 0.72, 0.068);
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: baseH * 0.85, radius: vaseR * 0.56 },
          { y: baseH + (stemTopY - baseH) * 0.28, radius: vaseR },
          { y: baseH + (stemTopY - baseH) * 0.62, radius: vaseR * 0.76 },
          { y: baseH + (stemTopY - baseH) * 0.86, radius: 0.022 },
          { y: stemTopY, radius: 0.018 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );
    // Socket collar + pull-chain bead
    hardwareParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.024 },
            { y: 0.036, radius: 0.02 },
          ],
          radialSegments: 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        stemTopY - 0.01,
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

  // 3. Lamp Shade (centered in head-local space around [0, 0, 0], then tilted & placed at headPivot)
  const shadeWall = 0.005;
  let localShade: MeshData;
  let bulbLocalY = -shadeH * 0.22;

  if (params.shadeShape === 'banker-trough') {
    const troughW = shadeR * 1.92;
    const troughD = Math.max(0.08, shadeH * 1.18);
    const troughH = shadeH;
    // Arched banker hood + brass end-caps
    const hoodTop = buildExtrudedPanelMesh({
      widthMeters: troughW,
      depthMeters: troughD * 0.72,
      thicknessMeters: troughH * 0.45,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: 0.018,
      bevelMeters: 0.008,
      lod,
      style,
      yBottomMeters: 0,
    });
    const hoodFrontLip = translateMesh(
      rotateMeshEulerXYZ(
        buildExtrudedPanelMesh({
          widthMeters: troughW,
          depthMeters: troughH * 0.75,
          thicknessMeters: 0.008,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod,
          style,
          yBottomMeters: 0,
        }),
        degreesToRadians(62),
        0,
        0,
      ),
      0,
      -troughH * 0.26,
      troughD * 0.38,
    );
    const hoodBackLip = translateMesh(
      rotateMeshEulerXYZ(
        buildExtrudedPanelMesh({
          widthMeters: troughW,
          depthMeters: troughH * 0.75,
          thicknessMeters: 0.008,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod,
          style,
          yBottomMeters: 0,
        }),
        degreesToRadians(-62),
        0,
        0,
      ),
      0,
      -troughH * 0.26,
      -troughD * 0.38,
    );
    localShade = mergeMeshes([hoodTop, hoodFrontLip, hoodBackLip]);
    bulbLocalY = -troughH * 0.14;
  } else if (params.shadeShape === 'dome') {
    const domeSegs = Math.max(8, Math.round(resolveCurveSegments(18, lod, style, 8)));
    const latRings = lod === 2 ? 4 : lod === 1 ? 6 : 8;
    const outerProfile: { y: number; radius: number }[] = [];
    for (let i = 0; i <= latRings; i += 1) {
      const t = i / latRings;
      const phi = t * Math.PI * 0.5;
      outerProfile.push({
        y: -shadeH * 0.35 + Math.sin(phi) * shadeH,
        radius: Math.max(0.008, Math.cos(phi) * shadeR),
      });
    }
    localShade = buildRevolutionSurfaceMesh({
      profile: outerProfile,
      radialSegments: domeSegs,
      capBottom: true,
      capTop: true,
    });
    bulbLocalY = -shadeH * 0.28;
  } else if (params.shadeShape === 'cylinder') {
    const drumSegs = Math.max(8, Math.round(resolveCurveSegments(18, lod, style, 8)));
    localShade = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.5, radius: shadeR },
        { y: shadeH * 0.5, radius: shadeR * 0.96 },
        { y: shadeH * 0.5, radius: Math.max(0.015, shadeR * 0.96 - shadeWall) },
        { y: -shadeH * 0.5, radius: Math.max(0.015, shadeR - shadeWall) },
        { y: -shadeH * 0.5, radius: shadeR },
      ],
      radialSegments: drumSegs,
      capBottom: false,
      capTop: false,
    });
    bulbLocalY = -shadeH * 0.1;
  } else {
    // Classic tapered cone shade with top vent cap
    const coneSegs = Math.max(8, Math.round(resolveCurveSegments(18, lod, style, 8)));
    const topR = Math.max(0.022, shadeR * 0.36);
    localShade = buildRevolutionSurfaceMesh({
      profile: [
        { y: -shadeH * 0.5, radius: shadeR },
        { y: shadeH * 0.32, radius: topR },
        { y: shadeH * 0.52, radius: topR * 0.72 },
        { y: shadeH * 0.52, radius: topR * 0.38 },
        { y: shadeH * 0.3, radius: Math.max(0.012, topR - shadeWall) },
        { y: -shadeH * 0.5, radius: Math.max(0.02, shadeR - shadeWall) },
        { y: -shadeH * 0.5, radius: shadeR },
      ],
      radialSegments: coneSegs,
      capBottom: false,
      capTop: true,
    });
    bulbLocalY = -shadeH * 0.24;
  }

  const placedShade = translateMesh(
    rotateMeshEulerXYZ(localShade, headPitchRad, 0, 0),
    headPivot[0],
    headPivot[1],
    headPivot[2],
  );

  builder.addPart({
    partId: 'lamp-shade',
    parentId: 'lamp-body',
    label: 'Lamp Shade',
    materialSlot: 'shade',
    material: shadeMaterial,
    mesh: placedShade,
    pivot: headPivot,
  });

  // 4. Emissive Bulb / Edison Caged Tube
  const bulbR = Math.min(shadeR * 0.36, 0.032);
  let bulbMesh: MeshData;
  if (designStyle === 'steampunk' && lod < 2) {
    const edison = buildEdisonFilamentTubeMesh({
      radiusMeters: Math.max(0.014, bulbR * 0.75),
      heightMeters: Math.min(shadeH * 0.7, 0.085),
      lod: lod === 0 ? 1 : lod,
      style,
    });
    // Flip downward into shade cavity
    const flippedHardware = rotateMeshEulerXYZ(edison.hardwareMesh, Math.PI, 0, 0);
    const flippedGlow = rotateMeshEulerXYZ(edison.glowMesh, Math.PI, 0, 0);
    hardwareParts.push(
      translateMesh(
        rotateMeshEulerXYZ(flippedHardware, headPitchRad, 0, 0),
        headPivot[0],
        headPivot[1] + bulbLocalY + 0.035,
        headPivot[2],
      ),
    );
    bulbMesh = translateMesh(
      rotateMeshEulerXYZ(flippedGlow, headPitchRad, 0, 0),
      headPivot[0],
      headPivot[1] + bulbLocalY + 0.035,
      headPivot[2],
    );
  } else {
    const bulbSegs = Math.max(6, Math.round(resolveCurveSegments(12, lod, style, 6)));
    const localBulb = buildRevolutionSurfaceMesh({
      profile: [
        { y: -bulbR * 1.1, radius: 0.004 },
        { y: -bulbR * 0.7, radius: bulbR * 0.92 },
        { y: 0, radius: bulbR },
        { y: bulbR * 0.75, radius: bulbR * 0.65 },
        { y: bulbR * 1.2, radius: bulbR * 0.42 },
      ],
      radialSegments: bulbSegs,
      capBottom: true,
      capTop: true,
    });
    bulbMesh = translateMesh(
      rotateMeshEulerXYZ(translateMesh(localBulb, 0, bulbLocalY, 0), headPitchRad, 0, 0),
      headPivot[0],
      headPivot[1],
      headPivot[2],
    );
  }

  builder.addPart({
    partId: 'lamp-bulb',
    parentId: 'lamp-shade',
    label: 'Lamp Emissive Bulb',
    materialSlot: 'bulb',
    material: bulbMaterial,
    mesh: bulbMesh,
  });

  // 5. V2 Design Style Modular Components (compact LOD to guarantee <= 4,000 tris simple budget!)
  const lightStripEnabled = isComponentInstanceEnabled(
    recipe,
    'status-lights',
    designStyle === 'atompunk',
  );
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
    const stripY = baseH * 0.5;
    const stripZ = baseR * 0.88;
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

  // Steampunk: Compact brass gear on elbow/stem + mini pressure gauge on base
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
      const reqR = readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.032);
      const gearR = Math.max(0.025, Math.min(0.045, reqR));
      const teeth = Math.max(8, Math.min(12, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10))));
      const gearMesh = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: 0.008,
        teethCount: teeth,
        orientation: 'yz',
        lod: 1,
        style,
      });
      hardwareParts.push(
        translateMesh(gearMesh, 0.024, elbowPos[1], elbowPos[2]),
      );
    }
    if (dialEnabled) {
      const dialR = Math.max(
        0.018,
        Math.min(0.028, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.022)),
      );
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.01,
        includeStem: false,
        lod: 1,
        style,
      });
      const gaugePos: VectorTuple = [baseR * 0.45, baseH + dialR * 0.85, baseR * 0.55];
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
      label: 'Lamp Hardware & Joints',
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
    headPivot[1] + bulbLocalY * Math.cos(headPitchRad),
    headPivot[2] - bulbLocalY * Math.sin(headPitchRad),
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
