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
  OTTOMAN_DEFAULT_PARAMETERS,
  OTTOMAN_GENERATOR_ID,
  OTTOMAN_GENERATOR_VERSION,
  computeOttomanCushionHeightMeters,
  type OttomanParameters,
} from '../../../model/families/furniture/ottoman';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildCushionLoftMesh } from '../../shared/loft';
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
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function generateOttomanAsset(
  recipe: AssetRecipe<OttomanParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<OttomanParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const lod = recipe.lod;

  const upholSeed = deriveSubSeedInt(recipe.seed, OTTOMAN_GENERATOR_ID, OTTOMAN_GENERATOR_VERSION, 'upholstery');
  const frameSeed = deriveSubSeedInt(recipe.seed, OTTOMAN_GENERATOR_ID, OTTOMAN_GENERATOR_VERSION, 'frame');
  const accentSeed = deriveSubSeedInt(recipe.seed, OTTOMAN_GENERATOR_ID, OTTOMAN_GENERATOR_VERSION, 'accent');

  const rawUpholstery: PartMaterialSpec = {
    preset: params.upholsteryMaterial,
    baseColor: params.upholsteryColor,
    roughness: params.upholsteryMaterial === 'leather-grain' ? Math.min(0.55, params.roughness) : params.roughness,
    metalness: 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: upholSeed,
  };

  const rawFrame: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: params.frameMaterial.startsWith('metal-') ? Math.max(0.28, params.roughness * 0.7) : params.roughness,
    metalness: params.frameMaterial.startsWith('metal-') ? 0.82 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.8,
    rust: params.frameMaterial.startsWith('metal-') ? params.wearRatio * 0.25 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: frameSeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: params.accentMaterial,
    baseColor: params.accentColor,
    roughness: params.accentMaterial === 'metal-chrome' ? 0.14 : Math.max(0.2, params.roughness * 0.68),
    metalness: params.accentMaterial === 'metal-chrome' ? 0.95 : 0.88,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.6,
    rust: params.wearRatio * 0.15,
    colorVariation: params.colorVariation * 0.4,
    finish: params.accentMaterial === 'metal-chrome' ? 'gloss' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const upholsteryMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-leather',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawUpholstery, {
      defaultBaseColor: OTTOMAN_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: OTTOMAN_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: OTTOMAN_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'upholstery'),
    }),
    {
      defaultBaseColor: OTTOMAN_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: OTTOMAN_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: OTTOMAN_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'upholstery') : undefined,
    },
  );

  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawFrame, {
      defaultBaseColor: OTTOMAN_DEFAULT_PARAMETERS.frameColor,
      defaultWear: OTTOMAN_DEFAULT_PARAMETERS.wearRatio * 0.8,
      defaultRoughness: OTTOMAN_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: OTTOMAN_DEFAULT_PARAMETERS.frameColor,
      defaultWear: OTTOMAN_DEFAULT_PARAMETERS.wearRatio * 0.8,
      defaultRoughness: OTTOMAN_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );

  const accentMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: OTTOMAN_DEFAULT_PARAMETERS.accentColor,
      defaultWear: OTTOMAN_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: OTTOMAN_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: OTTOMAN_DEFAULT_PARAMETERS.accentColor,
      defaultWear: OTTOMAN_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: OTTOMAN_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const isRound = params.ottomanStyle === 'round';
  const isChest = params.ottomanStyle === 'storage-chest';
  const totalW = params.widthMeters;
  const totalD = isRound ? params.widthMeters : params.depthMeters;
  const totalH = params.heightMeters;
  const legH = params.legHeightMeters;
  const halfW = totalW * 0.5;
  const halfD = totalD * 0.5;

  const bodyH = totalH - legH;
  const cushionH = computeOttomanCushionHeightMeters(totalH, legH);
  const boardT = isChest ? 0.018 : 0;
  const baseH = Math.max(0.06, bodyH - cushionH - boardT);
  const baseBotY = legH;
  const baseTopY = baseBotY + baseH;
  const crownHeightMeters = 0.016;
  const maxCrown = Math.min(crownHeightMeters, cushionH * 0.45);

  const upholsteryParts: MeshData[] = [];
  const frameParts: MeshData[] = [];
  const accentParts: MeshData[] = [];

  // 1. Feet / plinth (strictly grounded at Y = 0)
  let footExtentX = halfW * 0.9;
  let footExtentZ = halfD * 0.9;
  const footPositions: readonly (readonly [number, number])[] = isRound
    ? [
        [-halfW * 0.48, -halfD * 0.48],
        [halfW * 0.48, -halfD * 0.48],
        [halfW * 0.48, halfD * 0.48],
        [-halfW * 0.48, halfD * 0.48],
      ]
    : [
        [-(halfW - 0.07), -(halfD - 0.07)],
        [halfW - 0.07, -(halfD - 0.07)],
        [halfW - 0.07, halfD - 0.07],
        [-(halfW - 0.07), halfD - 0.07],
      ];

  if (params.footStyle === 'plinth') {
    const inset = 0.035;
    footExtentX = halfW - inset;
    footExtentZ = halfD - inset;
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: totalW - inset * 2,
        depthMeters: totalD - inset * 2,
        thicknessMeters: legH + 0.004,
        shape: isRound ? 'round' : 'rectangle',
        bevelMeters: 0.002,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: 0,
      }),
    );
  } else if (params.footStyle === 'metal-sled') {
    const runnerX = isRound ? halfW * 0.6 : halfW - 0.06;
    const runnerZ = isRound ? halfD * 0.6 : halfD - 0.06;
    const barW = 0.016;
    footExtentX = runnerX + barW * 0.5;
    footExtentZ = runnerZ;
    for (const sx of [-1, 1] as const) {
      accentParts.push(
        buildStrutMesh({
          start: [sx * runnerX, barW * 0.5, -runnerZ],
          end: [sx * runnerX, barW * 0.5, runnerZ],
          widthMeters: barW,
          isRound: false,
          lod: 2,
          style,
        }),
      );
      for (const sz of [-1, 1] as const) {
        accentParts.push(
          buildStrutMesh({
            start: [sx * runnerX, barW * 0.5, sz * runnerZ],
            end: [sx * runnerX, legH + 0.004, sz * runnerZ],
            widthMeters: 0.014,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      }
    }
  } else {
    const useChromeCone = designStyle === 'atompunk' && lod < 2;
    for (const [fx, fz] of footPositions) {
      if (useChromeCone) {
        accentParts.push(
          buildTaperedChromeConeFootMesh({
            topPosition: [fx, baseBotY + 0.006, fz],
            bottomPosition: [fx, 0, fz],
            topRadiusMeters: 0.02,
            bottomRadiusMeters: 0.01,
            lod: 1,
            style,
          }),
        );
      } else if (params.footStyle === 'bun-feet') {
        frameParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.02 },
                { y: legH * 0.3, radius: 0.032 },
                { y: legH * 0.66, radius: 0.034 },
                { y: legH + 0.004, radius: 0.022 },
              ],
              radialSegments: lod === 2 ? 6 : 10,
              capBottom: true,
              capTop: false,
            }),
            fx,
            0,
            fz,
          ),
        );
      } else {
        frameParts.push(
          buildTaperedPostMesh({
            bottomCenterX: fx,
            bottomCenterZ: fz,
            topCenterX: fx,
            topCenterZ: fz,
            yBottomMeters: 0,
            heightMeters: legH + 0.004,
            bottomWidthMeters: 0.024,
            bottomDepthMeters: 0.024,
            topWidthMeters: 0.04,
            topDepthMeters: 0.04,
            isRound: false,
            lod: lod === 0 ? 1 : lod,
            style,
          }),
        );
      }
    }
  }

  // 2. Body base (solid drum/box, or hollow chest walls)
  if (isRound) {
    frameParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: baseBotY, radius: halfW - 0.004 },
          { y: baseTopY, radius: halfW - 0.004 },
        ],
        radialSegments: lod === 2 ? 10 : lod === 1 ? 16 : 24,
        capBottom: true,
        capTop: true,
      }),
    );
  } else if (isChest) {
    const wallT = 0.02;
    const wallH = Math.max(0.04, baseH - wallT);
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: totalW,
        depthMeters: totalD,
        thicknessMeters: wallT,
        shape: 'rectangle',
        bevelMeters: lod === 2 ? 0 : 0.002,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: baseBotY,
      }),
    );
    for (const sz of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: totalW,
            depthMeters: wallT,
            thicknessMeters: wallH,
            shape: 'rectangle',
            bevelMeters: lod === 2 ? 0 : 0.002,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: baseBotY + wallT,
          }),
          0,
          0,
          sz * (halfD - wallT * 0.5),
        ),
      );
    }
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: wallT,
            depthMeters: totalD - wallT * 2,
            thicknessMeters: wallH,
            shape: 'rectangle',
            bevelMeters: lod === 2 ? 0 : 0.002,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: baseBotY + wallT,
          }),
          sx * (halfW - wallT * 0.5),
          0,
          0,
        ),
      );
    }
  } else {
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: totalW,
        depthMeters: totalD,
        thicknessMeters: baseH,
        shape: 'rectangle',
        bevelMeters: lod === 2 ? 0 : 0.006,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: baseBotY,
      }),
    );
  }

  // 3. Cushion (+ lid board and hinge pivot for the storage chest)
  const cushionCornerRadius = isRound ? halfW * 0.98 : 0.05;
  const localTopBaseY = boardT + cushionH;

  const buildTuftingButtons = (): readonly MeshData[] => {
    if (!params.hasTufting || lod === 2) {
      return [];
    }
    const button = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: 0.011 },
        { y: 0.006, radius: 0.012 },
        { y: 0.011, radius: 0.005 },
      ],
      radialSegments: 8,
      capBottom: true,
      capTop: true,
    });
    const cols = Math.max(2, Math.round(totalW / 0.22));
    const rows = Math.max(2, Math.round(totalD / 0.22));
    const meshes: MeshData[] = [];
    for (let r = 0; r < rows; r += 1) {
      const bz = rows === 1 ? 0 : -halfD * 0.55 + (r / (rows - 1)) * halfD * 1.1;
      for (let c = 0; c < cols; c += 1) {
        const bx = cols === 1 ? 0 : -halfW * 0.55 + (c / (cols - 1)) * halfW * 1.1;
        if (isRound && Math.hypot(bx, bz) > halfW * 0.62) {
          continue;
        }
        const radial = Math.max(Math.abs(bx) / halfW, Math.abs(bz) / halfD);
        const surfaceY = localTopBaseY + maxCrown * (1 - radial * radial);
        meshes.push(translateMesh(button, bx, surfaceY - 0.004, bz));
      }
    }
    return meshes;
  };

  const buildPiping = (yLocal: number): MeshData | null => {
    if (!params.hasPiping || lod === 2) {
      return null;
    }
    return translateMesh(
      buildPerimeterTrimComponent({
        widthMeters: totalW + 0.006,
        spanMeters: totalD + 0.006,
        trimThicknessMeters: 0.012,
        trimDepthMeters: 0.012,
        cornerRadiusMeters: isRound ? halfW : 0.05,
        orientation: 'xz',
        lod: 1,
        style,
      }),
      0,
      yLocal,
      0,
    );
  };

  if (isChest) {
    const lidBoard = translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: totalW + 0.008,
        depthMeters: totalD + 0.008,
        thicknessMeters: boardT,
        shape: 'rectangle',
        bevelMeters: lod === 2 ? 0 : 0.003,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: 0,
      }),
      0,
      0,
      halfD,
    );
    const lidCushion = translateMesh(
      buildCushionLoftMesh({
        widthMeters: totalW,
        depthMeters: totalD,
        thicknessMeters: cushionH,
        cornerRadiusMeters: cushionCornerRadius,
        crownHeightMeters,
        yBottomMeters: boardT,
        lod,
        style,
      }),
      0,
      0,
      halfD,
    );
    const lidFrame: MeshData[] = [lidBoard];
    const lidUpholstery: MeshData[] = [lidCushion, ...buildTuftingButtons()];
    const piping = buildPiping(0);
    if (piping) {
      lidUpholstery.push(translateMesh(piping, 0, 0, halfD));
    }

    // Pivot every lid piece around the rear hinge so the interior stays visible when open.
    const rx = -degreesToRadians(params.lidOpenDegrees);
    const pivot = (mesh: MeshData): MeshData =>
      translateMesh(
        Math.abs(rx) > 1e-5 ? rotateMeshEulerXYZ(mesh, rx, 0, 0) : mesh,
        0,
        baseTopY,
        -halfD,
      );
    for (const mesh of lidFrame) {
      frameParts.push(pivot(mesh));
    }
    for (const mesh of lidUpholstery) {
      upholsteryParts.push(pivot(mesh));
    }
  } else {
    upholsteryParts.push(
      buildCushionLoftMesh({
        widthMeters: totalW,
        depthMeters: totalD,
        thicknessMeters: cushionH,
        cornerRadiusMeters: cushionCornerRadius,
        crownHeightMeters,
        yBottomMeters: baseTopY,
        lod,
        style,
      }),
      ...buildTuftingButtons().map((mesh) => translateMesh(mesh, 0, baseTopY, 0)),
    );
    const piping = buildPiping(baseTopY - 0.004);
    if (piping) {
      upholsteryParts.push(piping);
    }
  }

  // 4. V2 design style modular components
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.008, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.011));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: totalW + 0.006,
          spanMeters: totalD + 0.006,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.014,
          cornerRadiusMeters: isRound ? halfW : 0.02,
          orientation: 'xz',
          lod: 1,
          style,
        }),
        0,
        baseBotY + 0.002,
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
    const stripY = baseBotY + baseH * 0.5;
    const stripZ = halfD + 0.001;
    builder.addPart({
      partId: 'atompunk-ottoman-pocket',
      parentId: 'ottoman-body',
      label: 'Atompunk Ottoman Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-ottoman-lenses',
      parentId: 'ottoman-body',
      label: 'Atompunk Ottoman Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.03, Math.min(0.06, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.044)));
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
      const gearX = halfW + 0.005;
      const gearY = baseBotY + baseH * 0.5;
      accentParts.push(
        translateMesh(gear, gearX, gearY, 0),
        buildStrutMesh({
          start: [halfW * 0.8, gearY, 0],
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
      const dialR = Math.max(0.018, Math.min(0.03, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.024)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.012,
        includeStem: false,
        lod: 1,
        style,
      });
      const gaugePos: VectorTuple = [0, baseBotY + baseH * 0.5, halfD - 0.002];
      accentParts.push(translateMesh(gauge.housingMesh, gaugePos[0], gaugePos[1], gaugePos[2]));
      builder.addPart({
        partId: 'steampunk-ottoman-gauge-dial',
        parentId: 'ottoman-body',
        label: 'Victorian Ottoman Pressure Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugePos[0], gaugePos[1], gaugePos[2]),
      });
    }
  }

  builder.addPart({
    partId: 'ottoman-body',
    parentId: null,
    label: 'Ottoman Body, Base & Feet',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameParts),
  });

  builder.addPart({
    partId: 'ottoman-cushion',
    parentId: 'ottoman-body',
    label: 'Upholstered Cushion',
    materialSlot: 'upholstery',
    material: upholsteryMaterial,
    mesh: mergeMeshes(upholsteryParts),
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'ottoman-hardware',
      parentId: 'ottoman-body',
      label: 'Runners, Trims & Hardware',
      materialSlot: 'accent',
      material: accentMaterial,
      mesh: mergeMeshes(accentParts),
    });
  }

  // 5. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'seam-perimeter',
    ownerPartId: 'ottoman-cushion',
    socketType: 'surface',
    position: [0, baseTopY, halfD],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank',
    ownerPartId: 'ottoman-body',
    socketType: 'socket',
    position: [halfW, baseBotY + baseH * 0.5, 0],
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

  const topY = totalH;
  const topHalfW = halfW * 0.8;
  const topHalfD = halfD * 0.8;
  builder.addSupportSurface({
    id: 'top',
    polygon: [
      [-topHalfW, topY, -topHalfD],
      [topHalfW, topY, -topHalfD],
      [topHalfW, topY, topHalfD],
      [-topHalfW, topY, topHalfD],
    ],
    normal: [0, 1, 0],
    elevationMeters: topY,
  });

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'bedroom', 'living-room', 'interior'],
  });
  builder.addConnector({
    id: 'seat-mount',
    type: 'surface',
    position: [0, topY, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['seat', 'footrest', 'tray', 'tabletop'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
