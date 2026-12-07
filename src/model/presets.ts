import type { ArtisticStyleId, LegacyArtisticStyleId, ParameterRecord } from './assets/contract';
import { mapLegacyStyleToDimensions } from './assets/recipe-migrations';
import type { AssetConditionId } from './conditions/contract';
import type {
  ComponentInstanceDescriptor,
  DesignStyleId,
  MaterialSlotOverride,
} from './design-styles/contract';
import {
  REFRIGERATOR_GENERATOR_ID,
  REFRIGERATOR_PRESETS,
} from './families/appliances/refrigerator';
import {
  STOVE_GENERATOR_ID,
  STOVE_PRESETS,
} from './families/appliances/stove';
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
  BED_GENERATOR_ID,
  BED_PRESETS,
} from './families/furniture/bed';
import {
  CABINET_GENERATOR_ID,
  CABINET_PRESETS,
} from './families/furniture/cabinet';
import {
  CHAIR_GENERATOR_ID,
  CHAIR_PRESETS,
} from './families/furniture/chair';
import {
  ARMCHAIR_GENERATOR_ID,
  ARMCHAIR_PRESETS,
} from './families/furniture/armchair';
import {
  DESK_GENERATOR_ID,
  DESK_PRESETS,
} from './families/furniture/desk';
import {
  NIGHTSTAND_GENERATOR_ID,
  NIGHTSTAND_PRESETS,
} from './families/furniture/nightstand';
import {
  DRESSER_GENERATOR_ID,
  DRESSER_PRESETS,
} from './families/furniture/dresser';
import {
  OTTOMAN_GENERATOR_ID,
  OTTOMAN_PRESETS,
} from './families/furniture/ottoman';
import {
  SHELF_GENERATOR_ID,
  SHELF_PRESETS,
} from './families/furniture/shelf';
import {
  SOFA_GENERATOR_ID,
  SOFA_PRESETS,
} from './families/furniture/sofa';
import {
  STOOL_GENERATOR_ID,
  STOOL_PRESETS,
} from './families/furniture/stool';
import {
  TABLE_GENERATOR_ID,
  TABLE_PRESETS,
} from './families/furniture/table';
import {
  DESK_LAMP_GENERATOR_ID,
  DESK_LAMP_PRESETS,
} from './families/lighting-decor/desk-lamp';
import {
  FLOOR_LAMP_GENERATOR_ID,
  FLOOR_LAMP_PRESETS,
} from './families/lighting-decor/floor-lamp';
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
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly structuralArchetype?: string;
  readonly condition?: AssetConditionId;
  readonly seed: string;
  readonly parameters: Partial<ParameterRecord>;
  readonly designParameters?: ParameterRecord;
  readonly componentInstances?: readonly ComponentInstanceDescriptor[];
  readonly componentParameters?: Readonly<Record<string, ParameterRecord>>;
  readonly materialOverrides?: Readonly<Record<string, MaterialSlotOverride>>;
}

interface RawFamilyPreset {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle?: DesignStyleId;
  readonly artisticStyle?: ArtisticStyleId;
  readonly style?: LegacyArtisticStyleId;
  readonly structuralArchetype?: string;
  readonly condition?: AssetConditionId;
  readonly seed: string;
  readonly parameters: Partial<ParameterRecord>;
  readonly designParameters?: ParameterRecord;
  readonly componentInstances?: readonly ComponentInstanceDescriptor[];
  readonly componentParameters?: Readonly<Record<string, ParameterRecord>>;
  readonly materialOverrides?: Readonly<Record<string, MaterialSlotOverride>>;
}

function mapFamilyPresets(
  generatorId: string,
  presets: readonly RawFamilyPreset[],
): PresetCatalogEntry[] {
  return presets.map((preset) => {
    const mapped = preset.style !== undefined ? mapLegacyStyleToDimensions(preset.style) : null;
    const designStyle: DesignStyleId = preset.designStyle ?? mapped?.designStyle ?? 'neutral';
    const artisticStyle: ArtisticStyleId =
      preset.artisticStyle ?? mapped?.artisticStyle ?? 'realistic-pbr';

    return {
      id: preset.id,
      generatorId,
      name: preset.name,
      description: preset.description,
      designStyle,
      artisticStyle,
      ...(preset.structuralArchetype !== undefined
        ? { structuralArchetype: preset.structuralArchetype }
        : {}),
      ...(preset.condition !== undefined ? { condition: preset.condition } : {}),
      seed: preset.seed,
      parameters: preset.parameters,
      ...(preset.designParameters !== undefined
        ? { designParameters: preset.designParameters }
        : {}),
      ...(preset.componentInstances !== undefined
        ? { componentInstances: preset.componentInstances }
        : {}),
      ...(preset.componentParameters !== undefined
        ? { componentParameters: preset.componentParameters }
        : {}),
      ...(preset.materialOverrides !== undefined
        ? { materialOverrides: preset.materialOverrides }
        : {}),
    };
  });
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
  ...mapFamilyPresets(SOFA_GENERATOR_ID, SOFA_PRESETS),
  ...mapFamilyPresets(DESK_LAMP_GENERATOR_ID, DESK_LAMP_PRESETS),
  ...mapFamilyPresets(STOVE_GENERATOR_ID, STOVE_PRESETS),
  ...mapFamilyPresets(BED_GENERATOR_ID, BED_PRESETS),
  ...mapFamilyPresets(DESK_GENERATOR_ID, DESK_PRESETS),
  ...mapFamilyPresets(FLOOR_LAMP_GENERATOR_ID, FLOOR_LAMP_PRESETS),
  ...mapFamilyPresets(STOOL_GENERATOR_ID, STOOL_PRESETS),
  ...mapFamilyPresets(ARMCHAIR_GENERATOR_ID, ARMCHAIR_PRESETS),
  ...mapFamilyPresets(NIGHTSTAND_GENERATOR_ID, NIGHTSTAND_PRESETS),
  ...mapFamilyPresets(DRESSER_GENERATOR_ID, DRESSER_PRESETS),
  ...mapFamilyPresets(OTTOMAN_GENERATOR_ID, OTTOMAN_PRESETS),
];

export function listPresetsForFamily(
  generatorId: string,
  designStyleFilter?: DesignStyleId,
): readonly PresetCatalogEntry[] {
  return ALL_PRESETS.filter(
    (preset) =>
      preset.generatorId === generatorId &&
      (designStyleFilter === undefined || preset.designStyle === designStyleFilter),
  );
}

export function findPreset(generatorId: string, presetId: string): PresetCatalogEntry | undefined {
  return ALL_PRESETS.find((preset) => preset.generatorId === generatorId && preset.id === presetId);
}
