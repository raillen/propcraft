import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { Diagnostic } from '../src/model/assets/contract';
import {
  MONITOR_PARAMETER_SCHEMA,
  createDefaultMonitorRecipe,
  validateMonitorSemantics,
} from '../src/model/families/electronics/monitor';
import {
  extractErrorParameterKeys,
  resolveAffectedFields,
  resolveInspectorTabForGroup,
  resolveTabsWithErrors,
} from '../src/ui/inspectors/error-feedback';

describe('Didactic Diagnostics & Visual Field Error Feedback', () => {
  it('extracts primary and related parameter keys without duplicates', () => {
    const diagnostics: readonly Diagnostic[] = [
      {
        code: 'MONITOR_CRT_MULTI_ARM_UNSUPPORTED',
        severity: 'error',
        path: 'parameters.monitorCount',
        relatedPaths: ['parameters.displayType', 'parameters.standStyle', 'parameters.monitorCount'],
        message: 'Monitores CRT não suportam múltiplos monitores no braço articulado.',
        hint: 'Reduza para 1 monitor ou troque para LCD.',
      },
    ];

    const map = extractErrorParameterKeys(diagnostics);
    assert.deepEqual(Array.from(map.primaryKeys), ['monitorCount']);
    assert.deepEqual(Array.from(map.relatedKeys), ['displayType', 'standStyle']);
    assert.equal(map.allKeys.size, 3);
  });

  it('falls back to the last edited parameter key when a geometry error targets parts.*', () => {
    const diagnostics: readonly Diagnostic[] = [
      {
        code: 'GEOM_WINDING_MISMATCH',
        severity: 'error',
        path: 'parts.monitor.stand',
        message: 'A peça dobrou sobre si mesma.',
        hint: 'Suavize o último ajuste.',
      },
    ];

    const map = extractErrorParameterKeys(diagnostics, 'monitorCount');
    assert.deepEqual(Array.from(map.primaryKeys), ['monitorCount']);
    assert.equal(map.relatedKeys.size, 0);
  });

  it('maps affected fields to their inspector tabs for cross-tab indicators and jump navigation', () => {
    const base = createDefaultMonitorRecipe().parameters;
    const diags = validateMonitorSemantics({
      ...base,
      displayType: 'crt',
      aspectRatio: '4:3',
      bodyDepthMeters: 0.36,
      standStyle: 'ergonomic-arm',
      monitorCount: 3,
    });

    assert.equal(diags.length, 1);
    const err = diags[0];
    assert.ok(err);
    assert.ok(err.hint && err.hint.length > 10, 'Didactic error must include an actionable hint');
    assert.ok(err.relatedPaths && err.relatedPaths.includes('parameters.displayType'));

    const affected = resolveAffectedFields(diags, MONITOR_PARAMETER_SCHEMA);
    const tabs = resolveTabsWithErrors(affected);

    assert.ok(affected.some((f) => f.key === 'monitorCount' && f.isPrimary && f.tab === 'structure'));
    assert.ok(affected.some((f) => f.key === 'displayType' && !f.isPrimary && f.tab === 'structure'));
    assert.ok(tabs.has('structure'));

    // Cross-tab conflict: aspectRatio (geometry) vs displayType (structure)
    const crossTabDiags = validateMonitorSemantics({
      ...base,
      displayType: 'crt',
      aspectRatio: '16:9',
      bodyDepthMeters: 0.36,
    });
    const crossAffected = resolveAffectedFields(crossTabDiags, MONITOR_PARAMETER_SCHEMA);
    const crossTabs = resolveTabsWithErrors(crossAffected);
    assert.ok(crossAffected.some((f) => f.key === 'aspectRatio' && f.isPrimary && f.tab === 'geometry'));
    assert.ok(crossAffected.some((f) => f.key === 'displayType' && !f.isPrimary && f.tab === 'structure'));
    assert.ok(crossTabs.has('geometry'));
    assert.ok(crossTabs.has('structure'));
    assert.equal(resolveInspectorTabForGroup('materials'), 'appearance');
  });
});
