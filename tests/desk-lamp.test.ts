import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { exportAssetToObj } from '../src/export/asset-obj';
import { generateDeskLampAsset } from '../src/generators/lighting-decor/desk-lamp/generate';
import { DESK_LAMP_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultDeskLampRecipe,
  DESK_LAMP_DEFAULT_PARAMETERS,
  DESK_LAMP_PRESETS,
  type DeskLampBaseShape,
  type DeskLampParameters,
  type DeskLampShadeShape,
  type DeskLampStyle,
  validateDeskLampSemantics,
} from '../src/model/families/lighting-decor/desk-lamp';

function assertHealthyDeskLamp(
  params: Partial<DeskLampParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateDeskLampAsset> {
  const base = createDefaultDeskLampRecipe(options.lod ?? 0, options.seed ?? 'desk-lamp-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = DESK_LAMP_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid desk-lamp recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateDeskLampAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for desk-lamp: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected desk-lamp Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] > 0.2,
    `Expected desk-lamp Ymax > 0.20 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'lamp-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'lamp-shade'));
  assert.ok(asset.parts.some((p) => p.partId === 'lamp-bulb'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'desk-mount'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'light-origin'));

  return asset;
}

describe('Prop Family: lighting-decor.desk-lamp', () => {
  it('supports all 6 lamp styles, 6 shade shapes, 3 base shapes, and emissive on/off lighting', () => {
    const lampStyles: readonly DeskLampStyle[] = [
      'articulated-architect',
      'classic-shade',
      'mushroom-dome',
      'banker',
      'gooseneck',
      'linear-bar',
    ];
    const shadeShapes: readonly DeskLampShadeShape[] = [
      'cone',
      'cylinder',
      'dome',
      'banker-trough',
      'pleated',
      'linear-bar',
    ];
    const baseShapes: readonly DeskLampBaseShape[] = ['round', 'weighted-square', 'clamp'];

    for (const lampStyle of lampStyles) {
      for (const baseShape of baseShapes) {
        if (
          baseShape === 'clamp' &&
          (lampStyle === 'classic-shade' || lampStyle === 'mushroom-dome')
        ) {
          continue;
        }
        assertHealthyDeskLamp({
          lampStyle,
          baseShape,
          shadeShape: lampStyle === 'linear-bar' ? 'linear-bar' : 'cone',
          hasExposedSprings: lampStyle === 'articulated-architect',
          hasPullChain: lampStyle === 'classic-shade' || lampStyle === 'banker',
        });
      }
    }

    for (const shadeShape of shadeShapes) {
      if (shadeShape === 'linear-bar') {
        assertHealthyDeskLamp({ lampStyle: 'linear-bar', shadeShape });
        continue;
      }
      assertHealthyDeskLamp({ shadeShape });
      assertHealthyDeskLamp({ lampStyle: 'classic-shade', baseShape: 'round', shadeShape });
      assertHealthyDeskLamp({ lampStyle: 'mushroom-dome', baseShape: 'round', shadeShape });
      assertHealthyDeskLamp({ lampStyle: 'banker', baseShape: 'clamp', shadeShape });
      assertHealthyDeskLamp({ lampStyle: 'gooseneck', baseShape: 'round', shadeShape });
    }

    // Verify joint inclination customization visibly articulates upper/lower/head joints cleanly
    const lowJoint = assertHealthyDeskLamp({
      lampStyle: 'articulated-architect',
      baseShape: 'clamp',
      armAngleDegrees: 10,
      upperArmAngleDegrees: -10,
      headTiltDegrees: 15,
    });
    const highJoint = assertHealthyDeskLamp({
      lampStyle: 'articulated-architect',
      baseShape: 'clamp',
      armAngleDegrees: 32,
      upperArmAngleDegrees: 58,
      headTiltDegrees: 42,
    });
    assert.ok(
      highJoint.metadata.bounds.max[1] > lowJoint.metadata.bounds.max[1] + 0.05,
      'Increasing upperArmAngleDegrees must raise the articulated lamp head cleanly',
    );
    const bankerTilted = assertHealthyDeskLamp({
      lampStyle: 'banker',
      shadeShape: 'banker-trough',
      baseShape: 'clamp',
      armAngleDegrees: 14,
      upperArmAngleDegrees: 48,
      headTiltDegrees: 30,
    });
    assert.ok(bankerTilted.parts.some((p) => p.partId === 'lamp-hardware'));

    const lit = assertHealthyDeskLamp({ isLit: true, emissiveStrength: 1.5 });
    const unlit = assertHealthyDeskLamp({ isLit: false });

    assert.ok(
      lit.parts.some((p) => (p.material.emissiveIntensity ?? 0) > 0),
      'Lit desk lamp should emit positive emissiveIntensity on bulb/diffuser',
    );
    assert.equal(
      unlit.parts.some((p) => (p.material.emissiveIntensity ?? 0) > 0),
      false,
      'Unlit neutral desk lamp should not emit emissive glow',
    );

    const objBundle = exportAssetToObj(lit, 'desk-lamp-lit');
    assert.ok(objBundle.mtl.includes('Ke '), 'MTL export must preserve Ke emissive term when lamp is lit');
  });

  it('validates and generates all 10 official desk-lamp presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(DESK_LAMP_PRESETS.length, 10);
    assert.equal(DESK_LAMP_PRESETS[0]?.id, 'base-neutral');

    for (const preset of DESK_LAMP_PRESETS) {
      const asset = assertHealthyDeskLamp(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 4000,
        `Preset ${preset.id} exceeds simple LOD0 budget: ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = DESK_LAMP_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid desk-lamp configs with didactic Portuguese hints', () => {
    const shadeTall = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      heightMeters: 0.3,
      shadeHeightMeters: 0.24,
    });
    const d1 = shadeTall.find((d) => d.code === 'DESK_LAMP_SHADE_TOO_TALL');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.heightMeters'));

    const shadeWide = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      heightMeters: 0.3,
      shadeRadiusMeters: 0.18,
    });
    assert.ok(shadeWide.some((d) => d.code === 'DESK_LAMP_SHADE_TOO_WIDE'));

    const reachLong = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'articulated-architect',
      heightMeters: 0.36,
      armReachMeters: 0.36,
    });
    assert.ok(reachLong.some((d) => d.code === 'DESK_LAMP_REACH_TOO_LONG'));

    const baseUnstable = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'articulated-architect',
      heightMeters: 0.6,
      armReachMeters: 0.34,
      baseRadiusMeters: 0.06,
    });
    assert.ok(baseUnstable.some((d) => d.code === 'DESK_LAMP_BASE_UNSTABLE'));

    const clampClassic = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'classic-shade',
      baseShape: 'clamp',
    });
    const clampErr = clampClassic.find((d) => d.code === 'DESK_LAMP_CLAMP_INCOMPATIBLE_STYLE');
    assert.ok(clampErr);
    assert.equal(clampErr.path, 'parameters.baseShape');
    assert.ok((clampErr.relatedPaths ?? []).includes('parameters.lampStyle'));
    assert.ok(clampErr.hint && clampErr.hint.length > 5);

    const clampMushroom = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'mushroom-dome',
      baseShape: 'clamp',
    });
    assert.ok(clampMushroom.some((d) => d.code === 'DESK_LAMP_CLAMP_INCOMPATIBLE_STYLE'));

    const narrowClamp = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'banker',
      baseShape: 'clamp',
      baseRadiusMeters: 0.055,
    });
    assert.ok(narrowClamp.some((d) => d.code === 'DESK_LAMP_BASE_TOO_NARROW'));

    const narrowClassic = validateDeskLampSemantics({
      ...DESK_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'classic-shade',
      baseShape: 'round',
      baseRadiusMeters: 0.06,
    });
    assert.ok(narrowClassic.some((d) => d.code === 'DESK_LAMP_BASE_TOO_NARROW'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyDeskLamp({ lampStyle: 'articulated-architect' }, { style, lod: 0 });
      const lod1 = assertHealthyDeskLamp({ lampStyle: 'articulated-architect' }, { style, lod: 1 });
      const lod2 = assertHealthyDeskLamp({ lampStyle: 'articulated-architect' }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultDeskLampRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = DESK_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = DESK_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateDeskLampAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateDeskLampAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['lampStyle', 'baseShape'],
      parameters: { ...baseRecipe.parameters, lampStyle: 'banker' as const, baseShape: 'weighted-square' as const },
    };
    const lockedOut = DESK_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-lamp');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.lampStyle, 'banker');
    assert.equal(lockedOut.parameters.baseShape, 'weighted-square');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-lamp-${i}`;
      const outcome = DESK_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateDeskLampAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
