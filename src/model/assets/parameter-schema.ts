import type { GenerationContext, ParameterRecord, ParameterValue } from './contract';

export type ParameterKind = 'float' | 'int' | 'enum' | 'bool' | 'color' | 'material';

export type ParameterGroupId =
  | 'dimensions'
  | 'geometry'
  | 'structure'
  | 'modules'
  | 'appearance'
  | 'materials'
  | 'details'
  | 'wear';

export type ParameterImpact = 'geometry' | 'material' | 'both';

export type RandomPolicy = 'fixed' | 'uniform' | 'triangular' | 'weighted';

export type ParameterScope =
  | 'shared'
  | 'archetype'
  | 'design'
  | 'component'
  | 'material'
  | 'condition';

export type ParameterValueOrigin =
  | 'family-default'
  | 'archetype-default'
  | 'design-default'
  | 'component-default'
  | 'preset'
  | 'user-override'
  | 'derived';

export interface ParameterChoice {
  readonly value: string;
  readonly label: string;
  readonly weight?: number;
}

export interface ParameterEvaluationContext {
  readonly generation?: GenerationContext;
  readonly parameters: ParameterRecord;
  readonly activeComponentIds?: readonly string[];
}

export type ParameterCondition = (
  parameters: ParameterRecord,
  context?: ParameterEvaluationContext,
) => boolean;

export interface ParameterDefinitionBase<TValue extends ParameterValue> {
  readonly key: string;
  readonly semanticId?: string;
  readonly canonicalPath?: string;
  readonly scope?: ParameterScope;
  readonly componentInstanceId?: string;
  readonly isDerived?: boolean;
  readonly type: ParameterKind;
  readonly label: string;
  readonly description: string;
  readonly unit?: string;
  readonly defaultValue: TValue;
  readonly group: ParameterGroupId;
  readonly visibleWhen?: ParameterCondition;
  readonly editableWhen?: ParameterCondition;
  readonly affects: ParameterImpact;
  readonly randomPolicy: RandomPolicy;
  readonly dependencies?: readonly string[];
  readonly subSeedComponent: string;
}

export interface NumericParameterDefinition extends ParameterDefinitionBase<number> {
  readonly type: 'float' | 'int';
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export interface EnumParameterDefinition extends ParameterDefinitionBase<string> {
  readonly type: 'enum';
  readonly choices: readonly ParameterChoice[];
}

export interface MaterialParameterDefinition extends ParameterDefinitionBase<string> {
  readonly type: 'material';
  readonly choices: readonly ParameterChoice[];
}

export interface BoolParameterDefinition extends ParameterDefinitionBase<boolean> {
  readonly type: 'bool';
  readonly trueWeight?: number;
}

export interface ColorParameterDefinition extends ParameterDefinitionBase<string> {
  readonly type: 'color';
  readonly palette: readonly string[];
}

export type ParameterDefinition =
  | NumericParameterDefinition
  | EnumParameterDefinition
  | MaterialParameterDefinition
  | BoolParameterDefinition
  | ColorParameterDefinition;

export interface SerializableEffectiveParameter {
  readonly key: string;
  readonly semanticId: string;
  readonly canonicalPath: string;
  readonly scope: ParameterScope;
  readonly componentInstanceId?: string;
  readonly type: ParameterKind;
  readonly label: string;
  readonly description: string;
  readonly unit?: string;
  readonly group: ParameterGroupId;
  readonly defaultValue: ParameterValue;
  readonly value: ParameterValue;
  readonly origin: ParameterValueOrigin;
  readonly visible: boolean;
  readonly editable: boolean;
  readonly active: boolean;
  readonly isLocked: boolean;
  readonly isDerived: boolean;
  readonly affects: ParameterImpact;
  readonly randomPolicy: RandomPolicy;
  readonly dependencies: readonly string[];
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly choices?: readonly ParameterChoice[];
  readonly palette?: readonly string[];
}

export interface ParameterGroupMeta {
  readonly id: ParameterGroupId;
  readonly label: string;
  readonly description: string;
}

export const PARAMETER_GROUPS: readonly ParameterGroupMeta[] = [
  { id: 'dimensions', label: 'Dimensions', description: 'Primary overall scale and envelope in meters.' },
  { id: 'geometry', label: 'Geometry', description: 'Contours, bevels, and profile shapes.' },
  { id: 'structure', label: 'Structure', description: 'Load-bearing supports, legs, hoops, and staves.' },
  { id: 'modules', label: 'Modules', description: 'Optional sub-assemblies, aprons, and lids.' },
  { id: 'materials', label: 'Materials', description: 'Shared material presets and slot colors.' },
  { id: 'appearance', label: 'Appearance', description: 'Roughness, metalness, texture scale, and finish.' },
  { id: 'details', label: 'Details', description: 'Hardware, brackets, and secondary accents.' },
  { id: 'wear', label: 'Wear', description: 'Aging, edge wear, oxidation, and tonal variation.' },
] as const;

export function isParameterVisible(
  definition: ParameterDefinition,
  parameters: ParameterRecord,
  context?: ParameterEvaluationContext,
): boolean {
  return definition.visibleWhen ? definition.visibleWhen(parameters, context) : true;
}

export function isParameterEditable(
  definition: ParameterDefinition,
  parameters: ParameterRecord,
  context?: ParameterEvaluationContext,
): boolean {
  if (definition.isDerived) return false;
  return definition.editableWhen ? definition.editableWhen(parameters, context) : true;
}
