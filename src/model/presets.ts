import type { ArtisticStyleId, ParameterRecord } from './assets/contract';
import {
  REFRIGERATOR_GENERATOR_ID,
  REFRIGERATOR_PRESETS,
} from './families/appliances/refrigerator';
import {
  BARREL_GENERATOR_ID,
  BARREL_PRESETS,
} from './families/containers/barrel';
import {
  BOTTLE_GENERATOR_ID,
  BOTTLE_PRESETS,
} from './families/containers/bottle';
import {
  CRATE_GENERATOR_ID,
  CRATE_PRESETS,
} from './families/containers/crate';
import {
  MONITOR_GENERATOR_ID,
  MONITOR_PRESETS,
} from './families/electronics/monitor';
import {
  CABINET_GENERATOR_ID,
  CABINET_PRESETS,
} from './families/furniture/cabinet';
import {
  CHAIR_GENERATOR_ID,
  CHAIR_PRESETS,
} from './families/furniture/chair';
import {
  SHELF_GENERATOR_ID,
  SHELF_PRESETS,
} from './families/furniture/shelf';
import {
  TABLE_GENERATOR_ID,
  TABLE_PRESETS,
} from './families/furniture/table';
import {
  PARK_BENCH_GENERATOR_ID,
  PARK_BENCH_PRESETS,
} from './families/street/park-bench';
import {
  STREET_BIN_GENERATOR_ID,
  STREET_BIN_PRESETS,
} from './families/street/street-bin';
import {
  STREET_LIGHT_GENERATOR_ID,
  STREET_LIGHT_PRESETS,
} from './families/street/street-light';

export interface PresetCatalogEntry {
  readonly id: string;
  readonly generatorId: string;
  readonly name: string;
  readonly description: string;
  readonly style: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<ParameterRecord>;
}

function mapFamilyPresets(
  generatorId: string,
  presets: readonly {
    readonly id: string;
    readonly name: string;
    readonly description: string;
    readonly style: ArtisticStyleId;
    readonly seed: string;
    readonly parameters: Partial<ParameterRecord>;
  }[],
): PresetCatalogEntry[] {
  return presets.map((preset) => ({
    id: preset.id,
    generatorId,
    name: preset.name,
    description: preset.description,
    style: preset.style,
    seed: preset.seed,
    parameters: preset.parameters,
  }));
}

export const ALL_PRESETS: readonly PresetCatalogEntry[] = [
  ...mapFamilyPresets(TABLE_GENERATOR_ID, TABLE_PRESETS),
  ...mapFamilyPresets(BARREL_GENERATOR_ID, BARREL_PRESETS),
  ...mapFamilyPresets(CHAIR_GENERATOR_ID, CHAIR_PRESETS),
  ...mapFamilyPresets(CRATE_GENERATOR_ID, CRATE_PRESETS),
  ...mapFamilyPresets(BOTTLE_GENERATOR_ID, BOTTLE_PRESETS),
  ...mapFamilyPresets(SHELF_GENERATOR_ID, SHELF_PRESETS),
  ...mapFamilyPresets(CABINET_GENERATOR_ID, CABINET_PRESETS),
  ...mapFamilyPresets(PARK_BENCH_GENERATOR_ID, PARK_BENCH_PRESETS),
  ...mapFamilyPresets(STREET_BIN_GENERATOR_ID, STREET_BIN_PRESETS),
  ...mapFamilyPresets(STREET_LIGHT_GENERATOR_ID, STREET_LIGHT_PRESETS),
  ...mapFamilyPresets(REFRIGERATOR_GENERATOR_ID, REFRIGERATOR_PRESETS),
  ...mapFamilyPresets(MONITOR_GENERATOR_ID, MONITOR_PRESETS),
];

export function listPresetsForFamily(generatorId: string): readonly PresetCatalogEntry[] {
  return ALL_PRESETS.filter((preset) => preset.generatorId === generatorId);
}

export function findPreset(generatorId: string, presetId: string): PresetCatalogEntry | undefined {
  return ALL_PRESETS.find((preset) => preset.generatorId === generatorId && preset.id === presetId);
}
