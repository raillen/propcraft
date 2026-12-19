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
  DRESSER_DEFAULT_PARAMETERS,
  DRESSER_DRAWER_GAP_METERS,
  DRESSER_GENERATOR_ID,
  DRESSER_GENERATOR_VERSION,
  DRESSER_PANEL_THICKNESS_METERS,
  DRESSER_TOP_OVERHANG_METERS,
  DRESSER_TOP_THICKNESS_METERS,
  resolveDresserRowCount,
  type DresserParameters,
} from '../../../model/families/furniture/dresser';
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
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

interface DrawerFaceSlot {
  readonly centerX: number;
  readonly faceWidthMeters: number;
  readonly isArticulated: boolean;
}

export function generateDresserAsset(
  recipe: AssetRecipe<DresserParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<DresserParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const lod = recipe.lod;

  const bodySeed = deriveSubSeedInt(recipe.seed, DRESSER_GENERATOR_ID, DRESSER_GENERATOR_VERSION, 'body');
  const topSeed = deriveSubSeedInt(recipe.seed, DRESSER_GENERATOR_ID, DRESSER_GENERATOR_VERSION, 'top');
  const hwSeed = deriveSubSeedInt(recipe.seed, DRESSER_GENERATOR_ID, DRESSER_GENERATOR_VERSION, 'hardware');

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
      defaultBaseColor: DRESSER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: DRESSER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DRESSER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: DRESSER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: DRESSER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DRESSER_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const topMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawTop, {
      defaultBaseColor: DRESSER_DEFAULT_PARAMETERS.topColor,
      defaultWear: DRESSER_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'top'),
    }),
    {
      defaultBaseColor: DRESSER_DEFAULT_PARAMETERS.topColor,
      defaultWear: DRESSER_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'top') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: DRESSER_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: DRESSER_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: DRESSER_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: DRESSER_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const totalW = params.widthMeters;
  const totalD = params.depthMeters;
  const totalH = params.heightMeters;
  const isPlinth = params.baseStyle === 'recessed-plinth';
  const isBunFeet = params.baseStyle === 'bun-feet';
  const isMetalSled = params.baseStyle === 'metal-sled';
  const baseH = params.legHeightMeters;

  const topT = DRESSER_TOP_THICKNESS_METERS;
  const panelT = DRESSER_PANEL_THICKNESS_METERS;
  const gap = DRESSER_DRAWER_GAP_METERS;
  const faceT = 0.02;
  const carcassW = totalW - DRESSER_TOP_OVERHANG_METERS * 2;
  const carcassD = totalD - DRESSER_TOP_OVERHANG_METERS * 2;
  const carcassBotY = baseH;
  const carcassTopY = totalH - topT;
  const carcassH = Math.max(0.2, carcassTopY - carcassBotY);

  const bodyParts: MeshData[] = [];
  const topParts: MeshData[] = [];
  const drawerParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];
  const mirrorGlassParts: MeshData[] = [];

  const innerW = carcassW - panelT * 2;
  const innerD = carcassD - panelT;

  // 1. Base (strictly grounded at Y = 0)
  let footExtentX = carcassW * 0.46;
  let footExtentZ = carcassD * 0.46;

  if (isPlinth) {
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
  } else if (isMetalSled) {
    const sledInsetX = carcassW * 0.5 - 0.055;
    const sledHalfZ = carcassD * 0.5 - 0.045;
    const barW = 0.018;
    footExtentX = sledInsetX + barW * 0.5;
    footExtentZ = sledHalfZ + barW * 0.5;
    const sledXs = totalW >= 1.45 && lod < 2 ? [-sledInsetX, 0, sledInsetX] : [-sledInsetX, sledInsetX];

    for (const sx of sledXs) {
      hardwareParts.push(
        buildStrutMesh({
          start: [sx, barW * 0.5, -sledHalfZ],
          end: [sx, barW * 0.5, sledHalfZ],
          widthMeters: barW,
          isRound: false,
          lod: 2,
          style,
        }),
      );
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(
          buildStrutMesh({
            start: [sx, barW * 0.5, sz * sledHalfZ],
            end: [sx, carcassBotY + 0.004, sz * sledHalfZ],
            widthMeters: 0.016,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      }
    }
    if (lod < 2) {
      for (const sz of [-1, 1] as const) {
        hardwareParts.push(
          buildStrutMesh({
            start: [-sledInsetX, carcassBotY - 0.01, sz * sledHalfZ],
            end: [sledInsetX, carcassBotY - 0.01, sz * sledHalfZ],
            widthMeters: 0.014,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      }
    }
  } else {
    const insetX = carcassW * 0.5 - 0.05;
    const insetZ = carcassD * 0.5 - 0.05;
    const splay = isBunFeet ? 0 : 0.018;
    footExtentX = insetX + splay;
    footExtentZ = insetZ + splay;

    if (lod < 2) {
      bodyParts.push(
        buildExtrudedPanelMesh({
          widthMeters: insetX * 2 + 0.03,
          depthMeters: insetZ * 2 + 0.03,
          thicknessMeters: 0.024,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: 2,
          style,
          yBottomMeters: carcassBotY - 0.02,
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
            topRadiusMeters: 0.02,
            bottomRadiusMeters: 0.01,
            lod: 1,
            style,
          }),
        );
      } else if (isBunFeet) {
        bodyParts.push(
          translateMesh(
            buildTurnedVictorianFootMesh({
              topRadiusMeters: 0.028,
              bottomRadiusMeters: 0.02,
              heightMeters: carcassBotY + 0.004,
              yBottomMeters: 0,
              lod: lod === 0 ? 1 : lod,
              style,
            }),
            topX,
            0,
            topZ,
          ),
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
            bottomWidthMeters: 0.026,
            bottomDepthMeters: 0.026,
            topWidthMeters: 0.04,
            topDepthMeters: 0.04,
            isRound: false,
            lod: lod === 0 ? 1 : lod,
            style,
          }),
        );
        if (lod === 0 && carcassBotY >= 0.05) {
          hardwareParts.push(
            buildLegFerruleMesh({
              radiusMeters: 0.0155,
              heightMeters: Math.min(0.032, carcassBotY * 0.28),
              x: botX,
              z: botZ,
              yBottomMeters: 0,
              lod: 1,
              style,
            }),
          );
        }
      }
    }

    // Center support feet for extra-wide dressers (>= 1.55 m)
    if (totalW >= 1.55 && lod < 2) {
      for (const sz of [-1, 1] as const) {
        const z = sz * insetZ;
        if (isBunFeet) {
          bodyParts.push(
            translateMesh(
              buildTurnedVictorianFootMesh({
                topRadiusMeters: 0.024,
                bottomRadiusMeters: 0.018,
                heightMeters: carcassBotY + 0.004,
                yBottomMeters: 0,
                lod: 1,
                style,
              }),
              0,
              0,
              z,
            ),
          );
        } else {
          bodyParts.push(
            buildTaperedPostMesh({
              bottomCenterX: 0,
              bottomCenterZ: z,
              topCenterX: 0,
              topCenterZ: z,
              yBottomMeters: 0,
              heightMeters: carcassBotY + 0.006,
              bottomWidthMeters: 0.024,
              bottomDepthMeters: 0.024,
              topWidthMeters: 0.036,
              topDepthMeters: 0.036,
              isRound: false,
              lod: 1,
              style,
            }),
          );
        }
      }
    }
  }

  // 2. Hollow carcass (bottom deck, side panels, back panel, optional cornice molding)
  const panelBevel = lod === 2 ? 0 : 0.002;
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

  if (params.hasCrownMolding && lod < 2) {
    const crownH = 0.022;
    const crownD = 0.016;
    const crownY = carcassTopY - crownH;
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: carcassW + 0.016,
          depthMeters: crownD,
          thicknessMeters: crownH,
          shape: 'rectangle',
          bevelMeters: 0.003,
          lod: 2,
          style,
          yBottomMeters: crownY,
        }),
        0,
        0,
        carcassD * 0.5 - crownD * 0.5 + 0.006,
      ),
    );
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: crownD,
            depthMeters: carcassD + 0.01,
            thicknessMeters: crownH,
            shape: 'rectangle',
            bevelMeters: 0.003,
            lod: 2,
            style,
            yBottomMeters: crownY,
          }),
          sx * (carcassW * 0.5 + 0.002),
          0,
          0.002,
        ),
      );
    }
  }

  // 3. Beveled tabletop slab & Optional Rear Vanity Mirror
  topParts.push(
    buildExtrudedPanelMesh({
      widthMeters: totalW,
      depthMeters: totalD,
      thicknessMeters: topT,
      shape: lod === 2 ? 'rectangle' : designStyle === 'atompunk' ? 'rounded-rectangle' : 'rectangle',
      cornerRadiusMeters: 0.028,
      bevelMeters: lod === 2 ? 0 : Math.min(0.006, topT * 0.22),
      lod,
      style,
      yBottomMeters: carcassTopY,
    }),
  );

  let mirrorTopY = totalH;
  if (params.hasMirror) {
    const mirrorW = Math.min(totalW - 0.14, Math.max(0.56, totalW * 0.68));
    const mirrorH = Math.min(0.68, Math.max(0.44, totalW * 0.5));
    const frameT = 0.036;
    const frameD = 0.026;
    const mirrorBotY = totalH + 0.065;
    const mirrorZ = -totalD * 0.5 + 0.046;
    mirrorTopY = mirrorBotY + mirrorH;
    const stanchionH = mirrorBotY + mirrorH * 0.72 - (totalH - 0.004);

    // Twin vertical stanchion posts anchored on rear tabletop (with finials & tilt swivel knobs at LOD0)
    for (const sx of [-1, 1] as const) {
      const postX = sx * (mirrorW * 0.5 + 0.017);
      bodyParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.034,
            depthMeters: 0.034,
            thicknessMeters: stanchionH,
            shape: 'rectangle',
            bevelMeters: lod === 2 ? 0 : 0.002,
            lod: 2,
            style,
            yBottomMeters: totalH - 0.004,
          }),
          postX,
          0,
          mirrorZ,
        ),
      );
      if (lod === 0) {
        hardwareParts.push(
          translateMesh(
            buildTurnedKnobMesh({
              radiusMeters: 0.016,
              lengthMeters: 0.032,
              axis: 'y',
              lod: 1,
              style,
            }),
            postX,
            totalH - 0.004 + stanchionH,
            mirrorZ,
          ),
          translateMesh(
            buildTurnedKnobMesh({
              radiusMeters: 0.013,
              lengthMeters: 0.018,
              axis: sx > 0 ? 'x' : '-x',
              lod: 1,
              style,
            }),
            postX + sx * 0.017,
            mirrorBotY + mirrorH * 0.5,
            mirrorZ,
          ),
        );
      }
    }

    // Outer mitered wood mirror frame (top, bottom, left, right)
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: mirrorW,
          depthMeters: frameD,
          thicknessMeters: frameT,
          shape: 'rectangle',
          bevelMeters: lod === 2 ? 0 : 0.003,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: mirrorBotY,
        }),
        0,
        0,
        mirrorZ,
      ),
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: mirrorW,
          depthMeters: frameD,
          thicknessMeters: frameT,
          shape: 'rectangle',
          bevelMeters: lod === 2 ? 0 : 0.003,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: mirrorBotY + mirrorH - frameT,
        }),
        0,
        0,
        mirrorZ,
      ),
    );
    const sideMirrorH = Math.max(0.1, mirrorH - frameT * 2);
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: frameT,
            depthMeters: frameD,
            thicknessMeters: sideMirrorH,
            shape: 'rectangle',
            bevelMeters: lod === 2 ? 0 : 0.003,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: mirrorBotY + frameT,
          }),
          sx * (mirrorW * 0.5 - frameT * 0.5),
          0,
          mirrorZ,
        ),
      );
    }

    // Mirror backing board + reflective glass face
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: mirrorW - frameT * 2,
          depthMeters: 0.008,
          thicknessMeters: sideMirrorH,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: mirrorBotY + frameT,
        }),
        0,
        0,
        mirrorZ - 0.006,
      ),
    );
    mirrorGlassParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: mirrorW - frameT * 2,
          depthMeters: 0.006,
          thicknessMeters: sideMirrorH,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: mirrorBotY + frameT,
        }),
        0,
        0,
        mirrorZ + 0.004,
      ),
    );
  }

  // 4. Drawer grid (rows of faces, articulated top-right drawer)
  const interiorBotY = carcassBotY + panelT;
  const interiorH = carcassH - panelT;
  const rowCount = resolveDresserRowCount(params.dresserStyle, params.drawerCount);
  const faceH = Math.max(0.06, (interiorH - gap * (rowCount + 1)) / rowCount);
  const maxSlideMeters = Math.max(0.12, innerD * 0.65);

  const columnInnerW = (innerW - panelT) / 2;
  const fullFaceW = innerW - gap * 2;
  const halfFaceW = columnInnerW - gap * 2;
  const columnCenterX = panelT * 0.5 + columnInnerW * 0.5;

  const tripleColInnerW = (innerW - panelT * 2) / 3;
  const tripleFaceW = tripleColInnerW - gap * 2;
  const tripleDivOffsetX = (tripleColInnerW + panelT) * 0.5;
  const tripleSlotStepX = tripleColInnerW + panelT;

  const dividerBackZ = -carcassD * 0.5 + panelT * 0.75;
  const dividerFrontZ = carcassD * 0.5 - faceT - 0.004;
  const dividerDepth = Math.max(0.05, dividerFrontZ - dividerBackZ);
  const dividerCenterZ = (dividerFrontZ + dividerBackZ) * 0.5;

  const buildVerticalDivider = (centerX: number, yBottomMeters: number, heightMeters: number): void => {
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: panelT,
          depthMeters: dividerDepth,
          thicknessMeters: heightMeters,
          shape: 'rectangle',
          bevelMeters: panelBevel,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters,
        }),
        centerX,
        0,
        dividerCenterZ,
      ),
    );
  };

  const isDoubleColumn = params.dresserStyle === 'double-column';
  const isTripleColumn = params.dresserStyle === 'triple-column';
  const isSplitTop = params.dresserStyle === 'split-top';
  if (isDoubleColumn) {
    buildVerticalDivider(0, interiorBotY, interiorH);
  } else if (isTripleColumn) {
    buildVerticalDivider(-tripleDivOffsetX, interiorBotY, interiorH);
    buildVerticalDivider(tripleDivOffsetX, interiorBotY, interiorH);
  }

  const rowSlots = (row: number): readonly DrawerFaceSlot[] => {
    const isTopRow = row === rowCount - 1;
    if (isTripleColumn) {
      return [
        { centerX: -tripleSlotStepX, faceWidthMeters: tripleFaceW, isArticulated: false },
        { centerX: 0, faceWidthMeters: tripleFaceW, isArticulated: false },
        { centerX: tripleSlotStepX, faceWidthMeters: tripleFaceW, isArticulated: isTopRow },
      ];
    }
    if (isDoubleColumn) {
      return [
        { centerX: -columnCenterX, faceWidthMeters: halfFaceW, isArticulated: false },
        { centerX: columnCenterX, faceWidthMeters: halfFaceW, isArticulated: isTopRow },
      ];
    }
    if (isSplitTop && isTopRow) {
      return [
        { centerX: -columnCenterX, faceWidthMeters: halfFaceW, isArticulated: false },
        { centerX: columnCenterX, faceWidthMeters: halfFaceW, isArticulated: true },
      ];
    }
    return [{ centerX: 0, faceWidthMeters: fullFaceW, isArticulated: isTopRow }];
  };

  if (isSplitTop) {
    const splitBotY = interiorBotY + gap + (rowCount - 1) * (faceH + gap);
    buildVerticalDivider(0, splitBotY, faceH);
  }

  for (let row = 0; row < rowCount; row += 1) {
    const faceBotY = interiorBotY + gap + row * (faceH + gap);
    const faceCenterY = faceBotY + faceH * 0.5;

    for (const slot of rowSlots(row)) {
      const slideZ = slot.isArticulated ? params.drawerOpenRatio * maxSlideMeters : 0;
      const frontFaceZ = carcassD * 0.5 - faceT * 0.5 + slideZ;
      const faceOuterZ = frontFaceZ + faceT * 0.5;

      drawerParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: slot.faceWidthMeters,
            depthMeters: faceT,
            thicknessMeters: faceH,
            shape: 'rectangle',
            bevelMeters: lod === 2 ? 0 : 0.003,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: faceBotY,
          }),
          slot.centerX,
          0,
          frontFaceZ,
        ),
      );

      // Drawer front joinery detailing (Shaker frame or vertical fluted reeds)
      if (lod < 2 && params.drawerFrontStyle === 'shaker-framed' && faceH > 0.08) {
        const trimW = Math.min(0.024, faceH * 0.22);
        const trimD = 0.006;
        const trimZ = faceOuterZ + trimD * 0.5;
        drawerParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: slot.faceWidthMeters,
              depthMeters: trimD,
              thicknessMeters: trimW,
              shape: 'rectangle',
              bevelMeters: 0.001,
              lod: 2,
              style,
              yBottomMeters: faceBotY,
            }),
            slot.centerX,
            0,
            trimZ,
          ),
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: slot.faceWidthMeters,
              depthMeters: trimD,
              thicknessMeters: trimW,
              shape: 'rectangle',
              bevelMeters: 0.001,
              lod: 2,
              style,
              yBottomMeters: faceBotY + faceH - trimW,
            }),
            slot.centerX,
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
                thicknessMeters: Math.max(0.02, faceH - trimW * 2),
                shape: 'rectangle',
                bevelMeters: 0.001,
                lod: 2,
                style,
                yBottomMeters: faceBotY + trimW,
              }),
              slot.centerX + sx * (slot.faceWidthMeters * 0.5 - trimW * 0.5),
              0,
              trimZ,
            ),
          );
        }
      } else if (lod < 2 && params.drawerFrontStyle === 'fluted' && faceH > 0.06) {
        const usableW = Math.max(0.1, slot.faceWidthMeters - 0.024);
        const reedCount =
          lod === 0
            ? Math.min(10, Math.max(4, Math.floor(usableW / 0.045)))
            : Math.min(5, Math.max(3, Math.floor(usableW / 0.08)));
        const pitch = usableW / reedCount;
        const reedDiam = Math.min(0.024, pitch * 0.68);
        for (let r = 0; r < reedCount; r += 1) {
          const rx = slot.centerX - usableW * 0.5 + (r + 0.5) * pitch;
          drawerParts.push(
            buildStrutMesh({
              start: [rx, faceBotY + 0.008, faceOuterZ + 0.002],
              end: [rx, faceBotY + faceH - 0.008, faceOuterZ + 0.002],
              widthMeters: reedDiam,
              isRound: true,
              lod: 2,
              style,
            }),
          );
        }
      }

      // Real hollow inner drawer box when the drawer is open (or at LOD0 for realistic detail)
      if ((slideZ > 0.005 && lod < 2) || lod === 0) {
        const boxW = Math.max(0.12, slot.faceWidthMeters - 0.026);
        const boxD = Math.max(0.14, innerD - faceT - 0.025);
        const boxH = Math.max(0.055, faceH - 0.022);
        const boxWall = 0.012;
        const boxCenterZ = frontFaceZ - faceT * 0.5 - boxD * 0.5;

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
            slot.centerX,
            0,
            boxCenterZ,
          ),
        );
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
              slot.centerX + sx * (boxW * 0.5 - boxWall * 0.5),
              0,
              boxCenterZ,
            ),
          );
        }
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
            slot.centerX,
            0,
            boxCenterZ - boxD * 0.5 + boxWall * 0.5,
          ),
        );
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
                  bevelMeters: 0.001,
                  lod: 2,
                  style,
                  yBottomMeters: railY,
                }),
                slot.centerX + sx * (boxW * 0.5 + 0.003),
                0,
                boxCenterZ,
              ),
            );
          }
        }
      }

      // Drawer pull hardware (skipped at LOD2 to respect the triangle budget)
      if (lod < 2) {
        const surfaceOffsetZ =
          params.drawerFrontStyle === 'fluted'
            ? 0.009
            : params.drawerFrontStyle === 'shaker-framed' && params.handleStyle === 'recessed'
              ? 0.006
              : 0;
        const pullZ = faceOuterZ + surfaceOffsetZ;
        if (params.handleStyle === 'knob') {
          const knob = buildTurnedKnobMesh({
            radiusMeters: 0.014,
            lengthMeters: 0.023,
            axis: 'z',
            lod: lod === 0 ? 1 : 2,
            style,
          });
          hardwareParts.push(translateMesh(knob, slot.centerX, faceCenterY, pullZ - 0.001));
        } else if (params.handleStyle === 'bar') {
          const barW = Math.min(0.18, slot.faceWidthMeters * 0.36);
          const handle = buildArchPullHandleMesh({
            spanMeters: barW,
            projectionMeters: 0.021,
            barRadiusMeters: 0.0048,
            horizontal: true,
            lod: lod === 0 ? 1 : 2,
            style,
          });
          hardwareParts.push(translateMesh(handle, slot.centerX, faceCenterY, pullZ - 0.001));
        } else {
          const pullW = Math.min(0.14, slot.faceWidthMeters * 0.32);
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
                yBottomMeters: faceBotY + faceH - 0.018,
              }),
              slot.centerX,
              0,
              pullZ + 0.002,
            ),
          );
        }
      }
    }
  }

  // 5. V2 design style modular components
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.008, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.011));
    hardwareParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: totalW + 0.004,
          spanMeters: totalD + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: Math.max(0.014, topT * 0.72),
          cornerRadiusMeters: 0.028,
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
      slotLengthMeters: 0.026,
      slotWidthMeters: 0.006,
      slotDepthMeters: 0.004,
      spacingMeters: 0.012,
      withChromeSurround: false,
      lod: 1,
      style,
    });
    const stripY = carcassBotY + panelT * 0.5;
    const stripZ = carcassD * 0.5 + 0.002;
    builder.addPart({
      partId: 'atompunk-dresser-pocket',
      parentId: 'dresser-body',
      label: 'Atompunk Dresser Indicator Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hwSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-dresser-lenses',
      parentId: 'dresser-body',
      label: 'Atompunk Dresser Indicator Lenses',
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
        bracketLengthMeters: 0.06,
        thicknessMeters: 0.005,
      }),
    );

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.04, Math.min(0.08, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.058)));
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
      const dialR = Math.max(0.02, Math.min(0.036, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.028)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.012,
        includeStem: true,
        lod: 1,
        style,
      });
      const gaugePos: VectorTuple = [
        -carcassW * 0.34,
        totalH + dialR * 1.42,
        -carcassD * 0.26,
      ];
      hardwareParts.push(translateMesh(gauge.housingMesh, gaugePos[0], gaugePos[1], gaugePos[2]));
      builder.addPart({
        partId: 'steampunk-dresser-gauge-dial',
        parentId: 'dresser-top',
        label: 'Victorian Dresser Pressure Gauge Dial',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hwSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugePos[0], gaugePos[1], gaugePos[2]),
      });
    }
  }

  builder.addPart({
    partId: 'dresser-body',
    parentId: null,
    label: 'Dresser Carcass & Base',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(bodyParts),
  });

  builder.addPart({
    partId: 'dresser-top',
    parentId: 'dresser-body',
    label: 'Dresser Tabletop',
    materialSlot: 'top',
    material: topMaterial,
    mesh: mergeMeshes(topParts),
  });

  builder.addPart({
    partId: 'dresser-drawers',
    parentId: 'dresser-body',
    label: 'Sliding Drawers',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(drawerParts),
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'dresser-hardware',
      parentId: 'dresser-body',
      label: 'Pulls, Brackets & Hardware',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  if (mirrorGlassParts.length > 0) {
    builder.addPart({
      partId: 'dresser-mirror-glass',
      parentId: 'dresser-body',
      label: 'Vanity Mirror Glass',
      materialSlot: 'mirror',
      material: {
        preset: 'metal-chrome',
        baseColor: '#dce6ec',
        roughness: 0.05,
        metalness: 0.95,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.0,
        finish: 'gloss',
        grainDirection: 'horizontal',
        tintSeed: hwSeed,
      },
      mesh: mergeMeshes(mirrorGlassParts),
    });
  }

  // 6. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'top-perimeter',
    ownerPartId: 'dresser-top',
    socketType: 'surface',
    position: [0, carcassTopY + topT * 0.5, totalD * 0.5],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank',
    ownerPartId: 'dresser-body',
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

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'bedroom', 'interior'],
  });
  builder.addConnector({
    id: 'tabletop-mount',
    type: 'surface',
    position: [0, totalH, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['desk-lamp', 'mirror', 'vase', 'tabletop'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  void mirrorTopY;
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
