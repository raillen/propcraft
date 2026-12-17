import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateMicrowaveAsset } from '../src/generators/appliances/microwave/generate';
import { MICROWAVE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  MICROWAVE_DEFAULT_PARAMETERS,
  MICROWAVE_PRESETS,
  type MicrowaveParameters,
  type MicrowaveStyle,
  createDefaultMicrowaveRecipe,
  validateMicrowaveSemantics,
} from '../src/model/families/appliances/microwave';

function assertHealthyMicrowave(
  params: Partial<MicrowaveParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateMicrowaveAsset> {
  const base = createDefaultMicrowaveRecipe(options.lod ?? 0, options.seed ?? 'microwave-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...MICROWAVE_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = MICROWAVE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid microwave recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateMicrowaveAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for microwave: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected microwave Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'microwave-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'microwave-door'));
  assert.ok(asset.parts.some((p) => p.partId === 'microwave-door-glass'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: appliances.microwave', () => {
  it('supports all 5 microwave architectures, articulated left-hinged door swing, and interior glass turntable', () => {
    const configs: readonly Partial<MicrowaveParameters>[] = [
      { microwaveStyle: 'countertop-handle', widthMeters: 0.5, depthMeters: 0.38, heightMeters: 0.3, doorOpenDegrees: 0 },
      { microwaveStyle: 'push-button-latch', widthMeters: 0.48, depthMeters: 0.36, heightMeters: 0.28, doorOpenDegrees: 0 },
      { microwaveStyle: 'retro-dial', widthMeters: 0.48, depthMeters: 0.36, heightMeters: 0.3, doorOpenDegrees: 0 },
      { microwaveStyle: 'built-in-trim', widthMeters: 0.6, depthMeters: 0.42, heightMeters: 0.36, doorOpenDegrees: 0 },
      { microwaveStyle: 'compact-solo', widthMeters: 0.44, depthMeters: 0.34, heightMeters: 0.26, doorOpenDegrees: 65 },
    ];

    const seenStyles = new Set<MicrowaveStyle>();
    for (const cfg of configs) {
      const asset = assertHealthyMicrowave(cfg);
      if (cfg.microwaveStyle) {
        seenStyles.add(cfg.microwaveStyle);
      }
      assert.ok(
        asset.parts.some((p) => p.partId === 'microwave-turntable'),
        'Microwave with hasTurnTable=true must emit glass turntable mesh',
      );
    }
    assert.equal(seenStyles.size, 5);

    const closed = assertHealthyMicrowave({ doorOpenDegrees: 0, widthMeters: 0.5, depthMeters: 0.38 });
    const open = assertHealthyMicrowave({ doorOpenDegrees: 75, widthMeters: 0.5, depthMeters: 0.38 });
    assert.ok(
      open.metadata.bounds.max[2] > closed.metadata.bounds.max[2] + 0.18,
      'Swinging the left-hinged door open must project forward in +Z beyond closed depth',
    );

    const withVentAndGrill = assertHealthyMicrowave({
      microwaveStyle: 'countertop-handle',
      widthMeters: 0.56,
      depthMeters: 0.4,
      heightMeters: 0.32,
      doorOpenDegrees: 55,
      hasGrillRack: true,
      hasTopVentHood: true,
    });
    assert.ok(
      withVentAndGrill.metadata.bounds.max[1] > closed.metadata.bounds.max[1] + 0.035,
      'Over-the-range exhaust brow must rise above the base cabinet roof height',
    );
    assert.ok(
      withVentAndGrill.metrics.triangleCount > closed.metrics.triangleCount,
      'Grill rack and exhaust brow should add geometric detail cleanly',
    );
  });

  it('validates and generates all 10 official microwave presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(MICROWAVE_PRESETS.length, 10);
    assert.equal(MICROWAVE_PRESETS[0]?.id, 'base-neutral');

    for (const preset of MICROWAVE_PRESETS) {
      const asset = assertHealthyMicrowave(preset.parameters, {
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

    const neutral = MICROWAVE_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid microwave configs with didactic Portuguese hints and relatedPaths', () => {
    const narrowCavity = validateMicrowaveSemantics({
      ...MICROWAVE_DEFAULT_PARAMETERS,
      widthMeters: 0.3,
    });
    const d1 = narrowCavity.find((d) => d.code === 'MICROWAVE_CAVITY_WIDTH_TOO_NARROW');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.microwaveStyle'));

    const shallowCavity = validateMicrowaveSemantics({
      ...MICROWAVE_DEFAULT_PARAMETERS,
      depthMeters: 0.22,
    });
    assert.ok(shallowCavity.some((d) => d.code === 'MICROWAVE_CAVITY_DEPTH_TOO_SHALLOW'));

    const narrowBuiltIn = validateMicrowaveSemantics({
      ...MICROWAVE_DEFAULT_PARAMETERS,
      microwaveStyle: 'built-in-trim',
      widthMeters: 0.44,
    });
    assert.ok(narrowBuiltIn.some((d) => d.code === 'MICROWAVE_BUILTIN_MIN_WIDTH'));

    const badDoorAngle = validateMicrowaveSemantics({
      ...MICROWAVE_DEFAULT_PARAMETERS,
      doorOpenDegrees: 140,
    });
    assert.ok(badDoorAngle.some((d) => d.code === 'MICROWAVE_DOOR_CLEARANCE'));

    const crampedGrill = validateMicrowaveSemantics({
      ...MICROWAVE_DEFAULT_PARAMETERS,
      widthMeters: 0.44,
      heightMeters: 0.24,
      hasGrillRack: true,
    });
    const dGrill = crampedGrill.find((d) => d.code === 'MICROWAVE_GRILL_RACK_CLEARANCE');
    assert.ok(dGrill);
    assert.ok(dGrill.hint && dGrill.hint.length > 5);

    const builtInVent = validateMicrowaveSemantics({
      ...MICROWAVE_DEFAULT_PARAMETERS,
      microwaveStyle: 'built-in-trim',
      widthMeters: 0.6,
      hasTopVentHood: true,
    });
    assert.ok(builtInVent.some((d) => d.code === 'MICROWAVE_VENT_BUILTIN_CONFLICT'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<MicrowaveParameters> = {
        microwaveStyle: 'countertop-handle',
        widthMeters: 0.5,
        depthMeters: 0.38,
        heightMeters: 0.3,
        doorOpenDegrees: 30,
        hasTurnTable: true,
      };
      const lod0 = assertHealthyMicrowave(params, { style, lod: 0 });
      const lod1 = assertHealthyMicrowave(params, { style, lod: 1 });
      const lod2 = assertHealthyMicrowave(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultMicrowaveRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = MICROWAVE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = MICROWAVE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateMicrowaveAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateMicrowaveAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['microwaveStyle', 'doorOpenDegrees'],
      parameters: {
        ...baseRecipe.parameters,
        microwaveStyle: 'built-in-trim' as const,
        widthMeters: 0.58,
        doorOpenDegrees: 45,
      },
    };
    const lockedOut = MICROWAVE_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-microwave');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.microwaveStyle, 'built-in-trim');
    assert.equal(lockedOut.parameters.doorOpenDegrees, 45);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-microwave-${i}`;
      const outcome = MICROWAVE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateMicrowaveAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
