import type {
  AssetRecipe,
  Diagnostic,
  GenerationContext,
  ParameterRecord,
  ParameterValue,
} from '../../model/assets/contract';
import {
  isParameterEditable,
  isParameterVisible,
  type EnumParameterDefinition,
  type ParameterDefinition,
  type ParameterEvaluationContext,
  type ParameterScope,
  type ParameterValueOrigin,
  type SerializableEffectiveParameter,
} from '../../model/assets/parameter-schema';
import { findSharedComponentDescriptor } from '../../model/design-styles/components-catalog';
import {
  getDesignFamilyProfile,
  getDesignStyleDescriptor,
  resolveDefaultComponentParameters,
  resolveDefaultDesignParameters,
} from '../../model/design-styles/registry';
import { sortParametersTopologically } from './dependencies';

export interface ComposedEffectiveSchema {
  readonly ok: boolean;
  readonly orderedDefinitions: readonly ParameterDefinition[];
  readonly entries: readonly SerializableEffectiveParameter[];
  readonly diagnostics: readonly Diagnostic[];
}

function inferFamilyParameterScope(def: ParameterDefinition): ParameterScope {
  if (def.scope) return def.scope;
  if (def.group === 'materials' || def.group === 'appearance') return 'material';
  if (def.group === 'wear') return 'condition';
  return 'shared';
}

function resolveValueOrigin(
  value: ParameterValue,
  defaultValue: ParameterValue,
  scope: ParameterScope,
  isDerived: boolean,
  presetValue?: ParameterValue,
): ParameterValueOrigin {
  if (isDerived) return 'derived';
  if (presetValue !== undefined && value === presetValue) return 'preset';
  if (value !== defaultValue) return 'user-override';
  if (scope === 'design') return 'design-default';
  if (scope === 'component') return 'component-default';
  if (scope === 'archetype') return 'archetype-default';
  return 'family-default';
}

function serializeDefinition(
  def: ParameterDefinition,
  value: ParameterValue,
  defaultValue: ParameterValue,
  scope: ParameterScope,
  canonicalPath: string,
  visible: boolean,
  editable: boolean,
  isLocked: boolean,
  presetValue?: ParameterValue,
): SerializableEffectiveParameter {
  const isDerived = def.isDerived === true;
  const active = visible && editable;
  const origin = resolveValueOrigin(value, defaultValue, scope, isDerived, presetValue);

  const base: SerializableEffectiveParameter = {
    key: def.key,
    semanticId: def.semanticId ?? def.key,
    canonicalPath,
    scope,
    ...(def.componentInstanceId !== undefined ? { componentInstanceId: def.componentInstanceId } : {}),
    type: def.type,
    label: def.label,
    description: def.description,
    ...(def.unit !== undefined ? { unit: def.unit } : {}),
    group: def.group,
    defaultValue,
    value,
    origin,
    visible,
    editable,
    active,
    isLocked,
    isDerived,
    affects: def.affects,
    randomPolicy: def.randomPolicy,
    dependencies: def.dependencies ? [...def.dependencies] : [],
  };

  if (def.type === 'float' || def.type === 'int') {
    return {
      ...base,
      min: def.min,
      max: def.max,
      step: def.step,
    };
  }
  if (def.type === 'enum' || def.type === 'material') {
    return {
      ...base,
      choices: def.choices.map((c) => ({
        value: c.value,
        label: c.label,
        ...(c.weight !== undefined ? { weight: c.weight } : {}),
      })),
    };
  }
  if (def.type === 'color') {
    return {
      ...base,
      palette: [...def.palette],
    };
  }
  return base;
}

/**
 * Composes the active, JSON-serializable effective parameter schema for a V2 recipe by combining:
 * 1. Family base schema (with archetype & design visibility evaluation)
 * 2. Active DesignStyle composition selector (when applicable)
 * 3. Active, enabled ComponentInstance schemas ONLY (disabled components omit their controls)
 */
export function composeEffectiveSchema(
  recipe: AssetRecipe,
  familySchema: readonly ParameterDefinition[],
  familyDefaults: ParameterRecord,
  presetParameters?: Partial<ParameterRecord>,
): ComposedEffectiveSchema {
  const designDescriptor = getDesignStyleDescriptor(recipe.designStyle);
  const familyProfile = getDesignFamilyProfile(recipe.designStyle, recipe.generatorId);
  const activeComponents = (recipe.componentInstances ?? []).filter((inst) => inst.enabled);
  const activeComponentIds = activeComponents.map((inst) => inst.id);

  const generationContext: GenerationContext = {
    familyId: recipe.generatorId,
    generatorVersion: recipe.generatorVersion,
    designStyle: recipe.designStyle,
    designStyleVersion: recipe.designStyleVersion,
    artisticStyle: recipe.artisticStyle,
    structuralArchetype: recipe.structuralArchetype,
    condition: recipe.condition,
    lod: recipe.lod,
    seed: recipe.seed,
  };

  const evalContext: ParameterEvaluationContext = {
    generation: generationContext,
    parameters: recipe.parameters,
    activeComponentIds,
  };

  const combinedDefinitions: ParameterDefinition[] = [];
  const valueByKey = new Map<string, ParameterValue>();
  const defaultByKey = new Map<string, ParameterValue>();
  const scopeByKey = new Map<string, ParameterScope>();
  const pathByKey = new Map<string, string>();

  // 1. Family base parameters
  for (const def of familySchema) {
    const scope = inferFamilyParameterScope(def);
    const canonicalPath = def.canonicalPath ?? `parameters.${def.key}`;
    const defaultVal =
      familyProfile?.parameterDefaults[def.key] ??
      familyDefaults[def.key] ??
      def.defaultValue;
    const currentVal = recipe.parameters[def.key] ?? defaultVal;

    combinedDefinitions.push({
      ...def,
      scope,
      canonicalPath,
      semanticId: def.semanticId ?? `family.${def.key}`,
    });
    valueByKey.set(def.key, currentVal);
    defaultByKey.set(def.key, defaultVal);
    scopeByKey.set(def.key, scope);
    pathByKey.set(def.key, canonicalPath);
  }

  // 2. Design composition selector (if the active design defines one)
  if (designDescriptor.compositionSelector) {
    const selector = designDescriptor.compositionSelector;
    const key = `design.${selector.key}`;
    const canonicalPath = `designParameters.${selector.key}`;
    const defaultDesignParams = resolveDefaultDesignParameters(recipe.designStyle);
    const defaultVal = defaultDesignParams[selector.key] ?? selector.defaultValue;
    const currentVal = recipe.designParameters?.[selector.key] ?? defaultVal;

    const designDef: EnumParameterDefinition = {
      key,
      semanticId: `design.${recipe.designStyle}.${selector.key}`,
      canonicalPath,
      scope: 'design',
      type: 'enum',
      label: selector.label,
      description: selector.description,
      defaultValue: selector.defaultValue,
      choices: selector.choices.map((c) => ({ value: c.value, label: c.label })),
      group: 'geometry',
      affects: 'geometry',
      randomPolicy: 'weighted',
      subSeedComponent: `design.${recipe.designStyle}`,
    };

    combinedDefinitions.push(designDef);
    valueByKey.set(key, currentVal);
    defaultByKey.set(key, defaultVal);
    scopeByKey.set(key, 'design');
    pathByKey.set(key, canonicalPath);
  }

  // 3. Enabled component instances ONLY
  const defaultComponentParams = resolveDefaultComponentParameters(
    recipe.designStyle,
    recipe.generatorId,
  );
  for (const instance of activeComponents) {
    const compDescriptor = findSharedComponentDescriptor(instance.type);
    if (!compDescriptor) continue;
    const binding = familyProfile?.componentBindings.find((b) => b.instanceId === instance.id);
    const prefixLabel = binding ? binding.label : compDescriptor.label;
    const defaultBlock = defaultComponentParams[instance.id] ?? {};
    const currentBlock = recipe.componentParameters?.[instance.id] ?? {};

    for (const def of compDescriptor.schema) {
      const namespacedKey = `components.${instance.id}.${def.key}`;
      const canonicalPath = `componentParameters.${instance.id}.${def.key}`;
      const defaultVal = defaultBlock[def.key] ?? def.defaultValue;
      const currentVal = currentBlock[def.key] ?? defaultVal;

      const namespacedDef: ParameterDefinition = {
        ...def,
        key: namespacedKey,
        semanticId: `component.${instance.id}.${def.key}`,
        canonicalPath,
        scope: 'component',
        componentInstanceId: instance.id,
        label: `${prefixLabel} — ${def.label}`,
        ...(def.dependencies
          ? { dependencies: def.dependencies.map((dep) => `components.${instance.id}.${dep}`) }
          : {}),
      };

      combinedDefinitions.push(namespacedDef);
      valueByKey.set(namespacedKey, currentVal);
      defaultByKey.set(namespacedKey, defaultVal);
      scopeByKey.set(namespacedKey, 'component');
      pathByKey.set(namespacedKey, canonicalPath);
    }
  }

  // 4. Topological order & schema structural integrity check
  const topo = sortParametersTopologically(combinedDefinitions);
  const lockedSet = new Set(recipe.lockedParameters);

  const entries: SerializableEffectiveParameter[] = topo.ordered.map((def) => {
    const scope = scopeByKey.get(def.key) ?? 'shared';
    const canonicalPath = pathByKey.get(def.key) ?? `parameters.${def.key}`;
    const defaultVal = defaultByKey.get(def.key) ?? def.defaultValue;
    const currentVal = valueByKey.get(def.key) ?? defaultVal;
    const visible = isParameterVisible(def, recipe.parameters, evalContext);
    const editable = isParameterEditable(def, recipe.parameters, evalContext);
    const isLocked = lockedSet.has(def.key);
    const presetVal =
      scope !== 'design' && scope !== 'component' && presetParameters
        ? presetParameters[def.key]
        : undefined;

    return serializeDefinition(
      def,
      currentVal,
      defaultVal,
      scope,
      canonicalPath,
      visible,
      editable,
      isLocked,
      presetVal,
    );
  });

  return {
    ok: topo.ok,
    orderedDefinitions: topo.ordered,
    entries,
    diagnostics: topo.diagnostics,
  };
}
