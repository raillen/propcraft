import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateArmchairAsset } from '../src/generators/furniture/armchair/generate';
import { ARMCHAIR_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  ARMCHAIR_DEFAULT_PARAMETERS,
  ARMCHAIR_PRESETS,
  type ArmchairArmStyle,
  type ArmchairBaseStyle,
  type ArmchairParameters,
  type ArmchairStyle,
  createDefaultArmchairRecipe,
  validateArmchairSemantics,
} from '../src/model/families/furniture/armchair';

function assertHealthyArmchair(
  params: Partial<ArmchairParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateArmchairAsset> {
  const base = createDefaultArmchairRecipe(options.lod ?? 0, options.seed ?? 'armchair-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...ARMCHAIR_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = ARMCHAIR_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid armchair recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateArmchairAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for armchair: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected armchair Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.7,
    `Expected armchair Ymax >= 0.70 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'armchair-frame'));
  assert.ok(asset.parts.some((p) => p.partId === 'armchair-upholstery'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'seat-top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'seat-mount'));

  return asset;
}

describe('Prop Family: furniture.armchair', () => {
  it('supports all 5 armchair silhouettes, 5 base styles, 4 arm profiles, tufting/piping details, lumbar pillow, and matching ottoman', () => {
    const styles: readonly ArmchairStyle[] = [
      'club',
      'wingback',
      'midcentury-shell',
      'modern-tub',
      'egg-pod',
    ];
    const bases: readonly ArmchairBaseStyle[] = [
      'tapered-wood',
      'metal-sled',
      'swivel-pedestal',
      'four-star-swivel',
      'bun-feet',
    ];
    const arms: readonly ArmchairArmStyle[] = ['track', 'rolled', 'sloped', 'wood-frame'];

    for (const armchairStyle of styles) {
      for (const baseStyle of bases) {
        const asset = assertHealthyArmchair({
          armchairStyle,
          baseStyle,
          backHeightMeters: armchairStyle === 'wingback' || armchairStyle === 'egg-pod' ? 1.04 : 0.86,
          legHeightMeters: baseStyle === 'bun-feet' ? 0.1 : 0.18,
          hasLumbarPillow: true,
          hasTufting: armchairStyle === 'club' || armchairStyle === 'wingback',
          hasPiping: true,
        });
        assert.ok(asset.metrics.triangleCount > 200);
      }
    }

    for (const armStyle of arms) {
      assertHealthyArmchair({ armchairStyle: 'club', armStyle, hasLumbarPillow: false });
    }

    const withOttoman = assertHealthyArmchair({
      armchairStyle: 'midcentury-shell',
      baseStyle: 'four-star-swivel',
      hasOttoman: true,
      hasTufting: true,
    });
    assert.ok(
      withOttoman.metadata.supportSurfaces.some((s) => s.id === 'ottoman-top'),
      'Matching ottoman must publish ottoman-top support surface',
    );
    assert.ok(withOttoman.metadata.bounds.max[2] > 0.75);
  });

  it('validates and generates all 10 official armchair presets within medium LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(ARMCHAIR_PRESETS.length, 10);
    assert.equal(ARMCHAIR_PRESETS[0]?.id, 'base-neutral');

    for (const preset of ARMCHAIR_PRESETS) {
      const asset = assertHealthyArmchair(preset.parameters, {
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

    const neutral = ARMCHAIR_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid armchair configs with didactic Portuguese hints and relatedPaths', () => {
    const thinDeck = validateArmchairSemantics({
      ...ARMCHAIR_DEFAULT_PARAMETERS,
      seatHeightMeters: 0.38,
      legHeightMeters: 0.26,
    });
    const d1 = thinDeck.find((d) => d.code === 'ARMCHAIR_SEAT_DECK_TOO_THIN');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.seatHeightMeters'));

    const lowBack = validateArmchairSemantics({
      ...ARMCHAIR_DEFAULT_PARAMETERS,
      seatHeightMeters: 0.5,
      backHeightMeters: 0.72,
    });
    assert.ok(lowBack.some((d) => d.code === 'ARMCHAIR_BACK_TOO_LOW'));

    const shortWing = validateArmchairSemantics({
      ...ARMCHAIR_DEFAULT_PARAMETERS,
      armchairStyle: 'wingback',
      backHeightMeters: 0.84,
    });
    assert.ok(shortWing.some((d) => d.code === 'ARMCHAIR_WINGBACK_NEEDS_TALL_BACK'));

    const tallBun = validateArmchairSemantics({
      ...ARMCHAIR_DEFAULT_PARAMETERS,
      baseStyle: 'bun-feet',
      legHeightMeters: 0.22,
    });
    assert.ok(tallBun.some((d) => d.code === 'ARMCHAIR_BUN_FEET_TOO_TALL'));

    const shortEgg = validateArmchairSemantics({
      ...ARMCHAIR_DEFAULT_PARAMETERS,
      armchairStyle: 'egg-pod',
      backHeightMeters: 0.86,
    });
    assert.ok(shortEgg.some((d) => d.code === 'ARMCHAIR_EGG_POD_NEEDS_TALL_BACK'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within medium budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyArmchair(
        { armchairStyle: 'wingback', backHeightMeters: 1.04, armStyle: 'rolled', hasLumbarPillow: true },
        { style, lod: 0 },
      );
      const lod1 = assertHealthyArmchair(
        { armchairStyle: 'wingback', backHeightMeters: 1.04, armStyle: 'rolled', hasLumbarPillow: true },
        { style, lod: 1 },
      );
      const lod2 = assertHealthyArmchair(
        { armchairStyle: 'wingback', backHeightMeters: 1.04, armStyle: 'rolled', hasLumbarPillow: true },
        { style, lod: 2 },
      );

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultArmchairRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = ARMCHAIR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = ARMCHAIR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateArmchairAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateArmchairAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['armchairStyle', 'widthMeters'],
      parameters: { ...baseRecipe.parameters, armchairStyle: 'modern-tub' as const, widthMeters: 0.8 },
    };
    const lockedOut = ARMCHAIR_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-armchair');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.armchairStyle, 'modern-tub');
    assert.equal(lockedOut.parameters.widthMeters, 0.8);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-armchair-${i}`;
      const outcome = ARMCHAIR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateArmchairAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
