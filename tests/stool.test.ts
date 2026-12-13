import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateStoolAsset } from '../src/generators/furniture/stool/generate';
import { STOOL_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultStoolRecipe,
  STOOL_DEFAULT_PARAMETERS,
  STOOL_PRESETS,
  type StoolFootrestStyle,
  type StoolParameters,
  type StoolSeatShape,
  type StoolStyle,
  validateStoolSemantics,
} from '../src/model/families/furniture/stool';

function assertHealthyStool(
  params: Partial<StoolParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateStoolAsset> {
  const base = createDefaultStoolRecipe(options.lod ?? 0, options.seed ?? 'stool-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...STOOL_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = STOOL_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid stool recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateStoolAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for stool: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected stool Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.4,
    `Expected stool Ymax >= 0.40 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'stool-frame'));
  assert.ok(asset.parts.some((p) => p.partId === 'stool-seat'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'seat-top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'seat-mount'));

  return asset;
}

describe('Prop Family: furniture.stool', () => {
  it('supports all 5 stool architectures, all 5 seat profiles, footrest styles, and low lumbar backrest', () => {
    const styles: readonly StoolStyle[] = [
      'four-legs',
      'three-legs',
      'pedestal-swivel',
      'drafting-screw',
      'cantilever-sled',
    ];
    const shapes: readonly StoolSeatShape[] = [
      'round',
      'square',
      'saddle',
      'tractor',
      'cushioned-drum',
    ];
    const footrests: readonly StoolFootrestStyle[] = ['ring', 'double-ring', 'stretchers'];

    for (const stoolStyle of styles) {
      for (const seatShape of shapes) {
        if (stoolStyle === 'drafting-screw' && seatShape === 'saddle') {
          continue;
        }
        const asset = assertHealthyStool({
          stoolStyle,
          seatShape,
          seatDiameterMeters: seatShape === 'tractor' ? 0.38 : 0.36,
          seatThicknessMeters: seatShape === 'cushioned-drum' ? 0.085 : 0.04,
          hasFootrest: true,
        });
        assert.ok(asset.metrics.triangleCount > 80);
      }
    }

    for (const footrestStyle of footrests) {
      assertHealthyStool({ stoolStyle: 'four-legs', hasFootrest: true, footrestStyle });
    }

    const withoutBack = assertHealthyStool({ stoolStyle: 'four-legs', hasLowBack: false });
    const withBack = assertHealthyStool({ stoolStyle: 'four-legs', hasLowBack: true });
    assert.ok(
      withBack.metadata.bounds.max[1] > withoutBack.metadata.bounds.max[1] + 0.12,
      'Enabling low lumbar backrest should raise total Ymax above the seat plane',
    );
  });

  it('validates and generates all 10 official stool presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(STOOL_PRESETS.length, 10);
    assert.equal(STOOL_PRESETS[0]?.id, 'base-neutral');

    for (const preset of STOOL_PRESETS) {
      const asset = assertHealthyStool(preset.parameters, {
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

    const neutral = STOOL_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid stool configs with didactic Portuguese hints and relatedPaths', () => {
    const thickSeat = validateStoolSemantics({
      ...STOOL_DEFAULT_PARAMETERS,
      seatHeightMeters: 0.42,
      seatThicknessMeters: 0.12,
    });
    const d1 = thickSeat.find((d) => d.code === 'STOOL_SEAT_TOO_THICK');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.seatHeightMeters'));

    const saddleScrew = validateStoolSemantics({
      ...STOOL_DEFAULT_PARAMETERS,
      stoolStyle: 'drafting-screw',
      seatShape: 'saddle',
    });
    assert.ok(saddleScrew.some((d) => d.code === 'STOOL_SADDLE_ON_SCREW'));

    const footClose = validateStoolSemantics({
      ...STOOL_DEFAULT_PARAMETERS,
      seatHeightMeters: 0.4,
      seatThicknessMeters: 0.1,
      hasFootrest: true,
      footrestHeightRatio: 0.48,
    });
    assert.ok(
      footClose.some(
        (d) => d.code === 'STOOL_FOOTREST_TOO_CLOSE_TO_SEAT' || d.code === 'STOOL_FOOTREST_TOO_LOW',
      ),
    );

    const narrowBack = validateStoolSemantics({
      ...STOOL_DEFAULT_PARAMETERS,
      seatDiameterMeters: 0.28,
      hasLowBack: true,
    });
    assert.ok(narrowBack.some((d) => d.code === 'STOOL_NARROW_FOR_BACKREST'));

    const narrowTractor = validateStoolSemantics({
      ...STOOL_DEFAULT_PARAMETERS,
      seatShape: 'tractor',
      seatDiameterMeters: 0.3,
    });
    assert.ok(narrowTractor.some((d) => d.code === 'STOOL_TRACTOR_TOO_NARROW'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyStool({ stoolStyle: 'pedestal-swivel', seatShape: 'cushioned-drum', hasLowBack: true }, { style, lod: 0 });
      const lod1 = assertHealthyStool({ stoolStyle: 'pedestal-swivel', seatShape: 'cushioned-drum', hasLowBack: true }, { style, lod: 1 });
      const lod2 = assertHealthyStool({ stoolStyle: 'pedestal-swivel', seatShape: 'cushioned-drum', hasLowBack: true }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultStoolRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = STOOL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = STOOL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateStoolAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateStoolAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['stoolStyle', 'seatHeightMeters'],
      parameters: { ...baseRecipe.parameters, stoolStyle: 'three-legs' as const, seatHeightMeters: 0.64 },
    };
    const lockedOut = STOOL_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-stool');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.stoolStyle, 'three-legs');
    assert.equal(lockedOut.parameters.seatHeightMeters, 0.64);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-stool-${i}`;
      const outcome = STOOL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateStoolAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
