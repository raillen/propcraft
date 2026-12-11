import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateCabinetAsset } from '../src/generators/furniture/cabinet/generate';
import { CABINET_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  CABINET_DEFAULT_PARAMETERS,
  CABINET_PRESETS,
  type CabinetParameters,
  createDefaultCabinetRecipe,
  validateCabinetSemantics,
} from '../src/model/families/furniture/cabinet';

function assertHealthyCabinet(
  params: Partial<CabinetParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateCabinetAsset> {
  const base = createDefaultCabinetRecipe(options.lod ?? 0, options.seed ?? 'cabinet-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...CABINET_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = CABINET_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid cabinet recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateCabinetAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(errors, [], `Geometry errors for cabinet: ${errors.map((e) => e.message).join('; ')}`);

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.002,
    `Expected cabinet Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    Math.abs(asset.metadata.bounds.max[1] - recipe.parameters.heightMeters) <= 0.003,
    `Expected cabinet Ymax ~ heightMeters (${recipe.parameters.heightMeters})`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'carcass'));
  for (let d = 0; d < recipe.parameters.doorCount; d += 1) {
    assert.ok(asset.parts.some((p) => p.partId === `door-${d}`), `Missing door-${d}`);
    assert.ok(asset.parts.some((p) => p.partId === `handle-${d}`), `Missing handle-${d}`);
  }
  for (let dr = 0; dr < recipe.parameters.drawerCount; dr += 1) {
    assert.ok(asset.parts.some((p) => p.partId === `drawer-${dr}`), `Missing drawer-${dr}`);
    assert.ok(asset.parts.some((p) => p.partId === `handle-drawer-${dr}`), `Missing handle-drawer-${dr}`);
  }
  for (let s = 0; s < recipe.parameters.shelfCount; s += 1) {
    assert.ok(asset.parts.some((p) => p.partId === `shelf-${s}`), `Missing shelf-${s}`);
  }

  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top'));
  for (const socketId of ['linear-left', 'linear-right', 'wall-back']) {
    assert.ok(asset.metadata.connectors.some((c) => c.id === socketId));
  }

  return asset;
}

describe('Prop Family: furniture.cabinet', () => {
  it('supports 1-4 hinged doors, 0-4 drawers, articulated door rotation, and drawer extension', () => {
    for (const doorCount of [1, 2, 3, 4]) {
      assertHealthyCabinet({
        widthMeters: Math.max(0.6, doorCount * 0.42),
        doorCount,
        drawerCount: doorCount === 2 ? 2 : 0,
        shelfCount: 2,
      });
    }

    // Closed vs articulated doors + extended drawers must cleanly shift bounds along +Z
    const closed = assertHealthyCabinet({
      doorCount: 2,
      drawerCount: 2,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
    });
    const open = assertHealthyCabinet({
      doorCount: 2,
      drawerCount: 2,
      doorAngleDegrees: 80,
      drawerExtensionRatio: 0.7,
    });
    assert.ok(
      open.metadata.bounds.max[2] > closed.metadata.bounds.max[2] + 0.15,
      'Opened doors and extended drawers should extend forward beyond closed +Z bound',
    );
    const openDoor = open.parts.find((p) => p.partId === 'door-0');
    assert.ok(openDoor?.pivot, 'Articulated door should define hinge pivot');
  });

  it('supports shaker, flat, glazed-vitrine, and louvered doors across all 5 base styles and 4 handle styles', () => {
    for (const doorStyle of ['shaker', 'flat', 'glazed-vitrine', 'louvered'] as const) {
      const asset = assertHealthyCabinet({
        widthMeters: 1.2,
        heightMeters: 1.6,
        doorCount: 2,
        drawerCount: 1,
        shelfCount: 2,
        doorStyle,
        hasCrownMolding: doorStyle === 'glazed-vitrine',
        hasMullions: true,
      });
      if (doorStyle === 'glazed-vitrine') {
        assert.ok(asset.parts.some((p) => p.partId === 'door-glass-0'));
      }
      assert.ok(asset.parts.some((p) => p.partId === 'door-hinges'));
    }

    for (const baseStyle of ['toe-kick', 'tapered-legs', 'bun-feet', 'hairpin', 'metal-frame'] as const) {
      assertHealthyCabinet({
        widthMeters: 1.4,
        heightMeters: 0.9,
        doorCount: 2,
        drawerCount: 0,
        shelfCount: 1,
        baseStyle,
      });
    }

    for (const handleStyle of ['bar', 'knob', 'cup-pull', 'edge-pull'] as const) {
      assertHealthyCabinet({
        doorCount: 2,
        drawerCount: 2,
        handleStyle,
      });
    }
  });

  it('validates and generates all 10 official cabinet presets within medium LOD0 budgets', () => {
    assert.equal(CABINET_PRESETS.length, 10);
    assert.equal(CABINET_PRESETS[0]?.id, 'base-neutral');
    for (const preset of CABINET_PRESETS) {
      const asset = assertHealthyCabinet(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount}`,
      );
    }

    const neutral = CABINET_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.doorAngleDegrees, 0);
    assert.equal(neutral.parameters.drawerExtensionRatio, 0);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects invalid panel thickness, narrow doors, short drawers, and tight shelf gaps', () => {
    const thickPanel = validateCabinetSemantics({
      ...CABINET_DEFAULT_PARAMETERS,
      widthMeters: 0.45,
      depthMeters: 0.25,
      panelThicknessMeters: 0.06,
    });
    assert.ok(thickPanel.some((d) => d.code === 'CABINET_PANEL_TOO_THICK'));

    const narrowDoors = validateCabinetSemantics({
      ...CABINET_DEFAULT_PARAMETERS,
      widthMeters: 0.5,
      doorCount: 4,
    });
    assert.ok(narrowDoors.some((d) => d.code === 'CABINET_DOOR_TOO_NARROW'));

    const shortDrawers = validateCabinetSemantics({
      ...CABINET_DEFAULT_PARAMETERS,
      heightMeters: 0.65,
      drawerCount: 4,
    });
    assert.ok(shortDrawers.some((d) => d.code === 'CABINET_DRAWER_TOO_SHORT'));

    const tightShelves = validateCabinetSemantics({
      ...CABINET_DEFAULT_PARAMETERS,
      heightMeters: 0.9,
      drawerCount: 2,
      shelfCount: 6,
    });
    assert.ok(tightShelves.some((d) => d.code === 'CABINET_SHELF_GAP_TOO_SMALL'));
  });

  it('differentiates artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyCabinet({ drawerCount: 2, shelfCount: 2 }, { style, lod: 0 });
      const lod1 = assertHealthyCabinet({ drawerCount: 2, shelfCount: 2 }, { style, lod: 1 });
      const lod2 = assertHealthyCabinet({ drawerCount: 2, shelfCount: 2 }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount >= lod2.metrics.triangleCount, `${style}: LOD1 >= LOD2`);
      assert.ok(lod0.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD0 > LOD2`);
      assert.ok(lod2.metrics.triangleCount <= 1500);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultCabinetRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = CABINET_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = CABINET_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateCabinetAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateCabinetAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['doorCount', 'drawerCount'],
      parameters: { ...baseRecipe.parameters, doorCount: 2, drawerCount: 2, widthMeters: 1.2 },
    };
    const lockedOut = CABINET_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-cabinet');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.doorCount, 2);
    assert.equal(lockedOut.parameters.drawerCount, 2);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-cabinet-${i}`;
      const outcome = CABINET_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateCabinetAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
