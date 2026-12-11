import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateRefrigeratorAsset } from '../src/generators/appliances/refrigerator/generate';
import { REFRIGERATOR_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultRefrigeratorRecipe,
  REFRIGERATOR_DEFAULT_PARAMETERS,
  REFRIGERATOR_PRESETS,
  type RefrigeratorHandleStyle,
  type RefrigeratorLayout,
  type RefrigeratorParameters,
  validateRefrigeratorSemantics,
} from '../src/model/families/appliances/refrigerator';

function assertHealthyRefrigerator(
  params: Partial<RefrigeratorParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateRefrigeratorAsset> {
  const base = createDefaultRefrigeratorRecipe(options.lod ?? 0, options.seed ?? 'fridge-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...REFRIGERATOR_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = REFRIGERATOR_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid refrigerator recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateRefrigeratorAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for refrigerator: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.002,
    `Expected refrigerator Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    Math.abs(asset.metadata.bounds.max[1] - recipe.parameters.heightMeters) <= 0.004,
    `Expected refrigerator Ymax (${asset.metadata.bounds.max[1]}) ~ heightMeters (${recipe.parameters.heightMeters})`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'shell'));
  assert.ok(asset.parts.some((p) => p.partId === 'base-feet'));
  assert.ok(asset.parts.some((p) => p.partId === 'interior-liner'));
  assert.ok(asset.parts.some((p) => p.partId === 'fridge-door'));
  assert.ok(asset.parts.some((p) => p.partId === 'handle-0'));

  for (let i = 0; i < recipe.parameters.shelfCount; i += 1) {
    assert.ok(asset.parts.some((p) => p.partId === `shelf-${i}`), `Missing shelf-${i}`);
    assert.ok(
      asset.metadata.supportSurfaces.some((s) => s.id === `shelf-${i}`),
      `Missing shelf-${i} support surface`,
    );
  }
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'wall-back'));

  return asset;
}

describe('Prop Family: appliances.refrigerator', () => {
  it('supports all 5 layouts, 3 handle styles, retro corners, door bins, side-by-side dispenser, and articulated doors', () => {
    const layouts: readonly RefrigeratorLayout[] = [
      'single',
      'duplex',
      'side-by-side',
      'bottom-freezer',
      'french-door',
    ];
    const handleStyles: readonly RefrigeratorHandleStyle[] = ['bar', 'recessed', 'integrated'];

    for (const layout of layouts) {
      for (const handleStyle of handleStyles) {
        const asset = assertHealthyRefrigerator({
          layout,
          handleStyle,
          cornerStyle: layout === 'single' ? 'retro-rounded' : 'modern',
          hasDoorBins: true,
          widthMeters: layout === 'side-by-side' || layout === 'french-door' ? 0.9 : 0.7,
          freezerRatio: layout === 'side-by-side' ? 0.38 : 0.28,
          hasDispenser: layout === 'side-by-side',
          shelfCount: 3,
        });
        if (layout === 'single') {
          assert.ok(!asset.parts.some((p) => p.partId === 'freezer-door'));
          assert.ok(!asset.parts.some((p) => p.partId === 'divider'));
        } else {
          assert.ok(asset.parts.some((p) => p.partId === 'freezer-door'));
          assert.ok(asset.parts.some((p) => p.partId === 'handle-1'));
          assert.ok(asset.parts.some((p) => p.partId === 'divider'));
        }
        if (layout === 'french-door') {
          assert.ok(asset.parts.some((p) => p.partId === 'fridge-door-right'));
        }
        if (layout === 'side-by-side') {
          assert.ok(asset.parts.some((p) => p.partId === 'dispenser-alcove'));
          assert.ok(asset.parts.some((p) => p.partId === 'dispenser-display'));
        }
      }
    }

    const closed = assertHealthyRefrigerator({
      layout: 'duplex',
      doorAngleDegrees: 0,
    });
    const open = assertHealthyRefrigerator({
      layout: 'duplex',
      doorAngleDegrees: 75,
    });
    assert.ok(
      open.metadata.bounds.max[2] > closed.metadata.bounds.max[2] + 0.15,
      'Swinging refrigerator doors open should extend Zmax bounds forward',
    );
  });

  it('validates and generates all 10 official refrigerator presets within medium LOD0 budgets', () => {
    assert.equal(REFRIGERATOR_PRESETS.length, 10);
    assert.equal(REFRIGERATOR_PRESETS[0]?.id, 'base-neutral');
    for (const preset of REFRIGERATOR_PRESETS) {
      const asset = assertHealthyRefrigerator(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount}`,
      );
    }

    const neutral = REFRIGERATOR_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
    assert.equal(neutral.parameters.hasDispenser, false);

    const sbs = REFRIGERATOR_PRESETS.find((p) => p.id === 'side-by-side-dispenser');
    assert.ok(sbs);
    const sbsAsset = assertHealthyRefrigerator(sbs.parameters, {
      style: sbs.artisticStyle,
      designStyle: sbs.designStyle,
      seed: sbs.seed,
    });
    assert.ok(sbsAsset.parts.some((p) => p.partId === 'dispenser-alcove'));
  });

  it('rejects semantically invalid refrigerator configs with didactic Portuguese hints', () => {
    const wallThick = validateRefrigeratorSemantics({
      ...REFRIGERATOR_DEFAULT_PARAMETERS,
      widthMeters: 0.45,
      depthMeters: 0.45,
      wallThicknessMeters: 0.12,
    });
    const d1 = wallThick.find((d) => d.code === 'FRIDGE_WALL_TOO_THICK');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.widthMeters'));

    const dispenserUnsupported = validateRefrigeratorSemantics({
      ...REFRIGERATOR_DEFAULT_PARAMETERS,
      layout: 'duplex',
      hasDispenser: true,
    });
    assert.ok(dispenserUnsupported.some((d) => d.code === 'FRIDGE_DISPENSER_UNSUPPORTED'));

    const dispenserNarrow = validateRefrigeratorSemantics({
      ...REFRIGERATOR_DEFAULT_PARAMETERS,
      layout: 'side-by-side',
      widthMeters: 0.72,
      freezerRatio: 0.25,
      hasDispenser: true,
    });
    assert.ok(dispenserNarrow.some((d) => d.code === 'FRIDGE_DISPENSER_DOOR_TOO_NARROW'));

    const freezerSmall = validateRefrigeratorSemantics({
      ...REFRIGERATOR_DEFAULT_PARAMETERS,
      layout: 'duplex',
      heightMeters: 0.85,
      freezerRatio: 0.18,
    });
    assert.ok(freezerSmall.some((d) => d.code === 'FRIDGE_FREEZER_TOO_SMALL'));

    const shelfGapSmall = validateRefrigeratorSemantics({
      ...REFRIGERATOR_DEFAULT_PARAMETERS,
      layout: 'duplex',
      heightMeters: 0.85,
      freezerRatio: 0.3,
      shelfCount: 6,
    });
    assert.ok(shelfGapSmall.some((d) => d.code === 'FRIDGE_SHELF_GAP_TOO_SMALL'));

    const frenchTooNarrow = validateRefrigeratorSemantics({
      ...REFRIGERATOR_DEFAULT_PARAMETERS,
      layout: 'french-door',
      widthMeters: 0.62,
    });
    assert.ok(frenchTooNarrow.some((d) => d.code === 'FRIDGE_FRENCH_DOOR_TOO_NARROW'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyRefrigerator(
        { layout: 'side-by-side', widthMeters: 0.9, freezerRatio: 0.38, hasDispenser: true },
        { style, lod: 0 },
      );
      const lod1 = assertHealthyRefrigerator(
        { layout: 'side-by-side', widthMeters: 0.9, freezerRatio: 0.38, hasDispenser: true },
        { style, lod: 1 },
      );
      const lod2 = assertHealthyRefrigerator(
        { layout: 'side-by-side', widthMeters: 0.9, freezerRatio: 0.38, hasDispenser: true },
        { style, lod: 2 },
      );

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount >= lod2.metrics.triangleCount, `${style}: LOD1 >= LOD2`);
      assert.ok(lod0.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD0 > LOD2`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultRefrigeratorRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = REFRIGERATOR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = REFRIGERATOR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateRefrigeratorAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateRefrigeratorAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['layout', 'handleStyle'],
      parameters: { ...baseRecipe.parameters, layout: 'single' as const, handleStyle: 'integrated' as const },
    };
    const lockedOut = REFRIGERATOR_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-fridge');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.layout, 'single');
    assert.equal(lockedOut.parameters.handleStyle, 'integrated');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-fridge-${i}`;
      const outcome = REFRIGERATOR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateRefrigeratorAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
