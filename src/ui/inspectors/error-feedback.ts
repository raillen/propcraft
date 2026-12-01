import type { Diagnostic } from '../../model/assets/contract';
import type { ParameterDefinition, ParameterGroupId } from '../../model/assets/parameter-schema';

export type InspectorTabSectionId = 'models' | 'geometry' | 'structure' | 'appearance';

export interface ErrorFieldMap {
  readonly primaryKeys: ReadonlySet<string>;
  readonly relatedKeys: ReadonlySet<string>;
  readonly allKeys: ReadonlySet<string>;
}

export interface AffectedFieldDescriptor {
  readonly key: string;
  readonly label: string;
  readonly group: ParameterGroupId;
  readonly tab: InspectorTabSectionId;
  readonly isPrimary: boolean;
}

const PARAMETER_PATH_PREFIX = 'parameters.';

export function extractParameterKeyFromPath(path: string): string | null {
  if (!path.startsWith(PARAMETER_PATH_PREFIX)) {
    return null;
  }
  const key = path.slice(PARAMETER_PATH_PREFIX.length).trim();
  return key.length > 0 ? key : null;
}

export function resolveInspectorTabForGroup(group: ParameterGroupId): InspectorTabSectionId {
  if (group === 'dimensions' || group === 'geometry') {
    return 'geometry';
  }
  if (group === 'structure' || group === 'modules' || group === 'details') {
    return 'structure';
  }
  return 'appearance';
}

/**
 * Extracts all primary and related parameter keys involved in active error diagnostics.
 * If an error targets a generated geometry part (no `parameters.*` path) and a fallback
 * edited parameter key is provided, highlights that triggering field so the user always
 * receives clear visual guidance.
 */
export function extractErrorParameterKeys(
  diagnostics: readonly Diagnostic[],
  fallbackEditedKey?: string | null,
): ErrorFieldMap {
  const primaryKeys = new Set<string>();
  const relatedKeys = new Set<string>();

  const errorDiagnostics = diagnostics.filter((d) => d.severity === 'error');
  for (const diag of errorDiagnostics) {
    const primaryKey = extractParameterKeyFromPath(diag.path);
    if (primaryKey) {
      primaryKeys.add(primaryKey);
    }
    if (diag.relatedPaths) {
      for (const relPath of diag.relatedPaths) {
        const relKey = extractParameterKeyFromPath(relPath);
        if (relKey && !primaryKeys.has(relKey)) {
          relatedKeys.add(relKey);
        }
      }
    }
  }

  // Ensure a key cannot simultaneously live in both sets
  for (const key of primaryKeys) {
    relatedKeys.delete(key);
  }

  if (errorDiagnostics.length > 0 && primaryKeys.size === 0 && relatedKeys.size === 0 && fallbackEditedKey) {
    primaryKeys.add(fallbackEditedKey);
  }

  const allKeys = new Set<string>([...primaryKeys, ...relatedKeys]);
  return { primaryKeys, relatedKeys, allKeys };
}

export function resolveAffectedFields(
  diagnostics: readonly Diagnostic[],
  schema: readonly ParameterDefinition[],
  fallbackEditedKey?: string | null,
): readonly AffectedFieldDescriptor[] {
  const { primaryKeys, relatedKeys } = extractErrorParameterKeys(diagnostics, fallbackEditedKey);
  const schemaByKey = new Map<string, ParameterDefinition>(schema.map((d) => [d.key, d]));
  const result: AffectedFieldDescriptor[] = [];

  for (const key of primaryKeys) {
    const def = schemaByKey.get(key);
    if (!def) continue;
    result.push({
      key: def.key,
      label: def.label,
      group: def.group,
      tab: resolveInspectorTabForGroup(def.group),
      isPrimary: true,
    });
  }

  for (const key of relatedKeys) {
    const def = schemaByKey.get(key);
    if (!def) continue;
    result.push({
      key: def.key,
      label: def.label,
      group: def.group,
      tab: resolveInspectorTabForGroup(def.group),
      isPrimary: false,
    });
  }

  return result;
}

export function resolveTabsWithErrors(
  affectedFields: readonly AffectedFieldDescriptor[],
): ReadonlySet<InspectorTabSectionId> {
  const tabs = new Set<InspectorTabSectionId>();
  for (const field of affectedFields) {
    tabs.add(field.tab);
  }
  return tabs;
}
