import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateOttomanAsset } from '../src/generators/furniture/ottoman/generate';
import { OTTOMAN_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultOttomanRecipe,
  OTTOMAN_DEFAULT_PARAMETERS,
  OTTOMAN_PRESETS,
  type OttomanCushionStyle,
  type OttomanFootStyle,
  type OttomanParameters,
  type OttomanStyle,
  validateOttomanSemantics,
} from '../src/model/families/furniture/ottoman';

function assertHealthyOttoman(
  params: Partial<OttomanParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateOttomanAsset> {
  const base = createDefaultOttomanRecipe(options.lod ?? 0, options.seed ?? 'ottoman-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...OTTOMAN_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = OTTOMAN_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid ottoman recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateOttomanAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for ottoman: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected ottoman Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.3,
    `Expected ottoman Ymax >= 0.30 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'ottoman-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'ottoman-cushion'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'seat-mount'));

  return asset;
}

describe('Prop Family: furniture.ottoman', () => {
  it('supports all 4 architectures, 5 foot styles, 3 cushion tailoring styles, serving tray, tufting, piping, and an articulated chest lid', () => {
    const styles: readonly OttomanStyle[] = ['cube', 'round', 'storage-chest', 'bench-long'];
    const feet: readonly OttomanFootStyle[] = ['tapered-wood', 'bun-feet', 'metal-sled', 'plinth', 'cross-base'];
    const cushions: readonly OttomanCushionStyle[] = ['smooth', 'channel-pleated', 'biscuit-tufted'];

    for (const ottomanStyle of styles) {
      for (const footStyle of feet) {
        assertHealthyOttoman({
          ottomanStyle,
          footStyle,
          widthMeters: ottomanStyle === 'bench-long' ? 1.2 : 0.7,
          depthMeters: ottomanStyle === 'bench-long' ? 0.46 : 0.7,
          hasTufting: true,
          hasPiping: true,
        });
      }
    }

    for (const cushionStyle of cushions) {
      assertHealthyOttoman({ ottomanStyle: 'bench-long', widthMeters: 1.2, depthMeters: 0.46, cushionStyle });
    }

    const withTray = assertHealthyOttoman({ ottomanStyle: 'cube', hasServingTray: true });
    assert.ok(withTray.metadata.supportSurfaces.some((s) => s.id === 'tray-top'));

    const closedLid = assertHealthyOttoman({ ottomanStyle: 'storage-chest', widthMeters: 0.9, depthMeters: 0.5, lidOpenDegrees: 0 });
    const openLid = assertHealthyOttoman({ ottomanStyle: 'storage-chest', widthMeters: 0.9, depthMeters: 0.5, lidOpenDegrees: 80 });
    assert.ok(
      openLid.metadata.bounds.max[1] > closedLid.metadata.bounds.max[1] + 0.1,
      'Opening the storage chest lid must raise the Y bounds above the closed cushion',
    );

    const plain = assertHealthyOttoman({ hasTufting: false, hasPiping: false });
    const detailed = assertHealthyOttoman({ hasTufting: true, hasPiping: true });
    assert.ok(
      detailed.metrics.triangleCount > plain.metrics.triangleCount,
      'Tufting and piping must add geometry',
    );
  });

  it('validates and generates all 10 official ottoman presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(OTTOMAN_PRESETS.length, 10);
    assert.equal(OTTOMAN_PRESETS[0]?.id, 'base-neutral');

    for (const preset of OTTOMAN_PRESETS) {
      const asset = assertHealthyOttoman(preset.parameters, {
        style: preset.artisticStyle,
        ...(preset.designStyle ? { designStyle: preset.designStyle } : {}),
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 4000,
        `Preset ${preset.id} exceeds simple LOD0 budget (<= 4000): ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = OTTOMAN_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid ottoman configs with didactic Portuguese hints and relatedPaths', () => {
    const mismatchedRound = validateOttomanSemantics({
      ...OTTOMAN_DEFAULT_PARAMETERS,
      ottomanStyle: 'round',
      widthMeters: 0.8,
      depthMeters: 0.6,
    });
    const d1 = mismatchedRound.find((d) => d.code === 'OTTOMAN_ROUND_DEPTH_MISMATCH');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.widthMeters'));

    const tinyChest = validateOttomanSemantics({
      ...OTTOMAN_DEFAULT_PARAMETERS,
      ottomanStyle: 'storage-chest',
      widthMeters: 0.42,
      depthMeters: 0.42,
    });
    assert.ok(tinyChest.some((d) => d.code === 'OTTOMAN_CHEST_TOO_SMALL'));

    const shallow = validateOttomanSemantics({
      ...OTTOMAN_DEFAULT_PARAMETERS,
      heightMeters: 0.3,
      legHeightMeters: 0.18,
    });
    assert.ok(shallow.some((d) => d.code === 'OTTOMAN_BODY_TOO_SHALLOW'));

    const shortBench = validateOttomanSemantics({
      ...OTTOMAN_DEFAULT_PARAMETERS,
      ottomanStyle: 'bench-long',
      widthMeters: 0.7,
      depthMeters: 0.55,
    });
    assert.ok(shortBench.some((d) => d.code === 'OTTOMAN_BENCH_TOO_SHORT'));

    const openChestTray = validateOttomanSemantics({
      ...OTTOMAN_DEFAULT_PARAMETERS,
      ottomanStyle: 'storage-chest',
      widthMeters: 0.9,
      depthMeters: 0.5,
      lidOpenDegrees: 45,
      hasServingTray: true,
    });
    assert.ok(openChestTray.some((d) => d.code === 'OTTOMAN_TRAY_OPEN_LID_CONFLICT'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<OttomanParameters> = {
        ottomanStyle: 'bench-long',
        footStyle: 'cross-base',
        cushionStyle: 'biscuit-tufted',
        widthMeters: 1.2,
        depthMeters: 0.48,
        hasTufting: true,
        hasPiping: true,
        hasServingTray: true,
      };
      const lod0 = assertHealthyOttoman(params, { style, lod: 0 });
      const lod1 = assertHealthyOttoman(params, { style, lod: 1 });
      const lod2 = assertHealthyOttoman(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultOttomanRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = OTTOMAN_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = OTTOMAN_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateOttomanAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateOttomanAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['ottomanStyle', 'widthMeters'],
      parameters: {
        ...baseRecipe.parameters,
        ottomanStyle: 'round' as const,
        widthMeters: 0.8,
        depthMeters: 0.8,
      },
    };
    const lockedOut = OTTOMAN_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-ottoman');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.ottomanStyle, 'round');
    assert.equal(lockedOut.parameters.widthMeters, 0.8);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-ottoman-${i}`;
      const outcome = OTTOMAN_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateOttomanAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
