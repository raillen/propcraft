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
  REFRIGERATOR_DEFAULT_PARAMETERS,
  REFRIGERATOR_GENERATOR_ID,
  REFRIGERATOR_GENERATOR_VERSION,
  REFRIGERATOR_PARAMETER_SCHEMA,
  computeRefrigeratorLayoutMetrics,
  createDefaultRefrigeratorRecipe,
  validateRefrigeratorSemantics,
  type RefrigeratorParameters,
} from '../model/families/appliances/refrigerator';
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
  CABINET_DEFAULT_PARAMETERS,
  CABINET_GENERATOR_ID,
  CABINET_GENERATOR_VERSION,
  CABINET_PARAMETER_SCHEMA,
  computeCabinetLayoutMetrics,
  createDefaultCabinetRecipe,
  validateCabinetSemantics,
  type CabinetParameters,
} from '../model/families/furniture/cabinet';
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
  SHELF_DEFAULT_PARAMETERS,
  SHELF_GENERATOR_ID,
  SHELF_GENERATOR_VERSION,
  SHELF_PARAMETER_SCHEMA,
  computeShelfLayoutMetrics,
  createDefaultShelfRecipe,
  validateShelfSemantics,
  type ShelfParameters,
} from '../model/families/furniture/shelf';
import {
  createDefaultTableRecipe,
  TABLE_DEFAULT_PARAMETERS,
  TABLE_GENERATOR_ID,
  TABLE_GENERATOR_VERSION,
  TABLE_PARAMETER_SCHEMA,
  validateTableSemantics,
  type TableParameters,
} from '../model/families/furniture/table';
import {
  PARK_BENCH_DEFAULT_PARAMETERS,
  PARK_BENCH_GENERATOR_ID,
  PARK_BENCH_GENERATOR_VERSION,
  PARK_BENCH_PARAMETER_SCHEMA,
  computeParkBenchSlatWidths,
  createDefaultParkBenchRecipe,
  validateParkBenchSemantics,
  type ParkBenchParameters,
} from '../model/families/street/park-bench';
import {
  STREET_BIN_DEFAULT_PARAMETERS,
  STREET_BIN_GENERATOR_ID,
  STREET_BIN_GENERATOR_VERSION,
  STREET_BIN_PARAMETER_SCHEMA,
  createDefaultStreetBinRecipe,
  validateStreetBinSemantics,
  type StreetBinParameters,
} from '../model/families/street/street-bin';
import {
  STREET_LIGHT_DEFAULT_PARAMETERS,
  STREET_LIGHT_GENERATOR_ID,
  STREET_LIGHT_GENERATOR_VERSION,
  STREET_LIGHT_PARAMETER_SCHEMA,
  createDefaultStreetLightRecipe,
  validateStreetLightSemantics,
  type StreetLightParameters,
} from '../model/families/street/street-light';
import { generateRefrigeratorAsset } from './appliances/refrigerator/generate';
import { generateBarrelAsset } from './containers/barrel/generate';
import { generateBottleAsset } from './containers/bottle/generate';
import { generateCrateAsset } from './containers/crate/generate';
import { generateMonitorAsset } from './electronics/monitor/generate';
import { generateCabinetAsset } from './furniture/cabinet/generate';
import { generateChairAsset } from './furniture/chair/generate';
import { generateShelfAsset } from './furniture/shelf/generate';
import { generateTableAsset } from './furniture/table/generate';
import { generateParkBenchAsset } from './street/park-bench/generate';
import { generateStreetBinAsset } from './street/street-bin/generate';
import { generateStreetLightAsset } from './street/street-light/generate';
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

function repairShelfCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const frameStyle = candidate['frameStyle'] === 'industrial' ? 'industrial' : 'panel';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.9;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.8;
  let panelT =
    typeof candidate['panelThicknessMeters'] === 'number' ? candidate['panelThicknessMeters'] : 0.025;
  let baseClearance =
    typeof candidate['baseClearanceMeters'] === 'number' ? candidate['baseClearanceMeters'] : 0.05;
  let shelfCount = typeof candidate['shelfCount'] === 'number' ? candidate['shelfCount'] : 5;
  let columnCount = typeof candidate['columnCount'] === 'number' ? candidate['columnCount'] : 1;

  if (baseClearance > height * 0.4 && !lockedSet.has('baseClearanceMeters')) {
    baseClearance = Math.max(0, Math.floor(height * 0.35 * 100) / 100);
    candidate['baseClearanceMeters'] = baseClearance;
  }

  let metrics = computeShelfLayoutMetrics({
    ...SHELF_DEFAULT_PARAMETERS,
    ...(candidate as Partial<ShelfParameters>),
    widthMeters: width,
    heightMeters: height,
    panelThicknessMeters: panelT,
    baseClearanceMeters: baseClearance,
    shelfCount,
    columnCount,
    frameStyle,
  });

  if (metrics.verticalGapMeters < 0.12 && !lockedSet.has('baseClearanceMeters') && baseClearance > 0.04) {
    baseClearance = 0.04;
    candidate['baseClearanceMeters'] = baseClearance;
    metrics = computeShelfLayoutMetrics({
      ...SHELF_DEFAULT_PARAMETERS,
      ...(candidate as Partial<ShelfParameters>),
      widthMeters: width,
      heightMeters: height,
      panelThicknessMeters: panelT,
      baseClearanceMeters: baseClearance,
      shelfCount,
      columnCount,
      frameStyle,
    });
  }

  if (metrics.verticalGapMeters < 0.12 && !lockedSet.has('panelThicknessMeters')) {
    panelT = Math.min(panelT, 0.018);
    candidate['panelThicknessMeters'] = panelT;
  }

  while (
    shelfCount > 2 &&
    !lockedSet.has('shelfCount') &&
    computeShelfLayoutMetrics({
      ...SHELF_DEFAULT_PARAMETERS,
      ...(candidate as Partial<ShelfParameters>),
      widthMeters: width,
      heightMeters: height,
      panelThicknessMeters: panelT,
      baseClearanceMeters: baseClearance,
      shelfCount,
      columnCount,
      frameStyle,
    }).verticalGapMeters < 0.12
  ) {
    shelfCount -= 1;
    candidate['shelfCount'] = shelfCount;
  }

  if (
    !lockedSet.has('heightMeters') &&
    computeShelfLayoutMetrics({
      ...SHELF_DEFAULT_PARAMETERS,
      ...(candidate as Partial<ShelfParameters>),
      widthMeters: width,
      heightMeters: height,
      panelThicknessMeters: panelT,
      baseClearanceMeters: baseClearance,
      shelfCount,
      columnCount,
      frameStyle,
    }).verticalGapMeters < 0.12
  ) {
    height = Math.min(2.8, Math.ceil((baseClearance + shelfCount * panelT + Math.max(1, shelfCount - 1) * 0.13) * 100) / 100);
    candidate['heightMeters'] = height;
  }

  while (
    columnCount > 1 &&
    !lockedSet.has('columnCount') &&
    computeShelfLayoutMetrics({
      ...SHELF_DEFAULT_PARAMETERS,
      ...(candidate as Partial<ShelfParameters>),
      widthMeters: width,
      heightMeters: height,
      panelThicknessMeters: panelT,
      baseClearanceMeters: baseClearance,
      shelfCount,
      columnCount,
      frameStyle,
    }).nicheWidthMeters < 0.12
  ) {
    columnCount -= 1;
    candidate['columnCount'] = columnCount;
  }

  if (
    !lockedSet.has('widthMeters') &&
    computeShelfLayoutMetrics({
      ...SHELF_DEFAULT_PARAMETERS,
      ...(candidate as Partial<ShelfParameters>),
      widthMeters: width,
      heightMeters: height,
      panelThicknessMeters: panelT,
      baseClearanceMeters: baseClearance,
      shelfCount,
      columnCount,
      frameStyle,
    }).nicheWidthMeters < 0.12
  ) {
    const upT = computeShelfLayoutMetrics({
      ...SHELF_DEFAULT_PARAMETERS,
      ...(candidate as Partial<ShelfParameters>),
      panelThicknessMeters: panelT,
      frameStyle,
    }).uprightThicknessMeters;
    width = Math.min(2.4, Math.ceil((columnCount * 0.13 + (columnCount + 1) * upT) * 100) / 100);
    candidate['widthMeters'] = width;
  }

  if (frameStyle === 'industrial') {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && !mat.startsWith('metal-')) {
      candidate['frameMaterial'] = 'metal-iron';
    }
    if (!lockedSet.has('frameMetalness')) {
      candidate['frameMetalness'] = 0.82;
    }
  } else {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && mat.startsWith('metal-')) {
      candidate['frameMaterial'] = 'wood-light';
    }
    if (!lockedSet.has('frameMetalness')) {
      const fMat = candidate['frameMaterial'];
      candidate['frameMetalness'] = typeof fMat === 'string' && fMat.startsWith('metal-') ? 0.7 : 0.0;
    }
  }
}

export const SHELF_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<ShelfParameters> = {
  id: SHELF_GENERATOR_ID,
  version: SHELF_GENERATOR_VERSION,
  name: 'Shelf / Bookcase',
  schema: SHELF_PARAMETER_SCHEMA,
  defaultParameters: SHELF_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultShelfRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      SHELF_GENERATOR_ID,
      SHELF_GENERATOR_VERSION,
      SHELF_PARAMETER_SCHEMA,
      validateShelfSemantics,
    ) as ValidationResult<ShelfParameters>,
  validateSemantics: validateShelfSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      SHELF_PARAMETER_SCHEMA,
      validateShelfSemantics,
      repairShelfCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateShelfAsset,
};

function repairCabinetCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.2;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.8;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.55;
  let panelT =
    typeof candidate['panelThicknessMeters'] === 'number' ? candidate['panelThicknessMeters'] : 0.022;
  let doorCount = typeof candidate['doorCount'] === 'number' ? candidate['doorCount'] : 2;
  let drawerCount = typeof candidate['drawerCount'] === 'number' ? candidate['drawerCount'] : 0;
  let shelfCount = typeof candidate['shelfCount'] === 'number' ? candidate['shelfCount'] : 2;
  const gap = typeof candidate['gapMeters'] === 'number' ? candidate['gapMeters'] : 0.003;

  const maxPanelT = Math.max(0.015, Math.floor((Math.min(width, depth) * 0.21) * 1000) / 1000);
  if (!lockedSet.has('panelThicknessMeters') && panelT * 2 >= Math.min(width, depth) * 0.45) {
    panelT = maxPanelT;
    candidate['panelThicknessMeters'] = panelT;
  }

  while (
    doorCount > 1 &&
    !lockedSet.has('doorCount') &&
    (width - (doorCount + 1) * gap) / doorCount < 0.15
  ) {
    doorCount -= 1;
    candidate['doorCount'] = doorCount;
  }

  if ((width - (doorCount + 1) * gap) / doorCount < 0.15 && !lockedSet.has('widthMeters')) {
    width = Math.min(2.4, Math.ceil((doorCount * 0.16 + (doorCount + 1) * gap) * 100) / 100);
    candidate['widthMeters'] = width;
  }

  const snapParams = (): CabinetParameters => ({
    ...CABINET_DEFAULT_PARAMETERS,
    ...(candidate as Partial<CabinetParameters>),
    widthMeters: width,
    heightMeters: height,
    depthMeters: depth,
    panelThicknessMeters: panelT,
    doorCount,
    drawerCount,
    shelfCount,
    gapMeters: gap,
  });

  while (drawerCount > 0 && !lockedSet.has('drawerCount') && computeCabinetLayoutMetrics(snapParams()).singleDrawerHeightMeters < 0.1) {
    drawerCount -= 1;
    candidate['drawerCount'] = drawerCount;
  }

  while (shelfCount > 0 && !lockedSet.has('shelfCount') && computeCabinetLayoutMetrics(snapParams()).shelfGapMeters < 0.12) {
    shelfCount -= 1;
    candidate['shelfCount'] = shelfCount;
  }

  if (!lockedSet.has('heightMeters')) {
    const layout = computeCabinetLayoutMetrics(snapParams());
    if ((drawerCount > 0 && layout.singleDrawerHeightMeters < 0.1) || (shelfCount > 0 && layout.shelfGapMeters < 0.12)) {
      height = Math.min(2.4, Math.max(height, 1.4));
      candidate['heightMeters'] = height;
    }
  }

  if (!lockedSet.has('hardwareMetalness')) {
    const mat = candidate['hardwareMaterial'];
    const isMetal = typeof mat === 'string' && (mat.startsWith('metal-') || mat === 'fantasy-ornate');
    candidate['hardwareMetalness'] = mat === 'metal-chrome' ? 0.92 : isMetal ? 0.84 : 0.0;
  }
}

export const CABINET_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<CabinetParameters> = {
  id: CABINET_GENERATOR_ID,
  version: CABINET_GENERATOR_VERSION,
  name: 'Cabinet',
  schema: CABINET_PARAMETER_SCHEMA,
  defaultParameters: CABINET_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultCabinetRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      CABINET_GENERATOR_ID,
      CABINET_GENERATOR_VERSION,
      CABINET_PARAMETER_SCHEMA,
      validateCabinetSemantics,
    ) as ValidationResult<CabinetParameters>,
  validateSemantics: validateCabinetSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      CABINET_PARAMETER_SCHEMA,
      validateCabinetSemantics,
      repairCabinetCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateCabinetAsset,
};

function repairParkBenchCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const frameStyle =
    candidate['frameStyle'] === 'wood' || candidate['frameStyle'] === 'concrete'
      ? candidate['frameStyle']
      : 'metal';
  let seatDepth = typeof candidate['seatDepthMeters'] === 'number' ? candidate['seatDepthMeters'] : 0.45;
  let backHeight = typeof candidate['backHeightMeters'] === 'number' ? candidate['backHeightMeters'] : 0.4;
  let seatSlatCount = typeof candidate['seatSlatCount'] === 'number' ? candidate['seatSlatCount'] : 5;
  let backSlatCount = typeof candidate['backSlatCount'] === 'number' ? candidate['backSlatCount'] : 4;
  let slatGap = typeof candidate['slatGapMeters'] === 'number' ? candidate['slatGapMeters'] : 0.012;

  const buildBenchParams = (): ParkBenchParameters => ({
    ...PARK_BENCH_DEFAULT_PARAMETERS,
    ...(candidate as Partial<ParkBenchParameters>),
    seatDepthMeters: seatDepth,
    backHeightMeters: backHeight,
    seatSlatCount,
    backSlatCount,
    slatGapMeters: slatGap,
    frameStyle,
  });

  if (
    !lockedSet.has('slatGapMeters') &&
    (computeParkBenchSlatWidths(buildBenchParams()).seatSlatWidthMeters < 0.025 ||
      computeParkBenchSlatWidths(buildBenchParams()).backSlatHeightMeters < 0.025)
  ) {
    slatGap = Math.min(slatGap, 0.008);
    candidate['slatGapMeters'] = slatGap;
  }

  while (
    seatSlatCount > 3 &&
    !lockedSet.has('seatSlatCount') &&
    computeParkBenchSlatWidths(buildBenchParams()).seatSlatWidthMeters < 0.025
  ) {
    seatSlatCount -= 1;
    candidate['seatSlatCount'] = seatSlatCount;
  }

  while (
    backSlatCount > 2 &&
    !lockedSet.has('backSlatCount') &&
    computeParkBenchSlatWidths(buildBenchParams()).backSlatHeightMeters < 0.025
  ) {
    backSlatCount -= 1;
    candidate['backSlatCount'] = backSlatCount;
  }

  if (
    !lockedSet.has('seatDepthMeters') &&
    computeParkBenchSlatWidths(buildBenchParams()).seatSlatWidthMeters < 0.025
  ) {
    seatDepth = Math.min(0.65, Math.ceil((seatSlatCount * 0.026 + (seatSlatCount - 1) * slatGap) * 100) / 100);
    candidate['seatDepthMeters'] = seatDepth;
  }

  if (
    !lockedSet.has('backHeightMeters') &&
    computeParkBenchSlatWidths(buildBenchParams()).backSlatHeightMeters < 0.025
  ) {
    backHeight = Math.min(0.65, Math.ceil((backSlatCount * 0.026 + (backSlatCount - 1) * slatGap) * 100) / 100);
    candidate['backHeightMeters'] = backHeight;
  }

  if (frameStyle === 'concrete') {
    if (!lockedSet.has('frameMaterial')) candidate['frameMaterial'] = 'stone-marble';
    if (!lockedSet.has('frameMetalness')) candidate['frameMetalness'] = 0.0;
  } else if (frameStyle === 'wood') {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && !mat.startsWith('wood-')) {
      candidate['frameMaterial'] = 'wood-dark';
    }
    if (!lockedSet.has('frameMetalness')) candidate['frameMetalness'] = 0.0;
  } else {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && !mat.startsWith('metal-')) {
      candidate['frameMaterial'] = 'metal-iron';
    }
    if (!lockedSet.has('frameMetalness')) candidate['frameMetalness'] = 0.82;
  }
}

export const PARK_BENCH_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<ParkBenchParameters> = {
  id: PARK_BENCH_GENERATOR_ID,
  version: PARK_BENCH_GENERATOR_VERSION,
  name: 'Park Bench',
  schema: PARK_BENCH_PARAMETER_SCHEMA,
  defaultParameters: PARK_BENCH_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultParkBenchRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      PARK_BENCH_GENERATOR_ID,
      PARK_BENCH_GENERATOR_VERSION,
      PARK_BENCH_PARAMETER_SCHEMA,
      validateParkBenchSemantics,
    ) as ValidationResult<ParkBenchParameters>,
  validateSemantics: validateParkBenchSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      PARK_BENCH_PARAMETER_SCHEMA,
      validateParkBenchSemantics,
      repairParkBenchCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateParkBenchAsset,
};

function repairStreetBinCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const variant =
    candidate['variant'] === 'rectangular' || candidate['variant'] === 'mounted'
      ? candidate['variant']
      : 'cylindrical';
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.85;
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.42;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.42;
  let wall = typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.015;
  let slotCount = typeof candidate['slotCount'] === 'number' ? candidate['slotCount'] : 1;
  let mountH = typeof candidate['mountHeightMeters'] === 'number' ? candidate['mountHeightMeters'] : 0.2;

  if (variant === 'cylindrical') {
    if (!lockedSet.has('depthMeters')) {
      depth = width;
      candidate['depthMeters'] = depth;
    } else if (!lockedSet.has('widthMeters')) {
      width = depth;
      candidate['widthMeters'] = width;
    }
    if (!lockedSet.has('slotCount')) {
      slotCount = 1;
      candidate['slotCount'] = 1;
    }
  } else if (variant === 'mounted') {
    if (!lockedSet.has('slotCount')) {
      slotCount = 1;
      candidate['slotCount'] = 1;
    }
    if (mountH > height - 0.2) {
      if (!lockedSet.has('mountHeightMeters')) {
        mountH = Math.max(0.1, Math.floor((height - 0.22) * 100) / 100);
        candidate['mountHeightMeters'] = mountH;
      } else if (!lockedSet.has('heightMeters')) {
        height = Math.min(1.3, Math.ceil((mountH + 0.24) * 100) / 100);
        candidate['heightMeters'] = height;
      }
    }
  }

  const minPlan = Math.min(width, depth);
  if (!lockedSet.has('wallThicknessMeters') && wall >= minPlan / 4) {
    wall = Math.max(0.004, Math.floor((minPlan / 4 - 0.003) * 1000) / 1000);
    candidate['wallThicknessMeters'] = wall;
  }

  if (variant === 'rectangular') {
    while (slotCount > 1 && !lockedSet.has('slotCount') && (width - (slotCount + 1) * wall) / slotCount < 0.12) {
      slotCount -= 1;
      candidate['slotCount'] = slotCount;
    }
    if ((width - (slotCount + 1) * wall) / slotCount < 0.12 && !lockedSet.has('widthMeters')) {
      width = Math.min(0.95, Math.ceil((slotCount * 0.13 + (slotCount + 1) * wall) * 100) / 100);
      candidate['widthMeters'] = width;
    }
  }

  if (!lockedSet.has('metalness')) {
    const mat = candidate['shellMaterial'];
    const isMetal = typeof mat === 'string' && mat.startsWith('metal-');
    candidate['metalness'] = mat === 'metal-steel' || mat === 'metal-iron' ? 0.8 : isMetal ? 0.55 : 0.0;
  }
}

export const STREET_BIN_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<StreetBinParameters> = {
  id: STREET_BIN_GENERATOR_ID,
  version: STREET_BIN_GENERATOR_VERSION,
  name: 'Street Bin',
  schema: STREET_BIN_PARAMETER_SCHEMA,
  defaultParameters: STREET_BIN_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultStreetBinRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      STREET_BIN_GENERATOR_ID,
      STREET_BIN_GENERATOR_VERSION,
      STREET_BIN_PARAMETER_SCHEMA,
      validateStreetBinSemantics,
    ) as ValidationResult<StreetBinParameters>,
  validateSemantics: validateStreetBinSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      STREET_BIN_PARAMETER_SCHEMA,
      validateStreetBinSemantics,
      repairStreetBinCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateStreetBinAsset,
};

function repairStreetLightCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 4.0;
  let baseR = typeof candidate['baseRadiusMeters'] === 'number' ? candidate['baseRadiusMeters'] : 0.18;
  let poleR = typeof candidate['poleRadiusMeters'] === 'number' ? candidate['poleRadiusMeters'] : 0.065;
  let armCount = typeof candidate['armCount'] === 'number' ? candidate['armCount'] : 1;
  let armReach = typeof candidate['armReachMeters'] === 'number' ? candidate['armReachMeters'] : 0.8;
  let headW = typeof candidate['headWidthMeters'] === 'number' ? candidate['headWidthMeters'] : 0.26;

  if (baseR <= poleR + 0.005) {
    if (!lockedSet.has('baseRadiusMeters')) {
      baseR = Math.min(0.45, Math.ceil((poleR + 0.04) * 100) / 100);
      candidate['baseRadiusMeters'] = baseR;
    } else if (!lockedSet.has('poleRadiusMeters')) {
      poleR = Math.max(0.025, Math.floor((baseR - 0.03) * 200) / 200);
      candidate['poleRadiusMeters'] = poleR;
    }
  }

  if (armReach > height * 0.55) {
    if (!lockedSet.has('armReachMeters')) {
      armReach = Math.max(0.2, Math.floor(height * 0.5 * 20) / 20);
      candidate['armReachMeters'] = armReach;
    } else if (!lockedSet.has('heightMeters')) {
      height = Math.min(10.0, Math.ceil((armReach / 0.5) * 20) / 20);
      candidate['heightMeters'] = height;
    }
  }

  if (armCount > 1) {
    const minChord = () => headW + 0.04;
    const chord = () => 2 * armReach * Math.sin(Math.PI / armCount);

    if (chord() <= minChord() && !lockedSet.has('armReachMeters')) {
      const neededReach = (minChord() + 0.04) / (2 * Math.sin(Math.PI / armCount));
      const maxReach = Math.min(2.0, height * 0.54);
      if (neededReach <= maxReach) {
        armReach = Math.ceil(neededReach * 20) / 20;
        candidate['armReachMeters'] = armReach;
      }
    }

    if (chord() <= minChord() && !lockedSet.has('headWidthMeters')) {
      const maxHead = Math.floor((chord() - 0.05) * 100) / 100;
      if (maxHead >= 0.12) {
        headW = maxHead;
        candidate['headWidthMeters'] = headW;
      }
    }

    while (armCount > 1 && chord() <= minChord() && !lockedSet.has('armCount')) {
      armCount -= 1;
      candidate['armCount'] = armCount;
    }
  }

  if (!lockedSet.has('poleMetalness')) {
    const mat = candidate['poleMaterial'];
    candidate['poleMetalness'] = typeof mat === 'string' && mat.startsWith('metal-') ? 0.84 : 0.0;
  }
}

export const STREET_LIGHT_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<StreetLightParameters> = {
  id: STREET_LIGHT_GENERATOR_ID,
  version: STREET_LIGHT_GENERATOR_VERSION,
  name: 'Street Light',
  schema: STREET_LIGHT_PARAMETER_SCHEMA,
  defaultParameters: STREET_LIGHT_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultStreetLightRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      STREET_LIGHT_GENERATOR_ID,
      STREET_LIGHT_GENERATOR_VERSION,
      STREET_LIGHT_PARAMETER_SCHEMA,
      validateStreetLightSemantics,
    ) as ValidationResult<StreetLightParameters>,
  validateSemantics: validateStreetLightSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      STREET_LIGHT_PARAMETER_SCHEMA,
      validateStreetLightSemantics,
      repairStreetLightCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateStreetLightAsset,
};

function repairRefrigeratorCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const layout =
    candidate['layout'] === 'single' || candidate['layout'] === 'side-by-side'
      ? candidate['layout']
      : 'duplex';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.7;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.75;
  const depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.68;
  let wall = typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.04;
  let freezerRatio = typeof candidate['freezerRatio'] === 'number' ? candidate['freezerRatio'] : 0.28;
  let shelfCount = typeof candidate['shelfCount'] === 'number' ? candidate['shelfCount'] : 3;
  let hasDispenser = candidate['hasDispenser'] === true;

  if (!lockedSet.has('wallThicknessMeters') && wall * 2 >= Math.min(width, depth) * 0.45) {
    wall = Math.max(0.025, Math.floor((Math.min(width, depth) * 0.21) * 200) / 200);
    candidate['wallThicknessMeters'] = wall;
  }

  if (layout !== 'side-by-side' && hasDispenser && !lockedSet.has('hasDispenser')) {
    hasDispenser = false;
    candidate['hasDispenser'] = false;
  }

  const snapFridge = (): RefrigeratorParameters => ({
    ...REFRIGERATOR_DEFAULT_PARAMETERS,
    ...(candidate as Partial<RefrigeratorParameters>),
    layout,
    widthMeters: width,
    heightMeters: height,
    depthMeters: depth,
    wallThicknessMeters: wall,
    freezerRatio,
    shelfCount,
    hasDispenser,
  });

  if (layout === 'duplex') {
    const innerH = computeRefrigeratorLayoutMetrics(snapFridge()).innerHeightMeters;
    if (innerH * freezerRatio < 0.16 && !lockedSet.has('freezerRatio')) {
      freezerRatio = Math.min(0.45, Math.ceil((0.17 / Math.max(0.3, innerH)) * 100) / 100);
      candidate['freezerRatio'] = freezerRatio;
    }
    if (computeRefrigeratorLayoutMetrics(snapFridge()).innerHeightMeters * freezerRatio < 0.16 && !lockedSet.has('heightMeters')) {
      height = Math.min(2.15, Math.max(height, 1.15));
      candidate['heightMeters'] = height;
    }
  } else if (layout === 'side-by-side') {
    const innerW = computeRefrigeratorLayoutMetrics(snapFridge()).innerWidthMeters;
    if (innerW * freezerRatio < 0.16 && !lockedSet.has('freezerRatio')) {
      freezerRatio = Math.min(0.45, Math.ceil((0.17 / Math.max(0.25, innerW)) * 100) / 100);
      candidate['freezerRatio'] = freezerRatio;
    }
    if (hasDispenser && computeRefrigeratorLayoutMetrics(snapFridge()).freezerLeafWidthMeters < 0.3) {
      if (!lockedSet.has('freezerRatio')) {
        freezerRatio = Math.min(0.45, Math.max(freezerRatio, Math.ceil((0.31 / Math.max(0.45, width - 0.006)) * 100) / 100));
        candidate['freezerRatio'] = freezerRatio;
      }
      if (computeRefrigeratorLayoutMetrics(snapFridge()).freezerLeafWidthMeters < 0.3 && !lockedSet.has('widthMeters')) {
        width = Math.min(1.1, Math.ceil((0.31 / freezerRatio + 0.006) * 100) / 100);
        candidate['widthMeters'] = width;
      }
      if (computeRefrigeratorLayoutMetrics(snapFridge()).freezerLeafWidthMeters < 0.3 && !lockedSet.has('hasDispenser')) {
        hasDispenser = false;
        candidate['hasDispenser'] = false;
      }
    }
  }

  while (shelfCount > 1 && !lockedSet.has('shelfCount') && computeRefrigeratorLayoutMetrics(snapFridge()).shelfGapMeters < 0.1) {
    shelfCount -= 1;
    candidate['shelfCount'] = shelfCount;
  }

  if (!lockedSet.has('enamelMetalness')) {
    const mat = candidate['enamelMaterial'];
    candidate['enamelMetalness'] = mat === 'metal-steel' || mat === 'metal-chrome' ? 0.85 : mat === 'metal-iron' ? 0.65 : 0.08;
  }
}

export const REFRIGERATOR_FAMILY_DESCRIPTOR: FamilyGeneratorDescriptor<RefrigeratorParameters> = {
  id: REFRIGERATOR_GENERATOR_ID,
  version: REFRIGERATOR_GENERATOR_VERSION,
  name: 'Refrigerator',
  schema: REFRIGERATOR_PARAMETER_SCHEMA,
  defaultParameters: REFRIGERATOR_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultRefrigeratorRecipe,
  validateRecipe: (rawRecipe) =>
    validateRecipeEnvelope(
      rawRecipe,
      RECIPE_SCHEMA_VERSION,
      REFRIGERATOR_GENERATOR_ID,
      REFRIGERATOR_GENERATOR_VERSION,
      REFRIGERATOR_PARAMETER_SCHEMA,
      validateRefrigeratorSemantics,
    ) as ValidationResult<RefrigeratorParameters>,
  validateSemantics: validateRefrigeratorSemantics,
  randomizeParameters: (recipe, seed, group) =>
    randomizeRecipeParameters(
      recipe,
      REFRIGERATOR_PARAMETER_SCHEMA,
      validateRefrigeratorSemantics,
      repairRefrigeratorCandidate,
      {
        seed,
        lockedParameters: recipe.lockedParameters,
        ...(group !== undefined ? { group } : {}),
      },
    ),
  generate: generateRefrigeratorAsset,
};

export function createGeneratorRegistry(): GeneratorRegistry {
  const families = new Map<string, FamilyGeneratorDescriptor>([
    [TABLE_FAMILY_DESCRIPTOR.id, TABLE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [BARREL_FAMILY_DESCRIPTOR.id, BARREL_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CHAIR_FAMILY_DESCRIPTOR.id, CHAIR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CRATE_FAMILY_DESCRIPTOR.id, CRATE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [BOTTLE_FAMILY_DESCRIPTOR.id, BOTTLE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [SHELF_FAMILY_DESCRIPTOR.id, SHELF_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CABINET_FAMILY_DESCRIPTOR.id, CABINET_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [PARK_BENCH_FAMILY_DESCRIPTOR.id, PARK_BENCH_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [STREET_BIN_FAMILY_DESCRIPTOR.id, STREET_BIN_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [STREET_LIGHT_FAMILY_DESCRIPTOR.id, STREET_LIGHT_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [REFRIGERATOR_FAMILY_DESCRIPTOR.id, REFRIGERATOR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [MONITOR_FAMILY_DESCRIPTOR.id, MONITOR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
  ]);

  return {
    listFamilies: () => Array.from(families.values()),
    getFamily: (id) => families.get(id),
    hasFamily: (id) => families.has(id),
  };
}
