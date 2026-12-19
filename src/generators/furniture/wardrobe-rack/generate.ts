import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { createComponentRng, deriveSubSeedInt } from '../../../core/random/prng';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import {
  WARDROBE_RACK_DEFAULT_PARAMETERS,
  WARDROBE_RACK_GENERATOR_ID,
  WARDROBE_RACK_GENERATOR_VERSION,
  type WardrobeRackParameters,
} from '../../../model/families/furniture/wardrobe-rack';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
  buildValveComponent,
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
} from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function buildPipeCollar(
  radius: number,
  height: number,
  radialSegments: number,
): MeshData {
  return buildRevolutionSurfaceMesh({
    profile: [
      { y: -height * 0.5, radius: radius * 1.15 },
      { y: -height * 0.3, radius: radius * 1.38 },
      { y: height * 0.3, radius: radius * 1.38 },
      { y: height * 0.5, radius: radius * 1.15 },
    ],
    radialSegments,
    capBottom: true,
    capTop: true,
  });
}

function buildCasterAssembly(
  x: number,
  z: number,
  wheelR: number,
  stemTopY: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  if (lod === 2) {
    return buildStrutMesh({
      start: [x, 0, z],
      end: [x, stemTopY + 0.002, z],
      widthMeters: wheelR * 1.9,
      isRound: false,
      lod: 2,
      style,
    });
  }
  const parts: MeshData[] = [];
  const wheelHalfT = 0.0085;
  // Wheel cylinder aligned along X axis so lowest rim touches strictly at Y = 0
  const rawWheel = buildRevolutionSurfaceMesh({
    profile: [
      { y: -wheelHalfT, radius: wheelR },
      { y: wheelHalfT, radius: wheelR },
    ],
    radialSegments: lod === 0 ? 10 : 6,
    capBottom: true,
    capTop: true,
  });
  parts.push(translateMesh(rotateMeshEulerXYZ(rawWheel, 0, 0, Math.PI * 0.5), x, wheelR, z));

  const yokeTopY = wheelR * 1.95;
  if (lod === 0) {
    // Twin fork arms shrouding the caster wheel + axle bolt + rear lock-brake tab
    for (const sx of [-1, 1] as const) {
      parts.push(
        buildStrutMesh({
          start: [x + sx * (wheelHalfT + 0.003), wheelR, z],
          end: [x + sx * 0.007, yokeTopY, z],
          widthMeters: 0.0045,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }
    // Horizontal wheel axle pin
    parts.push(
      buildStrutMesh({
        start: [x - (wheelHalfT + 0.005), wheelR, z],
        end: [x + (wheelHalfT + 0.005), wheelR, z],
        widthMeters: 0.0055,
        isRound: true,
        lod: 2,
        style,
      }),
      // Caster brake pedal tab extending slightly behind wheel rim
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.016,
          depthMeters: 0.014,
          thicknessMeters: 0.0035,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: yokeTopY - 0.008,
        }),
        x,
        0,
        z - wheelR * 0.88,
      ),
    );
  } else {
    parts.push(
      buildStrutMesh({
        start: [x, wheelR, z],
        end: [x, yokeTopY, z],
        widthMeters: 0.011,
        isRound: false,
        lod: 2,
        style,
      }),
    );
  }

  // Swivel bearing collar & threaded mounting sleeve connecting cleanly into base skid
  parts.push(
    translateMesh(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: yokeTopY - 0.003, radius: 0.014 },
          { y: yokeTopY + 0.006, radius: 0.014 },
          { y: stemTopY + 0.002, radius: 0.01 },
        ],
        radialSegments: lod === 0 ? 8 : 6,
        capBottom: true,
        capTop: false,
      }),
      x,
      0,
      z,
    ),
  );

  return mergeMeshes(parts);
}

function buildHangerAssembly(
  cx: number,
  railY: number,
  railZ: number,
  railRadius: number,
  tiltRad: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): { readonly hookMesh: MeshData; readonly bodyMesh: MeshData } {
  const hookR = railRadius + 0.0035;
  const neckY = railY - 0.04;
  const hookPath: readonly VectorTuple[] =
    lod === 0
      ? [
          [0, railY - 0.004, railZ + hookR],
          [0, railY + hookR + 0.004, railZ + hookR * 0.55],
          [0, railY + hookR + 0.004, railZ - hookR * 0.55],
          [0, neckY + 0.004, railZ],
        ]
      : [
          [0, railY + hookR + 0.003, railZ + hookR * 0.7],
          [0, railY + hookR + 0.003, railZ - hookR * 0.5],
          [0, neckY + 0.004, railZ],
        ];
  const hookParts: MeshData[] = [
    buildSweepTubeMesh({
      path: hookPath,
      radiusXMeters: 0.0024,
      capEnds: true,
      lod: 2,
      style,
    }),
  ];
  if (lod === 0) {
    // Turned swivel ferrule collar at top of wooden hanger neck
    hookParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.0055 },
            { y: 0.009, radius: 0.0042 },
          ],
          radialSegments: 6,
          capBottom: true,
          capTop: true,
        }),
        0,
        neckY - 0.002,
        railZ,
      ),
    );
  }
  const hookMesh = translateMesh(mergeMeshes(hookParts), cx, 0, 0);

  // Contoured curved wishbone wooden shoulder arch + trouser crossbar
  const shoulderHalfW = 0.195;
  const tipY = railY - 0.122;
  const midY = railY - 0.064;
  const barY = railY - 0.128;
  const shoulderArchPath: readonly VectorTuple[] =
    lod === 0
      ? [
          [-shoulderHalfW, tipY, railZ],
          [-shoulderHalfW * 0.5, midY, railZ],
          [0, neckY - 0.006, railZ],
          [shoulderHalfW * 0.5, midY, railZ],
          [shoulderHalfW, tipY, railZ],
        ]
      : [
          [-shoulderHalfW, tipY, railZ],
          [0, neckY - 0.006, railZ],
          [shoulderHalfW, tipY, railZ],
        ];

  const bodyParts: MeshData[] = [
    buildSweepTubeMesh({
      path: shoulderArchPath,
      radiusXMeters: 0.0085,
      capEnds: true,
      lod: 2,
      style,
    }),
    buildStrutMesh({
      start: [-shoulderHalfW + 0.012, barY, railZ],
      end: [shoulderHalfW - 0.012, barY, railZ],
      widthMeters: 0.008,
      isRound: false,
      lod: 2,
      style,
    }),
  ];
  if (lod === 0) {
    // Central carved neck block tying the curved shoulders cleanly to the brass ferrule
    bodyParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.036,
          depthMeters: 0.018,
          thicknessMeters: 0.022,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: 0,
        }),
        0,
        neckY - 0.02,
        railZ,
      ),
    );
  }

  const bodyRaw = mergeMeshes(bodyParts);
  const rotatedBody = Math.abs(tiltRad) > 1e-5
    ? translateMesh(
        rotateMeshEulerXYZ(translateMesh(bodyRaw, 0, -railY, -railZ), tiltRad, 0, 0),
        cx,
        railY,
        railZ,
      )
    : translateMesh(bodyRaw, cx, 0, 0);

  return { hookMesh, bodyMesh: rotatedBody };
}

export function generateWardrobeRackAsset(
  recipe: AssetRecipe<WardrobeRackParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<WardrobeRackParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const lod = recipe.lod;

  const frameSeed = deriveSubSeedInt(recipe.seed, WARDROBE_RACK_GENERATOR_ID, WARDROBE_RACK_GENERATOR_VERSION, 'frame');
  const shelfSeed = deriveSubSeedInt(recipe.seed, WARDROBE_RACK_GENERATOR_ID, WARDROBE_RACK_GENERATOR_VERSION, 'shelf');
  const accentSeed = deriveSubSeedInt(recipe.seed, WARDROBE_RACK_GENERATOR_ID, WARDROBE_RACK_GENERATOR_VERSION, 'accent');

  const rawFrame: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: params.frameMaterial.startsWith('metal-') ? Math.max(0.14, params.roughness * 0.7) : params.roughness,
    metalness: params.frameMaterial === 'metal-chrome' ? 0.95 : params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate' ? 0.85 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.frameMaterial.startsWith('metal-') ? params.wearRatio * 0.22 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.frameMaterial === 'metal-chrome' ? 'gloss' : params.finish,
    grainDirection: 'vertical',
    tintSeed: frameSeed,
  };

  const rawShelf: PartMaterialSpec = {
    preset: params.shelfMaterial,
    baseColor: params.shelfColor,
    roughness: params.shelfMaterial.startsWith('metal-') ? Math.max(0.28, params.roughness * 0.75) : params.roughness,
    metalness: params.shelfMaterial.startsWith('metal-') ? 0.8 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.8,
    rust: params.shelfMaterial.startsWith('metal-') ? params.wearRatio * 0.18 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: shelfSeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: params.accentMaterial,
    baseColor: params.accentColor,
    roughness: params.accentMaterial === 'metal-chrome' ? 0.14 : Math.max(0.2, params.roughness * 0.65),
    metalness: params.accentMaterial === 'metal-chrome' ? 0.95 : 0.88,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.5,
    rust: params.wearRatio * 0.12,
    colorVariation: params.colorVariation * 0.4,
    finish: params.accentMaterial === 'metal-chrome' ? 'gloss' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawFrame, {
      defaultBaseColor: WARDROBE_RACK_DEFAULT_PARAMETERS.frameColor,
      defaultWear: WARDROBE_RACK_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: WARDROBE_RACK_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: WARDROBE_RACK_DEFAULT_PARAMETERS.frameColor,
      defaultWear: WARDROBE_RACK_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: WARDROBE_RACK_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );

  const shelfMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawShelf, {
      defaultBaseColor: WARDROBE_RACK_DEFAULT_PARAMETERS.shelfColor,
      defaultWear: WARDROBE_RACK_DEFAULT_PARAMETERS.wearRatio * 0.8,
      defaultRoughness: WARDROBE_RACK_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'shelf'),
    }),
    {
      defaultBaseColor: WARDROBE_RACK_DEFAULT_PARAMETERS.shelfColor,
      defaultWear: WARDROBE_RACK_DEFAULT_PARAMETERS.wearRatio * 0.8,
      defaultRoughness: WARDROBE_RACK_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'shelf') : undefined,
    },
  );

  const accentMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: WARDROBE_RACK_DEFAULT_PARAMETERS.accentColor,
      defaultWear: WARDROBE_RACK_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: WARDROBE_RACK_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: WARDROBE_RACK_DEFAULT_PARAMETERS.accentColor,
      defaultWear: WARDROBE_RACK_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: WARDROBE_RACK_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const totalW = params.widthMeters;
  const totalD = params.depthMeters;
  const totalH = params.heightMeters;
  const tubeR = params.tubeRadiusMeters;
  const halfW = totalW * 0.5;
  const halfD = totalD * 0.5;
  const uprightHalfW = Math.max(0.24, halfW - 0.08);
  const footZ = Math.max(0.14, halfD - 0.025);
  const topRailY = totalH - tubeR;

  const frameParts: MeshData[] = [];
  const shelfParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const isAtompunk = designStyle === 'atompunk';

  // 1. Base support strictly grounded at Y = 0
  const baseBarY =
    params.baseStyle === 'casters'
      ? 0.068
      : params.baseStyle === 'shelf-plinth'
        ? 0.048
        : 0.026;

  if (params.baseStyle === 'casters') {
    const wheelR = 0.022;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        accentParts.push(buildCasterAssembly(sx * uprightHalfW, sz * footZ, wheelR, baseBarY, lod, style));
      }
    }
  } else if (params.baseStyle === 'glides') {
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        accentParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: tubeR * 1.6 },
                { y: 0.008, radius: tubeR * 1.55 },
                { y: 0.012, radius: tubeR * 1.15 },
                { y: baseBarY + 0.004, radius: tubeR * 1.1 },
              ],
              radialSegments: lod === 2 ? 6 : 8,
              capBottom: true,
              capTop: false,
            }),
            sx * uprightHalfW,
            0,
            sz * footZ,
          ),
        );
      }
    }
  } else {
    // Solid architectural plinth tray resting on protective corner feet at Y = 0
    const padH = 0.008;
    const plinthT = baseBarY - padH;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        accentParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: 0.042,
              depthMeters: 0.042,
              thicknessMeters: padH,
              shape: 'rectangle',
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: 0,
            }),
            sx * (uprightHalfW - 0.02),
            0,
            sz * (footZ - 0.02),
          ),
        );
      }
    }
    const plinthW = totalW - 0.04;
    shelfParts.push(
      buildExtrudedPanelMesh({
        widthMeters: plinthW,
        depthMeters: totalD,
        thicknessMeters: plinthT,
        shape: isAtompunk && lod < 2 ? 'rounded-rectangle' : 'rectangle',
        cornerRadiusMeters: isAtompunk ? 0.04 : 0,
        bevelMeters: lod === 2 ? 0 : 0.004,
        lod: lod === 2 ? 2 : 1,
        style,
        designStyle,
        yBottomMeters: padH,
      }),
    );
    // Raised inset perimeter rim molding along top edge of plinth tray (LOD0)
    if (lod === 0) {
      const rimH = 0.014;
      const rimW = 0.024;
      shelfParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: plinthW - 0.02,
            depthMeters: rimW,
            thicknessMeters: rimH,
            shape: 'rectangle',
            bevelMeters: 0.002,
            lod: 2,
            style,
            yBottomMeters: baseBarY,
          }),
          0,
          0,
          halfD - rimW * 0.5 - 0.008,
        ),
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: plinthW - 0.02,
            depthMeters: rimW,
            thicknessMeters: rimH,
            shape: 'rectangle',
            bevelMeters: 0.002,
            lod: 2,
            style,
            yBottomMeters: baseBarY,
          }),
          0,
          0,
          -halfD + rimW * 0.5 + 0.008,
        ),
      );
    }
  }

  // Side base skids & crossbars for open-base styles
  if (params.baseStyle !== 'shelf-plinth') {
    const skidXPositions: readonly number[] =
      params.rackStyle === 'side-ladder-shelf'
        ? [-uprightHalfW, uprightHalfW - Math.max(0.3, Math.min(0.4, uprightHalfW * 2 * 0.36)), uprightHalfW]
        : [-uprightHalfW, uprightHalfW];
    for (const sx of skidXPositions) {
      frameParts.push(
        lod === 2
          ? buildStrutMesh({
              start: [sx, baseBarY, -footZ],
              end: [sx, baseBarY, footZ],
              widthMeters: tubeR * 2,
              isRound: false,
              lod: 2,
              style,
            })
          : buildSweepTubeMesh({
              path: [
                [sx, baseBarY, -footZ],
                [sx, baseBarY, footZ],
              ],
              radiusXMeters: tubeR,
              capEnds: true,
              lod: 1,
              style,
            }),
      );
    }
    if (params.rackStyle !== 'a-frame') {
      // Twin front & rear lower stretcher rails supporting the slatted shelf cleanly (single at LOD2)
      const railZOffset = params.hasBottomShelf ? footZ * 0.52 : 0;
      const zPositions = params.hasBottomShelf && lod < 2 ? [-railZOffset, railZOffset] : [0];
      for (const rz of zPositions) {
        frameParts.push(
          lod === 2
            ? buildStrutMesh({
                start: [-uprightHalfW, baseBarY, rz],
                end: [uprightHalfW, baseBarY, rz],
                widthMeters: tubeR * 1.7,
                isRound: false,
                lod: 2,
                style,
              })
            : buildSweepTubeMesh({
                path: [
                  [-uprightHalfW, baseBarY, rz],
                  [uprightHalfW, baseBarY, rz],
                ],
                radiusXMeters: tubeR * 0.85,
                capEnds: false,
                lod: 2,
                style,
              }),
        );
      }
    }
  }

  // 2. Uprights, Pipe Fittings, Top Garment Rail(s), Overhead Shelf & Finials
  const isLadderShelf = params.rackStyle === 'side-ladder-shelf';
  const isTopShelfEligible = params.rackStyle !== 'a-frame' && params.rackStyle !== 'boutique-arch';
  const hasTopShelf = params.hasTopShelf && isTopShelfEligible;
  const topShelfT = 0.02;
  const topShelfBotY = totalH - topShelfT;
  const railDropForTopShelf = hasTopShelf ? 0.08 : 0;

  const railOverhang = 0.065;
  const ladderTowerW = isLadderShelf ? Math.max(0.3, Math.min(0.4, uprightHalfW * 2 * 0.36)) : 0;
  const ladderSplitX = uprightHalfW - ladderTowerW;
  const ladderHalfD = Math.max(0.14, Math.min(footZ * 0.82, halfD - 0.035));

  const railStartX = -uprightHalfW - railOverhang;
  const railEndX = isLadderShelf ? ladderSplitX : uprightHalfW + railOverhang;
  const railCenterX = isLadderShelf ? (-uprightHalfW + ladderSplitX) * 0.5 : 0;

  let primaryRailY = (hasTopShelf ? topShelfBotY : topRailY) - railDropForTopShelf;
  let primaryRailZ = 0;
  let secondaryRailY: number | undefined;
  let secondaryRailZ: number | undefined;

  const collarSegs = lod === 0 ? 10 : 6;
  const addVerticalFlange = (x: number, y: number, z: number): void => {
    if (lod === 0) {
      accentParts.push(translateMesh(buildPipeCollar(tubeR * 1.15, 0.026, collarSegs), x, y, z));
    }
  };
  const addHorizontalCollar = (x: number, y: number, z: number): void => {
    if (lod === 0) {
      accentParts.push(
        translateMesh(
          rotateMeshEulerXYZ(buildPipeCollar(tubeR * 1.15, 0.026, collarSegs), 0, 0, Math.PI * 0.5),
          x,
          y,
          z,
        ),
      );
    }
  };

  if (params.rackStyle === 'boutique-arch') {
    const archPath = buildFilletedPolyline({
      points: [
        [-uprightHalfW, baseBarY, 0],
        [-uprightHalfW, topRailY, 0],
        [uprightHalfW, topRailY, 0],
        [uprightHalfW, baseBarY, 0],
      ],
      bendRadiusMeters: 0.13,
      segmentsPerBend: lod === 2 ? 2 : lod === 1 ? 3 : 5,
    });
    frameParts.push(
      buildSweepTubeMesh({
        path: archPath,
        radiusXMeters: tubeR,
        capEnds: true,
        lod: lod === 2 ? 2 : 1,
        style,
      }),
    );
    for (const sx of [-1, 1] as const) {
      addVerticalFlange(sx * uprightHalfW, baseBarY + 0.014, 0);
    }
  } else if (params.rackStyle === 'a-frame') {
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        buildStrutMesh({
          start: [sx * uprightHalfW, baseBarY, -footZ],
          end: [sx * uprightHalfW, topRailY, 0],
          widthMeters: tubeR * 2,
          isRound: true,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
        buildStrutMesh({
          start: [sx * uprightHalfW, baseBarY, footZ],
          end: [sx * uprightHalfW, topRailY, 0],
          widthMeters: tubeR * 2,
          isRound: true,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
      );
      if (params.hasBottomShelf) {
        const shelfH = baseBarY + 0.095;
        const slopeT = (shelfH - baseBarY) / Math.max(0.2, topRailY - baseBarY);
        const legZ = footZ * (1 - slopeT);
        frameParts.push(
          buildStrutMesh({
            start: [sx * uprightHalfW, shelfH, -legZ],
            end: [sx * uprightHalfW, shelfH, legZ],
            widthMeters: tubeR * 1.7,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
      addHorizontalCollar(sx * uprightHalfW, topRailY, 0);
    }
    frameParts.push(
      buildSweepTubeMesh({
        path: [
          [railStartX, topRailY, 0],
          [railEndX, topRailY, 0],
        ],
        radiusXMeters: tubeR,
        capEnds: true,
        lod: lod === 2 ? 2 : 1,
        style,
      }),
    );
  } else if (params.rackStyle === 'double-rail') {
    const railOffsetZ = Math.min(0.145, totalD * 0.28);
    const rearRailY = primaryRailY;
    const frontRailY = rearRailY - 0.14;
    const uprightTopY = hasTopShelf ? topShelfBotY : rearRailY;
    primaryRailY = rearRailY;
    primaryRailZ = -railOffsetZ;
    secondaryRailY = frontRailY;
    secondaryRailZ = railOffsetZ;

    for (const sx of [-1, 1] as const) {
      frameParts.push(
        buildSweepTubeMesh({
          path: [
            [sx * uprightHalfW, baseBarY, -railOffsetZ],
            [sx * uprightHalfW, uprightTopY, -railOffsetZ],
          ],
          radiusXMeters: tubeR,
          capEnds: true,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
        buildSweepTubeMesh({
          path: [
            [sx * uprightHalfW, baseBarY, railOffsetZ],
            [sx * uprightHalfW, hasTopShelf ? topShelfBotY : frontRailY, railOffsetZ],
          ],
          radiusXMeters: tubeR,
          capEnds: true,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
      );
      addVerticalFlange(sx * uprightHalfW, baseBarY + 0.014, -railOffsetZ);
      addVerticalFlange(sx * uprightHalfW, baseBarY + 0.014, railOffsetZ);
      addHorizontalCollar(sx * uprightHalfW, rearRailY, -railOffsetZ);
      addHorizontalCollar(sx * uprightHalfW, frontRailY, railOffsetZ);
    }
    frameParts.push(
      buildSweepTubeMesh({
        path: [
          [railStartX, rearRailY, -railOffsetZ],
          [railEndX, rearRailY, -railOffsetZ],
        ],
        radiusXMeters: tubeR,
        capEnds: true,
        lod: lod === 2 ? 2 : 1,
        style,
      }),
      buildSweepTubeMesh({
        path: [
          [railStartX, frontRailY, railOffsetZ],
          [railEndX, frontRailY, railOffsetZ],
        ],
        radiusXMeters: tubeR,
        capEnds: true,
        lod: lod === 2 ? 2 : 1,
        style,
      }),
    );
  } else if (isLadderShelf) {
    // Left hanging upright + twin divider & right-flank shelf tower posts supporting 3 tiers
    const uprightTopY = hasTopShelf ? topShelfBotY : topRailY;
    frameParts.push(
      lod === 2
        ? buildStrutMesh({
            start: [-uprightHalfW, baseBarY, 0],
            end: [-uprightHalfW, uprightTopY, 0],
            widthMeters: tubeR * 2,
            isRound: false,
            lod: 2,
            style,
          })
        : buildSweepTubeMesh({
            path: [
              [-uprightHalfW, baseBarY, 0],
              [-uprightHalfW, uprightTopY, 0],
            ],
            radiusXMeters: tubeR,
            capEnds: true,
            lod: 1,
            style,
          }),
    );
    addVerticalFlange(-uprightHalfW, baseBarY + 0.014, 0);
    addHorizontalCollar(-uprightHalfW, primaryRailY, 0);

    for (const tx of [ladderSplitX, uprightHalfW] as const) {
      for (const sz of [-1, 1] as const) {
        frameParts.push(
          lod === 2
            ? buildStrutMesh({
                start: [tx, baseBarY, sz * ladderHalfD],
                end: [tx, uprightTopY, sz * ladderHalfD],
                widthMeters: tubeR * 1.8,
                isRound: false,
                lod: 2,
                style,
              })
            : buildSweepTubeMesh({
                path: [
                  [tx, baseBarY, sz * ladderHalfD],
                  [tx, uprightTopY, sz * ladderHalfD],
                ],
                radiusXMeters: tubeR * 0.9,
                capEnds: true,
                lod: 1,
                style,
              }),
        );
        addVerticalFlange(tx, baseBarY + 0.014, sz * ladderHalfD);
      }
      // Upper tie bar connecting twin front/back posts cleanly at primaryRailY
      if (lod < 2) {
        frameParts.push(
          lod === 0
            ? buildSweepTubeMesh({
                path: [
                  [tx, primaryRailY, -ladderHalfD],
                  [tx, primaryRailY, ladderHalfD],
                ],
                radiusXMeters: tubeR * 0.85,
                capEnds: true,
                lod: 2,
                style,
              })
            : buildStrutMesh({
                start: [tx, primaryRailY, -ladderHalfD],
                end: [tx, primaryRailY, ladderHalfD],
                widthMeters: tubeR * 1.7,
                isRound: false,
                lod: 2,
                style,
              }),
        );
      }
    }

    // Horizontal garment rail spanning strictly the left hanging bay (-railOverhang .. divider)
    frameParts.push(
      lod === 2
        ? buildStrutMesh({
            start: [railStartX, primaryRailY, 0],
            end: [railEndX, primaryRailY, 0],
            widthMeters: tubeR * 2,
            isRound: false,
            lod: 2,
            style,
          })
        : buildSweepTubeMesh({
            path: [
              [railStartX, primaryRailY, 0],
              [railEndX, primaryRailY, 0],
            ],
            radiusXMeters: tubeR,
            capEnds: true,
            lod: 1,
            style,
          }),
    );
    addHorizontalCollar(ladderSplitX, primaryRailY, 0);
  } else {
    // single-rail
    const uprightTopY = hasTopShelf ? topShelfBotY : topRailY;
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        buildSweepTubeMesh({
          path: [
            [sx * uprightHalfW, baseBarY, 0],
            [sx * uprightHalfW, uprightTopY, 0],
          ],
          radiusXMeters: tubeR,
          capEnds: true,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
      );
      addVerticalFlange(sx * uprightHalfW, baseBarY + 0.014, 0);
      addHorizontalCollar(sx * uprightHalfW, primaryRailY, 0);
    }
    frameParts.push(
      buildSweepTubeMesh({
        path: [
          [railStartX, primaryRailY, 0],
          [railEndX, primaryRailY, 0],
        ],
        radiusXMeters: tubeR,
        capEnds: true,
        lod: lod === 2 ? 2 : 1,
        style,
      }),
    );
  }

  // Turned acorn/ball stopper finials on open hanging rail tips (LOD0)
  if (params.rackStyle !== 'boutique-arch' && lod === 0) {
    const railDefs: readonly (readonly [number, number])[] =
      params.rackStyle === 'double-rail' && secondaryRailY !== undefined && secondaryRailZ !== undefined
        ? [
            [primaryRailY, primaryRailZ],
            [secondaryRailY, secondaryRailZ],
          ]
        : [[primaryRailY, primaryRailZ]];
    const capSides: readonly (-1 | 1)[] = isLadderShelf ? [-1] : [-1, 1];
    for (const [ry, rz] of railDefs) {
      for (const sx of capSides) {
        const cap = rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: tubeR * 1.45 },
              { y: 0.012, radius: tubeR * 1.45 },
              { y: 0.018, radius: tubeR * 1.05 },
              { y: 0.026, radius: tubeR * 1.35 },
              { y: 0.032, radius: tubeR * 0.4 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          0,
          0,
          sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
        );
        accentParts.push(translateMesh(cap, sx > 0 ? railEndX : railStartX, ry, rz));
      }
    }
  }

  // 3. Architectural Slatted Bottom Shelf (open bases)
  let shelfTopY: number | undefined;
  if (params.hasBottomShelf && params.baseStyle !== 'shelf-plinth') {
    const shelfT = 0.018;
    const shelfBotY =
      params.rackStyle === 'a-frame'
        ? baseBarY + 0.095
        : baseBarY + tubeR * 0.72;
    const shelfW = uprightHalfW * 2 - tubeR * 2;
    const shelfD = params.rackStyle === 'a-frame' ? footZ * 1.38 : footZ * 1.58;
    shelfTopY = shelfBotY + shelfT;

    if (lod === 2) {
      shelfParts.push(
        buildExtrudedPanelMesh({
          widthMeters: shelfW,
          depthMeters: shelfD,
          thicknessMeters: shelfT,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          designStyle,
          yBottomMeters: shelfBotY,
        }),
      );
    } else {
      // Side framing rails + individual spaced horizontal slats (crisp carpentry, low tri count)
      const sideRailD = shelfD;
      const sideRailW = 0.024;
      for (const sx of [-1, 1] as const) {
        shelfParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: sideRailW,
              depthMeters: sideRailD,
              thicknessMeters: shelfT * 0.9,
              shape: 'rectangle',
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: shelfBotY - 0.004,
            }),
            sx * (shelfW * 0.5 - sideRailW * 0.5),
            0,
            0,
          ),
        );
      }
      const slatCount = lod === 0 ? 5 : 3;
      const slatDepth = (shelfD / slatCount) * 0.68;
      for (let s = 0; s < slatCount; s += 1) {
        const sz = -shelfD * 0.5 + (s + 0.5) * (shelfD / slatCount);
        shelfParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: shelfW,
              depthMeters: slatDepth,
              thicknessMeters: shelfT,
              shape: 'rectangle',
              bevelMeters: lod === 0 ? 0.002 : 0,
              lod: 2,
              style,
              designStyle,
              yBottomMeters: shelfBotY,
            }),
            0,
            0,
            sz,
          ),
        );
      }
    }
  } else if (params.baseStyle === 'shelf-plinth') {
    shelfTopY = baseBarY;
  }

  // 3b. Lateral 3-Tier Ladder Shelf Tower (side-ladder-shelf) & Overhead Hat Shelf (hasTopShelf)
  const ladderShelfLevels: number[] = [];
  const ladderShelfCenterX = (ladderSplitX + uprightHalfW) * 0.5;
  const ladderShelfW = Math.max(0.22, ladderTowerW - tubeR * 2);
  const ladderShelfD = ladderHalfD * 2 + 0.016;
  if (isLadderShelf) {
    const ladderMaxY = hasTopShelf ? topShelfBotY - 0.18 : primaryRailY - 0.06;
    const ladderSpanH = Math.max(0.6, ladderMaxY - baseBarY);
    const tierT = 0.018;
    const tierFractions = [0.28, 0.58, 0.88] as const;
    for (const frac of tierFractions) {
      const shelfBotY = baseBarY + ladderSpanH * frac;
      ladderShelfLevels.push(shelfBotY + tierT);
      // Side ladder crossbar rails under each shelf tier
      if (lod < 2) {
        for (const tx of [ladderSplitX, uprightHalfW] as const) {
          frameParts.push(
            lod === 0
              ? buildSweepTubeMesh({
                  path: [
                    [tx, shelfBotY - tubeR * 0.5, -ladderHalfD],
                    [tx, shelfBotY - tubeR * 0.5, ladderHalfD],
                  ],
                  radiusXMeters: tubeR * 0.72,
                  capEnds: true,
                  lod: 2,
                  style,
                })
              : buildStrutMesh({
                  start: [tx, shelfBotY - tubeR * 0.5, -ladderHalfD],
                  end: [tx, shelfBotY - tubeR * 0.5, ladderHalfD],
                  widthMeters: tubeR * 1.44,
                  isRound: false,
                  lod: 2,
                  style,
                }),
          );
        }
      }
      shelfParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: ladderShelfW,
            depthMeters: ladderShelfD,
            thicknessMeters: tierT,
            shape: 'rectangle',
            bevelMeters: lod === 0 ? 0.002 : 0,
            lod: 2,
            style,
            designStyle,
            yBottomMeters: shelfBotY,
          }),
          ladderShelfCenterX,
          0,
          0,
        ),
      );
    }
  }

  let topShelfTopY: number | undefined;
  let topShelfW = 0;
  let topShelfD = 0;
  if (hasTopShelf) {
    topShelfW = uprightHalfW * 2 + 0.05;
    topShelfD = Math.min(totalD * 0.86, footZ * 1.62);
    const armHalfD = topShelfD * 0.44;
    const bracketXPositions: readonly number[] = isLadderShelf
      ? [-uprightHalfW, ladderSplitX, uprightHalfW]
      : [-uprightHalfW, uprightHalfW];
    for (const bx of bracketXPositions) {
      if (lod < 2) {
        frameParts.push(
          lod === 0
            ? buildSweepTubeMesh({
                path: [
                  [bx, topShelfBotY - tubeR * 0.75, -armHalfD],
                  [bx, topShelfBotY - tubeR * 0.75, armHalfD],
                ],
                radiusXMeters: tubeR * 0.78,
                capEnds: true,
                lod: 2,
                style,
              })
            : buildStrutMesh({
                start: [bx, topShelfBotY - tubeR * 0.75, -armHalfD],
                end: [bx, topShelfBotY - tubeR * 0.75, armHalfD],
                widthMeters: tubeR * 1.56,
                isRound: false,
                lod: 2,
                style,
              }),
        );
      }
      if (lod < 2 && bx !== ladderSplitX) {
        addVerticalFlange(bx, topShelfBotY - 0.022, primaryRailZ);
      }
    }
    shelfParts.push(
      buildExtrudedPanelMesh({
        widthMeters: topShelfW,
        depthMeters: topShelfD,
        thicknessMeters: topShelfT,
        shape: isAtompunk && lod < 2 ? 'rounded-rectangle' : 'rectangle',
        cornerRadiusMeters: isAtompunk ? 0.03 : 0,
        bevelMeters: lod === 0 ? 0.003 : 0,
        lod: lod === 0 ? 1 : 2,
        style,
        designStyle,
        yBottomMeters: topShelfBotY,
      }),
    );
    topShelfTopY = totalH;
  }

  // 3c. Turned Side Bag & Hat Pegs (lod < 2)
  if (params.hasSideHooks && lod < 2) {
    const hookHeights = [primaryRailY * 0.84, primaryRailY * 0.7];
    const pegLen = 0.052;
    for (const sx of [-1, 1] as const) {
      for (const hy of hookHeights) {
        if (params.rackStyle === 'a-frame') {
          const slopeT = (hy - baseBarY) / Math.max(0.2, topRailY - baseBarY);
          const legZ = footZ * (1 - slopeT);
          const tipX = sx * (uprightHalfW + pegLen);
          accentParts.push(
            buildStrutMesh({
              start: [sx * uprightHalfW, hy, legZ],
              end: [tipX, hy + 0.012, legZ],
              widthMeters: 0.012,
              isRound: lod === 0,
              lod: 2,
              style,
            }),
          );
          if (lod === 0) {
            accentParts.push(
              translateMesh(
                rotateMeshEulerXYZ(
                  buildRevolutionSurfaceMesh({
                    profile: [
                      { y: 0, radius: 0.011 },
                      { y: 0.01, radius: 0.015 },
                      { y: 0.016, radius: 0.006 },
                    ],
                    radialSegments: 8,
                    capBottom: true,
                    capTop: true,
                  }),
                  0,
                  0,
                  sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
                ),
                tipX,
                hy + 0.012,
                legZ,
              ),
            );
          }
        } else {
          const hz =
            isLadderShelf && sx > 0
              ? ladderHalfD
              : params.rackStyle === 'double-rail'
                ? primaryRailZ
                : 0;
          const tipX = sx * (uprightHalfW + pegLen);
          accentParts.push(
            buildStrutMesh({
              start: [sx * uprightHalfW, hy, hz],
              end: [tipX, hy + 0.012, hz],
              widthMeters: 0.012,
              isRound: lod === 0,
              lod: 2,
              style,
            }),
          );
          if (lod === 0) {
            accentParts.push(
              translateMesh(
                rotateMeshEulerXYZ(
                  buildRevolutionSurfaceMesh({
                    profile: [
                      { y: 0, radius: 0.011 },
                      { y: 0.01, radius: 0.015 },
                      { y: 0.016, radius: 0.006 },
                    ],
                    radialSegments: 8,
                    capBottom: true,
                    capTop: true,
                  }),
                  0,
                  0,
                  sx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5,
                ),
                tipX,
                hy + 0.012,
                hz,
              ),
            );
          }
        }
      }
    }
  }

  // 4. Contoured Wishbone Coat Hangers (centered strictly in open hanging bay; omitted at LOD2 <= 500 tris)
  if (params.hangerCount > 0 && lod < 2) {
    const bayMinX = -uprightHalfW + 0.075;
    const bayMaxX = (isLadderShelf ? ladderSplitX : uprightHalfW) - 0.075;
    const usableSpanW = Math.max(0.2, bayMaxX - bayMinX);
    const hasTwoTiers =
      params.rackStyle === 'double-rail' &&
      secondaryRailY !== undefined &&
      secondaryRailZ !== undefined &&
      params.hangerCount >= 2;
    const frontCount = hasTwoTiers ? Math.floor(params.hangerCount * 0.4) : 0;
    const rearCount = params.hangerCount - frontCount;

    const placeHangersOnRail = (
      count: number,
      railY: number,
      railZ: number,
      tierKey: string,
      phaseShift: number,
    ): void => {
      for (let i = 0; i < count; i += 1) {
        const hRng = createComponentRng(
          recipe.seed,
          WARDROBE_RACK_GENERATOR_ID,
          WARDROBE_RACK_GENERATOR_VERSION,
          `hanger.${tierKey}.${i}`,
        );
        const t = count === 1 ? 0.5 + phaseShift : i / (count - 1);
        const clampedT = Math.max(0, Math.min(1, t));
        const baseX = bayMinX + clampedT * usableSpanW;
        const jitterX = hRng.nextRange(-0.012, 0.012);
        const tiltRad = hRng.nextRange(-0.045, 0.045);
        const { hookMesh, bodyMesh } = buildHangerAssembly(
          baseX + jitterX,
          railY,
          railZ,
          tubeR,
          tiltRad,
          lod,
          style,
        );
        accentParts.push(hookMesh);
        shelfParts.push(bodyMesh);
      }
    };

    placeHangersOnRail(rearCount, primaryRailY, primaryRailZ, 'rear', 0);
    if (hasTwoTiers && frontCount > 0 && secondaryRailY !== undefined && secondaryRailZ !== undefined) {
      placeHangersOnRail(frontCount, secondaryRailY, secondaryRailZ, 'front', 0.14);
    }
  }

  // 5. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', isAtompunk);
  if (isAtompunk && trimEnabled && lod < 2 && params.baseStyle === 'shelf-plinth') {
    const trimW = Math.max(0.008, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.01));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: totalW - 0.036,
          spanMeters: totalD + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.012,
          cornerRadiusMeters: 0.038,
          orientation: 'xz',
          lod: 1,
          style,
        }),
        0,
        baseBarY * 0.55,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', isAtompunk);
  if (isAtompunk && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.024,
      slotWidthMeters: 0.006,
      slotDepthMeters: 0.004,
      spacingMeters: 0.01,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripY = shelfTopY !== undefined ? shelfTopY - 0.01 : baseBarY;
    const stripZ = params.baseStyle === 'shelf-plinth' ? halfD + 0.001 : footZ + tubeR;
    builder.addPart({
      partId: 'atompunk-rack-pocket',
      parentId: 'rack-frame',
      label: 'Atompunk Rack Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-rack-lenses',
      parentId: 'rack-frame',
      label: 'Atompunk Rack Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, 0, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const jointY = topRailY * 0.72;
    const jointZ = params.rackStyle === 'a-frame' ? footZ * 0.28 : primaryRailZ;
    // Cast mounting saddle sleeve clamping Steampunk instrumentation onto the upright
    addVerticalFlange(uprightHalfW, jointY, jointZ);
    addVerticalFlange(-uprightHalfW, jointY, jointZ);

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.03, Math.min(0.056, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.044)));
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
      const gearX = uprightHalfW + tubeR + 0.012;
      accentParts.push(
        translateMesh(gear, gearX, jointY, jointZ),
        buildStrutMesh({
          start: [uprightHalfW, jointY, jointZ],
          end: [gearX + 0.006, jointY, jointZ],
          widthMeters: 0.013,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.018, Math.min(0.032, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.025)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.014,
        includeStem: false,
        lod: 1,
        style,
      });
      const gaugePos: VectorTuple = [-uprightHalfW, jointY, jointZ + tubeR + 0.008];
      accentParts.push(translateMesh(gauge.housingMesh, gaugePos[0], gaugePos[1], gaugePos[2]));
      builder.addPart({
        partId: 'steampunk-rack-gauge-dial',
        parentId: 'rack-frame',
        label: 'Victorian Rack Pressure Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugePos[0], gaugePos[1], gaugePos[2]),
      });
    }

    const valveEnabled = isComponentInstanceEnabled(recipe, 'steam-valve', true);
    if (valveEnabled) {
      const valve = rotateMeshEulerXYZ(
        buildValveComponent({
          radiusMeters: 0.038,
          spokeCount: 4,
          lod: 1,
          style,
        }),
        0,
        0,
        -Math.PI * 0.5,
      );
      const valveY = jointY - 0.14;
      const valveX = uprightHalfW + tubeR + 0.02;
      accentParts.push(
        translateMesh(valve, valveX, valveY, jointZ),
        buildStrutMesh({
          start: [uprightHalfW, valveY, jointZ],
          end: [valveX + 0.004, valveY, jointZ],
          widthMeters: 0.012,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    const tubeEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (tubeEnabled && lod === 0 && params.rackStyle !== 'a-frame') {
      const pipeX = -uprightHalfW - tubeR - 0.008;
      accentParts.push(
        buildTubeComponent({
          points: [
            [-uprightHalfW, baseBarY + 0.06, jointZ],
            [pipeX - 0.02, baseBarY + 0.06, jointZ],
            [pipeX - 0.02, jointY - 0.06, jointZ],
            [-uprightHalfW, jointY - 0.06, jointZ],
          ],
          pipeRadiusMeters: 0.007,
          addEndCollars: true,
          lod: 1,
          style,
        }),
      );
    }
  }

  builder.addPart({
    partId: 'rack-frame',
    parentId: null,
    label: 'Uprights, Base Skids & Hanging Rail',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameParts),
  });

  if (shelfParts.length > 0) {
    builder.addPart({
      partId: 'rack-shelf-and-hangers',
      parentId: 'rack-frame',
      label: 'Bottom Shelf & Coat Hangers',
      materialSlot: 'shelf',
      material: shelfMaterial,
      mesh: mergeMeshes(shelfParts),
    });
  }

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'rack-hardware',
      parentId: 'rack-frame',
      label: 'Casters, Collars, Stoppers & Hardware',
      materialSlot: 'accent',
      material: accentMaterial,
      mesh: mergeMeshes(accentParts),
    });
  }

  // 6. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'base-front',
    ownerPartId: 'rack-frame',
    socketType: 'surface',
    position: [0, baseBarY, footZ],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'upright-flank',
    ownerPartId: 'rack-frame',
    socketType: 'socket',
    position: [uprightHalfW, topRailY * 0.72, primaryRailZ],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'analog-dial', 'valve'],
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

  if (shelfTopY !== undefined) {
    builder.addSupportSurface({
      id: 'bottom-shelf',
      polygon: [
        [-uprightHalfW * 0.9, shelfTopY, -footZ * 0.7],
        [uprightHalfW * 0.9, shelfTopY, -footZ * 0.7],
        [uprightHalfW * 0.9, shelfTopY, footZ * 0.7],
        [-uprightHalfW * 0.9, shelfTopY, footZ * 0.7],
      ],
      normal: [0, 1, 0],
      elevationMeters: shelfTopY,
    });
  }

  for (let i = 0; i < ladderShelfLevels.length; i += 1) {
    const tierY = ladderShelfLevels[i];
    if (tierY !== undefined) {
      builder.addSupportSurface({
        id: `ladder-shelf-${i + 1}`,
        polygon: [
          [ladderShelfCenterX - ladderShelfW * 0.45, tierY, -ladderShelfD * 0.45],
          [ladderShelfCenterX + ladderShelfW * 0.45, tierY, -ladderShelfD * 0.45],
          [ladderShelfCenterX + ladderShelfW * 0.45, tierY, ladderShelfD * 0.45],
          [ladderShelfCenterX - ladderShelfW * 0.45, tierY, ladderShelfD * 0.45],
        ],
        normal: [0, 1, 0],
        elevationMeters: tierY,
      });
    }
  }

  if (topShelfTopY !== undefined) {
    builder.addSupportSurface({
      id: 'top-shelf',
      polygon: [
        [-topShelfW * 0.48, topShelfTopY, -topShelfD * 0.46],
        [topShelfW * 0.48, topShelfTopY, -topShelfD * 0.46],
        [topShelfW * 0.48, topShelfTopY, topShelfD * 0.46],
        [-topShelfW * 0.48, topShelfTopY, topShelfD * 0.46],
      ],
      normal: [0, 1, 0],
      elevationMeters: topShelfTopY,
    });
  }

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'bedroom', 'retail', 'interior'],
  });
  builder.addConnector({
    id: 'hanger-rail',
    type: 'linear',
    position: [railCenterX, primaryRailY, primaryRailZ],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['garment', 'hanger'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
