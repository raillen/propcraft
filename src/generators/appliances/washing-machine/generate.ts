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

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createWasherMaterials(recipe: AssetRecipe<WashingMachineParameters>): {
  readonly body: PartMaterialSpec;
  readonly hardware: PartMaterialSpec;
  readonly interior: PartMaterialSpec;
  readonly glass: PartMaterialSpec;
  readonly led: PartMaterialSpec;
} {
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
          ? 0.16
          : isMetalBody
            ? 0.8
            : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial === 'metal-iron' && p.wearRatio > 0.3 ? p.wearRatio * 0.2 : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawHardware: PartMaterialSpec = {
    preset: p.hardwareMaterial,
    baseColor: p.hardwareColor,
    roughness:
      p.hardwareMaterial === 'metal-chrome'
        ? 0.14
        : p.hardwareMaterial.startsWith('metal-') || p.hardwareMaterial === 'fantasy-ornate'
          ? 0.28
          : 0.36,
    metalness:
      p.hardwareMaterial === 'metal-chrome'
        ? 0.95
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

  const rawInterior: PartMaterialSpec = {
    preset: 'metal-steel',
    baseColor: '#cbd3dd',
    roughness: 0.28,
    metalness: 0.84,
    textureScale: 1.4,
    wear: p.wearRatio * 0.3,
    rust: 0,
    colorVariation: 0.02,
    finish: 'satin',
    grainDirection: 'horizontal',
    tintSeed: bodySeed + 17,
  };

  const rawGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: '#283644',
    roughness: 0.07,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0,
    finish: 'gloss',
    opacity: 0.42,
    grainDirection: 'vertical',
    tintSeed: hardwareSeed + 9,
  };

  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isPoweredLit ? '#38bdf8' : '#182026',
    roughness: 0.16,
    metalness: 0.04,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isPoweredLit ? 'solid-color' : 'off',
    emissiveIntensity: p.isPoweredLit ? 0.92 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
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
    defaultRoughness: 0.16,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { body, hardware, interior: rawInterior, glass, led };
}

function buildRingBandMesh(
  innerR: number,
  outerR: number,
  depth: number,
  radialSegments: number,
): MeshData {
  // Annular ring extruded along Z via revolution around Y then rotated +90 deg X
  const ringY = buildRevolutionSurfaceMesh({
    profile: [
      { y: -depth * 0.5, radius: innerR },
      { y: -depth * 0.5, radius: outerR },
      { y: depth * 0.5, radius: outerR },
      { y: depth * 0.5, radius: innerR },
      { y: -depth * 0.5, radius: innerR },
    ],
    radialSegments,
    capBottom: false,
    capTop: false,
  });
  return rotateMeshEulerXYZ(ringY, Math.PI * 0.5, 0, 0);
}

function buildFrontPortholeUnit(options: {
  readonly centerX: number;
  readonly centerY: number;
  readonly frontZ: number;
  readonly apertureR: number;
  readonly depth: number;
  readonly doorOpenRad: number;
  readonly hasInternalDrum: boolean;
  readonly lod: 0 | 1 | 2;
  readonly style: AssetRecipe<WashingMachineParameters>['artisticStyle'];
  readonly bodyParts: MeshData[];
  readonly hardwareParts: MeshData[];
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
    hasInternalDrum,
    lod,
    style,
    bodyParts,
    hardwareParts,
    interiorParts,
    glassParts,
  } = options;
  const ringSegs =
    lod === 2
      ? 10
      : lod === 1
        ? style === 'retro-ps1'
          ? 12
          : 20
        : style === 'retro-ps1'
          ? 16
          : 28;
  const bezelOuterR = apertureR + 0.036;
  const drumDepth = Math.min(depth * 0.62, 0.34);

  // Dark rubber gasket collar around opening on front cabinet face
  hardwareParts.push(
    translateMesh(
      buildRingBandMesh(apertureR * 0.88, apertureR + 0.014, 0.022, ringSegs),
      centerX,
      centerY,
      frontZ - 0.002,
    ),
  );

  // Internal stainless drum cylinder + paddles + rear backplate
  if (hasInternalDrum) {
    const drumR = apertureR * 0.9;
    const drumShell = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -drumDepth, radius: drumR },
          { y: 0, radius: drumR },
        ],
        radialSegments: lod === 2 ? 10 : ringSegs,
        capBottom: true,
        capTop: false,
      }),
      Math.PI * 0.5,
      0,
      0,
    );
    interiorParts.push(translateMesh(drumShell, centerX, centerY, frontZ - 0.012));

    // Inner perforated agitator fins inside drum at LOD0/1
    if (lod < 2) {
      const paddleCount = 3;
      const paddleR = drumR * 0.82;
      for (let i = 0; i < paddleCount; i++) {
        const ang = (i / paddleCount) * Math.PI * 2 + 0.4;
        const px = centerX + Math.cos(ang) * paddleR;
        const py = centerY + Math.sin(ang) * paddleR;
        const fin = rotateMeshEulerXYZ(
          buildBoxPanel(0.026, 0.016, drumDepth * 0.72, 0, 0, 0, 0, 2, style),
          0,
          0,
          ang,
        );
        interiorParts.push(translateMesh(fin, px, py, frontZ - drumDepth * 0.5));
      }
    }
  } else {
    // Minimal dark tub backing disc when internal drum is disabled
    const backDisc = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: apertureR * 0.92 },
          { y: 0.012, radius: apertureR * 0.92 },
        ],
        radialSegments: ringSegs,
        capBottom: true,
        capTop: true,
      }),
      Math.PI * 0.5,
      0,
      0,
    );
    hardwareParts.push(translateMesh(backDisc, centerX, centerY, frontZ - 0.036));
  }

  // Left-hinged porthole door rotating around X = centerX - bezelOuterR, Z = frontZ + 0.014
  const hingeX = centerX - bezelOuterR + 0.008;
  const hingeY = centerY;
  const hingeZ = frontZ + 0.014;
  const doorCenterLocalX = bezelOuterR - 0.008;

  const transformDoor = (m: MeshData): MeshData =>
    translateMesh(rotateMeshEulerXYZ(m, 0, -doorOpenRad, 0), hingeX, hingeY, hingeZ);

  // Hinge knuckles on cabinet side
  hardwareParts.push(
    translateMesh(
      buildBoxPanel(0.018, 0.044, 0.024, 0, 0, 0, 0, 2, style),
      hingeX - 0.006,
      centerY,
      frontZ + 0.006,
    ),
  );

  // Outer door ring frame (silver/dark hardware)
  hardwareParts.push(
    transformDoor(
      translateMesh(
        buildRingBandMesh(apertureR * 0.82, bezelOuterR, 0.032, ringSegs),
        doorCenterLocalX,
        0,
        0.014,
      ),
    ),
  );

  // Right-edge latch handle tab on door frame
  bodyParts.push(
    transformDoor(
      buildBoxPanel(
        0.022,
        0.075,
        0.034,
        doorCenterLocalX + bezelOuterR - 0.016,
        0,
        0.016,
        0.004,
        lod === 2 ? 2 : 1,
        style,
      ),
    ),
  );

  // Viewing glass bowl dome/pane
  const glassDome = rotateMeshEulerXYZ(
    buildRevolutionSurfaceMesh({
      profile: [
        { y: -0.016, radius: apertureR * 0.56 },
        { y: 0.016, radius: apertureR * 0.84 },
      ],
      radialSegments: lod === 2 ? 10 : ringSegs,
      capBottom: true,
      capTop: false,
    }),
    Math.PI * 0.5,
    0,
    0,
  );
  glassParts.push(transformDoor(translateMesh(glassDome, doorCenterLocalX, 0, 0.018)));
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
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.005;
  const panelStyle = lod === 2 ? 'realistic-pbr' : style;

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const doorRad = degreesToRadians(params.doorOpenDegrees);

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
  const interiorParts: MeshData[] = [];
  const glassParts: MeshData[] = [];
  const ledParts: MeshData[] = [];

  // 1. Leveling feet strictly grounded at Y = 0
  const footH = 0.022;
  const fx = halfW * 0.78;
  const fz = halfD * 0.76;
  const footSegs = lod === 2 ? 4 : 10;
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
      : buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.02 },
            { y: footH + 0.002, radius: 0.017 },
          ],
          radialSegments: footSegs,
          capBottom: true,
          capTop: true,
        });
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      hardwareParts.push(translateMesh(footMesh, sx * fx, 0, sz * fz));
    }
  }

  // Optional raised storage pedestal for front-load & combo
  const hasPedestal = params.hasPedestal && (washerStyle === 'front-load' || isCombo);
  const pedestalH = hasPedestal ? Math.min(0.26, h * 0.24) : 0;
  if (hasPedestal) {
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: w - 0.008,
          depthMeters: d - 0.012,
          thicknessMeters: pedestalH,
          shape: 'rectangle',
          bevelMeters: bevel,
          lod,
          style: panelStyle,
          yBottomMeters: footH,
        }),
        0,
        0,
        0,
      ),
    );
    // Pedestal drawer front face + pull handle
    hardwareParts.push(
      buildBoxPanel(
        w * 0.88,
        pedestalH * 0.76,
        0.016,
        0,
        footH + pedestalH * 0.5,
        halfD - 0.004,
        bevel * 0.5,
        lod === 2 ? 2 : 1,
        style,
      ),
      buildBoxPanel(
        w * 0.42,
        0.014,
        0.022,
        0,
        footH + pedestalH * 0.72,
        halfD + 0.01,
        0.002,
        2,
        style,
      ),
    );
  }

  const cabinetBotY = footH + pedestalH;
  const cabinetH = h - cabinetBotY;
  const cornerR = lod === 2 || isPs1 ? 0 : isRetroWringer ? 0.036 : 0.014;

  // 2. Main Cabinet Body & Architecture-Specific Details
  if (isTopLoad || isRetroWringer) {
    // Top-loading vertical body (hollow open top rim + side walls + back + front)
    const wallT = 0.036;
    const rearConsoleH = isRetroWringer ? 0.075 : 0.115;
    const deckH = cabinetH - (isRetroWringer ? 0 : rearConsoleH);
    const bodyTopY = cabinetBotY + deckH;
    const tubWallH = deckH - 0.04;

    // Lower solid plinth base
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: w,
          depthMeters: d,
          thicknessMeters: 0.08,
          shape: cornerR > 0 ? 'rounded-rectangle' : 'rectangle',
          cornerRadiusMeters: cornerR,
          bevelMeters: bevel,
          lod,
          style: panelStyle,
          yBottomMeters: cabinetBotY,
        }),
        0,
        0,
        0,
      ),
    );

    // Side, front, and back walls forming hollow wash tub well
    const wellBotY = cabinetBotY + 0.075;
    const wellH = Math.max(0.25, tubWallH - 0.035);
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
    }
    // Front and back walls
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

    // Internal stainless steel vertical wash basket + central agitator post
    const tubR = Math.min(w, d) * 0.36;
    if (params.hasInternalDrum) {
      const segs =
        lod === 2
          ? 10
          : lod === 1
            ? isPs1
              ? 12
              : 18
            : isPs1
              ? 16
              : 24;
      interiorParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: wellBotY + 0.02, radius: tubR * 0.92 },
              { y: bodyTopY - 0.025, radius: tubR },
            ],
            radialSegments: segs,
            capBottom: true,
            capTop: false,
          }),
          0,
          0,
          0.01,
        ),
        // Central vertical agitator column & fins
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: wellBotY + 0.025, radius: tubR * 0.24 },
              { y: wellBotY + 0.08, radius: tubR * 0.16 },
              { y: bodyTopY - 0.08, radius: tubR * 0.11 },
              { y: bodyTopY - 0.045, radius: tubR * 0.13 },
            ],
            radialSegments: lod === 2 ? 6 : 14,
            capBottom: false,
            capTop: true,
          }),
          0,
          0,
          0.01,
        ),
      );
    } else {
      hardwareParts.push(
        buildBoxPanel(w * 0.72, 0.02, d * 0.72, 0, wellBotY + 0.02, 0, 0, 2, style),
      );
    }

    if (isTopLoad) {
      // Sloped rear control console across -Z back edge
      const consoleD = 0.11;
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
      // Control panel faceplate + dial + digital display
      const ctrlZ = -halfD + consoleD + 0.002;
      const ctrlY = bodyTopY + rearConsoleH * 0.5;
      hardwareParts.push(
        buildBoxPanel(w * 0.88, rearConsoleH * 0.68, 0.008, 0, ctrlY, ctrlZ, 0.002, 2, style),
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.024 },
                { y: 0.016, radius: 0.021 },
              ],
              radialSegments: lod === 2 ? 8 : lod === 1 ? 12 : 16,
              capBottom: true,
              capTop: true,
            }),
            Math.PI * 0.5,
            0,
            0,
          ),
          -w * 0.18,
          ctrlY,
          ctrlZ + 0.002,
        ),
      );
      ledParts.push(
        buildBoxPanel(0.075, 0.028, 0.006, w * 0.16, ctrlY, ctrlZ + 0.003, 0, 2, style),
      );

      // Hinged Top Viewing Lid (hinges along rear edge Z = -halfD + consoleD + 0.012, swings upward around X)
      const lidW = w - wallT * 1.6;
      const lidD = d - consoleD - wallT * 0.8;
      const hingeZ = -halfD + consoleD + 0.014;
      const hingeY = bodyTopY;
      const transformLid = (m: MeshData): MeshData =>
        translateMesh(rotateMeshEulerXYZ(m, -doorRad, 0, 0), 0, hingeY, hingeZ);

      const lidFrameSide = 0.052;
      const winW = lidW - lidFrameSide * 2;
      const winD = lidD - lidFrameSide * 2;
      const lidZCenter = lidD * 0.5;

      // Perimeter lid frame (front strip, back strip, left, right)
      hardwareParts.push(
        transformLid(
          buildBoxPanel(lidW, 0.02, lidFrameSide, 0, 0.01, lidFrameSide * 0.5, 0.003, 2, style),
        ),
        transformLid(
          buildBoxPanel(
            lidW,
            0.02,
            lidFrameSide,
            0,
            0.01,
            lidD - lidFrameSide * 0.5,
            0.003,
            2,
            style,
          ),
        ),
      );
      for (const sx of [-1, 1] as const) {
        hardwareParts.push(
          transformLid(
            buildBoxPanel(
              lidFrameSide,
              0.02,
              winD + 0.004,
              sx * (lidW * 0.5 - lidFrameSide * 0.5),
              0.01,
              lidZCenter,
              0.003,
              2,
              style,
            ),
          ),
        );
      }
      // Glass lid pane
      glassParts.push(
        transformLid(
          buildBoxPanel(winW + 0.006, 0.008, winD + 0.006, 0, 0.01, lidZCenter, 0, 2, style),
        ),
      );
    } else {
      // Retro wringer washer: twin chrome top wringer rollers + front crank + round top lid
      const wringerY = bodyTopY + 0.085;
      const rollerZ = -halfD * 0.36;
      const rollerLen = w * 0.72;
      for (const ry of [wringerY - 0.024, wringerY + 0.024] as const) {
        hardwareParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: -rollerLen * 0.5, radius: 0.022 },
                  { y: rollerLen * 0.5, radius: 0.022 },
                ],
                radialSegments: lod === 2 ? 6 : 12,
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
      // End yokes holding the wringer rollers
      for (const sx of [-1, 1] as const) {
        hardwareParts.push(
          buildBoxPanel(
            0.032,
            0.14,
            0.055,
            sx * (rollerLen * 0.5 + 0.016),
            bodyTopY + 0.065,
            rollerZ,
            0.004,
            2,
            style,
          ),
        );
      }
      // Top circular hinged cover lid shifted forward (+Z)
      const lidR = Math.min(w, d) * 0.36;
      const lidHingeZ = rollerZ + 0.04;
      const lidLocalZ = lidR + 0.01;
      const lidMesh = buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: lidR },
          { y: 0.016, radius: lidR * 0.94 },
          { y: 0.024, radius: 0.02 },
        ],
        radialSegments: lod === 2 ? 10 : 18,
        capBottom: true,
        capTop: true,
      });
      bodyParts.push(
        translateMesh(
          rotateMeshEulerXYZ(translateMesh(lidMesh, 0, 0, lidLocalZ), -doorRad, 0, 0),
          0,
          bodyTopY,
          lidHingeZ,
        ),
      );
      // Front lower mechanical selector dial
      hardwareParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.026 },
                { y: 0.018, radius: 0.022 },
              ],
              radialSegments: lod === 2 ? 8 : 14,
              capBottom: true,
              capTop: true,
            }),
            Math.PI * 0.5,
            0,
            0,
          ),
          0,
          cabinetBotY + deckH * 0.78,
          halfD + 0.003,
        ),
      );
      ledParts.push(
        buildBoxPanel(0.02, 0.012, 0.004, 0, cabinetBotY + deckH * 0.86, halfD + 0.003, 0, 2, style),
      );
    }
  } else {
    // Front-Load, Washer-Dryer Combo, or Stacked Laundry Tower
    const bayCount = isStacked ? 2 : 1;
    const bandH = isStacked ? 0.14 : 0.135;
    const topBandY = isStacked
      ? cabinetBotY + cabinetH * 0.52
      : cabinetBotY + cabinetH - bandH * 0.5;

    // Carcass back/sides/top/bottom shell (recessed behind front door bays so open doors reveal drum!)
    const frontShellDepth = d - 0.04;
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: w,
          depthMeters: frontShellDepth,
          thicknessMeters: cabinetH,
          shape: cornerR > 0 ? 'rounded-rectangle' : 'rectangle',
          cornerRadiusMeters: cornerR,
          bevelMeters: bevel,
          lod,
          style: panelStyle,
          yBottomMeters: cabinetBotY,
        }),
        0,
        0,
        -0.02,
      ),
    );
    // Front perimeter face surround slabs around porthole zone(s)
    bodyParts.push(
      buildBoxPanel(w, bandH, 0.042, 0, topBandY, halfD - 0.021, bevel * 0.5, lod === 2 ? 2 : 1, style),
      // Lower kick plinth
      buildBoxPanel(w, 0.065, 0.042, 0, cabinetBotY + 0.0325, halfD - 0.021, bevel * 0.3, 2, style),
    );
    if (isStacked) {
      bodyParts.push(
        buildBoxPanel(w, 0.065, 0.042, 0, cabinetBotY + cabinetH - 0.0325, halfD - 0.021, bevel * 0.3, 2, style),
      );
    }
    // Left and right front pilasters
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildBoxPanel(
          w * 0.12,
          cabinetH,
          0.042,
          sx * (halfW - w * 0.06),
          cabinetBotY + cabinetH * 0.5,
          halfD - 0.021,
          bevel * 0.4,
          2,
          style,
        ),
      );
    }

    // Upper-left detergent dispenser drawer (front-load / combo / stacked)
    const drawerW = w * 0.28;
    const drawerH = bandH * 0.68;
    const drawerX = -halfW + drawerW * 0.5 + 0.028;
    const drawerY = isStacked ? cabinetBotY + cabinetH - drawerH * 0.5 - 0.015 : topBandY;
    const drawerExtendZ = params.drawerOpenRatio * 0.16;

    // Drawer front & extended tray when slid out
    bodyParts.push(
      buildBoxPanel(
        drawerW,
        drawerH,
        0.022,
        drawerX,
        drawerY,
        halfD + drawerExtendZ - 0.006,
        0.003,
        lod === 2 ? 2 : 1,
        style,
      ),
    );
    if (drawerExtendZ > 0.01) {
      interiorParts.push(
        buildBoxPanel(
          drawerW * 0.86,
          drawerH * 0.66,
          drawerExtendZ + 0.02,
          drawerX,
          drawerY - 0.006,
          halfD + drawerExtendZ * 0.5 - 0.014,
          0,
          2,
          style,
        ),
      );
    }
    hardwareParts.push(
      buildBoxPanel(
        drawerW * 0.45,
        0.01,
        0.012,
        drawerX,
        drawerY - drawerH * 0.22,
        halfD + drawerExtendZ + 0.008,
        0,
        2,
        style,
      ),
    );

    // Control console band (dark glass/trim visor + rotary program dial + LED readout)
    const ctrlCenterX = isStacked || isCombo ? 0 : w * 0.12;
    const ctrlW = isStacked || isCombo ? w * 0.88 : w * 0.52;
    hardwareParts.push(
      buildBoxPanel(ctrlW, bandH * 0.68, 0.01, ctrlCenterX, topBandY, halfD + 0.002, 0.002, 2, style),
      // Rotary cycle selector dial
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.032 },
              { y: 0.018, radius: 0.028 },
            ],
            radialSegments: lod === 2 ? 8 : 16,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        ctrlCenterX - (isCombo ? w * 0.14 : 0.04),
        topBandY,
        halfD + 0.004,
      ),
    );
    // Digital LED cycle screen + status bar
    ledParts.push(
      buildBoxPanel(
        0.09,
        0.034,
        0.005,
        ctrlCenterX + ctrlW * 0.24,
        topBandY,
        halfD + 0.006,
        0,
        2,
        style,
      ),
    );

    // Build 1 or 2 front porthole drum doors
    const apertureR = Math.min(w * 0.34, isStacked ? cabinetH * 0.165 : cabinetH * 0.29);
    const bayCentersY = isStacked
      ? [cabinetBotY + cabinetH * 0.27, cabinetBotY + cabinetH * 0.76]
      : [cabinetBotY + (cabinetH - bandH) * 0.49];

    for (let b = 0; b < bayCount; b++) {
      const cy = bayCentersY[b];
      if (cy === undefined) continue;
      buildFrontPortholeUnit({
        centerX: 0,
        centerY: cy,
        frontZ: halfD,
        apertureR,
        depth: d,
        doorOpenRad: b === 0 ? doorRad : doorRad * 0.45,
        hasInternalDrum: params.hasInternalDrum,
        lod,
        style,
        bodyParts,
        hardwareParts,
        interiorParts,
        glassParts,
      });
    }
  }

  // V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(
      0.008,
      readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.011),
    );
    hardwareParts.push(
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
    const ly = cabinetBotY + cabinetH - 0.075;
    const lx = halfW * 0.56;
    const lz = halfD + 0.006;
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
      hardwareParts.push(translateMesh(cluster.bezelMesh, lx, ly, lz));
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
      const gx = halfW * 0.52;
      const gy = cabinetBotY + cabinetH - 0.08;
      const gz = halfD + 0.006;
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
      label: 'Bezel, Feet & Controls',
      materialSlot: 'hardware',
      material: materials.hardware,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  if (interiorParts.length > 0) {
    builder.addPart({
      partId: 'washer-drum',
      parentId: 'washer-body',
      label: 'Internal Perforated Steel Drum',
      materialSlot: 'interior',
      material: materials.interior,
      mesh: mergeMeshes(interiorParts),
    });
  }

  if (glassParts.length > 0) {
    builder.addPart({
      partId: 'washer-glass',
      parentId: 'washer-body',
      label: 'Viewing Window Glass',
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
