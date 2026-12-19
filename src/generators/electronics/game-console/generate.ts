import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
} from '../../../model/assets/contract';
import {
  GAME_CONSOLE_DEFAULT_PARAMETERS,
  GAME_CONSOLE_GENERATOR_ID,
  GAME_CONSOLE_GENERATOR_VERSION,
  type GameConsoleParameters,
} from '../../../model/families/electronics/game-console';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { buildBoxPanel, buildUprightPanel } from '../monitor/screen-geometry';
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
} from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createConsoleMaterials(recipe: AssetRecipe<GameConsoleParameters>): {
  readonly body: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly led: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    GAME_CONSOLE_GENERATOR_ID,
    GAME_CONSOLE_GENERATOR_VERSION,
    'body',
  );
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    GAME_CONSOLE_GENERATOR_ID,
    GAME_CONSOLE_GENERATOR_VERSION,
    'accent',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    GAME_CONSOLE_GENERATOR_ID,
    GAME_CONSOLE_GENERATOR_VERSION,
    'led',
  );

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.2, p.roughness * 0.85) : p.roughness,
    metalness: p.bodyMaterial.startsWith('metal-') ? 0.78 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial === 'metal-iron' ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'metal-chrome'
        ? 0.14
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? Math.max(0.2, p.roughness * 0.75)
          : p.roughness,
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.85
          : 0.04,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.6,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.12 : 0.0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const defaultLitColor =
    p.consoleStyle === 'retro-box'
      ? '#22c55e'
      : p.consoleStyle === 'retro-cartridge'
        ? '#ef4444'
        : '#38bdf8';

  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isPoweredLit ? defaultLitColor : '#1b2028',
    roughness: 0.16,
    metalness: 0.05,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isPoweredLit
      ? p.consoleStyle === 'handheld-docked'
        ? 'generic-ui'
        : 'solid-color'
      : 'off',
    emissiveIntensity: p.isPoweredLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: GAME_CONSOLE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: GAME_CONSOLE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: GAME_CONSOLE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: GAME_CONSOLE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: GAME_CONSOLE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: GAME_CONSOLE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: GAME_CONSOLE_DEFAULT_PARAMETERS.accentColor,
      defaultWear: GAME_CONSOLE_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: GAME_CONSOLE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: GAME_CONSOLE_DEFAULT_PARAMETERS.accentColor,
      defaultWear: GAME_CONSOLE_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: GAME_CONSOLE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const led = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawLed, {
    defaultBaseColor: p.isPoweredLit ? defaultLitColor : '#1b2028',
    defaultWear: 0,
    defaultRoughness: 0.16,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { body, accent, led };
}

function buildPortCluster(
  count: number,
  cx: number,
  cy: number,
  zPlane: number,
  span: number,
  portW: number,
  portH: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData[] {
  const parts: MeshData[] = [];
  const safeCount = Math.max(1, count);
  const gap = Math.min(span / safeCount, portW * 2.2);
  const startX = cx - ((safeCount - 1) * gap) * 0.5;
  for (let i = 0; i < safeCount; i += 1) {
    const px = startX + i * gap;
    parts.push(buildBoxPanel(portW, portH, 0.005, px, cy, zPlane, 0, lod === 2 ? 2 : 1, style));
  }
  return parts;
}

function buildCompanionGamepad(
  centerX: number,
  centerZ: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): {
  readonly bodyMesh: MeshData;
  readonly accentMesh: MeshData;
  readonly ledMesh: MeshData | null;
} {
  const padBody: MeshData[] = [];
  const padAccent: MeshData[] = [];
  const padLed: MeshData[] = [];
  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : 0.0022;

  // Central bridge shell (grounded resting on underside belly + grip heels at Y = 0)
  const bellyBottomY = 0.002;
  const deckH = 0.022;
  padBody.push(
    buildExtrudedPanelMesh({
      shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
      widthMeters: 0.114,
      depthMeters: 0.068,
      thicknessMeters: deckH,
      cornerRadiusMeters: 0.012,
      bevelMeters: bevel,
      lod,
      style,
      yBottomMeters: bellyBottomY,
    }),
  );

  // Left & right angled ergonomic grip horns extending down to Y = 0
  for (const sx of [-1, 1] as const) {
    const grip = buildExtrudedPanelMesh({
      shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
      widthMeters: 0.036,
      depthMeters: 0.072,
      thicknessMeters: 0.023,
      cornerRadiusMeters: 0.014,
      bevelMeters: bevel,
      lod,
      style,
      yBottomMeters: 0,
    });
    padBody.push(
      translateMesh(rotateMeshEulerXYZ(grip, 0.12, -sx * 0.34, 0), sx * 0.056, 0.002, 0.022),
    );
  }

  const faceTopY = bellyBottomY + deckH;

  if (lod < 2) {
    const stickSegs = lod === 0 ? 10 : 6;
    const thumbStick = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: 0.0072 },
        { y: 0.0045, radius: 0.0052 },
        { y: 0.0072, radius: 0.0094 },
      ],
      radialSegments: stickSegs,
      capBottom: true,
      capTop: true,
    });
    // Offset twin sticks + L1/R1 shoulder bumpers + cross D-pad + 4 face buttons
    padAccent.push(
      translateMesh(thumbStick, -0.036, faceTopY - 0.001, -0.008),
      translateMesh(thumbStick, 0.022, faceTopY - 0.001, 0.012),
      // Cross D-pad
      buildBoxPanel(0.018, 0.0035, 0.006, -0.02, faceTopY + 0.001, 0.012, 0, 2, style),
      buildBoxPanel(0.006, 0.0035, 0.018, -0.02, faceTopY + 0.001, 0.012, 0, 2, style),
      // Shoulder bumpers
      buildBoxPanel(0.034, 0.007, 0.01, -0.038, faceTopY - 0.004, -0.033, 0, 2, style),
      buildBoxPanel(0.034, 0.007, 0.01, 0.038, faceTopY - 0.004, -0.033, 0, 2, style),
    );

    const btnOffset = 0.01;
    for (const [dx, dz] of [
      [0, -btnOffset],
      [0, btnOffset],
      [-btnOffset, 0],
      [btnOffset, 0],
    ] as const) {
      padAccent.push(
        lod === 0 && style !== 'retro-ps1'
          ? translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.0036,
                thicknessMeters: 0.0034,
                axis: 'y',
                lod: 2,
                style,
              }),
              0.038 + dx,
              faceTopY - 0.0004,
              -0.008 + dz,
            )
          : buildBoxPanel(0.0062, 0.0038, 0.0062, 0.038 + dx, faceTopY + 0.001, -0.008 + dz, 0, 2, style),
      );
    }

    padLed.push(
      lod === 0 && style !== 'retro-ps1'
        ? translateMesh(
            buildDomedButtonMesh({
              radiusMeters: 0.0052,
              thicknessMeters: 0.0028,
              axis: 'y',
              lod: 2,
              style,
            }),
            0,
            faceTopY - 0.0002,
            -0.005,
          )
        : buildBoxPanel(0.01, 0.003, 0.01, 0, faceTopY + 0.0012, -0.005, 0, 2, style),
    );
  } else {
    padAccent.push(buildBoxPanel(0.08, 0.003, 0.022, 0, faceTopY + 0.001, 0, 0, 2, style));
  }

  return {
    bodyMesh: translateMesh(mergeMeshes(padBody), centerX, 0, centerZ),
    accentMesh: translateMesh(mergeMeshes(padAccent), centerX, 0, centerZ),
    ledMesh: padLed.length > 0 ? translateMesh(mergeMeshes(padLed), centerX, 0, centerZ) : null,
  };
}

export function generateGameConsoleAsset(
  recipe: AssetRecipe<GameConsoleParameters>,
): AssetResult<GameConsoleParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isTower = params.consoleStyle === 'modern-tower' && params.orientation === 'vertical';
  const isRetroCartridge = params.consoleStyle === 'retro-cartridge';
  const isRetroBox = params.consoleStyle === 'retro-box';
  const isHandheld = params.consoleStyle === 'handheld-docked';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.003;

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  const builder = createAssemblyBuilder();
  const materials = createConsoleMaterials(recipe);
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    GAME_CONSOLE_GENERATOR_ID,
    GAME_CONSOLE_GENERATOR_VERSION,
    'accent',
  );

  const bodyParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const ledParts: MeshData[] = [];

  const standH = params.hasStand ? (isTower ? 0.012 : isHandheld ? 0.01 : 0.006) : 0;
  const bodyBotY = isHandheld ? 0.008 : standH;
  let effectiveTopY = bodyBotY + h;

  if (isHandheld) {
    // 1. Desktop Charging Dock grounded at Y = 0
    const dockW = w * 0.62;
    const dockD = d;
    const dockH = h * 0.64;
    accentParts.push(
      buildExtrudedPanelMesh({
        shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
        widthMeters: dockW,
        depthMeters: dockD,
        thicknessMeters: dockH * 0.28,
        cornerRadiusMeters: 0.008,
        bevelMeters: bevel * 0.6,
        lod,
        style,
        yBottomMeters: 0,
      }),
      // Dock front shield wall with subtle cutout notch
      translateMesh(
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: dockW,
          depthMeters: 0.012,
          thicknessMeters: dockH,
          cornerRadiusMeters: 0.006,
          bevelMeters: bevel * 0.6,
          lod,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        dockD * 0.36,
      ),
      // Dock rear support wall
      translateMesh(
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: dockW,
          depthMeters: 0.016,
          thicknessMeters: dockH * 0.92,
          cornerRadiusMeters: 0.006,
          bevelMeters: bevel * 0.6,
          lod,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        -dockD * 0.28,
      ),
    );

    // 2. Seated Portable Handheld Console rising cleanly from inside dock
    const hhY = 0.016;
    const hhH = h - hhY;
    const hhCenterY = hhY + hhH * 0.5;
    const screenW = w * 0.58;
    const screenH = hhH * 0.8;
    const gripW = (w - screenW) * 0.48;

    // Main tablet slab
    bodyParts.push(
      buildUprightPanel(w, hhH, 0.016, 0, hhCenterY, -0.008, bevel, lod, style, lod === 2 ? 0 : 0.018),
    );
    // Left & right Joy-Con grip wings
    for (const sx of [-1, 1] as const) {
      accentParts.push(
        buildUprightPanel(
          gripW,
          hhH * 0.96,
          0.018,
          sx * (screenW * 0.5 + gripW * 0.48),
          hhCenterY,
          -0.009,
          bevel * 0.5,
          lod,
          style,
          lod === 2 ? 0 : 0.016,
        ),
      );
    }

    // Luminous handheld OLED display face
    ledParts.push(buildBoxPanel(screenW * 0.9, screenH, 0.003, 0, hhCenterY + 0.006, 0.009, 0, 2, style));

    // Thumbsticks, D-pad & 4 face buttons on grips (LOD0/1)
    if (lod < 2) {
      const segs = lod === 0 ? 10 : 6;
      const stickMesh = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.008 },
            { y: 0.006, radius: 0.009 },
          ],
          radialSegments: segs,
          capBottom: true,
          capTop: true,
        }),
        Math.PI * 0.5,
        0,
        0,
      );
      const lx = -(screenW * 0.5 + gripW * 0.5);
      const rx = screenW * 0.5 + gripW * 0.5;
      accentParts.push(
        translateMesh(stickMesh, lx, hhCenterY + hhH * 0.16, 0.01),
        translateMesh(stickMesh, rx, hhCenterY - hhH * 0.14, 0.01),
      );
      // 4 diamond face buttons (right) + 4 D-pad caps (left)
      const btnOffset = 0.011;
      for (const [dx, dy] of [
        [0, btnOffset],
        [0, -btnOffset],
        [-btnOffset, 0],
        [btnOffset, 0],
      ] as const) {
        if (lod === 0 && !isPs1) {
          accentParts.push(
            translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.0034,
                thicknessMeters: 0.0032,
                axis: 'z',
                lod: 2,
                style,
              }),
              rx + dx,
              hhCenterY + hhH * 0.16 + dy,
              0.0096,
            ),
            translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.0034,
                thicknessMeters: 0.0032,
                axis: 'z',
                lod: 2,
                style,
              }),
              lx + dx,
              hhCenterY - hhH * 0.14 + dy,
              0.0096,
            ),
          );
        } else {
          accentParts.push(
            buildBoxPanel(0.006, 0.006, 0.004, rx + dx, hhCenterY + hhH * 0.16 + dy, 0.011, 0, 2, style),
            buildBoxPanel(0.006, 0.006, 0.004, lx + dx, hhCenterY - hhH * 0.14 + dy, 0.011, 0, 2, style),
          );
        }
      }
      // Dock front indicator LED
      ledParts.push(buildBoxPanel(0.008, 0.004, 0.003, dockW * 0.35, 0.022, dockD * 0.36 + 0.007, 0, 2, style));
    }
  } else if (isTower) {
    // 1. Circular Stand Base (grounded Y = 0)
    if (params.hasStand) {
      const baseR = Math.max(halfW * 1.15, 0.072);
      const segs = lod === 2 ? 8 : lod === 1 ? 14 : 24;
      accentParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: baseR },
            { y: standH * 0.65, radius: baseR * 0.94 },
            { y: standH, radius: baseR * 0.78 },
          ],
          radialSegments: segs,
          capBottom: true,
          capTop: true,
        }),
      );
    }

    // 2. Dark recessed central cooling core
    const coreW = w * 0.54;
    const coreD = d * 0.92;
    const coreH = h - 0.012;
    accentParts.push(
      buildExtrudedPanelMesh({
        shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
        widthMeters: coreW,
        depthMeters: coreD,
        thicknessMeters: coreH,
        cornerRadiusMeters: 0.012,
        bevelMeters: bevel * 0.5,
        lod,
        style,
        yBottomMeters: standH,
      }),
    );

    // 3. Left & Right Flared Outer Faceplates (iconic finned tower silhouette)
    const plateW = Math.max(0.016, (w - coreW) * 0.54);
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
            widthMeters: plateW,
            depthMeters: d,
            thicknessMeters: h,
            cornerRadiusMeters: lod === 2 ? 0 : 0.016,
            bevelMeters: bevel,
            lod,
            style,
            yBottomMeters: standH,
          }),
          sx * (coreW * 0.5 + plateW * 0.45),
          0,
          0,
        ),
      );
    }

    // 4. Front Optical Slot (omitted when isDigitalEdition = true) + USB Ports + Vertical LED Strip
    if (!params.isDigitalEdition) {
      accentParts.push(
        buildBoxPanel(0.005, h * 0.36, 0.005, coreW * 0.5 + 0.001, standH + h * 0.35, halfD * 0.82, 0, 2, style),
      );
      if (lod < 2) {
        // Subtle lower-right optical drive bulge + tiny eject bar
        bodyParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              shape: 'rectangle',
              widthMeters: plateW * 0.55,
              depthMeters: d * 0.62,
              thicknessMeters: h * 0.52,
              bevelMeters: bevel * 0.6,
              lod: 1,
              style,
              yBottomMeters: standH + 0.008,
            }),
            coreW * 0.5 + plateW * 0.72,
            0,
            0.014,
          ),
        );
        accentParts.push(
          buildBoxPanel(0.004, 0.012, 0.004, coreW * 0.5 + 0.002, standH + h * 0.14, halfD * 0.84, 0, 2, style),
        );
      }
    }
    if (lod < 2) {
      accentParts.push(
        ...buildPortCluster(params.portCount, 0, standH + h * 0.22, coreD * 0.5 + 0.002, coreW * 0.7, 0.009, 0.005, lod, style),
      );
      // Top exhaust fin slats between plates
      const finCount = lod === 0 ? 6 : 2;
      for (let f = 0; f < finCount; f += 1) {
        const fz = -coreD * 0.35 + (f / Math.max(1, finCount - 1)) * (coreD * 0.7);
        accentParts.push(buildBoxPanel(coreW * 0.82, 0.006, 0.004, 0, standH + coreH + 0.001, fz, 0, 2, style));
      }
      if (lod === 0) {
        // Rear HDMI / Power I/O cluster
        accentParts.push(
          ...buildPortCluster(3, 0, standH + h * 0.18, -coreD * 0.5 - 0.002, coreW * 0.7, 0.012, 0.007, 1, style),
        );
      }
    }
    for (const sx of [-1, 1] as const) {
      ledParts.push(
        buildBoxPanel(0.004, h * 0.72, 0.004, sx * (coreW * 0.48), standH + h * 0.52, coreD * 0.5 + 0.001, 0, 2, style),
      );
    }
  } else {
    // Horizontal Decks: slim-horizontal | modern-tower (horizontal) | retro-cartridge | retro-box
    // 4 isolation feet grounded at Y = 0
    if (params.hasStand && standH > 0) {
      const fx = halfW * 0.76;
      const fz = halfD * 0.72;
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          accentParts.push(
            lod < 2 && !isPs1
              ? translateMesh(
                  buildLevelingGlideMesh({
                    radiusMeters: 0.012,
                    heightMeters: standH,
                    lod: 2,
                    style,
                  }),
                  sx * fx,
                  0,
                  sz * fz,
                )
              : buildBoxPanel(0.022, standH, 0.022, sx * fx, standH * 0.5, sz * fz, 0, 2, style),
          );
        }
      }
    }

    if (isRetroCartridge) {
      // Classic 1990s cartridge deck: lower base skirt + stepped upper deck + slotted cartridge + twin port bay
      const baseH = h * 0.52;
      const topH = h - baseH;
      bodyParts.push(
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: w * 0.96,
          depthMeters: d * 0.96,
          thicknessMeters: baseH,
          cornerRadiusMeters: 0.01,
          bevelMeters: bevel * 0.6,
          lod,
          style,
          yBottomMeters: bodyBotY,
        }),
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: w,
          depthMeters: d,
          thicknessMeters: topH,
          cornerRadiusMeters: 0.014,
          bevelMeters: bevel,
          lod,
          style,
          yBottomMeters: bodyBotY + baseH - 0.002,
        }),
      );

      // Seated Game Cartridge rising above top slot
      const cartW = Math.min(w * 0.46, 0.13);
      const cartH = 0.048;
      const cartD = 0.022;
      const cartZ = -halfD * 0.14;
      accentParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            shape: 'rectangle',
            widthMeters: cartW + 0.016,
            depthMeters: cartD + 0.014,
            thicknessMeters: 0.008,
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: bodyBotY + h - 0.002,
          }),
          0,
          0,
          cartZ,
        ),
        translateMesh(
          buildExtrudedPanelMesh({
            shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
            widthMeters: cartW,
            depthMeters: cartD,
            thicknessMeters: cartH,
            cornerRadiusMeters: 0.004,
            bevelMeters: bevel * 0.5,
            lod,
            style,
            yBottomMeters: bodyBotY + h + 0.002,
          }),
          0,
          0,
          cartZ,
        ),
      );
      effectiveTopY = bodyBotY + h + cartH;

      // Cartridge finger grip grooves & label plaque on LOD0
      if (lod === 0) {
        for (let r = 0; r < 3; r += 1) {
          accentParts.push(
            buildBoxPanel(cartW * 0.82, 0.0025, 0.003, 0, bodyBotY + h + cartH - 0.006 - r * 0.005, cartZ + cartD * 0.5 + 0.001, 0, 2, style),
          );
        }
      }

      // Front recessed controller port bay + Power / Reset switches
      accentParts.push(
        buildBoxPanel(w * 0.58, baseH * 0.58, 0.012, 0, bodyBotY + baseH * 0.5, halfD * 0.95, 0, 2, style),
        ...buildPortCluster(params.portCount, 0, bodyBotY + baseH * 0.5, halfD * 0.99, w * 0.48, 0.024, 0.012, lod, style),
      );
      if (lod < 2) {
        // Classic twin Power & Reset slider switches on top deck front
        for (const sx of [-1, 1] as const) {
          accentParts.push(
            buildBoxPanel(0.026, 0.01, 0.018, sx * (w * 0.24), bodyBotY + h + 0.004, halfD * 0.44, 0, 2, style),
          );
        }
      }
      ledParts.push(buildBoxPanel(0.012, 0.004, 0.004, -w * 0.34, bodyBotY + baseH * 0.85, halfD + 0.001, 0, 2, style));
    } else if (isRetroBox) {
      // 2000s chunky retro-box with top X-emboss, optical tray, 4 controller sockets, glowing ring button
      const boxMainH = h * 0.78;
      const boxCapH = h - boxMainH;
      bodyParts.push(
        buildExtrudedPanelMesh({
          shape: 'rectangle',
          widthMeters: w,
          depthMeters: d,
          thicknessMeters: boxMainH,
          bevelMeters: bevel * 0.6,
          lod,
          style,
          yBottomMeters: bodyBotY,
        }),
        buildExtrudedPanelMesh({
          shape: 'rectangle',
          widthMeters: w * 0.96,
          depthMeters: d * 0.96,
          thicknessMeters: boxCapH,
          bevelMeters: bevel,
          lod,
          style,
          yBottomMeters: bodyBotY + boxMainH - 0.002,
        }),
      );

      // Embossed X-ridges on top (LOD0/1)
      if (lod < 2) {
        const diagLen = Math.hypot(w * 0.65, d * 0.65);
        for (const angle of [0.62, -0.62] as const) {
          accentParts.push(
            translateMesh(
              rotateMeshEulerXYZ(buildBoxPanel(diagLen, 0.008, 0.024, 0, 0, 0, 0, 2, style), 0, angle, 0),
              0,
              bodyBotY + h + 0.002,
              0,
            ),
          );
        }
        // Center jewel disc
        accentParts.push(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: bodyBotY + h, radius: 0.026 },
              { y: bodyBotY + h + 0.009, radius: 0.024 },
            ],
            radialSegments: lod === 0 ? 16 : 8,
            capBottom: true,
            capTop: true,
          }),
        );
      }

      // Front optical disc tray + 4 controller ports + glowing front status ring
      accentParts.push(
        buildBoxPanel(w * 0.36, 0.016, 0.006, -w * 0.24, bodyBotY + h * 0.68, halfD + 0.002, 0, 2, style),
        ...buildPortCluster(params.portCount, w * 0.14, bodyBotY + h * 0.3, halfD + 0.002, w * 0.56, 0.024, 0.016, lod, style),
      );
      ledParts.push(
        lod === 0 && !isPs1
          ? translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.012,
                thicknessMeters: 0.004,
                axis: 'z',
                lod: 2,
                style,
              }),
              -w * 0.38,
              bodyBotY + h * 0.34,
              halfD + 0.001,
            )
          : buildBoxPanel(0.022, 0.022, 0.004, -w * 0.38, bodyBotY + h * 0.34, halfD + 0.002, 0, 2, style),
      );
    } else {
      // slim-horizontal OR modern-tower laid horizontally
      const lowerH = h * 0.44;
      const upperH = h - lowerH;
      accentParts.push(
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: w * 0.93,
          depthMeters: d * 0.93,
          thicknessMeters: lowerH + 0.002,
          cornerRadiusMeters: 0.008,
          bevelMeters: bevel * 0.6,
          lod,
          style,
          yBottomMeters: bodyBotY,
        }),
      );
      bodyParts.push(
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: w,
          depthMeters: d,
          thicknessMeters: upperH,
          cornerRadiusMeters: 0.01,
          bevelMeters: bevel,
          lod,
          style,
          yBottomMeters: bodyBotY + lowerH,
        }),
      );

      // Front optical disc slot (hidden on All-Digital editions) + USB ports + status bar
      if (!params.isDigitalEdition) {
        accentParts.push(
          buildBoxPanel(w * 0.38, 0.005, 0.006, -w * 0.2, bodyBotY + lowerH * 0.65, halfD * 0.94, 0, 2, style),
        );
      }
      if (lod < 2) {
        accentParts.push(
          ...buildPortCluster(params.portCount, w * 0.22, bodyBotY + lowerH * 0.6, halfD * 0.94, w * 0.28, 0.012, 0.006, lod, style),
        );
        // Side thermal louvers
        const louverCount = lod === 0 ? 5 : 2;
        for (let l = 0; l < louverCount; l += 1) {
          const lz = -halfD * 0.45 + (l / Math.max(1, louverCount - 1)) * (d * 0.45);
          accentParts.push(
            buildBoxPanel(0.004, 0.005, 0.012, halfW + 0.0005, bodyBotY + lowerH + upperH * 0.5, lz, 0, 2, style),
          );
        }
        if (lod === 0) {
          accentParts.push(
            ...buildPortCluster(3, 0, bodyBotY + lowerH * 0.6, -halfD * 0.94, w * 0.42, 0.014, 0.007, 1, style),
          );
        }
      }
      ledParts.push(
        buildBoxPanel(w * 0.28, 0.004, 0.004, 0, bodyBotY + lowerH + 0.001, halfD + 0.001, 0, 2, style),
      );
    }
  }

  // Optional grounded Companion Gamepad Controller placed neatly in front of console (+Z)
  if (params.hasGamepad) {
    const pad = buildCompanionGamepad(0, halfD + 0.092, lod, style);
    bodyParts.push(pad.bodyMesh);
    accentParts.push(pad.accentMesh);
    if (pad.ledMesh) {
      ledParts.push(pad.ledMesh);
    }
  }

  // V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.005, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.008));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: w + 0.004,
          spanMeters: d + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: Math.min(0.012, h * 0.35),
          cornerRadiusMeters: 0.012,
          orientation: 'xz',
          lod,
          style,
        }),
        0,
        bodyBotY + h * 0.5,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: isTower ? 'vertical' : 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.01,
      slotWidthMeters: 0.004,
      slotDepthMeters: 0.003,
      spacingMeters: 0.005,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripY = bodyBotY + h * 0.48;
    const stripZ = halfD + 0.0015;
    builder.addPart({
      partId: 'atompunk-console-pocket',
      parentId: 'console-body',
      label: 'Atompunk Relay Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-console-lenses',
      parentId: 'console-body',
      label: 'Atompunk Amber Status Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, 0, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0 && !isTower && !isHandheld) {
      const hasSkirt = !isRetroBox;
      accentParts.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: w,
          heightMeters: hasSkirt ? h * 0.48 : h,
          depthMeters: d,
          yBottomMeters: hasSkirt ? bodyBotY + h * 0.5 : bodyBotY,
          bracketLengthMeters: Math.min(0.028, h * 0.45),
          thicknessMeters: 0.0025,
          includeBottom: !hasSkirt,
          includeTop: true,
        }),
      );
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(
        0.015,
        Math.min(0.032, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.025) * 0.88),
      );
      const gearThick = Math.max(
        0.004,
        Math.min(0.01, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.006) * 0.9),
      );
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: gearThick,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, halfW + 0.003, bodyBotY + h * 0.5, 0));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(
        0.015,
        Math.min(0.026, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018) * 0.95),
      );
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.005,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = -halfW * 0.38;
      const gy = bodyBotY + h * 0.52;
      const gz = halfD + 0.002;
      accentParts.push(translateMesh(dial.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-console-gauge-dial',
        parentId: 'console-body',
        label: 'Steampunk Differential Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(dial.dialMesh, gx, gy, gz),
      });
    }

    const edisonBulb = buildEdisonFilamentTubeMesh({
      radiusMeters: 0.005,
      heightMeters: 0.022,
      lod: 1,
      style,
    });
    const bulbX = halfW * 0.45;
    const bulbY = bodyBotY + h - 0.001;
    const bulbZ = -halfD * 0.35;
    accentParts.push(translateMesh(edisonBulb.hardwareMesh, bulbX, bulbY, bulbZ));
    builder.addPart({
      partId: 'steampunk-console-edison-bulb',
      parentId: 'console-body',
      label: 'Steampunk Edison Vacuum Valve',
      materialSlot: 'led',
      material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(edisonBulb.glowMesh, bulbX, bulbY, bulbZ),
    });
  }

  builder.addPart({
    partId: 'console-body',
    parentId: null,
    label: 'Console Outer Shell',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'console-hardware-and-ports',
      parentId: 'console-body',
      label: 'Core Chassis, Stand, Ports & Controls',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'console-status-leds',
      parentId: 'console-body',
      label: 'Power Status & Screen Lighting',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'console-body',
    socketType: 'surface',
    position: [0, bodyBotY + h * 0.5, halfD],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'console-body',
    socketType: 'socket',
    position: [halfW, bodyBotY + h * 0.5, 0],
    normal: [1, 0, 0],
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

  if (!isTower && !isHandheld && !isRetroCartridge) {
    builder.addSupportSurface({
      id: 'top',
      polygon: [
        [-halfW * 0.8, effectiveTopY, -halfD * 0.8],
        [halfW * 0.8, effectiveTopY, -halfD * 0.8],
        [halfW * 0.8, effectiveTopY, halfD * 0.8],
        [-halfW * 0.8, effectiveTopY, halfD * 0.8],
      ],
      normal: [0, 1, 0],
      elevationMeters: effectiveTopY,
    });
    builder.addConnector({
      id: 'top-surface',
      type: 'surface',
      position: [0, effectiveTopY, 0],
      rotation: [0, 0, 0],
      normal: [0, 1, 0],
      compatibleTags: ['controller', 'remote', 'media'],
    });
  }

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['desk', 'shelf', 'tv-stand', 'interior'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
