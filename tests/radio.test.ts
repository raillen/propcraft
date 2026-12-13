import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateRadioAsset } from '../src/generators/electronics/radio/generate';
import { RADIO_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  RADIO_DEFAULT_PARAMETERS,
  RADIO_PRESETS,
  type RadioGrilleStyle,
  type RadioParameters,
  type RadioStyle,
  createDefaultRadioRecipe,
  validateRadioSemantics,
} from '../src/model/families/electronics/radio';

function assertHealthyRadio(
  params: Partial<RadioParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateRadioAsset> {
  const base = createDefaultRadioRecipe(options.lod ?? 0, options.seed ?? 'radio-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...RADIO_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = RADIO_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid radio recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateRadioAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for radio: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected radio Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'radio-enclosure'));
  assert.ok(asset.parts.some((p) => p.partId === 'radio-grille'));
  assert.ok(asset.parts.some((p) => p.partId === 'radio-tuning-dial'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.radio', () => {
  it('supports all 5 radio eras, 4 grille patterns (including sunburst), handles, and telescoping whip antenna', () => {
    const styles: readonly RadioStyle[] = [
      'vintage-cathedral',
      'transistor-portable',
      'boombox',
      'midcentury-tabletop',
      'shortwave-receiver',
    ];
    const grilles: readonly RadioGrilleStyle[] = ['cloth-frame', 'slatted', 'perforated', 'sunburst'];

    for (const radioStyle of styles) {
      const baseDims =
        radioStyle === 'boombox'
          ? { speakerCount: 2, widthMeters: 0.54, heightMeters: 0.3, depthMeters: 0.16, hasHandle: true }
          : radioStyle === 'vintage-cathedral'
            ? { speakerCount: 1, widthMeters: 0.34, heightMeters: 0.3, depthMeters: 0.16, hasHandle: false }
            : radioStyle === 'midcentury-tabletop'
              ? { speakerCount: 1, widthMeters: 0.44, heightMeters: 0.24, depthMeters: 0.16, hasHandle: false }
              : radioStyle === 'shortwave-receiver'
                ? { speakerCount: 1, widthMeters: 0.38, heightMeters: 0.24, depthMeters: 0.2, hasHandle: false }
                : { speakerCount: 1, widthMeters: 0.26, heightMeters: 0.18, depthMeters: 0.09, hasHandle: true };

      for (const grilleStyle of grilles) {
        assertHealthyRadio({
          radioStyle,
          ...baseDims,
          grilleStyle,
          hasAntenna: true,
          antennaLengthMeters: 0.3,
        });
      }
    }

    const noAnt = assertHealthyRadio({
      radioStyle: 'transistor-portable',
      widthMeters: 0.26,
      depthMeters: 0.1,
      hasAntenna: false,
    });
    const withAnt = assertHealthyRadio({
      radioStyle: 'transistor-portable',
      widthMeters: 0.26,
      depthMeters: 0.1,
      hasAntenna: true,
      antennaLengthMeters: 0.34,
    });
    assert.ok(
      withAnt.metadata.bounds.max[1] > noAnt.metadata.bounds.max[1] + 0.2,
      'Extended whip antenna must raise upper Y bound cleanly above enclosure top',
    );

    const boomboxNoEq = assertHealthyRadio({
      radioStyle: 'boombox',
      speakerCount: 2,
      widthMeters: 0.54,
      heightMeters: 0.3,
      depthMeters: 0.16,
      hasHandle: true,
      hasEqualizer: false,
    });
    assert.ok(
      boomboxNoEq.parts.some((p) => p.partId === 'radio-cassette-glass'),
      'Boombox must emit smoked cassette door glass part radio-cassette-glass',
    );
    const boomboxEq = assertHealthyRadio({
      radioStyle: 'boombox',
      speakerCount: 2,
      widthMeters: 0.54,
      heightMeters: 0.3,
      depthMeters: 0.16,
      hasHandle: true,
      hasEqualizer: true,
    });
    assert.ok(
      boomboxEq.metrics.triangleCount > boomboxNoEq.metrics.triangleCount,
      'Enabling hasEqualizer on boombox must add 5-band slider bank triangles',
    );

    const shortwaveNoEq = assertHealthyRadio({
      radioStyle: 'shortwave-receiver',
      speakerCount: 1,
      widthMeters: 0.38,
      heightMeters: 0.24,
      depthMeters: 0.2,
      hasHandle: false,
      hasEqualizer: false,
    });
    const shortwaveEq = assertHealthyRadio({
      radioStyle: 'shortwave-receiver',
      speakerCount: 1,
      widthMeters: 0.38,
      heightMeters: 0.24,
      depthMeters: 0.2,
      hasHandle: false,
      hasEqualizer: true,
    });
    assert.ok(
      shortwaveEq.metrics.triangleCount > shortwaveNoEq.metrics.triangleCount,
      'Enabling hasEqualizer on shortwave-receiver must add 5-band slider bank triangles',
    );

    const boomboxGlb = exportAssetToGlb(boomboxEq);
    const view = new DataView(boomboxGlb.buffer, boomboxGlb.byteOffset, boomboxGlb.byteLength);
    const jsonLen = view.getUint32(12, true);
    const gltfJson = JSON.parse(new TextDecoder().decode(boomboxGlb.subarray(20, 20 + jsonLen))) as {
      materials?: { alphaMode?: string }[];
    };
    assert.ok(
      (gltfJson.materials ?? []).some((m) => m.alphaMode === 'BLEND'),
      'Boombox GLB must preserve alphaMode === BLEND for smoked cassette glass',
    );
  });

  it('validates and generates all 10 official radio presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(RADIO_PRESETS.length, 10);
    assert.equal(RADIO_PRESETS[0]?.id, 'base-neutral');

    for (const preset of RADIO_PRESETS) {
      const asset = assertHealthyRadio(preset.parameters, {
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

    const neutral = RADIO_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid radio configs with didactic Portuguese hints and relatedPaths', () => {
    const monoBoombox = validateRadioSemantics({
      ...RADIO_DEFAULT_PARAMETERS,
      radioStyle: 'boombox',
      speakerCount: 1,
      widthMeters: 0.34,
    });
    const d1 = monoBoombox.find((d) => d.code === 'RADIO_BOOMBOX_REQUIRES_STEREO');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.radioStyle'));

    const cathedralHandle = validateRadioSemantics({
      ...RADIO_DEFAULT_PARAMETERS,
      radioStyle: 'vintage-cathedral',
      speakerCount: 1,
      hasHandle: true,
    });
    assert.ok(cathedralHandle.some((d) => d.code === 'RADIO_CATHEDRAL_CONSTRAINTS'));

    const giantPortable = validateRadioSemantics({
      ...RADIO_DEFAULT_PARAMETERS,
      radioStyle: 'transistor-portable',
      widthMeters: 0.58,
      depthMeters: 0.22,
    });
    assert.ok(giantPortable.some((d) => d.code === 'RADIO_PORTABLE_TOO_LARGE'));

    const badMidcentury = validateRadioSemantics({
      ...RADIO_DEFAULT_PARAMETERS,
      radioStyle: 'midcentury-tabletop',
      widthMeters: 0.24,
      hasHandle: true,
    });
    assert.ok(badMidcentury.some((d) => d.code === 'RADIO_MIDCENTURY_CONSTRAINTS'));

    const badShortwave = validateRadioSemantics({
      ...RADIO_DEFAULT_PARAMETERS,
      radioStyle: 'shortwave-receiver',
      speakerCount: 2,
      depthMeters: 0.09,
      hasHandle: true,
    });
    assert.ok(badShortwave.some((d) => d.code === 'RADIO_SHORTWAVE_CONSTRAINTS'));

    const cathedralEq = validateRadioSemantics({
      ...RADIO_DEFAULT_PARAMETERS,
      radioStyle: 'vintage-cathedral',
      speakerCount: 1,
      hasHandle: false,
      hasEqualizer: true,
    });
    assert.ok(cathedralEq.some((d) => d.code === 'RADIO_EQUALIZER_INCOMPATIBLE'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<RadioParameters> = {
        radioStyle: 'boombox',
        speakerCount: 2,
        widthMeters: 0.54,
        heightMeters: 0.3,
        depthMeters: 0.16,
        hasHandle: true,
        hasAntenna: true,
        grilleStyle: 'perforated',
      };
      const lod0 = assertHealthyRadio(params, { style, lod: 0 });
      const lod1 = assertHealthyRadio(params, { style, lod: 1 });
      const lod2 = assertHealthyRadio(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultRadioRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = RADIO_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = RADIO_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateRadioAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateRadioAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['radioStyle', 'speakerCount'],
      parameters: {
        ...baseRecipe.parameters,
        radioStyle: 'boombox' as const,
        speakerCount: 2,
        widthMeters: 0.54,
      },
    };
    const lockedOut = RADIO_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-radio');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.radioStyle, 'boombox');
    assert.equal(lockedOut.parameters.speakerCount, 2);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-radio-${i}`;
      const outcome = RADIO_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateRadioAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
