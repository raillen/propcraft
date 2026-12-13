import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateCounterAsset } from '../src/generators/furniture/counter/generate';
import { COUNTER_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  COUNTER_DEFAULT_PARAMETERS,
  COUNTER_PRESETS,
  type CounterFrontStyle,
  type CounterParameters,
  type CounterStyle,
  createDefaultCounterRecipe,
  validateCounterSemantics,
} from '../src/model/families/furniture/counter';

function assertHealthyCounter(
  params: Partial<CounterParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateCounterAsset> {
  const base = createDefaultCounterRecipe(options.lod ?? 0, options.seed ?? 'counter-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...COUNTER_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = COUNTER_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid counter recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateCounterAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for counter: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected counter Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.78,
    `Expected counter Ymax >= 0.78 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'counter-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'counter-top'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'counter-top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'snap-left'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'snap-right'));

  return asset;
}

describe('Prop Family: furniture.counter', () => {
  it('supports all 5 counter architectures, 4 front panel styles, foot rail, rear drawer bank, sneeze guard, and L-corner geometry', () => {
    const styles: readonly CounterStyle[] = ['kitchen', 'bar', 'reception', 'l-corner', 'waterfall-island'];
    const fronts: readonly CounterFrontStyle[] = ['paneled', 'slatted', 'fluted', 'smooth'];

    for (const counterStyle of styles) {
      for (const frontStyle of fronts) {
        assertHealthyCounter({
          counterStyle,
          frontStyle,
          heightMeters: counterStyle === 'reception' ? 1.08 : 0.94,
          returnLengthMeters: 1.35,
          shelfCount: 1,
          hasFootRail: counterStyle !== 'reception',
          hasDrawerBank: counterStyle === 'waterfall-island' || counterStyle === 'bar',
          hasSneezeGuard: counterStyle === 'bar',
        });
      }
    }

    const withSneeze = assertHealthyCounter({
      counterStyle: 'bar',
      hasDrawerBank: true,
      hasSneezeGuard: true,
      shelfCount: 1,
      heightMeters: 1.02,
    });
    assert.ok(withSneeze.parts.some((p) => p.partId === 'counter-sneeze-glass'));
    assert.ok(withSneeze.metadata.supportSurfaces.some((s) => s.id === 'sneeze-shelf'));

    const straight = assertHealthyCounter({ counterStyle: 'kitchen', depthMeters: 0.65 });
    const corner = assertHealthyCounter({
      counterStyle: 'l-corner',
      depthMeters: 0.65,
      returnLengthMeters: 1.45,
    });
    assert.ok(
      corner.metadata.bounds.max[2] > straight.metadata.bounds.max[2] + 0.5,
      'L-corner counter must extend forward in +Z beyond straight counter',
    );
  });

  it('validates and generates all 10 official counter presets within medium LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(COUNTER_PRESETS.length, 10);
    assert.equal(COUNTER_PRESETS[0]?.id, 'base-neutral');

    for (const preset of COUNTER_PRESETS) {
      const asset = assertHealthyCounter(preset.parameters, {
        style: preset.artisticStyle,
        ...(preset.designStyle ? { designStyle: preset.designStyle } : {}),
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget (<= 12000): ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = COUNTER_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid counter configs with didactic Portuguese hints and relatedPaths', () => {
    const deepOverhang = validateCounterSemantics({
      ...COUNTER_DEFAULT_PARAMETERS,
      depthMeters: 0.45,
      topOverhangMeters: 0.22,
    });
    const d1 = deepOverhang.find((d) => d.code === 'COUNTER_OVERHANG_TOO_DEEP');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.depthMeters'));

    const lowReception = validateCounterSemantics({
      ...COUNTER_DEFAULT_PARAMETERS,
      counterStyle: 'reception',
      heightMeters: 0.84,
    });
    assert.ok(lowReception.some((d) => d.code === 'COUNTER_RECEPTION_TOO_LOW'));

    const shortCorner = validateCounterSemantics({
      ...COUNTER_DEFAULT_PARAMETERS,
      counterStyle: 'l-corner',
      depthMeters: 0.85,
      returnLengthMeters: 0.95,
    });
    assert.ok(shortCorner.some((d) => d.code === 'COUNTER_L_CORNER_RETURN_TOO_SHORT'));

    const crampedShelves = validateCounterSemantics({
      ...COUNTER_DEFAULT_PARAMETERS,
      counterStyle: 'reception',
      heightMeters: 1.0,
      toeKickHeightMeters: 0.15,
      topThicknessMeters: 0.07,
      shelfCount: 3,
    });
    assert.ok(crampedShelves.some((d) => d.code === 'COUNTER_SHELVES_TOO_CRAMPED'));

    const sneezeReception = validateCounterSemantics({
      ...COUNTER_DEFAULT_PARAMETERS,
      counterStyle: 'reception',
      heightMeters: 1.08,
      hasSneezeGuard: true,
    });
    assert.ok(sneezeReception.some((d) => d.code === 'COUNTER_SNEEZE_GUARD_RECEPTION_CONFLICT'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within medium budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<CounterParameters> = {
        counterStyle: 'waterfall-island',
        frontStyle: 'fluted',
        hasFootRail: true,
        hasDrawerBank: true,
        hasSneezeGuard: true,
        shelfCount: 1,
        heightMeters: 1.04,
      };
      const lod0 = assertHealthyCounter(params, { style, lod: 0 });
      const lod1 = assertHealthyCounter(params, { style, lod: 1 });
      const lod2 = assertHealthyCounter(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultCounterRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = COUNTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = COUNTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateCounterAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateCounterAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['counterStyle', 'widthMeters'],
      parameters: {
        ...baseRecipe.parameters,
        counterStyle: 'bar' as const,
        widthMeters: 2.0,
      },
    };
    const lockedOut = COUNTER_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-counter');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.counterStyle, 'bar');
    assert.equal(lockedOut.parameters.widthMeters, 2.0);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-counter-${i}`;
      const outcome = COUNTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateCounterAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
