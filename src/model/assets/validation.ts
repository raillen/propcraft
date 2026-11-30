import {
  ARTISTIC_STYLES,
  type ArtisticStyleId,
  type AssetLod,
  type AssetRecipe,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
} from './contract';
import type { ParameterDefinition } from './parameter-schema';
import { validateSeed } from './seed';

export interface ValidationResult<TParameters extends ParameterRecord = ParameterRecord> {
  readonly isValid: boolean;
  readonly diagnostics: readonly Diagnostic[];
  readonly normalizedRecipe: AssetRecipe<TParameters> | null;
}

const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isValidLod(value: unknown): value is AssetLod {
  return value === 0 || value === 1 || value === 2;
}

export function isValidStyleId(value: unknown): value is ArtisticStyleId {
  return typeof value === 'string' && ARTISTIC_STYLES.some((style) => style.id === value);
}

export function validateParameterValue(
  definition: ParameterDefinition,
  rawValue: unknown,
  path: string,
): Diagnostic | null {
  switch (definition.type) {
    case 'float':
    case 'int': {
      if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) {
        return {
          code: 'PARAM_INVALID_NUMBER',
          severity: 'error',
          path,
          message: `${definition.label} must be a finite number.`,
        };
      }
      if (definition.type === 'int' && !Number.isInteger(rawValue)) {
        return {
          code: 'PARAM_EXPECTED_INTEGER',
          severity: 'error',
          path,
          message: `${definition.label} must be an integer.`,
        };
      }
      if (rawValue < definition.min - 1e-9 || rawValue > definition.max + 1e-9) {
        const unitSuffix = definition.unit ? ` ${definition.unit}` : '';
        return {
          code: 'PARAM_OUT_OF_RANGE',
          severity: 'error',
          path,
          message: `${definition.label} must be between ${definition.min}${unitSuffix} and ${definition.max}${unitSuffix}.`,
        };
      }
      return null;
    }
    case 'bool': {
      if (typeof rawValue !== 'boolean') {
        return {
          code: 'PARAM_INVALID_BOOLEAN',
          severity: 'error',
          path,
          message: `${definition.label} must be a boolean.`,
        };
      }
      return null;
    }
    case 'enum':
    case 'material': {
      if (typeof rawValue !== 'string') {
        return {
          code: 'PARAM_INVALID_CHOICE_TYPE',
          severity: 'error',
          path,
          message: `${definition.label} must be a string choice.`,
        };
      }
      const allowed = definition.choices.some((choice) => choice.value === rawValue);
      if (!allowed) {
        return {
          code: 'PARAM_INVALID_CHOICE',
          severity: 'error',
          path,
          message: `${definition.label} has unsupported value "${rawValue}".`,
        };
      }
      return null;
    }
    case 'color': {
      if (typeof rawValue !== 'string' || !HEX_COLOR_PATTERN.test(rawValue)) {
        return {
          code: 'PARAM_INVALID_COLOR',
          severity: 'error',
          path,
          message: `${definition.label} must be a 6-digit hex color (e.g. #c9a273).`,
        };
      }
      return null;
    }
  }
}

export function validateRecipeEnvelope(
  rawRecipe: unknown,
  expectedSchemaVersion: number,
  expectedGeneratorId: string,
  expectedGeneratorVersion: number,
  schema: readonly ParameterDefinition[],
  semanticValidator: (parameters: ParameterRecord) => readonly Diagnostic[],
): ValidationResult {
  const diagnostics: Diagnostic[] = [];

  if (!isPlainObject(rawRecipe)) {
    return {
      isValid: false,
      diagnostics: [
        {
          code: 'RECIPE_NOT_OBJECT',
          severity: 'error',
          path: '$',
          message: 'Recipe must be a JSON object.',
        },
      ],
      normalizedRecipe: null,
    };
  }

  const schemaVersion = rawRecipe['schemaVersion'];
  if (schemaVersion !== expectedSchemaVersion) {
    diagnostics.push({
      code: 'RECIPE_UNSUPPORTED_SCHEMA_VERSION',
      severity: 'error',
      path: 'schemaVersion',
      message: `Unsupported schemaVersion "${String(schemaVersion)}". Expected ${expectedSchemaVersion}.`,
    });
  }

  const generatorId = rawRecipe['generatorId'];
  if (generatorId !== expectedGeneratorId) {
    diagnostics.push({
      code: 'RECIPE_GENERATOR_MISMATCH',
      severity: 'error',
      path: 'generatorId',
      message: `Expected generatorId "${expectedGeneratorId}", got "${String(generatorId)}".`,
    });
  }

  const generatorVersion = rawRecipe['generatorVersion'];
  if (generatorVersion !== expectedGeneratorVersion) {
    diagnostics.push({
      code: 'RECIPE_GENERATOR_VERSION_MISMATCH',
      severity: 'error',
      path: 'generatorVersion',
      message: `Expected generatorVersion ${expectedGeneratorVersion}, got "${String(generatorVersion)}".`,
    });
  }

  const seedError = validateSeed(rawRecipe['seed'], 'seed');
  if (seedError) {
    diagnostics.push(seedError);
  }

  const styleRaw = rawRecipe['style'];
  if (!isValidStyleId(styleRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_STYLE',
      severity: 'error',
      path: 'style',
      message: `Style "${String(styleRaw)}" is not an official PropCraft artistic style.`,
    });
  } else {
    const styleDescriptor = ARTISTIC_STYLES.find((entry) => entry.id === styleRaw);
    if (styleDescriptor && !styleDescriptor.isImplemented) {
      diagnostics.push({
        code: 'RECIPE_UNIMPLEMENTED_STYLE',
        severity: 'error',
        path: 'style',
        message: `Style "${styleDescriptor.label}" is planned and not yet available in this phase.`,
      });
    }
  }

  const lodRaw = rawRecipe['lod'];
  if (!isValidLod(lodRaw)) {
    diagnostics.push({
      code: 'RECIPE_INVALID_LOD',
      severity: 'error',
      path: 'lod',
      message: 'LOD must be 0, 1, or 2.',
    });
  }

  const lockedRaw = rawRecipe['lockedParameters'];
  const lockedParameters: string[] = [];
  if (lockedRaw !== undefined) {
    if (!Array.isArray(lockedRaw)) {
      diagnostics.push({
        code: 'RECIPE_INVALID_LOCKS',
        severity: 'error',
        path: 'lockedParameters',
        message: 'lockedParameters must be an array of parameter keys.',
      });
    } else {
      const validKeys = new Set(schema.map((item) => item.key));
      for (const entry of lockedRaw) {
        if (typeof entry !== 'string' || !validKeys.has(entry)) {
          diagnostics.push({
            code: 'RECIPE_UNKNOWN_LOCK_KEY',
            severity: 'warning',
            path: 'lockedParameters',
            message: `Ignored unknown locked parameter "${String(entry)}".`,
          });
        } else if (!lockedParameters.includes(entry)) {
          lockedParameters.push(entry);
        }
      }
    }
  }

  const rawParams = rawRecipe['parameters'];
  const normalizedParams: Record<string, ParameterValue> = {};

  if (!isPlainObject(rawParams)) {
    diagnostics.push({
      code: 'RECIPE_MISSING_PARAMETERS',
      severity: 'error',
      path: 'parameters',
      message: 'Recipe parameters must be an object.',
    });
  } else {
    const schemaByKey = new Map<string, ParameterDefinition>(
      schema.map((def) => [def.key, def]),
    );

    for (const unknownKey of Object.keys(rawParams)) {
      if (!schemaByKey.has(unknownKey)) {
        diagnostics.push({
          code: 'PARAM_UNKNOWN_KEY',
          severity: 'warning',
          path: `parameters.${unknownKey}`,
          message: `Unknown parameter "${unknownKey}" was ignored.`,
        });
      }
    }

    for (const def of schema) {
      const provided = rawParams[def.key];
      const candidate = provided === undefined ? def.defaultValue : provided;
      const paramError = validateParameterValue(def, candidate, `parameters.${def.key}`);
      if (paramError) {
        diagnostics.push(paramError);
      } else {
        normalizedParams[def.key] = candidate as ParameterValue;
      }
    }
  }

  const hasStructuralErrors = diagnostics.some((diag) => diag.severity === 'error');
  if (!hasStructuralErrors) {
    const semanticDiagnostics = semanticValidator(normalizedParams);
    diagnostics.push(...semanticDiagnostics);
  }

  const isValid = !diagnostics.some((diag) => diag.severity === 'error');
  if (!isValid) {
    return {
      isValid: false,
      diagnostics,
      normalizedRecipe: null,
    };
  }

  const presetId = typeof rawRecipe['presetId'] === 'string' ? rawRecipe['presetId'] : undefined;
  const baseRecipe: AssetRecipe = {
    schemaVersion: expectedSchemaVersion,
    generatorId: expectedGeneratorId,
    generatorVersion: expectedGeneratorVersion,
    seed: rawRecipe['seed'] as string,
    style: styleRaw as ArtisticStyleId,
    lod: lodRaw as AssetLod,
    lockedParameters,
    parameters: normalizedParams,
    ...(presetId !== undefined ? { presetId } : {}),
  };

  return {
    isValid: true,
    diagnostics,
    normalizedRecipe: baseRecipe,
  };
}
