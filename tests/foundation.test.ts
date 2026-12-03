import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import {
  createComponentRng,
  createMulberry32,
  deriveSubSeedInt,
  hashStringFnv1a,
} from '../src/core/random/prng';
import type { AssetResult } from '../src/model/assets/contract';
import { BARREL_GENERATOR_ID } from '../src/model/families/containers/barrel';
import { TABLE_GENERATOR_ID } from '../src/model/families/furniture/table';

describe('Foundation: Deterministic PRNG & Sub-Seeds', () => {
  it('produces identical sequences for identical seeds and isolates sub-seeds by component key', () => {
    assert.equal(hashStringFnv1a('propcraft-001'), hashStringFnv1a('propcraft-001'));
    assert.notEqual(hashStringFnv1a('propcraft-001'), hashStringFnv1a('propcraft-002'));

    const subA1 = deriveSubSeedInt('alpha', TABLE_GENERATOR_ID, 1, 'top.dimensions');
    const subA2 = deriveSubSeedInt('alpha', TABLE_GENERATOR_ID, 1, 'top.dimensions');
    const subB = deriveSubSeedInt('alpha', TABLE_GENERATOR_ID, 1, 'base.profile');
    assert.equal(subA1, subA2);
    assert.notEqual(subA1, subB);

    const rng1 = createComponentRng('alpha', TABLE_GENERATOR_ID, 1, 'top.dimensions');
    const rng2 = createComponentRng('alpha', TABLE_GENERATOR_ID, 1, 'top.dimensions');
    for (let i = 0; i < 20; i += 1) {
      assert.equal(rng1.nextFloat(), rng2.nextFloat());
    }

    const m = createMulberry32(123456);
    for (let i = 0; i < 50; i += 1) {
      const val = m.nextTriangular(0.2, 0.8, 0.5);
      assert.ok(val >= 0.2 && val <= 0.8, `Triangular sample out of bounds: ${val}`);
    }
  });
});

describe('Foundation: Headless Agent Command Registry & Session Transactions', () => {
  const expectedCommands = [
    'catalog.list',
    'family.describe',
    'design.list',
    'design.describe',
    'design.compatibility',
    'archetype.list',
    'component.list',
    'component.describe',
    'component.attach',
    'component.remove',
    'component.toggle',
    'preset.list',
    'preset.apply',
    'recipe.create',
    'recipe.validate',
    'recipe.patch',
    'recipe.switchDesign',
    'recipe.resolve',
    'recipe.migrate',
    'recipe.randomize',
    'recipe.import',
    'asset.generate',
    'asset.inspect',
    'asset.getBounds',
    'asset.getParts',
    'asset.getConnectors',
    'asset.getSupportSurfaces',
    'asset.getMetrics',
    'asset.getDiagnostics',
    'asset.export',
    'session.getState',
    'session.undo',
    'session.redo',
    'session.resetParameters',
    'session.setViewport',
  ] as const;

  it('registers all required commands with schemas and rejects unknown commands', () => {
    const agent = createStudioAgent();
    const listed = agent.registry.list().map((c) => c.name);
    for (const cmd of expectedCommands) {
      assert.ok(listed.includes(cmd), `Missing required command: ${cmd}`);
    }

    const unknown = agent.registry.dispatch('nonexistent.command', {});
    assert.equal(unknown.ok, false);
    assert.equal(unknown.diagnostics[0]?.code, 'COMMAND_NOT_FOUND');
  });

  it('handles success and error paths for catalog, family, preset, and recipe commands', () => {
    const agent = createStudioAgent();

    // catalog.list
    const cat = agent.registry.dispatch('catalog.list', {});
    assert.equal(cat.ok, true);

    // family.describe success + error
    assert.equal(agent.registry.dispatch('family.describe', { familyId: TABLE_GENERATOR_ID }).ok, true);
    assert.equal(agent.registry.dispatch('family.describe', { familyId: 'unknown.prop' }).ok, false);
    assert.equal(agent.registry.dispatch('family.describe', {}).ok, false);

    // preset.list success + error
    assert.equal(agent.registry.dispatch('preset.list', { familyId: BARREL_GENERATOR_ID }).ok, true);
    assert.equal(agent.registry.dispatch('preset.list', { familyId: 'bad.family' }).ok, false);

    // preset.apply success + error
    assert.equal(
      agent.registry.dispatch('preset.apply', { familyId: BARREL_GENERATOR_ID, presetId: 'fantasy-ornate' }).ok,
      true,
    );
    assert.equal(
      agent.registry.dispatch('preset.apply', { familyId: BARREL_GENERATOR_ID, presetId: 'no-such-preset' }).ok,
      false,
    );
    assert.equal(agent.registry.dispatch('preset.apply', {}).ok, false);

    // recipe.create success + error
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID, lod: 1 }).ok, true);
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: 'lighting.lamp' }).ok, false);
    assert.equal(agent.registry.dispatch('recipe.create', {}).ok, false);

    // recipe.validate success + error
    const currentRecipe = agent.getSnapshot().recipe;
    assert.equal(agent.registry.dispatch('recipe.validate', { recipe: currentRecipe }).ok, true);
    assert.equal(agent.registry.dispatch('recipe.validate', { recipe: 'not-an-object' }).ok, false);
    assert.equal(
      agent.registry.dispatch('recipe.validate', {
        recipe: { ...currentRecipe, artisticStyle: 'retro-ps1' },
      }).ok,
      true,
    );
    assert.equal(
      agent.registry.dispatch('recipe.validate', {
        recipe: { ...currentRecipe, artisticStyle: 'hand-painted' },
      }).ok,
      false,
    );
  });

  it('preserves last valid scene transactionally when an invalid patch or import fails', () => {
    const agent = createStudioAgent();
    const beforeSnap = agent.getSnapshot();
    const beforeTriangles = beforeSnap.lastValidResult.metrics.triangleCount;
    const beforeRevision = beforeSnap.revision;

    // Invalid patch: topThickness exceeds height
    const badPatch = agent.registry.dispatch('recipe.patch', {
      parameters: { heightMeters: 0.4, topThicknessMeters: 0.35 },
    });
    assert.equal(badPatch.ok, false);
    assert.ok(badPatch.diagnostics.some((d) => d.severity === 'error'));

    // Invalid import: malformed JSON
    const badImport = agent.registry.dispatch('recipe.import', { json: '{ broken json' });
    assert.equal(badImport.ok, false);

    // Last valid scene must remain completely intact!
    const afterSnap = agent.getSnapshot();
    assert.equal(afterSnap.revision, beforeRevision);
    assert.equal(afterSnap.lastValidResult.metrics.triangleCount, beforeTriangles);
    assert.deepEqual(afterSnap.recipe, beforeSnap.recipe);
  });

  it('respects lockedParameters during full and partial group randomization and supports undo/redo/reset', () => {
    const agent = createStudioAgent();

    // Lock topShape and widthMeters
    const lockRes = agent.registry.dispatch('recipe.patch', {
      lockedParameters: ['topShape', 'widthMeters'],
      parameters: { topShape: 'rectangle', widthMeters: 1.8 },
    });
    assert.equal(lockRes.ok, true);

    // Randomize full asset
    const randFull = agent.registry.dispatch('recipe.randomize', { seed: 'lock-test-seed-1' });
    assert.equal(randFull.ok, true);
    const snapAfterFull = agent.getSnapshot();
    assert.equal(snapAfterFull.recipe.parameters['topShape'], 'rectangle');
    assert.equal(snapAfterFull.recipe.parameters['widthMeters'], 1.8);

    // Partial randomization of materials group only must NOT alter dimensions
    const heightBeforeMatRand = snapAfterFull.recipe.parameters['heightMeters'];
    const randMat = agent.registry.dispatch('recipe.randomize', {
      seed: 'lock-test-seed-2',
      group: 'materials',
    });
    assert.equal(randMat.ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['heightMeters'], heightBeforeMatRand);

    // Undo / Redo round-trip
    const seedBeforeUndo = agent.getSnapshot().recipe.seed;
    assert.equal(agent.registry.dispatch('session.undo', {}).ok, true);
    assert.notEqual(agent.getSnapshot().recipe.seed, seedBeforeUndo);
    assert.equal(agent.registry.dispatch('session.redo', {}).ok, true);
    assert.equal(agent.getSnapshot().recipe.seed, seedBeforeUndo);

    // Reset unlocked parameters keeps locked parameters intact
    assert.equal(agent.registry.dispatch('session.resetParameters', {}).ok, true);
    assert.equal(agent.getSnapshot().recipe.parameters['widthMeters'], 1.8);

    // Undo until empty, then verify error diagnostic
    while (agent.getSnapshot().canUndo) {
      assert.equal(agent.registry.dispatch('session.undo', {}).ok, true);
    }
    assert.equal(agent.registry.dispatch('session.undo', {}).ok, false);
  });

  it('exposes headless inspection, metrics, viewport, and export commands without screenshots', () => {
    const agent = createStudioAgent();

    assert.equal(agent.registry.dispatch('asset.generate', {}).ok, true);
    const inspect = agent.registry.dispatch('asset.inspect', {});
    assert.equal(inspect.ok, true);

    const bounds = agent.registry.dispatch('asset.getBounds', {});
    assert.equal(bounds.ok, true);

    const parts = agent.registry.dispatch('asset.getParts', {});
    assert.equal(parts.ok, true);

    const connectors = agent.registry.dispatch('asset.getConnectors', {});
    assert.equal(connectors.ok, true);

    const supports = agent.registry.dispatch('asset.getSupportSurfaces', {});
    assert.equal(supports.ok, true);

    const metrics = agent.registry.dispatch('asset.getMetrics', {});
    assert.equal(metrics.ok, true);

    const diagnostics = agent.registry.dispatch('asset.getDiagnostics', {});
    assert.equal(diagnostics.ok, true);

    const state = agent.registry.dispatch('session.getState', {});
    assert.equal(state.ok, true);

    // Viewport update success + error
    assert.equal(
      agent.registry.dispatch('session.setViewport', {
        viewport: { showWireframe: true, showBounds: true, background: 'studio-light' },
      }).ok,
      true,
    );
    assert.equal(agent.getSnapshot().viewport.showWireframe, true);
    assert.equal(agent.getSnapshot().viewport.background, 'studio-light');
    assert.equal(agent.registry.dispatch('session.setViewport', {}).ok, false);

    // Export error path
    assert.equal(agent.registry.dispatch('asset.export', { format: 'fbx' }).ok, false);
    assert.equal(agent.registry.dispatch('asset.export', {}).ok, false);

    // Redo error path when stack is empty
    const freshAgent = createStudioAgent();
    assert.equal(freshAgent.registry.dispatch('session.redo', {}).ok, false);
    const res = freshAgent.registry.dispatch<AssetResult>('asset.generate', {
      recipe: freshAgent.getSnapshot().recipe,
    });
    assert.equal(res.ok, true);
    assert.ok((res.data?.metrics.triangleCount ?? 0) > 0);
  });
});
