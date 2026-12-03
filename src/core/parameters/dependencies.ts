import type { Diagnostic } from '../../model/assets/contract';
import type { ParameterDefinition } from '../../model/assets/parameter-schema';

export interface TopologicalSchemaResult {
  readonly ok: boolean;
  readonly ordered: readonly ParameterDefinition[];
  readonly diagnostics: readonly Diagnostic[];
}

/**
 * Deterministically orders parameter definitions by their declared `dependencies`,
 * while validating duplicate keys/semanticIds and detecting dependency cycles.
 */
export function sortParametersTopologically(
  definitions: readonly ParameterDefinition[],
): TopologicalSchemaResult {
  const diagnostics: Diagnostic[] = [];
  const byKey = new Map<string, ParameterDefinition>();
  const indexByKey = new Map<string, number>();
  const seenSemanticIds = new Map<string, string>();

  for (let i = 0; i < definitions.length; i += 1) {
    const def = definitions[i];
    if (!def) continue;

    if (byKey.has(def.key)) {
      diagnostics.push({
        code: 'SCHEMA_DUPLICATE_KEY',
        severity: 'error',
        path: def.canonicalPath ?? `parameters.${def.key}`,
        message: `Chave de parâmetro duplicada detectada no esquema efetivo: "${def.key}".`,
        hint: 'Cada parâmetro composto deve possuir uma chave única ou prefixo de escopo (design.* / components.*).',
      });
      continue;
    }

    const semanticId = def.semanticId ?? def.key;
    const existingForSemantic = seenSemanticIds.get(semanticId);
    if (existingForSemantic !== undefined) {
      diagnostics.push({
        code: 'SCHEMA_DUPLICATE_KEY',
        severity: 'error',
        path: def.canonicalPath ?? `parameters.${def.key}`,
        relatedPaths: [`parameters.${existingForSemantic}`],
        message: `Identificador semântico duplicado "${semanticId}" entre "${existingForSemantic}" e "${def.key}".`,
        hint: 'Evite declarar dois parâmetros com o mesmo semanticId na composição de esquema.',
      });
      continue;
    }

    seenSemanticIds.set(semanticId, def.key);
    byKey.set(def.key, def);
    indexByKey.set(def.key, i);
  }

  // Build adjacency and in-degree counts
  const dependents = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const key of byKey.keys()) {
    dependents.set(key, []);
    inDegree.set(key, 0);
  }

  for (const [key, def] of byKey.entries()) {
    const deps = def.dependencies ?? [];
    const uniqueDeps = new Set<string>();
    for (const depKey of deps) {
      if (depKey === key) {
        diagnostics.push({
          code: 'SCHEMA_DEPENDENCY_CYCLE',
          severity: 'error',
          path: def.canonicalPath ?? `parameters.${key}`,
          message: `Ciclo de dependência detectado: o parâmetro "${key}" depende de si mesmo.`,
          hint: 'Remova a auto-dependência na definição do esquema de parâmetros.',
        });
        continue;
      }
      if (!byKey.has(depKey)) {
        diagnostics.push({
          code: 'SCHEMA_MISSING_DEPENDENCY',
          severity: 'warning',
          path: def.canonicalPath ?? `parameters.${key}`,
          message: `O parâmetro "${key}" declara dependência inexistente "${depKey}".`,
          hint: 'Verifique se a chave dependente existe no esquema ativo.',
        });
        continue;
      }
      if (uniqueDeps.has(depKey)) continue;
      uniqueDeps.add(depKey);

      dependents.get(depKey)?.push(key);
      inDegree.set(key, (inDegree.get(key) ?? 0) + 1);
    }
  }

  // Deterministic Kahn's algorithm preserving declaration order among zero-in-degree nodes
  const ready: string[] = [];
  for (const [key, deg] of inDegree.entries()) {
    if (deg === 0) {
      ready.push(key);
    }
  }
  ready.sort((a, b) => (indexByKey.get(a) ?? 0) - (indexByKey.get(b) ?? 0));

  const ordered: ParameterDefinition[] = [];
  while (ready.length > 0) {
    const currentKey = ready.shift();
    if (!currentKey) break;
    const def = byKey.get(currentKey);
    if (def) {
      ordered.push(def);
    }

    const nextKeys = dependents.get(currentKey) ?? [];
    for (const targetKey of nextKeys) {
      const nextDegree = (inDegree.get(targetKey) ?? 1) - 1;
      inDegree.set(targetKey, nextDegree);
      if (nextDegree === 0) {
        ready.push(targetKey);
        ready.sort((a, b) => (indexByKey.get(a) ?? 0) - (indexByKey.get(b) ?? 0));
      }
    }
  }

  if (ordered.length < byKey.size) {
    const cyclicKeys: string[] = [];
    for (const [key, deg] of inDegree.entries()) {
      if (deg > 0) {
        cyclicKeys.push(key);
      }
    }
    diagnostics.push({
      code: 'SCHEMA_DEPENDENCY_CYCLE',
      severity: 'error',
      path: `parameters.${cyclicKeys[0] ?? 'root'}`,
      relatedPaths: cyclicKeys.map((k) => `parameters.${k}`),
      message: `Ciclo de dependência detectado entre os parâmetros: ${cyclicKeys.join(' -> ')}.`,
      hint: 'Quebre o ciclo reorganizando as dependências de forma acíclica (DAG).',
    });
  }

  const ok = !diagnostics.some((diag) => diag.severity === 'error');
  return {
    ok,
    ordered,
    diagnostics,
  };
}
