import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateSpeakerAsset } from '../src/generators/electronics/speaker/generate';
import { SPEAKER_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  SPEAKER_DEFAULT_PARAMETERS,
  SPEAKER_PRESETS,
  type SpeakerDriverConfig,
  type SpeakerGrilleStyle,
  type SpeakerParameters,
  type SpeakerStyle,
  createDefaultSpeakerRecipe,
  validateSpeakerSemantics,
} from '../src/model/families/electronics/speaker';

function assertHealthySpeaker(
  params: Partial<SpeakerParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateSpeakerAsset> {
  const base = createDefaultSpeakerRecipe(options.lod ?? 0, options.seed ?? 'speaker-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...SPEAKER_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = SPEAKER_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid speaker recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateSpeakerAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for speaker: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected speaker Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'speaker-cabinet'));
  assert.ok(asset.parts.some((p) => p.partId === 'speaker-drivers-and-grille'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.speaker', () => {
  it('supports all 5 speaker architectures, driver configurations, grilles, bass ports, and isolation stands', () => {
    const styles: readonly SpeakerStyle[] = [
      'studio-monitor',
      'bookshelf',
      'floorstanding-tower',
      'portable-cylinder',
      'vintage-hi-fi',
    ];
    const grilles: readonly SpeakerGrilleStyle[] = ['open', 'cloth-frame', 'metal-mesh'];

    for (const speakerStyle of styles) {
      const cfg: { driverConfig: SpeakerDriverConfig; widthMeters: number; heightMeters: number; depthMeters: number } =
        speakerStyle === 'floorstanding-tower'
          ? { driverConfig: '3-way', widthMeters: 0.22, heightMeters: 0.96, depthMeters: 0.3 }
          : speakerStyle === 'portable-cylinder'
            ? { driverConfig: 'full-range', widthMeters: 0.11, heightMeters: 0.24, depthMeters: 0.11 }
            : speakerStyle === 'vintage-hi-fi'
              ? { driverConfig: '3-way', widthMeters: 0.36, heightMeters: 0.56, depthMeters: 0.28 }
              : speakerStyle === 'bookshelf'
                ? { driverConfig: '2-way', widthMeters: 0.19, heightMeters: 0.32, depthMeters: 0.24 }
                : { driverConfig: '2-way', widthMeters: 0.21, heightMeters: 0.34, depthMeters: 0.24 };

      for (const grilleStyle of grilles) {
        assertHealthySpeaker({
          speakerStyle,
          ...cfg,
          grilleStyle,
          hasBassPort: true,
          hasIsolationStand: true,
          isPoweredLit: true,
        });
      }
    }

    const noStand = assertHealthySpeaker({
      speakerStyle: 'vintage-hi-fi',
      driverConfig: '3-way',
      widthMeters: 0.34,
      heightMeters: 0.5,
      depthMeters: 0.26,
      hasIsolationStand: false,
    });
    const withStand = assertHealthySpeaker({
      speakerStyle: 'vintage-hi-fi',
      driverConfig: '3-way',
      widthMeters: 0.34,
      heightMeters: 0.5,
      depthMeters: 0.26,
      hasIsolationStand: true,
    });
    assert.ok(
      withStand.metadata.bounds.max[1] > noStand.metadata.bounds.max[1] + 0.03,
      'Vintage tilt floor stand must lift cabinet height cleanly above Y = 0',
    );

    const flushBookshelf = assertHealthySpeaker({
      speakerStyle: 'bookshelf',
      driverConfig: '2-way',
      grilleStyle: 'open',
      waveguideStyle: 'flush',
    });
    const ellipticalBookshelf = assertHealthySpeaker({
      speakerStyle: 'bookshelf',
      driverConfig: '2-way',
      grilleStyle: 'open',
      waveguideStyle: 'elliptical-waveguide',
    });
    assert.ok(
      ellipticalBookshelf.metrics.triangleCount > flushBookshelf.metrics.triangleCount,
      'Elliptical waveguide must add sculpted dish geometry over flush tweeter mount',
    );

    const flushVintage = assertHealthySpeaker({
      speakerStyle: 'vintage-hi-fi',
      driverConfig: '3-way',
      widthMeters: 0.36,
      heightMeters: 0.56,
      depthMeters: 0.28,
      grilleStyle: 'open',
      waveguideStyle: 'flush',
    });
    const hornVintage = assertHealthySpeaker({
      speakerStyle: 'vintage-hi-fi',
      driverConfig: '3-way',
      widthMeters: 0.36,
      heightMeters: 0.56,
      depthMeters: 0.28,
      grilleStyle: 'open',
      waveguideStyle: 'vintage-horn',
    });
    assert.ok(
      hornVintage.metrics.triangleCount > flushVintage.metrics.triangleCount,
      'Vintage horn waveguide must add sectoral horn throat and phase plug triangles',
    );
  });

  it('validates and generates all 10 official speaker presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(SPEAKER_PRESETS.length, 10);
    assert.equal(SPEAKER_PRESETS[0]?.id, 'base-neutral');

    for (const preset of SPEAKER_PRESETS) {
      const asset = assertHealthySpeaker(preset.parameters, {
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

    const neutral = SPEAKER_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid speaker configs with didactic Portuguese hints and relatedPaths', () => {
    const shortTower = validateSpeakerSemantics({
      ...SPEAKER_DEFAULT_PARAMETERS,
      speakerStyle: 'floorstanding-tower',
      driverConfig: 'full-range',
      heightMeters: 0.4,
    });
    const d1 = shortTower.find((d) => d.code === 'SPEAKER_TOWER_CONSTRAINTS');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.speakerStyle'));

    const tallBookshelf = validateSpeakerSemantics({
      ...SPEAKER_DEFAULT_PARAMETERS,
      speakerStyle: 'bookshelf',
      heightMeters: 0.85,
    });
    assert.ok(tallBookshelf.some((d) => d.code === 'SPEAKER_COMPACT_TOO_TALL'));

    const badPortable = validateSpeakerSemantics({
      ...SPEAKER_DEFAULT_PARAMETERS,
      speakerStyle: 'portable-cylinder',
      driverConfig: '2-way',
      widthMeters: 0.34,
    });
    assert.ok(badPortable.some((d) => d.code === 'SPEAKER_PORTABLE_CONSTRAINTS'));

    const shortThreeWay = validateSpeakerSemantics({
      ...SPEAKER_DEFAULT_PARAMETERS,
      speakerStyle: 'bookshelf',
      driverConfig: '3-way',
      heightMeters: 0.24,
    });
    assert.ok(shortThreeWay.some((d) => d.code === 'SPEAKER_THREE_WAY_MIN_HEIGHT'));

    const fullRangeWaveguide = validateSpeakerSemantics({
      ...SPEAKER_DEFAULT_PARAMETERS,
      speakerStyle: 'bookshelf',
      driverConfig: 'full-range',
      waveguideStyle: 'elliptical-waveguide',
    });
    assert.ok(fullRangeWaveguide.some((d) => d.code === 'SPEAKER_WAVEGUIDE_INCOMPATIBLE'));

    const portableHorn = validateSpeakerSemantics({
      ...SPEAKER_DEFAULT_PARAMETERS,
      speakerStyle: 'portable-cylinder',
      driverConfig: 'full-range',
      widthMeters: 0.11,
      heightMeters: 0.24,
      depthMeters: 0.11,
      waveguideStyle: 'vintage-horn',
    });
    assert.ok(portableHorn.some((d) => d.code === 'SPEAKER_WAVEGUIDE_INCOMPATIBLE'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<SpeakerParameters> = {
        speakerStyle: 'floorstanding-tower',
        driverConfig: '3-way',
        widthMeters: 0.22,
        heightMeters: 0.96,
        depthMeters: 0.3,
        grilleStyle: 'metal-mesh',
        hasBassPort: true,
        hasIsolationStand: true,
        isPoweredLit: true,
      };
      const lod0 = assertHealthySpeaker(params, { style, lod: 0 });
      const lod1 = assertHealthySpeaker(params, { style, lod: 1 });
      const lod2 = assertHealthySpeaker(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultSpeakerRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = SPEAKER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = SPEAKER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateSpeakerAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateSpeakerAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['speakerStyle', 'driverConfig'],
      parameters: {
        ...baseRecipe.parameters,
        speakerStyle: 'floorstanding-tower' as const,
        driverConfig: '3-way' as const,
        heightMeters: 0.96,
      },
    };
    const lockedOut = SPEAKER_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-speaker');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.speakerStyle, 'floorstanding-tower');
    assert.equal(lockedOut.parameters.driverConfig, '3-way');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-speaker-${i}`;
      const outcome = SPEAKER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateSpeakerAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
