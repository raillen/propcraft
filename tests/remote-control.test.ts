import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateRemoteControlAsset } from '../src/generators/electronics/remote-control/generate';
import { REMOTE_CONTROL_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  REMOTE_CONTROL_DEFAULT_PARAMETERS,
  REMOTE_CONTROL_PRESETS,
  type RemoteControlParameters,
  type RemoteControlStyle,
  createDefaultRemoteControlRecipe,
  validateRemoteControlSemantics,
} from '../src/model/families/electronics/remote-control';

function assertHealthyRemoteControl(
  params: Partial<RemoteControlParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateRemoteControlAsset> {
  const base = createDefaultRemoteControlRecipe(options.lod ?? 0, options.seed ?? 'remote-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...REMOTE_CONTROL_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = REMOTE_CONTROL_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid remote control recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateRemoteControlAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for remote control: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected remote control Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'remote-body'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.remote-control', () => {
  it('supports all 5 remote architectures, flat vs docked cradle orientation, LCD screen, and keypad arrays', () => {
    const configs: readonly Partial<RemoteControlParameters>[] = [
      {
        remoteStyle: 'streaming-minimal',
        standStyle: 'flat',
        lengthMeters: 0.15,
        widthMeters: 0.042,
        thicknessMeters: 0.016,
        buttonRows: 2,
        hasScreen: false,
      },
      {
        remoteStyle: 'tv-standard',
        standStyle: 'flat',
        lengthMeters: 0.21,
        widthMeters: 0.048,
        thicknessMeters: 0.018,
        buttonRows: 5,
        hasScreen: false,
      },
      {
        remoteStyle: 'universal-pro',
        standStyle: 'cradle',
        lengthMeters: 0.225,
        widthMeters: 0.056,
        thicknessMeters: 0.02,
        buttonRows: 5,
        hasScreen: true,
      },
      {
        remoteStyle: 'ac-climate',
        standStyle: 'flat',
        lengthMeters: 0.165,
        widthMeters: 0.058,
        thicknessMeters: 0.018,
        buttonRows: 3,
        hasScreen: true,
      },
      {
        remoteStyle: 'retro-clicker',
        standStyle: 'flat',
        lengthMeters: 0.155,
        widthMeters: 0.056,
        thicknessMeters: 0.026,
        buttonRows: 1,
        hasScreen: false,
      },
    ];

    const seenStyles = new Set<RemoteControlStyle>();
    for (const cfg of configs) {
      const asset = assertHealthyRemoteControl(cfg);
      if (cfg.remoteStyle) {
        seenStyles.add(cfg.remoteStyle);
      }
      if (cfg.hasScreen) {
        assert.ok(
          asset.parts.some(
            (p) => p.partId === 'remote-screen-and-ir' && p.material.screenPattern === 'generic-ui',
          ),
          'Remote with hasScreen=true must emit top status LCD mesh',
        );
      }
      if (cfg.standStyle === 'cradle') {
        assert.ok(
          asset.parts.some((p) => p.partId === 'remote-buttons-and-stand') &&
            asset.metadata.bounds.max[1] > 0.1,
          'Remote with standStyle="cradle" must dock upright in charging cradle base',
        );
      }
    }
    assert.equal(seenStyles.size, 5);

    const flat = assertHealthyRemoteControl({ remoteStyle: 'universal-pro', standStyle: 'flat', lengthMeters: 0.22, widthMeters: 0.054, buttonRows: 4, hasScreen: true });
    const cradle = assertHealthyRemoteControl({ remoteStyle: 'universal-pro', standStyle: 'cradle', lengthMeters: 0.22, widthMeters: 0.054, buttonRows: 4, hasScreen: true });
    assert.ok(
      cradle.metadata.bounds.max[1] > flat.metadata.bounds.max[1] + 0.08,
      'Cradle stand must elevate remote upright significantly higher than laying flat',
    );

    const solarRemote = assertHealthyRemoteControl({
      remoteStyle: 'streaming-minimal',
      lengthMeters: 0.16,
      widthMeters: 0.042,
      buttonRows: 2,
      hasSolarStrip: true,
      hasShuttleWheel: true,
    });
    assert.ok(
      solarRemote.parts.some((p) => p.partId === 'remote-solar-panel'),
      'Remote with hasSolarStrip=true must emit photovoltaic solar panel part',
    );
  });

  it('validates and generates all 10 official remote control presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(REMOTE_CONTROL_PRESETS.length, 10);
    assert.equal(REMOTE_CONTROL_PRESETS[0]?.id, 'base-neutral');

    for (const preset of REMOTE_CONTROL_PRESETS) {
      const asset = assertHealthyRemoteControl(preset.parameters, {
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

    const neutral = REMOTE_CONTROL_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid remote control configs with didactic Portuguese hints and relatedPaths', () => {
    const bloatedStreaming = validateRemoteControlSemantics({
      ...REMOTE_CONTROL_DEFAULT_PARAMETERS,
      remoteStyle: 'streaming-minimal',
      buttonRows: 6,
      lengthMeters: 0.22,
    });
    const d1 = bloatedStreaming.find((d) => d.code === 'REMOTE_STREAMING_BUTTON_LIMIT');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.remoteStyle'));

    const acNoScreen = validateRemoteControlSemantics({
      ...REMOTE_CONTROL_DEFAULT_PARAMETERS,
      remoteStyle: 'ac-climate',
      hasScreen: false,
      lengthMeters: 0.16,
      widthMeters: 0.056,
    });
    assert.ok(acNoScreen.some((d) => d.code === 'REMOTE_AC_REQUIRES_SCREEN'));

    const retroWithScreen = validateRemoteControlSemantics({
      ...REMOTE_CONTROL_DEFAULT_PARAMETERS,
      remoteStyle: 'retro-clicker',
      hasScreen: true,
      buttonRows: 4,
      lengthMeters: 0.19,
    });
    assert.ok(retroWithScreen.some((d) => d.code === 'REMOTE_RETRO_NO_SCREEN'));

    const stubbyRemote = validateRemoteControlSemantics({
      ...REMOTE_CONTROL_DEFAULT_PARAMETERS,
      remoteStyle: 'tv-standard',
      lengthMeters: 0.12,
      widthMeters: 0.064,
      buttonRows: 6,
    });
    assert.ok(stubbyRemote.some((d) => d.code === 'REMOTE_DIMENSIONS_RATIO'));

    const acShuttle = validateRemoteControlSemantics({
      ...REMOTE_CONTROL_DEFAULT_PARAMETERS,
      remoteStyle: 'ac-climate',
      hasScreen: true,
      hasShuttleWheel: true,
      lengthMeters: 0.17,
      widthMeters: 0.056,
    });
    const dShuttle = acShuttle.find((d) => d.code === 'REMOTE_SHUTTLE_INCOMPATIBLE');
    assert.ok(dShuttle);
    assert.ok(dShuttle.hint && dShuttle.hint.length > 5);

    const retroSolar = validateRemoteControlSemantics({
      ...REMOTE_CONTROL_DEFAULT_PARAMETERS,
      remoteStyle: 'retro-clicker',
      hasScreen: false,
      buttonRows: 1,
      hasSolarStrip: true,
      lengthMeters: 0.16,
      widthMeters: 0.056,
    });
    assert.ok(retroSolar.some((d) => d.code === 'REMOTE_SOLAR_RETRO_INCOMPATIBLE'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<RemoteControlParameters> = {
        remoteStyle: 'tv-standard',
        standStyle: 'flat',
        lengthMeters: 0.21,
        widthMeters: 0.048,
        thicknessMeters: 0.018,
        buttonRows: 5,
        hasScreen: false,
      };
      const lod0 = assertHealthyRemoteControl(params, { style, lod: 0 });
      const lod1 = assertHealthyRemoteControl(params, { style, lod: 1 });
      const lod2 = assertHealthyRemoteControl(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultRemoteControlRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = REMOTE_CONTROL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = REMOTE_CONTROL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateRemoteControlAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateRemoteControlAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['remoteStyle', 'standStyle'],
      parameters: {
        ...baseRecipe.parameters,
        remoteStyle: 'ac-climate' as const,
        standStyle: 'cradle' as const,
        hasScreen: true,
        lengthMeters: 0.18,
        widthMeters: 0.056,
        buttonRows: 3,
      },
    };
    const lockedOut = REMOTE_CONTROL_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-remote');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.remoteStyle, 'ac-climate');
    assert.equal(lockedOut.parameters.standStyle, 'cradle');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-remote-${i}`;
      const outcome = REMOTE_CONTROL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateRemoteControlAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
