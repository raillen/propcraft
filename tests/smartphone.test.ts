import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateSmartphoneAsset } from '../src/generators/electronics/smartphone/generate';
import { SMARTPHONE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  SMARTPHONE_DEFAULT_PARAMETERS,
  SMARTPHONE_PRESETS,
  type SmartphoneParameters,
  type SmartphoneStyle,
  createDefaultSmartphoneRecipe,
  validateSmartphoneSemantics,
} from '../src/model/families/electronics/smartphone';

function assertHealthySmartphone(
  params: Partial<SmartphoneParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateSmartphoneAsset> {
  const base = createDefaultSmartphoneRecipe(options.lod ?? 0, options.seed ?? 'smartphone-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = SMARTPHONE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid smartphone recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateSmartphoneAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for smartphone: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected smartphone Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'smartphone-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'smartphone-screen'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.smartphone', () => {
  it('supports all 5 smartphone architectures, 3 stand poses, camera islands, and fold hinge geometry', () => {
    const styles: readonly SmartphoneStyle[] = [
      'modern-slab',
      'feature-phone',
      'flip-foldable',
      'rugged-armor',
      'slider-retro',
    ];

    for (const phoneStyle of styles) {
      const cfg: Partial<SmartphoneParameters> =
        phoneStyle === 'feature-phone'
          ? {
              phoneStyle,
              standStyle: 'flat',
              screenInches: 3.2,
              thicknessMeters: 0.018,
              cameraLayout: 'single-lens',
            }
          : phoneStyle === 'flip-foldable'
            ? {
                phoneStyle,
                standStyle: 'flat',
                screenInches: 6.6,
                thicknessMeters: 0.009,
                foldAngleDegrees: 120,
                cameraLayout: 'visor-bar',
              }
            : phoneStyle === 'rugged-armor'
              ? {
                  phoneStyle,
                  standStyle: 'kickstand',
                  screenInches: 6.1,
                  thicknessMeters: 0.017,
                  hasProtectionCase: true,
                  cameraLayout: 'dual-vertical',
                }
              : phoneStyle === 'slider-retro'
                ? {
                    phoneStyle,
                    standStyle: 'charging-dock',
                    screenInches: 4.8,
                    thicknessMeters: 0.016,
                    cameraLayout: 'single-lens',
                  }
                : {
                    phoneStyle,
                    standStyle: 'charging-dock',
                    screenInches: 6.5,
                    thicknessMeters: 0.009,
                    cameraLayout: 'triple-matrix',
                  };

      assertHealthySmartphone(cfg);
    }

    const foldedSharp = assertHealthySmartphone({
      phoneStyle: 'flip-foldable',
      standStyle: 'flat',
      foldAngleDegrees: 70,
    });
    const foldedWide = assertHealthySmartphone({
      phoneStyle: 'flip-foldable',
      standStyle: 'flat',
      foldAngleDegrees: 175,
    });
    assert.ok(
      foldedSharp.metadata.bounds.max[1] > foldedWide.metadata.bounds.max[1] + 0.03,
      'Steeper flip fold angle must stand notably taller than reclined 175 deg pose',
    );
  });

  it('validates and generates all 10 official smartphone presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(SMARTPHONE_PRESETS.length, 10);
    assert.equal(SMARTPHONE_PRESETS[0]?.id, 'base-neutral');

    for (const preset of SMARTPHONE_PRESETS) {
      const asset = assertHealthySmartphone(preset.parameters, {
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

    const neutral = SMARTPHONE_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid smartphone configs with didactic Portuguese hints and relatedPaths', () => {
    const flipOnDock = validateSmartphoneSemantics({
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      phoneStyle: 'flip-foldable',
      standStyle: 'charging-dock',
    });
    const d1 = flipOnDock.find((d) => d.code === 'SMARTPHONE_FLIP_NO_DOCK');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.phoneStyle'));

    const thickSlim = validateSmartphoneSemantics({
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      phoneStyle: 'modern-slab',
      thicknessMeters: 0.018,
    });
    assert.ok(thickSlim.some((d) => d.code === 'SMARTPHONE_SLIM_TOO_THICK'));

    const thinFeature = validateSmartphoneSemantics({
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      phoneStyle: 'feature-phone',
      standStyle: 'flat',
      screenInches: 3.2,
      thicknessMeters: 0.008,
      cameraLayout: 'single-lens',
    });
    assert.ok(thinFeature.some((d) => d.code === 'SMARTPHONE_RETRO_MIN_THICKNESS'));

    const tripleFeature = validateSmartphoneSemantics({
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      phoneStyle: 'feature-phone',
      standStyle: 'flat',
      screenInches: 3.2,
      thicknessMeters: 0.018,
      cameraLayout: 'triple-matrix',
    });
    assert.ok(tripleFeature.some((d) => d.code === 'SMARTPHONE_CAMERA_LAYOUT_FEATURE'));

    const oversizedFeature = validateSmartphoneSemantics({
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      phoneStyle: 'feature-phone',
      standStyle: 'flat',
      screenInches: 6.4,
      thicknessMeters: 0.018,
      cameraLayout: 'single-lens',
    });
    assert.ok(oversizedFeature.some((d) => d.code === 'SMARTPHONE_SCREEN_DIAGONAL_RANGE'));

    const flipStylus = validateSmartphoneSemantics({
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      phoneStyle: 'flip-foldable',
      standStyle: 'flat',
      hasStylus: true,
    });
    assert.ok(flipStylus.some((d) => d.code === 'SMARTPHONE_STYLUS_UNSUPPORTED'));

    const ruggedMagRing = validateSmartphoneSemantics({
      ...SMARTPHONE_DEFAULT_PARAMETERS,
      phoneStyle: 'rugged-armor',
      standStyle: 'kickstand',
      thicknessMeters: 0.016,
      hasMagRing: true,
    });
    assert.ok(ruggedMagRing.some((d) => d.code === 'SMARTPHONE_MAGRING_SLAB_ONLY'));

    const circularNote = assertHealthySmartphone({
      phoneStyle: 'modern-slab',
      standStyle: 'kickstand',
      cameraLayout: 'circular-island',
      hasStylus: true,
      hasMagRing: true,
    });
    assert.ok(circularNote.metrics.triangleCount <= 4000);
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<SmartphoneParameters> = {
        phoneStyle: 'modern-slab',
        standStyle: 'charging-dock',
        screenInches: 6.4,
        thicknessMeters: 0.009,
        cameraLayout: 'triple-matrix',
        hasProtectionCase: true,
        hasSideButtons: true,
      };
      const lod0 = assertHealthySmartphone(params, { style, lod: 0 });
      const lod1 = assertHealthySmartphone(params, { style, lod: 1 });
      const lod2 = assertHealthySmartphone(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultSmartphoneRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = SMARTPHONE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = SMARTPHONE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateSmartphoneAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateSmartphoneAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['phoneStyle', 'standStyle'],
      parameters: {
        ...baseRecipe.parameters,
        phoneStyle: 'flip-foldable' as const,
        standStyle: 'flat' as const,
      },
    };
    const lockedOut = SMARTPHONE_FAMILY_DESCRIPTOR.randomizeParameters(
      lockedRecipe,
      'lock-seed-smartphone',
    );
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.phoneStyle, 'flip-foldable');
    assert.equal(lockedOut.parameters.standStyle, 'flat');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-smartphone-${i}`;
      const outcome = SMARTPHONE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateSmartphoneAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
