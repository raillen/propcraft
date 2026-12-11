import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PARK_BENCH_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import { generateParkBenchAsset } from '../src/generators/street/park-bench/generate';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultParkBenchRecipe,
  PARK_BENCH_DEFAULT_PARAMETERS,
  PARK_BENCH_PRESETS,
  type ParkBenchFrameStyle,
  type ParkBenchParameters,
  validateParkBenchSemantics,
} from '../src/model/families/street/park-bench';

function assertHealthyParkBench(
  params: Partial<ParkBenchParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateParkBenchAsset> {
  const base = createDefaultParkBenchRecipe(options.lod ?? 0, options.seed ?? 'bench-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...PARK_BENCH_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = PARK_BENCH_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid park bench recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateParkBenchAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(errors, [], `Geometry errors for park bench: ${errors.map((e) => e.message).join('; ')}`);

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.002,
    `Expected park bench Ymin ~ 0, got ${asset.metadata.bounds.min[1]} for ${recipe.parameters.frameStyle}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'frame-left'));
  assert.ok(asset.parts.some((p) => p.partId === 'frame-right'));
  if (recipe.parameters.widthMeters > 1.8) {
    assert.ok(asset.parts.some((p) => p.partId === 'frame-center'), 'Wide bench (>1.80m) must include center support frame');
  } else {
    assert.ok(!asset.parts.some((p) => p.partId === 'frame-center'));
  }

  for (let i = 0; i < recipe.parameters.seatSlatCount; i += 1) {
    assert.ok(asset.parts.some((p) => p.partId === `seat-slat-${i}`));
  }
  for (let i = 0; i < recipe.parameters.backSlatCount; i += 1) {
    assert.ok(asset.parts.some((p) => p.partId === `back-slat-${i}`));
  }

  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'seat'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-anchor-left'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-anchor-right'));

  return asset;
}

describe('Prop Family: street.park-bench', () => {
  it('supports metal, wood, and concrete frame styles with center leg above 1.80m and 0-25 deg tilt', () => {
    const styles: readonly ParkBenchFrameStyle[] = ['metal', 'wood', 'concrete'];
    for (const frameStyle of styles) {
      for (const hasArms of [true, false]) {
        const asset = assertHealthyParkBench({
          frameStyle,
          hasArms,
          widthMeters: frameStyle === 'concrete' ? 2.0 : 1.5,
          backTiltDegrees: frameStyle === 'wood' ? 0 : 25,
        });
        assert.equal(asset.parts.some((p) => p.partId === 'arm-left'), hasArms);
        assert.equal(asset.parts.some((p) => p.partId === 'arm-right'), hasArms);
      }
    }
  });

  it('supports contoured lumbar, arched crest, scroll/loop/straight arms, and center divider', () => {
    for (const backProfile of ['straight', 'arched', 'contoured-lumbar'] as const) {
      for (const armStyle of ['scroll', 'loop', 'straight'] as const) {
        const asset = assertHealthyParkBench({
          widthMeters: 1.95,
          backProfile,
          armStyle,
          hasArms: true,
          hasCenterDivider: backProfile === 'arched',
          seatTiltDegrees: 4.0,
        });
        assert.equal(asset.parts.some((p) => p.partId === 'arm-center'), backProfile === 'arched');
      }
    }
  });

  it('validates and generates all 10 official park-bench presets within medium LOD0 budgets', () => {
    assert.equal(PARK_BENCH_PRESETS.length, 10);
    assert.equal(PARK_BENCH_PRESETS[0]?.id, 'base-neutral');
    for (const preset of PARK_BENCH_PRESETS) {
      const asset = assertHealthyParkBench(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount}`,
      );
    }

    const neutral = PARK_BENCH_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.hasArms, false);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects overly narrow seat and backrest slats with clear Portuguese diagnostics', () => {
    const narrowSeatSlats = validateParkBenchSemantics({
      ...PARK_BENCH_DEFAULT_PARAMETERS,
      seatDepthMeters: 0.32,
      seatSlatCount: 9,
      slatGapMeters: 0.025,
    });
    assert.ok(narrowSeatSlats.some((d) => d.code === 'BENCH_SEAT_SLAT_TOO_NARROW'));

    const narrowBackSlats = validateParkBenchSemantics({
      ...PARK_BENCH_DEFAULT_PARAMETERS,
      backHeightMeters: 0.2,
      backSlatCount: 8,
      slatGapMeters: 0.02,
    });
    assert.ok(narrowBackSlats.some((d) => d.code === 'BENCH_BACK_SLAT_TOO_NARROW'));
  });

  it('differentiates artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyParkBench({ frameStyle: 'metal', hasArms: true, widthMeters: 2.1 }, { style, lod: 0 });
      const lod1 = assertHealthyParkBench({ frameStyle: 'metal', hasArms: true, widthMeters: 2.1 }, { style, lod: 1 });
      const lod2 = assertHealthyParkBench({ frameStyle: 'metal', hasArms: true, widthMeters: 2.1 }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod2.metrics.triangleCount <= 1800, `LOD2 bench tris (${lod2.metrics.triangleCount}) should stay compact`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultParkBenchRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = PARK_BENCH_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = PARK_BENCH_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateParkBenchAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateParkBenchAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['frameStyle', 'hasArms'],
      parameters: { ...baseRecipe.parameters, frameStyle: 'concrete' as const, hasArms: false },
    };
    const lockedOut = PARK_BENCH_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-bench');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.frameStyle, 'concrete');
    assert.equal(lockedOut.parameters.hasArms, false);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-bench-${i}`;
      const outcome = PARK_BENCH_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateParkBenchAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
