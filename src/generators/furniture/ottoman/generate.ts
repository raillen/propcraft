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
import {
  buildDomedButtonMesh,
  buildLegFerruleMesh,
} from '../../shared/detail-primitives';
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
  const isBench = params.ottomanStyle === 'bench-long';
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

  // 1. Feet / plinth / X-pedestal (strictly grounded at Y = 0)
  let footExtentX = halfW * 0.9;
  let footExtentZ = halfD * 0.9;
  const footPositions: (readonly [number, number])[] = isRound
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
  if (isBench && totalW >= 1.25 && lod < 2 && (params.footStyle === 'tapered-wood' || params.footStyle === 'bun-feet')) {
    footPositions.push([0, -(halfD - 0.07)], [0, halfD - 0.07]);
  }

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
  } else if (params.footStyle === 'cross-base') {
    const armX = isRound ? halfW * 0.58 : Math.max(0.16, halfW - 0.08);
    const armZ = isRound ? halfD * 0.58 : Math.max(0.14, halfD - 0.08);
    const padH = 0.006;
    const barW = 0.016;
    footExtentX = armX;
    footExtentZ = armZ;

    // Central crossing steel X-bars resting on floor leveling pads at Y = 0
    accentParts.push(
      buildStrutMesh({
        start: [-armX, padH + barW * 0.4, -armZ],
        end: [armX, padH + barW * 0.4, armZ],
        widthMeters: barW,
        isRound: false,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [-armX, padH + barW * 0.4, armZ],
        end: [armX, padH + barW * 0.4, -armZ],
        widthMeters: barW,
        isRound: false,
        lod: 2,
        style,
      }),
    );

    // 4 floor pads + rising angled pedestal arms + top mounting spider plate
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        accentParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: 0.028,
              depthMeters: 0.028,
              thicknessMeters: padH,
              shape: 'rectangle',
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: 0,
            }),
            sx * armX,
            0,
            sz * armZ,
          ),
          buildStrutMesh({
            start: [sx * armX * 0.25, padH + barW * 0.4, sz * armZ * 0.25],
            end: [sx * armX * 0.88, baseBotY + 0.004, sz * armZ * 0.88],
            widthMeters: barW * 0.9,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      }
    }
    if (lod < 2) {
      accentParts.push(
        buildExtrudedPanelMesh({
          widthMeters: armX * 1.4,
          depthMeters: armZ * 1.4,
          thicknessMeters: 0.01,
          shape: 'rectangle',
          bevelMeters: 0.001,
          lod: 2,
          style,
          yBottomMeters: baseBotY - 0.008,
        }),
      );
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
            isRound: true,
            lod: lod === 0 ? 1 : lod,
            style,
          }),
        );
        if (lod === 0 && legH >= 0.05) {
          accentParts.push(
            buildLegFerruleMesh({
              radiusMeters: 0.0135,
              heightMeters: Math.min(0.028, legH * 0.32),
              x: fx,
              z: fz,
              yBottomMeters: 0,
              lod: 1,
              style,
            }),
          );
        }
      }
    }
    if (isBench && legH >= 0.09 && lod < 2) {
      const spanX = halfW - 0.07;
      const spanZ = halfD - 0.07;
      for (const sz of [-1, 1] as const) {
        frameParts.push(
          buildStrutMesh({
            start: [-spanX, baseBotY - 0.018, sz * spanZ],
            end: [spanX, baseBotY - 0.018, sz * spanZ],
            widthMeters: 0.022,
            isRound: false,
            lod: 2,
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

  // 3. Cushion (+ cushion tailoring, lid board, hinge pivot, and optional serving tray)
  const cushionCornerRadius = isRound ? halfW * 0.98 : 0.05;
  const localTopBaseY = boardT + cushionH;

  const buildCushionTailoring = (): readonly MeshData[] => {
    if (lod === 2 || params.cushionStyle === 'smooth') {
      return [];
    }
    const meshes: MeshData[] = [];
    if (params.cushionStyle === 'channel-pleated') {
      const channelCount = lod === 0 ? Math.max(4, Math.min(9, Math.round(totalW / 0.14))) : 4;
      const spanW = Math.max(0.24, totalW - 0.12);
      const pitch = spanW / channelCount;
      const ribDiam = Math.min(0.055, pitch * 0.42);
      for (let c = 0; c < channelCount; c += 1) {
        const cx = -spanW * 0.5 + (c + 0.5) * pitch;
        const radialX = cx / halfW;
        const crownLift = maxCrown * Math.max(0, 1 - radialX * radialX);
        const halfRibZ = isRound
          ? Math.max(0.06, Math.sqrt(Math.max(0, halfW * halfW - cx * cx)) * 0.78)
          : Math.max(0.08, halfD - 0.055);
        meshes.push(
          buildStrutMesh({
            start: [cx, localTopBaseY + crownLift * 0.6 - ribDiam * 0.14, -halfRibZ],
            end: [cx, localTopBaseY + crownLift * 0.6 - ribDiam * 0.14, halfRibZ],
            widthMeters: ribDiam,
            isRound: true,
            lod: lod === 0 ? 1 : 2,
            style,
          }),
        );
      }
    } else if (params.cushionStyle === 'biscuit-tufted') {
      const gridCols = lod === 0 ? Math.max(2, Math.round(totalW / 0.24)) : 2;
      const gridRows = lod === 0 ? Math.max(2, Math.round(totalD / 0.24)) : 2;
      for (let c = 1; c < gridCols; c += 1) {
        const bx = -halfW + (c / gridCols) * totalW;
        const zLimit = isRound ? Math.sqrt(Math.max(0, halfW * halfW - bx * bx)) * 0.78 : halfD - 0.04;
        if (zLimit > 0.06) {
          meshes.push(
            buildStrutMesh({
              start: [bx, localTopBaseY + maxCrown * 0.78, -zLimit],
              end: [bx, localTopBaseY + maxCrown * 0.78, zLimit],
              widthMeters: 0.012,
              isRound: lod === 0,
              lod: lod === 0 ? 1 : 2,
              style,
            }),
          );
        }
      }
      for (let r = 1; r < gridRows; r += 1) {
        const bz = -halfD + (r / gridRows) * totalD;
        const xLimit = isRound ? Math.sqrt(Math.max(0, halfD * halfD - bz * bz)) * 0.78 : halfW - 0.04;
        if (xLimit > 0.06) {
          meshes.push(
            buildStrutMesh({
              start: [-xLimit, localTopBaseY + maxCrown * 0.78, bz],
              end: [xLimit, localTopBaseY + maxCrown * 0.78, bz],
              widthMeters: 0.012,
              isRound: lod === 0,
              lod: lod === 0 ? 1 : 2,
              style,
            }),
          );
        }
      }
    }
    return meshes;
  };

  const buildTuftingButtons = (): readonly MeshData[] => {
    if (!params.hasTufting || lod === 2) {
      return [];
    }
    const button = buildDomedButtonMesh({
      radiusMeters: 0.012,
      thicknessMeters: 0.01,
      axis: 'y',
      lod: lod === 0 ? 1 : 2,
      style,
    });
    const rawCols = Math.max(2, Math.round(totalW / 0.22));
    const rawRows = Math.max(2, Math.round(totalD / 0.22));
    const cols = lod === 0 ? rawCols : Math.min(3, rawCols);
    const rows = lod === 0 ? rawRows : Math.min(2, rawRows);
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
    if (isRound) {
      const innerR = Math.max(0.04, halfW - 0.008);
      const outerR = halfW + 0.005;
      return translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.006, radius: innerR },
            { y: -0.006, radius: outerR },
            { y: 0, radius: outerR + 0.003 },
            { y: 0.006, radius: outerR },
            { y: 0.006, radius: innerR },
          ],
          radialSegments: lod === 0 ? 24 : 16,
          capBottom: false,
          capTop: false,
        }),
        0,
        yLocal,
        0,
      );
    }
    return translateMesh(
      buildPerimeterTrimComponent({
        widthMeters: totalW + 0.006,
        spanMeters: totalD + 0.006,
        trimThicknessMeters: 0.012,
        trimDepthMeters: 0.012,
        cornerRadiusMeters: 0.05,
        orientation: 'xz',
        lod: lod === 0 ? 1 : 2,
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
    const lidUpholstery: MeshData[] = [
      lidCushion,
      ...buildCushionTailoring().map((mesh) => translateMesh(mesh, 0, 0, halfD)),
      ...buildTuftingButtons(),
    ];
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
    // Storage chest rear barrel hinges + front lift clasp tab at LOD0
    if (lod === 0) {
      const hingeSpanX = Math.max(0.12, halfW * 0.62);
      for (const sx of [-1, 1] as const) {
        accentParts.push(
          buildStrutMesh({
            start: [sx * hingeSpanX - 0.024, baseTopY, -halfD - 0.004],
            end: [sx * hingeSpanX + 0.024, baseTopY, -halfD - 0.004],
            widthMeters: 0.011,
            isRound: true,
            lod: 1,
            style,
          }),
        );
      }
      // Subtle front brass lift-tab / keyhole escutcheon plate
      accentParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.064,
            depthMeters: 0.006,
            thicknessMeters: 0.022,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.006,
            bevelMeters: 0.0015,
            lod: 1,
            style,
            yBottomMeters: baseTopY - 0.026,
          }),
          0,
          0,
          halfD + 0.002,
        ),
      );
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
      ...buildCushionTailoring().map((mesh) => translateMesh(mesh, 0, baseTopY, 0)),
      ...buildTuftingButtons().map((mesh) => translateMesh(mesh, 0, baseTopY, 0)),
    );
    const piping = buildPiping(baseTopY - 0.004);
    if (piping) {
      upholsteryParts.push(piping);
    }
  }

  // Optional hardwood cocktail serving tray with metal side handles on top of closed cushion
  const showTray = params.hasServingTray && !(isChest && params.lidOpenDegrees > 0);
  let trayTopY: number | undefined;
  let trayHalfW = 0;
  let trayHalfD = 0;
  if (showTray) {
    const trayW = Math.min(0.48, Math.max(0.28, totalW * 0.56));
    const trayD = Math.min(0.36, Math.max(0.22, totalD * 0.56));
    const trayBaseT = 0.012;
    const trayRimH = 0.026;
    const trayRimT = 0.014;
    const trayBotY = totalH + maxCrown * 0.65 - 0.004;
    trayTopY = trayBotY + trayBaseT;
    trayHalfW = trayW * 0.44;
    trayHalfD = trayD * 0.44;

    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: trayW,
        depthMeters: trayD,
        thicknessMeters: trayBaseT,
        shape: 'rectangle',
        bevelMeters: lod === 2 ? 0 : 0.002,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: trayBotY,
      }),
    );
    for (const sz of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: trayW,
            depthMeters: trayRimT,
            thicknessMeters: trayRimH,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: trayBotY + trayBaseT,
          }),
          0,
          0,
          sz * (trayD * 0.5 - trayRimT * 0.5),
        ),
      );
    }
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: trayRimT,
            depthMeters: Math.max(0.08, trayD - trayRimT * 2),
            thicknessMeters: trayRimH,
            shape: 'rectangle',
            bevelMeters: 0.001,
            lod: 2,
            style,
            yBottomMeters: trayBotY + trayBaseT,
          }),
          sx * (trayW * 0.5 - trayRimT * 0.5),
          0,
          0,
        ),
      );
      if (lod < 2) {
        const handleX = sx * (trayW * 0.5 + 0.014);
        const handleY = trayBotY + trayBaseT + trayRimH * 0.62;
        accentParts.push(
          buildStrutMesh({
            start: [handleX, handleY, -0.055],
            end: [handleX, handleY, 0.055],
            widthMeters: 0.007,
            isRound: lod === 0,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [sx * (trayW * 0.5 - 0.002), handleY, -0.048],
            end: [handleX, handleY, -0.048],
            widthMeters: 0.006,
            isRound: lod === 0,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [sx * (trayW * 0.5 - 0.002), handleY, 0.048],
            end: [handleX, handleY, 0.048],
            widthMeters: 0.006,
            isRound: lod === 0,
            lod: 2,
            style,
          }),
        );
      }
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

  if (trayTopY !== undefined) {
    builder.addSupportSurface({
      id: 'tray-top',
      polygon: [
        [-trayHalfW, trayTopY, -trayHalfD],
        [trayHalfW, trayTopY, -trayHalfD],
        [trayHalfW, trayTopY, trayHalfD],
        [-trayHalfW, trayTopY, trayHalfD],
      ],
      normal: [0, 1, 0],
      elevationMeters: trayTopY,
    });
  }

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
