import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateBlenderAsset } from '../src/generators/appliances/blender/generate';
import { BLENDER_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  BLENDER_DEFAULT_PARAMETERS,
  BLENDER_PRESETS,
  type BlenderParameters,
  type BlenderStyle,
  createDefaultBlenderRecipe,
  validateBlenderSemantics,
} from '../src/model/families/appliances/blender';

function assertHealthyBlender(
  params: Partial<BlenderParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateBlenderAsset> {
  const base = createDefaultBlenderRecipe(options.lod ?? 0, options.seed ?? 'blender-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...BLENDER_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = BLENDER_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid blender recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateBlenderAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for blender: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected blender Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'blender-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'blender-pitcher'));
  assert.ok(asset.parts.some((p) => p.partId === 'blender-blades'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: appliances.blender', () => {
  it('supports all 5 blender architectures, smoothie liquid fill level, and pro tamper stick', () => {
    const configs: readonly Partial<BlenderParameters>[] = [
      { blenderStyle: 'classic-tall', widthMeters: 0.18, depthMeters: 0.18, heightMeters: 0.4 },
      { blenderStyle: 'high-power-pro', widthMeters: 0.21, depthMeters: 0.22, heightMeters: 0.46, hasTamperStick: true },
      { blenderStyle: 'retro-beehive', widthMeters: 0.18, depthMeters: 0.18, heightMeters: 0.4 },
      { blenderStyle: 'personal-cup', widthMeters: 0.14, depthMeters: 0.14, heightMeters: 0.32 },
      { blenderStyle: 'vacuum-quiet-shield', widthMeters: 0.22, depthMeters: 0.24, heightMeters: 0.44 },
    ];

    const seenStyles = new Set<BlenderStyle>();
    for (const cfg of configs) {
      const asset = assertHealthyBlender(cfg);
      if (cfg.blenderStyle) {
        seenStyles.add(cfg.blenderStyle);
      }
      assert.ok(
        asset.parts.some((p) => p.partId === 'blender-liquid'),
        'Blender with fillRatio > 0 must emit liquid contents mesh',
      );
    }
    assert.equal(seenStyles.size, 5);

    const empty = assertHealthyBlender({ fillRatio: 0 });
    assert.equal(
      empty.parts.some((p) => p.partId === 'blender-liquid'),
      false,
      'Empty blender should omit liquid contents mesh',
    );

    const proNoTamper = assertHealthyBlender({
      blenderStyle: 'high-power-pro',
      widthMeters: 0.21,
      depthMeters: 0.22,
      heightMeters: 0.46,
      hasTamperStick: false,
    });
    const proTamper = assertHealthyBlender({
      blenderStyle: 'high-power-pro',
      widthMeters: 0.21,
      depthMeters: 0.22,
      heightMeters: 0.46,
      hasTamperStick: true,
    });
    assert.ok(
      proTamper.metadata.bounds.max[1] > proNoTamper.metadata.bounds.max[1] + 0.04,
      'Tamper wand must extend upward cleanly out of the lid',
    );
  });

  it('validates and generates all 10 official blender presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(BLENDER_PRESETS.length, 10);
    assert.equal(BLENDER_PRESETS[0]?.id, 'base-neutral');

    for (const preset of BLENDER_PRESETS) {
      const asset = assertHealthyBlender(preset.parameters, {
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

    const neutral = BLENDER_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid blender configs with didactic Portuguese hints and relatedPaths', () => {
    const oversizedPersonal = validateBlenderSemantics({
      ...BLENDER_DEFAULT_PARAMETERS,
      blenderStyle: 'personal-cup',
      heightMeters: 0.46,
    });
    const d1 = oversizedPersonal.find((d) => d.code === 'BLENDER_PERSONAL_MAX_DIMENSIONS');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.blenderStyle'));

    const tinyPro = validateBlenderSemantics({
      ...BLENDER_DEFAULT_PARAMETERS,
      blenderStyle: 'high-power-pro',
      heightMeters: 0.3,
    });
    assert.ok(tinyPro.some((d) => d.code === 'BLENDER_PRO_MIN_DIMENSIONS'));

    const badTamper = validateBlenderSemantics({
      ...BLENDER_DEFAULT_PARAMETERS,
      blenderStyle: 'classic-tall',
      hasTamperStick: true,
    });
    assert.ok(badTamper.some((d) => d.code === 'BLENDER_TAMPER_CONFLICT'));

    const unstableBase = validateBlenderSemantics({
      ...BLENDER_DEFAULT_PARAMETERS,
      widthMeters: 0.12,
      heightMeters: 0.5,
    });
    assert.ok(unstableBase.some((d) => d.code === 'BLENDER_BASE_STABILITY_RATIO'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<BlenderParameters> = {
        blenderStyle: 'classic-tall',
        widthMeters: 0.18,
        depthMeters: 0.18,
        heightMeters: 0.4,
        fillRatio: 0.4,
      };
      const lod0 = assertHealthyBlender(params, { style, lod: 0 });
      const lod1 = assertHealthyBlender(params, { style, lod: 1 });
      const lod2 = assertHealthyBlender(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultBlenderRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = BLENDER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = BLENDER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateBlenderAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateBlenderAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['blenderStyle', 'hasTamperStick'],
      parameters: {
        ...baseRecipe.parameters,
        blenderStyle: 'high-power-pro' as const,
        widthMeters: 0.21,
        depthMeters: 0.22,
        heightMeters: 0.46,
        hasTamperStick: true,
      },
    };
    const lockedOut = BLENDER_FAMILY_DESCRIPTOR.randomizeParameters(
      lockedRecipe,
      'lock-seed-blender',
    );
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.blenderStyle, 'high-power-pro');
    assert.equal(lockedOut.parameters.hasTamperStick, true);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-blender-${i}`;
      const outcome = BLENDER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateBlenderAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
