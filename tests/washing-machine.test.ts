import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateWashingMachineAsset } from '../src/generators/appliances/washing-machine/generate';
import { WASHING_MACHINE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  WASHING_MACHINE_DEFAULT_PARAMETERS,
  WASHING_MACHINE_PRESETS,
  type WasherDoorRimStyle,
  type WasherGlassTint,
  type WasherPanelLayout,
  type WasherStyle,
  type WashingMachineParameters,
  createDefaultWashingMachineRecipe,
  validateWashingMachineSemantics,
} from '../src/model/families/appliances/washing-machine';

function assertHealthyWasher(
  params: Partial<WashingMachineParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateWashingMachineAsset> {
  const base = createDefaultWashingMachineRecipe(options.lod ?? 0, options.seed ?? 'washer-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...WASHING_MACHINE_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = WASHING_MACHINE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid washer recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateWashingMachineAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for washing-machine: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected washing-machine Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'washer-body'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: appliances.washing-machine', () => {
  it('supports all 7 washer architectures, porthole glass/drum/gasket assemblies, door swing, detergent drawer, and pedestal', () => {
    const configs: readonly Partial<WashingMachineParameters>[] = [
      { washerStyle: 'front-load', widthMeters: 0.6, depthMeters: 0.6, heightMeters: 0.86 },
      { washerStyle: 'top-load', widthMeters: 0.64, depthMeters: 0.66, heightMeters: 0.98, doorOpenDegrees: 40 },
      { washerStyle: 'washer-dryer-combo', widthMeters: 0.6, depthMeters: 0.56, heightMeters: 0.86 },
      { washerStyle: 'stacked-laundry', widthMeters: 0.64, depthMeters: 0.68, heightMeters: 1.72 },
      { washerStyle: 'retro-wringer', widthMeters: 0.56, depthMeters: 0.56, heightMeters: 0.96 },
      { washerStyle: 'commercial-laundromat', widthMeters: 0.68, depthMeters: 0.68, heightMeters: 1.04, hasPedestal: true },
      { washerStyle: 'twin-tub', widthMeters: 0.74, depthMeters: 0.48, heightMeters: 0.88, drawerOpenRatio: 0 },
    ];

    const seenStyles = new Set<WasherStyle>();
    for (const cfg of configs) {
      const asset = assertHealthyWasher(cfg);
      if (cfg.washerStyle) {
        seenStyles.add(cfg.washerStyle);
      }
      assert.ok(
        asset.parts.some((p) => p.partId === 'washer-drum'),
        `${cfg.washerStyle}: Washer with hasInternalDrum=true must emit perforated drum mesh`,
      );
      if (cfg.washerStyle !== 'retro-wringer') {
        const glassPart = asset.parts.find((p) => p.partId === 'washer-glass');
        assert.ok(
          glassPart && glassPart.mesh.indices.length > 0,
          `${cfg.washerStyle}: Must emit real optical glass window/lid mesh`,
        );
      }
    }
    assert.equal(seenStyles.size, 7);

    // Front-load must emit rubber gasket, perforated steel drum surface detail, and front-facing concave glass
    const closed = assertHealthyWasher({ doorOpenDegrees: 0, drawerOpenRatio: 0 });
    const drumPart = closed.parts.find((p) => p.partId === 'washer-drum');
    const gasketPart = closed.parts.find((p) => p.partId === 'washer-gasket');
    const glassPart = closed.parts.find((p) => p.partId === 'washer-glass');
    const ledPart = closed.parts.find((p) => p.partId === 'washer-leds');
    assert.equal(drumPart?.material.surfaceDetail, 'perforated-drum');
    assert.equal(gasketPart?.material.surfaceDetail, 'rubber-gasket');
    assert.equal(ledPart?.material.screenPattern, 'washer-display');
    assert.ok(glassPart && glassPart.mesh.indices.length >= 60);

    // Verify concave glass normals predominantly face +Z (toward the viewer, not backface-culled!)
    let positiveZNormalCount = 0;
    const totalGlassVerts = glassPart.mesh.normals.length / 3;
    for (let i = 2; i < glassPart.mesh.normals.length; i += 3) {
      if ((glassPart.mesh.normals[i] ?? 0) > 0.05) {
        positiveZNormalCount += 1;
      }
    }
    assert.ok(
      positiveZNormalCount > totalGlassVerts * 0.5,
      `Concave glass porthole normals must face +Z toward camera (${positiveZNormalCount}/${totalGlassVerts})`,
    );

    const openDoorAndDrawer = assertHealthyWasher({ doorOpenDegrees: 70, drawerOpenRatio: 0.7 });
    assert.ok(
      openDoorAndDrawer.metadata.bounds.max[2] > closed.metadata.bounds.max[2] + 0.14,
      'Opening porthole door & detergent drawer must project forward in +Z beyond closed cabinet depth',
    );

    const withPedestal = assertHealthyWasher({
      washerStyle: 'front-load',
      heightMeters: 1.08,
      hasPedestal: true,
    });
    assert.ok(
      withPedestal.metadata.bounds.max[1] > closed.metadata.bounds.max[1] + 0.18,
      'Adding storage pedestal must elevate cabinet height accordingly',
    );
  });

  it('supports all door rim styles, glass tints, panel layouts, drain filter hatch, and rear plumbing', () => {
    const rimStyles: readonly WasherDoorRimStyle[] = [
      'modern-chrome',
      'smoked-acrylic',
      'matte-minimal',
      'riveted-industrial',
    ];
    for (const doorRimStyle of rimStyles) {
      const asset = assertHealthyWasher({ doorRimStyle });
      assert.ok(asset.parts.some((p) => p.partId === 'washer-glass'));
    }

    const glassTints: readonly WasherGlassTint[] = ['clear', 'smoked', 'aqua'];
    const tintHexes = new Set<string>();
    for (const glassTint of glassTints) {
      const asset = assertHealthyWasher({ glassTint });
      const glass = asset.parts.find((p) => p.partId === 'washer-glass');
      assert.ok(glass);
      tintHexes.add(glass.material.baseColor);
    }
    assert.equal(tintHexes.size, 3, 'Each glassTint option must visibly differentiate glass color');

    const layouts: readonly WasherPanelLayout[] = ['center-dial', 'dial-right', 'full-touch'];
    for (const panelLayout of layouts) {
      const asset = assertHealthyWasher({ panelLayout });
      assert.ok(asset.parts.some((p) => p.partId === 'washer-leds'));
    }

    const withDetails = assertHealthyWasher({
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
    });
    const withoutDetails = assertHealthyWasher({
      hasDrainFilterHatch: false,
      hasRearPlumbing: false,
    });
    assert.ok(
      withDetails.metrics.triangleCount > withoutDetails.metrics.triangleCount,
      'Enabling drain filter hatch & rear plumbing must add real geometry',
    );
    assert.ok(
      withDetails.metadata.bounds.min[2] < withoutDetails.metadata.bounds.min[2] - 0.015,
      'Rear plumbing hoses & valves must extend cleanly behind rear cabinet wall',
    );
  });

  it('validates and generates all 15 official washing-machine presets within medium LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(WASHING_MACHINE_PRESETS.length, 15);
    assert.equal(WASHING_MACHINE_PRESETS[0]?.id, 'base-neutral');

    for (const preset of WASHING_MACHINE_PRESETS) {
      const asset = assertHealthyWasher(preset.parameters, {
        style: preset.artisticStyle,
        ...(preset.designStyle ? { designStyle: preset.designStyle } : {}),
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget (<= 12000): ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = WASHING_MACHINE_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid washer configs with didactic Portuguese hints and relatedPaths', () => {
    const tooCompact = validateWashingMachineSemantics({
      ...WASHING_MACHINE_DEFAULT_PARAMETERS,
      widthMeters: 0.36,
    });
    const d1 = tooCompact.find((d) => d.code === 'WASHER_PROPORTIONS_TOO_COMPACT');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.hasInternalDrum'));

    const narrowTwinTub = validateWashingMachineSemantics({
      ...WASHING_MACHINE_DEFAULT_PARAMETERS,
      washerStyle: 'twin-tub',
      widthMeters: 0.56,
      drawerOpenRatio: 0,
    });
    const dTwin = narrowTwinTub.find((d) => d.code === 'WASHER_TWIN_TUB_MIN_WIDTH');
    assert.ok(dTwin);
    assert.ok(dTwin.hint && dTwin.hint.length > 5);
    assert.ok((dTwin.relatedPaths ?? []).includes('parameters.washerStyle'));

    const shortStack = validateWashingMachineSemantics({
      ...WASHING_MACHINE_DEFAULT_PARAMETERS,
      washerStyle: 'stacked-laundry',
      heightMeters: 0.9,
    });
    assert.ok(shortStack.some((d) => d.code === 'WASHER_STACKED_MIN_HEIGHT'));

    const tallSingle = validateWashingMachineSemantics({
      ...WASHING_MACHINE_DEFAULT_PARAMETERS,
      washerStyle: 'front-load',
      heightMeters: 1.5,
    });
    assert.ok(tallSingle.some((d) => d.code === 'WASHER_SINGLE_MAX_HEIGHT'));

    const badPedestal = validateWashingMachineSemantics({
      ...WASHING_MACHINE_DEFAULT_PARAMETERS,
      washerStyle: 'top-load',
      hasPedestal: true,
    });
    assert.ok(badPedestal.some((d) => d.code === 'WASHER_PEDESTAL_CONFLICT'));

    const badDrawer = validateWashingMachineSemantics({
      ...WASHING_MACHINE_DEFAULT_PARAMETERS,
      washerStyle: 'twin-tub',
      widthMeters: 0.72,
      drawerOpenRatio: 0.5,
    });
    assert.ok(badDrawer.some((d) => d.code === 'WASHER_DRAWER_CONFLICT'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within medium budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<WashingMachineParameters> = {
        washerStyle: 'front-load',
        widthMeters: 0.6,
        depthMeters: 0.6,
        heightMeters: 0.86,
        doorOpenDegrees: 25,
        hasInternalDrum: true,
      };
      const lod0 = assertHealthyWasher(params, { style, lod: 0 });
      const lod1 = assertHealthyWasher(params, { style, lod: 1 });
      const lod2 = assertHealthyWasher(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultWashingMachineRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = WASHING_MACHINE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = WASHING_MACHINE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateWashingMachineAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateWashingMachineAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['washerStyle', 'doorOpenDegrees'],
      parameters: {
        ...baseRecipe.parameters,
        washerStyle: 'stacked-laundry' as const,
        heightMeters: 1.7,
        doorOpenDegrees: 35,
      },
    };
    const lockedOut = WASHING_MACHINE_FAMILY_DESCRIPTOR.randomizeParameters(
      lockedRecipe,
      'lock-seed-washer',
    );
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.washerStyle, 'stacked-laundry');
    assert.equal(lockedOut.parameters.doorOpenDegrees, 35);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-washer-${i}`;
      const outcome = WASHING_MACHINE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateWashingMachineAsset({
        ...baseRecipe,
        seed,
        parameters: outcome.parameters,
      });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
