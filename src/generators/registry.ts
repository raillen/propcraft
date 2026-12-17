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
  REFRIGERATOR_DEFAULT_PARAMETERS,
  REFRIGERATOR_GENERATOR_ID,
  REFRIGERATOR_GENERATOR_VERSION,
  REFRIGERATOR_PARAMETER_SCHEMA,
  createDefaultRefrigeratorRecipe,
  validateRefrigeratorSemantics,
  type RefrigeratorParameters,
} from '../model/families/appliances/refrigerator';
import {
  STOVE_DEFAULT_PARAMETERS,
  STOVE_GENERATOR_ID,
  STOVE_GENERATOR_VERSION,
  STOVE_PARAMETER_SCHEMA,
  createDefaultStoveRecipe,
  validateStoveSemantics,
  type StoveParameters,
} from '../model/families/appliances/stove';
import {
  MICROWAVE_DEFAULT_PARAMETERS,
  MICROWAVE_GENERATOR_ID,
  MICROWAVE_GENERATOR_VERSION,
  MICROWAVE_PARAMETER_SCHEMA,
  createDefaultMicrowaveRecipe,
  validateMicrowaveSemantics,
  type MicrowaveParameters,
} from '../model/families/appliances/microwave';
import {
  WASHING_MACHINE_DEFAULT_PARAMETERS,
  WASHING_MACHINE_GENERATOR_ID,
  WASHING_MACHINE_GENERATOR_VERSION,
  WASHING_MACHINE_PARAMETER_SCHEMA,
  createDefaultWashingMachineRecipe,
  validateWashingMachineSemantics,
  type WashingMachineParameters,
} from '../model/families/appliances/washing-machine';
import {
  TOASTER_DEFAULT_PARAMETERS,
  TOASTER_GENERATOR_ID,
  TOASTER_GENERATOR_VERSION,
  TOASTER_PARAMETER_SCHEMA,
  createDefaultToasterRecipe,
  validateToasterSemantics,
  type ToasterParameters,
} from '../model/families/appliances/toaster';
import {
  BLENDER_DEFAULT_PARAMETERS,
  BLENDER_GENERATOR_ID,
  BLENDER_GENERATOR_VERSION,
  BLENDER_PARAMETER_SCHEMA,
  createDefaultBlenderRecipe,
  validateBlenderSemantics,
  type BlenderParameters,
} from '../model/families/appliances/blender';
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
  CRATE_DEFAULT_PARAMETERS,
  CRATE_GENERATOR_ID,
  CRATE_GENERATOR_VERSION,
  CRATE_PARAMETER_SCHEMA,
  createDefaultCrateRecipe,
  validateCrateSemantics,
  type CrateParameters,
} from '../model/families/containers/crate';
import {
  MONITOR_DEFAULT_PARAMETERS,
  MONITOR_GENERATOR_ID,
  MONITOR_GENERATOR_VERSION,
  MONITOR_PARAMETER_SCHEMA,
  createDefaultMonitorRecipe,
  validateMonitorSemantics,
  type MonitorParameters,
} from '../model/families/electronics/monitor';
import {
  TELEVISION_DEFAULT_PARAMETERS,
  TELEVISION_GENERATOR_ID,
  TELEVISION_GENERATOR_VERSION,
  TELEVISION_PARAMETER_SCHEMA,
  createDefaultTelevisionRecipe,
  validateTelevisionSemantics,
  type TelevisionParameters,
} from '../model/families/electronics/television';
import {
  LAPTOP_DEFAULT_PARAMETERS,
  LAPTOP_GENERATOR_ID,
  LAPTOP_GENERATOR_VERSION,
  LAPTOP_PARAMETER_SCHEMA,
  createDefaultLaptopRecipe,
  validateLaptopSemantics,
  type LaptopParameters,
} from '../model/families/electronics/laptop';
import {
  DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
  DESKTOP_COMPUTER_GENERATOR_ID,
  DESKTOP_COMPUTER_GENERATOR_VERSION,
  DESKTOP_COMPUTER_PARAMETER_SCHEMA,
  createDefaultDesktopComputerRecipe,
  validateDesktopComputerSemantics,
  type DesktopComputerParameters,
} from '../model/families/electronics/desktop-computer';
import {
  RADIO_DEFAULT_PARAMETERS,
  RADIO_GENERATOR_ID,
  RADIO_GENERATOR_VERSION,
  RADIO_PARAMETER_SCHEMA,
  createDefaultRadioRecipe,
  validateRadioSemantics,
  type RadioParameters,
} from '../model/families/electronics/radio';
import {
  KEYBOARD_DEFAULT_PARAMETERS,
  KEYBOARD_GENERATOR_ID,
  KEYBOARD_GENERATOR_VERSION,
  KEYBOARD_PARAMETER_SCHEMA,
  createDefaultKeyboardRecipe,
  validateKeyboardSemantics,
  type KeyboardParameters,
} from '../model/families/electronics/keyboard';
import {
  MOUSE_DEFAULT_PARAMETERS,
  MOUSE_GENERATOR_ID,
  MOUSE_GENERATOR_VERSION,
  MOUSE_PARAMETER_SCHEMA,
  createDefaultMouseRecipe,
  validateMouseSemantics,
  type MouseParameters,
} from '../model/families/electronics/mouse';
import {
  SPEAKER_DEFAULT_PARAMETERS,
  SPEAKER_GENERATOR_ID,
  SPEAKER_GENERATOR_VERSION,
  SPEAKER_PARAMETER_SCHEMA,
  createDefaultSpeakerRecipe,
  validateSpeakerSemantics,
  type SpeakerParameters,
} from '../model/families/electronics/speaker';
import {
  SMARTPHONE_DEFAULT_PARAMETERS,
  SMARTPHONE_GENERATOR_ID,
  SMARTPHONE_GENERATOR_VERSION,
  SMARTPHONE_PARAMETER_SCHEMA,
  createDefaultSmartphoneRecipe,
  validateSmartphoneSemantics,
  type SmartphoneParameters,
} from '../model/families/electronics/smartphone';
import {
  TABLET_DEFAULT_PARAMETERS,
  TABLET_GENERATOR_ID,
  TABLET_GENERATOR_VERSION,
  TABLET_PARAMETER_SCHEMA,
  createDefaultTabletRecipe,
  validateTabletSemantics,
  type TabletParameters,
} from '../model/families/electronics/tablet';
import {
  ROUTER_DEFAULT_PARAMETERS,
  ROUTER_GENERATOR_ID,
  ROUTER_GENERATOR_VERSION,
  ROUTER_PARAMETER_SCHEMA,
  createDefaultRouterRecipe,
  validateRouterSemantics,
  type RouterParameters,
} from '../model/families/electronics/router';
import {
  GAME_CONSOLE_DEFAULT_PARAMETERS,
  GAME_CONSOLE_GENERATOR_ID,
  GAME_CONSOLE_GENERATOR_VERSION,
  GAME_CONSOLE_PARAMETER_SCHEMA,
  createDefaultGameConsoleRecipe,
  validateGameConsoleSemantics,
  type GameConsoleParameters,
} from '../model/families/electronics/game-console';
import {
  REMOTE_CONTROL_DEFAULT_PARAMETERS,
  REMOTE_CONTROL_GENERATOR_ID,
  REMOTE_CONTROL_GENERATOR_VERSION,
  REMOTE_CONTROL_PARAMETER_SCHEMA,
  createDefaultRemoteControlRecipe,
  validateRemoteControlSemantics,
  type RemoteControlParameters,
} from '../model/families/electronics/remote-control';
import {
  CABINET_DEFAULT_PARAMETERS,
  CABINET_GENERATOR_ID,
  CABINET_GENERATOR_VERSION,
  CABINET_PARAMETER_SCHEMA,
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
  createDefaultShelfRecipe,
  validateShelfSemantics,
  type ShelfParameters,
} from '../model/families/furniture/shelf';
import {
  SOFA_DEFAULT_PARAMETERS,
  SOFA_GENERATOR_ID,
  SOFA_GENERATOR_VERSION,
  SOFA_PARAMETER_SCHEMA,
  createDefaultSofaRecipe,
  validateSofaSemantics,
  type SofaParameters,
} from '../model/families/furniture/sofa';
import {
  TABLE_DEFAULT_PARAMETERS,
  TABLE_GENERATOR_ID,
  TABLE_GENERATOR_VERSION,
  TABLE_PARAMETER_SCHEMA,
  createDefaultTableRecipe,
  validateTableSemantics,
  type TableParameters,
} from '../model/families/furniture/table';
import {
  BED_DEFAULT_PARAMETERS,
  BED_GENERATOR_ID,
  BED_GENERATOR_VERSION,
  BED_PARAMETER_SCHEMA,
  createDefaultBedRecipe,
  validateBedSemantics,
  type BedParameters,
} from '../model/families/furniture/bed';
import {
  ARMCHAIR_DEFAULT_PARAMETERS,
  ARMCHAIR_GENERATOR_ID,
  ARMCHAIR_GENERATOR_VERSION,
  ARMCHAIR_PARAMETER_SCHEMA,
  createDefaultArmchairRecipe,
  validateArmchairSemantics,
  type ArmchairParameters,
} from '../model/families/furniture/armchair';
import {
  DESK_DEFAULT_PARAMETERS,
  DESK_GENERATOR_ID,
  DESK_GENERATOR_VERSION,
  DESK_PARAMETER_SCHEMA,
  createDefaultDeskRecipe,
  validateDeskSemantics,
  type DeskParameters,
} from '../model/families/furniture/desk';
import {
  NIGHTSTAND_DEFAULT_PARAMETERS,
  NIGHTSTAND_GENERATOR_ID,
  NIGHTSTAND_GENERATOR_VERSION,
  NIGHTSTAND_PARAMETER_SCHEMA,
  createDefaultNightstandRecipe,
  validateNightstandSemantics,
  type NightstandParameters,
} from '../model/families/furniture/nightstand';
import {
  DRESSER_DEFAULT_PARAMETERS,
  DRESSER_GENERATOR_ID,
  DRESSER_GENERATOR_VERSION,
  DRESSER_PARAMETER_SCHEMA,
  createDefaultDresserRecipe,
  validateDresserSemantics,
  type DresserParameters,
} from '../model/families/furniture/dresser';
import {
  OTTOMAN_DEFAULT_PARAMETERS,
  OTTOMAN_GENERATOR_ID,
  OTTOMAN_GENERATOR_VERSION,
  OTTOMAN_PARAMETER_SCHEMA,
  createDefaultOttomanRecipe,
  validateOttomanSemantics,
  type OttomanParameters,
} from '../model/families/furniture/ottoman';
import {
  COUNTER_DEFAULT_PARAMETERS,
  COUNTER_GENERATOR_ID,
  COUNTER_GENERATOR_VERSION,
  COUNTER_PARAMETER_SCHEMA,
  createDefaultCounterRecipe,
  validateCounterSemantics,
  type CounterParameters,
} from '../model/families/furniture/counter';
import {
  WARDROBE_RACK_DEFAULT_PARAMETERS,
  WARDROBE_RACK_GENERATOR_ID,
  WARDROBE_RACK_GENERATOR_VERSION,
  WARDROBE_RACK_PARAMETER_SCHEMA,
  createDefaultWardrobeRackRecipe,
  validateWardrobeRackSemantics,
  type WardrobeRackParameters,
} from '../model/families/furniture/wardrobe-rack';
import {
  STOOL_DEFAULT_PARAMETERS,
  STOOL_GENERATOR_ID,
  STOOL_GENERATOR_VERSION,
  STOOL_PARAMETER_SCHEMA,
  createDefaultStoolRecipe,
  validateStoolSemantics,
  type StoolParameters,
} from '../model/families/furniture/stool';
import {
  DESK_LAMP_DEFAULT_PARAMETERS,
  DESK_LAMP_GENERATOR_ID,
  DESK_LAMP_GENERATOR_VERSION,
  DESK_LAMP_PARAMETER_SCHEMA,
  createDefaultDeskLampRecipe,
  validateDeskLampSemantics,
  type DeskLampParameters,
} from '../model/families/lighting-decor/desk-lamp';
import {
  FLOOR_LAMP_DEFAULT_PARAMETERS,
  FLOOR_LAMP_GENERATOR_ID,
  FLOOR_LAMP_GENERATOR_VERSION,
  FLOOR_LAMP_PARAMETER_SCHEMA,
  createDefaultFloorLampRecipe,
  validateFloorLampSemantics,
  type FloorLampParameters,
} from '../model/families/lighting-decor/floor-lamp';
import {
  PARK_BENCH_DEFAULT_PARAMETERS,
  PARK_BENCH_GENERATOR_ID,
  PARK_BENCH_GENERATOR_VERSION,
  PARK_BENCH_PARAMETER_SCHEMA,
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
import { generateStoveAsset } from './appliances/stove/generate';
import { generateMicrowaveAsset } from './appliances/microwave/generate';
import { generateWashingMachineAsset } from './appliances/washing-machine/generate';
import { generateToasterAsset } from './appliances/toaster/generate';
import { generateBlenderAsset } from './appliances/blender/generate';
import { generateBarrelAsset } from './containers/barrel/generate';
import { generateBottleAsset } from './containers/bottle/generate';
import { generateCrateAsset } from './containers/crate/generate';
import { generateMonitorAsset } from './electronics/monitor/generate';
import { generateTelevisionAsset } from './electronics/television/generate';
import { generateLaptopAsset } from './electronics/laptop/generate';
import { generateDesktopComputerAsset } from './electronics/desktop-computer/generate';
import { generateRadioAsset } from './electronics/radio/generate';
import { generateKeyboardAsset } from './electronics/keyboard/generate';
import { generateMouseAsset } from './electronics/mouse/generate';
import { generateSpeakerAsset } from './electronics/speaker/generate';
import { generateSmartphoneAsset } from './electronics/smartphone/generate';
import { generateTabletAsset } from './electronics/tablet/generate';
import { generateRouterAsset } from './electronics/router/generate';
import { generateGameConsoleAsset } from './electronics/game-console/generate';
import { generateRemoteControlAsset } from './electronics/remote-control/generate';
import { generateArmchairAsset } from './furniture/armchair/generate';
import { generateBedAsset } from './furniture/bed/generate';
import { generateCabinetAsset } from './furniture/cabinet/generate';
import { generateChairAsset } from './furniture/chair/generate';
import { generateCounterAsset } from './furniture/counter/generate';
import { generateDeskAsset } from './furniture/desk/generate';
import { generateNightstandAsset } from './furniture/nightstand/generate';
import { generateDresserAsset } from './furniture/dresser/generate';
import { generateOttomanAsset } from './furniture/ottoman/generate';
import { generateWardrobeRackAsset } from './furniture/wardrobe-rack/generate';
import { generateShelfAsset } from './furniture/shelf/generate';
import { generateSofaAsset } from './furniture/sofa/generate';
import { generateStoolAsset } from './furniture/stool/generate';
import { generateTableAsset } from './furniture/table/generate';
import { generateDeskLampAsset } from './lighting-decor/desk-lamp/generate';
import { generateFloorLampAsset } from './lighting-decor/floor-lamp/generate';
import {
  repairBarrelCandidate,
  repairBottleCandidate,
  repairCrateCandidate,
} from './repairs/containers-repairs';
import {
  normalizeTablePatch,
  repairArmchairCandidate,
  repairBedCandidate,
  repairCabinetCandidate,
  repairChairCandidate,
  repairCounterCandidate,
  repairDeskCandidate,
  repairNightstandCandidate,
  repairDresserCandidate,
  repairOttomanCandidate,
  repairShelfCandidate,
  repairSofaCandidate,
  repairStoolCandidate,
  repairTableCandidate,
  repairWardrobeRackCandidate,
} from './repairs/furniture-repairs';
import {
  repairParkBenchCandidate,
  repairStreetBinCandidate,
  repairStreetLightCandidate,
} from './repairs/street-repairs';
import {
  repairBlenderCandidate,
  repairDeskLampCandidate,
  repairDesktopComputerCandidate,
  repairFloorLampCandidate,
  repairGameConsoleCandidate,
  repairKeyboardCandidate,
  repairLaptopCandidate,
  repairMicrowaveCandidate,
  repairMonitorCandidate,
  repairMouseCandidate,
  repairRadioCandidate,
  repairRefrigeratorCandidate,
  repairRemoteControlCandidate,
  repairRouterCandidate,
  repairSmartphoneCandidate,
  repairSpeakerCandidate,
  repairStoveCandidate,
  repairTabletCandidate,
  repairTelevisionCandidate,
  repairToasterCandidate,
  repairWashingMachineCandidate,
} from './repairs/tech-repairs';
import {
  randomizeRecipeParameters,
  type RandomizeOutcome,
} from './shared/randomizer';
import { generateParkBenchAsset } from './street/park-bench/generate';
import { generateStreetBinAsset } from './street/street-bin/generate';
import { generateStreetLightAsset } from './street/street-light/generate';

export type FamilyPatchNormalizer = (
  nextParams: Record<string, ParameterValue>,
  patchParams: Partial<Record<string, ParameterValue>>,
  lockedSet: ReadonlySet<string>,
) => void;

export interface FamilyGeneratorDescriptor<TParameters extends ParameterRecord = ParameterRecord> {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly schema: readonly ParameterDefinition[];
  readonly defaultParameters: TParameters;
  readonly createDefaultRecipe: (lod?: AssetLod, seed?: string) => AssetRecipe<TParameters>;
  readonly validateRecipe: (rawRecipe: unknown) => ValidationResult<TParameters>;
  readonly validateSemantics: (parameters: ParameterRecord) => readonly Diagnostic[];
  readonly normalizePatch?: FamilyPatchNormalizer;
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

export interface GeneratorRegistry {
  listFamilies(): readonly FamilyGeneratorDescriptor[];
  getFamily(id: string): FamilyGeneratorDescriptor | undefined;
  hasFamily(id: string): boolean;
}

interface FamilyDescriptorConfig<TParameters extends ParameterRecord> {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly schema: readonly ParameterDefinition[];
  readonly defaultParameters: TParameters;
  readonly createDefaultRecipe: (lod?: AssetLod, seed?: string) => AssetRecipe<TParameters>;
  readonly validateSemantics: (parameters: ParameterRecord) => readonly Diagnostic[];
  readonly repairCandidate: (
    candidate: Record<string, ParameterValue>,
    lockedSet: ReadonlySet<string>,
  ) => void;
  readonly normalizePatch?: FamilyPatchNormalizer;
  readonly generate: (
    recipe: AssetRecipe<TParameters>,
    extraDiagnostics?: readonly Diagnostic[],
  ) => AssetResult<TParameters>;
}

function buildFamilyDescriptor<TParameters extends ParameterRecord>(
  config: FamilyDescriptorConfig<TParameters>,
): FamilyGeneratorDescriptor<TParameters> {
  return {
    id: config.id,
    version: config.version,
    name: config.name,
    schema: config.schema,
    defaultParameters: config.defaultParameters,
    createDefaultRecipe: config.createDefaultRecipe,
    validateRecipe: (rawRecipe) =>
      validateRecipeEnvelope(
        rawRecipe,
        RECIPE_SCHEMA_VERSION,
        config.id,
        config.version,
        config.schema,
        config.validateSemantics,
      ) as ValidationResult<TParameters>,
    validateSemantics: config.validateSemantics,
    ...(config.normalizePatch !== undefined ? { normalizePatch: config.normalizePatch } : {}),
    randomizeParameters: (recipe, seed, group) =>
      randomizeRecipeParameters(
        recipe,
        config.schema,
        config.validateSemantics,
        config.repairCandidate,
        {
          seed,
          lockedParameters: recipe.lockedParameters,
          ...(group !== undefined ? { group } : {}),
        },
      ),
    generate: config.generate,
  };
}

export const TABLE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<TableParameters>({
  id: TABLE_GENERATOR_ID,
  version: TABLE_GENERATOR_VERSION,
  name: 'Table',
  schema: TABLE_PARAMETER_SCHEMA,
  defaultParameters: TABLE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultTableRecipe,
  validateSemantics: validateTableSemantics,
  repairCandidate: repairTableCandidate,
  normalizePatch: normalizeTablePatch,
  generate: generateTableAsset,
});

export const BARREL_FAMILY_DESCRIPTOR = buildFamilyDescriptor<BarrelParameters>({
  id: BARREL_GENERATOR_ID,
  version: BARREL_GENERATOR_VERSION,
  name: 'Barrel',
  schema: BARREL_PARAMETER_SCHEMA,
  defaultParameters: BARREL_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultBarrelRecipe,
  validateSemantics: validateBarrelSemantics,
  repairCandidate: repairBarrelCandidate,
  generate: generateBarrelAsset,
});

export const CHAIR_FAMILY_DESCRIPTOR = buildFamilyDescriptor<ChairParameters>({
  id: CHAIR_GENERATOR_ID,
  version: CHAIR_GENERATOR_VERSION,
  name: 'Chair',
  schema: CHAIR_PARAMETER_SCHEMA,
  defaultParameters: CHAIR_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultChairRecipe,
  validateSemantics: validateChairSemantics,
  repairCandidate: repairChairCandidate,
  generate: generateChairAsset,
});

export const CRATE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<CrateParameters>({
  id: CRATE_GENERATOR_ID,
  version: CRATE_GENERATOR_VERSION,
  name: 'Crate',
  schema: CRATE_PARAMETER_SCHEMA,
  defaultParameters: CRATE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultCrateRecipe,
  validateSemantics: validateCrateSemantics,
  repairCandidate: repairCrateCandidate,
  generate: generateCrateAsset,
});

export const BOTTLE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<BottleParameters>({
  id: BOTTLE_GENERATOR_ID,
  version: BOTTLE_GENERATOR_VERSION,
  name: 'Bottle',
  schema: BOTTLE_PARAMETER_SCHEMA,
  defaultParameters: BOTTLE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultBottleRecipe,
  validateSemantics: validateBottleSemantics,
  repairCandidate: repairBottleCandidate,
  generate: generateBottleAsset,
});

export const SHELF_FAMILY_DESCRIPTOR = buildFamilyDescriptor<ShelfParameters>({
  id: SHELF_GENERATOR_ID,
  version: SHELF_GENERATOR_VERSION,
  name: 'Shelf / Bookcase',
  schema: SHELF_PARAMETER_SCHEMA,
  defaultParameters: SHELF_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultShelfRecipe,
  validateSemantics: validateShelfSemantics,
  repairCandidate: repairShelfCandidate,
  generate: generateShelfAsset,
});

export const CABINET_FAMILY_DESCRIPTOR = buildFamilyDescriptor<CabinetParameters>({
  id: CABINET_GENERATOR_ID,
  version: CABINET_GENERATOR_VERSION,
  name: 'Cabinet',
  schema: CABINET_PARAMETER_SCHEMA,
  defaultParameters: CABINET_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultCabinetRecipe,
  validateSemantics: validateCabinetSemantics,
  repairCandidate: repairCabinetCandidate,
  generate: generateCabinetAsset,
});

export const PARK_BENCH_FAMILY_DESCRIPTOR = buildFamilyDescriptor<ParkBenchParameters>({
  id: PARK_BENCH_GENERATOR_ID,
  version: PARK_BENCH_GENERATOR_VERSION,
  name: 'Park Bench',
  schema: PARK_BENCH_PARAMETER_SCHEMA,
  defaultParameters: PARK_BENCH_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultParkBenchRecipe,
  validateSemantics: validateParkBenchSemantics,
  repairCandidate: repairParkBenchCandidate,
  generate: generateParkBenchAsset,
});

export const STREET_BIN_FAMILY_DESCRIPTOR = buildFamilyDescriptor<StreetBinParameters>({
  id: STREET_BIN_GENERATOR_ID,
  version: STREET_BIN_GENERATOR_VERSION,
  name: 'Street Bin',
  schema: STREET_BIN_PARAMETER_SCHEMA,
  defaultParameters: STREET_BIN_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultStreetBinRecipe,
  validateSemantics: validateStreetBinSemantics,
  repairCandidate: repairStreetBinCandidate,
  generate: generateStreetBinAsset,
});

export const STREET_LIGHT_FAMILY_DESCRIPTOR = buildFamilyDescriptor<StreetLightParameters>({
  id: STREET_LIGHT_GENERATOR_ID,
  version: STREET_LIGHT_GENERATOR_VERSION,
  name: 'Street Light',
  schema: STREET_LIGHT_PARAMETER_SCHEMA,
  defaultParameters: STREET_LIGHT_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultStreetLightRecipe,
  validateSemantics: validateStreetLightSemantics,
  repairCandidate: repairStreetLightCandidate,
  generate: generateStreetLightAsset,
});

export const REFRIGERATOR_FAMILY_DESCRIPTOR = buildFamilyDescriptor<RefrigeratorParameters>({
  id: REFRIGERATOR_GENERATOR_ID,
  version: REFRIGERATOR_GENERATOR_VERSION,
  name: 'Refrigerator',
  schema: REFRIGERATOR_PARAMETER_SCHEMA,
  defaultParameters: REFRIGERATOR_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultRefrigeratorRecipe,
  validateSemantics: validateRefrigeratorSemantics,
  repairCandidate: repairRefrigeratorCandidate,
  generate: generateRefrigeratorAsset,
});

export const MONITOR_FAMILY_DESCRIPTOR = buildFamilyDescriptor<MonitorParameters>({
  id: MONITOR_GENERATOR_ID,
  version: MONITOR_GENERATOR_VERSION,
  name: 'Monitor',
  schema: MONITOR_PARAMETER_SCHEMA,
  defaultParameters: MONITOR_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultMonitorRecipe,
  validateSemantics: validateMonitorSemantics,
  repairCandidate: repairMonitorCandidate,
  generate: generateMonitorAsset,
});

export const SOFA_FAMILY_DESCRIPTOR = buildFamilyDescriptor<SofaParameters>({
  id: SOFA_GENERATOR_ID,
  version: SOFA_GENERATOR_VERSION,
  name: 'Sofa',
  schema: SOFA_PARAMETER_SCHEMA,
  defaultParameters: SOFA_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultSofaRecipe,
  validateSemantics: validateSofaSemantics,
  repairCandidate: repairSofaCandidate,
  generate: generateSofaAsset,
});

export const DESK_LAMP_FAMILY_DESCRIPTOR = buildFamilyDescriptor<DeskLampParameters>({
  id: DESK_LAMP_GENERATOR_ID,
  version: DESK_LAMP_GENERATOR_VERSION,
  name: 'Desk Lamp',
  schema: DESK_LAMP_PARAMETER_SCHEMA,
  defaultParameters: DESK_LAMP_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultDeskLampRecipe,
  validateSemantics: validateDeskLampSemantics,
  repairCandidate: repairDeskLampCandidate,
  generate: generateDeskLampAsset,
});

export const STOVE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<StoveParameters>({
  id: STOVE_GENERATOR_ID,
  version: STOVE_GENERATOR_VERSION,
  name: 'Stove',
  schema: STOVE_PARAMETER_SCHEMA,
  defaultParameters: STOVE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultStoveRecipe,
  validateSemantics: validateStoveSemantics,
  repairCandidate: repairStoveCandidate,
  generate: generateStoveAsset,
});

export const BED_FAMILY_DESCRIPTOR = buildFamilyDescriptor<BedParameters>({
  id: BED_GENERATOR_ID,
  version: BED_GENERATOR_VERSION,
  name: 'Bed',
  schema: BED_PARAMETER_SCHEMA,
  defaultParameters: BED_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultBedRecipe,
  validateSemantics: validateBedSemantics,
  repairCandidate: repairBedCandidate,
  generate: generateBedAsset,
});

export const DESK_FAMILY_DESCRIPTOR = buildFamilyDescriptor<DeskParameters>({
  id: DESK_GENERATOR_ID,
  version: DESK_GENERATOR_VERSION,
  name: 'Desk',
  schema: DESK_PARAMETER_SCHEMA,
  defaultParameters: DESK_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultDeskRecipe,
  validateSemantics: validateDeskSemantics,
  repairCandidate: repairDeskCandidate,
  generate: generateDeskAsset,
});

export const FLOOR_LAMP_FAMILY_DESCRIPTOR = buildFamilyDescriptor<FloorLampParameters>({
  id: FLOOR_LAMP_GENERATOR_ID,
  version: FLOOR_LAMP_GENERATOR_VERSION,
  name: 'Floor Lamp',
  schema: FLOOR_LAMP_PARAMETER_SCHEMA,
  defaultParameters: FLOOR_LAMP_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultFloorLampRecipe,
  validateSemantics: validateFloorLampSemantics,
  repairCandidate: repairFloorLampCandidate,
  generate: generateFloorLampAsset,
});

export const STOOL_FAMILY_DESCRIPTOR = buildFamilyDescriptor<StoolParameters>({
  id: STOOL_GENERATOR_ID,
  version: STOOL_GENERATOR_VERSION,
  name: 'Stool',
  schema: STOOL_PARAMETER_SCHEMA,
  defaultParameters: STOOL_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultStoolRecipe,
  validateSemantics: validateStoolSemantics,
  repairCandidate: repairStoolCandidate,
  generate: generateStoolAsset,
});

export const ARMCHAIR_FAMILY_DESCRIPTOR = buildFamilyDescriptor<ArmchairParameters>({
  id: ARMCHAIR_GENERATOR_ID,
  version: ARMCHAIR_GENERATOR_VERSION,
  name: 'Armchair',
  schema: ARMCHAIR_PARAMETER_SCHEMA,
  defaultParameters: ARMCHAIR_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultArmchairRecipe,
  validateSemantics: validateArmchairSemantics,
  repairCandidate: repairArmchairCandidate,
  generate: generateArmchairAsset,
});

export const NIGHTSTAND_FAMILY_DESCRIPTOR = buildFamilyDescriptor<NightstandParameters>({
  id: NIGHTSTAND_GENERATOR_ID,
  version: NIGHTSTAND_GENERATOR_VERSION,
  name: 'Nightstand',
  schema: NIGHTSTAND_PARAMETER_SCHEMA,
  defaultParameters: NIGHTSTAND_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultNightstandRecipe,
  validateSemantics: validateNightstandSemantics,
  repairCandidate: repairNightstandCandidate,
  generate: generateNightstandAsset,
});

export const DRESSER_FAMILY_DESCRIPTOR = buildFamilyDescriptor<DresserParameters>({
  id: DRESSER_GENERATOR_ID,
  version: DRESSER_GENERATOR_VERSION,
  name: 'Dresser',
  schema: DRESSER_PARAMETER_SCHEMA,
  defaultParameters: DRESSER_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultDresserRecipe,
  validateSemantics: validateDresserSemantics,
  repairCandidate: repairDresserCandidate,
  generate: generateDresserAsset,
});

export const OTTOMAN_FAMILY_DESCRIPTOR = buildFamilyDescriptor<OttomanParameters>({
  id: OTTOMAN_GENERATOR_ID,
  version: OTTOMAN_GENERATOR_VERSION,
  name: 'Ottoman',
  schema: OTTOMAN_PARAMETER_SCHEMA,
  defaultParameters: OTTOMAN_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultOttomanRecipe,
  validateSemantics: validateOttomanSemantics,
  repairCandidate: repairOttomanCandidate,
  generate: generateOttomanAsset,
});

export const COUNTER_FAMILY_DESCRIPTOR = buildFamilyDescriptor<CounterParameters>({
  id: COUNTER_GENERATOR_ID,
  version: COUNTER_GENERATOR_VERSION,
  name: 'Counter',
  schema: COUNTER_PARAMETER_SCHEMA,
  defaultParameters: COUNTER_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultCounterRecipe,
  validateSemantics: validateCounterSemantics,
  repairCandidate: repairCounterCandidate,
  generate: generateCounterAsset,
});

export const WARDROBE_RACK_FAMILY_DESCRIPTOR = buildFamilyDescriptor<WardrobeRackParameters>({
  id: WARDROBE_RACK_GENERATOR_ID,
  version: WARDROBE_RACK_GENERATOR_VERSION,
  name: 'Wardrobe Rack',
  schema: WARDROBE_RACK_PARAMETER_SCHEMA,
  defaultParameters: WARDROBE_RACK_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultWardrobeRackRecipe,
  validateSemantics: validateWardrobeRackSemantics,
  repairCandidate: repairWardrobeRackCandidate,
  generate: generateWardrobeRackAsset,
});

export const TELEVISION_FAMILY_DESCRIPTOR = buildFamilyDescriptor<TelevisionParameters>({
  id: TELEVISION_GENERATOR_ID,
  version: TELEVISION_GENERATOR_VERSION,
  name: 'Television',
  schema: TELEVISION_PARAMETER_SCHEMA,
  defaultParameters: TELEVISION_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultTelevisionRecipe,
  validateSemantics: validateTelevisionSemantics,
  repairCandidate: repairTelevisionCandidate,
  generate: generateTelevisionAsset,
});

export const LAPTOP_FAMILY_DESCRIPTOR = buildFamilyDescriptor<LaptopParameters>({
  id: LAPTOP_GENERATOR_ID,
  version: LAPTOP_GENERATOR_VERSION,
  name: 'Laptop',
  schema: LAPTOP_PARAMETER_SCHEMA,
  defaultParameters: LAPTOP_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultLaptopRecipe,
  validateSemantics: validateLaptopSemantics,
  repairCandidate: repairLaptopCandidate,
  generate: generateLaptopAsset,
});

export const DESKTOP_COMPUTER_FAMILY_DESCRIPTOR = buildFamilyDescriptor<DesktopComputerParameters>({
  id: DESKTOP_COMPUTER_GENERATOR_ID,
  version: DESKTOP_COMPUTER_GENERATOR_VERSION,
  name: 'Desktop Computer',
  schema: DESKTOP_COMPUTER_PARAMETER_SCHEMA,
  defaultParameters: DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultDesktopComputerRecipe,
  validateSemantics: validateDesktopComputerSemantics,
  repairCandidate: repairDesktopComputerCandidate,
  generate: generateDesktopComputerAsset,
});

export const RADIO_FAMILY_DESCRIPTOR = buildFamilyDescriptor<RadioParameters>({
  id: RADIO_GENERATOR_ID,
  version: RADIO_GENERATOR_VERSION,
  name: 'Radio / Boombox',
  schema: RADIO_PARAMETER_SCHEMA,
  defaultParameters: RADIO_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultRadioRecipe,
  validateSemantics: validateRadioSemantics,
  repairCandidate: repairRadioCandidate,
  generate: generateRadioAsset,
});

export const KEYBOARD_FAMILY_DESCRIPTOR = buildFamilyDescriptor<KeyboardParameters>({
  id: KEYBOARD_GENERATOR_ID,
  version: KEYBOARD_GENERATOR_VERSION,
  name: 'Keyboard',
  schema: KEYBOARD_PARAMETER_SCHEMA,
  defaultParameters: KEYBOARD_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultKeyboardRecipe,
  validateSemantics: validateKeyboardSemantics,
  repairCandidate: repairKeyboardCandidate,
  generate: generateKeyboardAsset,
});

export const MOUSE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<MouseParameters>({
  id: MOUSE_GENERATOR_ID,
  version: MOUSE_GENERATOR_VERSION,
  name: 'Computer Mouse',
  schema: MOUSE_PARAMETER_SCHEMA,
  defaultParameters: MOUSE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultMouseRecipe,
  validateSemantics: validateMouseSemantics,
  repairCandidate: repairMouseCandidate,
  generate: generateMouseAsset,
});

export const SPEAKER_FAMILY_DESCRIPTOR = buildFamilyDescriptor<SpeakerParameters>({
  id: SPEAKER_GENERATOR_ID,
  version: SPEAKER_GENERATOR_VERSION,
  name: 'Speaker',
  schema: SPEAKER_PARAMETER_SCHEMA,
  defaultParameters: SPEAKER_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultSpeakerRecipe,
  validateSemantics: validateSpeakerSemantics,
  repairCandidate: repairSpeakerCandidate,
  generate: generateSpeakerAsset,
});

export const SMARTPHONE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<SmartphoneParameters>({
  id: SMARTPHONE_GENERATOR_ID,
  version: SMARTPHONE_GENERATOR_VERSION,
  name: 'Smartphone',
  schema: SMARTPHONE_PARAMETER_SCHEMA,
  defaultParameters: SMARTPHONE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultSmartphoneRecipe,
  validateSemantics: validateSmartphoneSemantics,
  repairCandidate: repairSmartphoneCandidate,
  generate: generateSmartphoneAsset,
});

export const TABLET_FAMILY_DESCRIPTOR = buildFamilyDescriptor<TabletParameters>({
  id: TABLET_GENERATOR_ID,
  version: TABLET_GENERATOR_VERSION,
  name: 'Tablet',
  schema: TABLET_PARAMETER_SCHEMA,
  defaultParameters: TABLET_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultTabletRecipe,
  validateSemantics: validateTabletSemantics,
  repairCandidate: repairTabletCandidate,
  generate: generateTabletAsset,
});

export const ROUTER_FAMILY_DESCRIPTOR = buildFamilyDescriptor<RouterParameters>({
  id: ROUTER_GENERATOR_ID,
  version: ROUTER_GENERATOR_VERSION,
  name: 'Wi-Fi Router',
  schema: ROUTER_PARAMETER_SCHEMA,
  defaultParameters: ROUTER_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultRouterRecipe,
  validateSemantics: validateRouterSemantics,
  repairCandidate: repairRouterCandidate,
  generate: generateRouterAsset,
});

export const GAME_CONSOLE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<GameConsoleParameters>({
  id: GAME_CONSOLE_GENERATOR_ID,
  version: GAME_CONSOLE_GENERATOR_VERSION,
  name: 'Game Console',
  schema: GAME_CONSOLE_PARAMETER_SCHEMA,
  defaultParameters: GAME_CONSOLE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultGameConsoleRecipe,
  validateSemantics: validateGameConsoleSemantics,
  repairCandidate: repairGameConsoleCandidate,
  generate: generateGameConsoleAsset,
});

export const REMOTE_CONTROL_FAMILY_DESCRIPTOR = buildFamilyDescriptor<RemoteControlParameters>({
  id: REMOTE_CONTROL_GENERATOR_ID,
  version: REMOTE_CONTROL_GENERATOR_VERSION,
  name: 'Remote Control',
  schema: REMOTE_CONTROL_PARAMETER_SCHEMA,
  defaultParameters: REMOTE_CONTROL_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultRemoteControlRecipe,
  validateSemantics: validateRemoteControlSemantics,
  repairCandidate: repairRemoteControlCandidate,
  generate: generateRemoteControlAsset,
});

export const MICROWAVE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<MicrowaveParameters>({
  id: MICROWAVE_GENERATOR_ID,
  version: MICROWAVE_GENERATOR_VERSION,
  name: 'Microwave',
  schema: MICROWAVE_PARAMETER_SCHEMA,
  defaultParameters: MICROWAVE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultMicrowaveRecipe,
  validateSemantics: validateMicrowaveSemantics,
  repairCandidate: repairMicrowaveCandidate,
  generate: generateMicrowaveAsset,
});

export const WASHING_MACHINE_FAMILY_DESCRIPTOR = buildFamilyDescriptor<WashingMachineParameters>({
  id: WASHING_MACHINE_GENERATOR_ID,
  version: WASHING_MACHINE_GENERATOR_VERSION,
  name: 'Washing Machine',
  schema: WASHING_MACHINE_PARAMETER_SCHEMA,
  defaultParameters: WASHING_MACHINE_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultWashingMachineRecipe,
  validateSemantics: validateWashingMachineSemantics,
  repairCandidate: repairWashingMachineCandidate,
  generate: generateWashingMachineAsset,
});

export const TOASTER_FAMILY_DESCRIPTOR = buildFamilyDescriptor<ToasterParameters>({
  id: TOASTER_GENERATOR_ID,
  version: TOASTER_GENERATOR_VERSION,
  name: 'Toaster',
  schema: TOASTER_PARAMETER_SCHEMA,
  defaultParameters: TOASTER_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultToasterRecipe,
  validateSemantics: validateToasterSemantics,
  repairCandidate: repairToasterCandidate,
  generate: generateToasterAsset,
});

export const BLENDER_FAMILY_DESCRIPTOR = buildFamilyDescriptor<BlenderParameters>({
  id: BLENDER_GENERATOR_ID,
  version: BLENDER_GENERATOR_VERSION,
  name: 'Blender',
  schema: BLENDER_PARAMETER_SCHEMA,
  defaultParameters: BLENDER_DEFAULT_PARAMETERS,
  createDefaultRecipe: createDefaultBlenderRecipe,
  validateSemantics: validateBlenderSemantics,
  repairCandidate: repairBlenderCandidate,
  generate: generateBlenderAsset,
});

export function createGeneratorRegistry(): GeneratorRegistry {
  const families = new Map<string, FamilyGeneratorDescriptor>([
    [TABLE_FAMILY_DESCRIPTOR.id, TABLE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [BARREL_FAMILY_DESCRIPTOR.id, BARREL_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CHAIR_FAMILY_DESCRIPTOR.id, CHAIR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CRATE_FAMILY_DESCRIPTOR.id, CRATE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [BOTTLE_FAMILY_DESCRIPTOR.id, BOTTLE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [SHELF_FAMILY_DESCRIPTOR.id, SHELF_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [CABINET_FAMILY_DESCRIPTOR.id, CABINET_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [
      PARK_BENCH_FAMILY_DESCRIPTOR.id,
      PARK_BENCH_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      STREET_BIN_FAMILY_DESCRIPTOR.id,
      STREET_BIN_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      STREET_LIGHT_FAMILY_DESCRIPTOR.id,
      STREET_LIGHT_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      REFRIGERATOR_FAMILY_DESCRIPTOR.id,
      REFRIGERATOR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [MONITOR_FAMILY_DESCRIPTOR.id, MONITOR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [SOFA_FAMILY_DESCRIPTOR.id, SOFA_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [
      DESK_LAMP_FAMILY_DESCRIPTOR.id,
      DESK_LAMP_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [STOVE_FAMILY_DESCRIPTOR.id, STOVE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [BED_FAMILY_DESCRIPTOR.id, BED_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [DESK_FAMILY_DESCRIPTOR.id, DESK_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [
      FLOOR_LAMP_FAMILY_DESCRIPTOR.id,
      FLOOR_LAMP_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [STOOL_FAMILY_DESCRIPTOR.id, STOOL_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor],
    [
      ARMCHAIR_FAMILY_DESCRIPTOR.id,
      ARMCHAIR_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      NIGHTSTAND_FAMILY_DESCRIPTOR.id,
      NIGHTSTAND_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      DRESSER_FAMILY_DESCRIPTOR.id,
      DRESSER_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      OTTOMAN_FAMILY_DESCRIPTOR.id,
      OTTOMAN_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      COUNTER_FAMILY_DESCRIPTOR.id,
      COUNTER_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      WARDROBE_RACK_FAMILY_DESCRIPTOR.id,
      WARDROBE_RACK_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      TELEVISION_FAMILY_DESCRIPTOR.id,
      TELEVISION_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      LAPTOP_FAMILY_DESCRIPTOR.id,
      LAPTOP_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      DESKTOP_COMPUTER_FAMILY_DESCRIPTOR.id,
      DESKTOP_COMPUTER_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      RADIO_FAMILY_DESCRIPTOR.id,
      RADIO_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      KEYBOARD_FAMILY_DESCRIPTOR.id,
      KEYBOARD_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      MOUSE_FAMILY_DESCRIPTOR.id,
      MOUSE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      SPEAKER_FAMILY_DESCRIPTOR.id,
      SPEAKER_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      SMARTPHONE_FAMILY_DESCRIPTOR.id,
      SMARTPHONE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      TABLET_FAMILY_DESCRIPTOR.id,
      TABLET_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      ROUTER_FAMILY_DESCRIPTOR.id,
      ROUTER_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      GAME_CONSOLE_FAMILY_DESCRIPTOR.id,
      GAME_CONSOLE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      REMOTE_CONTROL_FAMILY_DESCRIPTOR.id,
      REMOTE_CONTROL_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      MICROWAVE_FAMILY_DESCRIPTOR.id,
      MICROWAVE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      WASHING_MACHINE_FAMILY_DESCRIPTOR.id,
      WASHING_MACHINE_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      TOASTER_FAMILY_DESCRIPTOR.id,
      TOASTER_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
    [
      BLENDER_FAMILY_DESCRIPTOR.id,
      BLENDER_FAMILY_DESCRIPTOR as unknown as FamilyGeneratorDescriptor,
    ],
  ]);

  return {
    listFamilies: () => Array.from(families.values()),
    getFamily: (id) => families.get(id),
    hasFamily: (id) => families.has(id),
  };
}
