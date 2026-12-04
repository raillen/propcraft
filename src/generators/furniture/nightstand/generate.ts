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
  NIGHTSTAND_DEFAULT_PARAMETERS,
  NIGHTSTAND_GENERATOR_ID,
  NIGHTSTAND_GENERATOR_VERSION,
  type NightstandParameters,
} from '../../../model/families/furniture/nightstand';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
  buildTaperedPostMesh,
} from '../../shared/panel';
import {
  buildTaperedChromeConeFootMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

export function generateNightstandAsset(
  recipe: AssetRecipe<NightstandParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<NightstandParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const lod = recipe.lod;

  const bodySeed = deriveSubSeedInt(recipe.seed, NIGHTSTAND_GENERATOR_ID, NIGHTSTAND_GENERATOR_VERSION, 'body');
  const topSeed = deriveSubSeedInt(recipe.seed, NIGHTSTAND_GENERATOR_ID, NIGHTSTAND_GENERATOR_VERSION, 'top');
  const hwSeed = deriveSubSeedInt(recipe.seed, NIGHTSTAND_GENERATOR_ID, NIGHTSTAND_GENERATOR_VERSION, 'hardware');

  const rawBody: PartMaterialSpec = {
    preset: params.bodyMaterial,
    baseColor: params.bodyColor,
    roughness: params.roughness,
    metalness: params.bodyMaterial.startsWith('metal-') ? 0.78 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.bodyMaterial.startsWith('metal-') ? params.wearRatio * 0.25 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawTop: PartMaterialSpec = {
    preset: params.topMaterial,
    baseColor: params.topColor,
    roughness: params.topMaterial === 'stone-marble' ? Math.min(0.24, params.roughness) : params.roughness,
    metalness: 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.7,
    rust: 0.0,
    colorVariation: params.colorVariation,
    finish: params.topMaterial === 'stone-marble' ? 'gloss' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: topSeed,
  };

  const rawHardware: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness: params.hardwareMaterial === 'metal-chrome' ? 0.14 : Math.max(0.2, params.roughness * 0.68),
    metalness: params.hardwareMaterial === 'metal-chrome' ? 0.95 : 0.88,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.6,
    rust: params.wearRatio * 0.15,
    colorVariation: params.colorVariation * 0.4,
    finish: params.hardwareMaterial === 'metal-chrome' ? 'gloss' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: hwSeed,
  };

  const bodyMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: NIGHTSTAND_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: NIGHTSTAND_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: NIGHTSTAND_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: NIGHTSTAND_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: NIGHTSTAND_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: NIGHTSTAND_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const topMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawTop, {
      defaultBaseColor: NIGHTSTAND_DEFAULT_PARAMETERS.topColor,
      defaultWear: NIGHTSTAND_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'top'),
    }),
    {
      defaultBaseColor: NIGHTSTAND_DEFAULT_PARAMETERS.topColor,
      defaultWear: NIGHTSTAND_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'top') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: NIGHTSTAND_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: NIGHTSTAND_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: NIGHTSTAND_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: NIGHTSTAND_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const totalW = params.widthMeters;
  const totalD = params.depthMeters;
  const totalH = params.heightMeters;
  const isFloating = params.nightstandStyle === 'wall-floating';
  const isPlinth = params.nightstandStyle === 'plinth-modern';
  const isCubby = params.nightstandStyle === 'cubby-drawer';
  const baseH = isFloating ? 0 : params.legHeightMeters;

  const topOverhang = isPlinth || isFloating ? 0.004 : 0.012;
  const topT = 0.024;
  const panelT = 0.02;
  const carcassW = totalW - topOverhang * 2;
  const carcassD = totalD - topOverhang * 2;
  const carcassBotY = baseH;
  const carcassTopY = totalH - topT;
  const carcassH = Math.max(0.14, carcassTopY - carcassBotY);

  const bodyParts: MeshData[] = [];
  const topParts: MeshData[] = [];
  const drawerParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  const innerW = carcassW - panelT * 2;
  const innerD = carcassD - panelT;

  // 1. Base / Legs / Recessed Plinth / Rear Wall Cleat (strictly grounded at Y = 0)
  let footExtentX = carcassW * 0.45;
  let footExtentZ = carcassD * 0.45;

  if (isFloating) {
    // Wall-mounted nightstand rests cleanly at Y = 0 in local space + heavy rear French-cleat steel rail!
    footExtentX = carcassW * 0.48;
    footExtentZ = carcassD * 0.48;
    hardwareParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: carcassW * 0.82,
          depthMeters: 0.012,
          thicknessMeters: Math.min(0.05, carcassH * 0.28),
          shape: 'rectangle',
          bevelMeters: 0.001,
          lod: 2,
          style,
          yBottomMeters: carcassTopY - Math.min(0.075, carcassH * 0.38),
        }),
        0,
        0,
        -carcassD * 0.5 - 0.006,
      ),
    );
  } else if (isPlinth) {
    const inset = 0.032;
    footExtentX = (carcassW - inset * 2) * 0.5;
    footExtentZ = (carcassD - inset * 2) * 0.5;
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: carcassW - inset * 2,
        depthMeters: carcassD - inset * 2,
        thicknessMeters: baseH + 0.004,
        shape: 'rectangle',
        bevelMeters: 0.002,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: 0,
      }),
    );
  } else {
    // 4 tapered legs with subtle splay anchored into an under-carcass apron rail
    const insetX = carcassW * 0.5 - 0.042;
    const insetZ = carcassD * 0.5 - 0.042;
    const splay = isCubby ? 0.022 : 0.01;
    footExtentX = insetX + splay;
    footExtentZ = insetZ + splay;

    // Under-carcass mounting stretcher frame
    if (lod < 2) {
      bodyParts.push(
        buildExtrudedPanelMesh({
          widthMeters: insetX * 2 + 0.03,
          depthMeters: insetZ * 2 + 0.03,
          thicknessMeters: 0.022,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: 2,
          style,
          yBottomMeters: carcassBotY - 0.018,
        }),
      );
    }

    const corners: readonly [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [sx, sz] of corners) {
      const topX = sx * insetX;
      const topZ = sz * insetZ;
      const botX = sx * (insetX + splay);
      const botZ = sz * (insetZ + splay);
      if (designStyle === 'atompunk' && lod < 2) {
        hardwareParts.push(
          buildTaperedChromeConeFootMesh({
            topPosition: [topX, carcassBotY + 0.006, topZ],
            bottomPosition: [botX, 0, botZ],
            topRadiusMeters: 0.018,
            bottomRadiusMeters: 0.009,
            lod: 1,
            style,
          }),
        );
      } else {
        bodyParts.push(
          buildTaperedPostMesh({
            bottomCenterX: botX,
            bottomCenterZ: botZ,
            topCenterX: topX,
            topCenterZ: topZ,
            yBottomMeters: 0,
            heightMeters: carcassBotY + 0.006,
            bottomWidthMeters: 0.022,
            bottomDepthMeters: 0.022,
            topWidthMeters: 0.034,
            topDepthMeters: 0.034,
            isRound: isCubby,
            lod: lod === 0 ? 1 : lod,
            style,
          }),
        );
      }
    }
  }

  // 2. Hollow Carcass (bottom deck, left/right side panels, rear back panel)
  const panelBevel = lod === 2 ? 0 : 0.002;
  // Bottom panel
  bodyParts.push(
    buildExtrudedPanelMesh({
      widthMeters: carcassW,
      depthMeters: carcassD,
      thicknessMeters: panelT,
      shape: 'rectangle',
      bevelMeters: panelBevel,
      lod: lod === 2 ? 2 : 1,
      style,
      yBottomMeters: carcassBotY,
    }),
  );
  // Left & right side panels
  for (const sx of [-1, 1] as const) {
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: panelT,
          depthMeters: carcassD,
          thicknessMeters: carcassH - panelT,
          shape: 'rectangle',
          bevelMeters: panelBevel,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: carcassBotY + panelT,
        }),
        sx * (carcassW * 0.5 - panelT * 0.5),
        0,
        0,
      ),
    );
  }
  // Back panel
  bodyParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: innerW + 0.004,
        depthMeters: panelT * 0.75,
        thicknessMeters: carcassH - panelT,
        shape: 'rectangle',
        bevelMeters: lod === 2 ? 0 : 0.001,
        lod: 2,
        style,
        yBottomMeters: carcassBotY + panelT,
      }),
      0,
      0,
      -carcassD * 0.5 + panelT * 0.375,
    ),
  );

  // 3. Tabletop Slab & Optional Rear Backsplash Gallery Lip
  topParts.push(
    buildExtrudedPanelMesh({
      widthMeters: totalW,
      depthMeters: totalD,
      thicknessMeters: topT,
      shape: lod === 2 ? 'rectangle' : designStyle === 'atompunk' ? 'rounded-rectangle' : 'rectangle',
      cornerRadiusMeters: 0.024,
      bevelMeters: lod === 2 ? 0 : Math.min(0.004, topT * 0.2),
      lod,
      style,
      yBottomMeters: carcassTopY,
    }),
  );
  if (params.hasBacksplashLip) {
    topParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: totalW - 0.006,
          depthMeters: 0.018,
          thicknessMeters: 0.042,
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          cornerRadiusMeters: 0.006,
          bevelMeters: panelBevel,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: totalH - 0.002,
        }),
        0,
        0,
        -totalD * 0.5 + 0.012,
      ),
    );
  }

  // 4. Open Cubby Divider (for cubby-drawer) + Sliding Drawers (with articulated top drawer!)
  const interiorBotY = carcassBotY + panelT;
  const interiorH = carcassH - panelT;
  const cubbyH = isCubby ? Math.max(0.13, Math.min(0.2, interiorH * 0.42)) : 0;
  const drawerZoneTopY = carcassTopY - cubbyH;
  const drawerZoneH = Math.max(0.095, drawerZoneTopY - interiorBotY);

  if (isCubby) {
    // Horizontal divider shelf separating open upper cubby from lower drawer(s)
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: innerW + 0.002,
          depthMeters: innerD,
          thicknessMeters: panelT * 0.85,
          shape: 'rectangle',
          bevelMeters: panelBevel,
          lod: 2,
          style,
          yBottomMeters: drawerZoneTopY - panelT * 0.85,
        }),
        0,
        0,
        panelT * 0.45,
      ),
    );
  }

  const drawerCount = Math.max(1, Math.min(3, Math.round(params.drawerCount)));
  const usableDrawerH = isCubby ? drawerZoneH - panelT * 0.85 : drawerZoneH;
  const gap = 0.004;
  const singleFaceH = (usableDrawerH - gap * (drawerCount + 1)) / drawerCount;
  const faceW = innerW - gap * 2;
  const faceT = 0.02;
  const maxSlideMeters = Math.max(0.12, innerD * 0.65);

  for (let i = 0; i < drawerCount; i += 1) {
    // i = 0 is bottom drawer; i = drawerCount - 1 is top drawer (articulated!)
    const isTopDrawer = i === drawerCount - 1;
    const slideZ = isTopDrawer ? params.drawerOpenRatio * maxSlideMeters : 0;
    const faceBotY = interiorBotY + gap + i * (singleFaceH + gap);
    const faceCenterY = faceBotY + singleFaceH * 0.5;
    const frontFaceZ = carcassD * 0.5 - faceT * 0.5 + slideZ;

    // Front drawer panel
    drawerParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: faceW,
          depthMeters: faceT,
          thicknessMeters: singleFaceH,
          shape: 'rectangle',
          bevelMeters: lod === 2 ? 0 : 0.003,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: faceBotY,
        }),
        0,
        0,
        frontFaceZ,
      ),
    );

    // Real hollow inner drawer box when drawer is open (or at LOD0 for realistic detail)
    if ((slideZ > 0.005 && lod < 2) || lod === 0) {
      const boxW = Math.max(0.12, faceW - 0.026);
      const boxD = Math.max(0.14, innerD - faceT - 0.025);
      const boxH = Math.max(0.055, singleFaceH - 0.022);
      const boxWall = 0.012;
      const boxCenterZ = frontFaceZ - faceT * 0.5 - boxD * 0.5;

      // Drawer bottom
      drawerParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: boxW,
            depthMeters: boxD,
            thicknessMeters: boxWall,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: faceBotY + 0.006,
          }),
          0,
          0,
          boxCenterZ,
        ),
      );
      // Left & right drawer walls
      for (const sx of [-1, 1] as const) {
        drawerParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: boxWall,
              depthMeters: boxD,
              thicknessMeters: boxH,
              shape: 'rectangle',
              bevelMeters: 0.001,
              lod: 2,
              style,
              yBottomMeters: faceBotY + 0.006,
            }),
            sx * (boxW * 0.5 - boxWall * 0.5),
            0,
            boxCenterZ,
          ),
        );
      }
      // Drawer back wall
      drawerParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: boxW - boxWall * 2,
            depthMeters: boxWall,
            thicknessMeters: boxH,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: faceBotY + 0.006,
          }),
          0,
          0,
          boxCenterZ - boxD * 0.5 + boxWall * 0.5,
        ),
      );
    }

    // Drawer pull hardware (skip fine hardware at LOD2 to stay strictly <= 500 tris!)
    if (lod < 2) {
      const pullZ = frontFaceZ + faceT * 0.5;
      if (params.handleStyle === 'knob') {
        const knob = rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.006 },
              { y: 0.01, radius: 0.0055 },
              { y: 0.016, radius: 0.0135 },
              { y: 0.022, radius: 0.011 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        );
        hardwareParts.push(translateMesh(knob, 0, faceCenterY, pullZ - 0.001));
      } else if (params.handleStyle === 'bar') {
        const barW = Math.min(0.14, faceW * 0.36);
        const standoffZ = 0.02;
        hardwareParts.push(
          buildStrutMesh({
            start: [-barW * 0.5, faceCenterY, pullZ + standoffZ],
            end: [barW * 0.5, faceCenterY, pullZ + standoffZ],
            widthMeters: 0.009,
            isRound: true,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [-barW * 0.4, faceCenterY, pullZ - 0.002],
            end: [-barW * 0.4, faceCenterY, pullZ + standoffZ],
            widthMeters: 0.008,
            isRound: true,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [barW * 0.4, faceCenterY, pullZ - 0.002],
            end: [barW * 0.4, faceCenterY, pullZ + standoffZ],
            widthMeters: 0.008,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      } else {
        // Minimalist recessed top-edge finger pull bar
        const pullW = Math.min(0.12, faceW * 0.32);
        hardwareParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: pullW,
              depthMeters: 0.008,
              thicknessMeters: 0.012,
              shape: 'rectangle',
              bevelMeters: 0.001,
              lod: 2,
              style,
              yBottomMeters: faceBotY + singleFaceH - 0.018,
            }),
            0,
            0,
            pullZ + 0.002,
          ),
        );
      }
    }
  }

  // 5. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.008, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.01));
    hardwareParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: totalW + 0.004,
          spanMeters: totalD + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: Math.max(0.014, topT * 0.72),
          cornerRadiusMeters: 0.024,
          orientation: 'xz',
          lod: 1,
          style,
        }),
        0,
        carcassTopY + topT * 0.5,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.022,
      slotWidthMeters: 0.006,
      slotDepthMeters: 0.004,
      spacingMeters: 0.01,
      withChromeSurround: false,
      lod: 1,
      style,
    });
    const stripY = carcassBotY + panelT * 0.5;
    const stripZ = carcassD * 0.5 + 0.002;
    builder.addPart({
      partId: 'atompunk-nightstand-pocket',
      parentId: 'nightstand-body',
      label: 'Atompunk Bedside Indicator Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hwSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-nightstand-lenses',
      parentId: 'nightstand-body',
      label: 'Atompunk Bedside Indicator Lenses',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: hwSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
  }

  if (designStyle === 'steampunk' && lod < 2) {
    hardwareParts.push(
      buildRivetedCornerBracketsMesh({
        widthMeters: carcassW,
        heightMeters: carcassH,
        depthMeters: carcassD,
        yBottomMeters: carcassBotY,
        bracketLengthMeters: 0.055,
        thicknessMeters: 0.005,
      }),
    );

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.036, Math.min(0.068, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.052)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.01,
          teethCount: 8,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      const gearX = carcassW * 0.5 + 0.006;
      const gearY = carcassBotY + carcassH * 0.52;
      hardwareParts.push(
        translateMesh(gear, gearX, gearY, 0),
        buildStrutMesh({
          start: [carcassW * 0.42, gearY, 0],
          end: [gearX + 0.006, gearY, 0],
          widthMeters: 0.012,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.02, Math.min(0.034, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.026)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.012,
        includeStem: true,
        lod: 1,
        style,
      });
      const gaugePos: VectorTuple = [
        -carcassW * 0.32,
        totalH + dialR * 1.42,
        -carcassD * 0.26,
      ];
      hardwareParts.push(translateMesh(gauge.housingMesh, gaugePos[0], gaugePos[1], gaugePos[2]));
      builder.addPart({
        partId: 'steampunk-nightstand-gauge-dial',
        parentId: 'nightstand-top',
        label: 'Victorian Bedside Chronometer Dial',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hwSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugePos[0], gaugePos[1], gaugePos[2]),
      });
    }
  }

  builder.addPart({
    partId: 'nightstand-body',
    parentId: null,
    label: 'Nightstand Carcass & Legs',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(bodyParts),
  });

  builder.addPart({
    partId: 'nightstand-top',
    parentId: 'nightstand-body',
    label: 'Nightstand Tabletop',
    materialSlot: 'top',
    material: topMaterial,
    mesh: mergeMeshes(topParts),
  });

  builder.addPart({
    partId: 'nightstand-drawers',
    parentId: 'nightstand-body',
    label: 'Sliding Drawers',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(drawerParts),
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'nightstand-hardware',
      parentId: 'nightstand-body',
      label: 'Pulls, Brackets & Hardware',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  // 6. Internal Sockets, Support Surfaces & World Connectors
  builder.addInternalSocket({
    id: 'top-perimeter',
    ownerPartId: 'nightstand-top',
    socketType: 'surface',
    position: [0, carcassTopY + topT * 0.5, totalD * 0.5],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank',
    ownerPartId: 'nightstand-body',
    socketType: 'socket',
    position: [carcassW * 0.5, carcassBotY + carcassH * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-footExtentX, 0, -footExtentZ],
      [footExtentX, 0, -footExtentZ],
      [footExtentX, 0, footExtentZ],
      [-footExtentX, 0, footExtentZ],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  const topHalfW = totalW * 0.46;
  const topHalfD = totalD * 0.44;
  builder.addSupportSurface({
    id: 'top',
    polygon: [
      [-topHalfW, totalH, -topHalfD],
      [topHalfW, totalH, -topHalfD],
      [topHalfW, totalH, topHalfD],
      [-topHalfW, totalH, topHalfD],
    ],
    normal: [0, 1, 0],
    elevationMeters: totalH,
  });

  if (isCubby) {
    const cubbyY = drawerZoneTopY;
    const cubbyHalfW = innerW * 0.46;
    const cubbyHalfD = innerD * 0.44;
    builder.addSupportSurface({
      id: 'cubby-shelf',
      polygon: [
        [-cubbyHalfW, cubbyY, -cubbyHalfD],
        [cubbyHalfW, cubbyY, -cubbyHalfD],
        [cubbyHalfW, cubbyY, cubbyHalfD],
        [-cubbyHalfW, cubbyY, cubbyHalfD],
      ],
      normal: [0, 1, 0],
      elevationMeters: cubbyY,
    });
  }

  builder.addConnector({
    id: isFloating ? 'wall-mount' : 'floor-mount',
    type: 'surface',
    position: isFloating ? [0, carcassBotY + carcassH * 0.5, -carcassD * 0.5] : [0, 0, 0],
    rotation: [0, 0, 0],
    normal: isFloating ? [0, 0, -1] : [0, -1, 0],
    compatibleTags: isFloating ? ['wall', 'bedroom', 'floating-furniture'] : ['floor', 'bedroom', 'interior'],
  });
  builder.addConnector({
    id: 'tabletop-mount',
    type: 'surface',
    position: [0, totalH, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['desk-lamp', 'alarm-clock', 'book', 'tabletop'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
