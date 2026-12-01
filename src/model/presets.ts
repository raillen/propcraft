import type { ArtisticStyleId, ParameterRecord } from './assets/contract';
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
  CHAIR_GENERATOR_ID,
  CHAIR_PRESETS,
} from './families/furniture/chair';
import {
  TABLE_GENERATOR_ID,
  TABLE_PRESETS,
} from './families/furniture/table';

export interface PresetCatalogEntry {
  readonly id: string;
  readonly generatorId: string;
  readonly name: string;
  readonly description: string;
  readonly style: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<ParameterRecord>;
}

export const ALL_PRESETS: readonly PresetCatalogEntry[] = [
  ...TABLE_PRESETS.map((preset) => ({
    id: preset.id,
    generatorId: TABLE_GENERATOR_ID,
    name: preset.name,
    description: preset.description,
    style: preset.style,
    seed: preset.seed,
    parameters: preset.parameters as Partial<ParameterRecord>,
  })),
  ...BARREL_PRESETS.map((preset) => ({
    id: preset.id,
    generatorId: BARREL_GENERATOR_ID,
    name: preset.name,
    description: preset.description,
    style: preset.style,
    seed: preset.seed,
    parameters: preset.parameters as Partial<ParameterRecord>,
  })),
  ...CHAIR_PRESETS.map((preset) => ({
    id: preset.id,
    generatorId: CHAIR_GENERATOR_ID,
    name: preset.name,
    description: preset.description,
    style: preset.style,
    seed: preset.seed,
    parameters: preset.parameters as Partial<ParameterRecord>,
  })),
  ...CRATE_PRESETS.map((preset) => ({
    id: preset.id,
    generatorId: CRATE_GENERATOR_ID,
    name: preset.name,
    description: preset.description,
    style: preset.style,
    seed: preset.seed,
    parameters: preset.parameters as Partial<ParameterRecord>,
  })),
  ...BOTTLE_PRESETS.map((preset) => ({
    id: preset.id,
    generatorId: BOTTLE_GENERATOR_ID,
    name: preset.name,
    description: preset.description,
    style: preset.style,
    seed: preset.seed,
    parameters: preset.parameters as Partial<ParameterRecord>,
  })),
  ...MONITOR_PRESETS.map((preset) => ({
    id: preset.id,
    generatorId: MONITOR_GENERATOR_ID,
    name: preset.name,
    description: preset.description,
    style: preset.style,
    seed: preset.seed,
    parameters: preset.parameters as Partial<ParameterRecord>,
  })),
];

export function listPresetsForFamily(generatorId: string): readonly PresetCatalogEntry[] {
  return ALL_PRESETS.filter((preset) => preset.generatorId === generatorId);
}

export function findPreset(generatorId: string, presetId: string): PresetCatalogEntry | undefined {
  return ALL_PRESETS.find((preset) => preset.generatorId === generatorId && preset.id === presetId);
}
