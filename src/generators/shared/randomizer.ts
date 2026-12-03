import { roundToPrecision } from '../../core/geometry/mesh-math';
import { sortParametersTopologically } from '../../core/parameters/dependencies';
import { createComponentRng } from '../../core/random/prng';
import {
  MAX_RANDOMIZE_ATTEMPTS,
  type AssetRecipe,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
} from '../../model/assets/contract';
import {
  isParameterEditable,
  isParameterVisible,
  type ParameterDefinition,
  type ParameterGroupId,
} from '../../model/assets/parameter-schema';

export interface RandomizeOptions {
  readonly seed: string;
  readonly group?: ParameterGroupId;
  readonly lockedParameters: readonly string[];
}

export interface RandomizeOutcome<TParameters extends ParameterRecord = ParameterRecord> {
  readonly ok: boolean;
  readonly parameters: TParameters;
  readonly diagnostics: readonly Diagnostic[];
}

function sampleSingleParameter(
  def: ParameterDefinition,
  currentValue: ParameterValue,
  rng: ReturnType<typeof createComponentRng>,
): ParameterValue {
  if (def.randomPolicy === 'fixed') {
    return currentValue;
  }

  switch (def.type) {
    case 'float': {
      const mode = typeof currentValue === 'number' ? currentValue : def.defaultValue;
      const raw =
        def.randomPolicy === 'uniform'
          ? rng.nextRange(def.min, def.max)
          : rng.nextTriangular(def.min, def.max, mode);
      const snapped = roundToPrecision(raw, def.step);
      return Math.max(def.min, Math.min(def.max, snapped));
    }
    case 'int': {
      const mode = typeof currentValue === 'number' ? currentValue : def.defaultValue;
      const raw =
        def.randomPolicy === 'uniform'
          ? rng.nextInt(def.min, def.max)
          : Math.round(rng.nextTriangular(def.min, def.max, mode));
      return Math.max(def.min, Math.min(def.max, raw));
    }
    case 'enum':
    case 'material': {
      return rng.pickWeighted(def.choices);
    }
    case 'bool': {
      return rng.nextBoolean(def.trueWeight ?? 0.5);
    }
    case 'color': {
      return rng.pickOne(def.palette);
    }
  }
}

export function randomizeRecipeParameters<TParameters extends ParameterRecord>(
  recipe: AssetRecipe<TParameters>,
  schema: readonly ParameterDefinition[],
  semanticValidator: (parameters: ParameterRecord) => readonly Diagnostic[],
  repairCandidate: (
    candidate: Record<string, ParameterValue>,
    lockedSet: ReadonlySet<string>,
  ) => void,
  options: RandomizeOptions,
): RandomizeOutcome<TParameters> {
  const lockedSet = new Set(options.lockedParameters);
  const topo = sortParametersTopologically(schema);
  const orderedSchema = topo.ordered.length > 0 ? topo.ordered : schema;

  for (let attempt = 0; attempt < MAX_RANDOMIZE_ATTEMPTS; attempt += 1) {
    const candidate: Record<string, ParameterValue> = { ...recipe.parameters };

    for (const def of orderedSchema) {
      if (lockedSet.has(def.key)) continue;
      if (options.group && def.group !== options.group) continue;
      if (!isParameterVisible(def, candidate)) continue;
      if (!isParameterEditable(def, candidate)) continue;

      const attemptTag = attempt === 0 ? def.subSeedComponent : `${def.subSeedComponent}#${attempt}`;
      const rng = createComponentRng(
        options.seed,
        recipe.generatorId,
        recipe.generatorVersion,
        `${attemptTag}:${def.key}`,
      );

      const currentVal = candidate[def.key] ?? def.defaultValue;
      candidate[def.key] = sampleSingleParameter(def, currentVal, rng);
    }

    // Apply domain-specific correlated repairs strictly on unlocked fields (never silently altering locked fields).
    repairCandidate(candidate, lockedSet);

    const semanticDiagnostics = semanticValidator(candidate);
    const hasError = semanticDiagnostics.some((d) => d.severity === 'error');
    if (!hasError) {
      return {
        ok: true,
        parameters: candidate as TParameters,
        diagnostics: semanticDiagnostics,
      };
    }
  }

  return {
    ok: false,
    parameters: recipe.parameters,
    diagnostics: [
      {
        code: 'RANDOMIZE_CONSTRAINTS_UNSATISFIABLE',
        severity: 'error',
        path: 'parameters',
        message: `Não foi possível encontrar uma configuração aleatória válida em ${MAX_RANDOMIZE_ATTEMPTS} tentativas respeitando os parâmetros travados.`,
        hint: 'Destrave um ou mais parâmetros conflitantes e tente randomizar novamente.',
      },
    ],
  };
}
