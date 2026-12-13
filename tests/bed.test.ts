import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateBedAsset } from '../src/generators/furniture/bed/generate';
import { BED_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  BED_DEFAULT_PARAMETERS,
  BED_PRESETS,
  type BedHeadboardStyle,
  type BedLayout,
  type BedParameters,
  createDefaultBedRecipe,
  validateBedSemantics,
} from '../src/model/families/furniture/bed';

function assertHealthyBed(
  params: Partial<BedParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateBedAsset> {
  const base = createDefaultBedRecipe(options.lod ?? 0, options.seed ?? 'bed-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...BED_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = BED_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid bed recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateBedAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for bed: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected bed Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] > 0.35,
    `Expected bed Ymax > 0.35 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'bed-frame'));
  assert.ok(asset.parts.some((p) => p.partId === 'bed-mattress'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'mattress-top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-anchor'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'wall-back'));

  return asset;
}

describe('Prop Family: furniture.bed', () => {
  it('supports all 5 bed layouts, 6 headboard styles, storage drawers, footboards, blankets, pillows, and bunk/canopy structures', () => {
    const layouts: readonly BedLayout[] = ['single', 'double', 'platform', 'bunk', 'canopy'];
    const headboards: readonly BedHeadboardStyle[] = [
      'panel',
      'slatted',
      'upholstered',
      'winged-upholstered',
      'iron-bars',
      'none',
    ];

    for (const bedLayout of layouts) {
      const widthMeters = bedLayout === 'single' || bedLayout === 'bunk' ? 0.95 : 1.6;
      const pillowCount = widthMeters < 1.1 ? 1 : 2;
      const asset = assertHealthyBed({
        bedLayout,
        widthMeters,
        pillowCount,
        hasFootboard: bedLayout !== 'platform',
        hasStorageDrawers: bedLayout === 'double',
        bedHeightMeters: bedLayout === 'double' ? 0.42 : 0.34,
        legHeightMeters: bedLayout === 'double' ? 0.1 : 0.16,
      });
      if (bedLayout === 'bunk') {
        assert.ok(
          asset.metadata.supportSurfaces.some((s) => s.id === 'upper-mattress-top'),
          'Bunk layout must expose upper-mattress-top support surface',
        );
        assert.ok(
          asset.metadata.bounds.max[1] > 1.6,
          `Bunk bed should stand taller than 1.60 m, got ${asset.metadata.bounds.max[1]}`,
        );
      }
      if (bedLayout === 'canopy') {
        assert.ok(
          asset.metadata.bounds.max[1] >= 2.0,
          `Canopy bed should reach >= 2.00 m, got ${asset.metadata.bounds.max[1]}`,
        );
      }
    }

    for (const headboardStyle of headboards) {
      assertHealthyBed({ headboardStyle, hasFootboard: true });
    }

    const noBlanket = assertHealthyBed({ hasBlanket: false, headboardStyle: 'panel' });
    assert.equal(noBlanket.parts.some((p) => p.partId === 'bed-bedding'), false);

    const kingFourPillows = assertHealthyBed({ widthMeters: 1.95, pillowCount: 4, hasBlanket: true });
    assert.ok(kingFourPillows.parts.some((p) => p.partId === 'bed-bedding'));
  });

  it('validates and generates all 10 official bed presets within complex LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(BED_PRESETS.length, 10);
    assert.equal(BED_PRESETS[0]?.id, 'base-neutral');

    for (const preset of BED_PRESETS) {
      const asset = assertHealthyBed(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 18000,
        `Preset ${preset.id} exceeds complex LOD0 budget: ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = BED_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid bed configs with didactic Portuguese hints and relatedPaths', () => {
    const lowFrame = validateBedSemantics({
      ...BED_DEFAULT_PARAMETERS,
      bedLayout: 'double',
      legHeightMeters: 0.3,
      bedHeightMeters: 0.32,
    });
    const d1 = lowFrame.find((d) => d.code === 'BED_FRAME_HEIGHT_TOO_LOW');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.legHeightMeters'));

    const lowHeadboard = validateBedSemantics({
      ...BED_DEFAULT_PARAMETERS,
      headboardStyle: 'panel',
      bedHeightMeters: 0.44,
      mattressThicknessMeters: 0.28,
      headboardHeightMeters: 0.72,
    });
    assert.ok(lowHeadboard.some((d) => d.code === 'BED_HEADBOARD_TOO_LOW'));

    const lowBunk = validateBedSemantics({
      ...BED_DEFAULT_PARAMETERS,
      bedLayout: 'bunk',
      bedHeightMeters: 0.44,
      mattressThicknessMeters: 0.26,
      bunkHeightMeters: 1.18,
    });
    assert.ok(lowBunk.some((d) => d.code === 'BED_BUNK_CLEARANCE_TOO_LOW'));

    const crowdedPillows = validateBedSemantics({
      ...BED_DEFAULT_PARAMETERS,
      widthMeters: 0.9,
      pillowCount: 4,
    });
    assert.ok(crowdedPillows.some((d) => d.code === 'BED_TOO_NARROW_FOR_PILLOWS'));

    const lowCanopy = validateBedSemantics({
      ...BED_DEFAULT_PARAMETERS,
      bedLayout: 'canopy',
      bedHeightMeters: 0.44,
      mattressThicknessMeters: 0.28,
      canopyHeightMeters: 1.88,
    });
    assert.ok(lowCanopy.some((d) => d.code === 'BED_CANOPY_TOO_LOW'));

    const drawersOnPlatform = validateBedSemantics({
      ...BED_DEFAULT_PARAMETERS,
      bedLayout: 'platform',
      hasStorageDrawers: true,
    });
    assert.ok(drawersOnPlatform.some((d) => d.code === 'BED_DRAWERS_UNSUPPORTED_LAYOUT'));

    const shallowDrawers = validateBedSemantics({
      ...BED_DEFAULT_PARAMETERS,
      bedLayout: 'double',
      bedHeightMeters: 0.3,
      legHeightMeters: 0.14,
      hasStorageDrawers: true,
    });
    assert.ok(shallowDrawers.some((d) => d.code === 'BED_DRAWERS_HEIGHT_TOO_LOW'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyBed({ bedLayout: 'double', headboardStyle: 'slatted' }, { style, lod: 0 });
      const lod1 = assertHealthyBed({ bedLayout: 'double', headboardStyle: 'slatted' }, { style, lod: 1 });
      const lod2 = assertHealthyBed({ bedLayout: 'double', headboardStyle: 'slatted' }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 18000, `${style}: LOD0 <= 18000`);
      assert.ok(lod1.metrics.triangleCount <= 7000, `${style}: LOD1 <= 7000`);
      assert.ok(lod2.metrics.triangleCount <= 2000, `${style}: LOD2 <= 2000`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultBedRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = BED_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = BED_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateBedAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateBedAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['bedLayout', 'headboardStyle'],
      parameters: { ...baseRecipe.parameters, bedLayout: 'bunk' as const, headboardStyle: 'iron-bars' as const },
    };
    const lockedOut = BED_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-bed');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.bedLayout, 'bunk');
    assert.equal(lockedOut.parameters.headboardStyle, 'iron-bars');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-bed-${i}`;
      const outcome = BED_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateBedAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
