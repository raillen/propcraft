import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateTabletAsset } from '../src/generators/electronics/tablet/generate';
import { TABLET_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  TABLET_DEFAULT_PARAMETERS,
  TABLET_PRESETS,
  type TabletParameters,
  type TabletStandStyle,
  type TabletStyle,
  createDefaultTabletRecipe,
  validateTabletSemantics,
} from '../src/model/families/electronics/tablet';

function assertHealthyTablet(
  params: Partial<TabletParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateTabletAsset> {
  const base = createDefaultTabletRecipe(options.lod ?? 0, options.seed ?? 'tablet-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...TABLET_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = TABLET_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid tablet recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateTabletAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for tablet: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected tablet Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'tablet-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'tablet-screen'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.tablet', () => {
  it('supports all 5 tablet architectures, 4 stand poses, portrait/landscape orientation, and docked stylus', () => {
    const tabletStyles: readonly TabletStyle[] = [
      'pro-slim',
      'e-reader',
      'drawing-display',
      'rugged-field',
      'vintage-slate',
    ];
    for (const tabletStyle of tabletStyles) {
      const cfg: Partial<TabletParameters> =
        tabletStyle === 'e-reader'
          ? {
              tabletStyle,
              standStyle: 'flat',
              orientation: 'portrait',
              diagonalInches: 7,
              thicknessMeters: 0.008,
            }
          : tabletStyle === 'drawing-display'
            ? {
                tabletStyle,
                standStyle: 'desk-cradle',
                diagonalInches: 13,
                thicknessMeters: 0.014,
              }
            : tabletStyle === 'rugged-field'
              ? {
                  tabletStyle,
                  standStyle: 'kickstand',
                  diagonalInches: 10,
                  thicknessMeters: 0.018,
                }
              : tabletStyle === 'vintage-slate'
                ? {
                    tabletStyle,
                    standStyle: 'desk-cradle',
                    diagonalInches: 11,
                    thicknessMeters: 0.017,
                  }
                : {
                    tabletStyle,
                    standStyle: 'folio-easel',
                    diagonalInches: 11,
                    thicknessMeters: 0.007,
                  };
      assertHealthyTablet(cfg);
    }

    const stands: readonly TabletStandStyle[] = ['folio-easel', 'desk-cradle', 'kickstand', 'flat'];
    for (const standStyle of stands) {
      assertHealthyTablet({ tabletStyle: 'pro-slim', standStyle });
    }

    const landscape = assertHealthyTablet({ orientation: 'landscape', standStyle: 'folio-easel' });
    const portrait = assertHealthyTablet({ orientation: 'portrait', standStyle: 'folio-easel' });
    assert.ok(
      portrait.metadata.bounds.max[1] > landscape.metadata.bounds.max[1] + 0.04,
      'Portrait orientation must stand taller than landscape orientation',
    );
  });

  it('validates and generates all 10 official tablet presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(TABLET_PRESETS.length, 10);
    assert.equal(TABLET_PRESETS[0]?.id, 'base-neutral');

    for (const preset of TABLET_PRESETS) {
      const asset = assertHealthyTablet(preset.parameters, {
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

    const neutral = TABLET_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid tablet configs with didactic Portuguese hints and relatedPaths', () => {
    const thickPro = validateTabletSemantics({
      ...TABLET_DEFAULT_PARAMETERS,
      tabletStyle: 'pro-slim',
      thicknessMeters: 0.018,
    });
    const d1 = thickPro.find((d) => d.code === 'TABLET_PRO_TOO_THICK');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.tabletStyle'));

    const giantEreader = validateTabletSemantics({
      ...TABLET_DEFAULT_PARAMETERS,
      tabletStyle: 'e-reader',
      diagonalInches: 13,
      thicknessMeters: 0.008,
    });
    assert.ok(giantEreader.some((d) => d.code === 'TABLET_EREADER_TOO_LARGE'));

    const tinyDrawing = validateTabletSemantics({
      ...TABLET_DEFAULT_PARAMETERS,
      tabletStyle: 'drawing-display',
      diagonalInches: 7,
      thicknessMeters: 0.014,
    });
    assert.ok(tinyDrawing.some((d) => d.code === 'TABLET_DRAWING_TOO_SMALL'));

    const thinRugged = validateTabletSemantics({
      ...TABLET_DEFAULT_PARAMETERS,
      tabletStyle: 'rugged-field',
      diagonalInches: 10,
      thicknessMeters: 0.007,
    });
    assert.ok(thinRugged.some((d) => d.code === 'TABLET_HEAVY_TOO_THIN'));

    const portraitKb = validateTabletSemantics({
      ...TABLET_DEFAULT_PARAMETERS,
      orientation: 'portrait',
      standStyle: 'folio-easel',
      hasKeyboardCover: true,
    });
    assert.ok(portraitKb.some((d) => d.code === 'TABLET_KEYBOARD_COVER_CONSTRAINTS'));

    const noKb = assertHealthyTablet({
      tabletStyle: 'pro-slim',
      standStyle: 'folio-easel',
      orientation: 'landscape',
      hasKeyboardCover: false,
    });
    const withKb = assertHealthyTablet({
      tabletStyle: 'pro-slim',
      standStyle: 'folio-easel',
      orientation: 'landscape',
      hasKeyboardCover: true,
    });
    assert.ok(
      withKb.metadata.bounds.max[2] > noKb.metadata.bounds.max[2] + 0.08,
      'Keyboard cover must extend forward cleanly along Z in front of the tilted slate',
    );
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<TabletParameters> = {
        tabletStyle: 'drawing-display',
        standStyle: 'desk-cradle',
        diagonalInches: 12,
        thicknessMeters: 0.014,
        hasStylus: true,
      };
      const lod0 = assertHealthyTablet(params, { style, lod: 0 });
      const lod1 = assertHealthyTablet(params, { style, lod: 1 });
      const lod2 = assertHealthyTablet(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultTabletRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = TABLET_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = TABLET_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateTabletAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateTabletAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['tabletStyle', 'orientation'],
      parameters: {
        ...baseRecipe.parameters,
        tabletStyle: 'drawing-display' as const,
        orientation: 'portrait' as const,
        diagonalInches: 12,
        thicknessMeters: 0.014,
      },
    };
    const lockedOut = TABLET_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-tablet');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.tabletStyle, 'drawing-display');
    assert.equal(lockedOut.parameters.orientation, 'portrait');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-tablet-${i}`;
      const outcome = TABLET_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateTabletAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
