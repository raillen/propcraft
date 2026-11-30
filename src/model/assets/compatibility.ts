import { RECIPE_SCHEMA_VERSION } from '../../app-version';
import type { Diagnostic } from './contract';

export interface CompatibilityReport {
  readonly isCompatible: boolean;
  readonly diagnostics: readonly Diagnostic[];
}

export function checkRecipeCompatibility(
  schemaVersion: number,
  generatorVersion: number,
  supportedGeneratorVersion: number,
): CompatibilityReport {
  const diagnostics: Diagnostic[] = [];

  if (schemaVersion !== RECIPE_SCHEMA_VERSION) {
    diagnostics.push({
      code: 'COMPAT_SCHEMA_VERSION_UNSUPPORTED',
      severity: 'error',
      path: 'schemaVersion',
      message: `Recipe schemaVersion ${schemaVersion} is incompatible with supported version ${RECIPE_SCHEMA_VERSION}.`,
    });
  }

  if (generatorVersion !== supportedGeneratorVersion) {
    diagnostics.push({
      code: 'COMPAT_GENERATOR_VERSION_UNSUPPORTED',
      severity: 'error',
      path: 'generatorVersion',
      message: `Generator version ${generatorVersion} does not match supported version ${supportedGeneratorVersion}.`,
    });
  }

  return {
    isCompatible: diagnostics.length === 0,
    diagnostics,
  };
}
