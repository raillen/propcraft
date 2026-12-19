import {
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
  BLENDER_DEFAULT_PARAMETERS,
  BLENDER_GENERATOR_ID,
  BLENDER_GENERATOR_VERSION,
  type BlenderParameters,
} from '../../../model/families/appliances/blender';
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
import {
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createBlenderMaterials(recipe: AssetRecipe<BlenderParameters>): {
  readonly body: PartMaterialSpec;
  readonly hardware: PartMaterialSpec;
  readonly interior: PartMaterialSpec;
  readonly glass: PartMaterialSpec;
  readonly led: PartMaterialSpec;
  readonly liquid: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    BLENDER_GENERATOR_ID,
    BLENDER_GENERATOR_VERSION,
    'body',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    BLENDER_GENERATOR_ID,
    BLENDER_GENERATOR_VERSION,
    'hardware',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    BLENDER_GENERATOR_ID,
    BLENDER_GENERATOR_VERSION,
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
          ? 0.2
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
  };

  const rawHardware: PartMaterialSpec = {
    preset: p.hardwareMaterial,
    baseColor: p.hardwareColor,
    roughness:
      p.hardwareMaterial === 'metal-chrome'
        ? 0.14
        : p.hardwareMaterial.startsWith('metal-') || p.hardwareMaterial === 'fantasy-ornate'
          ? 0.26
          : 0.38,
    metalness:
      p.hardwareMaterial === 'metal-chrome'
        ? 0.95
        : p.hardwareMaterial.startsWith('metal-') || p.hardwareMaterial === 'fantasy-ornate'
          ? 0.88
          : 0.05,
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
    baseColor: '#d0d7df',
    roughness: 0.16,
    metalness: 0.92,
    textureScale: 1.4,
    wear: 0.02,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    grainDirection: 'horizontal',
    tintSeed: bodySeed + 17,
  };

  const rawGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: p.jarMaterial === 'glass' ? '#d8eef2' : '#e6ebf0',
    roughness: p.jarMaterial === 'glass' ? 0.06 : 0.14,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0,
    finish: 'gloss',
    opacity: p.jarMaterial === 'glass' ? 0.36 : 0.46,
    grainDirection: 'vertical',
    tintSeed: hardwareSeed + 5,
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
    emissiveIntensity: p.isPoweredLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const rawLiquid: PartMaterialSpec = {
    preset: 'plastic-molded',
    baseColor: p.fillColor,
    roughness: 0.24,
    metalness: 0.0,
    textureScale: 1.2,
    wear: 0,
    rust: 0,
    colorVariation: 0.02,
    finish: 'gloss',
    grainDirection: 'horizontal',
    tintSeed: bodySeed + 23,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: BLENDER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: BLENDER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: BLENDER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: BLENDER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: BLENDER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: BLENDER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const hardware = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: BLENDER_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: BLENDER_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: BLENDER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: BLENDER_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: BLENDER_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: BLENDER_DEFAULT_PARAMETERS.roughness,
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

  return { body, hardware, interior: rawInterior, glass, led, liquid: rawLiquid };
}

export function generateBlenderAsset(
  recipe: AssetRecipe<BlenderParameters>,
): AssetResult<BlenderParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const bStyle = params.blenderStyle;
  const isPro = bStyle === 'high-power-pro';
  const isBeehive = bStyle === 'retro-beehive';
  const isPersonal = bStyle === 'personal-cup';
  const isQuietShield = bStyle === 'vacuum-quiet-shield';
  const isPs1 = style === 'retro-ps1';
  const safeStyle = lod === 2 ? 'realistic-pbr' : style;
  const bevel = lod === 2 || isPs1 ? 0 : 0.004;

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const baseRadius = Math.min(w, d) * 0.48;

  const builder = createAssemblyBuilder();
  const materials = createBlenderMaterials(recipe);
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    BLENDER_GENERATOR_ID,
    BLENDER_GENERATOR_VERSION,
    'hardware',
  );

  const bodyParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const interiorParts: MeshData[] = [];
  const glassParts: MeshData[] = [];
  const ledParts: MeshData[] = [];
  const liquidParts: MeshData[] = [];

  // Radial segmentation scaled cleanly by LOD so LOD0 > LOD1 > LOD2 (<= 500 tris at LOD2)
  const radSegs =
    lod === 2
      ? isPro
        ? 6
        : 6
      : lod === 1
        ? isPro
          ? 8
          : 10
        : isPro
          ? 12
          : isPs1
            ? 14
            : 24;

  // 1. Rubber Anti-Slip Feet strictly grounded at Y = 0
  const footH = 0.012;
  // Keep diagonal corner feet strictly tucked inside circular motor housings while preserving wide stance on square pro plinths.
  const footSpread =
    isPro || isQuietShield
      ? baseRadius * 0.72
      : Math.max(0.018, (baseRadius - 0.015) * Math.SQRT1_2);
  if (lod === 2) {
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(
          buildBoxPanel(0.018, footH + 0.002, 0.018, sx * footSpread, (footH + 0.002) * 0.5, sz * footSpread, 0, 2, safeStyle),
        );
      }
    }
  } else {
    const footMesh =
      designStyle === 'steampunk'
        ? buildTurnedVictorianFootMesh({
            topRadiusMeters: 0.011,
            bottomRadiusMeters: 0.009,
            heightMeters: footH + 0.002,
            yBottomMeters: 0,
            lod,
            style,
          })
        : lod === 0 && !isPs1
          ? buildLevelingGlideMesh({
              radiusMeters: 0.011,
              heightMeters: footH + 0.002,
              lod: 2,
              style,
            })
          : buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.01 },
                { y: footH + 0.002, radius: 0.009 },
              ],
              radialSegments: lod === 1 ? 6 : 10,
              capBottom: true,
              capTop: true,
            });
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(translateMesh(footMesh, sx * footSpread, 0, sz * footSpread));
      }
    }
  }

  // 2. Motor Base Housing
  const motorBotY = footH;
  const lidTotalH = params.hasLidCap ? 0.038 : 0.01;
  const collarH = 0.03;
  // Reserve at least 0.115m for the pitcher jar so handle/liquid never invert on compact heights
  const maxMotorH = Math.max(0.075, h - footH - lidTotalH - collarH - 0.115);
  const motorH = Math.min(maxMotorH, isPersonal ? Math.max(0.095, h * 0.35) : Math.max(0.115, h * 0.33));
  const motorTopY = motorBotY + motorH;

  if (isPro || isQuietShield) {
    // Architectural beveled square-shouldered commercial motor plinth
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: w * 0.94,
          depthMeters: d * 0.94,
          thicknessMeters: motorH * 0.86,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: lod === 2 ? 0 : 0.022,
          bevelMeters: bevel,
          lod,
          style: safeStyle,
          yBottomMeters: motorBotY,
        }),
        0,
        0,
        0,
      ),
    );
    // Sloped front control fascia wedge
    hardwareParts.push(
      buildBoxPanel(
        w * 0.72,
        motorH * 0.56,
        0.022,
        0,
        motorBotY + motorH * 0.42,
        halfD * 0.92,
        bevel * 0.5,
        lod === 2 ? 2 : 1,
        safeStyle,
      ),
    );
  } else if (isBeehive) {
    // Stepped 1950s ribbed chrome beehive motor dome
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile:
          lod === 2
            ? [
                { y: motorBotY, radius: baseRadius },
                { y: motorTopY, radius: baseRadius * 0.58 },
              ]
            : [
                { y: motorBotY, radius: baseRadius },
                { y: motorBotY + motorH * 0.16, radius: baseRadius * 0.98 },
                { y: motorBotY + motorH * 0.24, radius: baseRadius * 0.92 },
                { y: motorBotY + motorH * 0.56, radius: baseRadius * 0.84 },
                { y: motorBotY + motorH * 0.84, radius: baseRadius * 0.68 },
                { y: motorTopY, radius: baseRadius * 0.58 },
              ],
        radialSegments: radSegs,
        capBottom: true,
        capTop: true,
      }),
    );
  } else {
    // Tapered cylindrical classic / personal motor tower
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile:
          lod === 2
            ? [
                { y: motorBotY, radius: baseRadius },
                { y: motorTopY, radius: baseRadius * 0.72 },
              ]
            : [
                { y: motorBotY, radius: baseRadius },
                { y: motorBotY + motorH * 0.22, radius: baseRadius * 0.96 },
                { y: motorTopY - 0.012, radius: baseRadius * 0.76 },
                { y: motorTopY, radius: baseRadius * 0.72 },
              ],
        radialSegments: radSegs,
        capBottom: true,
        capTop: true,
      }),
    );
  }

  // Front Controls on +Z face of Motor Base
  const ctrlZ = (isPro || isQuietShield ? halfD * 0.95 : baseRadius * 0.88) + 0.004;
  const ctrlY = motorBotY + motorH * 0.44;
  if (isPersonal) {
    // Single LED push button
    hardwareParts.push(
      translateMesh(
        lod === 0 && !isPs1
          ? buildDomedButtonMesh({
              radiusMeters: 0.014,
              thicknessMeters: 0.008,
              axis: 'z',
              lod: 2,
              style,
            })
          : rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: 0.014 },
                  { y: 0.008, radius: 0.012 },
                ],
                radialSegments: lod === 2 ? 6 : 12,
                capBottom: true,
                capTop: true,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
        0,
        ctrlY,
        ctrlZ,
      ),
    );
    ledParts.push(
      buildBoxPanel(0.016, 0.005, 0.004, 0, ctrlY - 0.018, ctrlZ + 0.002, 0, 2, safeStyle),
    );
  } else {
    // Central rotary speed knob + LED halo / paddle toggles
    const knobR = Math.min(0.024, w * 0.13);
    hardwareParts.push(
      translateMesh(
        lod === 0 && !isPs1
          ? buildTurnedKnobMesh({
              radiusMeters: knobR,
              lengthMeters: 0.016,
              axis: 'z',
              fluted: true,
              lod: 2,
              style,
            })
          : rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: knobR },
                  { y: 0.015, radius: knobR * 0.86 },
                ],
                radialSegments: lod === 2 ? 6 : 14,
                capBottom: true,
                capTop: true,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
        0,
        ctrlY,
        ctrlZ,
      ),
    );
    if (isPro || isBeehive) {
      for (const sx of [-1, 1] as const) {
        hardwareParts.push(
          buildBoxPanel(
            0.012,
            0.022,
            0.014,
            sx * (knobR + 0.022),
            ctrlY,
            ctrlZ + 0.002,
            0.002,
            2,
            safeStyle,
          ),
        );
      }
    }
    ledParts.push(
      buildBoxPanel(knobR * 1.4, 0.006, 0.004, 0, ctrlY + knobR + 0.01, ctrlZ + 0.002, 0, 2, safeStyle),
    );
  }

  // 3. Drive Coupling Collar & Cross Stainless Blades
  const collarR = baseRadius * (isPersonal ? 0.64 : 0.68);
  const collarBotY = motorTopY - 0.004;
  const jarBotY = collarBotY + collarH;
  hardwareParts.push(
    buildRevolutionSurfaceMesh({
      profile: [
        { y: collarBotY, radius: collarR * 1.04 },
        { y: jarBotY, radius: collarR },
      ],
      radialSegments: radSegs,
      capBottom: true,
      capTop: true,
    }),
  );

  // Cross blade assembly inside bottom of pitcher
  const bladeY = jarBotY + 0.018;
  const bladeSpan = collarR * 1.15;
  if (lod < 2) {
    interiorParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: jarBotY - 0.002, radius: collarR * 0.24 },
          { y: bladeY + 0.012, radius: collarR * 0.14 },
        ],
        radialSegments: lod === 1 ? 6 : 10,
        capBottom: true,
        capTop: true,
      }),
    );
  }
  interiorParts.push(
    buildBoxPanel(bladeSpan, 0.004, 0.011, 0, bladeY, 0, 0, 2, safeStyle),
    buildBoxPanel(0.011, 0.004, bladeSpan, 0, bladeY + 0.006, 0, 0, 2, safeStyle),
  );

  // 4. Pitcher Jar + Liquid Contents + D-Handle + Lid
  const jarTopY = h - lidTotalH;
  const jarH = Math.max(0.09, jarTopY - jarBotY);
  const jarBotR = collarR * 0.94;
  const jarTopR = isPersonal ? collarR * 0.88 : Math.min(baseRadius * 0.96, jarBotR * 1.34);

  // Tapered pitcher outer shell (with crisp inner bottom floor)
  glassParts.push(
    buildRevolutionSurfaceMesh({
      profile:
        lod === 2
          ? [
              { y: jarBotY, radius: jarBotR },
              { y: jarTopY, radius: jarTopR },
            ]
          : isPersonal
            ? [
                { y: jarBotY, radius: jarBotR },
                { y: jarBotY + jarH * 0.72, radius: jarTopR * 1.04 },
                { y: jarTopY, radius: jarTopR * 0.88 },
              ]
            : [
                { y: jarBotY, radius: jarBotR },
                { y: jarBotY + jarH * 0.16, radius: jarBotR * 1.04 },
                { y: jarTopY - 0.012, radius: jarTopR },
                { y: jarTopY, radius: jarTopR * 1.04 },
              ],
      radialSegments: radSegs,
      capBottom: true,
      capTop: !params.hasLidCap,
    }),
  );

  // Pour spout lip on -X top rim (standard pitchers)
  if (!isPersonal && lod < 2) {
    glassParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildBoxPanel(0.024, 0.022, 0.036, 0, 0, 0, 0.002, 2, safeStyle),
          0,
          0,
          0.36,
        ),
        -jarTopR - 0.006,
        jarTopY - 0.012,
        0,
      ),
    );
  }

  // Smooth liquid contents column inside jar
  if (params.fillRatio > 0.02) {
    const liqTopY = jarBotY + 0.012 + (jarH - 0.024) * params.fillRatio;
    const tFill = (liqTopY - jarBotY) / jarH;
    const liqTopR = (jarBotR + (jarTopR - jarBotR) * tFill) * 0.9;
    liquidParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: jarBotY + 0.008, radius: jarBotR * 0.88 },
          { y: liqTopY, radius: liqTopR },
        ],
        radialSegments: lod === 2 ? 6 : Math.min(radSegs, 18),
        capBottom: true,
        capTop: true,
      }),
    );
  }

  // Swept D-Handle on +X side of Pitcher (omitted on handleless personal bullet cup)
  if (!isPersonal) {
    const handleSpan = Math.max(0.06, jarH - 0.044);
    const handleTopY = jarTopY - 0.02;
    const handleBotY = handleTopY - handleSpan;
    const rTopAttach = jarBotR + (jarTopR - jarBotR) * ((handleTopY - jarBotY) / jarH);
    const rBotAttach = jarBotR + (jarTopR - jarBotR) * ((handleBotY - jarBotY) / jarH);
    const handleOutX = Math.max(rTopAttach, rBotAttach) + 0.044;
    if (lod === 2) {
      // Lightweight 3-bar D-handle at LOD2 to stay well under simple triangle budget
      const armLen = Math.max(0.024, handleOutX - rBotAttach * 0.88);
      hardwareParts.push(
        buildBoxPanel(armLen, 0.016, 0.018, rTopAttach * 0.88 + armLen * 0.5, handleTopY, 0, 0, 2, safeStyle),
        buildBoxPanel(0.018, handleSpan, 0.018, handleOutX, (handleTopY + handleBotY) * 0.5, 0, 0, 2, safeStyle),
        buildBoxPanel(armLen, 0.016, 0.018, rBotAttach * 0.88 + armLen * 0.5, handleBotY, 0, 0, 2, safeStyle),
      );
    } else {
      const bendOff = Math.min(0.012, handleSpan * 0.18);
      const rawPts: readonly VectorTuple[] = [
        [rTopAttach * 0.88, handleTopY, 0],
        [handleOutX, handleTopY - bendOff, 0],
        [handleOutX * 0.98, handleBotY + bendOff, 0],
        [rBotAttach * 0.88, handleBotY, 0],
      ];
      const handlePath = buildFilletedPolyline({
        points: rawPts,
        bendRadiusMeters: Math.min(0.02, handleSpan * 0.3),
        segmentsPerBend: lod === 1 ? 1 : 3,
      });
      hardwareParts.push(
        buildSweepTubeMesh({
          path: handlePath,
          radiusXMeters: 0.011,
          radiusYMeters: 0.0085,
          crossSection: 'rounded-rect',
          capEnds: true,
          lod,
          style: safeStyle,
        }),
      );
    }
  }

  // Fitted Lid + Center Measuring Filler Cap + Optional Tamper Wand
  if (params.hasLidCap) {
    const lidR = jarTopR * 1.05;
    hardwareParts.push(
      buildRevolutionSurfaceMesh({
        profile:
          lod === 2
            ? [
                { y: jarTopY - 0.004, radius: lidR },
                { y: jarTopY + 0.02, radius: lidR * 0.5 },
              ]
            : [
                { y: jarTopY - 0.008, radius: jarTopR * 0.94 },
                { y: jarTopY, radius: lidR },
                { y: jarTopY + 0.018, radius: lidR * 0.96 },
                { y: jarTopY + 0.02, radius: lidR * 0.36 },
              ],
        radialSegments: radSegs,
        capBottom: true,
        capTop: true,
      }),
    );

    if (params.hasTamperStick && isPro) {
      // Tamper rod extending upward cleanly through center cap opening
      hardwareParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: jarTopY - 0.04, radius: 0.012 },
            { y: jarTopY + 0.02, radius: 0.015 },
            { y: jarTopY + 0.095, radius: 0.016 },
          ],
          radialSegments: lod === 2 ? 6 : 12,
          capBottom: true,
          capTop: true,
        }),
      );
    } else if (lod < 2) {
      // Clear filler cap plug seated in lid center
      glassParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: jarTopY + 0.012, radius: lidR * 0.3 },
            { y: jarTopY + 0.036, radius: lidR * 0.28 },
          ],
          radialSegments: lod === 1 ? 8 : 12,
          capBottom: true,
          capTop: true,
        }),
      );
    }
  }

  // Café Quiet-Shield Acoustic Polycarbonate Enclosure Hood
  if (isQuietShield) {
    const shieldR = Math.max(jarTopR * 1.24, baseRadius * 0.88);
    const shieldBotY = motorTopY - 0.004;
    const shieldTopY = h + 0.018;
    glassParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: shieldBotY, radius: shieldR },
          { y: shieldTopY - 0.028, radius: shieldR * 0.94 },
          { y: shieldTopY, radius: shieldR * 0.56 },
        ],
        radialSegments: lod === 2 ? 6 : Math.min(radSegs, 18),
        capBottom: false,
        capTop: true,
      }),
    );
  }

  // V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimR = baseRadius * 0.86;
    const ring = buildRevolutionSurfaceMesh({
      profile: [
        { y: motorBotY + motorH * 0.62, radius: trimR },
        { y: motorBotY + motorH * 0.68, radius: trimR + 0.005 },
        { y: motorBotY + motorH * 0.74, radius: trimR },
      ],
      radialSegments: Math.min(radSegs, 20),
      capBottom: false,
      capTop: false,
    });
    hardwareParts.push(ring);
    void buildPerimeterTrimComponent;
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.009,
      slotWidthMeters: 0.0035,
      slotDepthMeters: 0.0025,
      spacingMeters: 0.0035,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const ly = motorBotY + motorH * 0.82;
    const lz = baseRadius * 0.74 + 0.004;
    builder.addPart({
      partId: 'atompunk-blender-pocket',
      parentId: 'blender-body',
      label: 'Atompunk Relay Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, ly, lz),
    });
    builder.addPart({
      partId: 'atompunk-blender-lenses',
      parentId: 'blender-body',
      label: 'Atompunk Amber Status Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, ly, lz),
    });
    if (cluster.bezelMesh) {
      hardwareParts.push(translateMesh(cluster.bezelMesh, 0, ly, lz));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dial = buildAnalogDialComponent({
        radiusMeters: Math.max(
          0.015,
          Math.min(0.024, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.02)),
        ),
        depthMeters: 0.008,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = -halfW * 0.48;
      const gy = motorBotY + motorH * 0.56;
      const gz = baseRadius * 0.88 + 0.004;
      hardwareParts.push(translateMesh(dial.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-blender-dial-face',
        parentId: 'blender-body',
        label: 'Extraction Pressure Gauge Dial',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(dial.dialMesh, gx, gy, gz),
      });
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      hardwareParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildGearComponent({
              teethCount: 10,
              outerRadiusMeters: 0.026,
              thicknessMeters: 0.009,
              lod: lod === 0 ? 1 : 2,
              style,
            }),
            0,
            0,
            Math.PI * 0.5,
          ),
          -baseRadius * 0.94,
          motorBotY + motorH * 0.5,
          0,
        ),
      );
    }

    const valveEnabled = isComponentInstanceEnabled(recipe, 'steam-valve', true);
    if (valveEnabled) {
      const valveR = 0.024;
      const valveMesh = buildValveComponent({
        radiusMeters: valveR,
        spokeCount: 4,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const vx = baseRadius * 0.96;
      const vy = motorBotY + motorH * 0.5;
      hardwareParts.push(translateMesh(valveMesh, vx, vy, 0.015));
      const capMesh = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: valveR * 0.24 },
            { y: 0.006, radius: valveR * 0.18 },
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
        partId: 'steampunk-blender-valve-hub',
        parentId: 'blender-body',
        label: 'Steampunk Ruby Valve Cap',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('valve-crimson', { tintSeed: hardwareSeed }),
        mesh: translateMesh(capMesh, vx + 0.002, vy, 0.015),
      });
    }

    const conduitEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (conduitEnabled) {
      builder.addPart({
        partId: 'steampunk-blender-conduit',
        parentId: 'blender-body',
        label: 'Steampunk Copper Steam Conduit',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('burnished-copper', { tintSeed: hardwareSeed }),
        mesh: buildTubeComponent({
          points: [
            [0, motorBotY + 0.02, -baseRadius * 0.96],
            [0, collarBotY + 0.02, -baseRadius * 0.88],
            [-jarBotR * 0.95, jarBotY + jarH * 0.32, -jarBotR * 0.4],
          ],
          pipeRadiusMeters: 0.0055,
          addEndCollars: lod === 0,
          lod: 1,
          style,
        }),
      });
    }
  }

  builder.addPart({
    partId: 'blender-body',
    parentId: null,
    label: 'Blender Motor Base',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'blender-hardware',
      parentId: 'blender-body',
      label: 'Collar, Lid, Handle & Controls',
      materialSlot: 'hardware',
      material: materials.hardware,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  if (interiorParts.length > 0) {
    builder.addPart({
      partId: 'blender-blades',
      parentId: 'blender-body',
      label: 'Stainless Blade Assembly',
      materialSlot: 'interior',
      material: materials.interior,
      mesh: mergeMeshes(interiorParts),
    });
  }

  if (liquidParts.length > 0) {
    builder.addPart({
      partId: 'blender-liquid',
      parentId: 'blender-body',
      label: 'Smoothie Contents',
      materialSlot: 'accent',
      material: materials.liquid,
      mesh: mergeMeshes(liquidParts),
    });
  }

  if (glassParts.length > 0) {
    builder.addPart({
      partId: 'blender-pitcher',
      parentId: 'blender-body',
      label: 'Translucent Pitcher Vessel',
      materialSlot: 'glass',
      material: materials.glass,
      mesh: mergeMeshes(glassParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'blender-leds',
      parentId: 'blender-body',
      label: 'Power & Speed Indicator LEDs',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  const topSurfaceY = isQuietShield
    ? h + 0.018
    : params.hasTamperStick && isPro
      ? jarTopY + 0.095
      : h;

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'blender-body',
    socketType: 'surface',
    position: [0, ctrlY, ctrlZ + 0.008],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank-right',
    ownerPartId: 'blender-body',
    socketType: 'socket',
    position: [baseRadius + 0.006, motorBotY + motorH * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['valve', 'tube'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'body-flank',
    ownerPartId: 'blender-body',
    socketType: 'socket',
    position: [-baseRadius - 0.006, motorBotY + motorH * 0.5, 0],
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
      [-jarTopR * 0.7, topSurfaceY, -jarTopR * 0.7],
      [jarTopR * 0.7, topSurfaceY, -jarTopR * 0.7],
      [jarTopR * 0.7, topSurfaceY, jarTopR * 0.7],
      [-jarTopR * 0.7, topSurfaceY, jarTopR * 0.7],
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
    compatibleTags: ['kitchen-prop'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
