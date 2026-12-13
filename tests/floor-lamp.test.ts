import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { exportAssetToObj } from '../src/export/asset-obj';
import { generateFloorLampAsset } from '../src/generators/lighting-decor/floor-lamp/generate';
import { FLOOR_LAMP_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultFloorLampRecipe,
  FLOOR_LAMP_DEFAULT_PARAMETERS,
  FLOOR_LAMP_PRESETS,
  type FloorLampBaseShape,
  type FloorLampParameters,
  type FloorLampShadeShape,
  type FloorLampStyle,
  validateFloorLampSemantics,
} from '../src/model/families/lighting-decor/floor-lamp';

function assertHealthyFloorLamp(
  params: Partial<FloorLampParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateFloorLampAsset> {
  const base = createDefaultFloorLampRecipe(options.lod ?? 0, options.seed ?? 'floor-lamp-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...FLOOR_LAMP_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = FLOOR_LAMP_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid floor-lamp recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateFloorLampAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for floor-lamp: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected floor-lamp Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] > 1.15,
    `Expected floor-lamp Ymax > 1.15 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'lamp-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'lamp-shade'));
  assert.ok(asset.parts.some((p) => p.partId === 'lamp-bulb'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-anchor'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'light-origin'));

  return asset;
}

describe('Prop Family: lighting-decor.floor-lamp', () => {
  it('supports all 6 lamp styles, 3 base shapes, 4 shade shapes, and emissive on/off lighting with OBJ/MTL Ke export', () => {
    const lampStyles: readonly FloorLampStyle[] = [
      'column',
      'arc',
      'tripod',
      'torchiere',
      'pharmacy',
      'tree-multi',
    ];
    const baseShapes: readonly FloorLampBaseShape[] = ['round', 'square-plinth', 'four-star'];
    const shadeShapes: readonly FloorLampShadeShape[] = ['drum', 'cone', 'dome', 'uplight-bowl'];

    for (const lampStyle of lampStyles) {
      assertHealthyFloorLamp({
        lampStyle,
        arcReachMeters: lampStyle === 'pharmacy' ? 0.42 : 0.62,
        shadeRadiusMeters: lampStyle === 'tree-multi' ? 0.13 : 0.18,
      });
    }

    for (const baseShape of baseShapes) {
      assertHealthyFloorLamp({ lampStyle: 'column', baseShape });
    }

    for (const shadeShape of shadeShapes) {
      assertHealthyFloorLamp({ lampStyle: 'column', shadeShape });
    }

    const arcStraight = assertHealthyFloorLamp({ lampStyle: 'arc', headTiltDegrees: 0 });
    const arcTilted = assertHealthyFloorLamp({ lampStyle: 'arc', headTiltDegrees: 28 });
    const straightLight = arcStraight.metadata.connectors.find((c) => c.id === 'light-origin');
    const tiltedLight = arcTilted.metadata.connectors.find((c) => c.id === 'light-origin');
    assert.ok(straightLight && tiltedLight);
    assert.ok(
      Math.abs((tiltedLight.normal[2] ?? 0) - (straightLight.normal[2] ?? 0)) > 0.25,
      'Adjusting headTiltDegrees on arc floor lamp must tilt the hanging shade and light-origin normal',
    );

    const lit = assertHealthyFloorLamp({ isLit: true, emissiveStrength: 1.5 });
    const unlit = assertHealthyFloorLamp({ isLit: false });

    assert.ok(
      lit.parts.some((p) => (p.material.emissiveIntensity ?? 0) > 0),
      'Lit floor lamp must emit positive emissiveIntensity on bulb/diffuser',
    );
    assert.equal(
      unlit.parts.some((p) => (p.material.emissiveIntensity ?? 0) > 0),
      false,
      'Unlit neutral floor lamp must not emit emissive glow',
    );

    const objBundle = exportAssetToObj(lit, 'floor-lamp-lit');
    assert.ok(objBundle.mtl.includes('Ke '), 'MTL export must preserve Ke emissive term when lamp is lit');
  });

  it('validates and generates all 10 official floor-lamp presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(FLOOR_LAMP_PRESETS.length, 10);
    assert.equal(FLOOR_LAMP_PRESETS[0]?.id, 'base-neutral');

    for (const preset of FLOOR_LAMP_PRESETS) {
      const asset = assertHealthyFloorLamp(preset.parameters, {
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

    const neutral = FLOOR_LAMP_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid floor-lamp configs with didactic Portuguese hints and relatedPaths', () => {
    const shadeTall = validateFloorLampSemantics({
      ...FLOOR_LAMP_DEFAULT_PARAMETERS,
      heightMeters: 1.24,
      shadeHeightMeters: 0.42,
    });
    const d1 = shadeTall.find((d) => d.code === 'FLOOR_LAMP_SHADE_TOO_TALL');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.heightMeters'));

    const shadeWide = validateFloorLampSemantics({
      ...FLOOR_LAMP_DEFAULT_PARAMETERS,
      heightMeters: 1.2,
      shadeRadiusMeters: 0.32,
    });
    assert.ok(shadeWide.some((d) => d.code === 'FLOOR_LAMP_SHADE_TOO_WIDE'));

    const arcLong = validateFloorLampSemantics({
      ...FLOOR_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'arc',
      heightMeters: 1.35,
      arcReachMeters: 1.0,
    });
    assert.ok(arcLong.some((d) => d.code === 'FLOOR_LAMP_ARC_TOO_LONG'));

    const baseUnstable = validateFloorLampSemantics({
      ...FLOOR_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'arc',
      heightMeters: 1.9,
      arcReachMeters: 0.9,
      baseRadiusMeters: 0.14,
    });
    assert.ok(baseUnstable.some((d) => d.code === 'FLOOR_LAMP_BASE_UNSTABLE'));

    const pharmacyTooLong = validateFloorLampSemantics({
      ...FLOOR_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'pharmacy',
      arcReachMeters: 0.85,
    });
    assert.ok(pharmacyTooLong.some((d) => d.code === 'FLOOR_LAMP_PHARMACY_ARM_TOO_LONG'));

    const treeShadeWide = validateFloorLampSemantics({
      ...FLOOR_LAMP_DEFAULT_PARAMETERS,
      lampStyle: 'tree-multi',
      shadeRadiusMeters: 0.26,
    });
    assert.ok(treeShadeWide.some((d) => d.code === 'FLOOR_LAMP_TREE_SHADE_TOO_WIDE'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyFloorLamp({ lampStyle: 'arc', shadeShape: 'dome' }, { style, lod: 0 });
      const lod1 = assertHealthyFloorLamp({ lampStyle: 'arc', shadeShape: 'dome' }, { style, lod: 1 });
      const lod2 = assertHealthyFloorLamp({ lampStyle: 'arc', shadeShape: 'dome' }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultFloorLampRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = FLOOR_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = FLOOR_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateFloorLampAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateFloorLampAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['lampStyle', 'shadeShape'],
      parameters: { ...baseRecipe.parameters, lampStyle: 'tripod' as const, shadeShape: 'drum' as const },
    };
    const lockedOut = FLOOR_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-floor');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.lampStyle, 'tripod');
    assert.equal(lockedOut.parameters.shadeShape, 'drum');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-floor-lamp-${i}`;
      const outcome = FLOOR_LAMP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateFloorLampAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
