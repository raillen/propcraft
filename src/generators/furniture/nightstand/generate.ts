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
  buildArchPullHandleMesh,
  buildLegFerruleMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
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
  const isMetalFrame = params.nightstandStyle === 'metal-frame';
  const baseH = isFloating ? 0 : params.legHeightMeters;

  const postS = 0.022;
  const topOverhang = isPlinth || isFloating ? 0.004 : isMetalFrame ? 0.008 : 0.012;
  const topT = 0.024;
  const panelT = 0.02;
  const frameOuterW = totalW - topOverhang * 2;
  const frameOuterD = totalD - topOverhang * 2;
  const carcassW = isMetalFrame ? Math.max(0.24, frameOuterW - postS * 2) : frameOuterW;
  const carcassD = isMetalFrame ? Math.max(0.22, frameOuterD - postS * 0.4) : frameOuterD;
  const carcassBotY = baseH;
  const carcassTopY = totalH - topT;
  const carcassH = Math.max(0.14, carcassTopY - carcassBotY);

  const bodyParts: MeshData[] = [];
  const topParts: MeshData[] = [];
  const drawerParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  const innerW = carcassW - panelT * 2;
  const innerD = carcassD - panelT;

  // 1. Base / Legs / Recessed Plinth / Open Metal Frame / Rear Wall Cleat (strictly grounded at Y = 0)
  let footExtentX = carcassW * 0.45;
  let footExtentZ = carcassD * 0.45;
  let legInsetX = carcassW * 0.5 - 0.042;
  let legInsetZ = carcassD * 0.5 - 0.042;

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
  } else if (isMetalFrame) {
    const postHalfX = frameOuterW * 0.5 - postS * 0.5;
    const postHalfZ = frameOuterD * 0.5 - postS * 0.5;
    footExtentX = postHalfX + postS * 0.5;
    footExtentZ = postHalfZ + postS * 0.5;
    legInsetX = postHalfX;
    legInsetZ = postHalfZ;

    // 4 full-height square tubular corner steel posts (0..carcassTopY)
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: postS,
              depthMeters: postS,
              thicknessMeters: carcassTopY,
              shape: 'rectangle',
              bevelMeters: lod === 0 ? 0.0015 : 0,
              lod: 2,
              style,
              yBottomMeters: 0,
            }),
            sx * postHalfX,
            0,
            sz * postHalfZ,
          ),
        );
      }
      // Left & right side depth ladder rails at top, under-carcass, and near floor
      const railHeights = lod === 2 ? [0.025, carcassTopY - postS] : [0.025, carcassBotY - postS, carcassTopY - postS];
      for (const ry of railHeights) {
        hardwareParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: postS * 0.86,
              depthMeters: Math.max(0.08, postHalfZ * 2 - postS),
              thicknessMeters: postS * 0.86,
              shape: 'rectangle',
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: ry,
            }),
            sx * postHalfX,
            0,
            0,
          ),
        );
      }
    }

    // Rear lower stabilizer bar + front/rear under-carcass steel cradle rails
    const spanW = Math.max(0.12, postHalfX * 2 - postS);
    hardwareParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: spanW,
          depthMeters: postS * 0.86,
          thicknessMeters: postS * 0.86,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: 0.025,
        }),
        0,
        0,
        -postHalfZ,
      ),
    );
    if (lod < 2) {
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: spanW,
              depthMeters: postS * 0.82,
              thicknessMeters: postS * 0.82,
              shape: 'rectangle',
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: carcassBotY - postS * 0.82,
            }),
            0,
            0,
            sz * (carcassD * 0.5 - postS * 0.5),
          ),
        );
      }
    }
  } else {
    // 4 tapered legs with subtle splay anchored into an under-carcass apron rail
    const insetX = carcassW * 0.5 - 0.042;
    const insetZ = carcassD * 0.5 - 0.042;
    const splay = isCubby ? 0.022 : 0.01;
    footExtentX = insetX + splay;
    footExtentZ = insetZ + splay;
    legInsetX = insetX;
    legInsetZ = insetZ;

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
        if (lod === 0 && carcassBotY >= 0.06) {
          hardwareParts.push(
            buildLegFerruleMesh({
              radiusMeters: 0.0125,
              heightMeters: Math.min(0.032, carcassBotY * 0.25),
              x: botX,
              z: botZ,
              yBottomMeters: 0,
              lod: 2,
              style,
            }),
          );
        }
      }
    }
  }

  // Optional lower open book shelf spanning between legs or metal frame
  let lowerShelfTopY: number | undefined;
  let lowerShelfHalfW = 0;
  let lowerShelfHalfD = 0;
  if (params.hasLowerShelf && !isFloating && !isPlinth) {
    const shelfT = 0.018;
    const shelfBotY = Math.min(carcassBotY - 0.048, Math.max(0.055, baseH * 0.44));
    const shelfW = isMetalFrame ? carcassW : Math.max(0.18, legInsetX * 2 + 0.016);
    const shelfD = isMetalFrame ? Math.max(0.18, frameOuterD - postS * 2) : Math.max(0.18, legInsetZ * 2 + 0.016);
    lowerShelfTopY = shelfBotY + shelfT;
    lowerShelfHalfW = shelfW * 0.46;
    lowerShelfHalfD = shelfD * 0.46;

    if (lod === 2) {
      bodyParts.push(
        buildExtrudedPanelMesh({
          widthMeters: shelfW,
          depthMeters: shelfD,
          thicknessMeters: shelfT,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: shelfBotY,
        }),
      );
    } else {
      // Side cleats + spaced timber slats for authentic open bedside shelf carpentry
      for (const sx of [-1, 1] as const) {
        bodyParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: 0.02,
              depthMeters: shelfD,
              thicknessMeters: shelfT * 0.8,
              shape: 'rectangle',
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: shelfBotY - 0.006,
            }),
            sx * (shelfW * 0.5 - 0.01),
            0,
            0,
          ),
        );
      }
      const slatCount = lod === 0 ? 5 : 3;
      const slatDepth = (shelfD / slatCount) * 0.72;
      for (let s = 0; s < slatCount; s += 1) {
        const sz = -shelfD * 0.5 + (s + 0.5) * (shelfD / slatCount);
        bodyParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: shelfW,
              depthMeters: slatDepth,
              thicknessMeters: shelfT,
              shape: 'rectangle',
              bevelMeters: lod === 0 ? 0.0015 : 0,
              lod: 2,
              style,
              yBottomMeters: shelfBotY,
            }),
            0,
            0,
            sz,
          ),
        );
      }
    }
  }

  // 2. Hollow Carcass (bottom deck, left/right side panels, rear back panel)
  const panelBevel = lod === 0 ? 0.002 : 0;
  // Bottom panel
  bodyParts.push(
    buildExtrudedPanelMesh({
      widthMeters: carcassW,
      depthMeters: carcassD,
      thicknessMeters: panelT,
      shape: 'rectangle',
      bevelMeters: panelBevel,
      lod: lod === 0 ? 1 : 2,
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
          lod: lod === 0 ? 1 : 2,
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

  // 3. Tabletop Slab, Subtle Under-Top Cove Reveal & Optional Rear Backsplash Gallery Lip
  topParts.push(
    buildExtrudedPanelMesh({
      widthMeters: totalW,
      depthMeters: totalD,
      thicknessMeters: topT,
      shape: lod === 2 ? 'rectangle' : designStyle === 'atompunk' ? 'rounded-rectangle' : 'rectangle',
      cornerRadiusMeters: 0.024,
      bevelMeters: lod === 2 ? 0 : Math.min(0.005, topT * 0.22),
      lod,
      style,
      yBottomMeters: carcassTopY,
    }),
  );
  if (lod === 0 && topOverhang >= 0.006) {
    bodyParts.push(
      buildExtrudedPanelMesh({
        widthMeters: carcassW + topOverhang * 0.9,
        depthMeters: carcassD + topOverhang * 0.9,
        thicknessMeters: 0.009,
        shape: 'rectangle',
        bevelMeters: 0.002,
        lod: 1,
        style,
        yBottomMeters: carcassTopY - 0.009,
      }),
    );
  }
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
  if (params.hasPowerHub && lod < 2) {
    const hubX = totalW * 0.5 - Math.min(0.085, totalW * 0.18);
    const hubZ = -totalD * 0.5 + (params.hasBacksplashLip ? 0.068 : 0.052);
    hardwareParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.078,
          depthMeters: 0.04,
          thicknessMeters: 0.003,
          shape: lod === 0 ? 'rounded-rectangle' : 'rectangle',
          cornerRadiusMeters: 0.006,
          bevelMeters: lod === 0 ? 0.001 : 0,
          lod: 2,
          style,
          yBottomMeters: totalH - 0.001,
        }),
        hubX,
        0,
        hubZ,
      ),
    );
    if (lod === 0) {
      hardwareParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.02,
            depthMeters: 0.018,
            thicknessMeters: 0.003,
            shape: 'rectangle',
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: totalH + 0.001,
          }),
          hubX - 0.016,
          0,
          hubZ,
        ),
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.012,
            depthMeters: 0.006,
            thicknessMeters: 0.003,
            shape: 'rectangle',
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: totalH + 0.001,
          }),
          hubX + 0.016,
          0,
          hubZ,
        ),
      );
    }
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
    const faceOuterZ = frontFaceZ + faceT * 0.5;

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

    // Optional Shaker framing or fluted vertical reeds on drawer face
    if (lod < 2 && params.frontStyle === 'shaker-framed' && singleFaceH > 0.075) {
      const trimW = Math.min(0.022, singleFaceH * 0.22);
      const trimD = 0.006;
      const trimZ = faceOuterZ + trimD * 0.5;
      drawerParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: faceW,
            depthMeters: trimD,
            thicknessMeters: trimW,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: faceBotY,
          }),
          0,
          0,
          trimZ,
        ),
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: faceW,
            depthMeters: trimD,
            thicknessMeters: trimW,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: faceBotY + singleFaceH - trimW,
          }),
          0,
          0,
          trimZ,
        ),
      );
      for (const sx of [-1, 1] as const) {
        drawerParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: trimW,
              depthMeters: trimD,
              thicknessMeters: Math.max(0.02, singleFaceH - trimW * 2),
              shape: 'rectangle',
              bevelMeters: 0.001,
              lod: 2,
              style,
              yBottomMeters: faceBotY + trimW,
            }),
            sx * (faceW * 0.5 - trimW * 0.5),
            0,
            trimZ,
          ),
        );
      }
    } else if (lod < 2 && params.frontStyle === 'fluted' && singleFaceH > 0.06) {
      const reedCount = lod === 0 ? Math.min(10, Math.max(5, Math.floor(faceW / 0.04))) : 4;
      const usableW = Math.max(0.1, faceW - 0.024);
      const pitch = usableW / reedCount;
      const reedDiam = Math.min(0.024, pitch * 0.68);
      for (let r = 0; r < reedCount; r += 1) {
        const rx = -usableW * 0.5 + (r + 0.5) * pitch;
        drawerParts.push(
          buildStrutMesh({
            start: [rx, faceBotY + 0.008, faceOuterZ + 0.002],
            end: [rx, faceBotY + singleFaceH - 0.008, faceOuterZ + 0.002],
            widthMeters: reedDiam,
            isRound: lod === 0,
            lod: 2,
            style,
          }),
        );
      }
    }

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
      // Side metallic ball-bearing drawer glides visible when drawer is opened at LOD0
      if (lod === 0 && slideZ > 0.02) {
        const railH = Math.min(0.016, boxH * 0.28);
        const railY = faceBotY + boxH * 0.42;
        for (const sx of [-1, 1] as const) {
          hardwareParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: 0.005,
                depthMeters: boxD * 0.9,
                thicknessMeters: railH,
                shape: 'rectangle',
                bevelMeters: 0,
                lod: 2,
                style,
                yBottomMeters: railY,
              }),
              sx * (boxW * 0.5 + 0.003),
              0,
              boxCenterZ,
            ),
          );
        }
      }
    }

    // Drawer pull hardware (skip fine hardware at LOD2 to stay strictly <= 500 tris!)
    if (lod < 2) {
      const surfaceOffsetZ =
        params.frontStyle === 'fluted'
          ? 0.009
          : params.frontStyle === 'shaker-framed' && params.handleStyle === 'recessed'
            ? 0.006
            : 0;
      const pullZ = faceOuterZ + surfaceOffsetZ;
      if (params.handleStyle === 'knob') {
        const knob = buildTurnedKnobMesh({
          radiusMeters: 0.014,
          lengthMeters: 0.023,
          axis: 'z',
          lod: 2,
          style,
        });
        hardwareParts.push(translateMesh(knob, 0, faceCenterY, pullZ - 0.001));
      } else if (params.handleStyle === 'bar') {
        const barW = Math.min(0.14, faceW * 0.36);
        const handle = buildArchPullHandleMesh({
          spanMeters: barW,
          projectionMeters: 0.021,
          barRadiusMeters: 0.0046,
          horizontal: true,
          lod: 2,
          style,
        });
        hardwareParts.push(translateMesh(handle, 0, faceCenterY, pullZ - 0.001));
      } else if (params.handleStyle === 'cup-pull') {
        const cupW = Math.min(0.072, faceW * 0.24);
        hardwareParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: cupW,
              depthMeters: 0.016,
              thicknessMeters: 0.02,
              shape: lod === 0 ? 'rounded-rectangle' : 'rectangle',
              cornerRadiusMeters: 0.007,
              bevelMeters: lod === 0 ? 0.002 : 0,
              lod: 2,
              style,
              yBottomMeters: faceCenterY - 0.006,
            }),
            0,
            0,
            pullZ + 0.007,
          ),
        );
        if (lod === 0) {
          hardwareParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: cupW + 0.008,
                depthMeters: 0.004,
                thicknessMeters: 0.028,
                shape: 'rounded-rectangle',
                cornerRadiusMeters: 0.009,
                bevelMeters: 0.001,
                lod: 2,
                style,
                yBottomMeters: faceCenterY - 0.01,
              }),
              0,
              0,
              pullZ + 0.001,
            ),
          );
        }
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

  if (lowerShelfTopY !== undefined) {
    builder.addSupportSurface({
      id: 'lower-shelf',
      polygon: [
        [-lowerShelfHalfW, lowerShelfTopY, -lowerShelfHalfD],
        [lowerShelfHalfW, lowerShelfTopY, -lowerShelfHalfD],
        [lowerShelfHalfW, lowerShelfTopY, lowerShelfHalfD],
        [-lowerShelfHalfW, lowerShelfTopY, lowerShelfHalfD],
      ],
      normal: [0, 1, 0],
      elevationMeters: lowerShelfTopY,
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
