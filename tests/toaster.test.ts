import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateToasterAsset } from '../src/generators/appliances/toaster/generate';
import { TOASTER_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  TOASTER_DEFAULT_PARAMETERS,
  TOASTER_PRESETS,
  type ToasterParameters,
  type ToasterStyle,
  createDefaultToasterRecipe,
  validateToasterSemantics,
} from '../src/model/families/appliances/toaster';

function assertHealthyToaster(
  params: Partial<ToasterParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateToasterAsset> {
  const base = createDefaultToasterRecipe(options.lod ?? 0, options.seed ?? 'toaster-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...TOASTER_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = TOASTER_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid toaster recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateToasterAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for toaster: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected toaster Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'toaster-body'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: appliances.toaster', () => {
  it('supports all 5 toaster architectures, toast slice elevation via carriage lever, and overhead warming rack', () => {
    const configs: readonly Partial<ToasterParameters>[] = [
      { toasterStyle: 'two-slot-classic', slotCount: 2, widthMeters: 0.2, depthMeters: 0.28 },
      { toasterStyle: 'four-slot-wide', slotCount: 4, widthMeters: 0.32, depthMeters: 0.3 },
      { toasterStyle: 'long-slot-bagel', slotCount: 2, widthMeters: 0.18, depthMeters: 0.38 },
      { toasterStyle: 'retro-chrome-rounded', slotCount: 2, widthMeters: 0.22, depthMeters: 0.3 },
      { toasterStyle: 'smart-touchscreen', slotCount: 2, widthMeters: 0.2, depthMeters: 0.28 },
    ];

    const seenStyles = new Set<ToasterStyle>();
    for (const cfg of configs) {
      const asset = assertHealthyToaster(cfg);
      if (cfg.toasterStyle) {
        seenStyles.add(cfg.toasterStyle);
      }
      assert.ok(
        asset.parts.some((p) => p.partId === 'toaster-slices'),
        'Toaster with hasToastSlices=true must emit bread slice meshes',
      );
    }
    assert.equal(seenStyles.size, 5);

    const poppedUp = assertHealthyToaster({ leverDepressedRatio: 0.0, hasToastSlices: true });
    const pressedDown = assertHealthyToaster({ leverDepressedRatio: 1.0, hasToastSlices: true });
    assert.ok(
      poppedUp.metadata.bounds.max[1] > pressedDown.metadata.bounds.max[1] + 0.025,
      'Releasing carriage lever must elevate toasted slices higher above deck than depressed state',
    );

    const withRack = assertHealthyToaster({
      leverDepressedRatio: 0.9,
      hasToastSlices: false,
      hasWarmingRack: true,
    });
    assert.ok(
      withRack.metadata.bounds.max[1] > 0.225,
      'Warming rack must project cleanly above the toaster housing',
    );
  });

  it('validates and generates all 10 official toaster presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(TOASTER_PRESETS.length, 10);
    assert.equal(TOASTER_PRESETS[0]?.id, 'base-neutral');

    for (const preset of TOASTER_PRESETS) {
      const asset = assertHealthyToaster(preset.parameters, {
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

    const neutral = TOASTER_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid toaster configs with didactic Portuguese hints and relatedPaths', () => {
    const fourSlotsNarrow = validateToasterSemantics({
      ...TOASTER_DEFAULT_PARAMETERS,
      toasterStyle: 'four-slot-wide',
      slotCount: 4,
      widthMeters: 0.18,
    });
    const d1 = fourSlotsNarrow.find((d) => d.code === 'TOASTER_FOUR_SLOT_MIN_WIDTH');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.slotCount'));

    const longSlotShort = validateToasterSemantics({
      ...TOASTER_DEFAULT_PARAMETERS,
      toasterStyle: 'long-slot-bagel',
      depthMeters: 0.24,
    });
    assert.ok(longSlotShort.some((d) => d.code === 'TOASTER_LONG_SLOT_MIN_DEPTH'));

    const badSlotCount = validateToasterSemantics({
      ...TOASTER_DEFAULT_PARAMETERS,
      toasterStyle: 'two-slot-classic',
      slotCount: 4,
      widthMeters: 0.3,
    });
    assert.ok(badSlotCount.some((d) => d.code === 'TOASTER_TWO_SLOT_MAX_SLOTS'));

    const rackCollision = validateToasterSemantics({
      ...TOASTER_DEFAULT_PARAMETERS,
      hasWarmingRack: true,
      hasToastSlices: true,
      leverDepressedRatio: 0.1,
    });
    assert.ok(rackCollision.some((d) => d.code === 'TOASTER_WARMING_RACK_TOAST_CONFLICT'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<ToasterParameters> = {
        toasterStyle: 'four-slot-wide',
        slotCount: 4,
        widthMeters: 0.32,
        depthMeters: 0.3,
        heightMeters: 0.2,
      };
      const lod0 = assertHealthyToaster(params, { style, lod: 0 });
      const lod1 = assertHealthyToaster(params, { style, lod: 1 });
      const lod2 = assertHealthyToaster(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultToasterRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = TOASTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = TOASTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateToasterAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateToasterAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['toasterStyle', 'slotCount'],
      parameters: {
        ...baseRecipe.parameters,
        toasterStyle: 'four-slot-wide' as const,
        slotCount: 4,
        widthMeters: 0.32,
      },
    };
    const lockedOut = TOASTER_FAMILY_DESCRIPTOR.randomizeParameters(
      lockedRecipe,
      'lock-seed-toaster',
    );
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.toasterStyle, 'four-slot-wide');
    assert.equal(lockedOut.parameters.slotCount, 4);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-toaster-${i}`;
      const outcome = TOASTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateToasterAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
