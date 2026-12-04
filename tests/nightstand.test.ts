import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateNightstandAsset } from '../src/generators/furniture/nightstand/generate';
import { NIGHTSTAND_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultNightstandRecipe,
  NIGHTSTAND_DEFAULT_PARAMETERS,
  NIGHTSTAND_PRESETS,
  type NightstandHandleStyle,
  type NightstandParameters,
  type NightstandStyle,
  validateNightstandSemantics,
} from '../src/model/families/furniture/nightstand';

function assertHealthyNightstand(
  params: Partial<NightstandParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateNightstandAsset> {
  const base = createDefaultNightstandRecipe(options.lod ?? 0, options.seed ?? 'nightstand-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...NIGHTSTAND_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = NIGHTSTAND_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid nightstand recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateNightstandAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for nightstand: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected nightstand Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.2,
    `Expected nightstand Ymax >= 0.20 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'nightstand-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'nightstand-top'));
  assert.ok(asset.parts.some((p) => p.partId === 'nightstand-drawers'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'tabletop-mount'));

  return asset;
}

describe('Prop Family: furniture.nightstand', () => {
  it('supports all 4 architectures, 3 handle styles, cubby shelf, articulated top drawer, and rear gallery lip', () => {
    const styles: readonly NightstandStyle[] = ['drawers-legs', 'cubby-drawer', 'plinth-modern', 'wall-floating'];
    const handles: readonly NightstandHandleStyle[] = ['knob', 'bar', 'recessed'];

    for (const nightstandStyle of styles) {
      const asset = assertHealthyNightstand({
        nightstandStyle,
        heightMeters: nightstandStyle === 'wall-floating' ? 0.26 : 0.56,
        legHeightMeters: nightstandStyle === 'plinth-modern' ? 0.07 : 0.16,
        drawerCount: nightstandStyle === 'cubby-drawer' || nightstandStyle === 'wall-floating' ? 1 : 2,
      });

      if (nightstandStyle === 'cubby-drawer') {
        assert.ok(
          asset.metadata.supportSurfaces.some((s) => s.id === 'cubby-shelf'),
          'Cubby nightstand must publish cubby-shelf support surface',
        );
      }
      if (nightstandStyle === 'wall-floating') {
        assert.ok(
          asset.metadata.connectors.some((c) => c.id === 'wall-mount'),
          'Floating nightstand must publish wall-mount connector',
        );
      } else {
        assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));
      }
    }

    for (const handleStyle of handles) {
      assertHealthyNightstand({ nightstandStyle: 'drawers-legs', drawerCount: 2, handleStyle });
    }

    const closed = assertHealthyNightstand({ nightstandStyle: 'cubby-drawer', drawerOpenRatio: 0 });
    const opened = assertHealthyNightstand({ nightstandStyle: 'cubby-drawer', drawerOpenRatio: 0.6 });
    assert.ok(
      opened.metadata.bounds.max[2] > closed.metadata.bounds.max[2] + 0.12,
      'Opening the top drawer must extend front Z bounds and reveal inner drawer box',
    );

    const noLip = assertHealthyNightstand({ hasBacksplashLip: false });
    const withLip = assertHealthyNightstand({ hasBacksplashLip: true });
    assert.ok(
      withLip.metadata.bounds.max[1] > noLip.metadata.bounds.max[1] + 0.025,
      'Enabling rear backsplash lip must raise Ymax above tabletop',
    );
  });

  it('validates and generates all 8 official nightstand presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(NIGHTSTAND_PRESETS.length, 8);
    assert.equal(NIGHTSTAND_PRESETS[0]?.id, 'base-neutral');

    for (const preset of NIGHTSTAND_PRESETS) {
      const asset = assertHealthyNightstand(preset.parameters, {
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

    const neutral = NIGHTSTAND_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid nightstand configs with didactic Portuguese hints and relatedPaths', () => {
    const tallFloat = validateNightstandSemantics({
      ...NIGHTSTAND_DEFAULT_PARAMETERS,
      nightstandStyle: 'wall-floating',
      heightMeters: 0.56,
    });
    const d1 = tallFloat.find((d) => d.code === 'NIGHTSTAND_FLOATING_TOO_TALL');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.nightstandStyle'));

    const lowFloor = validateNightstandSemantics({
      ...NIGHTSTAND_DEFAULT_PARAMETERS,
      nightstandStyle: 'drawers-legs',
      heightMeters: 0.28,
    });
    assert.ok(lowFloor.some((d) => d.code === 'NIGHTSTAND_FLOOR_TOO_LOW'));

    const tallPlinth = validateNightstandSemantics({
      ...NIGHTSTAND_DEFAULT_PARAMETERS,
      nightstandStyle: 'plinth-modern',
      legHeightMeters: 0.18,
    });
    assert.ok(tallPlinth.some((d) => d.code === 'NIGHTSTAND_PLINTH_TOO_TALL'));

    const crampedDrawers = validateNightstandSemantics({
      ...NIGHTSTAND_DEFAULT_PARAMETERS,
      nightstandStyle: 'cubby-drawer',
      heightMeters: 0.44,
      legHeightMeters: 0.18,
      drawerCount: 3,
    });
    assert.ok(crampedDrawers.some((d) => d.code === 'NIGHTSTAND_DRAWERS_TOO_CRAMPED'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyNightstand(
        { nightstandStyle: 'drawers-legs', drawerCount: 2, handleStyle: 'bar', drawerOpenRatio: 0.3 },
        { style, lod: 0 },
      );
      const lod1 = assertHealthyNightstand(
        { nightstandStyle: 'drawers-legs', drawerCount: 2, handleStyle: 'bar', drawerOpenRatio: 0.3 },
        { style, lod: 1 },
      );
      const lod2 = assertHealthyNightstand(
        { nightstandStyle: 'drawers-legs', drawerCount: 2, handleStyle: 'bar', drawerOpenRatio: 0.3 },
        { style, lod: 2 },
      );

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultNightstandRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = NIGHTSTAND_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = NIGHTSTAND_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateNightstandAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateNightstandAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['nightstandStyle', 'widthMeters'],
      parameters: { ...baseRecipe.parameters, nightstandStyle: 'plinth-modern' as const, widthMeters: 0.56, legHeightMeters: 0.07 },
    };
    const lockedOut = NIGHTSTAND_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-nightstand');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.nightstandStyle, 'plinth-modern');
    assert.equal(lockedOut.parameters.widthMeters, 0.56);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-nightstand-${i}`;
      const outcome = NIGHTSTAND_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateNightstandAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
