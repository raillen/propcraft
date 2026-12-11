import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STREET_BIN_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import { generateStreetBinAsset } from '../src/generators/street/street-bin/generate';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultStreetBinRecipe,
  STREET_BIN_DEFAULT_PARAMETERS,
  STREET_BIN_PRESETS,
  type StreetBinLidStyle,
  type StreetBinParameters,
  type StreetBinVariant,
  validateStreetBinSemantics,
} from '../src/model/families/street/street-bin';

function assertHealthyStreetBin(
  params: Partial<StreetBinParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateStreetBinAsset> {
  const base = createDefaultStreetBinRecipe(options.lod ?? 0, options.seed ?? 'bin-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...STREET_BIN_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = STREET_BIN_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid street bin recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateStreetBinAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(errors, [], `Geometry errors for street bin: ${errors.map((e) => e.message).join('; ')}`);

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.002,
    `Expected street bin Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(asset.parts.some((p) => p.partId === 'shell'));
  assert.ok(asset.parts.some((p) => p.partId === 'rim'));
  assert.equal(asset.parts.some((p) => p.partId === 'liner'), recipe.parameters.hasLiner);
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'interior-bottom'));

  if (recipe.parameters.variant === 'mounted') {
    assert.ok(asset.parts.some((p) => p.partId === 'mount'));
    assert.ok(asset.metadata.connectors.some((c) => c.id === 'back-mount'));
  }

  return asset;
}

describe('Prop Family: street.street-bin', () => {
  it('supports cylindrical, rectangular (1-3 slots), and mounted variants across open, swing, and hinged lids', () => {
    const variants: readonly StreetBinVariant[] = ['cylindrical', 'rectangular', 'mounted'];
    const lidStyles: readonly StreetBinLidStyle[] = ['open', 'swing', 'hinged'];

    for (const variant of variants) {
      for (const lidStyle of lidStyles) {
        const asset = assertHealthyStreetBin({
          variant,
          lidStyle,
          lidAngleDegrees: lidStyle === 'hinged' ? 65 : 0,
          widthMeters: variant === 'rectangular' ? 0.84 : 0.4,
          depthMeters: 0.4,
          slotCount: variant === 'rectangular' ? 3 : 1,
          mountHeightMeters: 0.25,
          hasLiner: true,
        });
        if (lidStyle !== 'open') {
          assert.ok(asset.parts.some((p) => p.partId === 'lid'));
        }
        if (variant === 'rectangular') {
          assert.ok(asset.parts.some((p) => p.partId === 'divider-1'));
          assert.ok(asset.parts.some((p) => p.partId === 'divider-2'));
        }
      }
    }

    // Articulated hinged lid rotation must visibly lift max Y above closed lid
    const closed = assertHealthyStreetBin({ variant: 'mounted', lidStyle: 'hinged', lidAngleDegrees: 0, widthMeters: 0.34, depthMeters: 0.34 });
    const open = assertHealthyStreetBin({ variant: 'mounted', lidStyle: 'hinged', lidAngleDegrees: 85, widthMeters: 0.34, depthMeters: 0.34 });
    assert.ok(open.metadata.bounds.max[1] > closed.metadata.bounds.max[1] + 0.12);
    const mountPart = open.parts.find((p) => p.partId === 'mount');
    const rimPart = open.parts.find((p) => p.partId === 'rim');
    assert.ok(mountPart && rimPart);
    assert.ok(
      mountPart.bounds.max[1] <= rimPart.bounds.min[1] + 0.015,
      'Mounted post should terminate below hinged lid plane to avoid lid collision',
    );
  });

  it('validates and generates all 10 official street-bin presets within medium LOD0 budgets', () => {
    assert.equal(STREET_BIN_PRESETS.length, 10);
    assert.equal(STREET_BIN_PRESETS[0]?.id, 'base-neutral');
    for (const preset of STREET_BIN_PRESETS) {
      const asset = assertHealthyStreetBin(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 10000,
        `Preset ${preset.id} exceeds LOD0 budget: ${asset.metrics.triangleCount}`,
      );
    }

    const neutral = STREET_BIN_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.hasLiner, false);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('builds slatted-wood, perforated, and fluted cladding styles along with service doors and top ashtrays', () => {
    const slatted = assertHealthyStreetBin({
      variant: 'cylindrical',
      claddingStyle: 'slatted-wood',
      lidStyle: 'swing',
      hasServiceDoor: true,
      hasAshtrayTop: true,
    });
    assert.ok(slatted.parts.some((p) => p.partId === 'cladding-core'));
    assert.ok(slatted.parts.some((p) => p.partId === 'service-door'));
    assert.ok(slatted.parts.some((p) => p.partId === 'ashtray-top'));

    const perforated = assertHealthyStreetBin({
      variant: 'rectangular',
      widthMeters: 0.56,
      depthMeters: 0.42,
      claddingStyle: 'perforated',
      lidStyle: 'hinged',
      lidAngleDegrees: 42,
      hasServiceDoor: true,
      hasAshtrayTop: true,
    });
    assert.ok(perforated.parts.some((p) => p.partId === 'perforated-backing'));
    assert.ok(perforated.parts.some((p) => p.partId === 'perforated-grid'));
    assert.ok(perforated.parts.some((p) => p.partId === 'service-door'));
    assert.ok(perforated.parts.some((p) => p.partId === 'ashtray-top'));

    const fluted = assertHealthyStreetBin({
      variant: 'cylindrical',
      claddingStyle: 'fluted',
      lidStyle: 'open',
      hasServiceDoor: true,
      hasAshtrayTop: true,
    });
    assert.ok(fluted.parts.some((p) => p.partId === 'service-door'));
    assert.equal(fluted.parts.some((p) => p.partId === 'ashtray-top'), false);
  });

  it('rejects non-square cylindrical bins, multi-slot cylindrical/mounted bins, thick walls, and excessive mount height', () => {
    const nonSquareCyl = validateStreetBinSemantics({
      ...STREET_BIN_DEFAULT_PARAMETERS,
      variant: 'cylindrical',
      widthMeters: 0.42,
      depthMeters: 0.56,
    });
    assert.ok(nonSquareCyl.some((d) => d.code === 'BIN_CYLINDRICAL_NON_SQUARE'));

    const multiCyl = validateStreetBinSemantics({
      ...STREET_BIN_DEFAULT_PARAMETERS,
      variant: 'cylindrical',
      slotCount: 2,
    });
    assert.ok(multiCyl.some((d) => d.code === 'BIN_CYLINDRICAL_MULTI_SLOT'));

    const multiMounted = validateStreetBinSemantics({
      ...STREET_BIN_DEFAULT_PARAMETERS,
      variant: 'mounted',
      slotCount: 2,
    });
    assert.ok(multiMounted.some((d) => d.code === 'BIN_MOUNTED_MULTI_SLOT'));

    const narrowSlots = validateStreetBinSemantics({
      ...STREET_BIN_DEFAULT_PARAMETERS,
      variant: 'rectangular',
      widthMeters: 0.35,
      slotCount: 3,
      wallThicknessMeters: 0.02,
    });
    assert.ok(narrowSlots.some((d) => d.code === 'BIN_SLOT_TOO_NARROW'));

    const highMount = validateStreetBinSemantics({
      ...STREET_BIN_DEFAULT_PARAMETERS,
      variant: 'mounted',
      heightMeters: 0.5,
      mountHeightMeters: 0.4,
    });
    assert.ok(highMount.some((d) => d.code === 'BIN_MOUNT_HEIGHT_TOO_HIGH'));
  });

  it('differentiates artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyStreetBin({ variant: 'cylindrical', lidStyle: 'swing', hasLiner: true }, { style, lod: 0 });
      const lod1 = assertHealthyStreetBin({ variant: 'cylindrical', lidStyle: 'swing', hasLiner: true }, { style, lod: 1 });
      const lod2 = assertHealthyStreetBin({ variant: 'cylindrical', lidStyle: 'swing', hasLiner: true }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod2.metrics.triangleCount <= 1500);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultStreetBinRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = STREET_BIN_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = STREET_BIN_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateStreetBinAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateStreetBinAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['variant', 'slotCount'],
      parameters: { ...baseRecipe.parameters, variant: 'rectangular' as const, slotCount: 3, widthMeters: 0.85 },
    };
    const lockedOut = STREET_BIN_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-bin');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.variant, 'rectangular');
    assert.equal(lockedOut.parameters.slotCount, 3);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-bin-${i}`;
      const outcome = STREET_BIN_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateStreetBinAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
