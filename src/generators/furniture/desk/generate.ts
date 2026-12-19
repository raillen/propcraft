import {
  mergeMeshes,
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
  DESK_DEFAULT_PARAMETERS,
  DESK_GENERATOR_ID,
  DESK_GENERATOR_VERSION,
  type DeskParameters,
} from '../../../model/families/furniture/desk';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  buildArchPullHandleMesh,
  buildLevelingGlideMesh,
} from '../../shared/detail-primitives';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
  buildTaperedPostMesh,
} from '../../shared/panel';
import {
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

interface PedestalBuildOptions {
  readonly centerX: number;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly topY: number;
  readonly drawerCount: number;
  readonly topDrawerOpenRatio: number;
  readonly lod: 0 | 1 | 2;
  readonly style: AssetRecipe<DeskParameters>['artisticStyle'];
  readonly designStyle: AssetRecipe<DeskParameters>['designStyle'];
}

interface PedestalBuildResult {
  readonly frameParts: MeshData[];
  readonly hardwareParts: MeshData[];
}

function buildDrawerPedestal(opts: PedestalBuildOptions): PedestalBuildResult {
  const {
    centerX,
    widthMeters,
    depthMeters,
    topY,
    drawerCount,
    topDrawerOpenRatio,
    lod,
    style,
    designStyle,
  } = opts;

  const frameParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  const wallT = 0.022;
  const plinthH = 0.036;
  const cabinetH = Math.max(0.25, topY - plinthH);
  const halfW = widthMeters * 0.5;
  const halfD = depthMeters * 0.5;
  const subLod: 0 | 1 | 2 = lod === 0 ? 1 : lod;

  // Recessed floor plinth strictly grounded at Y = 0
  frameParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: widthMeters - 0.02,
        depthMeters: depthMeters - 0.03,
        thicknessMeters: plinthH,
        shape: 'rectangle',
        bevelMeters: 0.002,
        lod: subLod,
        style,
        yBottomMeters: 0,
      }),
      centerX,
      0,
      -0.008,
    ),
  );

  // Hollow Carcass: left wall, right wall, rear wall, bottom deck, top rail (ZERO coplanar overlaps)
  for (const sx of [-1, 1] as const) {
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: wallT,
          depthMeters: depthMeters,
          thicknessMeters: cabinetH,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: subLod,
          style,
          yBottomMeters: plinthH,
        }),
        centerX + sx * (halfW - wallT * 0.5),
        0,
        0,
      ),
    );
  }

  const innerW = Math.max(0.18, widthMeters - wallT * 2);
  // Rear wall
  frameParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: innerW,
        depthMeters: wallT,
        thicknessMeters: cabinetH,
        shape: 'rectangle',
        bevelMeters: 0.001,
        lod: 2,
        style,
        yBottomMeters: plinthH,
      }),
      centerX,
      0,
      -halfD + wallT * 0.5,
    ),
  );
  // Bottom panel & top tie panel
  frameParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: innerW,
        depthMeters: depthMeters - wallT,
        thicknessMeters: wallT,
        shape: 'rectangle',
        bevelMeters: 0.001,
        lod: 2,
        style,
        yBottomMeters: plinthH,
      }),
      centerX,
      0,
      wallT * 0.5,
    ),
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: innerW,
        depthMeters: depthMeters - wallT,
        thicknessMeters: wallT,
        shape: 'rectangle',
        bevelMeters: 0.001,
        lod: 2,
        style,
        yBottomMeters: topY - wallT,
      }),
      centerX,
      0,
      wallT * 0.5,
    ),
  );

  // Stacked Drawer Fronts + Articulated Top Drawer Box
  const count = Math.max(2, Math.min(4, Math.round(drawerCount)));
  const reveal = 0.005;
  const usableDrawerH = Math.max(0.18, cabinetH - wallT * 2 - reveal * (count + 1));
  const eachDrawerH = usableDrawerH / count;
  const frontW = widthMeters - 0.008;
  const frontT = 0.02;

  for (let i = 0; i < count; i += 1) {
    const isTopDrawer = i === count - 1;
    const pullZ = isTopDrawer ? topDrawerOpenRatio * (depthMeters * 0.56) : 0;
    const dyBottom = plinthH + wallT + reveal + i * (eachDrawerH + reveal);
    const frontCenterZ = halfD + frontT * 0.5 + 0.001 + pullZ;

    // Drawer front slab
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: frontW,
          depthMeters: frontT,
          thicknessMeters: eachDrawerH,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: designStyle === 'atompunk' ? 0.014 : 0.004,
          bevelMeters: 0.003,
          lod: subLod,
          style,
          yBottomMeters: dyBottom,
        }),
        centerX,
        0,
        frontCenterZ,
      ),
    );

    // Real hollow inner box when top drawer is pulled open
    if (isTopDrawer && pullZ > 0.015) {
      const boxW = Math.max(0.14, innerW - 0.014);
      const boxD = Math.min(depthMeters - wallT - 0.02, pullZ + 0.14);
      const boxH = Math.max(0.06, eachDrawerH - 0.024);
      const boxT = 0.014;
      const boxFrontZ = frontCenterZ - frontT * 0.5;
      const boxCenterZ = boxFrontZ - boxD * 0.5;

      // Drawer floor
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: boxW,
            depthMeters: boxD,
            thicknessMeters: boxT,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: dyBottom + 0.008,
          }),
          centerX,
          0,
          boxCenterZ,
        ),
      );
      // Drawer left & right sides
      for (const sx of [-1, 1] as const) {
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: boxT,
              depthMeters: boxD,
              thicknessMeters: boxH,
              shape: 'rectangle',
              bevelMeters: 0.001,
              lod: 2,
              style,
              yBottomMeters: dyBottom + 0.008 + boxT,
            }),
            centerX + sx * (boxW * 0.5 - boxT * 0.5),
            0,
            boxCenterZ,
          ),
        );
      }
      // Drawer back plate
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: Math.max(0.1, boxW - boxT * 2),
            depthMeters: boxT,
            thicknessMeters: boxH,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: dyBottom + 0.008 + boxT,
          }),
          centerX,
          0,
          boxFrontZ - boxD + boxT * 0.5,
        ),
      );
    }

    // Metallic contoured arch pull handle on each drawer front
    const handleW = Math.min(0.14, frontW * 0.42);
    const handleY = dyBottom + eachDrawerH * 0.55;
    if (lod < 2) {
      hardwareParts.push(
        translateMesh(
          buildArchPullHandleMesh({
            spanMeters: handleW,
            projectionMeters: 0.02,
            barRadiusMeters: 0.005,
            horizontal: true,
            lod,
            style,
          }),
          centerX,
          handleY,
          frontCenterZ + frontT * 0.5,
        ),
      );
    } else {
      const handleZ = frontCenterZ + frontT * 0.5 + 0.018;
      hardwareParts.push(
        buildStrutMesh({
          start: [centerX - handleW * 0.5, handleY, handleZ],
          end: [centerX + handleW * 0.5, handleY, handleZ],
          widthMeters: 0.011,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }
  }

  return { frameParts, hardwareParts };
}

export function generateDeskAsset(
  recipe: AssetRecipe<DeskParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<DeskParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;

  const topSeed = deriveSubSeedInt(
    recipe.seed,
    DESK_GENERATOR_ID,
    DESK_GENERATOR_VERSION,
    'top',
  );
  const frameSeed = deriveSubSeedInt(
    recipe.seed,
    DESK_GENERATOR_ID,
    DESK_GENERATOR_VERSION,
    'frame',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    DESK_GENERATOR_ID,
    DESK_GENERATOR_VERSION,
    'hardware',
  );

  const isMetalTop =
    params.topMaterial.startsWith('metal-') || params.topMaterial === 'fantasy-ornate';
  const isGlassTop = params.topMaterial === 'glass-clear';
  const isMetalFrame =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';

  const rawTop: PartMaterialSpec = {
    preset: params.topMaterial,
    baseColor: params.topColor,
    roughness: isGlassTop ? 0.1 : params.roughness,
    metalness: params.topMaterial === 'metal-chrome' ? 0.94 : isMetalTop ? 0.8 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: 0,
    colorVariation: params.colorVariation,
    finish: isGlassTop ? 'gloss' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: topSeed,
    ...(isGlassTop ? { opacity: 0.72 } : {}),
  };

  const rawFrame: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: isMetalFrame ? Math.min(0.55, params.roughness) : params.roughness,
    metalness: params.frameMaterial === 'metal-chrome' ? 0.94 : isMetalFrame ? 0.82 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.8,
    rust: params.frameMaterial === 'metal-iron' && params.wearRatio > 0.4 ? params.wearRatio * 0.2 : 0,
    colorVariation: params.colorVariation * 0.7,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: frameSeed,
  };

  const rawHardware: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness: params.hardwareMaterial === 'metal-chrome' ? 0.15 : 0.3,
    metalness: 0.92,
    textureScale: 1.0,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: 0.02,
    finish: params.hardwareMaterial === 'metal-chrome' ? 'gloss' : 'satin',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed,
  };

  const topMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawTop, {
      defaultBaseColor: DESK_DEFAULT_PARAMETERS.topColor,
      defaultWear: DESK_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DESK_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'top'),
    }),
    {
      defaultBaseColor: DESK_DEFAULT_PARAMETERS.topColor,
      defaultWear: DESK_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DESK_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'top') : undefined,
    },
  );

  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawFrame, {
      defaultBaseColor: DESK_DEFAULT_PARAMETERS.frameColor,
      defaultWear: DESK_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: DESK_DEFAULT_PARAMETERS.frameColor,
      defaultWear: DESK_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: DESK_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: DESK_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: DESK_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: DESK_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const totalW = params.widthMeters;
  const totalD = params.depthMeters;
  const totalH = params.heightMeters;
  const topT = params.topThicknessMeters;
  const bevel = params.bevelMeters;
  const halfW = totalW * 0.5;
  const halfD = totalD * 0.5;
  const topBottomY = totalH - topT;
  const isLShaped = params.deskStyle === 'l-shaped';

  const topParts: MeshData[] = [];
  const frameParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  // 1. Main Desktop Slab (top surface at Y = totalH)
  topParts.push(
    buildExtrudedPanelMesh({
      widthMeters: totalW,
      depthMeters: totalD,
      thicknessMeters: topT,
      shape: designStyle === 'atompunk' ? 'rounded-rectangle' : 'rectangle',
      cornerRadiusMeters: designStyle === 'atompunk' ? 0.065 : 0.0,
      bevelMeters: bevel,
      lod,
      style,
      designStyle,
      yBottomMeters: topBottomY,
    }),
  );

  // L-Shaped Return Wing strictly abutting at z = +halfD (ZERO coplanar overlap!)
  const returnExtraD = isLShaped ? Math.max(0.25, params.returnLengthMeters - totalD) : 0;
  const wingW = isLShaped ? Math.min(totalD * 0.92, totalW * 0.46) : 0;
  const wingCenterX = halfW - wingW * 0.5;
  const wingCenterZ = halfD + returnExtraD * 0.5;

  if (isLShaped) {
    topParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: wingW,
          depthMeters: returnExtraD,
          thicknessMeters: topT - 0.001,
          shape: designStyle === 'atompunk' ? 'rounded-rectangle' : 'rectangle',
          cornerRadiusMeters: designStyle === 'atompunk' ? 0.045 : 0.0,
          bevelMeters: bevel,
          lod,
          style,
          designStyle,
          yBottomMeters: topBottomY + 0.0005,
        }),
        wingCenterX,
        0,
        wingCenterZ,
      ),
    );
  }

  // 2. Structural Under-Frame Apron + Legs / Pedestals / Trestles (strictly grounded at Y = 0)
  const legW = 0.044;
  const legInsetX = 0.055;
  const legInsetZ = 0.055;
  const apronH = 0.042;
  const apronBottomY = topBottomY - apronH;

  // Under-top structural steel/wood perimeter rails
  const apronSpanW = totalW - legInsetX * 2;
  for (const sz of [-1, 1] as const) {
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: apronSpanW,
          depthMeters: 0.032,
          thicknessMeters: apronH,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: 2,
          style,
          yBottomMeters: apronBottomY,
        }),
        0,
        0,
        sz * (halfD - legInsetZ),
      ),
    );
  }

  const addSideLegPair = (lx: number): void => {
    const zBack = -halfD + legInsetZ;
    const zFront = halfD - legInsetZ;
    for (const lz of [zBack, zFront] as const) {
      frameParts.push(
        buildTaperedPostMesh({
          bottomWidthMeters: legW * 0.88,
          bottomDepthMeters: legW * 0.88,
          topWidthMeters: legW,
          topDepthMeters: legW,
          heightMeters: topBottomY,
          bottomCenterX: lx,
          bottomCenterZ: lz,
          topCenterX: lx,
          topCenterZ: lz,
          yBottomMeters: 0,
          isRound: false,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
    }
    // Lower side tie stretcher
    frameParts.push(
      buildStrutMesh({
        start: [lx, 0.14, zBack],
        end: [lx, 0.14, zFront],
        widthMeters: 0.028,
        isRound: false,
        lod: 2,
        style,
      }),
    );
  };

  let kneeMinX = -halfW + legInsetX + legW * 0.6;
  let kneeMaxX = halfW - legInsetX - legW * 0.6;
  const pedDepth = totalD - 0.06;
  const pedW = params.pedestalWidthMeters;

  if (params.deskStyle === 'pedestal-right') {
    const pedCenterX = halfW - pedW * 0.5 - 0.025;
    const ped = buildDrawerPedestal({
      centerX: pedCenterX,
      widthMeters: pedW,
      depthMeters: pedDepth,
      topY: topBottomY,
      drawerCount: params.drawerCount,
      topDrawerOpenRatio: params.drawerOpenRatio,
      lod,
      style,
      designStyle,
    });
    frameParts.push(...ped.frameParts);
    hardwareParts.push(...ped.hardwareParts);
    addSideLegPair(-halfW + legInsetX);
    kneeMaxX = pedCenterX - pedW * 0.5 - 0.01;
  } else if (params.deskStyle === 'pedestal-left') {
    const pedCenterX = -halfW + pedW * 0.5 + 0.025;
    const ped = buildDrawerPedestal({
      centerX: pedCenterX,
      widthMeters: pedW,
      depthMeters: pedDepth,
      topY: topBottomY,
      drawerCount: params.drawerCount,
      topDrawerOpenRatio: params.drawerOpenRatio,
      lod,
      style,
      designStyle,
    });
    frameParts.push(...ped.frameParts);
    hardwareParts.push(...ped.hardwareParts);
    addSideLegPair(halfW - legInsetX);
    kneeMinX = pedCenterX + pedW * 0.5 + 0.01;
  } else if (params.deskStyle === 'double-pedestal') {
    for (const sx of [-1, 1] as const) {
      const pedCenterX = sx * (halfW - pedW * 0.5 - 0.025);
      const ped = buildDrawerPedestal({
        centerX: pedCenterX,
        widthMeters: pedW,
        depthMeters: pedDepth,
        topY: topBottomY,
        drawerCount: params.drawerCount,
        topDrawerOpenRatio: sx > 0 ? params.drawerOpenRatio : 0,
        lod,
        style,
        designStyle,
      });
      frameParts.push(...ped.frameParts);
      hardwareParts.push(...ped.hardwareParts);
    }
    kneeMinX = -halfW + pedW + 0.035;
    kneeMaxX = halfW - pedW - 0.035;
  } else if (params.deskStyle === 'trestle') {
    // Architectural A-frame side trestles + lower tie beam + mini trestle storage shelves
    const trestleInsetX = Math.min(0.14, totalW * 0.1);
    const botSpreadZ = halfD - 0.04;
    const topSpreadZ = halfD * 0.22;
    const shelfY = 0.22;
    for (const sx of [-1, 1] as const) {
      const tx = sx * (halfW - trestleInsetX);
      // Top saddle crossbeam
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.055,
            depthMeters: totalD - 0.08,
            thicknessMeters: 0.045,
            shape: 'rectangle',
            bevelMeters: 0.003,
            lod: 2,
            style,
            yBottomMeters: topBottomY - 0.045,
          }),
          tx,
          0,
          0,
        ),
      );
      // Angled front & back A-frame legs strictly grounded at Y = 0 via tapered posts
      for (const sz of [-1, 1] as const) {
        frameParts.push(
          buildTaperedPostMesh({
            bottomWidthMeters: 0.044,
            bottomDepthMeters: 0.044,
            topWidthMeters: 0.044,
            topDepthMeters: 0.044,
            heightMeters: topBottomY - 0.04,
            bottomCenterX: tx,
            bottomCenterZ: sz * botSpreadZ,
            topCenterX: tx,
            topCenterZ: sz * topSpreadZ,
            yBottomMeters: 0,
            isRound: false,
            lod: lod === 0 ? 1 : lod,
            style,
          }),
        );
      }
      // Horizontal trestle shelf plank bridging the A-frame legs
      const tFrac = shelfY / (topBottomY - 0.04);
      const shelfHalfZ = botSpreadZ + (topSpreadZ - botSpreadZ) * tFrac;
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.12,
            depthMeters: shelfHalfZ * 2,
            thicknessMeters: 0.024,
            shape: 'rectangle',
            bevelMeters: 0.002,
            lod: 2,
            style,
            yBottomMeters: shelfY,
          }),
          tx,
          0,
          0,
        ),
      );
    }
    // Rear horizontal tie beam uniting left & right trestles
    frameParts.push(
      buildStrutMesh({
        start: [-halfW + trestleInsetX, shelfY + 0.012, -botSpreadZ * 0.55],
        end: [halfW - trestleInsetX, shelfY + 0.012, -botSpreadZ * 0.55],
        widthMeters: 0.036,
        isRound: false,
        lod: 2,
        style,
      }),
    );
    kneeMinX = -halfW + trestleInsetX + 0.06;
    kneeMaxX = halfW - trestleInsetX - 0.06;
  } else if (isLShaped) {
    // Left pair + rear-right corner leg + return wing end pair
    addSideLegPair(-halfW + legInsetX);
    const wingFrontZ = halfD + returnExtraD - legInsetZ;
    const rightOuterX = halfW - legInsetX;
    const wingInnerX = halfW - wingW + legInsetX;
    const lLegCoords: readonly [number, number][] = [
      [rightOuterX, -halfD + legInsetZ],
      [rightOuterX, wingFrontZ],
      [wingInnerX, wingFrontZ],
    ];
    for (const [lx, lz] of lLegCoords) {
      frameParts.push(
        buildTaperedPostMesh({
          bottomWidthMeters: legW * 0.88,
          bottomDepthMeters: legW * 0.88,
          topWidthMeters: legW,
          topDepthMeters: legW,
          heightMeters: topBottomY,
          bottomCenterX: lx,
          bottomCenterZ: lz,
          topCenterX: lx,
          topCenterZ: lz,
          yBottomMeters: 0,
          isRound: false,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
    }
    // Under-wing longitudinal support rail + front end stretcher
    frameParts.push(
      buildStrutMesh({
        start: [rightOuterX, 0.14, -halfD + legInsetZ],
        end: [rightOuterX, 0.14, wingFrontZ],
        widthMeters: 0.028,
        isRound: false,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [wingInnerX, 0.14, wingFrontZ],
        end: [rightOuterX, 0.14, wingFrontZ],
        widthMeters: 0.028,
        isRound: false,
        lod: 2,
        style,
      }),
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.032,
          depthMeters: returnExtraD - legInsetZ,
          thicknessMeters: apronH,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: 2,
          style,
          yBottomMeters: apronBottomY,
        }),
        rightOuterX,
        0,
        halfD + (returnExtraD - legInsetZ) * 0.5,
      ),
    );
    kneeMaxX = halfW - wingW - 0.02;
  } else if (params.deskStyle === 'standing-sit-stand') {
    // Motorized T-Leg Telescoping Standing Frame with ski feet, leveling glides & digital keypad
    const colX = halfW - Math.min(0.16, totalW * 0.12);
    const footDepth = totalD * 0.88;
    const glideZOffsets = [-footDepth * 0.42, footDepth * 0.42] as const;
    const outerColH = Math.max(0.28, topBottomY * 0.54);
    const innerColStartY = Math.max(0.22, topBottomY * 0.46);
    const innerColH = Math.max(0.2, topBottomY - innerColStartY);

    for (const sx of [-1, 1] as const) {
      const cx = sx * colX;
      // Floor leveling glide pads grounded strictly at Y = 0
      for (const gz of glideZOffsets) {
        hardwareParts.push(
          translateMesh(
            buildLevelingGlideMesh({
              radiusMeters: 0.022,
              heightMeters: 0.01,
              lod: lod === 0 ? 1 : 2,
              style,
            }),
            cx,
            0,
            gz,
          ),
        );
      }
      // Horizontal steel T-foot ski
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.068,
            depthMeters: footDepth,
            thicknessMeters: 0.026,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.014,
            bevelMeters: 0.004,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: 0.008,
          }),
          cx,
          0,
          0,
        ),
        // Outer telescoping column sleeve
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.068,
            depthMeters: 0.068,
            thicknessMeters: outerColH,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.008,
            bevelMeters: 0.003,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: 0.032,
          }),
          cx,
          0,
          0,
        ),
        // Upper inner telescoping column stage
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.052,
            depthMeters: 0.052,
            thicknessMeters: innerColH,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.006,
            bevelMeters: 0.002,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: innerColStartY,
          }),
          cx,
          0,
          0,
        ),
        // Top desktop support wing bracket
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.064,
            depthMeters: totalD * 0.78,
            thicknessMeters: 0.024,
            shape: 'rectangle',
            bevelMeters: 0.003,
            lod: 2,
            style,
            yBottomMeters: topBottomY - 0.024,
          }),
          cx,
          0,
          0,
        ),
      );
    }
    // Dual under-top telescoping steel frame crossbars uniting left & right columns
    for (const bz of [-totalD * 0.14, totalD * 0.14] as const) {
      frameParts.push(
        buildStrutMesh({
          start: [-colX, topBottomY - 0.03, bz],
          end: [colX, topBottomY - 0.03, bz],
          widthMeters: 0.036,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }
    // Front-right digital height controller keypad under desktop front lip
    const keypadX = halfW - 0.22;
    const keypadZ = halfD - 0.014;
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.11,
          depthMeters: 0.044,
          thicknessMeters: 0.024,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.006,
          bevelMeters: 0.003,
          lod: 2,
          style,
          yBottomMeters: topBottomY - 0.024,
        }),
        keypadX,
        0,
        keypadZ,
      ),
    );
    if (lod < 2) {
      const btnOffsets: readonly number[] = lod === 0 ? [-0.036, -0.012, 0.012, 0.036] : [-0.028, 0.028];
      for (const bx of btnOffsets) {
        hardwareParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: lod === 0 ? 0.012 : 0.016,
              depthMeters: 0.007,
              thicknessMeters: 0.009,
              shape: 'rectangle',
              bevelMeters: 0.001,
              lod: 2,
              style,
              yBottomMeters: topBottomY - 0.018,
            }),
            keypadX + bx,
            0,
            keypadZ + 0.022,
          ),
        );
      }
    }
    kneeMinX = -colX + 0.06;
    kneeMaxX = colX - 0.06;
  } else {
    // Standard open 4-leg desk with rear crossbar
    addSideLegPair(-halfW + legInsetX);
    addSideLegPair(halfW - legInsetX);
    frameParts.push(
      buildStrutMesh({
        start: [-halfW + legInsetX, 0.14, -halfD + legInsetZ],
        end: [halfW - legInsetX, 0.14, -halfD + legInsetZ],
        widthMeters: 0.028,
        isRound: false,
        lod: 2,
        style,
      }),
    );
  }

  // 3. Optional Rear Modesty Panel
  if (params.hasModestyPanel) {
    const modW = Math.max(0.4, kneeMaxX - kneeMinX);
    const modCenterX = (kneeMinX + kneeMaxX) * 0.5;
    const modH = Math.min(0.36, topBottomY * 0.52);
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: modW,
          depthMeters: 0.018,
          thicknessMeters: modH,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: lod === 0 ? 1 : lod,
          style,
          yBottomMeters: topBottomY - modH - 0.006,
        }),
        modCenterX,
        0,
        -halfD + 0.068,
      ),
    );
  }

  // 4. Optional Cable Grommets on Desktop Rear Edge
  const grommetZ = -halfD + 0.075;
  const grommetXs: readonly number[] =
    totalW >= 1.3 ? [-totalW * 0.28, totalW * 0.28] : [0];
  if (params.hasCableGrommet && lod < 2) {
    const gSegs = Math.max(8, Math.round(resolveCurveSegments(16, lod, style, 8)));
    const grommetRing = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: 0.032 },
        { y: 0.004, radius: 0.031 },
        { y: 0.004, radius: 0.022 },
        { y: 0.001, radius: 0.02 },
        { y: 0.001, radius: 0.002 },
      ],
      radialSegments: gSegs,
      capBottom: true,
      capTop: true,
    });
    for (const gx of grommetXs) {
      hardwareParts.push(translateMesh(grommetRing, gx, totalH - 0.0005, grommetZ));
    }
  }

  // 4b. Optional Under-Desk Rear Steel Cable Management Tray
  if (params.hasCableTray) {
    const trayW = Math.max(0.36, Math.min(totalW * 0.56, kneeMaxX - kneeMinX - 0.06));
    const trayCenterX = (kneeMinX + kneeMaxX) * 0.5;
    const trayZ = -halfD + 0.125;
    const trayBottomY = topBottomY - 0.11;
    // Tray bottom shelf
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: trayW,
          depthMeters: 0.095,
          thicknessMeters: 0.012,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: 2,
          style,
          yBottomMeters: trayBottomY,
        }),
        trayCenterX,
        0,
        trayZ,
      ),
      // Rear vertical lip retaining cords
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: trayW,
          depthMeters: 0.012,
          thicknessMeters: 0.056,
          shape: 'rectangle',
          bevelMeters: 0.001,
          lod: 2,
          style,
          yBottomMeters: trayBottomY + 0.01,
        }),
        trayCenterX,
        0,
        trayZ - 0.042,
      ),
    );
    for (const sx of [-1, 1] as const) {
      hardwareParts.push(
        buildStrutMesh({
          start: [trayCenterX + sx * (trayW * 0.36), trayBottomY + 0.012, trayZ],
          end: [trayCenterX + sx * (trayW * 0.36), topBottomY + 0.004, trayZ],
          widthMeters: 0.018,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }
  }

  // 5. Optional Elevated Monitor Riser Shelf & Overhead Bookcase Hutch
  const hasHutch =
    params.hasHutch && !isLShaped && params.deskStyle !== 'standing-sit-stand';
  const hutchW = totalW * 0.96;
  const hutchD = Math.min(0.24, totalD * 0.34);
  const hutchH = 0.62;
  const hutchCenterZ = -halfD + hutchD * 0.5 + 0.01;
  const hutchWallT = 0.022;
  const hutchTopY = totalH + hutchH;

  if (hasHutch) {
    const innerHutchW = Math.max(0.5, hutchW - hutchWallT * 2);
    const bridgeShelfY = totalH + 0.44;
    const capBottomY = hutchTopY - hutchWallT;
    // Left & right side uprights grounded cleanly on desktop Y = totalH
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: hutchWallT,
            depthMeters: hutchD,
            thicknessMeters: hutchH,
            shape: 'rectangle',
            bevelMeters: 0.003,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: totalH - 0.002,
          }),
          sx * (hutchW * 0.5 - hutchWallT * 0.5),
          0,
          hutchCenterZ,
        ),
      );
    }
    // Rear backing board
    frameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: innerHutchW,
          depthMeters: 0.016,
          thicknessMeters: hutchH - 0.006,
          shape: 'rectangle',
          bevelMeters: 0.001,
          lod: 2,
          style,
          yBottomMeters: totalH,
        }),
        0,
        0,
        hutchCenterZ - hutchD * 0.5 + 0.008,
      ),
      // Bridge shelf above clear monitor alcove
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: innerHutchW,
          depthMeters: hutchD - 0.018,
          thicknessMeters: 0.02,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod: 2,
          style,
          yBottomMeters: bridgeShelfY,
        }),
        0,
        0,
        hutchCenterZ + 0.008,
      ),
      // Top cornice cap plank
      lod < 2
        ? translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: hutchW + 0.012,
              depthMeters: hutchD + 0.01,
              thicknessMeters: hutchWallT,
              shape: 'rounded-rectangle',
              cornerRadiusMeters: 0.006,
              bevelMeters: 0.003,
              lod: 1,
              style,
              yBottomMeters: capBottomY,
            }),
            0,
            0,
            hutchCenterZ,
          )
        : translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: hutchW,
              depthMeters: hutchD,
              thicknessMeters: hutchWallT,
              shape: 'rectangle',
              bevelMeters: 0.002,
              lod: 2,
              style,
              yBottomMeters: capBottomY,
            }),
            0,
            0,
            hutchCenterZ,
          ),
    );
    // Two interior vertical cubby dividers forming 3 upper compartments
    const dividerH = Math.max(0.08, capBottomY - (bridgeShelfY + 0.02) + 0.004);
    for (const dx of [-innerHutchW / 6, innerHutchW / 6] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.018,
            depthMeters: hutchD - 0.02,
            thicknessMeters: dividerH,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: bridgeShelfY + 0.018,
          }),
          dx,
          0,
          hutchCenterZ + 0.006,
        ),
      );
    }
  }

  const riserW = hasHutch
    ? Math.min(totalW * 0.5, hutchW - 0.12)
    : Math.min(totalW * 0.58, 0.86);
  const riserD = hasHutch
    ? Math.min(0.2, totalD * 0.28)
    : Math.min(0.23, totalD * 0.34);
  const riserLegH = 0.092;
  const riserThick = 0.02;
  const riserTopY = totalH + riserLegH + riserThick;
  const riserCenterZ = hasHutch
    ? -halfD + hutchD + riserD * 0.5 + 0.02
    : -halfD + riserD * 0.5 + 0.03;

  if (params.hasMonitorRiser) {
    topParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: riserW,
          depthMeters: riserD,
          thicknessMeters: riserThick,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.01,
          bevelMeters: 0.003,
          lod: lod === 0 ? 1 : lod,
          style,
          yBottomMeters: totalH + riserLegH,
        }),
        0,
        0,
        riserCenterZ,
      ),
    );
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.022,
            depthMeters: riserD - 0.024,
            thicknessMeters: riserLegH,
            shape: 'rectangle',
            bevelMeters: 0.002,
            lod: 2,
            style,
            yBottomMeters: totalH,
          }),
          sx * (riserW * 0.5 - 0.045),
          0,
          riserCenterZ,
        ),
      );
    }
  }

  // 6. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(
    recipe,
    'perimeter-trim',
    designStyle === 'atompunk',
  );
  const statusLightsEnabled = isComponentInstanceEnabled(
    recipe,
    'status-lights',
    designStyle === 'atompunk',
  );

  if (designStyle === 'atompunk' && lod < 2) {
    if (trimEnabled) {
      const trimWidth = readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.012);
      const trimDepth = readComponentParamNumber(recipe, 'perimeter-trim', 'depthMeters', 0.01);
      const profileRaw = readComponentParamString(recipe, 'perimeter-trim', 'profile', 'rounded');
      const profile = profileRaw === 'flat' || profileRaw === 'beveled' ? profileRaw : 'rounded';
      const bezel = buildPerimeterTrimComponent({
        widthMeters: totalW + 0.008,
        spanMeters: totalD + 0.008,
        trimThicknessMeters: Math.max(0.005, trimWidth * 0.55),
        trimDepthMeters: Math.min(topT * 0.85, Math.max(0.01, trimDepth * 1.3)),
        cornerRadiusMeters: 0.068,
        orientation: 'xz',
        profile,
        lod: 1,
        style,
      });
      hardwareParts.push(translateMesh(bezel, 0, topBottomY + topT * 0.5, 0));
    }

    if (statusLightsEnabled) {
      const cluster = buildLightStripComponent({
        orientation: 'horizontal',
        slotCount: 3,
        slotLengthMeters: 0.028,
        slotWidthMeters: 0.008,
        slotDepthMeters: 0.006,
        spacingMeters: 0.018,
        withChromeSurround: true,
        lod: 1,
        style,
      });
      const lightY = apronBottomY + apronH * 0.5;
      const lightZ = halfD - legInsetZ + 0.02;
      builder.addPart({
        partId: 'atompunk-desk-status-pocket',
        parentId: 'desk-frame',
        label: 'Atompunk Desk Console Pocket',
        materialSlot: 'hardware',
        material: createRetroFuturistMaterial('dark-recess', { tintSeed: hardwareSeed }),
        mesh: translateMesh(cluster.darkPocketMesh, 0, lightY, lightZ),
      });
      builder.addPart({
        partId: 'atompunk-desk-status-lenses',
        parentId: 'desk-frame',
        label: 'Atompunk Desk Console Lenses',
        materialSlot: 'top',
        material: createRetroFuturistMaterial('amber-glow', { tintSeed: hardwareSeed }),
        mesh: translateMesh(cluster.glowLensMesh, 0, lightY, lightZ),
      });
      if (cluster.bezelMesh) {
        hardwareParts.push(translateMesh(cluster.bezelMesh, 0, lightY, lightZ));
      }
    }
  }

  const sideGearsEnabled = isComponentInstanceEnabled(
    recipe,
    'side-gears',
    designStyle === 'steampunk',
  );
  const dialEnabled = isComponentInstanceEnabled(
    recipe,
    'pressure-gauge',
    designStyle === 'steampunk',
  );

  if (designStyle === 'steampunk' && lod < 2) {
    hardwareParts.push(
      buildRivetedCornerBracketsMesh({
        widthMeters: totalW,
        heightMeters: topT,
        depthMeters: totalD,
        yBottomMeters: topBottomY,
        bracketLengthMeters: Math.min(0.065, totalD * 0.14),
        thicknessMeters: 0.005,
        includeBottom: true,
        includeTop: false,
      }),
    );

    if (sideGearsEnabled) {
      const gearR = Math.max(
        0.04,
        Math.min(0.09, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.068)),
      );
      const teeth = Math.max(
        8,
        Math.min(16, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 12))),
      );
      const gThick = Math.max(
        0.009,
        Math.min(0.022, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.015)),
      );
      const mainGear = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: gThick,
        teethCount: teeth,
        orientation: 'yz',
        lod: 1,
        style,
      });
      const gearY = topBottomY * 0.56;
      const flankX = halfW + gThick * 0.5 - 0.016;
      for (const sx of [-1, 1] as const) {
        hardwareParts.push(translateMesh(mainGear, sx * flankX, gearY, 0));
      }
    }

    if (dialEnabled) {
      const dialR = Math.max(
        0.026,
        Math.min(0.046, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.036)),
      );
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.018,
        includeStem: true,
        lod: 1,
        style,
      });
      const gx = -halfW + 0.12;
      const gy = totalH + dialR + 0.032;
      const gz = -halfD + 0.09;
      hardwareParts.push(translateMesh(gauge.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-desk-gauge-dial',
        parentId: 'desk-top',
        label: 'Steampunk Drafting Pressure Gauge',
        materialSlot: 'hardware',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: hardwareSeed }),
        mesh: translateMesh(gauge.dialMesh, gx, gy, gz),
      });
    }
  }

  // 7. Assemble Parts
  builder.addPart({
    partId: 'desk-top',
    parentId: null,
    label: 'Desktop Work Surface',
    materialSlot: 'top',
    material: topMaterial,
    mesh: mergeMeshes(topParts),
    pivot: [0, 0, 0],
  });

  builder.addPart({
    partId: 'desk-frame',
    parentId: 'desk-top',
    label: 'Desk Legs & Pedestals',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameParts),
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'desk-hardware',
      parentId: 'desk-frame',
      label: 'Desk Hardware & Grommets',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  // 8. Internal Sockets, Support Surfaces & World Connectors
  builder.addInternalSocket({
    id: 'top-perimeter',
    ownerPartId: 'desk-top',
    socketType: 'edge',
    position: [0, topBottomY + topT * 0.5, 0],
    normal: [0, 1, 0],
    compatibleTags: ['perimeter-trim'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flanks',
    ownerPartId: 'desk-frame',
    socketType: 'surface',
    position: [halfW, topBottomY * 0.56, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'front-apron',
    ownerPartId: 'desk-frame',
    socketType: 'surface',
    position: [0, apronBottomY + apronH * 0.5, halfD - legInsetZ],
    normal: [0, 0, 1],
    compatibleTags: ['light-strip', 'analog-dial'],
    isRequired: false,
  });

  const desktopPolygon: readonly VectorTuple[] = [
    [-halfW + 0.02, totalH, -halfD + 0.02],
    [halfW - 0.02, totalH, -halfD + 0.02],
    [halfW - 0.02, totalH, halfD - 0.02],
    [-halfW + 0.02, totalH, halfD - 0.02],
  ];
  builder.addSupportSurface({
    id: 'desktop',
    polygon: desktopPolygon,
    normal: [0, 1, 0],
    elevationMeters: totalH,
  });

  if (hasHutch) {
    builder.addSupportSurface({
      id: 'hutch-top',
      polygon: [
        [-hutchW * 0.48, hutchTopY, hutchCenterZ - hutchD * 0.46],
        [hutchW * 0.48, hutchTopY, hutchCenterZ - hutchD * 0.46],
        [hutchW * 0.48, hutchTopY, hutchCenterZ + hutchD * 0.46],
        [-hutchW * 0.48, hutchTopY, hutchCenterZ + hutchD * 0.46],
      ],
      normal: [0, 1, 0],
      elevationMeters: hutchTopY,
    });
  }

  if (params.hasMonitorRiser) {
    builder.addSupportSurface({
      id: 'riser-top',
      polygon: [
        [-riserW * 0.48, riserTopY, riserCenterZ - riserD * 0.46],
        [riserW * 0.48, riserTopY, riserCenterZ - riserD * 0.46],
        [riserW * 0.48, riserTopY, riserCenterZ + riserD * 0.46],
        [-riserW * 0.48, riserTopY, riserCenterZ + riserD * 0.46],
      ],
      normal: [0, 1, 0],
      elevationMeters: riserTopY,
    });
  }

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
    position: [0, totalH * 0.5, -halfD],
    rotation: [0, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['wall', 'interior-wall'],
  });
  builder.addConnector({
    id: 'cable-pass',
    type: 'socket',
    position: [grommetXs[0] ?? 0, totalH, grommetZ],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['cable', 'power-cord', 'monitor-cable'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
