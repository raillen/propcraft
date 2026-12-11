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
  SOFA_DEFAULT_PARAMETERS,
  SOFA_GENERATOR_ID,
  SOFA_GENERATOR_VERSION,
  type SofaParameters,
} from '../../../model/families/furniture/sofa';
import {
  buildGearComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildCushionLoftMesh } from '../../shared/loft';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  readDesignParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
  buildTaperedPostMesh,
} from '../../shared/panel';
import {
  buildTaperedChromeConeFootMesh,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildRivetedCornerBracketsMesh,
  buildTurnedVictorianFootMesh,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import {
  buildBambooSofa,
  buildChesterfieldFrame,
  buildCornerThrowPillowMesh,
  buildSlopedArmPrismMesh,
  buildWoodFrameSofa,
  buildWoodSlattedSofa,
  type SofaFrameBuildContext,
  type SofaSpecializedFrameResult,
} from './frame-builders';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

export function generateSofaAsset(
  recipe: AssetRecipe<SofaParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<SofaParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;

  const upholsterySeed = deriveSubSeedInt(
    recipe.seed,
    SOFA_GENERATOR_ID,
    SOFA_GENERATOR_VERSION,
    'upholstery',
  );
  const frameSeed = deriveSubSeedInt(
    recipe.seed,
    SOFA_GENERATOR_ID,
    SOFA_GENERATOR_VERSION,
    'frame',
  );
  const hardwareSeed = deriveSubSeedInt(
    recipe.seed,
    SOFA_GENERATOR_ID,
    SOFA_GENERATOR_VERSION,
    'hardware',
  );

  const isMetalFrame =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';
  const isMetalHardware =
    params.hardwareMaterial.startsWith('metal-') || params.hardwareMaterial === 'fantasy-ornate';

  const rawUpholstery: PartMaterialSpec = {
    preset: params.upholsteryMaterial,
    baseColor: params.upholsteryColor,
    roughness:
      params.upholsteryMaterial === 'leather-grain'
        ? Math.min(0.68, params.roughness * 0.78)
        : Math.max(0.74, params.roughness),
    metalness: 0,
    textureScale:
      params.upholsteryMaterial === 'fabric-woven'
        ? params.textureScale * 1.4
        : params.textureScale,
    wear: params.wearRatio,
    rust: 0,
    colorVariation: params.colorVariation,
    finish: params.upholsteryMaterial === 'leather-grain' ? 'satin' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: upholsterySeed,
  };

  const rawFrame: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: isMetalFrame ? 0.3 : Math.min(0.68, params.roughness * 0.78),
    metalness: params.frameMaterial === 'metal-chrome' ? 0.94 : isMetalFrame ? 0.8 : 0,
    textureScale: params.textureScale * 0.75,
    wear: params.wearRatio * 0.7,
    rust: params.frameMaterial === 'metal-iron' && params.wearRatio > 0.4 ? params.wearRatio * 0.2 : 0,
    colorVariation: params.colorVariation * 0.7,
    finish: isMetalFrame ? 'satin' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: frameSeed,
  };

  const rawHardware: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness: isMetalHardware
      ? params.hardwareMaterial === 'metal-chrome'
        ? 0.15
        : 0.3
      : 0.62,
    metalness: isMetalHardware ? 0.9 : 0,
    textureScale: isMetalHardware ? 1.0 : 1.4,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: 0.04,
    finish: isMetalHardware
      ? params.hardwareMaterial === 'metal-chrome'
        ? 'gloss'
        : 'satin'
      : 'matte',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed,
  };

  const upholsteryMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-leather',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-fabric', rawUpholstery, {
      defaultBaseColor: SOFA_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: SOFA_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: SOFA_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'upholstery'),
    }),
    {
      defaultBaseColor: SOFA_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: SOFA_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: SOFA_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'upholstery') : undefined,
    },
  );

  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawFrame, {
      defaultBaseColor: SOFA_DEFAULT_PARAMETERS.frameColor,
      defaultWear: SOFA_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: SOFA_DEFAULT_PARAMETERS.frameColor,
      defaultWear: SOFA_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: SOFA_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: SOFA_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: SOFA_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: SOFA_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const frameStyle = params.frameStyle ?? 'upholstered';
  const totalW = params.widthMeters;
  const mainD = params.depthMeters;
  const halfW = totalW * 0.5;
  const halfD = mainD * 0.5;
  const hasArms = params.armStyle !== 'armless' || frameStyle !== 'upholstered';
  const armW = hasArms ? params.armWidthMeters : 0;
  const usableW = Math.max(0.44, totalW - 2 * armW);
  const bayCount = Math.max(2, Math.min(4, Math.round(params.seatCount)));
  const bayW = usableW / bayCount;

  const legH = params.legHeightMeters;
  const seatH = params.seatHeightMeters;
  const backH = params.backHeightMeters;
  const deckSpanH = Math.max(0.14, seatH - legH);
  const deckH = Math.max(0.06, deckSpanH * 0.44);
  const cushionThick = Math.max(0.075, deckSpanH - deckH);
  const cushionCrown = Math.min(0.022, cushionThick * 0.16);
  const deckBottomY = legH;
  const deckTopY = deckBottomY + deckH;
  const seatTopY = deckTopY + cushionThick + cushionCrown;

  const backFrameThick = Math.min(0.14, mainD * 0.14);
  const seatDepthUsable = mainD - backFrameThick;
  const seatCenterZ = backFrameThick * 0.5;

  const hasChaise = frameStyle === 'upholstered' && params.layout !== 'standard';
  const chaiseIsLeft = params.layout === 'chaise-left';
  const chaiseSign = chaiseIsLeft ? -1 : 1;
  const chaiseBayIdx = chaiseIsLeft ? 0 : bayCount - 1;
  const chaiseExtraD = hasChaise ? Math.max(0.25, params.chaiseLengthMeters - mainD) : 0;
  const isSectionalL = frameStyle === 'upholstered' && params.layout === 'sectional-l';
  const chaiseDeckW = isSectionalL ? bayW + (hasArms ? armW : 0) : bayW;
  const chaiseCenterX = isSectionalL
    ? chaiseSign * (halfW - chaiseDeckW * 0.5)
    : -usableW * 0.5 + (chaiseBayIdx + 0.5) * bayW;
  const chaiseDeckZ = halfD + chaiseExtraD * 0.5;

  const streamlineProfile = readDesignParamString(recipe, 'streamlineProfile', 'soft-capsule');
  const cornerBoost =
    designStyle === 'atompunk'
      ? streamlineProfile === 'flattened-oval'
        ? 1.7
        : streamlineProfile === 'teardrop'
          ? 1.35
          : 1.15
      : 1.0;

  let effectiveSeatTopY = seatTopY;
  let armTopY =
    params.armStyle === 'tuxedo' && frameStyle === 'upholstered'
      ? backH - 0.008
      : Math.min(backH - 0.05, seatTopY + 0.2);
  const hardwareParts: MeshData[] = [];

  if (frameStyle !== 'upholstered') {
    const ctx: SofaFrameBuildContext = {
      params,
      lod,
      style,
      totalW,
      mainD,
      halfW,
      halfD,
      armW,
      hasArms,
      usableW,
      bayCount,
      bayW,
      legH,
      seatH,
      backH,
      deckH,
      deckBottomY,
      deckTopY,
      cushionThick,
      cushionCrown,
      seatTopY,
      backFrameThick,
      seatDepthUsable,
      seatCenterZ,
    };

    const specialized: SofaSpecializedFrameResult =
      frameStyle === 'chesterfield'
        ? buildChesterfieldFrame(ctx)
        : frameStyle === 'wood-frame'
          ? buildWoodFrameSofa(ctx)
          : frameStyle === 'wood-slatted'
            ? buildWoodSlattedSofa(ctx)
            : buildBambooSofa(ctx);

    armTopY = specialized.armTopY;
    effectiveSeatTopY = specialized.effectiveSeatTopY;
    hardwareParts.push(...specialized.hardwareParts);

    const deckUsesFrame = specialized.deckUsesFrameMaterial || designStyle === 'atompunk';
    const backUsesFrame = specialized.backFrameUsesFrameMaterial || designStyle === 'atompunk';

    builder.addPart({
      partId: 'sofa-deck',
      parentId: null,
      label: 'Sofa Seat Deck',
      materialSlot: deckUsesFrame ? 'frame' : 'upholstery',
      material: deckUsesFrame ? frameMaterial : upholsteryMaterial,
      mesh: mergeMeshes(specialized.deckParts),
      pivot: [0, deckBottomY, 0],
    });

    builder.addPart({
      partId: 'sofa-base',
      parentId: 'sofa-deck',
      label: 'Sofa Base & Legs',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: mergeMeshes(specialized.baseParts),
    });

    builder.addPart({
      partId: 'sofa-back-frame',
      parentId: 'sofa-deck',
      label: 'Sofa Backrest Frame',
      materialSlot: backUsesFrame ? 'frame' : 'upholstery',
      material: backUsesFrame ? frameMaterial : upholsteryMaterial,
      mesh: mergeMeshes(specialized.backFrameParts),
    });

    if (specialized.seatCushionParts.length > 0) {
      builder.addPart({
        partId: 'sofa-seat-cushions',
        parentId: 'sofa-deck',
        label: 'Sofa Seat Cushions',
        materialSlot: 'upholstery',
        material: upholsteryMaterial,
        mesh: mergeMeshes(specialized.seatCushionParts),
      });
    }

    if (specialized.backCushionParts.length > 0) {
      builder.addPart({
        partId: 'sofa-back-cushions',
        parentId: 'sofa-back-frame',
        label: 'Sofa Backrest Cushions',
        materialSlot: 'upholstery',
        material: upholsteryMaterial,
        mesh: mergeMeshes(specialized.backCushionParts),
      });
    }

    if (specialized.armParts.length > 0) {
      builder.addPart({
        partId: 'sofa-armrests',
        parentId: 'sofa-deck',
        label: 'Sofa Armrests',
        materialSlot: specialized.armsUseFrameMaterial ? 'frame' : 'upholstery',
        material: specialized.armsUseFrameMaterial ? frameMaterial : upholsteryMaterial,
        mesh: mergeMeshes(specialized.armParts),
      });
    }
  } else {
    // Upholstered modern / chaise / sectional architecture (strictly non-coplanar, zero Z-fighting)

    // 1. Structural deck (strictly occupies [deckBottomY, deckTopY]; chaise starts at z = +halfD with zero overlap)
    const deckParts: MeshData[] = [
      buildExtrudedPanelMesh({
        widthMeters: totalW,
        depthMeters: mainD,
        thicknessMeters: deckH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: Math.min(0.08, 0.032 * cornerBoost),
        bevelMeters: Math.min(0.012, deckH * 0.14),
        lod,
        style,
        yBottomMeters: deckBottomY,
      }),
    ];

    if (hasChaise) {
      deckParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: Math.max(0.36, chaiseDeckW - 0.004),
            depthMeters: Math.max(0.24, chaiseExtraD),
            thicknessMeters: deckH - 0.002,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: Math.min(0.06, 0.028 * cornerBoost),
            bevelMeters: Math.min(0.01, deckH * 0.12),
            lod,
            style,
            yBottomMeters: deckBottomY + 0.001,
          }),
          chaiseCenterX,
          0,
          chaiseDeckZ,
        ),
      );
    }

    builder.addPart({
      partId: 'sofa-deck',
      parentId: null,
      label: 'Sofa Seat Deck',
      materialSlot: designStyle === 'atompunk' ? 'frame' : 'upholstery',
      material: designStyle === 'atompunk' ? frameMaterial : upholsteryMaterial,
      mesh: mergeMeshes(deckParts),
      pivot: [0, deckBottomY, 0],
    });

    // Lower exposed structural rail strictly BELOW deckBottomY (zero overlap with sofa-deck)
    const railH = Math.min(0.024, Math.max(0.012, legH * 0.25));
    const railBottomY = Math.max(0.01, deckBottomY - railH);
    const frameRailParts: MeshData[] = [
      buildExtrudedPanelMesh({
        widthMeters: totalW - 0.03,
        depthMeters: mainD - 0.03,
        thicknessMeters: Math.max(0.008, deckBottomY - railBottomY - 0.001),
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.024,
        bevelMeters: 0.003,
        lod,
        style,
        yBottomMeters: railBottomY,
      }),
    ];

    if (hasChaise) {
      frameRailParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: Math.max(0.32, chaiseDeckW - 0.03),
            depthMeters: Math.max(0.2, chaiseExtraD - 0.015),
            thicknessMeters: Math.max(0.008, deckBottomY - railBottomY - 0.001),
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.02,
            bevelMeters: 0.003,
            lod,
            style,
            yBottomMeters: railBottomY,
          }),
          chaiseCenterX,
          0,
          chaiseDeckZ - 0.007,
        ),
      );
    }

    // 2. Floor support base (strictly grounded at Y = 0)
    const baseParts: MeshData[] = [...frameRailParts];
    const legInsetX = Math.min(0.11, totalW * 0.06);
    const legInsetZ = Math.min(0.1, mainD * 0.12);
    const legTopY = railBottomY + 0.004;

    const legCoords: [number, number][] = [
      [-halfW + legInsetX, -halfD + legInsetZ],
      [halfW - legInsetX, -halfD + legInsetZ],
      [-halfW + legInsetX, halfD - legInsetZ],
      [halfW - legInsetX, halfD - legInsetZ],
    ];
    if (totalW >= 2.0) {
      legCoords.push([0, -halfD + legInsetZ], [0, halfD - legInsetZ]);
    }
    if (hasChaise) {
      const chaiseFrontZ = halfD + chaiseExtraD - legInsetZ;
      legCoords.push(
        [chaiseCenterX - chaiseDeckW * 0.5 + legInsetX, chaiseFrontZ],
        [chaiseCenterX + chaiseDeckW * 0.5 - legInsetX, chaiseFrontZ],
      );
    }

    if (params.baseStyle === 'plinth') {
      const plinthInset = 0.06;
      baseParts.push(
        buildExtrudedPanelMesh({
          widthMeters: Math.max(0.4, totalW - plinthInset * 2),
          depthMeters: Math.max(0.4, mainD - plinthInset * 2),
          thicknessMeters: legTopY,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.02,
          bevelMeters: 0.004,
          lod,
          style,
          yBottomMeters: 0,
        }),
      );
      if (hasChaise) {
        baseParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: Math.max(0.3, chaiseDeckW - plinthInset * 2),
              depthMeters: Math.max(0.2, chaiseExtraD - plinthInset * 0.5),
              thicknessMeters: legTopY,
              shape: 'rounded-rectangle',
              cornerRadiusMeters: 0.02,
              bevelMeters: 0.004,
              lod,
              style,
              yBottomMeters: 0,
            }),
            chaiseCenterX,
            0,
            chaiseDeckZ - plinthInset * 0.25,
          ),
        );
      }
    } else if (params.baseStyle === 'metal-sled') {
      const tubeW = 0.024;
      const sledPositionsX = [-halfW + legInsetX, halfW - legInsetX];
      if (totalW >= 2.2) sledPositionsX.push(0);
      for (const sx of sledPositionsX) {
        const zBack = -halfD + legInsetZ;
        const isChaiseEdge =
          isSectionalL && Math.abs(sx - chaiseSign * (halfW - legInsetX)) < 0.05;
        const zFront = isChaiseEdge ? halfD + chaiseExtraD - legInsetZ : halfD - legInsetZ;
        const runnerY = tubeW * 0.5;
        baseParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: tubeW,
              depthMeters: zFront - zBack + tubeW,
              thicknessMeters: tubeW,
              shape: 'rectangle',
              bevelMeters: 0.002,
              lod,
              style,
              yBottomMeters: 0,
            }),
            sx,
            0,
            (zBack + zFront) * 0.5,
          ),
        );
        baseParts.push(
          buildStrutMesh({
            start: [sx, runnerY, zBack],
            end: [sx, legTopY, zBack],
            widthMeters: tubeW,
            isRound: false,
            lod,
            style,
          }),
          buildStrutMesh({
            start: [sx, runnerY, zFront],
            end: [sx, legTopY, zFront],
            widthMeters: tubeW,
            isRound: false,
            lod,
            style,
          }),
        );
      }
      if (hasChaise) {
        const chaiseRunnerXs = isSectionalL
          ? [chaiseCenterX - chaiseSign * (chaiseDeckW * 0.5 - legInsetX)]
          : [
              chaiseCenterX - (chaiseDeckW * 0.5 - legInsetX),
              chaiseCenterX + (chaiseDeckW * 0.5 - legInsetX),
            ];
        const zStart = halfD - legInsetZ;
        const zEnd = halfD + chaiseExtraD - legInsetZ;
        for (const rx of chaiseRunnerXs) {
          baseParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: tubeW,
                depthMeters: zEnd - zStart + tubeW,
                thicknessMeters: tubeW,
                shape: 'rectangle',
                bevelMeters: 0.002,
                lod,
                style,
                yBottomMeters: 0,
              }),
              rx,
              0,
              (zStart + zEnd) * 0.5,
            ),
            buildStrutMesh({
              start: [rx, tubeW * 0.5, zEnd],
              end: [rx, legTopY, zEnd],
              widthMeters: tubeW,
              isRound: false,
              lod,
              style,
            }),
          );
        }
      }
    } else if (params.baseStyle === 'bun-feet' || designStyle === 'steampunk') {
      const topR = Math.min(0.042, legH * 0.36);
      const botR = Math.min(0.026, topR * 0.65);
      const footMesh = buildTurnedVictorianFootMesh({
        topRadiusMeters: topR,
        bottomRadiusMeters: botR,
        heightMeters: legTopY,
        yBottomMeters: 0,
        lod,
        style,
      });
      for (const [lx, lz] of legCoords) {
        baseParts.push(translateMesh(footMesh, lx, 0, lz));
      }
    } else {
      for (const [lx, lz] of legCoords) {
        const splayX = lx === 0 ? 0 : Math.sign(lx) * Math.min(0.032, legH * 0.2);
        const splayZ = Math.sign(lz) * Math.min(0.026, legH * 0.16);
        if (designStyle === 'atompunk') {
          hardwareParts.push(
            buildTaperedChromeConeFootMesh({
              topPosition: [lx, legTopY, lz],
              bottomPosition: [lx + splayX, 0, lz + splayZ],
              topRadiusMeters: 0.024,
              bottomRadiusMeters: 0.011,
              lod,
              style,
            }),
          );
        } else {
          baseParts.push(
            buildTaperedPostMesh({
              bottomWidthMeters: 0.024,
              bottomDepthMeters: 0.024,
              topWidthMeters: 0.046,
              topDepthMeters: 0.046,
              heightMeters: legTopY,
              bottomCenterX: lx + splayX,
              bottomCenterZ: lz + splayZ,
              topCenterX: lx,
              topCenterZ: lz,
              yBottomMeters: 0,
              isRound: true,
              lod,
              style,
            }),
          );
          if (lod === 0) {
            hardwareParts.push(
              translateMesh(
                buildRevolutionSurfaceMesh({
                  profile: [
                    { y: 0, radius: 0.013 },
                    { y: Math.min(0.024, legH * 0.2), radius: 0.015 },
                  ],
                  radialSegments: 8,
                  capBottom: true,
                  capTop: true,
                }),
                lx + splayX,
                0,
                lz + splayZ,
              ),
            );
          }
        }
      }
    }

    builder.addPart({
      partId: 'sofa-base',
      parentId: 'sofa-deck',
      label: 'Sofa Base & Legs',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: mergeMeshes(baseParts),
    });

    // 3. Rear backrest shell (strictly ON TOP of deckTopY, inset 0.004 m from outer perimeter -> ZERO Z-fighting)
    const backShellH = Math.max(0.2, backH - deckTopY - 0.02);
    const backShellZ = -halfD + backFrameThick * 0.5 + 0.004;
    const backShellParts: MeshData[] = [
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: totalW - 0.012,
          depthMeters: backFrameThick,
          thicknessMeters: backShellH,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: Math.min(0.05, 0.026 * cornerBoost),
          bevelMeters: 0.012,
          lod,
          style,
          yBottomMeters: deckTopY,
        }),
        0,
        0,
        backShellZ,
      ),
    ];

    if (isSectionalL) {
      const returnWallThick = Math.max(0.11, backFrameThick);
      const returnWallH = Math.max(0.18, backH - deckTopY - 0.04);
      const zStart = -halfD + backFrameThick + 0.012;
      const zEnd = halfD + chaiseExtraD - 0.006;
      backShellParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: returnWallThick,
            depthMeters: Math.max(0.3, zEnd - zStart),
            thicknessMeters: returnWallH,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.028,
            bevelMeters: 0.012,
            lod,
            style,
            yBottomMeters: deckTopY,
          }),
          halfW - returnWallThick * 0.5 - 0.004,
          0,
          (zStart + zEnd) * 0.5,
        ),
      );
    }

    builder.addPart({
      partId: 'sofa-back-frame',
      parentId: 'sofa-deck',
      label: 'Sofa Backrest Shell',
      materialSlot: designStyle === 'atompunk' ? 'frame' : 'upholstery',
      material: designStyle === 'atompunk' ? frameMaterial : upholsteryMaterial,
      mesh: mergeMeshes(backShellParts),
    });

    // 4. Seat Cushions (individual bays or continuous single bench cushion + optional chaise)
    const cushionGap = 0.014;
    const isBench = params.seatStyle === 'bench-single';
    const seatCushions: MeshData[] = [];
    const cushionSpecs: { cx: number; cz: number; width: number; depth: number }[] = [];

    if (isBench && !hasChaise) {
      cushionSpecs.push({
        cx: 0,
        cz: seatCenterZ,
        width: Math.max(0.42, usableW - cushionGap),
        depth: seatDepthUsable - 0.02,
      });
    } else if (isBench && hasChaise) {
      const regularWidth = Math.max(0.42, (bayCount - 1) * bayW - cushionGap);
      const regularCenterX = chaiseIsLeft
        ? -usableW * 0.5 + (bayCount + 1) * 0.5 * bayW
        : -usableW * 0.5 + (bayCount - 1) * 0.5 * bayW;
      cushionSpecs.push(
        {
          cx: regularCenterX,
          cz: seatCenterZ,
          width: regularWidth,
          depth: seatDepthUsable - 0.02,
        },
        {
          cx: -usableW * 0.5 + (chaiseBayIdx + 0.5) * bayW,
          cz: seatCenterZ + chaiseExtraD * 0.5,
          width: Math.max(0.36, bayW - cushionGap),
          depth: seatDepthUsable + chaiseExtraD - 0.02,
        },
      );
    } else {
      for (let i = 0; i < bayCount; i += 1) {
        const bayCenterX = -usableW * 0.5 + (i + 0.5) * bayW;
        const isChaiseBay = hasChaise && i === chaiseBayIdx;
        cushionSpecs.push({
          cx: bayCenterX,
          cz: isChaiseBay ? seatCenterZ + chaiseExtraD * 0.5 : seatCenterZ,
          width: Math.max(0.36, bayW - cushionGap),
          depth: isChaiseBay ? seatDepthUsable + chaiseExtraD - 0.02 : seatDepthUsable - 0.02,
        });
      }
    }

    for (const spec of cushionSpecs) {
      const cornerR = Math.min(0.065, spec.width * 0.14);
      const cMesh = buildCushionLoftMesh({
        widthMeters: spec.width,
        depthMeters: spec.depth,
        thicknessMeters: cushionThick,
        cornerRadiusMeters: cornerR,
        crownHeightMeters: cushionCrown,
        yBottomMeters: deckTopY - 0.003,
        lod,
        style,
      });
      seatCushions.push(translateMesh(cMesh, spec.cx, 0, spec.cz));

      if (params.hasPiping && lod === 0) {
        const piping = buildPerimeterTrimComponent({
          widthMeters: spec.width - 0.006,
          spanMeters: spec.depth - 0.006,
          trimThicknessMeters: 0.0055,
          trimDepthMeters: 0.007,
          cornerRadiusMeters: Math.max(0.015, cornerR - 0.004),
          orientation: 'xz',
          profile: 'rounded',
          lod: 1,
          style,
        });
        hardwareParts.push(
          translateMesh(piping, spec.cx, deckTopY + cushionThick - 0.009, spec.cz),
        );
      }
    }

    builder.addPart({
      partId: 'sofa-seat-cushions',
      parentId: 'sofa-deck',
      label: 'Sofa Seat Cushions',
      materialSlot: 'upholstery',
      material: upholsteryMaterial,
      mesh: mergeMeshes(seatCushions),
    });

    // 5. Backrest Cushions / Tufted Panel / Channel Ribs
    const backClearH = Math.max(0.24, backH - seatTopY + 0.04);
    const backCushionParts: MeshData[] = [];
    // Flush against rear shell front face (-halfD + backFrameThick + 0.004)
    const backRestZ = -halfD + backFrameThick + 0.052;
    let backFrontSurfaceZ = backRestZ + 0.16;

    if (params.backStyle === 'tight-tufted') {
      const bolsterThick = 0.14;
      const rawBack = buildCushionLoftMesh({
        widthMeters: usableW - 0.02,
        depthMeters: backClearH,
        thicknessMeters: bolsterThick,
        cornerRadiusMeters: 0.055,
        crownHeightMeters: 0.026,
        yBottomMeters: 0,
        lod,
        style,
      });
      backCushionParts.push(
        translateMesh(
          rotateMeshEulerXYZ(rawBack, degreesToRadians(82), 0, 0),
          0,
          seatTopY + backClearH * 0.45,
          backRestZ,
        ),
      );
      backFrontSurfaceZ = backRestZ + (bolsterThick + 0.026) * Math.sin(degreesToRadians(82)) + 0.014;

      if (lod < 2) {
        const tuftCols = bayCount * 2 + 1;
        const tuftRows = 2;
        const btnSegs = Math.max(6, Math.round(resolveCurveSegments(10, lod, style, 6)));
        const btnMesh = rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.011 },
              { y: 0.007, radius: 0.012 },
              { y: 0.011, radius: 0.005 },
            ],
            radialSegments: btnSegs,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        );
        for (let r = 0; r < tuftRows; r += 1) {
          const ty = seatTopY + backClearH * (0.28 + r * 0.36);
          const colCount = r % 2 === 0 ? tuftCols : tuftCols - 1;
          for (let c = 0; c < colCount; c += 1) {
            const tx =
              -usableW * 0.42 +
              (c / Math.max(1, colCount - 1)) * (usableW * 0.84);
            hardwareParts.push(translateMesh(btnMesh, tx, ty, backFrontSurfaceZ - 0.015));
          }
        }
      }
    } else if (params.backStyle === 'channel-ribbed') {
      const channelCount = lod === 2 ? bayCount : bayCount * (lod === 0 ? 3 : 2);
      const channelW = (usableW - 0.02) / channelCount;
      for (let i = 0; i < channelCount; i += 1) {
        const cx = -(usableW - 0.02) * 0.5 + (i + 0.5) * channelW;
        const rib = buildCushionLoftMesh({
          widthMeters: Math.max(0.08, channelW - 0.006),
          depthMeters: backClearH,
          thicknessMeters: 0.125,
          cornerRadiusMeters: Math.min(0.042, channelW * 0.32),
          crownHeightMeters: 0.022,
          yBottomMeters: 0,
          lod: lod === 0 ? 1 : lod,
          style,
        });
        backCushionParts.push(
          translateMesh(
            rotateMeshEulerXYZ(rib, degreesToRadians(80), 0, 0),
            cx,
            seatTopY + backClearH * 0.45,
            backRestZ,
          ),
        );
      }
      backFrontSurfaceZ = backRestZ + (0.125 + 0.022) * Math.sin(degreesToRadians(80)) + 0.018;
    } else {
      // Loose pillow cushions matching seat bays
      const looseThick = 0.145;
      const looseCrown = 0.028;
      for (let i = 0; i < bayCount; i += 1) {
        const bx = -usableW * 0.5 + (i + 0.5) * bayW;
        const pillow = buildCushionLoftMesh({
          widthMeters: Math.max(0.36, bayW - 0.018),
          depthMeters: backClearH,
          thicknessMeters: looseThick,
          cornerRadiusMeters: Math.min(0.07, bayW * 0.15),
          crownHeightMeters: looseCrown,
          yBottomMeters: 0,
          lod,
          style,
        });
        backCushionParts.push(
          translateMesh(
            rotateMeshEulerXYZ(pillow, degreesToRadians(77), 0, 0),
            bx,
            seatTopY + backClearH * 0.44,
            backRestZ,
          ),
        );
      }
      backFrontSurfaceZ =
        backRestZ + (looseThick + looseCrown) * Math.sin(degreesToRadians(77)) + 0.025;
    }

    // L-sectional return backrest cushion along the chaise outer wall (starts cleanly ahead of rear back cushions)
    if (isSectionalL) {
      const returnStartZ = backFrontSurfaceZ + 0.04;
      const returnEndZ = halfD + chaiseExtraD - 0.06;
      const returnLen = Math.max(0.35, returnEndZ - returnStartZ);
      const sidePillow = buildCushionLoftMesh({
        widthMeters: returnLen,
        depthMeters: backClearH * 0.9,
        thicknessMeters: 0.13,
        cornerRadiusMeters: 0.05,
        crownHeightMeters: 0.02,
        yBottomMeters: 0,
        lod,
        style,
      });
      const oriented = rotateMeshEulerXYZ(
        sidePillow,
        degreesToRadians(78),
        degreesToRadians(-90),
        0,
      );
      backCushionParts.push(
        translateMesh(
          oriented,
          halfW - backFrameThick - 0.058,
          seatTopY + backClearH * 0.4,
          (returnStartZ + returnEndZ) * 0.5,
        ),
      );
    }

    // Decorative corner throw pillows (strictly IN FRONT of backrest cushion front face, zero clipping!)
    if (params.hasThrowPillows && hasArms && lod < 2) {
      const pillowSize = Math.min(0.32, backClearH * 0.78);
      for (const sx of [-1, 1] as const) {
        const rightClearX = isSectionalL
          ? halfW - backFrameThick - 0.22
          : usableW * 0.5;
        const sideClearX = sx > 0 ? rightClearX : usableW * 0.5;
        backCushionParts.push(
          buildCornerThrowPillowMesh({
            side: sx,
            seatTopY,
            backFrontZ: backFrontSurfaceZ,
            armClearX: sideClearX,
            maxFrontZ: halfD - 0.04,
            pillowSizeMeters: pillowSize,
            lod,
            style,
          }),
        );
      }
    }

    builder.addPart({
      partId: 'sofa-back-cushions',
      parentId: 'sofa-back-frame',
      label: 'Sofa Backrest Cushions',
      materialSlot: 'upholstery',
      material: upholsteryMaterial,
      mesh: mergeMeshes(backCushionParts),
    });

    // 6. Armrests (strictly ON TOP of deckTopY, inset 0.004 m from outer edges, strictly ahead of back-frame -> ZERO Z-fighting!)
    const armParts: MeshData[] = [];
    if (hasArms) {
      const armSides: readonly (-1 | 1)[] = isSectionalL ? [-1] : [-1, 1];
      const armZBack = -halfD + backFrameThick + 0.01;
      const armZFront = halfD - 0.005;
      const armDepth = Math.max(0.36, armZFront - armZBack);
      const armCenterZ = (armZBack + armZFront) * 0.5;
      const armAboveDeckH = Math.max(0.14, armTopY - deckTopY);
      const armInsetW = Math.max(0.06, armW - 0.008);

      for (const sx of armSides) {
        const ax = sx * (halfW - armW * 0.5 - 0.002);

        if (params.armStyle === 'rolled') {
          const rollR = Math.min(armInsetW * 0.56, 0.105);
          const bodyH = Math.max(0.08, armAboveDeckH - rollR * 1.1);
          armParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: armInsetW * 0.86,
                depthMeters: armDepth,
                thicknessMeters: bodyH,
                shape: 'rounded-rectangle',
                cornerRadiusMeters: 0.024,
                bevelMeters: 0.01,
                lod,
                style,
                yBottomMeters: deckTopY,
              }),
              ax,
              0,
              armCenterZ,
            ),
          );
          const rollSegs = Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));
          const rollRaw = buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: rollR * 0.84 },
              { y: 0.02, radius: rollR },
              { y: armDepth - 0.02, radius: rollR },
              { y: armDepth, radius: rollR * 0.84 },
            ],
            radialSegments: rollSegs,
            capBottom: true,
            capTop: true,
          });
          armParts.push(
            translateMesh(
              rotateMeshEulerXYZ(rollRaw, Math.PI * 0.5, 0, 0),
              ax + sx * rollR * 0.14,
              deckTopY + bodyH + rollR * 0.55,
              armZBack,
            ),
          );
        } else if (params.armStyle === 'sloped') {
          // Single continuous clean trapezoidal sloped arm prism (ZERO stacked boxes, ZERO Z-fighting!)
          const rearH = Math.min(backH - deckTopY - 0.05, armAboveDeckH + 0.07);
          const frontH = Math.max(0.12, armAboveDeckH * 0.72);
          armParts.push(
            translateMesh(
              buildSlopedArmPrismMesh({
                widthMeters: armInsetW,
                depthMeters: armDepth,
                rearHeightMeters: rearH,
                frontHeightMeters: frontH,
                yBottomMeters: deckTopY,
              }),
              ax,
              0,
              armCenterZ,
            ),
          );
        } else {
          // Architectural track arm sitting strictly on top of deckTopY
          armParts.push(
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: armInsetW,
                depthMeters: armDepth,
                thicknessMeters: armAboveDeckH,
                shape: 'rounded-rectangle',
                cornerRadiusMeters: Math.min(0.036, 0.022 * cornerBoost),
                bevelMeters: Math.min(0.012, armInsetW * 0.14),
                lod,
                style,
                yBottomMeters: deckTopY,
              }),
              ax,
              0,
              armCenterZ,
            ),
          );
        }
      }

      builder.addPart({
        partId: 'sofa-armrests',
        parentId: 'sofa-deck',
        label: 'Sofa Armrests',
        materialSlot: 'upholstery',
        material: upholsteryMaterial,
        mesh: mergeMeshes(armParts),
      });
    }
  }

  // 7. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(
    recipe,
    'base-perimeter-trim',
    designStyle === 'atompunk',
  );
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimWidth = readComponentParamNumber(recipe, 'base-perimeter-trim', 'widthMeters', 0.014);
    const trimDepth = readComponentParamNumber(recipe, 'base-perimeter-trim', 'depthMeters', 0.01);
    const profileRaw = readComponentParamString(recipe, 'base-perimeter-trim', 'profile', 'rounded');
    const profile = profileRaw === 'flat' || profileRaw === 'beveled' ? profileRaw : 'rounded';
    const rimH = Math.min(deckH * 0.65, Math.max(0.012, trimDepth * 1.4));
    const bezel = buildPerimeterTrimComponent({
      widthMeters: totalW + 0.008,
      spanMeters: mainD + 0.008,
      trimThicknessMeters: Math.max(0.005, trimWidth * 0.55),
      trimDepthMeters: rimH,
      cornerRadiusMeters: Math.min(0.08, 0.032 * cornerBoost),
      orientation: 'xz',
      profile,
      lod,
      style,
    });
    hardwareParts.push(translateMesh(bezel, 0, deckBottomY + (deckH - rimH) * 0.45, 0));
  }

  const sideGearsEnabled = isComponentInstanceEnabled(
    recipe,
    'side-gears',
    designStyle === 'steampunk',
  );
  if (designStyle === 'steampunk' && lod < 2) {
    hardwareParts.push(
      buildRivetedCornerBracketsMesh({
        widthMeters: totalW,
        heightMeters: deckH,
        depthMeters: mainD,
        yBottomMeters: deckBottomY,
        bracketLengthMeters: Math.min(0.085, deckH * 0.85),
        thicknessMeters: 0.006,
        includeBottom: true,
        includeTop: false,
      }),
    );

    if (sideGearsEnabled) {
      const requestedR = readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.08);
      const teeth = Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 14));
      const thick = readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.018);
      const gearR = Math.max(0.035, Math.min(0.11, requestedR));
      const mateR = gearR * 0.62;
      const gThick = Math.max(0.008, Math.min(0.03, thick));
      const mainGear = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: gThick,
        teethCount: teeth,
        orientation: 'yz',
        lod,
        style,
      });
      const mateGear = buildGearComponent({
        outerRadiusMeters: mateR,
        thicknessMeters: gThick * 0.85,
        teethCount: Math.max(8, Math.round(teeth * 0.72)),
        orientation: 'yz',
        lod,
        style,
      });
      const gearY = deckBottomY + deckH * 0.55;
      const flankX = halfW + gThick * 0.5 + 0.004;
      const pairDist = (gearR + mateR) * 0.88;
      for (const sx of [-1, 1] as const) {
        hardwareParts.push(
          translateMesh(mainGear, sx * flankX, gearY, pairDist * 0.35),
          translateMesh(mateGear, sx * (flankX + 0.002), gearY + gearR * 0.26, -pairDist * 0.6),
        );
      }
    }
  }

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'sofa-hardware',
      parentId: 'sofa-deck',
      label: 'Sofa Hardware & Trim',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  // 8. Internal sockets, support surfaces, and world connectors
  builder.addInternalSocket({
    id: 'base-perimeter',
    ownerPartId: 'sofa-deck',
    socketType: 'edge',
    position: [0, deckBottomY + deckH * 0.5, 0],
    normal: [0, 1, 0],
    compatibleTags: ['perimeter-trim'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flanks',
    ownerPartId: 'sofa-deck',
    socketType: 'surface',
    position: [halfW, deckBottomY + deckH * 0.55, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  const seatHalfW = usableW * 0.48;
  const seatMinZ = -halfD + backFrameThick + 0.04;
  const seatMaxZ = halfD - 0.04;
  const seatPolygon: readonly VectorTuple[] = [
    [-seatHalfW, effectiveSeatTopY, seatMinZ],
    [seatHalfW, effectiveSeatTopY, seatMinZ],
    [seatHalfW, effectiveSeatTopY, seatMaxZ],
    [-seatHalfW, effectiveSeatTopY, seatMaxZ],
  ];
  builder.addSupportSurface({
    id: 'seat',
    polygon: seatPolygon,
    normal: [0, 1, 0],
    elevationMeters: effectiveSeatTopY,
  });

  if (hasChaise) {
    const cMinX = chaiseCenterX - bayW * 0.46;
    const cMaxX = chaiseCenterX + bayW * 0.46;
    const cMaxZ = halfD + chaiseExtraD - 0.04;
    builder.addSupportSurface({
      id: 'chaise',
      polygon: [
        [cMinX, effectiveSeatTopY, seatMaxZ],
        [cMaxX, effectiveSeatTopY, seatMaxZ],
        [cMaxX, effectiveSeatTopY, cMaxZ],
        [cMinX, effectiveSeatTopY, cMaxZ],
      ],
      normal: [0, 1, 0],
      elevationMeters: effectiveSeatTopY,
    });
  }

  if (hasArms) {
    const armSides: readonly (-1 | 1)[] = isSectionalL ? [-1] : [-1, 1];
    for (const sx of armSides) {
      const id = sx < 0 ? 'arm-left' : 'arm-right';
      const axMin = sx < 0 ? -halfW : halfW - armW;
      const axMax = sx < 0 ? -halfW + armW : halfW;
      builder.addSupportSurface({
        id,
        polygon: [
          [axMin, armTopY, -halfD + 0.04],
          [axMax, armTopY, -halfD + 0.04],
          [axMax, armTopY, halfD - 0.04],
          [axMin, armTopY, halfD - 0.04],
        ],
        normal: [0, 1, 0],
        elevationMeters: armTopY,
      });
    }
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
    position: [0, backH * 0.5, -halfD],
    rotation: [0, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['wall', 'interior-wall'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
