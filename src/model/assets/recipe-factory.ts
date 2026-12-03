import { RECIPE_SCHEMA_VERSION } from '../../app-version';
import type { AssetConditionId } from '../conditions/contract';
import { inferStructuralArchetype } from '../design-styles/archetypes';
import type {
  ComponentInstanceDescriptor,
  DesignStyleId,
  MaterialSlotOverride,
} from '../design-styles/contract';
import {
  getDesignStyleDescriptor,
  resolveDefaultComponentInstances,
  resolveDefaultComponentParameters,
  resolveDefaultDesignParameters,
} from '../design-styles/registry';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  ParameterRecord,
} from './contract';

export interface CanonicalRecipeInput<TParameters extends ParameterRecord> {
  readonly generatorId: string;
  readonly generatorVersion: number;
  readonly seed: string;
  readonly designStyle?: DesignStyleId;
  readonly artisticStyle?: ArtisticStyleId;
  readonly structuralArchetype?: string;
  readonly condition?: AssetConditionId;
  readonly lod?: AssetLod;
  readonly presetId?: string;
  readonly parameters: TParameters;
  readonly designParameters?: ParameterRecord;
  readonly componentInstances?: readonly ComponentInstanceDescriptor[];
  readonly componentParameters?: Readonly<Record<string, ParameterRecord>>;
  readonly materialOverrides?: Readonly<Record<string, MaterialSlotOverride>>;
}

export function createCanonicalDefaultRecipe<TParameters extends ParameterRecord>(
  input: CanonicalRecipeInput<TParameters>,
): AssetRecipe<TParameters> {
  const designStyle: DesignStyleId = input.designStyle ?? 'neutral';
  const artisticStyle: ArtisticStyleId = input.artisticStyle ?? 'realistic-pbr';
  const designDesc = getDesignStyleDescriptor(designStyle);
  const structuralArchetype =
    input.structuralArchetype ??
    inferStructuralArchetype(input.generatorId, input.parameters, designStyle);

  return {
    schemaVersion: RECIPE_SCHEMA_VERSION,
    generatorId: input.generatorId,
    generatorVersion: input.generatorVersion,
    seed: input.seed,
    designStyle,
    designStyleVersion: designDesc.version,
    artisticStyle,
    structuralArchetype,
    condition: input.condition ?? 'factory-new',
    lod: input.lod ?? 0,
    ...(input.presetId !== undefined ? { presetId: input.presetId } : {}),
    lockedParameters: [],
    parameters: input.parameters,
    designParameters: input.designParameters ?? resolveDefaultDesignParameters(designStyle),
    componentInstances:
      input.componentInstances ?? resolveDefaultComponentInstances(designStyle, input.generatorId),
    componentParameters:
      input.componentParameters ?? resolveDefaultComponentParameters(designStyle, input.generatorId),
    materialOverrides: input.materialOverrides ?? {},
  };
}
