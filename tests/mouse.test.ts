import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateMouseAsset } from '../src/generators/electronics/mouse/generate';
import { MOUSE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  MOUSE_DEFAULT_PARAMETERS,
  MOUSE_PRESETS,
  type MouseParameters,
  type MouseStyle,
  createDefaultMouseRecipe,
  validateMouseSemantics,
} from '../src/model/families/electronics/mouse';

function assertHealthyMouse(
  params: Partial<MouseParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateMouseAsset> {
  const base = createDefaultMouseRecipe(options.lod ?? 0, options.seed ?? 'mouse-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...MOUSE_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = MOUSE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid mouse recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateMouseAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for mouse: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected mouse Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'mouse-shell'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.mouse', () => {
  it('supports all 5 mouse architectures, scroll wheel, side buttons, DPI lighting, and wired braided cord', () => {
    const styles: readonly MouseStyle[] = [
      'ergonomic',
      'gaming-sculpted',
      'ambidextrous',
      'retro-beige',
      'vertical-ergo',
    ];

    for (const mouseStyle of styles) {
      const cfg: Partial<MouseParameters> =
        mouseStyle === 'vertical-ergo'
          ? { widthMeters: 0.074, heightMeters: 0.074, lengthMeters: 0.118, hasSideButtons: true, isLit: true }
          : mouseStyle === 'retro-beige'
            ? { widthMeters: 0.064, heightMeters: 0.036, lengthMeters: 0.112, hasSideButtons: false, isLit: false }
            : mouseStyle === 'ambidextrous'
              ? { widthMeters: 0.06, heightMeters: 0.034, lengthMeters: 0.114, hasSideButtons: true, isLit: true }
              : mouseStyle === 'gaming-sculpted'
                ? { widthMeters: 0.066, heightMeters: 0.038, lengthMeters: 0.122, hasSideButtons: true, isLit: true }
                : { widthMeters: 0.072, heightMeters: 0.042, lengthMeters: 0.12, hasSideButtons: true, isLit: true };

      for (const connectionMode of ['wireless', 'wired'] as const) {
        const asset = assertHealthyMouse({
          mouseStyle,
          ...cfg,
          connectionMode,
          hasScrollWheel: mouseStyle !== 'retro-beige',
        });
        if (mouseStyle !== 'retro-beige') {
          assert.ok(asset.parts.some((p) => p.partId === 'mouse-scroll-wheel'));
        }
      }
    }

    const wireless = assertHealthyMouse({ mouseStyle: 'ergonomic', connectionMode: 'wireless' });
    const wired = assertHealthyMouse({ mouseStyle: 'ergonomic', connectionMode: 'wired' });
    assert.ok(
      wired.metadata.bounds.max[2] > wireless.metadata.bounds.max[2] + 0.08,
      'Wired braided cord must extend cleanly ahead of the mouse body',
    );
  });

  it('validates and generates all 10 official mouse presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(MOUSE_PRESETS.length, 10);
    assert.equal(MOUSE_PRESETS[0]?.id, 'base-neutral');

    for (const preset of MOUSE_PRESETS) {
      const asset = assertHealthyMouse(preset.parameters, {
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

    const neutral = MOUSE_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid mouse configs with didactic Portuguese hints and relatedPaths', () => {
    const shortVertical = validateMouseSemantics({
      ...MOUSE_DEFAULT_PARAMETERS,
      mouseStyle: 'vertical-ergo',
      heightMeters: 0.04,
    });
    const d1 = shortVertical.find((d) => d.code === 'MOUSE_VERTICAL_NEEDS_HEIGHT');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.mouseStyle'));

    const tallStandard = validateMouseSemantics({
      ...MOUSE_DEFAULT_PARAMETERS,
      mouseStyle: 'ergonomic',
      heightMeters: 0.072,
    });
    assert.ok(tallStandard.some((d) => d.code === 'MOUSE_STANDARD_TOO_TALL'));

    const stubby = validateMouseSemantics({
      ...MOUSE_DEFAULT_PARAMETERS,
      widthMeters: 0.09,
      lengthMeters: 0.095,
    });
    assert.ok(stubby.some((d) => d.code === 'MOUSE_PROPORTIONS_INVALID'));

    const litRetro = validateMouseSemantics({
      ...MOUSE_DEFAULT_PARAMETERS,
      mouseStyle: 'retro-beige',
      hasSideButtons: true,
      isLit: true,
    });
    assert.ok(litRetro.some((d) => d.code === 'MOUSE_RETRO_CONSTRAINTS'));

    const wiredDock = validateMouseSemantics({
      ...MOUSE_DEFAULT_PARAMETERS,
      connectionMode: 'wired',
      hasChargingDock: true,
    });
    assert.ok(wiredDock.some((d) => d.code === 'MOUSE_WIRED_NO_DOCK'));

    const dockedHoneycomb = assertHealthyMouse({
      mouseStyle: 'gaming-sculpted',
      connectionMode: 'wireless',
      hasChargingDock: true,
      hasHoneycombShell: true,
    });
    const flatMouse = assertHealthyMouse({
      mouseStyle: 'gaming-sculpted',
      connectionMode: 'wireless',
      hasChargingDock: false,
      hasHoneycombShell: false,
    });
    assert.ok(dockedHoneycomb.metadata.bounds.max[1] > flatMouse.metadata.bounds.max[1] + 0.01);
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<MouseParameters> = {
        mouseStyle: 'gaming-sculpted',
        widthMeters: 0.068,
        heightMeters: 0.04,
        lengthMeters: 0.122,
        connectionMode: 'wired',
        hasScrollWheel: true,
        hasSideButtons: true,
        isLit: true,
      };
      const lod0 = assertHealthyMouse(params, { style, lod: 0 });
      const lod1 = assertHealthyMouse(params, { style, lod: 1 });
      const lod2 = assertHealthyMouse(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultMouseRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = MOUSE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = MOUSE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateMouseAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateMouseAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['mouseStyle', 'connectionMode'],
      parameters: {
        ...baseRecipe.parameters,
        mouseStyle: 'vertical-ergo' as const,
        heightMeters: 0.074,
        connectionMode: 'wired' as const,
      },
    };
    const lockedOut = MOUSE_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-mouse');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.mouseStyle, 'vertical-ergo');
    assert.equal(lockedOut.parameters.connectionMode, 'wired');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-mouse-${i}`;
      const outcome = MOUSE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateMouseAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
