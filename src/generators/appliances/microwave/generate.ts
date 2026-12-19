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
  MICROWAVE_DEFAULT_PARAMETERS,
  MICROWAVE_GENERATOR_ID,
  MICROWAVE_GENERATOR_VERSION,
  type MicrowaveParameters,
} from '../../../model/families/appliances/microwave';
import {
  buildAnalogDialComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
  buildValveComponent,
} from '../../components';
import { buildBoxPanel } from '../../electronics/monitor/screen-geometry';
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
import {
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
  buildLouverGrilleMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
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

function createMicrowaveMaterials(recipe: AssetRecipe<MicrowaveParameters>): {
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
    MICROWAVE_GENERATOR_ID,
    MICROWAVE_GENERATOR_VERSION,
    'body',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    MICROWAVE_GENERATOR_ID,
    MICROWAVE_GENERATOR_VERSION,
    'hardware',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    MICROWAVE_GENERATOR_ID,
    MICROWAVE_GENERATOR_VERSION,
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
          ? 0.22
          : isMetalBody
            ? 0.82
            : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial === 'metal-iron' && p.wearRatio > 0.3 ? p.wearRatio * 0.2 : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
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
    preset: 'metal-painted',
    baseColor: '#d9dee6',
    roughness: 0.36,
    metalness: 0.14,
    textureScale: 1.2,
    wear: p.wearRatio * 0.4,
    rust: 0,
    colorVariation: 0.03,
    finish: 'satin',
    grainDirection: 'horizontal',
    tintSeed: bodySeed + 11,
  };

  const rawGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: '#252e38',
    roughness: 0.08,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0,
    finish: 'gloss',
    opacity: 0.46,
    grainDirection: 'vertical',
    tintSeed: hardwareSeed + 5,
  };

  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isPoweredLit ? '#34d399' : '#182026',
    roughness: 0.16,
    metalness: 0.04,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isPoweredLit ? 'solid-color' : 'off',
    emissiveIntensity: p.isPoweredLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: MICROWAVE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: MICROWAVE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: MICROWAVE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: MICROWAVE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: MICROWAVE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: MICROWAVE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const hardware = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: MICROWAVE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: MICROWAVE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: MICROWAVE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: MICROWAVE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: MICROWAVE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: MICROWAVE_DEFAULT_PARAMETERS.roughness,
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
    defaultBaseColor: p.isPoweredLit ? '#34d399' : '#182026',
    defaultWear: 0,
    defaultRoughness: 0.16,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { body, hardware, interior: rawInterior, glass, led };
}

export function generateMicrowaveAsset(
  recipe: AssetRecipe<MicrowaveParameters>,
): AssetResult<MicrowaveParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isRetroDial = params.microwaveStyle === 'retro-dial';
  const isLatch = params.microwaveStyle === 'push-button-latch';
  const isBuiltIn = params.microwaveStyle === 'built-in-trim';
  const isCompact = params.microwaveStyle === 'compact-solo';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.004;
  const panelStyle = lod === 2 ? 'realistic-pbr' : style;

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  const builder = createAssemblyBuilder();
  const materials = createMicrowaveMaterials(recipe);
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    MICROWAVE_GENERATOR_ID,
    MICROWAVE_GENERATOR_VERSION,
    'hardware',
  );

  const bodyParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const interiorParts: MeshData[] = [];
  const ledParts: MeshData[] = [];

  const footH = isBuiltIn ? 0.004 : 0.016;
  const cabinetBotY = footH;
  const cabinetH = h - footH;
  const wallT = 0.022;
  const panelColW = Math.max(0.085, w * 0.22);
  const cavityW = w - wallT - panelColW;
  const cavityH = cabinetH - wallT * 2;
  const cavityCenterX = -halfW + wallT + cavityW * 0.5;
  const cavityBotY = cabinetBotY + wallT;
  const panelCenterX = halfW - panelColW * 0.5;

  // 1. Leveling feet strictly grounded at Y = 0
  const fx = halfW * 0.78;
  const fz = halfD * 0.74;
  const footSegs = lod === 2 ? 4 : 10;
  const footMesh =
    designStyle === 'steampunk' && lod < 2
      ? buildTurnedVictorianFootMesh({
          topRadiusMeters: 0.016,
          bottomRadiusMeters: 0.012,
          heightMeters: footH + 0.002,
          yBottomMeters: 0,
          lod,
          style,
        })
      : lod === 0 && !isPs1
        ? buildLevelingGlideMesh({
            radiusMeters: 0.015,
            heightMeters: footH + 0.002,
            lod: 2,
            style,
          })
        : buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.015 },
              { y: footH + 0.002, radius: 0.012 },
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

  // 2. Hollow Carcass (left wall, top slab, bottom slab, back wall, right control-column block)
  const shellCorner = lod === 2 || isPs1 ? 0 : isRetroDial || isCompact ? 0.02 : 0.008;
  // Left wall
  bodyParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: wallT,
        depthMeters: d,
        thicknessMeters: cabinetH,
        shape: 'rectangle',
        bevelMeters: bevel * 0.6,
        lod,
        style: panelStyle,
        yBottomMeters: cabinetBotY,
      }),
      -halfW + wallT * 0.5,
      0,
      0,
    ),
  );
  // Top deck
  bodyParts.push(
    buildExtrudedPanelMesh({
      widthMeters: w,
      depthMeters: d,
      thicknessMeters: wallT,
      shape: shellCorner > 0 ? 'rounded-rectangle' : 'rectangle',
      cornerRadiusMeters: shellCorner,
      bevelMeters: bevel,
      lod,
      style: panelStyle,
      yBottomMeters: cabinetBotY + cabinetH - wallT,
    }),
  );
  // Bottom deck
  bodyParts.push(
    buildExtrudedPanelMesh({
      widthMeters: w,
      depthMeters: d,
      thicknessMeters: wallT,
      shape: shellCorner > 0 ? 'rounded-rectangle' : 'rectangle',
      cornerRadiusMeters: shellCorner,
      bevelMeters: bevel * 0.6,
      lod,
      style: panelStyle,
      yBottomMeters: cabinetBotY,
    }),
  );
  // Back wall
  bodyParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: w - 0.004,
        depthMeters: wallT,
        thicknessMeters: cabinetH - 0.004,
        shape: 'rectangle',
        bevelMeters: 0,
        lod: 2,
        style: panelStyle,
        yBottomMeters: cabinetBotY + 0.002,
      }),
      0,
      0,
      -halfD + wallT * 0.5,
    ),
  );
  // Right control bay enclosure
  bodyParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: panelColW,
        depthMeters: d - 0.004,
        thicknessMeters: cavityH + 0.004,
        shape: 'rectangle',
        bevelMeters: bevel * 0.5,
        lod,
        style: panelStyle,
        yBottomMeters: cavityBotY - 0.002,
      }),
      panelCenterX,
      0,
      0,
    ),
  );

  // Built-in outer trim surround bezel (architectural flange)
  if (isBuiltIn) {
    const flangeW = w + 0.044;
    const flangeBotY = Math.max(0.002, cabinetBotY - 0.002);
    const flangeTopY = cabinetBotY + cabinetH + 0.014;
    const flangeSideH = flangeTopY - flangeBotY;
    const flangeSide = 0.026;
    const flangeTop = 0.02;
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        buildBoxPanel(
          flangeSide,
          flangeSideH,
          0.012,
          sx * (flangeW * 0.5 - flangeSide * 0.5),
          flangeBotY + flangeSideH * 0.5,
          halfD - 0.004,
          0,
          2,
          panelStyle,
        ),
      );
    }
    hardwareParts.push(
      buildBoxPanel(flangeW, flangeTop, 0.012, 0, flangeTopY - flangeTop * 0.5, halfD - 0.004, 0, 2, style),
    );
  } else if (params.hasTopVentHood) {
    // Over-the-range top front exhaust louver brow mounted cleanly above the swinging door clearance
    const browH = 0.026;
    const browD = 0.056;
    const browZ = halfD - 0.006;
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: w,
          depthMeters: browD,
          thicknessMeters: browH,
          shape: shellCorner > 0 ? 'rounded-rectangle' : 'rectangle',
          cornerRadiusMeters: shellCorner * 0.8,
          bevelMeters: bevel * 0.5,
          lod,
          style: panelStyle,
          yBottomMeters: h,
        }),
        0,
        0,
        halfD - browD * 0.5 + 0.018,
      ),
    );
    if (lod < 2) {
      const slatCount = lod === 0 ? 5 : 2;
      const louverSpan = w * 0.86;
      for (let l = 0; l < slatCount; l += 1) {
        const ly = h + 0.005 + (l / Math.max(1, slatCount - 1)) * (browH - 0.01);
        hardwareParts.push(
          buildBoxPanel(louverSpan, 0.0032, 0.005, 0, ly, browZ + 0.023, 0, 2, style),
        );
      }
    } else {
      hardwareParts.push(
        buildBoxPanel(w * 0.86, browH * 0.55, 0.004, 0, h + browH * 0.5, browZ + 0.022, 0, 2, style),
      );
    }
  }

  // Side cooling vent louvers (LOD0/1)
  if (lod === 0 && !isPs1) {
    hardwareParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildLouverGrilleMesh({
            widthMeters: d * 0.45,
            heightMeters: cabinetH * 0.44,
            depthMeters: 0.005,
            slatCount: 5,
            horizontal: true,
            lod: 2,
            style,
          }),
          0,
          -Math.PI * 0.5,
          0,
        ),
        -halfW - 0.0005,
        cabinetBotY + cabinetH * 0.5,
        -0.02,
      ),
    );
  } else if (lod < 2) {
    const slatCount = lod === 0 ? 5 : 2;
    for (let s = 0; s < slatCount; s += 1) {
      const sy = cabinetBotY + cabinetH * (0.28 + (s / Math.max(1, slatCount - 1)) * 0.44);
      hardwareParts.push(
        buildBoxPanel(0.004, 0.006, d * 0.45, -halfW - 0.0005, sy, -0.02, 0, 2, style),
      );
    }
  }

  // 3. Interior Cavity Liners + Glass Turntable Platter
  interiorParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: cavityW - 0.004,
        depthMeters: d - wallT - 0.016,
        thicknessMeters: 0.008,
        shape: 'rectangle',
        bevelMeters: 0,
        lod: 2,
        style: panelStyle,
        yBottomMeters: cavityBotY,
      }),
      cavityCenterX,
      0,
      0.004,
    ),
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: cavityW - 0.004,
        depthMeters: 0.008,
        thicknessMeters: cavityH,
        shape: 'rectangle',
        bevelMeters: 0,
        lod: 2,
        style: panelStyle,
        yBottomMeters: cavityBotY,
      }),
      cavityCenterX,
      0,
      -halfD + wallT + 0.008,
    ),
  );

  // Turntable plate inside cavity (+ drive coupler spindle in LOD0 + interior waveguide cover)
  let turntableMesh: MeshData | null = null;
  if (params.hasTurnTable) {
    const platterR = Math.min(cavityW * 0.42, (d - wallT) * 0.39);
    const platterSegs = lod === 2 ? 8 : Math.max(10, Math.round(resolveCurveSegments(18, lod, style, 10)));
    turntableMesh = translateMesh(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: platterR * 0.25 },
          { y: 0.008, radius: platterR * 0.94 },
          { y: 0.014, radius: platterR },
        ],
        radialSegments: platterSegs,
        capBottom: true,
        capTop: true,
      }),
      cavityCenterX,
      cavityBotY + 0.008,
      0,
    );
    if (lod === 0) {
      // Interior central drive roller ring & right waveguide mica plate
      hardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: platterR * 0.46 },
              { y: 0.006, radius: platterR * 0.44 },
            ],
            radialSegments: 12,
            capBottom: true,
            capTop: true,
          }),
          cavityCenterX,
          cavityBotY + 0.004,
          0,
        ),
      );
      interiorParts.push(
        buildBoxPanel(0.004, cavityH * 0.38, d * 0.28, cavityCenterX + cavityW * 0.49, cavityBotY + cavityH * 0.54, -0.01, 0, 2, style),
      );
    }
    if (lod < 2) {
      // Interior cavity light diffuser strip on ceiling
      ledParts.push(buildBoxPanel(0.045, 0.004, 0.02, cavityCenterX, cavityBotY + cavityH - 0.003, 0, 0, 2, style));
    }
  }

  // Optional elevated stainless wire Convection / Grill Rack inside cavity
  if (params.hasGrillRack && lod < 2) {
    const rackR = Math.min(cavityW * 0.33, (d - wallT) * 0.3);
    const rackTopY = cavityBotY + 0.056;
    const footY = params.hasTurnTable ? cavityBotY + 0.021 : cavityBotY + 0.008;
    const ringSides = lod === 0 ? 8 : 4;
    for (let s = 0; s < ringSides; s += 1) {
      const a0 = (s / ringSides) * Math.PI * 2;
      const a1 = ((s + 1) / ringSides) * Math.PI * 2;
      hardwareParts.push(
        buildStrutMesh({
          start: [cavityCenterX + Math.cos(a0) * rackR, rackTopY, Math.sin(a0) * rackR],
          end: [cavityCenterX + Math.cos(a1) * rackR, rackTopY, Math.sin(a1) * rackR],
          widthMeters: 0.0045,
          isRound: lod === 0,
          lod: 2,
          style,
        }),
      );
    }
    const barCount = lod === 0 ? 5 : 2;
    for (let b = 0; b < barCount; b += 1) {
      const frac = (b / (barCount - 1)) * 2 - 1;
      const zOff = frac * rackR * 0.72;
      const halfSpanX = Math.sqrt(Math.max(0.0004, rackR * rackR - zOff * zOff));
      hardwareParts.push(
        buildStrutMesh({
          start: [cavityCenterX - halfSpanX, rackTopY, zOff],
          end: [cavityCenterX + halfSpanX, rackTopY, zOff],
          widthMeters: 0.0036,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }
    for (let leg = 0; leg < 3; leg += 1) {
      const ang = (leg / 3) * Math.PI * 2 + 0.4;
      const lx = cavityCenterX + Math.cos(ang) * rackR * 0.92;
      const lz = Math.sin(ang) * rackR * 0.92;
      hardwareParts.push(
        buildStrutMesh({
          start: [lx, footY, lz],
          end: [lx, rackTopY, lz],
          widthMeters: 0.0045,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }
  }

  // 4. Right Control Panel (digital LED clock + tactile buttons / mechanical dials / push-latch)
  const frontZ = halfD + 0.001;
  const clockW = panelColW * 0.72;
  const clockH = Math.min(0.036, cavityH * 0.16);
  const clockY = cavityBotY + cavityH * 0.84;

  if (!isRetroDial) {
    // Digital LED timer display
    hardwareParts.push(buildBoxPanel(clockW + 0.006, clockH + 0.006, 0.004, panelCenterX, clockY, frontZ, 0, 2, style));
    ledParts.push(buildBoxPanel(clockW, clockH, 0.005, panelCenterX, clockY, frontZ + 0.001, 0, 2, style));
  }

  if (isRetroDial || isCompact) {
    // Rotary dial knob(s)
    const knobCount = isRetroDial ? 2 : 1;
    const knobSegs = lod === 2 ? 6 : 12;
    const knobMesh =
      lod === 0 && !isPs1
        ? buildTurnedKnobMesh({
            radiusMeters: 0.017,
            lengthMeters: 0.018,
            axis: 'z',
            fluted: true,
            lod: 2,
            style,
          })
        : rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.017 },
                { y: 0.004, radius: 0.017 },
                { y: 0.018, radius: 0.013 },
              ],
              radialSegments: knobSegs,
              capBottom: true,
              capTop: true,
            }),
            Math.PI * 0.5,
            0,
            0,
          );
    for (let k = 0; k < knobCount; k += 1) {
      const ky = cavityBotY + cavityH * (knobCount === 2 ? (k === 0 ? 0.66 : 0.36) : 0.48);
      hardwareParts.push(translateMesh(knobMesh, panelCenterX, ky, frontZ));
      if (lod < 2) {
        hardwareParts.push(
          buildBoxPanel(0.0035, 0.013, 0.004, panelCenterX, ky + 0.005, frontZ + 0.017, 0, 2, style),
        );
      }
    }
  } else if (lod < 2) {
    // 3x4 numeric membrane keypad buttons
    const btnRows = lod === 0 ? 4 : 2;
    for (let r = 0; r < btnRows; r += 1) {
      const by = cavityBotY + cavityH * (0.64 - r * 0.11);
      for (let c = 0; c < 3; c += 1) {
        const bx = panelCenterX + (c - 1) * (panelColW * 0.24);
        hardwareParts.push(buildBoxPanel(panelColW * 0.18, 0.014, 0.004, bx, by, frontZ + 0.001, 0, 2, style));
      }
    }
  }

  if (isLatch) {
    // Large mechanical door-release push-button latch at bottom of control bay
    hardwareParts.push(
      buildBoxPanel(panelColW * 0.72, 0.03, 0.012, panelCenterX, cavityBotY + 0.022, frontZ + 0.004, 0, 2, style),
    );
    if (lod === 0 && !isPs1) {
      ledParts.push(
        translateMesh(
          buildDomedButtonMesh({
            radiusMeters: 0.007,
            thicknessMeters: 0.004,
            axis: 'z',
            lod: 2,
            style,
          }),
          panelCenterX,
          cavityBotY + 0.052,
          frontZ + 0.001,
        ),
      );
    }
  }

  // 5. Articulated Left-Hinged Door with Translucent Window & Handle
  const doorW = cavityW + 0.018;
  const doorH = cavityH + 0.016;
  const doorT = 0.022;
  const hingePos: VectorTuple = [-halfW + wallT * 0.45, cavityBotY - 0.006, halfD];
  const doorAngleRad = degreesToRadians(params.doorOpenDegrees);

  if (lod === 0) {
    for (const hy of [cavityBotY + 0.01, cavityBotY + doorH - 0.02] as const) {
      hardwareParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.005 },
              { y: 0.014, radius: 0.005 },
            ],
            radialSegments: 8,
            capBottom: true,
            capTop: true,
          }),
          hingePos[0],
          hy,
          halfD + 0.004,
        ),
      );
    }
  }

  const localDoorParts: MeshData[] = [];
  const localDoorHardware: MeshData[] = [];

  const frameSideW = Math.max(0.028, doorW * 0.1);
  const frameTopBotH = Math.max(0.032, doorH * 0.16);
  const winW = Math.max(0.14, doorW - frameSideW * 2);
  const winH = Math.max(0.1, doorH - frameTopBotH * 2);

  // Door frame rails/stiles built in local door frame (x in [0, doorW], y in [0, doorH], z in [0, doorT])
  localDoorParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: doorW,
        depthMeters: doorT,
        thicknessMeters: frameTopBotH,
        shape: 'rectangle',
        bevelMeters: bevel * 0.5,
        lod,
        style: panelStyle,
        yBottomMeters: 0,
      }),
      doorW * 0.5,
      0,
      doorT * 0.5,
    ),
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: doorW,
        depthMeters: doorT,
        thicknessMeters: frameTopBotH,
        shape: 'rectangle',
        bevelMeters: bevel * 0.5,
        lod,
        style: panelStyle,
        yBottomMeters: doorH - frameTopBotH,
      }),
      doorW * 0.5,
      0,
      doorT * 0.5,
    ),
  );
  for (const xOff of [frameSideW * 0.5, doorW - frameSideW * 0.5] as const) {
    localDoorParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: frameSideW,
          depthMeters: doorT,
          thicknessMeters: winH + 0.004,
          shape: 'rectangle',
          bevelMeters: bevel * 0.4,
          lod,
          style: panelStyle,
          yBottomMeters: frameTopBotH - 0.002,
        }),
        xOff,
        0,
        doorT * 0.5,
      ),
    );
  }

  // Viewing window glass pane
  const localGlassPane = translateMesh(
    buildExtrudedPanelMesh({
      widthMeters: winW + 0.004,
      depthMeters: 0.006,
      thicknessMeters: winH + 0.004,
      shape: 'rectangle',
      bevelMeters: 0,
      lod: 2,
      style: panelStyle,
      yBottomMeters: frameTopBotH - 0.002,
    }),
    doorW * 0.5,
    0,
    doorT * 0.5,
  );

  // Vertical pull handle on right side of door (omitted for flush push-button-latch)
  if (!isLatch) {
    const hx = doorW - frameSideW * 0.52;
    const hBotY = doorH * 0.16;
    const hTopY = doorH * 0.84;
    const hOutZ = doorT + 0.026;
    const isRound = lod < 2;
    localDoorHardware.push(
      buildStrutMesh({
        start: [hx, hBotY, hOutZ],
        end: [hx, hTopY, hOutZ],
        widthMeters: 0.012,
        isRound,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
      buildStrutMesh({
        start: [hx, hBotY, doorT - 0.002],
        end: [hx, hBotY, hOutZ],
        widthMeters: 0.01,
        isRound,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [hx, hTopY, doorT - 0.002],
        end: [hx, hTopY, hOutZ],
        widthMeters: 0.01,
        isRound,
        lod: 2,
        style,
      }),
    );
  }

  // Hinged rotation: ry = -doorAngleRad swings local +X edge outward toward +Z
  const transformDoor = (m: MeshData): MeshData =>
    translateMesh(
      rotateMeshEulerXYZ(m, 0, -doorAngleRad, 0),
      hingePos[0],
      hingePos[1],
      hingePos[2],
    );

  // V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.006, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.009));
    hardwareParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: w + 0.006,
          spanMeters: cabinetH + 0.006,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.01,
          cornerRadiusMeters: 0.016,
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
      slotLengthMeters: 0.012,
      slotWidthMeters: 0.004,
      slotDepthMeters: 0.003,
      spacingMeters: 0.005,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const sy = cabinetBotY + cabinetH * 0.85;
    const sz = halfD + 0.002;
    builder.addPart({
      partId: 'atompunk-microwave-pocket',
      parentId: 'microwave-body',
      label: 'Atompunk Relay Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, panelCenterX, sy, sz),
    });
    builder.addPart({
      partId: 'atompunk-microwave-lenses',
      parentId: 'microwave-body',
      label: 'Atompunk Amber Status Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.glowLensMesh, panelCenterX, sy, sz),
    });
    if (cluster.bezelMesh) {
      hardwareParts.push(translateMesh(cluster.bezelMesh, panelCenterX, sy, sz));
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
          bracketLengthMeters: 0.032,
          thicknessMeters: 0.003,
          includeBottom: true,
          includeTop: true,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(
        0.02,
        Math.min(0.034, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.028)),
      );
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.008,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = panelCenterX;
      const gy = cabinetBotY + cabinetH * 0.82;
      const gz = halfD + 0.003;
      hardwareParts.push(translateMesh(dial.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-microwave-gauge-dial',
        parentId: 'microwave-body',
        label: 'Steampunk Boiler Pressure Dial',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(dial.dialMesh, gx, gy, gz),
      });
    }

    const valveEnabled = isComponentInstanceEnabled(recipe, 'steam-valve', true);
    if (valveEnabled) {
      const valveR = Math.max(
        0.025,
        Math.min(0.044, readComponentParamNumber(recipe, 'steam-valve', 'wheelRadiusMeters', 0.038)),
      );
      const valveMesh = buildValveComponent({
        radiusMeters: valveR,
        spokeCount: 4,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const vy = cabinetBotY + cabinetH * 0.52;
      hardwareParts.push(translateMesh(valveMesh, halfW + 0.012, vy, 0));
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
        partId: 'steampunk-microwave-valve-handle',
        parentId: 'microwave-body',
        label: 'Steampunk Ruby Valve Cap',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('valve-crimson', { tintSeed: hardwareSeed }),
        mesh: translateMesh(capMesh, halfW + 0.014, vy, 0),
      });
    }

    const tubeEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (tubeEnabled) {
      const pipeR = Math.max(
        0.006,
        Math.min(0.014, readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.009)),
      );
      const tube = buildTubeComponent({
        points: [
          [-halfW - 0.008, cabinetBotY + 0.04, -halfD * 0.45],
          [-halfW - 0.008, cabinetBotY + cabinetH * 0.78, -halfD * 0.45],
          [-halfW - 0.008, cabinetBotY + cabinetH * 0.78, halfD * 0.25],
        ],
        pipeRadiusMeters: pipeR,
        addEndCollars: true,
        lod: 1,
        style,
      });
      builder.addPart({
        partId: 'steampunk-microwave-conduit',
        parentId: 'microwave-body',
        label: 'Steampunk Copper Heating Conduit',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('burnished-copper', { tintSeed: hardwareSeed }),
        mesh: tube,
      });
    }
  }

  builder.addPart({
    partId: 'microwave-body',
    parentId: null,
    label: 'Microwave Hollow Carcass & Control Column',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  builder.addPart({
    partId: 'microwave-interior',
    parentId: 'microwave-body',
    label: 'Heating Cavity Interior',
    materialSlot: 'interior',
    material: materials.interior,
    mesh: mergeMeshes(interiorParts),
  });

  builder.addPart({
    partId: 'microwave-door',
    parentId: 'microwave-body',
    label: 'Articulated Microwave Door',
    materialSlot: 'body',
    material: materials.body,
    mesh: transformDoor(mergeMeshes(localDoorParts)),
    pivot: hingePos,
  });

  builder.addPart({
    partId: 'microwave-door-glass',
    parentId: 'microwave-door',
    label: 'Microwave Viewing Window Glass',
    materialSlot: 'glass',
    material: materials.glass,
    mesh: transformDoor(localGlassPane),
    pivot: hingePos,
  });

  if (turntableMesh) {
    builder.addPart({
      partId: 'microwave-turntable',
      parentId: 'microwave-interior',
      label: 'Glass Turntable Platter',
      materialSlot: 'glass',
      material: materials.glass,
      mesh: turntableMesh,
    });
  }

  const allHardware = [
    ...hardwareParts,
    ...(localDoorHardware.length > 0 ? [transformDoor(mergeMeshes(localDoorHardware))] : []),
  ];
  if (allHardware.length > 0) {
    builder.addPart({
      partId: 'microwave-hardware',
      parentId: 'microwave-body',
      label: 'Handle, Keypad, Dials, Vents & Feet',
      materialSlot: 'hardware',
      material: materials.hardware,
      mesh: mergeMeshes(allHardware),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'microwave-led-display',
      parentId: 'microwave-body',
      label: 'Digital Timer Display & Cavity Light',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'microwave-body',
    socketType: 'surface',
    position: [0, cabinetBotY + cabinetH * 0.5, halfD],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'microwave-body',
    socketType: 'socket',
    position: [halfW, cabinetBotY + cabinetH * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['valve', 'tube'],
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

  const topSurfaceY = params.hasTopVentHood && !isBuiltIn ? h + 0.026 : h;
  builder.addSupportSurface({
    id: 'top',
    polygon: [
      [-halfW * 0.9, topSurfaceY, -halfD * 0.9],
      [halfW * 0.9, topSurfaceY, -halfD * 0.9],
      [halfW * 0.9, topSurfaceY, halfD * 0.9],
      [-halfW * 0.9, topSurfaceY, halfD * 0.9],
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
    compatibleTags: ['countertop', 'kitchen-cabinet', 'shelf', 'interior'],
  });

  builder.addConnector({
    id: 'top-surface',
    type: 'surface',
    position: [0, topSurfaceY, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['kitchen-prop', 'container', 'spice-jar'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
