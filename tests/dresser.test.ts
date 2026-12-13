import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateDresserAsset } from '../src/generators/furniture/dresser/generate';
import { DRESSER_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultDresserRecipe,
  DRESSER_DEFAULT_PARAMETERS,
  DRESSER_PRESETS,
  type DresserBaseStyle,
  type DresserDrawerFrontStyle,
  type DresserHandleStyle,
  type DresserParameters,
  type DresserStyle,
  validateDresserSemantics,
} from '../src/model/families/furniture/dresser';

function assertHealthyDresser(
  params: Partial<DresserParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateDresserAsset> {
  const base = createDefaultDresserRecipe(options.lod ?? 0, options.seed ?? 'dresser-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...DRESSER_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = DRESSER_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid dresser recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateDresserAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for dresser: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected dresser Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.6,
    `Expected dresser Ymax >= 0.60 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'dresser-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'dresser-top'));
  assert.ok(asset.parts.some((p) => p.partId === 'dresser-drawers'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'tabletop-mount'));

  return asset;
}

describe('Prop Family: furniture.dresser', () => {
  it('supports all 4 drawer architectures, 4 bases, 3 drawer front styles, 3 handle styles, crown molding, vanity mirror, and articulated top drawer', () => {
    const styles: readonly DresserStyle[] = ['single-column', 'double-column', 'split-top', 'triple-column'];
    const bases: readonly DresserBaseStyle[] = ['tapered-legs', 'recessed-plinth', 'bun-feet', 'metal-sled'];
    const fronts: readonly DresserDrawerFrontStyle[] = ['flat', 'shaker-framed', 'fluted'];
    const handles: readonly DresserHandleStyle[] = ['knob', 'bar', 'recessed'];

    for (const dresserStyle of styles) {
      for (const baseStyle of bases) {
        assertHealthyDresser({
          dresserStyle,
          baseStyle,
          widthMeters: dresserStyle === 'triple-column' ? 1.65 : 1.15,
          legHeightMeters: baseStyle === 'recessed-plinth' ? 0.08 : 0.14,
          drawerCount: dresserStyle === 'triple-column' || dresserStyle === 'double-column' ? 6 : 4,
          drawerOpenRatio: 0.25,
        });
      }
    }

    for (const drawerFrontStyle of fronts) {
      assertHealthyDresser({ drawerFrontStyle, drawerCount: 4, hasCrownMolding: true });
    }

    for (const handleStyle of handles) {
      assertHealthyDresser({ handleStyle, drawerCount: 4 });
    }

    const noMirror = assertHealthyDresser({ heightMeters: 0.86, hasMirror: false });
    const withMirror = assertHealthyDresser({ heightMeters: 0.86, hasMirror: true });
    assert.ok(withMirror.parts.some((p) => p.partId === 'dresser-mirror-glass'));
    assert.ok(withMirror.metadata.bounds.max[1] > noMirror.metadata.bounds.max[1] + 0.55);

    const closed = assertHealthyDresser({ drawerOpenRatio: 0 });
    const opened = assertHealthyDresser({ drawerOpenRatio: 0.6 });
    assert.ok(
      opened.metadata.bounds.max[2] > closed.metadata.bounds.max[2] + 0.12,
      'Opening the top drawer must extend front Z bounds and reveal the inner drawer box',
    );
  });

  it('validates and generates all 10 official dresser presets within medium LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(DRESSER_PRESETS.length, 10);
    assert.equal(DRESSER_PRESETS[0]?.id, 'base-neutral');

    for (const preset of DRESSER_PRESETS) {
      const asset = assertHealthyDresser(preset.parameters, {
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

    const neutral = DRESSER_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid dresser configs with didactic Portuguese hints and relatedPaths', () => {
    const oddDouble = validateDresserSemantics({
      ...DRESSER_DEFAULT_PARAMETERS,
      dresserStyle: 'double-column',
      drawerCount: 5,
    });
    const d1 = oddDouble.find((d) => d.code === 'DRESSER_DOUBLE_COLUMN_ODD_DRAWERS');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.dresserStyle'));

    const fewSplit = validateDresserSemantics({
      ...DRESSER_DEFAULT_PARAMETERS,
      dresserStyle: 'split-top',
      drawerCount: 3,
      heightMeters: 0.6,
      legHeightMeters: 0.04,
    });
    assert.deepEqual(
      fewSplit.filter((d) => d.code === 'DRESSER_SPLIT_TOP_TOO_FEW'),
      [],
      'split-top with 3 drawers is valid',
    );

    const tallPlinth = validateDresserSemantics({
      ...DRESSER_DEFAULT_PARAMETERS,
      baseStyle: 'recessed-plinth',
      legHeightMeters: 0.2,
    });
    assert.ok(tallPlinth.some((d) => d.code === 'DRESSER_PLINTH_TOO_TALL'));

    const cramped = validateDresserSemantics({
      ...DRESSER_DEFAULT_PARAMETERS,
      dresserStyle: 'single-column',
      heightMeters: 0.6,
      legHeightMeters: 0.24,
      drawerCount: 8,
    });
    assert.ok(cramped.some((d) => d.code === 'DRESSER_DRAWERS_TOO_CRAMPED'));

    const narrow = validateDresserSemantics({
      ...DRESSER_DEFAULT_PARAMETERS,
      dresserStyle: 'double-column',
      widthMeters: 0.7,
    });
    assert.deepEqual(
      narrow.filter((d) => d.code === 'DRESSER_COLUMN_TOO_NARROW'),
      [],
      'minimum width must stay usable for the double column layout',
    );

    const nonTripleDrawers = validateDresserSemantics({
      ...DRESSER_DEFAULT_PARAMETERS,
      dresserStyle: 'triple-column',
      widthMeters: 1.6,
      drawerCount: 5,
    });
    assert.ok(nonTripleDrawers.some((d) => d.code === 'DRESSER_TRIPLE_COLUMN_DRAWERS'));

    const tallMirrorDresser = validateDresserSemantics({
      ...DRESSER_DEFAULT_PARAMETERS,
      heightMeters: 1.24,
      hasMirror: true,
    });
    assert.ok(tallMirrorDresser.some((d) => d.code === 'DRESSER_MIRROR_TOO_TALL_DRESSER'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within medium budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<DresserParameters> = {
        dresserStyle: 'triple-column',
        baseStyle: 'metal-sled',
        drawerFrontStyle: 'fluted',
        widthMeters: 1.68,
        heightMeters: 0.88,
        drawerCount: 6,
        handleStyle: 'bar',
        hasMirror: true,
        hasCrownMolding: true,
        drawerOpenRatio: 0.3,
      };
      const lod0 = assertHealthyDresser(params, { style, lod: 0 });
      const lod1 = assertHealthyDresser(params, { style, lod: 1 });
      const lod2 = assertHealthyDresser(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultDresserRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = DRESSER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = DRESSER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateDresserAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateDresserAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['dresserStyle', 'widthMeters'],
      parameters: {
        ...baseRecipe.parameters,
        dresserStyle: 'double-column' as const,
        widthMeters: 1.4,
        drawerCount: 6,
      },
    };
    const lockedOut = DRESSER_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-dresser');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.dresserStyle, 'double-column');
    assert.equal(lockedOut.parameters.widthMeters, 1.4);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-dresser-${i}`;
      const outcome = DRESSER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateDresserAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
