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
} from '../../../model/assets/contract';
import {
  TOASTER_DEFAULT_PARAMETERS,
  TOASTER_GENERATOR_ID,
  TOASTER_GENERATOR_VERSION,
  type ToasterParameters,
} from '../../../model/families/appliances/toaster';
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
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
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
  buildRivetedCornerBracketsMesh,
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createToasterMaterials(recipe: AssetRecipe<ToasterParameters>): {
  readonly body: PartMaterialSpec;
  readonly hardware: PartMaterialSpec;
  readonly interior: PartMaterialSpec;
  readonly glass: PartMaterialSpec;
  readonly led: PartMaterialSpec;
  readonly toast: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    TOASTER_GENERATOR_ID,
    TOASTER_GENERATOR_VERSION,
    'body',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    TOASTER_GENERATOR_ID,
    TOASTER_GENERATOR_VERSION,
    'hardware',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    TOASTER_GENERATOR_ID,
    TOASTER_GENERATOR_VERSION,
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
          ? 0.18
          : isMetalBody
            ? 0.84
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
          ? 0.26
          : 0.38,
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
    baseColor: '#7a828c',
    roughness: 0.42,
    metalness: 0.8,
    textureScale: 1.4,
    wear: p.wearRatio * 0.3,
    rust: 0,
    colorVariation: 0.02,
    finish: 'satin',
    grainDirection: 'vertical',
    tintSeed: bodySeed + 19,
  };

  const rawGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: '#19212a',
    roughness: 0.08,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0,
    finish: 'gloss',
    opacity: 0.58,
    grainDirection: 'vertical',
    tintSeed: hardwareSeed + 7,
  };

  const isHeating = p.isPoweredLit && p.leverDepressedRatio >= 0.5;
  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: isHeating ? '#ff6b2b' : p.isPoweredLit ? '#38bdf8' : '#182026',
    roughness: 0.16,
    metalness: 0.04,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isPoweredLit ? 'solid-color' : 'off',
    emissiveIntensity: isHeating ? 1.15 : p.isPoweredLit ? 0.85 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const rawToast: PartMaterialSpec = {
    preset: 'cork-natural',
    baseColor: '#c98a4b',
    roughness: 0.86,
    metalness: 0.0,
    textureScale: 2.0,
    wear: 0.18,
    rust: 0,
    colorVariation: 0.05,
    finish: 'matte',
    grainDirection: 'vertical',
    tintSeed: bodySeed + 31,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: TOASTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: TOASTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: TOASTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: TOASTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: TOASTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: TOASTER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const hardware = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: TOASTER_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: TOASTER_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: TOASTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: TOASTER_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: TOASTER_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: TOASTER_DEFAULT_PARAMETERS.roughness,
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
    defaultBaseColor: isHeating ? '#ff6b2b' : p.isPoweredLit ? '#38bdf8' : '#182026',
    defaultWear: 0,
    defaultRoughness: 0.16,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { body, hardware, interior: rawInterior, glass, led, toast: rawToast };
}

export function generateToasterAsset(
  recipe: AssetRecipe<ToasterParameters>,
): AssetResult<ToasterParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const toasterStyle = params.toasterStyle;
  const isRetro = toasterStyle === 'retro-chrome-rounded';
  const isTouch = toasterStyle === 'smart-touchscreen';
  const isFourSlot = params.slotCount === 4 || toasterStyle === 'four-slot-wide';
  const slotCount = isFourSlot ? 4 : 2;
  const isPs1 = style === 'retro-ps1';
  const panelStyle = lod === 2 ? 'realistic-pbr' : style;
  const bevel = lod === 2 || isPs1 ? 0 : isRetro ? 0.008 : 0.004;

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  const builder = createAssemblyBuilder();
  const materials = createToasterMaterials(recipe);
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    TOASTER_GENERATOR_ID,
    TOASTER_GENERATOR_VERSION,
    'hardware',
  );

  const bodyParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const interiorParts: MeshData[] = [];
  const glassParts: MeshData[] = [];
  const ledParts: MeshData[] = [];
  const toastParts: MeshData[] = [];

  // 1. Feet strictly anchored at Y = 0
  const footH = 0.012;
  const fx = halfW * 0.76;
  const fz = halfD * 0.78;
  if (lod === 2) {
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(
          buildBoxPanel(0.018, footH + 0.002, 0.018, sx * fx, (footH + 0.002) * 0.5, sz * fz, 0, 2, panelStyle),
        );
      }
    }
  } else {
    const footMesh =
      designStyle === 'steampunk'
        ? buildTurnedVictorianFootMesh({
            topRadiusMeters: 0.012,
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
                { y: 0, radius: 0.011 },
                { y: footH + 0.002, radius: 0.009 },
              ],
              radialSegments: lod === 1 ? 6 : 10,
              capBottom: true,
              capTop: true,
            });
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(translateMesh(footMesh, sx * fx, 0, sz * fz));
      }
    }
  }

  // 2. Lower Plinth Base + Optional Crumb Tray
  const plinthH = 0.018;
  const plinthBotY = footH;
  const shellBotY = plinthBotY + plinthH;
  const shellH = h - shellBotY;
  const plinthCornerR = lod === 2 || isPs1 ? 0 : isRetro ? 0.032 : 0.016;
  hardwareParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: w + (isRetro ? 0.012 : 0.004),
        depthMeters: d + (isRetro ? 0.012 : 0.004),
        thicknessMeters: plinthH,
        shape: plinthCornerR > 0 ? 'rounded-rectangle' : 'rectangle',
        cornerRadiusMeters: plinthCornerR,
        bevelMeters: lod === 2 ? 0 : 0.002,
        lod,
        style: panelStyle,
        yBottomMeters: plinthBotY,
      }),
      0,
      0,
      0,
    ),
  );

  if (params.hasCrumbTray) {
    hardwareParts.push(
      buildBoxPanel(
        w * 0.56,
        0.006,
        0.018,
        0,
        plinthBotY + plinthH * 0.45,
        -halfD - 0.004,
        0,
        2,
        panelStyle,
      ),
    );
  }

  // 3. Hollow Slotted Shell (outer front/back/side walls + dark floor + internal dividers)
  const sideWallT = 0.022;
  const endWallT = 0.026;
  const dividerT = 0.012;
  const usableW = w - sideWallT * 2;
  const slotPitch = usableW / slotCount;
  const slotW = Math.max(0.026, slotPitch - dividerT * 0.9);
  const slotD = d - endWallT * 2.1;

  // Inner chamber dark floor deck
  hardwareParts.push(
    buildBoxPanel(
      w - 0.008,
      0.018,
      d - 0.008,
      0,
      shellBotY + 0.009,
      0,
      0,
      2,
      panelStyle,
    ),
  );

  // Outer left/right side walls
  for (const sx of [-1, 1] as const) {
    bodyParts.push(
      buildBoxPanel(
        sideWallT,
        shellH,
        d - endWallT * 0.4,
        sx * (halfW - sideWallT * 0.5),
        shellBotY + shellH * 0.5,
        0,
        bevel,
        lod === 2 ? 2 : 1,
        panelStyle,
      ),
    );
  }

  // Front and rear end walls
  for (const sz of [-1, 1] as const) {
    bodyParts.push(
      buildBoxPanel(
        w - sideWallT * 0.6,
        shellH,
        endWallT,
        0,
        shellBotY + shellH * 0.5,
        sz * (halfD - endWallT * 0.5),
        bevel,
        lod === 2 ? 2 : 1,
        panelStyle,
      ),
    );
  }

  // Retro chrome dome shoulder wrap or divider walls between slots
  const divH = shellH - 0.006;
  for (let i = 1; i < slotCount; i++) {
    const divX = -usableW * 0.5 + i * slotPitch;
    bodyParts.push(
      buildBoxPanel(
        dividerT,
        divH,
        slotD,
        divX,
        shellBotY + divH * 0.5,
        0,
        bevel * 0.3,
        2,
        panelStyle,
      ),
    );
  }

  // Top shiny slot trim collar framing the open cavities (LOD0/1)
  if (lod < 2) {
    const collarH = 0.005;
    const collarY = h - collarH * 0.5 + 0.002;
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        buildBoxPanel(
          sideWallT * 0.72,
          collarH,
          d - endWallT * 0.6,
          sx * (halfW - sideWallT * 0.5),
          collarY,
          0,
          0,
          2,
          panelStyle,
        ),
      );
    }
    for (const sz of [-1, 1] as const) {
      hardwareParts.push(
        buildBoxPanel(
          w - sideWallT * 1.1,
          collarH,
          endWallT * 0.72,
          0,
          collarY,
          sz * (halfD - endWallT * 0.5),
          0,
          2,
          panelStyle,
        ),
      );
    }
  }

  // 4. Slot Interior Wire Guides, Heating Filaments & Toasted Bread Slices
  const sliceH = Math.min(0.115, shellH * 0.78);
  const sliceMaxY = h + 0.048 - sliceH * 0.5;
  const sliceMinY = shellBotY + 0.025 + sliceH * 0.5;
  const sliceCenterY =
    sliceMaxY - params.leverDepressedRatio * (sliceMaxY - sliceMinY);
  const sliceD = slotD * 0.76;
  const sliceT = Math.min(0.017, slotW * 0.54);

  for (let s = 0; s < slotCount; s++) {
    const slotCenterX = -usableW * 0.5 + (s + 0.5) * slotPitch;

    // Internal heating wires on LOD0/1 (glow orange when actively depressed)
    if (lod < 2) {
      const targetList =
        params.isPoweredLit && params.leverDepressedRatio >= 0.5 ? ledParts : interiorParts;
      const wireHeights = lod === 0 ? [0.35, 0.68] : [0.52];
      for (const wallOff of [-slotW * 0.36, slotW * 0.36] as const) {
        for (const wireH of wireHeights) {
          targetList.push(
            buildBoxPanel(
              0.0025,
              0.003,
              slotD * 0.72,
              slotCenterX + wallOff,
              shellBotY + shellH * wireH,
              0,
              0,
              2,
              panelStyle,
            ),
          );
        }
      }
    }

    if (params.hasToastSlices) {
      toastParts.push(
        buildBoxPanel(
          sliceT,
          sliceH,
          sliceD,
          slotCenterX,
          sliceCenterY,
          0,
          lod === 2 ? 0 : 0.003,
          lod === 2 ? 2 : 1,
          panelStyle,
        ),
      );
      // Rounded artisanal crown top of each toast slice at LOD0/1
      if (lod < 2) {
        toastParts.push(
          buildBoxPanel(
            sliceT * 0.94,
            0.012,
            sliceD * 0.84,
            slotCenterX,
            sliceCenterY + sliceH * 0.5 + 0.004,
            0,
            0.003,
            2,
            panelStyle,
          ),
        );
      }
    }
  }

  // 5. Overhead Bun Warming Rack (optional)
  if (params.hasWarmingRack) {
    const rackY = h + 0.036;
    const rackW = w * 0.84;
    const rackD = d * 0.76;
    // Two lengthwise rails + cross wire ribs
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        buildStrutMesh({
          start: [sx * rackW * 0.42, rackY, -rackD * 0.5],
          end: [sx * rackW * 0.42, rackY, rackD * 0.5],
          widthMeters: 0.0045,
          isRound: lod < 2,
          lod: 2,
          style: panelStyle,
        }),
        // Support legs landing onto outer deck edge
        buildStrutMesh({
          start: [sx * rackW * 0.42, h - 0.002, -rackD * 0.44],
          end: [sx * rackW * 0.42, rackY, -rackD * 0.44],
          widthMeters: 0.004,
          isRound: lod < 2,
          lod: 2,
          style: panelStyle,
        }),
        buildStrutMesh({
          start: [sx * rackW * 0.42, h - 0.002, rackD * 0.44],
          end: [sx * rackW * 0.42, rackY, rackD * 0.44],
          widthMeters: 0.004,
          isRound: lod < 2,
          lod: 2,
          style: panelStyle,
        }),
      );
    }
    const barCount = lod === 2 ? 3 : 5;
    for (let b = 0; b < barCount; b++) {
      const bz = -rackD * 0.42 + (b / Math.max(1, barCount - 1)) * rackD * 0.84;
      hardwareParts.push(
        buildStrutMesh({
          start: [-rackW * 0.48, rackY, bz],
          end: [rackW * 0.48, rackY, bz],
          widthMeters: 0.0038,
          isRound: lod < 2,
          lod: 2,
          style: panelStyle,
        }),
      );
    }
  }

  // 6. Front Controls & Carriage Levers (+Z face)
  const leverTopY = shellBotY + shellH * 0.8;
  const leverBotY = shellBotY + shellH * 0.34;
  const leverY = leverTopY - params.leverDepressedRatio * (leverTopY - leverBotY);
  const dialR = 0.018;
  const dialY = shellBotY + shellH * 0.32;

  const leverXs = slotCount === 4 ? [-w * 0.25, w * 0.25] : [0];
  for (const lx of leverXs) {
    // Vertical guide track slot (LOD0/1)
    if (lod < 2) {
      hardwareParts.push(
        buildBoxPanel(0.01, shellH * 0.56, 0.004, lx, shellBotY + shellH * 0.58, halfD + 0.001, 0, 2, panelStyle),
      );
    }
    // Lever handle knob extending toward +Z
    hardwareParts.push(
      buildBoxPanel(
        0.036,
        0.013,
        0.026,
        lx,
        leverY,
        halfD + 0.013,
        lod === 2 ? 0 : 0.003,
        2,
        panelStyle,
      ),
    );
  }

  if (isTouch) {
    // Smart touchscreen front smoked glass panel + glowing bars
    glassParts.push(
      buildBoxPanel(w * 0.72, shellH * 0.44, 0.005, 0, shellBotY + shellH * 0.3, halfD + 0.003, 0, 2, panelStyle),
    );
    ledParts.push(
      buildBoxPanel(w * 0.44, 0.01, 0.004, 0, shellBotY + shellH * 0.34, halfD + 0.005, 0, 2, panelStyle),
    );
    if (lod < 2) {
      ledParts.push(
        buildBoxPanel(0.032, 0.008, 0.004, 0, shellBotY + shellH * 0.22, halfD + 0.005, 0, 2, panelStyle),
      );
    }
  } else {
    // Rotary browning dial(s) + backlit LED indicator dots
    const ctrlXs = slotCount === 4 ? [-w * 0.25, w * 0.25] : [0];
    for (const cx of ctrlXs) {
      if (lod === 2) {
        hardwareParts.push(
          buildBoxPanel(dialR * 1.6, dialR * 1.6, 0.012, cx, dialY, halfD + 0.006, 0, 2, panelStyle),
        );
      } else if (lod === 0 && !isPs1) {
        hardwareParts.push(
          translateMesh(
            buildTurnedKnobMesh({
              radiusMeters: dialR,
              lengthMeters: 0.014,
              axis: 'z',
              fluted: true,
              lod: 2,
              style,
            }),
            cx,
            dialY,
            halfD + 0.001,
          ),
        );
      } else {
        hardwareParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: dialR },
                  { y: 0.013, radius: dialR * 0.85 },
                ],
                radialSegments: lod === 1 ? 10 : 14,
                capBottom: true,
                capTop: true,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
            cx,
            dialY,
            halfD + 0.001,
          ),
        );
      }
      if (lod === 0 && !isPs1) {
        const indBtn = buildDomedButtonMesh({
          radiusMeters: 0.005,
          thicknessMeters: 0.0032,
          axis: 'z',
          lod: 2,
          style,
        });
        ledParts.push(
          translateMesh(indBtn, cx - 0.028, dialY + 0.004, halfD + 0.001),
          translateMesh(indBtn, cx + 0.028, dialY + 0.004, halfD + 0.001),
        );
      } else if (lod < 2) {
        ledParts.push(
          buildBoxPanel(0.012, 0.006, 0.004, cx - 0.028, dialY + 0.004, halfD + 0.003, 0, 2, panelStyle),
          buildBoxPanel(0.012, 0.006, 0.004, cx + 0.028, dialY + 0.004, halfD + 0.003, 0, 2, panelStyle),
        );
      } else {
        ledParts.push(
          buildBoxPanel(0.018, 0.007, 0.004, cx, dialY + dialR + 0.006, halfD + 0.003, 0, 2, panelStyle),
        );
      }
    }
  }

  // Retro chrome side fluted belt trim
  if (isRetro && lod < 2) {
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        buildBoxPanel(
          0.005,
          0.016,
          d * 0.82,
          sx * (halfW + 0.002),
          shellBotY + shellH * 0.5,
          0,
          0.001,
          2,
          panelStyle,
        ),
      );
    }
  }

  // V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(
      0.006,
      readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.008),
    );
    hardwareParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: w + 0.01,
          spanMeters: d + 0.01,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.012,
          cornerRadiusMeters: 0.024,
          orientation: 'xz',
          lod,
          style,
        }),
        0,
        shellBotY + shellH * 0.45,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.01,
      slotWidthMeters: 0.004,
      slotDepthMeters: 0.003,
      spacingMeters: 0.004,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const ly = shellBotY + shellH * 0.82;
    const lz = halfD + 0.004;
    builder.addPart({
      partId: 'atompunk-toaster-pocket',
      parentId: 'toaster-body',
      label: 'Atompunk Relay Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, ly, lz),
    });
    builder.addPart({
      partId: 'atompunk-toaster-lenses',
      parentId: 'toaster-body',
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
    if (lod === 0) {
      hardwareParts.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: w,
          heightMeters: shellH,
          depthMeters: d,
          yBottomMeters: shellBotY,
          bracketLengthMeters: 0.024,
          thicknessMeters: 0.003,
          includeBottom: true,
          includeTop: true,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dial = buildAnalogDialComponent({
        radiusMeters: Math.max(
          0.016,
          Math.min(0.026, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.022)),
        ),
        depthMeters: 0.008,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = halfW + 0.005;
      const gy = shellBotY + shellH * 0.56;
      hardwareParts.push(
        translateMesh(rotateMeshEulerXYZ(dial.housingMesh, 0, Math.PI * 0.5, 0), gx, gy, 0.04),
      );
      builder.addPart({
        partId: 'steampunk-toaster-dial-face',
        parentId: 'toaster-body',
        label: 'Thermal Gauge Dial',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(rotateMeshEulerXYZ(dial.dialMesh, 0, Math.PI * 0.5, 0), gx, gy, 0.04),
      });
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      hardwareParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildGearComponent({
              teethCount: 10,
              outerRadiusMeters: 0.032,
              thicknessMeters: 0.01,
              lod: lod === 0 ? 1 : 2,
              style,
            }),
            0,
            0,
            Math.PI * 0.5,
          ),
          -halfW - 0.007,
          shellBotY + shellH * 0.5,
          0,
        ),
      );
    }

    const valveEnabled = isComponentInstanceEnabled(recipe, 'steam-valve', true);
    if (valveEnabled) {
      const valveR = 0.026;
      const valveMesh = buildValveComponent({
        radiusMeters: valveR,
        spokeCount: 4,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const vx = halfW + 0.012;
      const vy = shellBotY + shellH * 0.36;
      hardwareParts.push(translateMesh(valveMesh, vx, vy, -0.05));
      const capMesh = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: valveR * 0.24 },
            { y: 0.007, radius: valveR * 0.18 },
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
        partId: 'steampunk-toaster-valve-hub',
        parentId: 'toaster-body',
        label: 'Steampunk Ruby Valve Cap',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('valve-crimson', { tintSeed: hardwareSeed }),
        mesh: translateMesh(capMesh, vx + 0.002, vy, -0.05),
      });
    }

    const conduitEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (conduitEnabled) {
      builder.addPart({
        partId: 'steampunk-toaster-conduit',
        parentId: 'toaster-body',
        label: 'Steampunk Copper Steam Conduit',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('burnished-copper', { tintSeed: hardwareSeed }),
        mesh: buildTubeComponent({
          points: [
            [-halfW * 0.45, shellBotY + 0.02, -halfD - 0.008],
            [-halfW * 0.45, shellBotY + shellH * 0.65, -halfD - 0.012],
            [halfW * 0.45, shellBotY + shellH * 0.65, -halfD - 0.012],
          ],
          pipeRadiusMeters: 0.006,
          addEndCollars: lod === 0,
          lod: 1,
          style,
        }),
      });
    }
  }

  builder.addPart({
    partId: 'toaster-body',
    parentId: null,
    label: 'Toaster Housing Shell',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'toaster-hardware',
      parentId: 'toaster-body',
      label: 'Plinth, Controls & Guides',
      materialSlot: 'hardware',
      material: materials.hardware,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  if (interiorParts.length > 0) {
    builder.addPart({
      partId: 'toaster-elements',
      parentId: 'toaster-body',
      label: 'Heating Elements',
      materialSlot: 'interior',
      material: materials.interior,
      mesh: mergeMeshes(interiorParts),
    });
  }

  if (toastParts.length > 0) {
    builder.addPart({
      partId: 'toaster-slices',
      parentId: 'toaster-body',
      label: 'Toasted Bread Slices',
      materialSlot: 'accent',
      material: materials.toast,
      mesh: mergeMeshes(toastParts),
    });
  }

  if (glassParts.length > 0) {
    builder.addPart({
      partId: 'toaster-glass',
      parentId: 'toaster-body',
      label: 'Touch Control Glass',
      materialSlot: 'glass',
      material: materials.glass,
      mesh: mergeMeshes(glassParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'toaster-leds',
      parentId: 'toaster-body',
      label: 'Indicator LEDs & Heater Glow',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  const topSurfaceY = params.hasWarmingRack ? h + 0.036 : h;

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'toaster-body',
    socketType: 'surface',
    position: [0, shellBotY + shellH * 0.48, halfD + 0.008],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank-right',
    ownerPartId: 'toaster-body',
    socketType: 'socket',
    position: [halfW + 0.006, shellBotY + shellH * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['analog-dial', 'valve', 'tube'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'body-flank',
    ownerPartId: 'toaster-body',
    socketType: 'socket',
    position: [-halfW - 0.006, shellBotY + shellH * 0.5, 0],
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
      [-halfW * 0.88, topSurfaceY, -halfD * 0.88],
      [halfW * 0.88, topSurfaceY, -halfD * 0.88],
      [halfW * 0.88, topSurfaceY, halfD * 0.88],
      [-halfW * 0.88, topSurfaceY, halfD * 0.88],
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
    compatibleTags: ['kitchen-prop', 'pastry'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
