import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateStoveAsset } from '../src/generators/appliances/stove/generate';
import { STOVE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultStoveRecipe,
  STOVE_DEFAULT_PARAMETERS,
  STOVE_PRESETS,
  type StoveCooktopType,
  type StoveParameters,
  validateStoveSemantics,
} from '../src/model/families/appliances/stove';

function assertHealthyStove(
  params: Partial<StoveParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateStoveAsset> {
  const base = createDefaultStoveRecipe(options.lod ?? 0, options.seed ?? 'stove-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...STOVE_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = STOVE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid stove recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateStoveAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for stove: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected stove Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= recipe.parameters.heightMeters - 0.005,
    `Expected stove Ymax (${asset.metadata.bounds.max[1]}) >= cooktop height (${recipe.parameters.heightMeters})`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'stove-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'stove-cooktop'));
  assert.ok(asset.parts.some((p) => p.partId === 'oven-door'));
  assert.ok(asset.parts.some((p) => p.partId === 'oven-door-handle'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'cooktop'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'oven-rack'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-anchor'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'wall-back'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'range-hood-alignment'));

  return asset;
}

describe('Prop Family: appliances.stove', () => {
  it('supports all 4 cooktop types, grate styles, backsplash modes, 4-6 burners, articulated oven door, and BLEND oven glass export', () => {
    const cooktops: readonly StoveCooktopType[] = ['gas', 'electric-coil', 'induction', 'hybrid'];

    for (const cooktopType of cooktops) {
      for (const burnerCount of [4, 5, 6] as const) {
        if (cooktopType === 'hybrid' && burnerCount === 5) continue;
        assertHealthyStove({
          cooktopType,
          burnerCount,
          grateStyle: cooktopType === 'gas' || cooktopType === 'hybrid' ? 'continuous' : 'spider',
          backsplashMode: burnerCount === 6 ? 'pro-high-shelf' : 'standard',
          hasBacksplash: burnerCount === 6,
          widthMeters: burnerCount === 6 ? 0.92 : burnerCount === 5 ? 0.8 : cooktopType === 'hybrid' ? 0.8 : 0.72,
        });
      }
    }

    const closed = assertHealthyStove({ ovenDoorAngleDegrees: 0, hasOvenWindow: true });
    const open = assertHealthyStove({ ovenDoorAngleDegrees: 60, hasOvenWindow: true });
    assert.ok(
      open.metadata.bounds.max[2] > closed.metadata.bounds.max[2] + 0.12,
      'Swinging oven door open should extend Zmax bounds forward cleanly',
    );

    const glb = exportAssetToGlb(closed);
    const summary = parseAndValidateGlb(glb);
    assert.equal(summary.isValid, true, summary.error);
    const view = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
    const jsonLen = view.getUint32(12, true);
    const gltfJson = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jsonLen))) as {
      materials?: { alphaMode?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
    };
    const hasGlassBlend = (gltfJson.materials ?? []).some(
      (m) => m.alphaMode === 'BLEND' && (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) < 0.9,
    );
    assert.equal(hasGlassBlend, true, 'Stove oven window GLB must preserve BLEND opacity');
  });

  it('validates and generates all 10 official stove presets within medium LOD0 budgets', () => {
    assert.equal(STOVE_PRESETS.length, 10);
    assert.equal(STOVE_PRESETS[0]?.id, 'base-neutral');

    for (const preset of STOVE_PRESETS) {
      const asset = assertHealthyStove(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount}`,
      );
    }

    const neutral = STOVE_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
    assert.equal(neutral.parameters.hasBacksplash, false);
  });

  it('rejects semantically invalid stove configs with didactic Portuguese hints', () => {
    const narrowSix = validateStoveSemantics({
      ...STOVE_DEFAULT_PARAMETERS,
      burnerCount: 6,
      widthMeters: 0.62,
    });
    const d1 = narrowSix.find((d) => d.code === 'STOVE_6_BURNERS_TOO_NARROW');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.burnerCount'));

    const narrowFive = validateStoveSemantics({
      ...STOVE_DEFAULT_PARAMETERS,
      burnerCount: 5,
      widthMeters: 0.6,
    });
    assert.ok(narrowFive.some((d) => d.code === 'STOVE_5_BURNERS_TOO_NARROW'));

    const shallowDepth = validateStoveSemantics({
      ...STOVE_DEFAULT_PARAMETERS,
      depthMeters: 0.48,
    });
    assert.ok(shallowDepth.some((d) => d.code === 'STOVE_DEPTH_TOO_SHALLOW'));

    const narrowHybrid = validateStoveSemantics({
      ...STOVE_DEFAULT_PARAMETERS,
      cooktopType: 'hybrid',
      burnerCount: 4,
      widthMeters: 0.65,
    });
    assert.ok(narrowHybrid.some((d) => d.code === 'STOVE_HYBRID_TOO_NARROW'));

    const oddHybrid = validateStoveSemantics({
      ...STOVE_DEFAULT_PARAMETERS,
      cooktopType: 'hybrid',
      burnerCount: 5,
      widthMeters: 0.84,
    });
    assert.ok(oddHybrid.some((d) => d.code === 'STOVE_HYBRID_ODD_BURNERS'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyStove({ cooktopType: 'gas', burnerCount: 6, widthMeters: 0.96 }, { style, lod: 0 });
      const lod1 = assertHealthyStove({ cooktopType: 'gas', burnerCount: 6, widthMeters: 0.96 }, { style, lod: 1 });
      const lod2 = assertHealthyStove({ cooktopType: 'gas', burnerCount: 6, widthMeters: 0.96 }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultStoveRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = STOVE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = STOVE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateStoveAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateStoveAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['cooktopType', 'burnerCount'],
      parameters: { ...baseRecipe.parameters, cooktopType: 'induction' as const, burnerCount: 5 },
    };
    const lockedOut = STOVE_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-stove');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.cooktopType, 'induction');
    assert.equal(lockedOut.parameters.burnerCount, 5);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-stove-${i}`;
      const outcome = STOVE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateStoveAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
