import { RECIPE_SCHEMA_VERSION } from '../app-version';
import type {
  AssetLod,
  AssetRecipe,
  AssetResult,
  Diagnostic,
  ParameterRecord,
  ParameterValue,
} from '../model/assets/contract';
import type { ParameterDefinition, ParameterGroupId } from '../model/assets/parameter-schema';
import { validateRecipeEnvelope, type ValidationResult } from '../model/assets/validation';
import {
  BARREL_DEFAULT_PARAMETERS,
  BARREL_GENERATOR_ID,
  BARREL_GENERATOR_VERSION,
  BARREL_PARAMETER_SCHEMA,
  createDefaultBarrelRecipe,
  validateBarrelSemantics,
  type BarrelParameters,
} from '../model/families/containers/barrel';
import {
  BOTTLE_DEFAULT_PARAMETERS,
  BOTTLE_GENERATOR_ID,
  BOTTLE_GENERATOR_VERSION,
  BOTTLE_PARAMETER_SCHEMA,
  createDefaultBottleRecipe,
  validateBottleSemantics,
  type BottleParameters,
} from '../model/families/containers/bottle';
import {
  computeCrateUsableWallHeight,
  CRATE_DEFAULT_PARAMETERS,
  CRATE_GENERATOR_ID,
  CRATE_GENERATOR_VERSION,
  CRATE_PARAMETER_SCHEMA,
  createDefaultCrateRecipe,
  validateCrateSemantics,
  type CrateLidStyle,
  type CrateParameters,
} from '../model/families/containers/crate';
import {
  CHAIR_DEFAULT_PARAMETERS,
  CHAIR_GENERATOR_ID,
  CHAIR_GENERATOR_VERSION,
  CHAIR_PARAMETER_SCHEMA,
  createDefaultChairRecipe,
  validateChairSemantics,
  type ChairParameters,
} from '../model/families/furniture/chair';
import {
  computeMonitorDisplayDimensions,
  createDefaultMonitorRecipe,
  isCrtMonitorType,
  MONITOR_DEFAULT_PARAMETERS,
  MONITOR_GENERATOR_ID,
  MONITOR_GENERATOR_VERSION,
  MONITOR_PARAMETER_SCHEMA,
  validateMonitorSemantics,
  type MonitorAspectRatio,
  type MonitorDisplayType,
  type MonitorOrientation,
  type MonitorParameters,
} from '../model/families/electronics/monitor';
import {
  createDefaultTableRecipe,
  TABLE_DEFAULT_PARAMETERS,
  TABLE_GENERATOR_ID,
  TABLE_GENERATOR_VERSION,
  TABLE_PARAMETER_SCHEMA,
  validateTableSemantics,
  type TableParameters,
} from '../model/families/furniture/table';
import { generateBarrelAsset } from './containers/barrel/generate';
import { generateBottleAsset } from './containers/bottle/generate';
import { generateCrateAsset } from './containers/crate/generate';
import { generateMonitorAsset } from './electronics/monitor/generate';
import { generateChairAsset } from './furniture/chair/generate';
import { generateTableAsset } from './furniture/table/generate';
import {
  randomizeRecipeParameters,
  type RandomizeOutcome,
} from './shared/randomizer';

export interface FamilyGeneratorDescriptor<TParameters extends ParameterRecord = ParameterRecord> {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly schema: readonly ParameterDefinition[];
  readonly defaultParameters: TParameters;
  readonly createDefaultRecipe: (lod?: AssetLod, seed?: string) => AssetRecipe<TParameters>;
  readonly validateRecipe: (rawRecipe: unknown) => ValidationResult<TParameters>;
  readonly validateSemantics: (parameters: ParameterRecord) => readonly Diagnostic[];
  readonly randomizeParameters: (
    recipe: AssetRecipe<TParameters>,
    seed: string,
    group?: ParameterGroupId,
  ) => RandomizeOutcome<TParameters>;
  readonly generate: (
    recipe: AssetRecipe<TParameters>,
    extraDiagnostics?: readonly Diagnostic[],
  ) => AssetResult<TParameters>;
}

function repairTableCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const shape = candidate['topShape'];
  const width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.4;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.85;

  if (shape === 'round' || shape === 'square') {
    if (!lockedSet.has('depthMeters')) {
      const clampedSquare = Math.min(1.55, Math.max(0.45, width));
      if (!lockedSet.has('widthMeters')) {
        candidate['widthMeters'] = clampedSquare;
      }
      candidate['depthMeters'] = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : clampedSquare;
      depth = candidate['depthMeters'] as number;
    } else if (!lockedSet.has('widthMeters')) {
      candidate['widthMeters'] = depth;
    }
  }

  const finalW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : width;
  const finalD = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : depth;
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.75;
  const topThick = typeof candidate['topThicknessMeters'] === 'number' ? candidate['topThicknessMeters'] : 0.036;

  if (!lockedSet.has('topThicknessMeters') && topThick > height - 0.2) {
    candidate['topThicknessMeters'] = Math.max(0.018, Math.round((height - 0.22) * 1000) / 1000);
  }

  const safeTopThick = typeof candidate['topThicknessMeters'] === 'number' ? candidate['topThicknessMeters'] : topThick;
  const bevel = typeof candidate['bevelMeters'] === 'number' ? candidate['bevelMeters'] : 0.006;
  if (!lockedSet.has('bevelMeters') && bevel > safeTopThick * 0.42) {
    candidate['bevelMeters'] = Math.floor(safeTopThick * 0.4 * 1000) / 1000;
  }

  if (shape === 'rounded-rectangle' && !lockedSet.has('cornerRadiusMeters')) {
    const maxR = Math.min(finalW, finalD) * 0.42;
    const curR = typeof candidate['cornerRadiusMeters'] === 'number' ? candidate['cornerRadiusMeters'] : 0.06;
    if (curR > maxR) {
      candidate['cornerRadiusMeters'] = Math.max(0.01, Math.floor(maxR * 200) / 200);
    }
  }

  const baseStyle = candidate['baseStyle'];
  const isPedestalLike = baseStyle === 'pedestal' || baseStyle === 'bistro-claw';
  const isSideFrame = baseStyle === 'trestle' || baseStyle === 'folding-x';

  // Ensure folding-x and hairpin legs stay proportional when unlocked
  if (baseStyle === 'folding-x' && !lockedSet.has('legWidthMeters')) {
    const curW = typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.028;
    candidate['legWidthMeters'] = Math.min(0.044, Math.max(0.018, curW));
  } else if (baseStyle === 'hairpin' && !lockedSet.has('legWidthMeters')) {
    const curW = typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.022;
    candidate['legWidthMeters'] = Math.min(0.032, Math.max(0.016, curW));
  }

  const legW = typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.06;
  const safeBevel = typeof candidate['bevelMeters'] === 'number' ? candidate['bevelMeters'] : bevel;
  if (!isPedestalLike && !lockedSet.has('legInsetMeters')) {
    const minInset = legW * 0.5 + safeBevel + 0.015;
    const maxInset = Math.min(0.24, Math.min(finalW, finalD) * 0.32 - legW * 0.5);
    const curInset = typeof candidate['legInsetMeters'] === 'number' ? candidate['legInsetMeters'] : 0.09;
    const targetInset = Math.max(minInset, Math.min(Math.max(minInset, maxInset), curInset));
    candidate['legInsetMeters'] = Math.round(targetInset * 200) / 200;
  }

  if (isSideFrame && (shape === 'round' || shape === 'oval') && !lockedSet.has('legInsetMeters')) {
    const minSpan = Math.min(finalW, finalD);
    candidate['legInsetMeters'] = Math.min(0.24, Math.max(0.12, Math.round(minSpan * 0.24 * 200) / 200));
  }

  // Keep monoblock plastic cohesive if materials are unlocked
  if (baseStyle === 'monoblock-plastic') {
    if (!lockedSet.has('topMaterial')) {
      candidate['topMaterial'] = 'plastic-molded';
    }
    if (!lockedSet.has('structureMaterial')) {
      candidate['structureMaterial'] = 'plastic-molded';
    }
  }

  // Keep structureMetalness coherent with chosen structureMaterial when unlocked
  if (!lockedSet.has('structureMetalness')) {
    const mat = candidate['structureMaterial'];
    const isMetal = typeof mat === 'string' && (mat.startsWith('metal-') || mat === 'fantasy-ornate');
    candidate['structureMetalness'] = mat === 'metal-chrome' ? 0.95 : isMetal ? 0.8 : 0.0;
  }
}

function repairBarrelCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const variant = candidate['variant'];
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.82;
  const endR = typeof candidate['endRadiusMeters'] === 'number' ? candidate['endRadiusMeters'] : 0.24;

  if (variant === 'metal') {
    if (!lockedSet.has('profileCurve')) {
      candidate['profileCurve'] = 'industrial-drum';
    }
    if (!lockedSet.has('bulgeRatio')) {
      candidate['bulgeRatio'] = Math.min(1.06, typeof candidate['bulgeRatio'] === 'number' ? candidate['bulgeRatio'] : 1.03);
    }
    if (!lockedSet.has('bodyMaterial')) {
      const mat = candidate['bodyMaterial'];
      if (typeof mat === 'string' && !mat.startsWith('metal-')) {
        candidate['bodyMaterial'] = 'metal-steel';
      }
    }
  } else if (variant === 'wood') {
    if (!lockedSet.has('bodyMaterial')) {
      const mat = candidate['bodyMaterial'];
      if (typeof mat === 'string' && !mat.startsWith('wood-')) {
        candidate['bodyMaterial'] = 'wood-rustic';
      }
    }
    if (!lockedSet.has('profileCurve') && candidate['profileCurve'] === 'industrial-drum') {
      candidate['profileCurve'] = 'classic-sine';
    }
  }

  if (!lockedSet.has('wallThicknessMeters')) {
    const curWall = typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.022;
    const maxWall = Math.min(endR * 0.28, height * 0.15);
    if (curWall >= maxWall) {
      candidate['wallThicknessMeters'] = Math.max(0.008, Math.floor(maxWall * 1000) / 1000);
    }
  }

  const bandCount = typeof candidate['bandCount'] === 'number' ? candidate['bandCount'] : 3;
  const bandW = typeof candidate['bandWidthMeters'] === 'number' ? candidate['bandWidthMeters'] : 0.036;
  if (bandCount > 0 && bandCount * bandW >= height * 0.62) {
    if (!lockedSet.has('bandWidthMeters')) {
      const maxBandW = Math.max(0.012, Math.floor(((height * 0.58) / bandCount) * 500) / 500);
      candidate['bandWidthMeters'] = maxBandW;
    } else if (!lockedSet.has('bandCount')) {
      candidate['bandCount'] = Math.max(0, Math.floor((height * 0.58) / bandW));
    }
  }
}

function repairChairCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const baseStyle = candidate['baseStyle'];
  let seatW = typeof candidate['seatWidthMeters'] === 'number' ? candidate['seatWidthMeters'] : 0.45;
  const seatD = typeof candidate['seatDepthMeters'] === 'number' ? candidate['seatDepthMeters'] : 0.43;
  let seatH = typeof candidate['seatHeightMeters'] === 'number' ? candidate['seatHeightMeters'] : 0.46;
  const seatT = typeof candidate['seatThicknessMeters'] === 'number' ? candidate['seatThicknessMeters'] : 0.05;
  let backH = typeof candidate['backHeightMeters'] === 'number' ? candidate['backHeightMeters'] : 0.42;

  // Keep tall stool heights sensible on non-pedestal bases when unlocked
  if (baseStyle === 'beach-folding' && !lockedSet.has('seatHeightMeters')) {
    seatH = Math.min(0.42, Math.max(0.31, seatH));
    candidate['seatHeightMeters'] = Math.round(seatH * 100) / 100;
  } else if (baseStyle === 'rocking' && !lockedSet.has('seatHeightMeters')) {
    seatH = Math.min(0.49, Math.max(0.38, seatH));
    candidate['seatHeightMeters'] = Math.round(seatH * 100) / 100;
  } else if (baseStyle !== 'pedestal' && seatH > 0.56 && !lockedSet.has('seatHeightMeters')) {
    seatH = Math.min(0.52, seatH);
    candidate['seatHeightMeters'] = Math.round(seatH * 100) / 100;
  }

  // Keep seat thin on beach-folding sling chairs when unlocked
  if (baseStyle === 'beach-folding' && !lockedSet.has('seatThicknessMeters')) {
    candidate['seatThicknessMeters'] = Math.min(0.03, Math.max(0.02, seatT));
  }

  // Ensure seat thickness leaves safe under-seat height
  const curSeatT = typeof candidate['seatThicknessMeters'] === 'number' ? candidate['seatThicknessMeters'] : seatT;
  const maxSeatT = Math.min(0.12, Math.min(seatH * 0.36, seatH - 0.2));
  if (!lockedSet.has('seatThicknessMeters') && curSeatT > maxSeatT) {
    candidate['seatThicknessMeters'] = Math.max(0.02, Math.floor(maxSeatT * 200) / 200);
  }

  // Keep gaming-bucket backs comfortably tall when unlocked
  if (candidate['backStyle'] === 'gaming-bucket' && backH < 0.58 && !lockedSet.has('backHeightMeters')) {
    backH = 0.72;
    candidate['backHeightMeters'] = backH;
  }

  // Enforce arm constraints per chair spec without silently mutating locked fields
  if (candidate['hasArms'] === true) {
    if (baseStyle === 'folding-x' && !lockedSet.has('hasArms')) {
      candidate['hasArms'] = false;
    } else if (seatW < 0.39) {
      if (!lockedSet.has('seatWidthMeters')) {
        seatW = 0.42;
        candidate['seatWidthMeters'] = seatW;
      } else if (!lockedSet.has('hasArms')) {
        candidate['hasArms'] = false;
      }
    }
  }

  if (candidate['hasArms'] === true) {
    const curArmH = typeof candidate['armHeightMeters'] === 'number' ? candidate['armHeightMeters'] : 0.2;
    if (curArmH >= backH - 0.03) {
      if (!lockedSet.has('armHeightMeters') && backH - 0.04 >= 0.12) {
        candidate['armHeightMeters'] = Math.floor((backH - 0.04) * 100) / 100;
      } else if (!lockedSet.has('backHeightMeters')) {
        backH = Math.min(0.85, Math.max(curArmH + 0.06, 0.3));
        candidate['backHeightMeters'] = Math.round(backH * 100) / 100;
      } else if (!lockedSet.has('hasArms')) {
        candidate['hasArms'] = false;
      }
    }
  }

  // Keep leg section proportional to seat footprint
  if (baseStyle !== 'pedestal' && !lockedSet.has('legWidthMeters')) {
    const curLegW = typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.036;
    const isSlenderTube =
      baseStyle === 'folding-x' || baseStyle === 'sled' || baseStyle === 'beach-folding';
    const maxLegW = Math.min(
      isSlenderTube ? 0.028 : 0.056,
      Math.min(seatW, seatD) / 2.8,
    );
    candidate['legWidthMeters'] = Math.max(0.018, Math.floor(Math.min(curLegW, maxLegW) * 500) / 500);
  }

  // Keep monoblock plastic cohesive when materials are unlocked
  if (baseStyle === 'monoblock-plastic') {
    if (!lockedSet.has('frameMaterial')) candidate['frameMaterial'] = 'plastic-molded';
    if (!lockedSet.has('seatMaterial')) candidate['seatMaterial'] = 'plastic-molded';
    if (!lockedSet.has('upholstery')) candidate['upholstery'] = 'none';
  }

  if (!lockedSet.has('frameMetalness')) {
    const mat = candidate['frameMaterial'];
    const isMetal = typeof mat === 'string' && (mat.startsWith('metal-') || mat === 'fantasy-ornate');
    candidate['frameMetalness'] = mat === 'metal-chrome' ? 0.95 : isMetal ? 0.8 : 0.0;
  }
}

export const TABLE_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<TableParameters> = {
  id: TABLE_GENERATOR_ID,
  version: TABLE_GENERATOR_VERSION,
  name: 'Table',
  schema: TABLE_PARAMETER_SCHEMA,
  defaultParameters: TABLE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultTableRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      TABLE_GENERATOR_ID,
      TABLE_GENERATOR_VERSION,
      TABLE_PARAMETER_SCHEMA,
      validateTableSemantics,
    ) as ValidationResult<TableParameters>,
  validateSemantics: validateTableSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      TABLE_PARAMETER_SCHEMA,
      validateTableSemantics,
      repairTableCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateTableAsset,
};

export const BARREL_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<BarrelParameters> = {
  id: BARREL_GENERATOR_ID,
  version: BARREL_GENERATOR_VERSION,
  name: 'Barrel',
  schema: BARREL_PARAMETER_SCHEMA,
  defaultParameters: BARREL_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultBarrelRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      BARREL_GENERATOR_ID,
      BARREL_GENERATOR_VERSION,
      BARREL_PARAMETER_SCHEMA,
      validateBarrelSemantics,
    ) as ValidationResult<BarrelParameters>,
  validateSemantics: validateBarrelSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      BARREL_PARAMETER_SCHEMA,
      validateBarrelSemantics,
      repairBarrelCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateBarrelAsset,
};

export const CHAIR_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<ChairParameters> = {
  id: CHAIR_GENERATOR_ID,
  version: CHAIR_GENERATOR_VERSION,
  name: 'Chair',
  schema: CHAIR_PARAMETER_SCHEMA,
  defaultParameters: CHAIR_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultChairRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      CHAIR_GENERATOR_ID,
      CHAIR_GENERATOR_VERSION,
      CHAIR_PARAMETER_SCHEMA,
      validateChairSemantics,
    ) as ValidationResult<ChairParameters>,
  validateSemantics: validateChairSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      CHAIR_PARAMETER_SCHEMA,
      validateChairSemantics,
      repairChairCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateChairAsset,
};

function repairCrateCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const variant = candidate['variant'];
  const width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.55;
  const depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.4;
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.35;
  const lidStyle: CrateLidStyle =
    candidate['lidStyle'] === 'closed' || candidate['lidStyle'] === 'hinged'
      ? candidate['lidStyle']
      : 'open';

  // Enforce cardboard cannot have wood/plastic reinforcements without mutating locked fields
  if (variant === 'cardboard' && !lockedSet.has('hasReinforcements')) {
    candidate['hasReinforcements'] = false;
  }

  // Keep material presets coherent with variant when unlocked
  if (variant === 'cardboard') {
    if (!lockedSet.has('bodyMaterial')) candidate['bodyMaterial'] = 'cardboard-kraft';
    if (!lockedSet.has('trimMaterial')) candidate['trimMaterial'] = 'plastic-molded';
    if (!lockedSet.has('bodyRoughness')) candidate['bodyRoughness'] = 0.88;
    if (!lockedSet.has('wallThicknessMeters')) {
      const curWall = typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.008;
      candidate['wallThicknessMeters'] = Math.min(0.012, Math.max(0.005, curWall));
    }
  } else if (variant === 'plastic') {
    if (!lockedSet.has('bodyMaterial')) candidate['bodyMaterial'] = 'plastic-molded';
    if (!lockedSet.has('trimMaterial')) candidate['trimMaterial'] = 'plastic-molded';
    if (!lockedSet.has('hardwareMaterial')) candidate['hardwareMaterial'] = 'plastic-molded';
    if (!lockedSet.has('hardwareMetalness')) candidate['hardwareMetalness'] = 0.0;
    if (!lockedSet.has('bodyRoughness')) {
      const curR = typeof candidate['bodyRoughness'] === 'number' ? candidate['bodyRoughness'] : 0.36;
      candidate['bodyRoughness'] = Math.min(0.48, Math.max(0.24, curR));
    }
  } else if (variant === 'wood') {
    const mat = candidate['bodyMaterial'];
    if (!lockedSet.has('bodyMaterial') && typeof mat === 'string' && !mat.startsWith('wood-') && mat !== 'stylized-craft') {
      candidate['bodyMaterial'] = 'wood-rustic';
    }
  }

  // Keep wallThickness < min(w, d, h) / 3
  const minDim = Math.min(width, depth, height);
  const maxWall = Math.max(0.005, Math.floor((minDim / 3 - 0.002) * 1000) / 1000);
  const curWall = typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.018;
  if (!lockedSet.has('wallThicknessMeters') && curWall > maxWall) {
    candidate['wallThicknessMeters'] = Math.max(0.005, maxWall);
  }

  // Ensure wood slat height >= 0.015 m
  if (variant === 'wood') {
    const safeWall = typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : curWall;
    const usableWallH = computeCrateUsableWallHeight(height, safeWall, lidStyle);
    let slatCount = typeof candidate['slatCount'] === 'number' ? candidate['slatCount'] : 4;
    let slatGap = typeof candidate['slatGapMeters'] === 'number' ? candidate['slatGapMeters'] : 0.004;

    const slatHeightOf = (count: number, gap: number): number =>
      (usableWallH - Math.max(0, count - 1) * gap) / Math.max(1, count);

    if (slatHeightOf(slatCount, slatGap) < 0.015) {
      if (!lockedSet.has('slatGapMeters')) {
        slatGap = 0.002;
        candidate['slatGapMeters'] = slatGap;
      }
      if (slatHeightOf(slatCount, slatGap) < 0.015 && !lockedSet.has('slatCount')) {
        const maxSlats = Math.max(2, Math.floor((usableWallH + slatGap) / (0.016 + slatGap)));
        slatCount = Math.min(slatCount, Math.max(2, maxSlats));
        candidate['slatCount'] = slatCount;
      }
    }
  }
}

export const CRATE_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<CrateParameters> = {
  id: CRATE_GENERATOR_ID,
  version: CRATE_GENERATOR_VERSION,
  name: 'Crate',
  schema: CRATE_PARAMETER_SCHEMA,
  defaultParameters: CRATE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultCrateRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      CRATE_GENERATOR_ID,
      CRATE_GENERATOR_VERSION,
      CRATE_PARAMETER_SCHEMA,
      validateCrateSemantics,
    ) as ValidationResult<CrateParameters>,
  validateSemantics: validateCrateSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      CRATE_PARAMETER_SCHEMA,
      validateCrateSemantics,
      repairCrateCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateCrateAsset,
};

function repairMonitorCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const displayType: MonitorDisplayType =
    candidate['displayType'] === 'ultra-thin' ||
    candidate['displayType'] === 'crt' ||
    candidate['displayType'] === 'curved' ||
    candidate['displayType'] === 'retro-terminal' ||
    candidate['displayType'] === 'retro-futurist' ||
    candidate['displayType'] === 'broadcast-pvm'
      ? candidate['displayType']
      : 'lcd';

  const isCrt = isCrtMonitorType(displayType);

  if (isCrt) {
    if (!lockedSet.has('aspectRatio')) {
      candidate['aspectRatio'] = '4:3';
    }
    if (!lockedSet.has('bodyDepthMeters')) {
      const curD = typeof candidate['bodyDepthMeters'] === 'number' ? candidate['bodyDepthMeters'] : 0.36;
      candidate['bodyDepthMeters'] = Math.max(0.24, Math.min(0.46, curD));
    }
    if (!lockedSet.has('diagonalInches')) {
      const curDiag = typeof candidate['diagonalInches'] === 'number' ? candidate['diagonalInches'] : 17;
      candidate['diagonalInches'] = Math.max(12, Math.min(21, Math.round(curDiag)));
    }
    if (!lockedSet.has('orientation')) {
      candidate['orientation'] = 'landscape';
    }
    if (!lockedSet.has('bezelMeters')) {
      const curB = typeof candidate['bezelMeters'] === 'number' ? candidate['bezelMeters'] : 0.032;
      candidate['bezelMeters'] = Math.max(0.02, Math.min(0.045, curB));
    }
    if (!lockedSet.has('standHeightMeters')) {
      const curH = typeof candidate['standHeightMeters'] === 'number' ? candidate['standHeightMeters'] : 0.08;
      candidate['standHeightMeters'] = Math.max(0.05, Math.min(0.18, curH));
    }
  } else if (displayType === 'curved') {
    if (!lockedSet.has('orientation')) {
      candidate['orientation'] = 'landscape';
    }
    if (!lockedSet.has('aspectRatio') && candidate['aspectRatio'] === '4:3') {
      candidate['aspectRatio'] = '21:9';
    }
    if (!lockedSet.has('diagonalInches')) {
      const curDiag = typeof candidate['diagonalInches'] === 'number' ? candidate['diagonalInches'] : 34;
      candidate['diagonalInches'] = Math.max(24, Math.min(49, Math.round(curDiag)));
    }
    if (!lockedSet.has('bodyDepthMeters')) {
      candidate['bodyDepthMeters'] = 0.045;
    }
  } else if (displayType === 'ultra-thin') {
    if (!lockedSet.has('bodyDepthMeters')) {
      candidate['bodyDepthMeters'] = 0.016;
    }
    if (!lockedSet.has('bezelMeters')) {
      candidate['bezelMeters'] = 0.004;
    }
  } else {
    if (!lockedSet.has('bodyDepthMeters')) {
      const curD = typeof candidate['bodyDepthMeters'] === 'number' ? candidate['bodyDepthMeters'] : 0.042;
      candidate['bodyDepthMeters'] = Math.min(0.07, Math.max(0.025, curD));
    }
  }

  const aspect: MonitorAspectRatio =
    candidate['aspectRatio'] === '4:3' ||
    candidate['aspectRatio'] === '21:9' ||
    candidate['aspectRatio'] === '32:9'
      ? candidate['aspectRatio']
      : '16:9';
  const orientation: MonitorOrientation =
    candidate['orientation'] === 'portrait' ? 'portrait' : 'landscape';
  const diag = typeof candidate['diagonalInches'] === 'number' ? candidate['diagonalInches'] : 24;
  const dims = computeMonitorDisplayDimensions(diag, aspect, orientation);

  if (displayType === 'curved' && !lockedSet.has('curvatureRadiusMeters')) {
    const minRadius = Math.max(0.8, Math.ceil((dims.screenWidthMeters * 0.65) * 10) / 10);
    const curR =
      typeof candidate['curvatureRadiusMeters'] === 'number'
        ? candidate['curvatureRadiusMeters']
        : 1.5;
    candidate['curvatureRadiusMeters'] = Math.min(3.0, Math.max(minRadius, curR));
  }

  const maxBezel = Math.max(0.003, Math.floor((Math.min(dims.screenWidthMeters, dims.screenHeightMeters) / 4 - 0.002) * 1000) / 1000);
  const curBezel = typeof candidate['bezelMeters'] === 'number' ? candidate['bezelMeters'] : 0.012;
  if (!lockedSet.has('bezelMeters') && curBezel > maxBezel) {
    candidate['bezelMeters'] = Math.max(0.003, maxBezel);
  }

  if (isCrt || candidate['standStyle'] !== 'ergonomic-arm') {
    if (!lockedSet.has('monitorCount')) {
      candidate['monitorCount'] = 1;
    }
  }
  if (displayType === 'curved') {
    if (!lockedSet.has('monitor2Orientation')) {
      candidate['monitor2Orientation'] = 'landscape';
    }
    if (!lockedSet.has('monitor3Orientation')) {
      candidate['monitor3Orientation'] = 'landscape';
    }
  }
}

export const MONITOR_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<MonitorParameters> = {
  id: MONITOR_GENERATOR_ID,
  version: MONITOR_GENERATOR_VERSION,
  name: 'Monitor',
  schema: MONITOR_PARAMETER_SCHEMA,
  defaultParameters: MONITOR_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultMonitorRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      MONITOR_GENERATOR_ID,
      MONITOR_GENERATOR_VERSION,
      MONITOR_PARAMETER_SCHEMA,
      validateMonitorSemantics,
    ) as ValidationResult<MonitorParameters>,
  validateSemantics: validateMonitorSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      MONITOR_PARAMETER_SCHEMA,
      validateMonitorSemantics,
      repairMonitorCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateMonitorAsset,
};

function repairBottleCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.28;
  let bodyR = typeof candidate['bodyRadiusMeters'] === 'number' ? candidate['bodyRadiusMeters'] : 0.045;

  const maxBodyR = Math.max(0.015, Math.floor((height * 0.44) * 1000) / 1000);
  if (!lockedSet.has('bodyRadiusMeters') && bodyR >= maxBodyR) {
    bodyR = Math.min(0.12, maxBodyR);
    candidate['bodyRadiusMeters'] = bodyR;
  }

  let neckR = typeof candidate['neckRadiusMeters'] === 'number' ? candidate['neckRadiusMeters'] : 0.012;
  const maxNeckR = Math.max(0.005, Math.floor((bodyR * 0.68) * 1000) / 1000);
  if (!lockedSet.has('neckRadiusMeters') && neckR >= maxNeckR) {
    neckR = Math.min(0.04, maxNeckR);
    candidate['neckRadiusMeters'] = neckR;
  }

  const wallT = typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.0025;
  const maxWallT = Math.max(0.001, Math.floor((neckR * 0.44) * 2000) / 2000);
  if (!lockedSet.has('wallThicknessMeters') && wallT >= maxWallT) {
    candidate['wallThicknessMeters'] = Math.min(0.008, maxWallT);
  }

  // Keep material roughness sensible for glass vs ceramic when unlocked
  if (!lockedSet.has('bodyRoughness')) {
    const mat = candidate['material'];
    if (mat === 'glass') {
      candidate['bodyRoughness'] = 0.08;
    } else if (mat === 'plastic') {
      candidate['bodyRoughness'] = 0.22;
    }
  }
}

export const BOTTLE_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<BottleParameters> = {
  id: BOTTLE_GENERATOR_ID,
  version: BOTTLE_GENERATOR_VERSION,
  name: 'Bottle',
  schema: BOTTLE_PARAMETER_SCHEMA,
  defaultParameters: BOTTLE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultBottleRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      BOTTLE_GENERATOR_ID,
      BOTTLE_GENERATOR_VERSION,
      BOTTLE_PARAMETER_SCHEMA,
      validateBottleSemantics,
    ) as ValidationResult<BottleParameters>,
  validateSemantics: validateBottleSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      BOTTLE_PARAMETER_SCHEMA,
      validateBottleSemantics,
      repairBottleCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateBottleAsset,
};

export interface GeneratorRegistry {
  listFamilies(): readonly FamilyGeneratorDescriptor[];
  getFamily(id: string): FamilyGeneratorDescriptor | undefined;
  hasFamily(id: string): boolean;
}

export function createGeneratorRegistry(): GeneratorRegistry {
  const families = new Map<string, FamilyGeneratorDescriptor>([
    [TABLE_FAMILY_DESCRIPTOR.id, TABLE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [BARREL_FAMILY_DESCRIPTOR.id, BARREL_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CHAIR_FAMILY_DESCRIPTOR.id, CHAIR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CRATE_FAMILY_DESCRIPTOR.id, CRATE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [BOTTLE_FAMILY_DESCRIPTOR.id, BOTTLE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [MONITOR_FAMILY_DESCRIPTOR.id, MONITOR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
  ]);

  return {
    listFamilies: () => Array.from(families.values()),
    getFamily: (id) => families.get(id),
    hasFamily: (id) => families.has(id),
  };
}
