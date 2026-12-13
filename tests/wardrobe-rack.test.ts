import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateWardrobeRackAsset } from '../src/generators/furniture/wardrobe-rack/generate';
import { WARDROBE_RACK_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  WARDROBE_RACK_DEFAULT_PARAMETERS,
  WARDROBE_RACK_PRESETS,
  type WardrobeRackBaseStyle,
  type WardrobeRackParameters,
  type WardrobeRackStyle,
  createDefaultWardrobeRackRecipe,
  validateWardrobeRackSemantics,
} from '../src/model/families/furniture/wardrobe-rack';

function assertHealthyWardrobeRack(
  params: Partial<WardrobeRackParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateWardrobeRackAsset> {
  const base = createDefaultWardrobeRackRecipe(options.lod ?? 0, options.seed ?? 'wardrobe-rack-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...WARDROBE_RACK_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = WARDROBE_RACK_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid wardrobe-rack recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateWardrobeRackAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for wardrobe-rack: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected wardrobe-rack Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 1.3,
    `Expected wardrobe-rack Ymax >= 1.30 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'rack-frame'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'hanger-rail'));

  return asset;
}

describe('Prop Family: furniture.wardrobe-rack', () => {
  it('supports all 5 rack styles, 3 base supports, overhead top shelf, side hooks, bottom shelf, and hangers', () => {
    const styles: readonly WardrobeRackStyle[] = [
      'single-rail',
      'double-rail',
      'a-frame',
      'boutique-arch',
      'side-ladder-shelf',
    ];
    const bases: readonly WardrobeRackBaseStyle[] = ['casters', 'glides', 'shelf-plinth'];

    for (const rackStyle of styles) {
      for (const baseStyle of bases) {
        const asset = assertHealthyWardrobeRack({
          rackStyle,
          baseStyle,
          widthMeters: 1.25,
          depthMeters: 0.5,
          heightMeters: 1.64,
          hasBottomShelf: true,
          hasTopShelf: rackStyle !== 'a-frame' && rackStyle !== 'boutique-arch',
          hasSideHooks: rackStyle === 'side-ladder-shelf' || rackStyle === 'a-frame',
          hangerCount: 4,
        });
        if (rackStyle === 'side-ladder-shelf') {
          assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'ladder-shelf-1'));
          assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'ladder-shelf-2'));
          assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'ladder-shelf-3'));
          assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top-shelf'));
          const railConn = asset.metadata.connectors.find((c) => c.id === 'hanger-rail');
          assert.ok(railConn && railConn.position[0] < 0, 'Hanger rail connector shifts into left hanging bay');
        }
      }
    }

    const empty = assertHealthyWardrobeRack({ hangerCount: 0, hasBottomShelf: false });
    const loaded = assertHealthyWardrobeRack({ hangerCount: 5, hasBottomShelf: true, hasTopShelf: true, hasSideHooks: true });
    assert.ok(
      loaded.metrics.triangleCount > empty.metrics.triangleCount,
      'Adding coat hangers, top shelf, side hooks, and bottom shelf must increase geometry',
    );
  });

  it('validates and generates all 10 official wardrobe-rack presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(WARDROBE_RACK_PRESETS.length, 10);
    assert.equal(WARDROBE_RACK_PRESETS[0]?.id, 'base-neutral');

    for (const preset of WARDROBE_RACK_PRESETS) {
      const asset = assertHealthyWardrobeRack(preset.parameters, {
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

    const neutral = WARDROBE_RACK_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid wardrobe-rack configs with didactic Portuguese hints and relatedPaths', () => {
    const crowdedHangers = validateWardrobeRackSemantics({
      ...WARDROBE_RACK_DEFAULT_PARAMETERS,
      widthMeters: 0.7,
      hangerCount: 8,
    });
    const d1 = crowdedHangers.find((d) => d.code === 'WARDROBE_RACK_TOO_NARROW_FOR_HANGERS');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.widthMeters'));

    const shallowDouble = validateWardrobeRackSemantics({
      ...WARDROBE_RACK_DEFAULT_PARAMETERS,
      rackStyle: 'double-rail',
      depthMeters: 0.38,
    });
    assert.ok(shallowDouble.some((d) => d.code === 'WARDROBE_RACK_DOUBLE_RAIL_TOO_SHALLOW'));

    const lowDouble = validateWardrobeRackSemantics({
      ...WARDROBE_RACK_DEFAULT_PARAMETERS,
      rackStyle: 'double-rail',
      hasBottomShelf: true,
      heightMeters: 1.35,
    });
    assert.ok(lowDouble.some((d) => d.code === 'WARDROBE_RACK_LOW_FOR_COATS'));

    const narrowLadder = validateWardrobeRackSemantics({
      ...WARDROBE_RACK_DEFAULT_PARAMETERS,
      rackStyle: 'side-ladder-shelf',
      widthMeters: 0.8,
    });
    assert.ok(narrowLadder.some((d) => d.code === 'WARDROBE_RACK_LADDER_TOO_NARROW'));

    const topShelfOnArch = validateWardrobeRackSemantics({
      ...WARDROBE_RACK_DEFAULT_PARAMETERS,
      rackStyle: 'boutique-arch',
      hasTopShelf: true,
    });
    assert.ok(topShelfOnArch.some((d) => d.code === 'WARDROBE_RACK_TOP_SHELF_INCOMPATIBLE'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<WardrobeRackParameters> = {
        rackStyle: 'side-ladder-shelf',
        baseStyle: 'casters',
        widthMeters: 1.35,
        depthMeters: 0.5,
        heightMeters: 1.66,
        hasBottomShelf: true,
        hasTopShelf: true,
        hasSideHooks: true,
        hangerCount: 4,
      };
      const lod0 = assertHealthyWardrobeRack(params, { style, lod: 0 });
      const lod1 = assertHealthyWardrobeRack(params, { style, lod: 1 });
      const lod2 = assertHealthyWardrobeRack(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultWardrobeRackRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = WARDROBE_RACK_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = WARDROBE_RACK_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateWardrobeRackAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateWardrobeRackAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['rackStyle', 'widthMeters'],
      parameters: {
        ...baseRecipe.parameters,
        rackStyle: 'boutique-arch' as const,
        widthMeters: 1.35,
      },
    };
    const lockedOut = WARDROBE_RACK_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-rack');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.rackStyle, 'boutique-arch');
    assert.equal(lockedOut.parameters.widthMeters, 1.35);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-rack-${i}`;
      const outcome = WARDROBE_RACK_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateWardrobeRackAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
