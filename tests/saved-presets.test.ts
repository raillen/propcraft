import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { MONITOR_GENERATOR_ID } from '../src/model/families/electronics/monitor';
import { TABLE_GENERATOR_ID } from '../src/model/families/furniture/table';
import {
  buildSavedUserPreset,
  createSavedPresetSlug,
  extractMonitorSetupSummary,
  parseSavedPresetJsonPayload,
  serializeSavedPresetCollectionToJson,
  serializeSavedPresetToJson,
  validateSavedPresetName,
  type SavedUserPreset,
} from '../src/model/saved-presets';

describe('Saved Presets & Toggle-able 3D Preview Pane', () => {
  it('validates preset names with didactic Portuguese diagnostics and generates unique slugs', () => {
    const empty = validateSavedPresetName('   ');
    assert.equal(empty.ok, false);
    assert.equal(empty.diagnostics[0]?.code, 'PRESET_NAME_REQUIRED');
    assert.ok((empty.diagnostics[0]?.hint?.length ?? 0) > 10);

    const tooLong = validateSavedPresetName('A'.repeat(80));
    assert.equal(tooLong.ok, false);
    assert.equal(tooLong.diagnostics[0]?.code, 'PRESET_NAME_TOO_LONG');

    const valid = validateSavedPresetName('  Setup Triplo Braço a Gás  ');
    assert.equal(valid.ok, true);
    assert.equal(valid.value, 'Setup Triplo Braço a Gás');

    const existing = new Set<string>(['user-setup-triplo-braco-a-gas']);
    const slug2 = createSavedPresetSlug(valid.value, existing);
    assert.equal(slug2, 'user-setup-triplo-braco-a-gas-2');
  });

  it('serializes monitor arm and multi-display configuration into structured JSON and parses single & collection payloads', () => {
    const agent = createStudioAgent();
    const createRes = agent.registry.dispatch('recipe.create', {
      familyId: MONITOR_GENERATOR_ID,
      seed: 'triple-arm-save-test',
    });
    assert.equal(createRes.ok, true);

    const patchRes = agent.registry.dispatch('recipe.patch', {
      parameters: {
        displayType: 'ultra-thin',
        diagonalInches: 27,
        aspectRatio: '16:9',
        standStyle: 'ergonomic-arm',
        standHeightMeters: 0.16,
        armModel: 'gas-spring',
        monitorCount: 3,
        orientation: 'landscape',
        monitor1YawDegrees: 4,
        monitor2Orientation: 'portrait',
        monitor2HeightOffsetMeters: 0.02,
        monitor2GapMeters: 0.03,
        monitor2YawDegrees: -22,
        monitor3Orientation: 'landscape',
        monitor3HeightOffsetMeters: -0.02,
        monitor3GapMeters: 0.04,
        monitor3YawDegrees: 18,
      },
    });
    assert.equal(patchRes.ok, true);

    const recipe = agent.getSnapshot().recipe;
    const summary = extractMonitorSetupSummary(recipe);
    assert.ok(summary);
    assert.equal(summary.displayType, 'ultra-thin');
    assert.equal(summary.diagonalInches, 27);
    assert.equal(summary.standStyle, 'ergonomic-arm');
    assert.equal(summary.standHeightMeters, 0.16);
    assert.equal(summary.armModel, 'gas-spring');
    assert.equal(summary.monitorCount, 3);
    assert.equal(summary.screens.length, 3);
    assert.deepEqual(summary.screens[0], {
      index: 1,
      orientation: 'landscape',
      heightOffsetMeters: 0,
      yawDegrees: 4,
    });
    assert.deepEqual(summary.screens[1], {
      index: 2,
      orientation: 'portrait',
      heightOffsetMeters: 0.02,
      gapMeters: 0.03,
      yawDegrees: -22,
    });
    assert.deepEqual(summary.screens[2], {
      index: 3,
      orientation: 'landscape',
      heightOffsetMeters: -0.02,
      gapMeters: 0.04,
      yawDegrees: 18,
    });

    const preset = buildSavedUserPreset({
      name: 'Setup Triplo Dev',
      description: '3 telas em braço a gás com lateral vertical',
      recipe,
      savedAt: '2026-12-01T12:00:00.000Z',
    });

    const singleJson = serializeSavedPresetToJson(preset);
    const parsedSingle = parseSavedPresetJsonPayload(singleJson);
    assert.equal(parsedSingle.ok, true);
    assert.equal(parsedSingle.entries.length, 1);

    const collectionJson = serializeSavedPresetCollectionToJson([preset]);
    const parsedCollection = parseSavedPresetJsonPayload(collectionJson);
    assert.equal(parsedCollection.ok, true);
    assert.equal(parsedCollection.entries.length, 1);

    // Invalid JSON error paths
    assert.equal(parseSavedPresetJsonPayload('{ bad json').ok, false);
    assert.equal(parseSavedPresetJsonPayload('{"hello":"world"}').ok, false);
    assert.equal(parseSavedPresetJsonPayload('{"presets":[]}').ok, false);
  });

  it('executes preset.save, listSaved, loadSaved, exportSavedJson, importSavedJson, and deleteSaved headlessly', () => {
    const agent = createStudioAgent();

    // Configure a 3-monitor articulated arm setup
    assert.equal(
      agent.registry.dispatch('preset.apply', {
        familyId: MONITOR_GENERATOR_ID,
        presetId: 'triple-cockpit-arm',
      }).ok,
      true,
    );
    assert.equal(
      agent.registry.dispatch('recipe.patch', {
        parameters: {
          armModel: 'gas-spring',
          monitor2Orientation: 'portrait',
          monitor2YawDegrees: 25,
        },
      }).ok,
      true,
    );

    // Error path: empty name rejected with didactic diagnostic
    const badSave = agent.registry.dispatch('preset.save', { name: '' });
    assert.equal(badSave.ok, false);
    assert.equal(badSave.diagnostics[0]?.code, 'PRESET_NAME_REQUIRED');

    // Save preset
    const saveRes = agent.registry.dispatch<{
      readonly preset: SavedUserPreset;
      readonly json: string;
    }>('preset.save', {
      name: 'Cockpit Triplo a Gás',
      description: 'Monitor direito vertical em 25°',
      savedAt: '2026-12-01T12:00:00.000Z',
    });
    assert.equal(saveRes.ok, true);
    assert.ok(saveRes.data);
    const savedId = saveRes.data.preset.id;
    assert.equal(saveRes.data.preset.monitorSummary?.armModel, 'gas-spring');
    assert.equal(saveRes.data.preset.monitorSummary?.monitorCount, 3);
    assert.equal(agent.getSnapshot().savedPresets.length, 1);
    assert.equal(agent.getSnapshot().activeSavedPresetId, savedId);

    // List saved presets (all and filtered)
    const listMonitor = agent.registry.dispatch<{ readonly presets: readonly SavedUserPreset[] }>(
      'preset.listSaved',
      { familyId: MONITOR_GENERATOR_ID },
    );
    assert.equal(listMonitor.ok, true);
    assert.equal(listMonitor.data?.presets.length, 1);

    const listBadFam = agent.registry.dispatch('preset.listSaved', { familyId: 'unknown.family' });
    assert.equal(listBadFam.ok, false);

    // Switch completely away to Table family
    assert.equal(
      agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID }).ok,
      true,
    );
    assert.equal(agent.getSnapshot().activeFamilyId, TABLE_GENERATOR_ID);
    assert.equal(agent.getSnapshot().activeSavedPresetId, null);

    // Reload saved monitor preset from another family
    const loadRes = agent.registry.dispatch('preset.loadSaved', { presetId: savedId });
    assert.equal(loadRes.ok, true);
    const reloadedSnap = agent.getSnapshot();
    assert.equal(reloadedSnap.activeFamilyId, MONITOR_GENERATOR_ID);
    assert.equal(reloadedSnap.activeSavedPresetId, savedId);
    assert.equal(reloadedSnap.recipe.parameters['armModel'], 'gas-spring');
    assert.equal(reloadedSnap.recipe.parameters['monitorCount'], 3);
    assert.equal(reloadedSnap.recipe.parameters['monitor2Orientation'], 'portrait');
    assert.equal(reloadedSnap.recipe.parameters['monitor2YawDegrees'], 25);

    // Export saved preset JSON and import into a fresh agent instance
    const exportRes = agent.registry.dispatch<{ readonly json: string; readonly count: number }>(
      'preset.exportSavedJson',
      { presetId: savedId },
    );
    assert.equal(exportRes.ok, true);
    assert.equal(exportRes.data?.count, 1);

    const freshAgent = createStudioAgent();
    const importRes = freshAgent.registry.dispatch<{
      readonly importedPresets: readonly SavedUserPreset[];
    }>('preset.importSavedJson', {
      json: exportRes.data?.json ?? '',
      loadFirst: true,
    });
    assert.equal(importRes.ok, true);
    assert.equal(importRes.data?.importedPresets.length, 1);
    assert.equal(freshAgent.getSnapshot().activeFamilyId, MONITOR_GENERATOR_ID);
    assert.equal(freshAgent.getSnapshot().recipe.parameters['armModel'], 'gas-spring');

    // Error paths for load/delete/import
    assert.equal(agent.registry.dispatch('preset.loadSaved', { presetId: 'missing-id' }).ok, false);
    assert.equal(agent.registry.dispatch('preset.deleteSaved', { presetId: 'missing-id' }).ok, false);
    assert.equal(agent.registry.dispatch('preset.importSavedJson', { json: '{broken' }).ok, false);

    // Delete saved preset
    const delRes = agent.registry.dispatch<{ readonly remainingCount: number }>(
      'preset.deleteSaved',
      { presetId: savedId },
    );
    assert.equal(delRes.ok, true);
    assert.equal(delRes.data?.remainingCount, 0);
    assert.equal(agent.getSnapshot().savedPresets.length, 0);
  });

  it('toggles the 3D viewport preview pane visibility state via session.setViewport', () => {
    const agent = createStudioAgent();
    assert.equal(agent.getSnapshot().viewport.showPreviewPane, true);

    const hideRes = agent.registry.dispatch('session.setViewport', {
      viewport: { showPreviewPane: false },
    });
    assert.equal(hideRes.ok, true);
    assert.equal(agent.getSnapshot().viewport.showPreviewPane, false);

    const showRes = agent.registry.dispatch('session.setViewport', {
      viewport: { showPreviewPane: true },
    });
    assert.equal(showRes.ok, true);
    assert.equal(agent.getSnapshot().viewport.showPreviewPane, true);
  });
});
