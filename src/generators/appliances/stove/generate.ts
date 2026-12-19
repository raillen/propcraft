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
  STOVE_DEFAULT_PARAMETERS,
  STOVE_GENERATOR_ID,
  STOVE_GENERATOR_VERSION,
  type StoveParameters,
} from '../../../model/families/appliances/stove';
import {
  buildAnalogDialComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
  buildValveComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildLevelingGlideMesh,
  buildLouverGrilleMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from '../../shared/revolution';
import {
  buildRivetedCornerBracketsMesh,
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

export function generateStoveAsset(
  recipe: AssetRecipe<StoveParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<StoveParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    STOVE_GENERATOR_ID,
    STOVE_GENERATOR_VERSION,
    'body',
  );
  const cooktopSeed = deriveSubSeedInt(
    recipe.seed,
    STOVE_GENERATOR_ID,
    STOVE_GENERATOR_VERSION,
    'cooktop',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    STOVE_GENERATOR_ID,
    STOVE_GENERATOR_VERSION,
    'hardware',
  );

  const isMetalBody = params.bodyMaterial.startsWith('metal-');
  const rawBody: PartMaterialSpec = {
    preset: params.bodyMaterial,
    baseColor: params.bodyColor,
    roughness: params.roughness,
    metalness:
      params.bodyMaterial === 'metal-chrome'
        ? 0.94
        : params.bodyMaterial === 'metal-painted'
          ? 0.25
          : isMetalBody
            ? 0.84
            : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.bodyMaterial === 'metal-iron' && params.wearRatio > 0.35 ? params.wearRatio * 0.22 : 0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const isGlassCooktop = params.cooktopMaterial === 'glass-clear' || params.cooktopType === 'induction';
  const rawCooktop: PartMaterialSpec = {
    preset: isGlassCooktop ? 'glass-clear' : params.cooktopMaterial,
    baseColor: params.cooktopColor,
    roughness: isGlassCooktop ? 0.1 : 0.44,
    metalness: isGlassCooktop ? 0.08 : 0.55,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.8,
    rust: 0,
    colorVariation: params.colorVariation * 0.5,
    finish: isGlassCooktop ? 'gloss' : 'satin',
    grainDirection: 'horizontal',
    tintSeed: cooktopSeed,
  };

  const rawGrate: PartMaterialSpec = {
    preset: 'metal-iron',
    baseColor: '#22252a',
    roughness: 0.68,
    metalness: 0.72,
    textureScale: 1.4,
    wear: Math.max(0.12, params.wearRatio),
    rust: params.wearRatio > 0.45 ? params.wearRatio * 0.25 : 0,
    colorVariation: 0.04,
    finish: 'matte',
    grainDirection: 'horizontal',
    tintSeed: cooktopSeed + 7,
  };

  const rawHardware: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness: params.hardwareMaterial === 'metal-chrome' ? 0.14 : 0.28,
    metalness: 0.92,
    textureScale: 1.0,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: 0.02,
    finish: params.hardwareMaterial === 'metal-chrome' ? 'gloss' : 'satin',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed,
  };

  const rawGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: '#252c34',
    roughness: 0.08,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0.0,
    rust: 0.0,
    colorVariation: 0.0,
    finish: 'gloss',
    opacity: 0.48,
    grainDirection: 'vertical',
    tintSeed: hardwareSeed + 3,
  };

  const interiorMaterial: PartMaterialSpec = {
    preset: 'metal-iron',
    baseColor: '#23272e',
    roughness: 0.58,
    metalness: 0.45,
    textureScale: 1.3,
    wear: Math.max(0.1, params.wearRatio),
    rust: 0,
    colorVariation: 0.04,
    finish: 'matte',
    grainDirection: 'horizontal',
    tintSeed: bodySeed + 11,
  };

  const bodyMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: STOVE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: STOVE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: STOVE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: STOVE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: STOVE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: STOVE_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const cooktopMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'dark-recess', rawCooktop, {
      defaultBaseColor: STOVE_DEFAULT_PARAMETERS.cooktopColor,
      defaultWear: STOVE_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'cooktop'),
    }),
    {
      defaultBaseColor: STOVE_DEFAULT_PARAMETERS.cooktopColor,
      defaultWear: STOVE_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'cooktop') : undefined,
    },
  );

  const grateMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'dark-recess', rawGrate, {
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'grate'),
    }),
    {
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'grate') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: STOVE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: STOVE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: STOVE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: STOVE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const glassMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'alchemical-glass',
    harmonizeRetroFuturistMaterial(designStyle, 'aqua-glass', rawGlass, {
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'glass'),
    }),
    {
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'glass') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  const footH = 0.036;
  const wallT = 0.042;
  const cooktopDeckT = 0.032;
  const consoleH = 0.115;
  const drawerH = params.hasWarmingDrawer ? 0.14 : 0;
  const ovenBottomY = footH + drawerH + 0.014;
  const ovenTopY = h - cooktopDeckT - consoleH;
  const ovenCavityH = Math.max(0.28, ovenTopY - ovenBottomY);
  const ovenInnerW = Math.max(0.36, w - wallT * 2);
  const ovenInnerD = Math.max(0.38, d - wallT - 0.04);

  const bodyParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const grateParts: MeshData[] = [];

  // 1. Leveling feet strictly grounded at Y = 0
  const footInsetX = Math.min(0.065, w * 0.1);
  const footInsetZ = Math.min(0.065, d * 0.12);
  const footCoords: readonly [number, number][] = [
    [-halfW + footInsetX, -halfD + footInsetZ],
    [halfW - footInsetX, -halfD + footInsetZ],
    [-halfW + footInsetX, halfD - footInsetZ],
    [halfW - footInsetX, halfD - footInsetZ],
  ];
  const panelShape = lod === 2 ? 'rectangle' : 'rounded-rectangle';
  const footMesh =
    designStyle === 'steampunk' && lod < 2
      ? buildTurnedVictorianFootMesh({
          topRadiusMeters: 0.024,
          bottomRadiusMeters: 0.018,
          heightMeters: footH + 0.004,
          yBottomMeters: 0,
          lod,
          style,
        })
      : lod === 0 && style !== 'retro-ps1'
        ? buildLevelingGlideMesh({
            radiusMeters: 0.024,
            heightMeters: footH + 0.004,
            lod: 1,
            style,
          })
        : buildRevolutionSurfaceMesh({
            profile:
              lod === 2
                ? [
                    { y: 0, radius: 0.022 },
                    { y: footH + 0.004, radius: 0.016 },
                  ]
                : [
                    { y: 0, radius: 0.022 },
                    { y: footH * 0.4, radius: 0.02 },
                    { y: footH + 0.004, radius: 0.016 },
                  ],
            radialSegments: lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(10, lod, style, 8))),
            capBottom: true,
            capTop: true,
          });
  for (const [fx, fz] of footCoords) {
    grateParts.push(translateMesh(footMesh, fx, 0, fz));
  }

  // 2. Hollow Carcass (left wall, right wall, rear panel, bottom base, upper control console)
  // Stop side & rear walls cleanly at ovenTopY so they sit beneath the full-width upper control console without coplanar Z-fighting.
  const lowerCarcassH = Math.max(0.05, ovenTopY - footH);
  // Side walls
  for (const sx of [-1, 1] as const) {
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: wallT,
          depthMeters: d,
          thicknessMeters: lowerCarcassH,
          shape: 'rectangle',
          bevelMeters: 0.004,
          lod,
          style,
          yBottomMeters: footH,
        }),
        sx * (halfW - wallT * 0.5),
        0,
        0,
      ),
    );
  }
  // Rear panel
  bodyParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: ovenInnerW + 0.004,
        depthMeters: wallT,
        thicknessMeters: lowerCarcassH,
        shape: 'rectangle',
        bevelMeters: 0.003,
        lod,
        style,
        yBottomMeters: footH,
      }),
      0,
      0,
      -halfD + wallT * 0.5,
    ),
  );
  // Base deck & oven floor separator
  bodyParts.push(
    buildExtrudedPanelMesh({
      widthMeters: ovenInnerW + 0.004,
      depthMeters: d - 0.02,
      thicknessMeters: Math.max(0.024, ovenBottomY - footH),
      shape: 'rectangle',
      bevelMeters: 0.003,
      lod,
      style,
      yBottomMeters: footH,
    }),
  );
  // Upper front control console housing (between oven top and cooktop)
  const consoleCenterY = ovenTopY;
  bodyParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: w,
        depthMeters: d,
        thicknessMeters: consoleH,
        shape: panelShape,
        cornerRadiusMeters: designStyle === 'atompunk' ? 0.024 : 0.008,
        bevelMeters: lod === 2 ? 0 : 0.005,
        lod,
        style,
        yBottomMeters: consoleCenterY,
      }),
      0,
      0,
      0,
    ),
  );

  // Optional bottom warming drawer front + handle
  if (params.hasWarmingDrawer) {
    const drawerFaceH = Math.max(0.09, drawerH - 0.016);
    const drawerFaceW = w - 0.036;
    const drawerY = footH + 0.008;
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: drawerFaceW,
          depthMeters: 0.024,
          thicknessMeters: drawerFaceH,
          shape: panelShape,
          cornerRadiusMeters: 0.006,
          bevelMeters: lod === 2 ? 0 : 0.004,
          lod,
          style,
          yBottomMeters: drawerY,
        }),
        0,
        0,
        halfD + 0.004,
      ),
    );
    const drawerHandleW = drawerFaceW * 0.52;
    const drawerHandleY = drawerY + drawerFaceH * 0.65;
    const isRoundHandle = lod < 2;
    hardwareParts.push(
      buildStrutMesh({
        start: [-drawerHandleW * 0.5, drawerHandleY, halfD + 0.038],
        end: [drawerHandleW * 0.5, drawerHandleY, halfD + 0.038],
        widthMeters: 0.014,
        isRound: isRoundHandle,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
      buildStrutMesh({
        start: [-drawerHandleW * 0.44, drawerHandleY, halfD + 0.014],
        end: [-drawerHandleW * 0.44, drawerHandleY, halfD + 0.038],
        widthMeters: 0.012,
        isRound: isRoundHandle,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [drawerHandleW * 0.44, drawerHandleY, halfD + 0.014],
        end: [drawerHandleW * 0.44, drawerHandleY, halfD + 0.038],
        widthMeters: 0.012,
        isRound: isRoundHandle,
        lod: 2,
        style,
      }),
    );
  }

  // Optional rear backsplash (standard, low island vent trim, or pro high warming shelf) rising above heightMeters at -Z
  const bsMode = params.backsplashMode ?? 'standard';
  if (params.hasBacksplash) {
    if (bsMode === 'island-trim') {
      const trimH = 0.045;
      const bsD = 0.08;
      bodyParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: w,
            depthMeters: bsD,
            thicknessMeters: trimH,
            shape: panelShape,
            cornerRadiusMeters: designStyle === 'atompunk' ? 0.016 : 0.006,
            bevelMeters: lod === 2 ? 0 : 0.004,
            lod,
            style,
            yBottomMeters: h - 0.004,
          }),
          0,
          0,
          -halfD + bsD * 0.5,
        ),
      );
      if (lod === 0 && style !== 'retro-ps1') {
        grateParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildLouverGrilleMesh({
                widthMeters: Math.max(0.24, w - 0.14),
                heightMeters: 0.036,
                depthMeters: 0.008,
                slatCount: 4,
                horizontal: true,
                lod: 2,
                style,
              }),
              -Math.PI * 0.5,
              0,
              0,
            ),
            0,
            h + trimH - 0.002,
            -halfD + bsD * 0.5,
          ),
        );
      } else if (lod < 2) {
        const slotCount = 4;
        const slotW = (w - 0.14) / slotCount - 0.014;
        for (let i = 0; i < slotCount; i += 1) {
          const sx = -w * 0.5 + 0.08 + ((w - 0.16) * (i + 0.5)) / slotCount;
          grateParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: Math.max(0.04, slotW),
                depthMeters: 0.026,
                thicknessMeters: 0.006,
                shape: 'rectangle',
                bevelMeters: 0,
                lod: 2,
                style,
                yBottomMeters: h + trimH - 0.005,
              }),
              sx,
              0,
              -halfD + bsD * 0.5,
            ),
          );
        }
      }
    } else if (bsMode === 'pro-high-shelf') {
      const bsH = Math.max(0.26, params.backsplashHeightMeters + 0.12);
      const bsD = 0.068;
      const shelfD = Math.min(0.24, d * 0.34);
      const shelfT = 0.022;
      bodyParts.push(
        // Tall stainless riser panel
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: w,
            depthMeters: bsD,
            thicknessMeters: bsH,
            shape: panelShape,
            cornerRadiusMeters: designStyle === 'atompunk' ? 0.02 : 0.006,
            bevelMeters: lod === 2 ? 0 : 0.005,
            lod,
            style,
            yBottomMeters: h - 0.004,
          }),
          0,
          0,
          -halfD + bsD * 0.5,
        ),
        // Cantilevered upper warming shelf
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: w,
            depthMeters: shelfD,
            thicknessMeters: shelfT,
            shape: panelShape,
            cornerRadiusMeters: 0.006,
            bevelMeters: lod === 2 ? 0 : 0.004,
            lod,
            style,
            yBottomMeters: h + bsH - shelfT,
          }),
          0,
          0,
          -halfD + shelfD * 0.5,
        ),
      );
      if (lod < 2) {
        // Side gusset brackets supporting the warming shelf + lower timer strip
        for (const sx of [-1, 1] as const) {
          bodyParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: 0.024,
                depthMeters: shelfD - 0.02,
                thicknessMeters: 0.065,
                shape: 'rectangle',
                bevelMeters: 0.002,
                lod: 2,
                style,
                yBottomMeters: h + bsH - shelfT - 0.065,
              }),
              sx * (halfW - 0.024),
              0,
              -halfD + (shelfD - 0.02) * 0.5 + 0.01,
            ),
          );
        }
        const clockW = Math.min(0.22, w * 0.3);
        const clockH = 0.052;
        grateParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: clockW,
              depthMeters: 0.012,
              thicknessMeters: clockH,
              shape: 'rounded-rectangle',
              cornerRadiusMeters: 0.006,
              bevelMeters: 0.002,
              lod,
              style,
              yBottomMeters: h + bsH * 0.28,
            }),
            0,
            0,
            -halfD + bsD + 0.004,
          ),
        );
      }
    } else {
      const bsH = params.backsplashHeightMeters;
      const bsD = 0.075;
      bodyParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: w,
            depthMeters: bsD,
            thicknessMeters: bsH,
            shape: panelShape,
            cornerRadiusMeters: designStyle === 'atompunk' ? 0.02 : 0.008,
            bevelMeters: lod === 2 ? 0 : 0.006,
            lod,
            style,
            yBottomMeters: h - 0.004,
          }),
          0,
          0,
          -halfD + bsD * 0.5,
        ),
      );
      // Integrated digital/analog clock faceplate centered on backsplash (LOD0/1)
      if (lod < 2) {
        const clockW = Math.min(0.22, w * 0.32);
        const clockH = Math.min(0.06, bsH * 0.45);
        grateParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: clockW,
              depthMeters: 0.012,
              thicknessMeters: clockH,
              shape: 'rounded-rectangle',
              cornerRadiusMeters: 0.006,
              bevelMeters: 0.002,
              lod,
              style,
              yBottomMeters: h + bsH * 0.35,
            }),
            0,
            0,
            -halfD + bsD + 0.004,
          ),
        );
      }
    }
  }

  builder.addPart({
    partId: 'stove-body',
    parentId: null,
    label: 'Stove Cabinet & Console',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(bodyParts),
    pivot: [0, 0, 0],
  });

  // 3. Real Oven Interior Cavity + Wire Rack (visible through window & when door opens)
  const interiorParts: MeshData[] = [
    // Oven cavity floor liner
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: ovenInnerW - 0.006,
        depthMeters: ovenInnerD,
        thicknessMeters: 0.012,
        shape: 'rectangle',
        bevelMeters: 0,
        lod: 2,
        style,
        yBottomMeters: ovenBottomY,
      }),
      0,
      0,
      -0.01,
    ),
    // Oven cavity back liner
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: ovenInnerW - 0.006,
        depthMeters: 0.012,
        thicknessMeters: ovenCavityH,
        shape: 'rectangle',
        bevelMeters: 0,
        lod: 2,
        style,
        yBottomMeters: ovenBottomY,
      }),
      0,
      0,
      -halfD + wallT + 0.01,
    ),
  ];

  // Wire rack(s) inside the oven cavity (primary lower rack + secondary upper rack when tall enough)
  const rackY = ovenBottomY + ovenCavityH * 0.4;
  const rackW = ovenInnerW - 0.03;
  const rackD = ovenInnerD - 0.05;
  const rackZCenter = -0.01;
  const buildWireRack = (ry: number, wires: number): void => {
    if (lod === 2) {
      hardwareParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: rackW,
            depthMeters: rackD,
            thicknessMeters: 0.008,
            shape: 'rectangle',
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: ry - 0.004,
          }),
          0,
          0,
          rackZCenter,
        ),
      );
      return;
    }
    hardwareParts.push(
      buildStrutMesh({
        start: [-rackW * 0.5, ry, rackZCenter - rackD * 0.5],
        end: [rackW * 0.5, ry, rackZCenter - rackD * 0.5],
        widthMeters: 0.006,
        isRound: true,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [-rackW * 0.5, ry, rackZCenter + rackD * 0.5],
        end: [rackW * 0.5, ry, rackZCenter + rackD * 0.5],
        widthMeters: 0.006,
        isRound: true,
        lod: 2,
        style,
      }),
    );
    for (let i = 0; i < wires; i += 1) {
      const wx = -rackW * 0.5 + (i / Math.max(1, wires - 1)) * rackW;
      hardwareParts.push(
        buildStrutMesh({
          start: [wx, ry, rackZCenter - rackD * 0.5],
          end: [wx, ry, rackZCenter + rackD * 0.5],
          widthMeters: 0.004,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }
  };
  buildWireRack(rackY, lod === 1 ? 6 : 10);
  if (ovenCavityH >= 0.36 && lod < 2) {
    buildWireRack(ovenBottomY + ovenCavityH * 0.72, lod === 1 ? 5 : 8);
  }

  builder.addPart({
    partId: 'oven-interior',
    parentId: 'stove-body',
    label: 'Oven Interior Cavity',
    materialSlot: 'interior',
    material: interiorMaterial,
    mesh: mergeMeshes(interiorParts),
  });

  // 4. Articulated Oven Door (hinged at bottom edge [0, ovenBottomY, halfD])
  const doorW = w - 0.032;
  const doorH = ovenCavityH - 0.012;
  const doorT = 0.032;
  const doorAngleRad = degreesToRadians(params.ovenDoorAngleDegrees);
  const doorHingePos: VectorTuple = [0, ovenBottomY + 0.006, halfD];

  const localDoorParts: MeshData[] = [];
  let localGlassPane: MeshData | null = null;
  if (params.hasOvenWindow) {
    const frameTopH = doorH * 0.22;
    const frameBotH = doorH * 0.2;
    const frameSideW = Math.max(0.075, doorW * 0.14);
    const winW = Math.max(0.18, doorW - frameSideW * 2);
    const winH = Math.max(0.12, doorH - frameTopH - frameBotH);

    // Bottom rail, top rail, left & right stiles in local door frame (y in [0, doorH], z in [0, doorT])
    localDoorParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: doorW,
          depthMeters: doorT,
          thicknessMeters: frameBotH,
          shape: panelShape,
          cornerRadiusMeters: 0.006,
          bevelMeters: lod === 2 ? 0 : 0.004,
          lod,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        doorT * 0.5,
      ),
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: doorW,
          depthMeters: doorT,
          thicknessMeters: frameTopH,
          shape: panelShape,
          cornerRadiusMeters: 0.006,
          bevelMeters: lod === 2 ? 0 : 0.004,
          lod,
          style,
          yBottomMeters: doorH - frameTopH,
        }),
        0,
        0,
        doorT * 0.5,
      ),
    );
    for (const sx of [-1, 1] as const) {
      localDoorParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: frameSideW,
            depthMeters: doorT,
            thicknessMeters: winH + 0.006,
            shape: 'rectangle',
            bevelMeters: 0.003,
            lod,
            style,
            yBottomMeters: frameBotH - 0.003,
          }),
          sx * (doorW * 0.5 - frameSideW * 0.5),
          0,
          doorT * 0.5,
        ),
      );
    }

    localGlassPane = translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: winW + 0.006,
        depthMeters: 0.008,
        thicknessMeters: winH + 0.006,
        shape: 'rectangle',
        bevelMeters: 0,
        lod: 2,
        style,
        yBottomMeters: frameBotH - 0.003,
      }),
      0,
      0,
      doorT * 0.5,
    );
  } else {
    localDoorParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: doorW,
          depthMeters: doorT,
          thicknessMeters: doorH,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.008,
          bevelMeters: 0.005,
          lod,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        doorT * 0.5,
      ),
    );
  }

  // Tubular oven door pull handle in local door coordinates
  const handleW = doorW * 0.78;
  const handleY = doorH - 0.042;
  const handleZ = doorT + 0.036;
  const isRoundDoorHandle = lod < 2;
  const localHandleParts: MeshData[] = [
    buildStrutMesh({
      start: [-handleW * 0.5, handleY, handleZ],
      end: [handleW * 0.5, handleY, handleZ],
      widthMeters: 0.018,
      isRound: isRoundDoorHandle,
      lod: lod === 0 ? 1 : lod,
      style,
    }),
    buildStrutMesh({
      start: [-handleW * 0.44, handleY, doorT - 0.004],
      end: [-handleW * 0.44, handleY, handleZ],
      widthMeters: 0.014,
      isRound: isRoundDoorHandle,
      lod: 2,
      style,
    }),
    buildStrutMesh({
      start: [handleW * 0.44, handleY, doorT - 0.004],
      end: [handleW * 0.44, handleY, handleZ],
      widthMeters: 0.014,
      isRound: isRoundDoorHandle,
      lod: 2,
      style,
    }),
  ];

  const transformDoor = (m: MeshData): MeshData =>
    translateMesh(
      rotateMeshEulerXYZ(m, doorAngleRad, 0, 0),
      doorHingePos[0],
      doorHingePos[1],
      doorHingePos[2],
    );

  builder.addPart({
    partId: 'oven-door',
    parentId: 'stove-body',
    label: 'Articulated Oven Door',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: transformDoor(mergeMeshes(localDoorParts)),
    pivot: doorHingePos,
  });

  builder.addPart({
    partId: 'oven-door-handle',
    parentId: 'oven-door',
    label: 'Oven Door Handle',
    materialSlot: 'hardware',
    material: hardwareMaterial,
    mesh: transformDoor(mergeMeshes(localHandleParts)),
    pivot: doorHingePos,
  });

  if (localGlassPane) {
    builder.addPart({
      partId: 'oven-door-glass',
      parentId: 'oven-door',
      label: 'Oven Door Glass Window',
      materialSlot: 'glass',
      material: glassMaterial,
      mesh: transformDoor(localGlassPane),
      pivot: doorHingePos,
    });
  }

  // 5. Front Control Console Knobs (burners + oven thermostat)
  const knobCount = params.burnerCount + 1;
  const knobSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 8)));
  const knobProfile =
    lod === 2
      ? [
          { y: 0, radius: 0.02 },
          { y: 0.024, radius: 0.016 },
        ]
      : [
          { y: 0, radius: 0.022 },
          { y: 0.006, radius: 0.022 },
          { y: 0.008, radius: 0.016 },
          { y: 0.024, radius: 0.018 },
          { y: 0.028, radius: 0.015 },
        ];
  const knobRaw =
    lod === 0 && style !== 'retro-ps1'
      ? buildTurnedKnobMesh({
          radiusMeters: 0.021,
          lengthMeters: 0.027,
          axis: 'z',
          fluted: true,
          lod: 1,
          style,
        })
      : rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: knobProfile,
            radialSegments: knobSegs,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        );
  const knobBezelRaw =
    lod === 0
      ? rotateMeshEulerXYZ(
          buildTubularRingMesh({
            yCenterMeters: 0,
            majorRadiusMeters: 0.025,
            tubeRadiusMeters: 0.0028,
            radialSegments: 10,
            tubeSegments: 4,
          }),
          Math.PI * 0.5,
          0,
          0,
        )
      : null;
  const knobSpan = w - 0.14;
  const knobY = consoleCenterY + consoleH * 0.5;
  for (let i = 0; i < knobCount; i += 1) {
    const kx =
      knobCount === 1 ? 0 : -knobSpan * 0.5 + (i / (knobCount - 1)) * knobSpan;
    hardwareParts.push(translateMesh(knobRaw, kx, knobY, halfD));
    if (knobBezelRaw) {
      grateParts.push(translateMesh(knobBezelRaw, kx, knobY, halfD + 0.002));
    }
  }

  // 6. Cooktop Deck & Heating Zones (4, 5, or 6 burners; supports gas, electric-coil, induction, and hybrid)
  const cooktopY = h - cooktopDeckT;
  const cooktopMesh = buildExtrudedPanelMesh({
    widthMeters: w + 0.004,
    depthMeters: d + 0.004,
    thicknessMeters: cooktopDeckT,
    shape: panelShape,
    cornerRadiusMeters: designStyle === 'atompunk' ? 0.024 : 0.008,
    bevelMeters: lod === 2 ? 0 : 0.004,
    lod,
    style,
    yBottomMeters: cooktopY,
  });

  builder.addPart({
    partId: 'stove-cooktop',
    parentId: 'stove-body',
    label: 'Stove Cooktop Deck',
    materialSlot: 'cooktop',
    material: cooktopMaterial,
    mesh: cooktopMesh,
  });

  const usableTopW = w - 0.14;
  const usableTopD = d - (params.hasBacksplash ? 0.14 : 0.1) - 0.08;
  const topCenterZ = params.hasBacksplash ? 0.025 : 0;

  if (params.cooktopType === 'hybrid') {
    const indPanelW = Math.max(0.24, w * 0.5 - 0.018);
    const indPanelD = Math.max(0.32, d - (params.hasBacksplash ? 0.11 : 0.04));
    const indPanelMesh = translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: indPanelW,
        depthMeters: indPanelD,
        thicknessMeters: 0.007,
        shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
        cornerRadiusMeters: 0.006,
        bevelMeters: lod === 2 ? 0 : 0.002,
        lod,
        style,
        yBottomMeters: h - 0.003,
      }),
      w * 0.25 - 0.004,
      0,
      topCenterZ,
    );
    builder.addPart({
      partId: 'stove-induction-zone',
      parentId: 'stove-cooktop',
      label: 'Hybrid Right Induction Glass Panel',
      materialSlot: 'cooktop',
      material: {
        preset: 'glass-clear',
        baseColor: '#13171d',
        roughness: 0.08,
        metalness: 0.12,
        textureScale: params.textureScale,
        wear: 0,
        rust: 0,
        colorVariation: 0,
        finish: 'gloss',
        opacity: 1,
        grainDirection: 'horizontal',
        tintSeed: cooktopSeed + 19,
      },
      mesh: indPanelMesh,
    });
  }

  // Compute burner (x, z, radius) coordinates cleanly within usable cooktop footprint
  const burners: { x: number; z: number; r: number }[] = [];

  if (params.burnerCount === 6) {
    const cols = [-usableTopW * 0.36, 0, usableTopW * 0.36];
    const rows = [topCenterZ - usableTopD * 0.27, topCenterZ + usableTopD * 0.27];
    const baseR = Math.min(0.068, usableTopW * 0.115, usableTopD * 0.19);
    for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
      const bz = rows[rIdx];
      if (bz === undefined) continue;
      for (let cIdx = 0; cIdx < cols.length; cIdx += 1) {
        const bx = cols[cIdx];
        if (bx === undefined) continue;
        const scale = cIdx === 1 && rIdx === 1 ? 1.12 : rIdx === 0 && cIdx === 0 ? 0.86 : 1.0;
        burners.push({ x: bx, z: bz, r: baseR * scale });
      }
    }
  } else {
    const cols = [-usableTopW * 0.3, usableTopW * 0.3];
    const rows = [topCenterZ - usableTopD * 0.27, topCenterZ + usableTopD * 0.27];
    const baseR = Math.min(0.072, usableTopW * 0.14, usableTopD * 0.19);
    for (let rIdx = 0; rIdx < rows.length; rIdx += 1) {
      const bz = rows[rIdx];
      if (bz === undefined) continue;
      for (let cIdx = 0; cIdx < cols.length; cIdx += 1) {
        const bx = cols[cIdx];
        if (bx === undefined) continue;
        const scale = rIdx === 1 && cIdx === 1 ? 1.12 : rIdx === 0 && cIdx === 0 ? 0.85 : 1.0;
        burners.push({ x: bx, z: bz, r: baseR * scale });
      }
    }
    if (params.burnerCount === 5) {
      burners.push({ x: 0, z: topCenterZ, r: baseR * 1.18 });
    }
  }

  const burnerSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));

  // Continuous cast-iron modular perimeter frames for gas zones when grateStyle === 'continuous'
  const isContinuousGrates =
    (params.cooktopType === 'gas' || params.cooktopType === 'hybrid') &&
    params.grateStyle === 'continuous' &&
    lod < 2;
  if (isContinuousGrates) {
    const frameY = h + 0.017;
    const frameHalfD = usableTopD * 0.44;
    const zMin = topCenterZ - frameHalfD;
    const zMax = topCenterZ + frameHalfD;
    const barW = 0.011;
    const frameZones: readonly [number, number][] =
      params.cooktopType === 'hybrid'
        ? [[-usableTopW * 0.48, -0.025]]
        : params.burnerCount === 6
          ? [
              [-usableTopW * 0.5, -usableTopW * 0.18],
              [-usableTopW * 0.15, usableTopW * 0.15],
              [usableTopW * 0.18, usableTopW * 0.5],
            ]
          : [
              [-usableTopW * 0.48, -0.02],
              [0.02, usableTopW * 0.48],
            ];
    for (const [fxMin, fxMax] of frameZones) {
      const fCx = (fxMin + fxMax) * 0.5;
      grateParts.push(
        buildStrutMesh({ start: [fxMin, frameY, zMin], end: [fxMax, frameY, zMin], widthMeters: barW, isRound: false, lod: 2, style }),
        buildStrutMesh({ start: [fxMin, frameY, zMax], end: [fxMax, frameY, zMax], widthMeters: barW, isRound: false, lod: 2, style }),
        buildStrutMesh({ start: [fxMin, frameY, zMin], end: [fxMin, frameY, zMax], widthMeters: barW, isRound: false, lod: 2, style }),
        buildStrutMesh({ start: [fxMax, frameY, zMin], end: [fxMax, frameY, zMax], widthMeters: barW, isRound: false, lod: 2, style }),
        buildStrutMesh({ start: [fCx, frameY, zMin], end: [fCx, frameY, zMax], widthMeters: 0.008, isRound: false, lod: 2, style }),
      );
    }
  }

  for (const b of burners) {
    const zoneMode =
      params.cooktopType === 'hybrid' ? (b.x < 0 ? 'gas' : 'induction') : params.cooktopType;
    if (zoneMode === 'gas') {
      const grateSpan = b.r * 1.48;
      const grateY = h + 0.016;
      const barW = 0.009;
      if (lod === 2) {
        // Low-poly hexagonal burner cap + 2 crossed grate bars for LOD2 budget
        grateParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: b.r * 0.72 },
                { y: 0.016, radius: b.r * 0.65 },
              ],
              radialSegments: 6,
              capBottom: true,
              capTop: true,
            }),
            b.x,
            h,
            b.z,
          ),
          buildStrutMesh({
            start: [b.x - grateSpan, grateY, b.z],
            end: [b.x + grateSpan, grateY, b.z],
            widthMeters: barW,
            isRound: false,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [b.x, grateY, b.z - grateSpan],
            end: [b.x, grateY, b.z + grateSpan],
            widthMeters: barW,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      } else {
        // Gas burner crown + dark matte burner cap
        hardwareParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: b.r * 0.65 },
                { y: 0.008, radius: b.r * 0.68 },
                { y: 0.012, radius: b.r * 0.56 },
              ],
              radialSegments: burnerSegs,
              capBottom: true,
              capTop: true,
            }),
            b.x,
            h,
            b.z,
          ),
        );
        grateParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0.011, radius: b.r * 0.72 },
                { y: 0.017, radius: b.r * 0.66 },
              ],
              radialSegments: burnerSegs,
              capBottom: true,
              capTop: true,
            }),
            b.x,
            h,
            b.z,
          ),
          buildStrutMesh({
            start: [b.x - grateSpan, grateY, b.z],
            end: [b.x - b.r * 0.62, grateY, b.z],
            widthMeters: barW,
            isRound: false,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [b.x + b.r * 0.62, grateY, b.z],
            end: [b.x + grateSpan, grateY, b.z],
            widthMeters: barW,
            isRound: false,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [b.x, grateY, b.z - grateSpan],
            end: [b.x, grateY, b.z - b.r * 0.62],
            widthMeters: barW,
            isRound: false,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [b.x, grateY, b.z + b.r * 0.62],
            end: [b.x, grateY, b.z + grateSpan],
            widthMeters: barW,
            isRound: false,
            lod: 2,
            style,
          }),
        );
        if (lod === 0 && !isContinuousGrates) {
          grateParts.push(
            translateMesh(
              buildTubularRingMesh({
                yCenterMeters: h + 0.012,
                majorRadiusMeters: grateSpan * 0.92,
                tubeRadiusMeters: 0.0055,
                radialSegments: burnerSegs,
                tubeSegments: 5,
              }),
              b.x,
              0,
              b.z,
            ),
          );
        }
      }
    } else if (zoneMode === 'electric-coil') {
      if (lod === 2) {
        grateParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: b.r * 0.95 },
                { y: 0.01, radius: b.r * 0.9 },
              ],
              radialSegments: 6,
              capBottom: true,
              capTop: true,
            }),
            b.x,
            h,
            b.z,
          ),
        );
      } else {
        for (const frac of [0.45, 0.72, 0.98]) {
          grateParts.push(
            translateMesh(
              buildTubularRingMesh({
                yCenterMeters: h + 0.007,
                majorRadiusMeters: b.r * frac,
                tubeRadiusMeters: 0.0045,
                radialSegments: burnerSegs,
                tubeSegments: 5,
              }),
              b.x,
              0,
              b.z,
            ),
          );
        }
      }
    } else {
      // Smooth flush induction glass zone marking ring
      const indRingY = params.cooktopType === 'hybrid' ? h + 0.005 : h + 0.0015;
      hardwareParts.push(
        translateMesh(
          buildTubularRingMesh({
            yCenterMeters: indRingY,
            majorRadiusMeters: b.r * 0.92,
            tubeRadiusMeters: 0.0022,
            radialSegments: burnerSegs,
            tubeSegments: lod === 2 ? 3 : 4,
          }),
          b.x,
          0,
          b.z,
        ),
      );
    }
  }

  builder.addPart({
    partId: 'stove-grates',
    parentId: 'stove-cooktop',
    label: 'Burner Grates & Feet',
    materialSlot: 'grate',
    material: grateMaterial,
    mesh: mergeMeshes(grateParts),
  });

  // 7. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(
    recipe,
    'perimeter-trim',
    designStyle === 'atompunk',
  );
  const lightsEnabled = isComponentInstanceEnabled(
    recipe,
    'status-lights',
    designStyle === 'atompunk',
  );
  if (designStyle === 'atompunk' && lod < 2) {
    if (trimEnabled) {
      const trimW = readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.014);
      const trimD = readComponentParamNumber(recipe, 'perimeter-trim', 'depthMeters', 0.01);
      const profileRaw = readComponentParamString(recipe, 'perimeter-trim', 'profile', 'rounded');
      const profile = profileRaw === 'flat' || profileRaw === 'beveled' ? profileRaw : 'rounded';
      const inset = trimW * 0.9;
      const bezel = buildPerimeterTrimComponent({
        widthMeters: Math.max(0.2, w - inset * 2),
        spanMeters: Math.max(0.2, h - footH - inset * 2),
        trimThicknessMeters: trimW,
        trimDepthMeters: trimD,
        cornerRadiusMeters: 0.022,
        orientation: 'xy',
        profile,
        lod,
        style,
      });
      hardwareParts.push(translateMesh(bezel, 0, footH + (h - footH) * 0.5, halfD - 0.002));
    }
    if (lightsEnabled) {
      const cluster = buildLightStripComponent({
        orientation: 'horizontal',
        slotCount: 3,
        slotLengthMeters: 0.036,
        slotWidthMeters: 0.008,
        slotDepthMeters: 0.008,
        spacingMeters: 0.018,
        withChromeSurround: false,
        lod: 1,
        style,
      });
      const lightY = params.hasBacksplash
        ? h + params.backsplashHeightMeters * 0.52
        : consoleCenterY + consoleH * 0.78;
      const lightZ = params.hasBacksplash ? -halfD + 0.078 : halfD + 0.002;
      builder.addPart({
        partId: 'atompunk-stove-pocket',
        parentId: 'stove-body',
        label: 'Atompunk Status Pocket',
        materialSlot: 'grate',
        material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
        mesh: translateMesh(cluster.darkPocketMesh, 0, lightY, lightZ),
      });
      builder.addPart({
        partId: 'atompunk-stove-lights',
        parentId: 'stove-body',
        label: 'Atompunk Amber Indicators',
        materialSlot: 'glass',
        material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
        mesh: translateMesh(cluster.glowLensMesh, 0, lightY, lightZ),
      });
    }
  }

  // Steampunk: Riveted brass brackets + pressure gauge + side copper steam conduit + valve wheel
  const gaugeEnabled = isComponentInstanceEnabled(
    recipe,
    'pressure-gauge',
    designStyle === 'steampunk',
  );
  const valveEnabled = isComponentInstanceEnabled(
    recipe,
    'steam-valve',
    designStyle === 'steampunk',
  );
  const conduitEnabled = isComponentInstanceEnabled(
    recipe,
    'steam-conduit',
    designStyle === 'steampunk',
  );
  if (designStyle === 'steampunk' && lod < 2) {
    hardwareParts.push(
      buildRivetedCornerBracketsMesh({
        widthMeters: w,
        heightMeters: h - footH - cooktopDeckT,
        depthMeters: d,
        yBottomMeters: footH,
        bracketLengthMeters: 0.075,
        thicknessMeters: 0.006,
      }),
    );

    if (gaugeEnabled) {
      const dialR = Math.max(
        0.022,
        Math.min(0.055, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.036)),
      );
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.016,
        includeStem: false,
        lod,
        style,
      });
      const gx = halfW - 0.085;
      const gy = params.hasBacksplash
        ? h + params.backsplashHeightMeters * 0.55
        : consoleCenterY + consoleH * 0.5;
      const gz = params.hasBacksplash ? -halfD + 0.075 : halfD + 0.002;
      hardwareParts.push(translateMesh(gauge.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-stove-gauge-dial',
        parentId: 'stove-body',
        label: 'Victorian Boiler Pressure Dial',
        materialSlot: 'glass',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(gauge.dialMesh, gx, gy, gz),
      });
    }

    if (conduitEnabled) {
      const pipeR = Math.max(
        0.008,
        Math.min(0.022, readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.014)),
      );
      const sideX = halfW + Math.max(0.036, pipeR * 2.6);
      const pipeZ = -halfD * 0.25;
      const conduitMesh = buildTubeComponent({
        points: [
          [halfW - 0.004, footH + 0.14, pipeZ],
          [sideX, footH + 0.14, pipeZ],
          [sideX, h - 0.16, pipeZ],
          [halfW - 0.004, h - 0.16, pipeZ],
        ],
        pipeRadiusMeters: pipeR,
        addEndCollars: false,
        lod,
        style,
      });
      builder.addPart({
        partId: 'steampunk-steam-conduit',
        parentId: 'stove-body',
        label: 'Copper Steam Manifold',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('burnished-copper', { tintSeed: hardwareSeed + 5 }),
        mesh: conduitMesh,
      });
    }

    if (valveEnabled) {
      const wheelR = Math.max(
        0.032,
        Math.min(0.075, readComponentParamNumber(recipe, 'steam-valve', 'wheelRadiusMeters', 0.052)),
      );
      const spokes = Math.round(readComponentParamNumber(recipe, 'steam-valve', 'spokeCount', 4));
      const valveMesh = buildValveComponent({
        radiusMeters: wheelR,
        spokeCount: spokes,
        orientation: 'yz',
        lod,
        style,
      });
      builder.addPart({
        partId: 'steampunk-steam-valve',
        parentId: 'stove-body',
        label: 'Boiler Control Handwheel',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('valve-crimson', { tintSeed: hardwareSeed + 9 }),
        mesh: translateMesh(valveMesh, halfW + 0.034, h * 0.55, 0),
      });
    }
  }

  builder.addPart({
    partId: 'stove-hardware',
    parentId: 'stove-body',
    label: 'Control Knobs & Hardware',
    materialSlot: 'hardware',
    material: hardwareMaterial,
    mesh: mergeMeshes(hardwareParts),
  });

  // 8. Internal Sockets, Support Surfaces & Connectors
  builder.addInternalSocket({
    id: 'front-face',
    ownerPartId: 'stove-body',
    socketType: 'edge',
    position: [0, h * 0.5, halfD],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank-right',
    ownerPartId: 'stove-body',
    socketType: 'surface',
    position: [halfW, h * 0.55, 0],
    normal: [1, 0, 0],
    compatibleTags: ['tube', 'valve'],
    isRequired: false,
  });

  const topSupportY = params.cooktopType === 'gas' ? h + 0.02 : h + 0.004;
  builder.addSupportSurface({
    id: 'cooktop',
    polygon: [
      [-halfW + 0.04, topSupportY, -halfD + 0.08],
      [halfW - 0.04, topSupportY, -halfD + 0.08],
      [halfW - 0.04, topSupportY, halfD - 0.04],
      [-halfW + 0.04, topSupportY, halfD - 0.04],
    ],
    normal: [0, 1, 0],
    elevationMeters: topSupportY,
  });

  builder.addSupportSurface({
    id: 'oven-rack',
    polygon: [
      [-rackW * 0.48, rackY + 0.004, rackZCenter - rackD * 0.46],
      [rackW * 0.48, rackY + 0.004, rackZCenter - rackD * 0.46],
      [rackW * 0.48, rackY + 0.004, rackZCenter + rackD * 0.46],
      [-rackW * 0.48, rackY + 0.004, rackZCenter + rackD * 0.46],
    ],
    normal: [0, 1, 0],
    elevationMeters: rackY + 0.004,
  });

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
    position: [0, h * 0.5, -halfD],
    rotation: [0, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['wall', 'kitchen-wall'],
  });
  builder.addConnector({
    id: 'range-hood-alignment',
    type: 'socket',
    position: [
      0,
      params.hasBacksplash && bsMode === 'pro-high-shelf' ? h + 0.85 : h + 0.72,
      0,
    ],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['range-hood', 'exhaust'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
