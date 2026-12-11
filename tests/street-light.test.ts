import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { STREET_LIGHT_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import { generateStreetLightAsset } from '../src/generators/street/street-light/generate';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultStreetLightRecipe,
  STREET_LIGHT_DEFAULT_PARAMETERS,
  STREET_LIGHT_PRESETS,
  type StreetLightArmProfile,
  type StreetLightHeadStyle,
  type StreetLightMountStyle,
  type StreetLightParameters,
  type StreetLightPoleProfile,
  validateStreetLightSemantics,
} from '../src/model/families/street/street-light';

function assertHealthyStreetLight(
  params: Partial<StreetLightParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateStreetLightAsset> {
  const base = createDefaultStreetLightRecipe(options.lod ?? 0, options.seed ?? 'light-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...STREET_LIGHT_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = STREET_LIGHT_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid street light recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateStreetLightAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(errors, [], `Geometry errors for street light: ${errors.map((e) => e.message).join('; ')}`);

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.002,
    `Expected street light Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'base'));
  assert.ok(asset.parts.some((p) => p.partId === 'pole'));
  for (let i = 0; i < recipe.parameters.armCount; i += 1) {
    assert.ok(asset.parts.some((p) => p.partId === `arm-${i}`));
    assert.ok(asset.parts.some((p) => p.partId === `head-${i}`));
    assert.ok(asset.parts.some((p) => p.partId === `diffuser-${i}`));
    assert.ok(asset.parts.some((p) => p.partId === `emissive-${i}`));
    assert.ok(asset.metadata.connectors.some((c) => c.id === `head-socket-${i}`));
  }
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'ground-anchor'));

  return asset;
}

describe('Prop Family: street.street-light', () => {
  it('supports led, lantern, globe, and acorn heads, flanged/embedded bases, and 1-3 symmetrical arms', () => {
    const heads: readonly StreetLightHeadStyle[] = ['led', 'lantern', 'globe', 'acorn'];
    const mounts: readonly StreetLightMountStyle[] = ['flanged', 'embedded'];
    for (const headStyle of heads) {
      for (const mountStyle of mounts) {
        for (const armCount of [1, 2, 3]) {
          assertHealthyStreetLight({
            headStyle,
            mountStyle,
            armCount,
            heightMeters: 3.8,
            armReachMeters: 0.7,
            headWidthMeters: 0.24,
          });
        }
      }
    }
  });

  it('supports round/octagonal/fluted shaft profiles, arched/swan-neck/straight/post-top arms, and ladder crossbar', () => {
    const poles: readonly StreetLightPoleProfile[] = ['round', 'octagonal', 'fluted'];
    const arms: readonly StreetLightArmProfile[] = ['arched', 'swan-neck', 'straight', 'post-top'];
    for (const poleProfile of poles) {
      for (const armProfile of arms) {
        const asset = assertHealthyStreetLight({
          poleProfile,
          armProfile,
          armCount: 1,
          headStyle: armProfile === 'post-top' ? 'acorn' : 'led',
          hasCrossbar: armProfile !== 'straight',
          heightMeters: 4.0,
          armReachMeters: 0.75,
        });
        assert.equal(asset.parts.some((p) => p.partId === 'crossbar'), armProfile !== 'straight');
        if (armProfile === 'post-top') {
          const headSocket = asset.metadata.connectors.find((c) => c.id === 'head-socket-0');
          assert.ok(headSocket && Math.abs(headSocket.position[0]) < 0.005);
        }
      }
    }
  });

  it('validates and generates all 10 official street-light presets within medium LOD0 budgets', () => {
    assert.equal(STREET_LIGHT_PRESETS.length, 10);
    assert.equal(STREET_LIGHT_PRESETS[0]?.id, 'base-neutral');
    for (const preset of STREET_LIGHT_PRESETS) {
      const asset = assertHealthyStreetLight(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount}`,
      );
    }

    const neutral = STREET_LIGHT_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.emissionStrength, 0);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects narrow bases, excessive reach for height, colliding multi-arm luminaire heads, and multi-arm post-top mounts', () => {
    const narrowBase = validateStreetLightSemantics({
      ...STREET_LIGHT_DEFAULT_PARAMETERS,
      baseRadiusMeters: 0.08,
      poleRadiusMeters: 0.085,
    });
    assert.ok(narrowBase.some((d) => d.code === 'LIGHT_BASE_NARROWER_THAN_POLE'));

    const longReach = validateStreetLightSemantics({
      ...STREET_LIGHT_DEFAULT_PARAMETERS,
      heightMeters: 1.8,
      armReachMeters: 1.3,
    });
    assert.ok(longReach.some((d) => d.code === 'LIGHT_REACH_TOO_LONG_FOR_HEIGHT'));

    const headCollision = validateStreetLightSemantics({
      ...STREET_LIGHT_DEFAULT_PARAMETERS,
      armCount: 3,
      armReachMeters: 0.25,
      headWidthMeters: 0.45,
    });
    assert.ok(headCollision.some((d) => d.code === 'LIGHT_HEADS_COLLIDE'));

    const postTopMulti = validateStreetLightSemantics({
      ...STREET_LIGHT_DEFAULT_PARAMETERS,
      armProfile: 'post-top',
      armCount: 2,
    });
    assert.ok(postTopMulti.some((d) => d.code === 'LIGHT_POST_TOP_SINGLE_HEAD'));
  });

  it('differentiates artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyStreetLight({ headStyle: 'globe', armCount: 3, armReachMeters: 0.55 }, { style, lod: 0 });
      const lod1 = assertHealthyStreetLight({ headStyle: 'globe', armCount: 3, armReachMeters: 0.55 }, { style, lod: 1 });
      const lod2 = assertHealthyStreetLight({ headStyle: 'globe', armCount: 3, armReachMeters: 0.55 }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod2.metrics.triangleCount <= 1600);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultStreetLightRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = STREET_LIGHT_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = STREET_LIGHT_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateStreetLightAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateStreetLightAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['headStyle', 'armCount'],
      parameters: { ...baseRecipe.parameters, headStyle: 'globe' as const, armCount: 3, armReachMeters: 0.65 },
    };
    const lockedOut = STREET_LIGHT_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-light');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.headStyle, 'globe');
    assert.equal(lockedOut.parameters.armCount, 3);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-light-${i}`;
      const outcome = STREET_LIGHT_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateStreetLightAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
