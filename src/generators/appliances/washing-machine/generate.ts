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
} from '../../../model/assets/contract';
import {
  WASHING_MACHINE_DEFAULT_PARAMETERS,
  WASHING_MACHINE_GENERATOR_ID,
  WASHING_MACHINE_GENERATOR_VERSION,
  type WasherDoorRimStyle,
  type WasherGlassTint,
  type WashingMachineParameters,
} from '../../../model/families/appliances/washing-machine';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
  buildValveComponent,
} from '../../components';
import { buildBoxPanel } from '../../electronics/monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildRivetedCornerBracketsMesh,
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import {
  buildCircularCutoutFacePanel,
  buildConcavePortholeGlassBowlZ,
  buildNormalizedFrontScreenPanel,
  buildPerforatedFrontDrumAssembly,
  buildPleatedBellowsGasketZ,
  buildRearPlumbingAssembly,
  buildSculptedBezelRingZ,
  buildSideAntiVibrationEmboss,
  buildTopLidGlassPane,
  buildVerticalAgitatorDrum,
} from './geometry-helpers';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

interface WasherMaterialPalette {
  readonly body: PartMaterialSpec;
  readonly hardware: PartMaterialSpec;
  readonly chromeAccent: PartMaterialSpec;
  readonly rubberGasket: PartMaterialSpec;
  readonly interior: PartMaterialSpec;
  readonly glass: PartMaterialSpec;
  readonly led: PartMaterialSpec;
  readonly softenerBlue: PartMaterialSpec;
  readonly valveRed: PartMaterialSpec;
}

function resolveGlassTintColors(tint: WasherGlassTint): {
  readonly color: string;
  readonly opacity: number;
} {
  if (tint === 'smoked') {
    return { color: '#1b2430', opacity: 0.44 };
  }
  if (tint === 'aqua') {
    return { color: '#7cc7d6', opacity: 0.34 };
  }
  return { color: '#cfe0ee', opacity: 0.28 };
}

function createWasherMaterials(recipe: AssetRecipe<WashingMachineParameters>): WasherMaterialPalette {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    WASHING_MACHINE_GENERATOR_ID,
    WASHING_MACHINE_GENERATOR_VERSION,
    'body',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    WASHING_MACHINE_GENERATOR_ID,
    WASHING_MACHINE_GENERATOR_VERSION,
    'hardware',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    WASHING_MACHINE_GENERATOR_ID,
    WASHING_MACHINE_GENERATOR_VERSION,
    'led',
  );

  const isMetalBody = p.bodyMaterial.startsWith('metal-');
  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.roughness,
    metalness:
      p.bodyMaterial === 'metal-chrome'
        ? 0.94
        : p.bodyMaterial === 'metal-painted'
          ? 0.12
          : isMetalBody
            ? 0.82
            : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial === 'metal-iron' && p.wearRatio > 0.3 ? p.wearRatio * 0.2 : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
    ...(p.bodyMaterial === 'metal-painted'
      ? { clearcoat: 0.82, clearcoatRoughness: 0.12 }
      : {}),
  };

  const rawHardware: PartMaterialSpec = {
    preset: p.hardwareMaterial,
    baseColor: p.hardwareColor,
    roughness:
      p.hardwareMaterial === 'metal-chrome'
        ? 0.12
        : p.hardwareMaterial.startsWith('metal-') || p.hardwareMaterial === 'fantasy-ornate'
          ? 0.24
          : 0.32,
    metalness:
      p.hardwareMaterial === 'metal-chrome'
        ? 0.96
        : p.hardwareMaterial.startsWith('metal-') || p.hardwareMaterial === 'fantasy-ornate'
          ? 0.88
          : 0.06,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.5,
    rust: 0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.hardwareMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed,
  };

  const chromeAccent: PartMaterialSpec = {
    preset: isSteampunk ? 'fantasy-ornate' : 'metal-chrome',
    baseColor: isSteampunk ? '#c89b44' : '#dde3ea',
    roughness: isSteampunk ? 0.28 : 0.12,
    metalness: isSteampunk ? 0.88 : 0.96,
    textureScale: 1.0,
    wear: p.wearRatio * 0.3,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed + 31,
  };

  const rubberGasket: PartMaterialSpec = {
    preset: 'plastic-molded',
    baseColor: '#48505a',
    roughness: 0.86,
    metalness: 0.0,
    textureScale: 1.8,
    wear: p.wearRatio * 0.25,
    rust: 0,
    colorVariation: 0.02,
    finish: 'matte',
    surfaceDetail: 'rubber-gasket',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed + 47,
  };

  const rawInterior: PartMaterialSpec = {
    preset: 'metal-steel',
    baseColor: '#d4dce6',
    roughness: 0.22,
    metalness: 0.9,
    textureScale: 2.2,
    wear: p.wearRatio * 0.25,
    rust: 0,
    colorVariation: 0.02,
    finish: 'satin',
    surfaceDetail: 'perforated-drum',
    grainDirection: 'horizontal',
    tintSeed: bodySeed + 17,
  };

  const glassSpec = resolveGlassTintColors(p.glassTint ?? 'clear');
  const rawGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: glassSpec.color,
    roughness: 0.04,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0,
    finish: 'gloss',
    opacity: glassSpec.opacity,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.72,
    grainDirection: 'vertical',
    tintSeed: hardwareSeed + 9,
  };

  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isPoweredLit ? '#38bdf8' : '#182026',
    roughness: 0.14,
    metalness: 0.04,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isPoweredLit ? 'washer-display' : 'off',
    emissiveIntensity: p.isPoweredLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const softenerBlue: PartMaterialSpec = {
    preset: 'plastic-molded',
    baseColor: '#2576b8',
    roughness: 0.36,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.02,
    finish: 'gloss',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed + 71,
  };

  const valveRed: PartMaterialSpec = {
    preset: 'plastic-molded',
    baseColor: '#b93832',
    roughness: 0.42,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.02,
    finish: 'satin',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed + 83,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: WASHING_MACHINE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: WASHING_MACHINE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: WASHING_MACHINE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: WASHING_MACHINE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: WASHING_MACHINE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: WASHING_MACHINE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const hardware = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: WASHING_MACHINE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: WASHING_MACHINE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: WASHING_MACHINE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: WASHING_MACHINE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: WASHING_MACHINE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: WASHING_MACHINE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const glass = harmonizeSteampunkMaterial(
    designStyle,
    'alchemical-glass',
    harmonizeRetroFuturistMaterial(designStyle, 'aqua-glass', rawGlass, {
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'glass'),
    }),
    {
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'glass') : undefined,
    },
  );

  const led = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawLed, {
    defaultBaseColor: p.isPoweredLit ? '#38bdf8' : '#182026',
    defaultWear: 0,
    defaultRoughness: 0.14,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return {
    body,
    hardware,
    chromeAccent,
    rubberGasket,
    interior: rawInterior,
    glass,
    led,
    softenerBlue,
    valveRed,
  };
}

function buildFrontPortholeUnit(options: {
  readonly centerX: number;
  readonly centerY: number;
  readonly frontZ: number;
  readonly apertureR: number;
  readonly depth: number;
  readonly doorOpenRad: number;
  readonly doorRimStyle: WasherDoorRimStyle;
  readonly hasInternalDrum: boolean;
  readonly lod: 0 | 1 | 2;
  readonly style: AssetRecipe<WashingMachineParameters>['artisticStyle'];
  readonly bodyParts: MeshData[];
  readonly hardwareParts: MeshData[];
  readonly chromeParts: MeshData[];
  readonly gasketParts: MeshData[];
  readonly interiorParts: MeshData[];
  readonly glassParts: MeshData[];
}): void {
  const {
    centerX,
    centerY,
    frontZ,
    apertureR,
    depth,
    doorOpenRad,
    doorRimStyle,
    hasInternalDrum,
    lod,
    style,
    hardwareParts,
    chromeParts,
    gasketParts,
    interiorParts,
    glassParts,
  } = options;

  const isPs1 = style === 'retro-ps1';
  const ringSegs =
    lod === 2 ? 12 : lod === 1 ? (isPs1 ? 14 : 24) : isPs1 ? 18 : 36;
  const isSmokedCover = doorRimStyle === 'smoked-acrylic';
  const isIndustrial = doorRimStyle === 'riveted-industrial';
  const isMatteMinimal = doorRimStyle === 'matte-minimal';

  const bezelOuterR = apertureR + (isSmokedCover ? 0.056 : isIndustrial ? 0.048 : 0.044);
  const drumR = apertureR * 0.87;
  const gasketDepth = 0.056;
  const drumMouthZ = frontZ - gasketDepth;
  const drumDepth = Math.max(0.18, Math.min(depth - 0.13, 0.36));

  // 1. Pleated EPDM rubber bellows door-boot gasket sealing cabinet cutout to drum mouth
  gasketParts.push(
    translateMesh(
      buildPleatedBellowsGasketZ(apertureR, drumR, gasketDepth, ringSegs, lod),
      centerX,
      centerY,
      frontZ - 0.002,
    ),
  );

  // 2. Latch striker recess slot plate on right side of cabinet opening
  if (lod < 2) {
    hardwareParts.push(
      buildBoxPanel(
        0.016,
        0.044,
        0.008,
        centerX + apertureR + 0.018,
        centerY,
        frontZ - 0.001,
        0.002,
        2,
        style,
      ),
    );
  }

  // 3. True inward-facing perforated stainless steel drum + 3 wave lifters + dark outer tub
  if (hasInternalDrum) {
    const { drumMesh, tubHousingMesh } = buildPerforatedFrontDrumAssembly({
      centerX,
      centerY,
      mouthZ: drumMouthZ,
      drumRadius: drumR,
      drumDepth,
      radialSegments: ringSegs,
      lod,
      style,
    });
    interiorParts.push(drumMesh);
    gasketParts.push(tubHousingMesh);
  } else {
    // Deep recessed dark tub backing cylinder (inward-facing!)
    const backCavY = buildRevolutionSurfaceMesh({
      profile: [
        { y: -0.09, radius: drumR },
        { y: 0, radius: drumR },
      ],
      radialSegments: ringSegs,
      invertNormals: true,
      capBottom: true,
      capTop: false,
    });
    gasketParts.push(
      translateMesh(rotateMeshEulerXYZ(backCavY, Math.PI * 0.5, 0, 0), centerX, centerY, drumMouthZ),
    );
  }

  // 4. Left-hinged porthole door rotating cleanly outward around left hinge axis
  const hingeX = centerX - bezelOuterR + 0.006;
  const hingeY = centerY;
  const hingeZ = frontZ + 0.014;
  const doorCenterLocalX = bezelOuterR - 0.006;

  const transformDoor = (m: MeshData): MeshData =>
    translateMesh(rotateMeshEulerXYZ(m, 0, -doorOpenRad, 0), hingeX, hingeY, hingeZ);

  // Heavy die-cast metallic door hinge bracket, twin pivot pins, & rotating knuckle bridge arm
  chromeParts.push(
    translateMesh(
      buildBoxPanel(0.022, isIndustrial ? 0.1 : 0.072, 0.024, 0, 0, 0, 0.003, lod === 2 ? 2 : 1, style),
      hingeX - 0.006,
      centerY,
      frontZ + 0.006,
    ),
    // Articulated hinge strap attached to the door frame so zero gap opens at 0°..115°!
    transformDoor(
      buildBoxPanel(
        0.036,
        isIndustrial ? 0.074 : 0.052,
        0.014,
        0.014,
        0,
        0.008,
        0.002,
        2,
        style,
      ),
    ),
  );
  if (lod === 0 && !isPs1) {
    const pinMesh = buildDomedButtonMesh({
      radiusMeters: 0.0055,
      thicknessMeters: 0.004,
      axis: 'z',
      lod: 2,
      style,
    });
    for (const dy of [-0.024, 0.024] as const) {
      chromeParts.push(translateMesh(pinMesh, hingeX - 0.006, centerY + dy, frontZ + 0.019));
    }
  }

  // Sculpted double-layer door bezel frame (outer bezel + inner trim halo + chrome accent ring)
  const glassOuterR = apertureR * 0.85;
  const outerRingDepth = isSmokedCover ? 0.036 : 0.032;

  if (isIndustrial) {
    chromeParts.push(
      transformDoor(
        translateMesh(
          buildSculptedBezelRingZ(glassOuterR, bezelOuterR, outerRingDepth, 0.006, ringSegs),
          doorCenterLocalX,
          0,
          0.016,
        ),
      ),
    );
    // 8 machined hex perimeter bolts around heavy commercial porthole
    if (lod < 2) {
      const boltR = (glassOuterR + bezelOuterR) * 0.52;
      const boltMesh = buildDomedButtonMesh({
        radiusMeters: 0.007,
        thicknessMeters: 0.005,
        axis: 'z',
        lod: 2,
        style,
      });
      const boltCount = lod === 0 ? 8 : 4;
      for (let i = 0; i < boltCount; i += 1) {
        const ang = (i / boltCount) * Math.PI * 2 + Math.PI / 8;
        hardwareParts.push(
          transformDoor(
            translateMesh(
              boltMesh,
              doorCenterLocalX + Math.cos(ang) * boltR,
              Math.sin(ang) * boltR,
              0.034,
            ),
          ),
        );
      }
    }
  } else {
    // Primary door outer bezel ring
    hardwareParts.push(
      transformDoor(
        translateMesh(
          buildSculptedBezelRingZ(glassOuterR, bezelOuterR, outerRingDepth, 0.007, ringSegs),
          doorCenterLocalX,
          0,
          0.016,
        ),
      ),
    );
    // Crisp metallic inner/outer accent halo ring (modern chrome or thin smoked trim)
    if (!isMatteMinimal && lod < 2) {
      const accentInner = isSmokedCover ? bezelOuterR - 0.009 : bezelOuterR - 0.016;
      chromeParts.push(
        transformDoor(
          translateMesh(
            buildSculptedBezelRingZ(accentInner, bezelOuterR + 0.002, 0.012, 0.003, ringSegs),
            doorCenterLocalX,
            0,
            0.03,
          ),
        ),
      );
      if (doorRimStyle === 'modern-chrome') {
        chromeParts.push(
          transformDoor(
            translateMesh(
              buildSculptedBezelRingZ(glassOuterR - 0.003, glassOuterR + 0.012, 0.016, 0.003, ringSegs),
              doorCenterLocalX,
              0,
              0.028,
            ),
          ),
        );
      }
    }
  }

  // Sculpted ergonomic door handle (recessed grab pocket on 2:30-3:30 right rim OR heavy industrial bar)
  if (isIndustrial) {
    // Heavy commercial cast latch handle bar on right edge
    const hx = doorCenterLocalX + bezelOuterR - 0.018;
    chromeParts.push(
      transformDoor(buildBoxPanel(0.022, 0.13, 0.016, hx, 0, 0.056, 0.004, lod === 2 ? 2 : 1, style)),
      transformDoor(buildBoxPanel(0.018, 0.024, 0.028, hx, 0.044, 0.038, 0.002, 2, style)),
      transformDoor(buildBoxPanel(0.018, 0.024, 0.028, hx, -0.044, 0.038, 0.002, 2, style)),
    );
  } else {
    // Sleek contoured vertical pull scoop nestled into the right bezel arc
    const handleAng = 0.22;
    const handleR = bezelOuterR - 0.016;
    const hx = doorCenterLocalX + Math.cos(handleAng) * handleR;
    const hy = Math.sin(handleAng) * handleR;
    hardwareParts.push(
      transformDoor(
        translateMesh(
          rotateMeshEulerXYZ(
            buildBoxPanel(0.02, 0.088, 0.022, 0, 0, 0, 0.004, lod === 2 ? 2 : 1, style),
            0,
            0,
            handleAng,
          ),
          hx,
          hy,
          0.026,
        ),
      ),
    );
    if (lod < 2) {
      chromeParts.push(
        transformDoor(
          translateMesh(
            rotateMeshEulerXYZ(
              buildBoxPanel(0.009, 0.072, 0.008, 0, 0, 0, 0.002, 2, style),
              0,
              0,
              handleAng,
            ),
            hx + 0.006,
            hy,
            0.035,
          ),
        ),
      );
    }
  }

  // Inner metallic striker latch hook on the back of the right door rim (clearly visible when door swings open!)
  if (lod < 2) {
    chromeParts.push(
      transformDoor(
        buildBoxPanel(
          0.01,
          0.026,
          0.022,
          doorCenterLocalX + apertureR + 0.012,
          0,
          -0.008,
          0.001,
          2,
          style,
        ),
      ),
    );
  }

  // 5. True Concave Sculpted Optical Glass Porthole Bowl (dipping inward toward the drum!)
  const bowlDepth = Math.min(0.064, apertureR * 0.34);
  const glassBowl = buildConcavePortholeGlassBowlZ({
    outerRadius: glassOuterR + 0.004,
    bowlDepthMeters: bowlDepth,
    frontOffsetZ: 0.02,
    radialSegments: ringSegs,
    includeOuterCoverLens: isSmokedCover,
    lod,
  });
  glassParts.push(transformDoor(translateMesh(glassBowl, doorCenterLocalX, 0, 0)));
}

export function generateWashingMachineAsset(
  recipe: AssetRecipe<WashingMachineParameters>,
): AssetResult<WashingMachineParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const washerStyle = params.washerStyle;
  const isTopLoad = washerStyle === 'top-load';
  const isStacked = washerStyle === 'stacked-laundry';
  const isCombo = washerStyle === 'washer-dryer-combo';
  const isRetroWringer = washerStyle === 'retro-wringer';
  const isCommercial = washerStyle === 'commercial-laundromat';
  const isTwinTub = washerStyle === 'twin-tub';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.005;
  const panelStyle = lod === 2 ? 'realistic-pbr' : style;

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const doorRad = degreesToRadians(params.doorOpenDegrees);
  const doorRimStyle = params.doorRimStyle ?? 'modern-chrome';
  const panelLayout = params.panelLayout ?? 'center-dial';

  const builder = createAssemblyBuilder();
  const materials = createWasherMaterials(recipe);
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    WASHING_MACHINE_GENERATOR_ID,
    WASHING_MACHINE_GENERATOR_VERSION,
    'hardware',
  );

  const bodyParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const chromeParts: MeshData[] = [];
  const gasketParts: MeshData[] = [];
  const interiorParts: MeshData[] = [];
  const glassParts: MeshData[] = [];
  const ledParts: MeshData[] = [];
  const blueAccentParts: MeshData[] = [];
  const redAccentParts: MeshData[] = [];

  // 1. Leveling feet strictly grounded at Y = 0
  const footH = isCommercial ? 0.028 : 0.022;
  const fx = halfW * 0.8;
  const fz = halfD * 0.78;
  const footSegs = lod === 2 ? 6 : 12;
  const footMesh =
    designStyle === 'steampunk' && lod < 2
      ? buildTurnedVictorianFootMesh({
          topRadiusMeters: 0.022,
          bottomRadiusMeters: 0.016,
          heightMeters: footH + 0.002,
          yBottomMeters: 0,
          lod,
          style,
        })
      : lod < 2 && !isPs1
        ? buildLevelingGlideMesh({
            radiusMeters: 0.022,
            heightMeters: footH + 0.002,
            lod: 1,
            style,
          })
        : buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.021 },
              { y: footH + 0.002, radius: 0.018 },
            ],
            radialSegments: footSegs,
            capBottom: true,
            capTop: true,
          });
  if (!isRetroWringer) {
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        gasketParts.push(translateMesh(footMesh, sx * fx, 0, sz * fz));
      }
    }
  }

  // Optional raised storage pedestal (or recessed industrial steel plinth on commercial-laundromat)
  const hasPedestal =
    params.hasPedestal &&
    (washerStyle === 'front-load' || isCombo || isCommercial);
  const commercialPlinthH = isCommercial && !hasPedestal ? 0.085 : 0;
  const pedestalH = hasPedestal ? Math.min(0.26, h * 0.24) : commercialPlinthH;

  if (hasPedestal) {
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: w - 0.006,
        depthMeters: d - 0.01,
        thicknessMeters: pedestalH - 0.004,
        shape: 'rectangle',
        bevelMeters: bevel,
        lod,
        style: panelStyle,
        yBottomMeters: footH,
      }),
    );
    // Dark shadow reveal strip between pedestal and washer body
    gasketParts.push(
      buildBoxPanel(w - 0.014, 0.008, d - 0.018, 0, footH + pedestalH - 0.002, 0, 0, 2, style),
    );
    // Pedestal drawer front face + brushed chrome bar pull
    bodyParts.push(
      buildBoxPanel(
        w * 0.9,
        pedestalH * 0.78,
        0.016,
        0,
        footH + pedestalH * 0.48,
        halfD - 0.002,
        bevel * 0.5,
        lod === 2 ? 2 : 1,
        style,
      ),
    );
    chromeParts.push(
      buildBoxPanel(
        w * 0.44,
        0.014,
        0.022,
        0,
        footH + pedestalH * 0.74,
        halfD + 0.011,
        0.002,
        2,
        style,
      ),
    );
  } else if (commercialPlinthH > 0) {
    // Sleek recessed heavy-gauge dark-steel commercial toe-kick plinth + brushed stainless bottom flange
    hardwareParts.push(
      buildExtrudedPanelMesh({
        widthMeters: w - 0.024,
        depthMeters: d - 0.032,
        thicknessMeters: commercialPlinthH,
        shape: 'rectangle',
        bevelMeters: bevel * 0.4,
        lod: lod === 2 ? 2 : 1,
        style: panelStyle,
        yBottomMeters: footH,
      }),
    );
    chromeParts.push(
      buildBoxPanel(w - 0.012, 0.012, d - 0.018, 0, footH + 0.006, 0, 0.002, 2, style),
    );
  }

  const cabinetBotY = footH + pedestalH;
  const cabinetH = h - cabinetBotY;
  const cornerR = lod === 2 || isPs1 ? 0 : isRetroWringer ? 0.04 : 0.014;

  // 2. Architecture-Specific Cabinet, Drum & Door Assemblies
  if (isTwinTub) {
    // SEMI-AUTOMATIC TWIN-TUB WASHER: Molded bumper plinth, left wash basin + right spin dryer,
    // cleanly separated translucent aqua lids, sloped 3-dial control deck, and side carry handles
    const wallT = 0.028;
    const deckH = cabinetH - 0.095;
    const bodyTopY = cabinetBotY + deckH;
    const wellBotY = cabinetBotY + 0.1;
    const wellH = Math.max(0.24, deckH - 0.1);

    // Contrasting molded polypropylene lower bumper skirt + motor base
    hardwareParts.push(
      buildExtrudedPanelMesh({
        widthMeters: w + 0.006,
        depthMeters: d + 0.006,
        thicknessMeters: 0.088,
        shape: cornerR > 0 ? 'rounded-rectangle' : 'rectangle',
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel,
        lod,
        style: panelStyle,
        yBottomMeters: cabinetBotY,
      }),
    );
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: w,
        depthMeters: d,
        thicknessMeters: 0.022,
        shape: cornerR > 0 ? 'rounded-rectangle' : 'rectangle',
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel * 0.5,
        lod: lod === 2 ? 2 : 1,
        style: panelStyle,
        yBottomMeters: cabinetBotY + 0.084,
      }),
    );

    // Perimeter outer walls + center dividing partition wall between wash tub and spin tub
    const dividerX = w * 0.08; // Left wash tub wider (~58%), right spin tub (~42%)
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildBoxPanel(
          wallT,
          wellH,
          d,
          sx * (halfW - wallT * 0.5),
          wellBotY + wellH * 0.5,
          0,
          bevel * 0.5,
          lod === 2 ? 2 : 1,
          style,
        ),
      );
      // Recessed side carry grip pockets on upper side walls
      if (lod < 2) {
        hardwareParts.push(
          buildBoxPanel(
            0.01,
            0.036,
            0.12,
            sx * (halfW + 0.001),
            bodyTopY - 0.09,
            0,
            0.003,
            2,
            style,
          ),
        );
      }
    }
    bodyParts.push(
      // Front & rear walls
      buildBoxPanel(
        w - wallT * 2 + 0.004,
        wellH,
        wallT,
        0,
        wellBotY + wellH * 0.5,
        halfD - wallT * 0.5,
        bevel * 0.5,
        lod === 2 ? 2 : 1,
        style,
      ),
      buildBoxPanel(
        w - wallT * 2 + 0.004,
        wellH,
        wallT + 0.02,
        0,
        wellBotY + wellH * 0.5,
        -halfD + (wallT + 0.02) * 0.5,
        bevel * 0.5,
        lod === 2 ? 2 : 1,
        style,
      ),
      // Internal partition wall separating wash basin from spin dryer
      buildBoxPanel(
        wallT,
        wellH,
        d - wallT * 2,
        dividerX,
        wellBotY + wellH * 0.5,
        0,
        0,
        2,
        style,
      ),
    );

    // Molded top deck bezel collar framing the perimeter lip
    hardwareParts.push(
      buildBoxPanel(w + 0.006, 0.022, 0.028, 0, bodyTopY - 0.006, halfD - 0.012, 0.003, 2, style),
    );
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        buildBoxPanel(0.028, 0.022, d + 0.004, sx * (halfW - 0.012), bodyTopY - 0.006, 0, 0.003, 2, style),
      );
    }

    // Sloped ergonomic rear control console across -Z edge with dial collars & water inlet selector
    const consoleD = 0.13;
    const consoleH = 0.095;
    hardwareParts.push(
      buildBoxPanel(
        w + 0.006,
        consoleH,
        consoleD,
        0,
        bodyTopY + consoleH * 0.5 - 0.006,
        -halfD + consoleD * 0.5,
        bevel * 0.6,
        lod === 2 ? 2 : 1,
        style,
      ),
    );
    // Light upper fascia deck plate on the console for visual contrast around the 3 dials
    bodyParts.push(
      buildBoxPanel(
        w * 0.92,
        0.01,
        consoleD * 0.72,
        0,
        bodyTopY + consoleH - 0.004,
        -halfD + consoleD * 0.54,
        0.002,
        2,
        style,
      ),
    );
    // 3 classic rotary mechanical timer/selector dials with pointer fins & chrome rings
    const dialXs = [-w * 0.3, -w * 0.08, w * 0.24];
    for (const dx of dialXs) {
      chromeParts.push(
        translateMesh(
          lod === 0 && !isPs1
            ? buildTurnedKnobMesh({
                radiusMeters: 0.024,
                lengthMeters: 0.022,
                axis: 'y',
                fluted: true,
                lod: 1,
                style,
              })
            : buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: 0.024 },
                  { y: 0.02, radius: 0.02 },
                ],
                radialSegments: lod === 2 ? 8 : 14,
                capBottom: true,
                capTop: true,
              }),
          dx,
          bodyTopY + consoleH,
          -halfD + consoleD * 0.54,
        ),
        // Ergonomic pointer fin atop each rotary timer
        buildBoxPanel(0.006, 0.012, 0.036, dx, bodyTopY + consoleH + 0.022, -halfD + consoleD * 0.54, 0.001, 2, style),
      );
    }
    // Water inlet selector switch + dual hose inlet port badge
    blueAccentParts.push(
      buildBoxPanel(0.052, 0.012, 0.022, w * 0.07, bodyTopY + consoleH + 0.004, -halfD + consoleD * 0.54, 0.002, 2, style),
    );

    // Left Wash Basin (inward-facing tub + wave pulsator) & Right Spin Dryer (perforated stainless basket)
    const washCenterX = (-halfW + wallT + dividerX - wallT * 0.5) * 0.5;
    const washW = dividerX - wallT * 0.5 - (-halfW + wallT);
    const spinCenterX = (dividerX + wallT * 0.5 + (halfW - wallT)) * 0.5;
    const spinW = halfW - wallT - (dividerX + wallT * 0.5);
    const tubCenterZ = consoleD * 0.44;
    const availTubD = d - consoleD - wallT * 1.4;
    const tubSegs = lod === 2 ? 12 : lod === 1 ? 18 : 26;

    if (params.hasInternalDrum) {
      interiorParts.push(
        buildVerticalAgitatorDrum({
          centerX: washCenterX,
          centerZ: tubCenterZ,
          bottomY: wellBotY + 0.015,
          topY: bodyTopY - 0.016,
          radius: Math.min(washW, availTubD) * 0.46,
          includeAgitator: false,
          radialSegments: tubSegs,
          lod,
          style,
        }),
        buildVerticalAgitatorDrum({
          centerX: spinCenterX,
          centerZ: tubCenterZ,
          bottomY: wellBotY + 0.05,
          topY: bodyTopY - 0.02,
          radius: Math.min(spinW, availTubD) * 0.43,
          includeAgitator: false,
          radialSegments: tubSegs,
          lod,
          style,
        }),
      );
    }

    // Dual cleanly separated hinged translucent aqua top lids with chrome front lift tabs (ZERO overlap!)
    const lidHingeZ = -halfD + consoleD + 0.008;
    const lidD = d - consoleD - 0.024;
    const buildDualLid = (cx: number, lw: number, openAng: number): void => {
      const frameW = 0.028;
      const winW = Math.max(0.08, lw - frameW * 2);
      const winD = Math.max(0.08, lidD - frameW * 2);
      const txLid = (m: MeshData): MeshData =>
        translateMesh(rotateMeshEulerXYZ(m, -openAng, 0, 0), cx, bodyTopY + 0.004, lidHingeZ);

      hardwareParts.push(
        txLid(buildBoxPanel(lw, 0.016, frameW, 0, 0.008, frameW * 0.5, 0.003, 2, style)),
        txLid(buildBoxPanel(lw, 0.016, frameW, 0, 0.008, lidD - frameW * 0.5, 0.003, 2, style)),
        txLid(buildBoxPanel(frameW, 0.016, winD + 0.004, -lw * 0.5 + frameW * 0.5, 0.008, lidD * 0.5, 0.003, 2, style)),
        txLid(buildBoxPanel(frameW, 0.016, winD + 0.004, lw * 0.5 - frameW * 0.5, 0.008, lidD * 0.5, 0.003, 2, style)),
      );
      chromeParts.push(
        txLid(buildBoxPanel(lw * 0.34, 0.009, 0.016, 0, 0.018, lidD - 0.014, 0.002, 2, style)),
      );
      glassParts.push(txLid(buildTopLidGlassPane(winW + 0.004, winD + 0.004, 0.006, 0, 0.009, lidD * 0.5)));
    };

    buildDualLid(washCenterX, washW - 0.006, doorRad);
    buildDualLid(spinCenterX, spinW - 0.006, doorRad * 0.35);

    // Front recessed horizontal brand badge & vertical styling rib
    chromeParts.push(
      buildBoxPanel(w * 0.24, 0.018, 0.005, washCenterX, bodyTopY - 0.055, halfD + 0.002, 0.002, 2, style),
    );
    hardwareParts.push(
      buildBoxPanel(0.01, wellH * 0.84, 0.004, dividerX, wellBotY + wellH * 0.5, halfD + 0.001, 0, 2, style),
    );
  } else if (isRetroWringer) {
    // AUTHENTIC 1950s CYLINDRICAL PORCELAIN-ENAMEL WRINGER WASHER ON 4 SPLAYED CHROME LEGS & CASTERS
    const tubR = Math.min(halfW, halfD) * 0.9;
    const legTopY = h * 0.28;
    const wringerHeadH = 0.165;
    const tubTopY = Math.max(legTopY + 0.34, h - wringerHeadH);
    const tubSegs = lod === 2 ? 14 : lod === 1 ? 22 : 34;

    // 4 splayed tubular steel legs grounded cleanly at Y = 0 on black swivel caster wheels!
    const wheelR = 0.022;
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const footR = tubR * 0.92;
      const topR = tubR * 0.72;
      const fxLeg = cosA * footR;
      const fzLeg = sinA * footR;
      const txLeg = cosA * topR;
      const tzLeg = sinA * topR;

      // Grounded black rubber caster wheel (bottom at Y = 0!)
      gasketParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -0.009, radius: wheelR },
                { y: 0.009, radius: wheelR },
              ],
              radialSegments: lod === 2 ? 8 : 14,
              capBottom: true,
              capTop: true,
            }),
            0,
            0,
            Math.PI * 0.5,
          ),
          fxLeg,
          wheelR,
          fzLeg,
        ),
      );
      // Chrome caster fork yoke
      chromeParts.push(
        buildBoxPanel(0.024, 0.032, 0.024, fxLeg, wheelR + 0.018, fzLeg, 0.002, 2, style),
      );

      // Sloped tubular enameled leg column connecting caster to lower tub skirt
      const dx = txLeg - fxLeg;
      const dy = legTopY + 0.04 - (wheelR + 0.03);
      const dz = tzLeg - fzLeg;
      const legLen = Math.hypot(dx, dy, dz);
      const legCyl = buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: 0.016 },
          { y: legLen, radius: 0.02 },
        ],
        radialSegments: lod === 2 ? 6 : 12,
        capBottom: true,
        capTop: true,
      });
      const tiltZ = -Math.atan2(dx, dy);
      const tiltX = Math.atan2(dz, dy);
      bodyParts.push(
        translateMesh(
          rotateMeshEulerXYZ(legCyl, tiltX, 0, tiltZ),
          fxLeg,
          wheelR + 0.026,
          fzLeg,
        ),
      );
    }

    // Lower motor housing shroud under the tub
    hardwareParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: legTopY - 0.05, radius: tubR * 0.42 },
          { y: legTopY + 0.02, radius: tubR * 0.72 },
        ],
        radialSegments: lod === 2 ? 10 : 20,
        capBottom: true,
        capTop: false,
      }),
    );

    // Classic rounded cylindrical porcelain-enameled outer tub body with rolled top collar
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: legTopY, radius: tubR * 0.76 },
          { y: legTopY + 0.04, radius: tubR * 0.96 },
          { y: legTopY + 0.09, radius: tubR },
          { y: tubTopY - 0.035, radius: tubR },
          { y: tubTopY - 0.008, radius: tubR * 0.97 },
          { y: tubTopY, radius: tubR * 0.88 },
        ],
        radialSegments: tubSegs,
        capBottom: true,
        capTop: false,
      }),
    );

    // Polished chrome waist trim band & rolled upper tub lip ring
    chromeParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: legTopY + 0.05, radius: tubR * 1.008 },
          { y: legTopY + 0.085, radius: tubR * 1.014 },
          { y: legTopY + 0.095, radius: tubR * 1.002 },
        ],
        radialSegments: tubSegs,
        capBottom: false,
        capTop: false,
      }),
      buildRevolutionSurfaceMesh({
        profile: [
          { y: tubTopY - 0.012, radius: tubR * 0.985 },
          { y: tubTopY + 0.004, radius: tubR * 0.975 },
          { y: tubTopY + 0.004, radius: tubR * 0.88 },
          { y: tubTopY - 0.01, radius: tubR * 0.88 },
        ],
        radialSegments: tubSegs,
        capBottom: false,
        capTop: false,
      }),
    );

    // Perforated stainless vertical tub interior + central aluminum fin agitator
    if (params.hasInternalDrum) {
      interiorParts.push(
        buildVerticalAgitatorDrum({
          centerX: 0,
          centerZ: 0,
          bottomY: legTopY + 0.05,
          topY: tubTopY - 0.008,
          radius: tubR * 0.86,
          includeAgitator: true,
          radialSegments: tubSegs,
          lod,
          style,
        }),
      );
    }

    // Rear-right vertical chrome wringer drive post + cast-aluminum overhead wringer head
    const rollerZ = -tubR * 0.42;
    const rollerLen = tubR * 1.48;
    const wringerY = tubTopY + 0.092;
    // Vertical drive post rising cleanly from the right-rear rim
    chromeParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: legTopY + 0.05, radius: 0.024 },
            { y: tubTopY + 0.14, radius: 0.022 },
          ],
          radialSegments: lod === 2 ? 8 : 14,
          capBottom: true,
          capTop: true,
        }),
        rollerLen * 0.5 + 0.022,
        0,
        rollerZ,
      ),
    );
    // Twin dark-grey vulcanized rubber wringer rollers
    for (const ry of [wringerY - 0.024, wringerY + 0.024] as const) {
      gasketParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -rollerLen * 0.5, radius: 0.023 },
                { y: rollerLen * 0.5, radius: 0.023 },
              ],
              radialSegments: lod === 2 ? 8 : 16,
              capBottom: true,
              capTop: true,
            }),
            0,
            0,
            Math.PI * 0.5,
          ),
          0,
          ry,
          rollerZ,
        ),
      );
    }
    // Cast-aluminum wringer gantry yokes, safety release bar, top tension screw, drain chute & hand crank
    for (const sx of [-1, 1] as const) {
      chromeParts.push(
        buildBoxPanel(0.032, 0.135, 0.056, sx * (rollerLen * 0.5 + 0.016), tubTopY + 0.088, rollerZ, 0.004, 2, style),
      );
    }
    chromeParts.push(
      // Upper tension arch bar + central thumbscrew
      buildBoxPanel(rollerLen + 0.064, 0.022, 0.044, 0, tubTopY + 0.15, rollerZ, 0.004, 2, style),
      // Lower angled aluminum drainboard chute under rollers
      buildBoxPanel(rollerLen, 0.008, 0.072, 0, wringerY - 0.052, rollerZ + 0.012, 0.002, 2, style),
      translateMesh(
        buildTurnedKnobMesh({ radiusMeters: 0.018, lengthMeters: 0.024, axis: 'y', fluted: true, lod: 1, style }),
        0,
        tubTopY + 0.16,
        rollerZ,
      ),
      // Side gearbox crank arm + handle grip
      buildBoxPanel(0.015, 0.082, 0.014, rollerLen * 0.5 + 0.048, wringerY + 0.034, rollerZ, 0.002, 2, style),
      translateMesh(
        buildTurnedKnobMesh({ radiusMeters: 0.011, lengthMeters: 0.038, axis: 'x', fluted: false, lod: 1, style }),
        rollerLen * 0.5 + 0.056,
        wringerY + 0.068,
        rollerZ,
      ),
    );

    // Properly centered domed porcelain lid (seats flush on tub rim when closed, hinges cleanly backward when open!)
    const lidR = tubR * 0.91;
    const lidPivotZ = -lidR * 0.82;
    const lidMesh = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: lidR },
        { y: 0.018, radius: lidR * 0.93 },
        { y: 0.034, radius: lidR * 0.42 },
        { y: 0.04, radius: 0.02 },
      ],
      radialSegments: tubSegs,
      capBottom: true,
      capTop: true,
    });
    const clampedRetroOpen = Math.min(doorRad, degreesToRadians(75));
    const txRetroLid = (m: MeshData): MeshData =>
      translateMesh(
        rotateMeshEulerXYZ(translateMesh(m, 0, 0, -lidPivotZ), -clampedRetroOpen, 0, 0),
        0,
        tubTopY + 0.002,
        lidPivotZ,
      );
    bodyParts.push(txRetroLid(lidMesh));
    hardwareParts.push(
      txRetroLid(
        translateMesh(
          buildTurnedKnobMesh({ radiusMeters: 0.021, lengthMeters: 0.024, axis: 'y', fluted: false, lod: 1, style }),
          0,
          0.038,
          0,
        ),
      ),
    );

    // Vintage chromed front badge & agitator clutch lever on front curve of cylindrical tub
    chromeParts.push(
      buildBoxPanel(tubR * 0.64, 0.024, 0.01, 0, tubTopY - 0.11, tubR + 0.002, 0.003, 2, style),
      translateMesh(
        buildTurnedKnobMesh({ radiusMeters: 0.022, lengthMeters: 0.022, axis: 'z', fluted: true, lod: 1, style }),
        0,
        tubTopY - 0.21,
        tubR + 0.002,
      ),
    );
  } else if (isTopLoad) {
    // TOP-LOAD VERTICAL AGITATOR WITH PANORAMIC TEMPERED GLASS LID & BLEACH DISPENSER
    const wallT = 0.036;
    const rearConsoleH = 0.12;
    const deckH = cabinetH - rearConsoleH;
    const bodyTopY = cabinetBotY + deckH;
    const wellBotY = cabinetBotY + 0.078;
    const wellH = Math.max(0.26, deckH - 0.078);

    // Recessed lower plinth base so rubber leveling feet are cleanly visible
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: w - 0.008,
        depthMeters: d - 0.008,
        thicknessMeters: 0.082,
        shape: cornerR > 0 ? 'rounded-rectangle' : 'rectangle',
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel,
        lod,
        style: panelStyle,
        yBottomMeters: cabinetBotY,
      }),
    );

    // Clean straight vertical side, front, and back walls forming a true hollow wash tub well
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildBoxPanel(
          wallT,
          wellH,
          d,
          sx * (halfW - wallT * 0.5),
          wellBotY + wellH * 0.5,
          0,
          bevel * 0.5,
          lod === 2 ? 2 : 1,
          style,
        ),
      );
      // Subtle recessed side grip pocket near top-rear (authentic top-loader service handle)
      if (lod === 0 && !isPs1) {
        hardwareParts.push(
          buildBoxPanel(0.006, 0.026, 0.095, sx * (halfW + 0.001), bodyTopY - 0.12, -0.04, 0.002, 2, style),
        );
      }
    }
    bodyParts.push(
      buildBoxPanel(
        w - wallT * 2 + 0.004,
        wellH,
        wallT,
        0,
        wellBotY + wellH * 0.5,
        halfD - wallT * 0.5,
        bevel * 0.5,
        lod === 2 ? 2 : 1,
        style,
      ),
      buildBoxPanel(
        w - wallT * 2 + 0.004,
        wellH,
        wallT + 0.025,
        0,
        wellBotY + wellH * 0.5,
        -halfD + (wallT + 0.025) * 0.5,
        bevel * 0.5,
        lod === 2 ? 2 : 1,
        style,
      ),
    );

    // Internal perforated stainless steel vertical wash basket + central helical agitator + corner bleach cup
    const tubR = Math.min(w, d) * 0.37;
    if (params.hasInternalDrum) {
      const segs = lod === 2 ? 12 : lod === 1 ? (isPs1 ? 14 : 20) : isPs1 ? 18 : 32;
      interiorParts.push(
        buildVerticalAgitatorDrum({
          centerX: 0,
          centerZ: 0.025,
          bottomY: wellBotY + 0.02,
          topY: bodyTopY - 0.016,
          radius: tubR,
          includeAgitator: true,
          radialSegments: segs,
          lod,
          style,
        }),
      );
      // Dark outer splash ring collar lining the top opening
      gasketParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: bodyTopY - 0.02, radius: tubR * 0.99 },
              { y: bodyTopY - 0.002, radius: tubR * 1.07 },
              { y: bodyTopY - 0.002, radius: tubR * 1.13 },
            ],
            radialSegments: segs,
            invertNormals: true,
            capBottom: false,
            capTop: false,
          }),
          0,
          0,
          0.025,
        ),
      );
      // Front-left molded blue liquid bleach/softener corner dispenser visible through glass lid
      if (lod < 2) {
        blueAccentParts.push(
          buildBoxPanel(0.068, 0.014, 0.068, -halfW + 0.075, bodyTopY - 0.008, halfD - 0.078, 0.003, 2, style),
        );
      }
    } else {
      gasketParts.push(buildBoxPanel(w * 0.72, 0.02, d * 0.72, 0, wellBotY + 0.02, 0, 0, 2, style));
    }

    // Sloped rear control console across -Z back edge
    const consoleD = 0.125;
    bodyParts.push(
      buildBoxPanel(
        w,
        rearConsoleH,
        consoleD,
        0,
        bodyTopY + rearConsoleH * 0.5 - 0.004,
        -halfD + consoleD * 0.5,
        bevel * 0.6,
        lod === 2 ? 2 : 1,
        style,
      ),
    );
    const ctrlZ = -halfD + consoleD + 0.002;
    const ctrlY = bodyTopY + rearConsoleH * 0.5;
    hardwareParts.push(
      buildBoxPanel(w * 0.9, rearConsoleH * 0.72, 0.01, 0, ctrlY, ctrlZ, 0.002, 2, style),
    );
    // Center chrome-collared cycle selector dial + left water-level dial
    for (const [dx, rad] of [
      [-w * 0.28, 0.02],
      [-w * 0.06, 0.027],
    ] as const) {
      chromeParts.push(
        translateMesh(
          lod === 0 && !isPs1
            ? buildTurnedKnobMesh({
                radiusMeters: rad,
                lengthMeters: 0.018,
                axis: 'z',
                fluted: true,
                lod: 1,
                style,
              })
            : rotateMeshEulerXYZ(
                buildRevolutionSurfaceMesh({
                  profile: [
                    { y: 0, radius: rad },
                    { y: 0.016, radius: rad * 0.88 },
                  ],
                  radialSegments: lod === 2 ? 8 : 16,
                  capBottom: true,
                  capTop: true,
                }),
                Math.PI * 0.5,
                0,
                0,
              ),
          dx,
          ctrlY,
          ctrlZ + 0.004,
        ),
      );
    }
    // Crisp normalized-UV 512px LED readout display + Start/Pause button
    ledParts.push(
      buildNormalizedFrontScreenPanel(0.112, 0.048, 0.006, w * 0.21, ctrlY, ctrlZ + 0.005),
    );
    if (lod === 0 && !isPs1) {
      chromeParts.push(
        translateMesh(
          buildDomedButtonMesh({ radiusMeters: 0.011, thicknessMeters: 0.005, axis: 'z', lod: 2, style }),
          w * 0.08,
          ctrlY,
          ctrlZ + 0.005,
        ),
      );
    }

    // Hinged Top Viewing Lid with sculpted frame, chrome front handle bar, and crystal panoramic glass!
    const lidW = w - wallT * 1.4;
    const lidD = d - consoleD - wallT * 0.6;
    const hingeZ = -halfD + consoleD + 0.01;
    const hingeY = bodyTopY + 0.002;
    const transformLid = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, -doorRad, 0, 0), 0, hingeY, hingeZ);

    const lidFrameSide = 0.056;
    const winW = lidW - lidFrameSide * 2;
    const winD = lidD - lidFrameSide * 2;
    const lidZCenter = lidD * 0.5;

    hardwareParts.push(
      transformLid(buildBoxPanel(lidW, 0.022, lidFrameSide, 0, 0.011, lidFrameSide * 0.5, 0.003, 2, style)),
      transformLid(buildBoxPanel(lidW, 0.022, lidFrameSide, 0, 0.011, lidD - lidFrameSide * 0.5, 0.003, 2, style)),
    );
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        transformLid(
          buildBoxPanel(
            lidFrameSide,
            0.022,
            winD + 0.004,
            sx * (lidW * 0.5 - lidFrameSide * 0.5),
            0.011,
            lidZCenter,
            0.003,
            2,
            style,
          ),
        ),
      );
    }
    // Front lid chrome pull bar handle with sculpted end brackets
    chromeParts.push(
      transformLid(buildBoxPanel(lidW * 0.44, 0.012, 0.02, 0, 0.024, lidD - 0.018, 0.003, 2, style)),
    );
    // Thick beveled translucent glass viewing pane
    glassParts.push(
      transformLid(buildTopLidGlassPane(winW + 0.008, winD + 0.008, 0.008, 0, 0.013, lidZCenter)),
    );
  } else {
    // FRONT-LOAD, WASHER-DRYER COMBO, STACKED LAUNDRY TOWER, OR COMMERCIAL LAUNDROMAT
    // True hollow cabinet walls + TRUE CIRCULAR CUTOUT FRONT SHEET (ZERO solid block obstructing the drum!)
    const topWorktopH = isCommercial ? 0.02 : 0.026;
    const coinTowerH = isCommercial ? 0.13 : 0;
    const bandH = isStacked ? 0.145 : isCommercial ? 0.125 : 0.132;
    const sideWallT = 0.026;
    const backWallT = 0.024;
    const frontSheetT = 0.022;
    const mainBodyH = cabinetH - coinTowerH - topWorktopH;
    const mainTopY = cabinetBotY + mainBodyH;

    const topBandY = isStacked
      ? cabinetBotY + mainBodyH * 0.51
      : mainTopY - bandH * 0.5;

    // 2a. Hollow outer carcass: Left wall, Right wall, Back wall, Bottom floor pan, Sculpted overhanging Top Worktop!
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildBoxPanel(
          sideWallT,
          mainBodyH,
          d - frontSheetT,
          sx * (halfW - sideWallT * 0.5),
          cabinetBotY + mainBodyH * 0.5,
          -frontSheetT * 0.5,
          0,
          2,
          style,
        ),
      );
      // Smooth hydro-formed anti-vibration concentric side embossing on modern painted front-loaders (LOD0)
      if (lod === 0 && !isPs1 && !isCommercial && params.bodyMaterial !== 'metal-steel') {
        if (isStacked) {
          for (const fy of [0.26, 0.74] as const) {
            bodyParts.push(
              buildSideAntiVibrationEmboss(sx, sx * halfW, cabinetBotY + mainBodyH * fy, 0, Math.min(d, mainBodyH * 0.44) * 0.3, lod, 0.002),
            );
          }
        } else {
          bodyParts.push(
            buildSideAntiVibrationEmboss(sx, sx * halfW, cabinetBotY + (mainBodyH - bandH) * 0.48, 0, Math.min(d, mainBodyH) * 0.29, lod, 0.0022),
          );
        }
      }
    }

    // Back structural wall & bottom floor pan
    bodyParts.push(
      buildBoxPanel(
        w - sideWallT * 2 + 0.004,
        mainBodyH,
        backWallT,
        0,
        cabinetBotY + mainBodyH * 0.5,
        -halfD + backWallT * 0.5,
        0,
        2,
        style,
      ),
      buildBoxPanel(
        w - sideWallT * 2 + 0.004,
        0.028,
        d - frontSheetT,
        0,
        cabinetBotY + 0.014,
        -frontSheetT * 0.5,
        0,
        2,
        style,
      ),
    );

    // Sculpted overhanging Top Worktop Deck with subtle shadow seam line below it
    gasketParts.push(
      buildBoxPanel(w - 0.012, 0.006, d - 0.012, 0, mainTopY + 0.002, 0, 0, 2, style),
    );
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: w + 0.004,
        depthMeters: d + 0.006,
        thicknessMeters: topWorktopH,
        shape: cornerR > 0 ? 'rounded-rectangle' : 'rectangle',
        cornerRadiusMeters: Math.min(0.014, cornerR),
        bevelMeters: bevel * 0.7,
        lod,
        style: panelStyle,
        yBottomMeters: mainTopY + 0.002,
      }),
    );

    // Commercial Laundromat Coin-Op / Card Payment Tower atop rear-top worktop
    if (isCommercial) {
      const towerD = Math.min(0.22, d * 0.34);
      const towerY = mainTopY + topWorktopH + coinTowerH * 0.5;
      const towerZ = -halfD + towerD * 0.5 + 0.012;
      bodyParts.push(
        buildBoxPanel(w * 0.96, coinTowerH, towerD, 0, towerY, towerZ, bevel * 0.6, lod === 2 ? 2 : 1, style),
      );
      // Stainless pay-terminal fascia + coin slide mechanism + coin vault lock + contactless NFC pad
      hardwareParts.push(
        buildBoxPanel(w * 0.88, coinTowerH * 0.74, 0.012, 0, towerY, towerZ + towerD * 0.5 + 0.004, 0.002, 2, style),
        // Dark contactless card-tap pad surround on left
        buildBoxPanel(0.11, 0.064, 0.008, -w * 0.18, towerY, towerZ + towerD * 0.5 + 0.01, 0.002, 2, style),
      );
      chromeParts.push(
        // Heavy commercial coin-slide chute plate + coin return cup on right
        buildBoxPanel(0.064, 0.072, 0.018, w * 0.26, towerY, towerZ + towerD * 0.5 + 0.012, 0.002, 2, style),
        buildBoxPanel(0.036, 0.022, 0.012, w * 0.11, towerY - 0.018, towerZ + towerD * 0.5 + 0.011, 0.001, 2, style),
        // Upper stainless soap powder hopper lid on left-front top worktop
        buildBoxPanel(w * 0.34, 0.012, 0.14, -w * 0.24, mainTopY + topWorktopH + 0.006, halfD * 0.34, 0.002, 2, style),
      );
      // Dark coin slot recess + NFC glowing cyan tap indicator badge
      gasketParts.push(
        buildBoxPanel(0.006, 0.032, 0.004, w * 0.26, towerY + 0.008, towerZ + towerD * 0.5 + 0.022, 0, 2, style),
      );
      blueAccentParts.push(
        buildBoxPanel(0.072, 0.034, 0.005, -w * 0.18, towerY, towerZ + towerD * 0.5 + 0.014, 0.001, 2, style),
      );
    }

    // 2b. Front Face Cutout Panels (TRUE CIRCULAR APERTURES — ZERO SOLID WALL BLOCKING DRUM!)
    const cutoutSegs = lod === 2 ? 12 : lod === 1 ? 24 : 36;
    const apertureR = Math.min(w * 0.335, isStacked ? mainBodyH * 0.168 : (mainBodyH - bandH) * 0.365);

    if (isStacked) {
      const lowerBayH = topBandY - bandH * 0.5 - cabinetBotY;
      const upperBayBotY = topBandY + bandH * 0.5;
      const upperBayH = mainTopY - upperBayBotY;
      const lowerCenterY = cabinetBotY + lowerBayH * 0.5;
      const upperCenterY = upperBayBotY + upperBayH * 0.5;

      bodyParts.push(
        buildCircularCutoutFacePanel({
          widthMeters: w,
          heightMeters: lowerBayH,
          yBottomMeters: cabinetBotY,
          thicknessMeters: frontSheetT,
          zFrontMeters: halfD,
          holeCenterX: 0,
          holeCenterY: lowerCenterY,
          holeRadiusMeters: apertureR,
          radialSegments: cutoutSegs,
        }),
        buildCircularCutoutFacePanel({
          widthMeters: w,
          heightMeters: upperBayH,
          yBottomMeters: upperBayBotY,
          thicknessMeters: frontSheetT,
          zFrontMeters: halfD,
          holeCenterX: 0,
          holeCenterY: upperCenterY,
          holeRadiusMeters: apertureR,
          radialSegments: cutoutSegs,
        }),
        // Central control bridge band between lower washer & upper dryer
        buildBoxPanel(w, bandH, frontSheetT + 0.006, 0, topBandY, halfD - frontSheetT * 0.5, bevel * 0.4, lod === 2 ? 2 : 1, style),
      );

      // Build both lower washer and upper dryer portholes
      for (const [bIdx, cy] of [
        [0, lowerCenterY],
        [1, upperCenterY],
      ] as const) {
        buildFrontPortholeUnit({
          centerX: 0,
          centerY: cy,
          frontZ: halfD,
          apertureR,
          depth: d,
          doorOpenRad: bIdx === 0 ? doorRad : doorRad * 0.45,
          doorRimStyle,
          hasInternalDrum: params.hasInternalDrum,
          lod,
          style,
          bodyParts,
          hardwareParts,
          chromeParts,
          gasketParts,
          interiorParts,
          glassParts,
        });
      }
    } else {
      const lowerFaceH = mainBodyH - bandH;
      const portholeY = cabinetBotY + lowerFaceH * 0.52;

      // Single continuous front sheet with TRUE circular aperture around the drum!
      bodyParts.push(
        buildCircularCutoutFacePanel({
          widthMeters: w,
          heightMeters: lowerFaceH,
          yBottomMeters: cabinetBotY,
          thicknessMeters: frontSheetT,
          zFrontMeters: halfD,
          holeCenterX: 0,
          holeCenterY: portholeY,
          holeRadiusMeters: apertureR,
          radialSegments: cutoutSegs,
        }),
      );

      // Upper control fascia surround (leaving recessed pocket on upper-left for detergent drawer!)
      const drawerW = w * 0.27;
      const drawerCenterX = -halfW + drawerW * 0.5 + 0.022;
      const rightFasciaW = w - (drawerW + 0.032);
      const rightFasciaX = halfW - rightFasciaW * 0.5;

      bodyParts.push(
        // Right side of upper fascia
        buildBoxPanel(rightFasciaW, bandH, frontSheetT, rightFasciaX, topBandY, halfD - frontSheetT * 0.5, bevel * 0.3, lod === 2 ? 2 : 1, style),
        // Narrow left stile beside drawer pocket
        buildBoxPanel(0.024, bandH, frontSheetT, -halfW + 0.012, topBandY, halfD - frontSheetT * 0.5, 0, 2, style),
        // Top & bottom trim strips around drawer pocket
        buildBoxPanel(drawerW + 0.016, 0.018, frontSheetT, drawerCenterX, mainTopY - 0.009, halfD - frontSheetT * 0.5, 0, 2, style),
        buildBoxPanel(drawerW + 0.016, 0.018, frontSheetT, drawerCenterX, mainTopY - bandH + 0.009, halfD - frontSheetT * 0.5, 0, 2, style),
      );
      // Dark interior housing cavity behind the detergent drawer so pulling it out reveals real depth!
      gasketParts.push(
        buildBoxPanel(drawerW + 0.008, bandH - 0.032, 0.14, drawerCenterX, topBandY, halfD - 0.088, 0, 2, style),
      );

      buildFrontPortholeUnit({
        centerX: 0,
        centerY: portholeY,
        frontZ: halfD,
        apertureR,
        depth: d,
        doorOpenRad: doorRad,
        doorRimStyle,
        hasInternalDrum: params.hasInternalDrum,
        lod,
        style,
        bodyParts,
        hardwareParts,
        chromeParts,
        gasketParts,
        interiorParts,
        glassParts,
      });

      // Lower-right Drain Pump Filter Access Hatch (iconic detail on every real front-load washer!)
      if (params.hasDrainFilterHatch && lod < 2) {
        const hatchW = 0.095;
        const hatchH = 0.072;
        const hx = halfW - hatchW * 0.5 - 0.032;
        const hy = cabinetBotY + hatchH * 0.5 + 0.026;
        // Thin dark perimeter seam + flush body flap + tiny bottom finger-pry notch
        gasketParts.push(
          buildBoxPanel(hatchW + 0.005, hatchH + 0.005, 0.003, hx, hy, halfD + 0.0008, 0, 2, style),
        );
        bodyParts.push(
          buildBoxPanel(hatchW - 0.002, hatchH - 0.002, 0.005, hx, hy, halfD + 0.002, 0.0015, 2, style),
        );
        gasketParts.push(
          buildBoxPanel(0.022, 0.007, 0.005, hx, hy + hatchH * 0.34, halfD + 0.0035, 0, 2, style),
        );
      }
    }

    // 2c. Sliding 3-Compartment Detergent Dispenser Drawer (upper-left)
    const drawerW = w * 0.265;
    const drawerH = bandH * 0.72;
    const drawerX = -halfW + drawerW * 0.5 + 0.024;
    const drawerY = isStacked ? mainTopY - drawerH * 0.5 - 0.018 : topBandY;
    const drawerExtendZ = params.drawerOpenRatio * 0.16;

    // Beveled drawer face plate + recessed dark finger scoop + brushed chrome accent strip
    bodyParts.push(
      buildBoxPanel(
        drawerW,
        drawerH,
        0.02,
        drawerX,
        drawerY,
        halfD + drawerExtendZ - 0.005,
        0.003,
        lod === 2 ? 2 : 1,
        style,
      ),
    );
    gasketParts.push(
      buildBoxPanel(
        drawerW * 0.56,
        0.012,
        0.006,
        drawerX,
        drawerY - drawerH * 0.28,
        halfD + drawerExtendZ + 0.004,
        0,
        2,
        style,
      ),
    );
    chromeParts.push(
      buildBoxPanel(
        drawerW * 0.62,
        0.008,
        0.009,
        drawerX,
        drawerY - drawerH * 0.17,
        halfD + drawerExtendZ + 0.0065,
        0.002,
        2,
        style,
      ),
    );
    if (drawerExtendZ > 0.012) {
      const trayD = drawerExtendZ + 0.022;
      const trayCenterZ = halfD + drawerExtendZ * 0.5 - 0.014;
      const trayW = drawerW * 0.88;
      const trayH = drawerH * 0.62;
      const trayBotY = drawerY - trayH * 0.5 - 0.004;
      // Hollow drawer tray floor, side walls, and 2 internal dividers (Pre-wash | Main Wash | Softener!)
      bodyParts.push(
        buildBoxPanel(trayW, 0.008, trayD, drawerX, trayBotY + 0.004, trayCenterZ, 0, 2, style),
        buildBoxPanel(0.008, trayH, trayD, drawerX - trayW * 0.5 + 0.004, drawerY - 0.004, trayCenterZ, 0, 2, style),
        buildBoxPanel(0.008, trayH, trayD, drawerX + trayW * 0.5 - 0.004, drawerY - 0.004, trayCenterZ, 0, 2, style),
        buildBoxPanel(0.006, trayH * 0.85, trayD * 0.9, drawerX - trayW * 0.14, drawerY - 0.006, trayCenterZ, 0, 2, style),
        buildBoxPanel(0.006, trayH * 0.85, trayD * 0.9, drawerX + trayW * 0.2, drawerY - 0.006, trayCenterZ, 0, 2, style),
      );
      // Iconic blue liquid fabric-softener siphon cap in the center-right chamber!
      blueAccentParts.push(
        buildBoxPanel(
          trayW * 0.28,
          trayH * 0.5,
          trayD * 0.55,
          drawerX + trayW * 0.03,
          drawerY - 0.002,
          trayCenterZ - trayD * 0.08,
          0.002,
          2,
          style,
        ),
      );
    }

    // 2d. Control Console Band (respecting panelLayout: 'center-dial' | 'dial-right' | 'full-touch')
    const isFullWidthBar = isStacked || isCombo || panelLayout === 'full-touch';
    const ctrlCenterX = isFullWidthBar ? (isStacked ? 0 : w * 0.14) : w * 0.15;
    const ctrlW = isStacked ? w * 0.92 : isFullWidthBar ? w * 0.64 : w * 0.62;

    // Piano-black gloss control glass visor strip
    hardwareParts.push(
      buildBoxPanel(ctrlW, bandH * 0.74, 0.01, ctrlCenterX, topBandY, halfD + 0.002, 0.0025, lod === 2 ? 2 : 1, style),
    );

    if (panelLayout === 'full-touch' && !isCommercial) {
      // Sleek minimalist full-touch wide normalized-UV LED display bar + well-spaced capacitive touch dots
      const touchScreenW = ctrlW * 0.52;
      const touchScreenX = ctrlCenterX + ctrlW * 0.16;
      ledParts.push(
        buildNormalizedFrontScreenPanel(touchScreenW, bandH * 0.52, 0.005, touchScreenX, topBandY, halfD + 0.007),
      );
      if (lod < 2) {
        for (const offsetFrac of [-0.38, -0.28, -0.18] as const) {
          chromeParts.push(
            translateMesh(
              buildDomedButtonMesh({ radiusMeters: 0.008, thicknessMeters: 0.003, axis: 'z', lod: 2, style }),
              ctrlCenterX + ctrlW * offsetFrac,
              topBandY,
              halfD + 0.007,
            ),
          );
        }
      }
    } else {
      // Rotary cycle selector dial with machined chrome collar ring + 512px LED telemetry screen
      const dialX =
        isStacked
          ? -w * 0.22
          : panelLayout === 'dial-right'
            ? ctrlCenterX + ctrlW * 0.26
            : ctrlCenterX - ctrlW * 0.22;
      const ledX =
        isStacked
          ? w * 0.02
          : panelLayout === 'dial-right'
            ? ctrlCenterX - ctrlW * 0.14
            : ctrlCenterX + ctrlW * 0.2;

      // Chrome collar ring + fluted jog dial
      if (lod < 2) {
        chromeParts.push(
          translateMesh(
            buildSculptedBezelRingZ(0.029, 0.036, 0.01, 0.002, lod === 0 ? 24 : 14),
            dialX,
            topBandY,
            halfD + 0.008,
          ),
        );
      }
      hardwareParts.push(
        translateMesh(
          lod === 0 && !isPs1
            ? buildTurnedKnobMesh({
                radiusMeters: 0.029,
                lengthMeters: 0.02,
                axis: 'z',
                fluted: true,
                lod: 1,
                style,
              })
            : rotateMeshEulerXYZ(
                buildRevolutionSurfaceMesh({
                  profile: [
                    { y: 0, radius: 0.029 },
                    { y: 0.018, radius: 0.026 },
                  ],
                  radialSegments: lod === 2 ? 8 : 16,
                  capBottom: true,
                  capTop: true,
                }),
                Math.PI * 0.5,
                0,
                0,
              ),
          dialX,
          topBandY,
          halfD + 0.006,
        ),
      );
      // Secondary dryer dial on stacked laundry tower
      if (isStacked) {
        chromeParts.push(
          translateMesh(
            buildTurnedKnobMesh({ radiusMeters: 0.027, lengthMeters: 0.019, axis: 'z', fluted: true, lod: 1, style }),
            w * 0.26,
            topBandY,
            halfD + 0.006,
          ),
        );
      }

      // Crisp normalized-UV 512px LED digital display panel (suppressed in steampunk where the Victorian analog pressure gauge occupies this slot)
      if (designStyle !== 'steampunk') {
        ledParts.push(
          buildNormalizedFrontScreenPanel(
            Math.min(0.145, ctrlW * 0.42),
            bandH * 0.52,
            0.005,
            ledX,
            topBandY,
            halfD + 0.007,
          ),
        );
      }

      // Tactile Power & Start/Pause metallic buttons flanking the dial/display
      if (lod === 0 && !isPs1) {
        const btnX1 = (dialX + ledX) * 0.5;
        chromeParts.push(
          translateMesh(
            buildDomedButtonMesh({ radiusMeters: 0.009, thicknessMeters: 0.0045, axis: 'z', lod: 2, style }),
            btnX1,
            topBandY + 0.016,
            halfD + 0.007,
          ),
          translateMesh(
            buildDomedButtonMesh({ radiusMeters: 0.009, thicknessMeters: 0.0045, axis: 'z', lod: 2, style }),
            btnX1,
            topBandY - 0.016,
            halfD + 0.007,
          ),
        );
      }
    }
  }

  // 3. Optional Rear Plumbing Assembly (Cold/Hot Water Valves + Corrugated U-Loop Drain Hose)
  if (params.hasRearPlumbing && !isRetroWringer) {
    const plumbing = buildRearPlumbingAssembly({
      widthMeters: w,
      cabinetBotY,
      cabinetH: isCommercial ? cabinetH - 0.14 : cabinetH,
      backZ: -halfD,
      lod,
      style,
    });
    hardwareParts.push(plumbing.hardwareMesh);
    blueAccentParts.push(plumbing.coldValveMesh);
    redAccentParts.push(plumbing.hotValveMesh);
  } else if (params.hasRearPlumbing && isRetroWringer && lod < 2) {
    // Classic 1950s hooked black rubber drain hose clipped along rear curve of cylindrical tub
    const tubR = Math.min(halfW, halfD) * 0.9;
    const hoseZ = -tubR - 0.014;
    const hoseBotY = h * 0.28 + 0.08;
    const hoseTopY = h - 0.21;
    const hoseLen = Math.max(0.24, hoseTopY - hoseBotY);
    gasketParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.013 },
            { y: hoseLen, radius: 0.013 },
          ],
          radialSegments: 10,
          capBottom: true,
          capTop: true,
        }),
        -0.06,
        hoseBotY,
        hoseZ,
      ),
    );
  }

  // 4. V2 Design Style Modular Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(
      0.008,
      readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.011),
    );
    chromeParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: w + 0.008,
          spanMeters: cabinetH + 0.008,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.012,
          cornerRadiusMeters: 0.022,
          orientation: 'xy',
          lod,
          style,
        }),
        0,
        cabinetBotY + cabinetH * 0.5,
        halfD - 0.002,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.016,
      slotWidthMeters: 0.005,
      slotDepthMeters: 0.003,
      spacingMeters: 0.006,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const ly = cabinetBotY + cabinetH * 0.68;
    const lx = halfW * 0.68;
    const lz = halfD + 0.004;
    builder.addPart({
      partId: 'atompunk-washer-pocket',
      parentId: 'washer-body',
      label: 'Atompunk Telemetry Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, lx, ly, lz),
    });
    builder.addPart({
      partId: 'atompunk-washer-lenses',
      parentId: 'washer-body',
      label: 'Atompunk Amber Status Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.glowLensMesh, lx, ly, lz),
    });
    if (cluster.bezelMesh) {
      chromeParts.push(translateMesh(cluster.bezelMesh, lx, ly, lz));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0) {
      hardwareParts.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: w,
          heightMeters: cabinetH,
          depthMeters: d,
          yBottomMeters: cabinetBotY,
          bracketLengthMeters: 0.045,
          thicknessMeters: 0.004,
          includeBottom: true,
          includeTop: true,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(
        0.024,
        Math.min(0.042, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.032)),
      );
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.012,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = w * 0.25;
      const gy = cabinetBotY + cabinetH - 0.092;
      const gz = halfD + 0.008;
      hardwareParts.push(translateMesh(dial.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-washer-dial-face',
        parentId: 'washer-body',
        label: 'Boiler Pressure Gauge Dial',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(dial.dialMesh, gx, gy, gz),
      });
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearMesh = buildGearComponent({
        teethCount: 12,
        outerRadiusMeters: 0.068,
        thicknessMeters: 0.016,
        lod: lod === 0 ? 1 : 2,
        style,
      });
      hardwareParts.push(
        translateMesh(
          rotateMeshEulerXYZ(gearMesh, 0, 0, Math.PI * 0.5),
          -halfW - 0.012,
          cabinetBotY + cabinetH * 0.48,
          0,
        ),
      );
    }

    const valveEnabled = isComponentInstanceEnabled(recipe, 'steam-valve', true);
    if (valveEnabled) {
      const valveR = Math.max(
        0.036,
        Math.min(0.06, readComponentParamNumber(recipe, 'steam-valve', 'wheelRadiusMeters', 0.048)),
      );
      const valveMesh = buildValveComponent({
        radiusMeters: valveR,
        spokeCount: 4,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const vx = halfW + 0.018;
      const vy = cabinetBotY + cabinetH * 0.65;
      hardwareParts.push(translateMesh(valveMesh, vx, vy, 0.05));
      const capMesh = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: valveR * 0.24 },
            { y: 0.008, radius: valveR * 0.18 },
          ],
          radialSegments: 8,
          capBottom: true,
          capTop: true,
        }),
        0,
        0,
        -Math.PI * 0.5,
      );
      builder.addPart({
        partId: 'steampunk-washer-valve-hub',
        parentId: 'washer-body',
        label: 'Steampunk Ruby Valve Cap',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('valve-crimson', { tintSeed: hardwareSeed }),
        mesh: translateMesh(capMesh, vx + 0.002, vy, 0.05),
      });
    }

    const conduitEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (conduitEnabled) {
      const tubeR = Math.max(
        0.008,
        Math.min(0.016, readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.011)),
      );
      const tubeMesh = buildTubeComponent({
        points: [
          [halfW + 0.012, cabinetBotY + 0.09, -halfD * 0.42],
          [halfW + 0.018, cabinetBotY + cabinetH * 0.5, -halfD * 0.42],
          [halfW + 0.018, cabinetBotY + cabinetH * 0.65, 0.02],
        ],
        pipeRadiusMeters: tubeR,
        addEndCollars: lod === 0,
        lod: 1,
        style,
      });
      builder.addPart({
        partId: 'steampunk-washer-conduit',
        parentId: 'washer-body',
        label: 'Steampunk Copper Steam Conduit',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('burnished-copper', { tintSeed: hardwareSeed }),
        mesh: tubeMesh,
      });
    }
  }

  // 5. Register all distinct PBR material parts cleanly
  builder.addPart({
    partId: 'washer-body',
    parentId: null,
    label: 'Washer Cabinet Shell',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'washer-hardware',
      parentId: 'washer-body',
      label: 'Bezel, Controls & Rear Plate',
      materialSlot: 'hardware',
      material: materials.hardware,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  if (chromeParts.length > 0) {
    builder.addPart({
      partId: 'washer-chrome-trim',
      parentId: 'washer-body',
      label: 'Chrome Trim, Hinges & Handles',
      materialSlot: 'hardware',
      material: materials.chromeAccent,
      mesh: mergeMeshes(chromeParts),
    });
  }

  if (gasketParts.length > 0) {
    builder.addPart({
      partId: 'washer-gasket',
      parentId: 'washer-body',
      label: 'Rubber Bellows Gasket & Feet',
      materialSlot: 'hardware',
      material: materials.rubberGasket,
      mesh: mergeMeshes(gasketParts),
    });
  }

  if (interiorParts.length > 0) {
    builder.addPart({
      partId: 'washer-drum',
      parentId: 'washer-body',
      label: 'Internal Perforated Stainless Drum',
      materialSlot: 'interior',
      material: materials.interior,
      mesh: mergeMeshes(interiorParts),
    });
  }

  if (blueAccentParts.length > 0) {
    builder.addPart({
      partId: 'washer-blue-accents',
      parentId: 'washer-body',
      label: 'Softener Cap & Cold Water Inlet',
      materialSlot: 'hardware',
      material: materials.softenerBlue,
      mesh: mergeMeshes(blueAccentParts),
    });
  }

  if (redAccentParts.length > 0) {
    builder.addPart({
      partId: 'washer-red-accents',
      parentId: 'washer-body',
      label: 'Hot Water Inlet Valve',
      materialSlot: 'hardware',
      material: materials.valveRed,
      mesh: mergeMeshes(redAccentParts),
    });
  }

  if (glassParts.length > 0) {
    builder.addPart({
      partId: 'washer-glass',
      parentId: 'washer-body',
      label: 'Concave Optical Viewing Glass',
      materialSlot: 'glass',
      material: materials.glass,
      mesh: mergeMeshes(glassParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'washer-leds',
      parentId: 'washer-body',
      label: 'Digital Program LED Display',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  const topSurfaceY = h;

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'washer-body',
    socketType: 'surface',
    position: [0, cabinetBotY + cabinetH * 0.78, halfD + 0.008],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank-right',
    ownerPartId: 'washer-body',
    socketType: 'socket',
    position: [halfW + 0.006, cabinetBotY + cabinetH * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['valve', 'tube'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'body-flank',
    ownerPartId: 'washer-body',
    socketType: 'socket',
    position: [-halfW - 0.006, cabinetBotY + cabinetH * 0.5, 0],
    normal: [-1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-halfW, 0, -halfD],
      [halfW, 0, -halfD],
      [halfW, 0, halfD],
      [-halfW, 0, halfD],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  builder.addSupportSurface({
    id: 'top',
    polygon: [
      [-halfW * 0.92, topSurfaceY, -halfD * 0.88],
      [halfW * 0.92, topSurfaceY, -halfD * 0.88],
      [halfW * 0.92, topSurfaceY, halfD * 0.88],
      [-halfW * 0.92, topSurfaceY, halfD * 0.88],
    ],
    normal: [0, 1, 0],
    elevationMeters: topSurfaceY,
  });

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['laundry-floor', 'utility-room', 'interior'],
  });

  builder.addConnector({
    id: 'top-surface',
    type: 'surface',
    position: [0, topSurfaceY, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['laundry-basket', 'detergent-bottle'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
