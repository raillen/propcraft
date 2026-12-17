import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import type { AssetExportOutput } from '../src/agent/protocol';
import { MAX_RECIPE_BYTES } from '../src/app-version';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { exportAssetToObj } from '../src/export/asset-obj';
import { exportAssetToPresentationHtml } from '../src/export/asset-presentation';
import { parseRecipeJsonText, serializeRecipeToJson } from '../src/export/serialize';
import { BLENDER_GENERATOR_ID } from '../src/model/families/appliances/blender';
import { MICROWAVE_GENERATOR_ID } from '../src/model/families/appliances/microwave';
import { REFRIGERATOR_GENERATOR_ID } from '../src/model/families/appliances/refrigerator';
import { STOVE_GENERATOR_ID } from '../src/model/families/appliances/stove';
import { TOASTER_GENERATOR_ID } from '../src/model/families/appliances/toaster';
import { WASHING_MACHINE_GENERATOR_ID } from '../src/model/families/appliances/washing-machine';
import { BARREL_GENERATOR_ID } from '../src/model/families/containers/barrel';
import { BOTTLE_GENERATOR_ID } from '../src/model/families/containers/bottle';
import { CRATE_GENERATOR_ID } from '../src/model/families/containers/crate';
import { DESKTOP_COMPUTER_GENERATOR_ID } from '../src/model/families/electronics/desktop-computer';
import { GAME_CONSOLE_GENERATOR_ID } from '../src/model/families/electronics/game-console';
import { KEYBOARD_GENERATOR_ID } from '../src/model/families/electronics/keyboard';
import { LAPTOP_GENERATOR_ID } from '../src/model/families/electronics/laptop';
import { MONITOR_GENERATOR_ID } from '../src/model/families/electronics/monitor';
import { MOUSE_GENERATOR_ID } from '../src/model/families/electronics/mouse';
import { RADIO_GENERATOR_ID } from '../src/model/families/electronics/radio';
import { REMOTE_CONTROL_GENERATOR_ID } from '../src/model/families/electronics/remote-control';
import { SPEAKER_GENERATOR_ID } from '../src/model/families/electronics/speaker';
import { SMARTPHONE_GENERATOR_ID } from '../src/model/families/electronics/smartphone';
import { TABLET_GENERATOR_ID } from '../src/model/families/electronics/tablet';
import { ROUTER_GENERATOR_ID } from '../src/model/families/electronics/router';
import { TELEVISION_GENERATOR_ID } from '../src/model/families/electronics/television';
import { ARMCHAIR_GENERATOR_ID } from '../src/model/families/furniture/armchair';
import { BED_GENERATOR_ID } from '../src/model/families/furniture/bed';
import { CABINET_GENERATOR_ID } from '../src/model/families/furniture/cabinet';
import { CHAIR_GENERATOR_ID } from '../src/model/families/furniture/chair';
import { COUNTER_GENERATOR_ID } from '../src/model/families/furniture/counter';
import { DESK_GENERATOR_ID } from '../src/model/families/furniture/desk';
import { DRESSER_GENERATOR_ID } from '../src/model/families/furniture/dresser';
import { OTTOMAN_GENERATOR_ID } from '../src/model/families/furniture/ottoman';
import { NIGHTSTAND_GENERATOR_ID } from '../src/model/families/furniture/nightstand';
import { SHELF_GENERATOR_ID } from '../src/model/families/furniture/shelf';
import { SOFA_GENERATOR_ID } from '../src/model/families/furniture/sofa';
import { STOOL_GENERATOR_ID } from '../src/model/families/furniture/stool';
import { TABLE_GENERATOR_ID } from '../src/model/families/furniture/table';
import { WARDROBE_RACK_GENERATOR_ID } from '../src/model/families/furniture/wardrobe-rack';
import { DESK_LAMP_GENERATOR_ID } from '../src/model/families/lighting-decor/desk-lamp';
import { FLOOR_LAMP_GENERATOR_ID } from '../src/model/families/lighting-decor/floor-lamp';
import { PARK_BENCH_GENERATOR_ID } from '../src/model/families/street/park-bench';
import { STREET_BIN_GENERATOR_ID } from '../src/model/families/street/street-bin';
import { STREET_LIGHT_GENERATOR_ID } from '../src/model/families/street/street-light';

describe('Exporters & Round-Trip Validation', () => {
  it('exports valid GLB 2.0 binary with preserved meshes, materials, triangle counts, and metadata for all 41 implemented prop families', () => {
    const agent = createStudioAgent();

    for (const familyId of [
      TABLE_GENERATOR_ID,
      BARREL_GENERATOR_ID,
      CHAIR_GENERATOR_ID,
      CRATE_GENERATOR_ID,
      BOTTLE_GENERATOR_ID,
      SHELF_GENERATOR_ID,
      CABINET_GENERATOR_ID,
      PARK_BENCH_GENERATOR_ID,
      STREET_BIN_GENERATOR_ID,
      STREET_LIGHT_GENERATOR_ID,
      REFRIGERATOR_GENERATOR_ID,
      MONITOR_GENERATOR_ID,
      SOFA_GENERATOR_ID,
      DESK_LAMP_GENERATOR_ID,
      STOVE_GENERATOR_ID,
      BED_GENERATOR_ID,
      DESK_GENERATOR_ID,
      FLOOR_LAMP_GENERATOR_ID,
      STOOL_GENERATOR_ID,
      ARMCHAIR_GENERATOR_ID,
      NIGHTSTAND_GENERATOR_ID,
      DRESSER_GENERATOR_ID,
      OTTOMAN_GENERATOR_ID,
      COUNTER_GENERATOR_ID,
      WARDROBE_RACK_GENERATOR_ID,
      TELEVISION_GENERATOR_ID,
      LAPTOP_GENERATOR_ID,
      DESKTOP_COMPUTER_GENERATOR_ID,
      RADIO_GENERATOR_ID,
      KEYBOARD_GENERATOR_ID,
      MOUSE_GENERATOR_ID,
      SPEAKER_GENERATOR_ID,
      SMARTPHONE_GENERATOR_ID,
      TABLET_GENERATOR_ID,
      ROUTER_GENERATOR_ID,
      GAME_CONSOLE_GENERATOR_ID,
      REMOTE_CONTROL_GENERATOR_ID,
      MICROWAVE_GENERATOR_ID,
      WASHING_MACHINE_GENERATOR_ID,
      TOASTER_GENERATOR_ID,
      BLENDER_GENERATOR_ID,
    ]) {
      assert.equal(agent.registry.dispatch('recipe.create', { familyId, lod: 0 }).ok, true);
      const snap = agent.getSnapshot();
      const glbExport = agent.registry.dispatch<AssetExportOutput>('asset.export', { format: 'glb' });
      assert.equal(glbExport.ok, true);
      assert.ok(glbExport.data?.content instanceof Uint8Array);

      const summary = parseAndValidateGlb(glbExport.data.content);
      assert.equal(summary.isValid, true, summary.error);
      assert.equal(summary.version, 2);
      assert.equal(summary.generatorId, familyId);
      assert.equal(summary.meshCount, snap.lastValidResult.parts.length);
      assert.equal(summary.totalTriangles, snap.lastValidResult.metrics.triangleCount);
      assert.equal(summary.totalVertices, snap.lastValidResult.metrics.vertexCount);
      assert.ok(summary.materialCount >= 1);
    }

    // Corrupt GLB must fail validator cleanly
    const corrupt = parseAndValidateGlb(new Uint8Array([1, 2, 3, 4]));
    assert.equal(corrupt.isValid, false);
  });

  it('exports valid Wavefront OBJ + MTL companion files with documented losses', () => {
    const agent = createStudioAgent();
    const asset = agent.getSnapshot().lastValidResult;
    const bundle = exportAssetToObj(asset, 'test-table');

    assert.ok(bundle.obj.includes('mtllib test-table.mtl'));
    assert.ok(bundle.obj.includes('o tabletop'));
    assert.ok(bundle.obj.includes('\nf '));
    assert.ok(bundle.mtl.includes('newmtl '));
    assert.ok(bundle.mtl.includes('Kd '));
    assert.ok(bundle.documentedLosses.length >= 2);
  });

  it('round-trips JSON recipe export -> import deterministically and rejects malformed or oversized payloads', () => {
    const agent = createStudioAgent();
    assert.equal(
      agent.registry.dispatch('preset.apply', { familyId: BARREL_GENERATOR_ID, presetId: 'aged-weathered' }).ok,
      true,
    );
    const original = agent.getSnapshot().lastValidResult;
    const jsonText = serializeRecipeToJson(original.recipe);

    // Import into a brand new agent session (starting on Table)
    const freshAgent = createStudioAgent();
    const imported = freshAgent.registry.dispatch('recipe.import', { json: jsonText });
    assert.equal(imported.ok, true);

    const replayed = freshAgent.getSnapshot().lastValidResult;
    assert.equal(replayed.recipe.generatorId, BARREL_GENERATOR_ID);
    assert.equal(replayed.metrics.triangleCount, original.metrics.triangleCount);
    assert.deepEqual(replayed.metadata.bounds, original.metadata.bounds);

    // Oversized JSON rejection
    const oversized = ' '.repeat(MAX_RECIPE_BYTES + 16);
    const tooLarge = parseRecipeJsonText(oversized);
    assert.equal(tooLarge.ok, false);
    assert.equal(tooLarge.diagnostics[0]?.code, 'IMPORT_PAYLOAD_TOO_LARGE');

    // Invalid schema version rejection
    const badSchema = freshAgent.registry.dispatch('recipe.import', {
      json: JSON.stringify({ ...original.recipe, schemaVersion: 999 }),
    });
    assert.equal(badSchema.ok, false);
  });

  it('generates zero-CDN autonomous HTML presentation with HTML/script escaping', () => {
    const agent = createStudioAgent();
    assert.equal(
      agent.registry.dispatch('recipe.patch', { seed: 'xss-<script>alert(1)</script>' }).ok,
      true,
    );
    const asset = agent.getSnapshot().lastValidResult;
    const html = exportAssetToPresentationHtml(asset);

    assert.ok(html.startsWith('<!doctype html>'));
    assert.ok(!html.includes('https://cdn'), 'Autonomous HTML must not depend on external CDNs');
    assert.ok(!html.includes('xss-<script>alert(1)</script>'), 'User seed must be HTML/script escaped');
    assert.ok(html.includes('&lt;script&gt;'), 'Seed in header should be HTML escaped');

    // Also validate direct GLB export helper works identically
    const directGlb = exportAssetToGlb(asset);
    assert.equal(parseAndValidateGlb(directGlb).isValid, true);
  });

  it('executes thin stdio agent bridge (scripts/mcp-bridge.ts) cleanly', () => {
    const input = [
      JSON.stringify({ id: '1', command: 'catalog.list', input: {} }),
      JSON.stringify({ id: '2', command: 'asset.getMetrics', input: {} }),
      JSON.stringify({ id: '3', command: 'unknown.cmd', input: {} }),
    ].join('\n');

    const proc = spawnSync(
      process.execPath,
      ['--import', 'tsx', 'scripts/mcp-bridge.ts'],
      { input, encoding: 'utf8', timeout: 15000 },
    );

    assert.equal(proc.status, 0, `Bridge exited with ${proc.status}: ${proc.stderr}`);
    const lines = proc.stdout.trim().split('\n').filter(Boolean);
    assert.equal(lines.length, 3);

    const r1 = JSON.parse(lines[0] ?? '{}') as { id?: string; result?: { ok?: boolean } };
    const r2 = JSON.parse(lines[1] ?? '{}') as { id?: string; result?: { ok?: boolean } };
    const r3 = JSON.parse(lines[2] ?? '{}') as { id?: string; result?: { ok?: boolean } };
    assert.equal(r1.id, '1');
    assert.equal(r1.result?.ok, true);
    assert.equal(r2.id, '2');
    assert.equal(r2.result?.ok, true);
    assert.equal(r3.id, '3');
    assert.equal(r3.result?.ok, false);
  });
});
