import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateKeyboardAsset } from '../src/generators/electronics/keyboard/generate';
import { KEYBOARD_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  KEYBOARD_DEFAULT_PARAMETERS,
  KEYBOARD_PRESETS,
  type KeyboardLayout,
  type KeyboardParameters,
  createDefaultKeyboardRecipe,
  validateKeyboardSemantics,
} from '../src/model/families/electronics/keyboard';

function assertHealthyKeyboard(
  params: Partial<KeyboardParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateKeyboardAsset> {
  const base = createDefaultKeyboardRecipe(options.lod ?? 0, options.seed ?? 'keyboard-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...KEYBOARD_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = KEYBOARD_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid keyboard recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateKeyboardAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for keyboard: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected keyboard Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'keyboard-chassis'));
  assert.ok(asset.parts.some((p) => p.partId === 'keyboard-keycaps'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.keyboard', () => {
  it('supports all 5 keyboard layouts, sculpted keycaps, wrist rest, incline feet, and coiled aviator cable', () => {
    const layouts: readonly KeyboardLayout[] = [
      'full-size',
      'tkl',
      'compact-60',
      'retro-ibm',
      'ergo-split',
    ];

    for (const keyboardLayout of layouts) {
      const dims =
        keyboardLayout === 'full-size'
          ? { widthMeters: 0.45, depthMeters: 0.14, heightMeters: 0.032 }
          : keyboardLayout === 'retro-ibm'
            ? { widthMeters: 0.48, depthMeters: 0.2, heightMeters: 0.048 }
            : keyboardLayout === 'ergo-split'
              ? { widthMeters: 0.4, depthMeters: 0.16, heightMeters: 0.036 }
              : keyboardLayout === 'compact-60'
                ? { widthMeters: 0.3, depthMeters: 0.11, heightMeters: 0.028 }
                : { widthMeters: 0.36, depthMeters: 0.14, heightMeters: 0.032 };

      assertHealthyKeyboard({
        keyboardLayout,
        ...dims,
        hasWristRest: keyboardLayout === 'ergo-split',
        hasInclineFeet: true,
        hasCable: true,
        isBacklit: true,
      });
    }

    const noRest = assertHealthyKeyboard({
      keyboardLayout: 'tkl',
      hasWristRest: false,
      hasCable: false,
    });
    const withRestAndCable = assertHealthyKeyboard({
      keyboardLayout: 'tkl',
      hasWristRest: true,
      hasCable: true,
    });
    assert.ok(
      withRestAndCable.metadata.bounds.max[2] > noRest.metadata.bounds.max[2] + 0.05,
      'Wrist rest must extend front Z bound cleanly in front of the chassis',
    );
    assert.ok(
      withRestAndCable.metadata.bounds.min[2] < noRest.metadata.bounds.min[2] - 0.05,
      'Coiled USB cable must extend rear Z bound cleanly behind the chassis',
    );
  });

  it('validates and generates all 10 official keyboard presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(KEYBOARD_PRESETS.length, 10);
    assert.equal(KEYBOARD_PRESETS[0]?.id, 'base-neutral');

    for (const preset of KEYBOARD_PRESETS) {
      const asset = assertHealthyKeyboard(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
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

    const neutral = KEYBOARD_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid keyboard configs with didactic Portuguese hints and relatedPaths', () => {
    const narrowFullsize = validateKeyboardSemantics({
      ...KEYBOARD_DEFAULT_PARAMETERS,
      keyboardLayout: 'full-size',
      widthMeters: 0.34,
    });
    const d1 = narrowFullsize.find((d) => d.code === 'KEYBOARD_FULLSIZE_TOO_NARROW');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.keyboardLayout'));

    const wideCompact = validateKeyboardSemantics({
      ...KEYBOARD_DEFAULT_PARAMETERS,
      keyboardLayout: 'compact-60',
      widthMeters: 0.44,
      depthMeters: 0.16,
    });
    assert.ok(wideCompact.some((d) => d.code === 'KEYBOARD_COMPACT_TOO_WIDE'));

    const tinyErgo = validateKeyboardSemantics({
      ...KEYBOARD_DEFAULT_PARAMETERS,
      keyboardLayout: 'ergo-split',
      widthMeters: 0.31,
      depthMeters: 0.12,
    });
    assert.ok(tinyErgo.some((d) => d.code === 'KEYBOARD_ERGO_NEEDS_ENVELOPE'));

    const retroEncoder = validateKeyboardSemantics({
      ...KEYBOARD_DEFAULT_PARAMETERS,
      keyboardLayout: 'retro-ibm',
      widthMeters: 0.48,
      hasRotaryEncoder: true,
    });
    assert.ok(retroEncoder.some((d) => d.code === 'KEYBOARD_RETRO_NO_ENCODER'));

    const knobAndWeight = assertHealthyKeyboard({
      keyboardLayout: 'tkl',
      hasRotaryEncoder: true,
      hasWeightBar: true,
    });
    assert.ok(knobAndWeight.metrics.triangleCount <= 4000);
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<KeyboardParameters> = {
        keyboardLayout: 'tkl',
        widthMeters: 0.36,
        depthMeters: 0.14,
        heightMeters: 0.032,
        hasWristRest: true,
        hasInclineFeet: true,
        hasCable: true,
        isBacklit: true,
      };
      const lod0 = assertHealthyKeyboard(params, { style, lod: 0 });
      const lod1 = assertHealthyKeyboard(params, { style, lod: 1 });
      const lod2 = assertHealthyKeyboard(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultKeyboardRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = KEYBOARD_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = KEYBOARD_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateKeyboardAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateKeyboardAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['keyboardLayout', 'widthMeters'],
      parameters: {
        ...baseRecipe.parameters,
        keyboardLayout: 'full-size' as const,
        widthMeters: 0.45,
      },
    };
    const lockedOut = KEYBOARD_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-keyboard');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.keyboardLayout, 'full-size');
    assert.equal(lockedOut.parameters.widthMeters, 0.45);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-keyboard-${i}`;
      const outcome = KEYBOARD_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateKeyboardAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
