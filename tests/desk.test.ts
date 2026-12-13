import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateDeskAsset } from '../src/generators/furniture/desk/generate';
import { DESK_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultDeskRecipe,
  DESK_DEFAULT_PARAMETERS,
  DESK_PRESETS,
  type DeskParameters,
  type DeskStyle,
  validateDeskSemantics,
} from '../src/model/families/furniture/desk';

function assertHealthyDesk(
  params: Partial<DeskParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateDeskAsset> {
  const base = createDefaultDeskRecipe(options.lod ?? 0, options.seed ?? 'desk-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...DESK_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = DESK_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid desk recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateDeskAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for desk: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected desk Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.65,
    `Expected desk Ymax >= 0.65 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'desk-top'));
  assert.ok(asset.parts.some((p) => p.partId === 'desk-frame'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'desktop'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-anchor'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'wall-back'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'cable-pass'));

  return asset;
}

describe('Prop Family: furniture.desk', () => {
  it('supports all 7 desk styles, articulated drawer opening, overhead hutch, cable tray, monitor riser, and cable grommets', () => {
    const deskStyles: readonly DeskStyle[] = [
      'standard',
      'pedestal-right',
      'pedestal-left',
      'double-pedestal',
      'trestle',
      'l-shaped',
      'standing-sit-stand',
    ];

    for (const deskStyle of deskStyles) {
      const widthMeters = deskStyle === 'double-pedestal' ? 1.75 : 1.45;
      const heightMeters = deskStyle === 'standing-sit-stand' ? 1.06 : 0.75;
      const asset = assertHealthyDesk({
        deskStyle,
        widthMeters,
        heightMeters,
        hasCableTray: deskStyle === 'standing-sit-stand',
      });
      if (deskStyle === 'l-shaped') {
        assert.ok(
          asset.metadata.bounds.max[2] - asset.metadata.bounds.min[2] >= 1.15,
          'L-shaped desk must extend forward along +Z with its return wing',
        );
      }
      if (deskStyle === 'standing-sit-stand') {
        assert.ok(
          asset.metadata.bounds.max[1] >= 1.04,
          `Standing desk should reach >= 1.04 m, got ${asset.metadata.bounds.max[1]}`,
        );
      }
    }

    const closedDrawer = assertHealthyDesk({
      deskStyle: 'pedestal-right',
      drawerOpenRatio: 0,
    });
    const openDrawer = assertHealthyDesk({
      deskStyle: 'pedestal-right',
      drawerOpenRatio: 0.6,
    });
    assert.ok(
      openDrawer.metadata.bounds.max[2] > closedDrawer.metadata.bounds.max[2] + 0.1,
      'Opening the top desk drawer should extend the front Z envelope cleanly',
    );

    const withRiser = assertHealthyDesk({
      deskStyle: 'standard',
      hasMonitorRiser: true,
      hasModestyPanel: false,
      hasCableGrommet: false,
    });
    assert.ok(
      withRiser.metadata.supportSurfaces.some((s) => s.id === 'riser-top'),
      'Monitor riser must publish riser-top support surface',
    );

    const withHutch = assertHealthyDesk({
      deskStyle: 'double-pedestal',
      widthMeters: 1.65,
      hasHutch: true,
      hasCableTray: true,
    });
    assert.ok(
      withHutch.metadata.supportSurfaces.some((s) => s.id === 'hutch-top'),
      'Overhead bookcase hutch must publish hutch-top support surface',
    );
    assert.ok(withHutch.metadata.bounds.max[1] > 1.25);
  });

  it('validates and generates all 10 official desk presets within medium LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(DESK_PRESETS.length, 10);
    assert.equal(DESK_PRESETS[0]?.id, 'base-neutral');

    for (const preset of DESK_PRESETS) {
      const asset = assertHealthyDesk(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = DESK_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid desk configs with didactic Portuguese hints and relatedPaths', () => {
    const bevelHigh = validateDeskSemantics({
      ...DESK_DEFAULT_PARAMETERS,
      topThicknessMeters: 0.024,
      bevelMeters: 0.014,
    });
    const d1 = bevelHigh.find((d) => d.code === 'DESK_BEVEL_EXCEEDS_THICKNESS');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.topThicknessMeters'));

    const lowKnee = validateDeskSemantics({
      ...DESK_DEFAULT_PARAMETERS,
      heightMeters: 0.62,
      topThicknessMeters: 0.06,
    });
    assert.ok(lowKnee.some((d) => d.code === 'DESK_KNEE_HEIGHT_TOO_LOW'));

    const narrowKnee = validateDeskSemantics({
      ...DESK_DEFAULT_PARAMETERS,
      deskStyle: 'double-pedestal',
      widthMeters: 1.2,
      pedestalWidthMeters: 0.45,
    });
    assert.ok(narrowKnee.some((d) => d.code === 'DESK_KNEE_WIDTH_TOO_NARROW'));

    const shortReturn = validateDeskSemantics({
      ...DESK_DEFAULT_PARAMETERS,
      deskStyle: 'l-shaped',
      depthMeters: 0.86,
      returnLengthMeters: 0.98,
    });
    assert.ok(shortReturn.some((d) => d.code === 'DESK_RETURN_TOO_SHORT'));

    const tallFixedDesk = validateDeskSemantics({
      ...DESK_DEFAULT_PARAMETERS,
      deskStyle: 'standard',
      heightMeters: 1.05,
    });
    assert.ok(tallFixedDesk.some((d) => d.code === 'DESK_NON_STANDING_TOO_TALL'));

    const unsupportedHutch = validateDeskSemantics({
      ...DESK_DEFAULT_PARAMETERS,
      deskStyle: 'standing-sit-stand',
      heightMeters: 1.04,
      hasHutch: true,
    });
    assert.ok(unsupportedHutch.some((d) => d.code === 'DESK_HUTCH_UNSUPPORTED_STYLE'));

    const narrowHutch = validateDeskSemantics({
      ...DESK_DEFAULT_PARAMETERS,
      deskStyle: 'standard',
      widthMeters: 0.9,
      hasHutch: true,
    });
    assert.ok(narrowHutch.some((d) => d.code === 'DESK_HUTCH_TOO_NARROW'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyDesk({ deskStyle: 'pedestal-right', hasMonitorRiser: true }, { style, lod: 0 });
      const lod1 = assertHealthyDesk({ deskStyle: 'pedestal-right', hasMonitorRiser: true }, { style, lod: 1 });
      const lod2 = assertHealthyDesk({ deskStyle: 'pedestal-right', hasMonitorRiser: true }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultDeskRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = DESK_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = DESK_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateDeskAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateDeskAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['deskStyle', 'widthMeters'],
      parameters: { ...baseRecipe.parameters, deskStyle: 'l-shaped' as const, widthMeters: 1.65 },
    };
    const lockedOut = DESK_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-desk');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.deskStyle, 'l-shaped');
    assert.equal(lockedOut.parameters.widthMeters, 1.65);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-desk-${i}`;
      const outcome = DESK_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateDeskAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
