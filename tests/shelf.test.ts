import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateShelfAsset } from '../src/generators/furniture/shelf/generate';
import { SHELF_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultShelfRecipe,
  SHELF_DEFAULT_PARAMETERS,
  SHELF_PRESETS,
  type ShelfFrameStyle,
  type ShelfParameters,
  validateShelfSemantics,
} from '../src/model/families/furniture/shelf';

function assertHealthyShelf(
  params: Partial<ShelfParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateShelfAsset> {
  const base = createDefaultShelfRecipe(options.lod ?? 0, options.seed ?? 'shelf-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...SHELF_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = SHELF_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid shelf recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateShelfAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(errors, [], `Geometry errors for shelf: ${errors.map((e) => e.message).join('; ')}`);

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.002,
    `Expected shelf Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    Math.abs(asset.metadata.bounds.max[1] - recipe.parameters.heightMeters) <= 0.003,
    `Expected shelf Ymax (${asset.metadata.bounds.max[1]}) ~ heightMeters (${recipe.parameters.heightMeters})`,
  );

  // Verify every shelf level and top support surface
  for (let i = 0; i < recipe.parameters.shelfCount; i += 1) {
    assert.ok(
      asset.parts.some((part) => part.partId === `shelf-${i}`),
      `Missing shelf part shelf-${i}`,
    );
  }
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top'));
  for (let i = 0; i < recipe.parameters.shelfCount - 1; i += 1) {
    for (let c = 0; c < recipe.parameters.columnCount; c += 1) {
      assert.ok(
        asset.metadata.supportSurfaces.some((s) => s.id === `shelf-${i}-column-${c}`),
        `Missing niche support surface shelf-${i}-column-${c}`,
      );
    }
  }

  for (const socketId of ['linear-left', 'linear-right', 'wall-back']) {
    assert.ok(
      asset.metadata.connectors.some((c) => c.id === socketId),
      `Shelf must expose connector ${socketId}`,
    );
  }

  return asset;
}

describe('Prop Family: furniture.shelf', () => {
  it('supports panel and industrial frame styles, 1-4 columns, and open vs backed variants', () => {
    const styles: readonly ShelfFrameStyle[] = ['panel', 'industrial'];
    for (const frameStyle of styles) {
      for (const columnCount of [1, 2, 3]) {
        for (const hasBackPanel of [true, false]) {
          const asset = assertHealthyShelf({
            frameStyle,
            columnCount,
            widthMeters: 0.5 * columnCount + 0.3,
            shelfCount: 4,
            hasBackPanel,
            baseClearanceMeters: 0.06,
          });
          if (hasBackPanel) {
            assert.ok(asset.parts.some((p) => p.partId === 'backing'));
          } else {
            assert.ok(!asset.parts.some((p) => p.partId === 'backing'));
          }
          if (frameStyle === 'panel' && columnCount > 1) {
            assert.ok(asset.parts.some((p) => p.partId === 'divider-1'));
          }
          if (frameStyle === 'industrial') {
            assert.ok(asset.parts.some((p) => p.partId === 'industrial-frame'));
          }
        }
      }
    }
  });

  it('validates and generates all 7 official shelf presets within medium LOD0 triangle budgets', () => {
    assert.equal(SHELF_PRESETS.length, 8);
    assert.equal(SHELF_PRESETS[0]?.id, 'base-neutral');
    for (const preset of SHELF_PRESETS) {
      const asset = assertHealthyShelf(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount}`,
      );
    }

    const neutral = SHELF_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
    assert.equal(neutral.parameters.hasBackPanel, false);
  });

  it('rejects semantically invalid shelf configurations with didactic Portuguese hints and relatedPaths', () => {
    const clearanceHigh = validateShelfSemantics({
      ...SHELF_DEFAULT_PARAMETERS,
      heightMeters: 0.5,
      baseClearanceMeters: 0.25,
    });
    const d1 = clearanceHigh.find((d) => d.code === 'SHELF_CLEARANCE_TOO_HIGH');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.heightMeters'));

    const gapSmall = validateShelfSemantics({
      ...SHELF_DEFAULT_PARAMETERS,
      heightMeters: 0.65,
      shelfCount: 8,
      baseClearanceMeters: 0.1,
    });
    assert.ok(gapSmall.some((d) => d.code === 'SHELF_GAP_TOO_SMALL'));

    const narrowNiche = validateShelfSemantics({
      ...SHELF_DEFAULT_PARAMETERS,
      widthMeters: 0.4,
      columnCount: 4,
      panelThicknessMeters: 0.04,
    });
    assert.ok(narrowNiche.some((d) => d.code === 'SHELF_NICHE_TOO_NARROW'));
  });

  it('differentiates artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyShelf({ frameStyle: 'industrial', columnCount: 2, widthMeters: 1.5, hasBackPanel: false }, { style, lod: 0 });
      const lod1 = assertHealthyShelf({ frameStyle: 'industrial', columnCount: 2, widthMeters: 1.5, hasBackPanel: false }, { style, lod: 1 });
      const lod2 = assertHealthyShelf({ frameStyle: 'industrial', columnCount: 2, widthMeters: 1.5, hasBackPanel: false }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount >= lod2.metrics.triangleCount, `${style}: LOD1 >= LOD2`);
      assert.ok(lod0.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD0 > LOD2`);
      assert.ok(lod2.metrics.triangleCount <= 1200, `LOD2 shelf tris (${lod2.metrics.triangleCount}) should stay compact`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultShelfRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = SHELF_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = SHELF_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateShelfAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateShelfAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['frameStyle', 'columnCount'],
      parameters: { ...baseRecipe.parameters, frameStyle: 'industrial' as const, columnCount: 2, widthMeters: 1.4 },
    };
    const lockedOut = SHELF_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-shelf');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.frameStyle, 'industrial');
    assert.equal(lockedOut.parameters.columnCount, 2);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-shelf-${i}`;
      const outcome = SHELF_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateShelfAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
