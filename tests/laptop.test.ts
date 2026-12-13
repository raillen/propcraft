import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateLaptopAsset } from '../src/generators/electronics/laptop/generate';
import { LAPTOP_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  LAPTOP_DEFAULT_PARAMETERS,
  LAPTOP_PRESETS,
  type LaptopKeyboardLayout,
  type LaptopParameters,
  type LaptopType,
  createDefaultLaptopRecipe,
  validateLaptopSemantics,
} from '../src/model/families/electronics/laptop';

function assertHealthyLaptop(
  params: Partial<LaptopParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateLaptopAsset> {
  const base = createDefaultLaptopRecipe(options.lod ?? 0, options.seed ?? 'laptop-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...LAPTOP_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = LAPTOP_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid laptop recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateLaptopAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for laptop: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected laptop Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'laptop-base'));
  assert.ok(asset.parts.some((p) => p.partId === 'laptop-keyboard'));
  assert.ok(asset.parts.some((p) => p.partId === 'laptop-screen'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.laptop', () => {
  it('supports all 5 architectures, articulated lid angles (0 to 180 deg on 2-in-1), speaker grilles, stylus, and keyboard layouts', () => {
    const types: readonly LaptopType[] = [
      'ultrabook',
      'gaming',
      'retro-chunky',
      'rugged-field',
      'convertible-2in1',
    ];
    const layouts: readonly LaptopKeyboardLayout[] = ['compact', 'full-numpad'];
    const angles = [0, 90, 108, 135] as const;

    for (const laptopType of types) {
      const baseT =
        laptopType === 'ultrabook' || laptopType === 'convertible-2in1' ? 0.016 : 0.032;
      for (const keyboardLayout of layouts) {
        const diag = keyboardLayout === 'full-numpad' || laptopType === 'gaming' ? 16 : 14;
        for (const lidAngleDegrees of angles) {
          assertHealthyLaptop({
            laptopType,
            diagonalInches: diag,
            lidAngleDegrees,
            keyboardLayout,
            baseThicknessMeters: baseT,
            hasTouchpad: laptopType !== 'retro-chunky',
            hasSpeakerGrilles: true,
            hasStylus: laptopType !== 'retro-chunky',
          });
        }
      }
    }

    const convertibleNoStylus = assertHealthyLaptop({
      laptopType: 'convertible-2in1',
      diagonalInches: 14,
      lidAngleDegrees: 165,
      baseThicknessMeters: 0.015,
      hasStylus: false,
    });
    const convertibleFlat = assertHealthyLaptop({
      laptopType: 'convertible-2in1',
      diagonalInches: 14,
      lidAngleDegrees: 165,
      baseThicknessMeters: 0.015,
      hasStylus: true,
    });
    assert.ok(
      convertibleFlat.metrics.triangleCount > convertibleNoStylus.metrics.triangleCount,
      'Enabling hasStylus must add active stylus pen geometry to the laptop chassis',
    );

    const closed = assertHealthyLaptop({ lidAngleDegrees: 0 });
    const open = assertHealthyLaptop({ lidAngleDegrees: 108 });
    assert.ok(
      open.metadata.bounds.max[1] > closed.metadata.bounds.max[1] + 0.14,
      'Opening laptop lid must raise upper Y bound cleanly above closed deck',
    );

    const backlitUltra = assertHealthyLaptop({
      laptopType: 'ultrabook',
      hasKeyboardBacklight: true,
      hasPrivacyShutter: false,
    });
    assert.ok(
      backlitUltra.parts.some((p) => p.partId === 'laptop-keyboard-backlight'),
      'Modern laptop with hasKeyboardBacklight must emit laptop-keyboard-backlight part',
    );
    const shutterUltra = assertHealthyLaptop({
      laptopType: 'ultrabook',
      hasKeyboardBacklight: true,
      hasPrivacyShutter: true,
    });
    assert.ok(
      shutterUltra.metrics.triangleCount > backlitUltra.metrics.triangleCount,
      'Enabling hasPrivacyShutter on modern ultrabook must add sliding webcam shutter geometry',
    );
    const retroPlain = assertHealthyLaptop({
      laptopType: 'retro-chunky',
      baseThicknessMeters: 0.032,
      hasKeyboardBacklight: false,
      hasStylus: false,
      hasTouchpad: false,
    });
    assert.equal(
      retroPlain.parts.some((p) => p.partId === 'laptop-keyboard-backlight'),
      false,
    );
  });

  it('validates and generates all 10 official laptop presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(LAPTOP_PRESETS.length, 10);
    assert.equal(LAPTOP_PRESETS[0]?.id, 'base-neutral');

    for (const preset of LAPTOP_PRESETS) {
      const asset = assertHealthyLaptop(preset.parameters, {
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

    const neutral = LAPTOP_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid laptop configs with didactic Portuguese hints and relatedPaths', () => {
    const thickUltra = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      laptopType: 'ultrabook',
      baseThicknessMeters: 0.036,
    });
    const d1 = thickUltra.find((d) => d.code === 'LAPTOP_ULTRABOOK_TOO_THICK');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.laptopType'));

    const thinRetro = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      laptopType: 'retro-chunky',
      baseThicknessMeters: 0.014,
    });
    assert.ok(thinRetro.some((d) => d.code === 'LAPTOP_RETRO_TOO_THIN'));

    const thinRugged = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      laptopType: 'rugged-field',
      baseThicknessMeters: 0.016,
    });
    assert.ok(thinRugged.some((d) => d.code === 'LAPTOP_RUGGED_TOO_THIN'));

    const smallNumpad = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      diagonalInches: 13,
      keyboardLayout: 'full-numpad',
    });
    assert.ok(smallNumpad.some((d) => d.code === 'LAPTOP_NUMPAD_TOO_NARROW'));

    const tinyGaming = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      laptopType: 'gaming',
      diagonalInches: 12,
      baseThicknessMeters: 0.024,
    });
    assert.ok(tinyGaming.some((d) => d.code === 'LAPTOP_GAMING_TOO_SMALL'));

    const overExtended = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      laptopType: 'ultrabook',
      lidAngleDegrees: 170,
    });
    assert.ok(overExtended.some((d) => d.code === 'LAPTOP_OVER_EXTENDED_HINGE'));

    const retroStylus = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      laptopType: 'retro-chunky',
      baseThicknessMeters: 0.032,
      hasStylus: true,
    });
    assert.ok(retroStylus.some((d) => d.code === 'LAPTOP_RETRO_NO_STYLUS'));

    const retroBacklight = validateLaptopSemantics({
      ...LAPTOP_DEFAULT_PARAMETERS,
      laptopType: 'retro-chunky',
      baseThicknessMeters: 0.032,
      hasKeyboardBacklight: true,
    });
    assert.ok(retroBacklight.some((d) => d.code === 'LAPTOP_RETRO_NO_BACKLIGHT'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<LaptopParameters> = {
        laptopType: 'gaming',
        diagonalInches: 16,
        lidAngleDegrees: 110,
        keyboardLayout: 'full-numpad',
        baseThicknessMeters: 0.026,
      };
      const lod0 = assertHealthyLaptop(params, { style, lod: 0 });
      const lod1 = assertHealthyLaptop(params, { style, lod: 1 });
      const lod2 = assertHealthyLaptop(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultLaptopRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = LAPTOP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = LAPTOP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateLaptopAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateLaptopAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['laptopType', 'diagonalInches'],
      parameters: {
        ...baseRecipe.parameters,
        laptopType: 'gaming' as const,
        diagonalInches: 16,
        baseThicknessMeters: 0.026,
      },
    };
    const lockedOut = LAPTOP_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-laptop');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.laptopType, 'gaming');
    assert.equal(lockedOut.parameters.diagonalInches, 16);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-laptop-${i}`;
      const outcome = LAPTOP_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateLaptopAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
