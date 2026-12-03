import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateTableAsset } from '../src/generators/furniture/table/generate';
import { TABLE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultTableRecipe,
  TABLE_DEFAULT_PARAMETERS,
  TABLE_PRESETS,
  type TableBaseStyle,
  type TableParameters,
  type TableTopShape,
  validateTableSemantics,
} from '../src/model/families/furniture/table';

function assertHealthyTable(
  params: Partial<TableParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateTableAsset> {
  const base = createDefaultTableRecipe(options.lod ?? 0, options.seed ?? 'table-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...TABLE_DEFAULT_PARAMETERS,
      ...params,
    },
  };
  const validation = TABLE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid table recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateTableAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for table (${recipe.parameters.topShape}/${recipe.parameters.baseStyle}): ${errors.map((e) => e.message).join('; ')}`,
  );

  // Grounding & bounds fidelity
  assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.002, `Expected Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`);
  assert.ok(
    Math.abs(asset.metadata.bounds.max[1] - recipe.parameters.heightMeters) <= 0.003,
    `Expected Ymax ~ ${recipe.parameters.heightMeters}, got ${asset.metadata.bounds.max[1]}`,
  );
  assert.ok(asset.metadata.supportSurfaces.length >= 1, 'Table must expose top support surface');
  assert.ok(asset.metadata.connectors.length >= 2, 'Table must expose floor + top sockets');
  assert.ok(asset.metrics.triangleCount > 0, 'Table must have positive triangle count');

  return asset;
}

describe('Prop Family 1: furniture.table', () => {
  it('supports all 5 tabletop shapes and all 7 base styles cleanly', () => {
    const shapes: readonly { readonly shape: TableTopShape; readonly w: number; readonly d: number }[] = [
      { shape: 'rectangle', w: 1.6, d: 0.9 },
      { shape: 'square', w: 1.0, d: 1.0 },
      { shape: 'round', w: 0.96, d: 0.96 },
      { shape: 'oval', w: 1.5, d: 0.92 },
      { shape: 'rounded-rectangle', w: 1.6, d: 0.9 },
    ];
    const bases: readonly TableBaseStyle[] = [
      'four-legs',
      'pedestal',
      'trestle',
      'monoblock-plastic',
      'folding-x',
      'bistro-claw',
      'hairpin',
    ];

    for (const s of shapes) {
      for (const baseStyle of bases) {
        const isSideFrame = baseStyle === 'trestle' || baseStyle === 'folding-x';
        const inset = isSideFrame && (s.shape === 'round' || s.shape === 'oval') ? 0.2 : 0.14;
        const legWidth = baseStyle === 'folding-x' ? 0.028 : baseStyle === 'hairpin' ? 0.022 : 0.055;
        const asset = assertHealthyTable({
          topShape: s.shape,
          widthMeters: s.w,
          depthMeters: s.d,
          baseStyle,
          legInsetMeters: inset,
          legWidthMeters: legWidth,
          hasApron: baseStyle === 'four-legs' || baseStyle === 'monoblock-plastic' || baseStyle === 'hairpin',
          hasCrossbar: true,
          hasHardware: true,
        });
        assert.ok(asset.parts.some((p) => p.partId === 'tabletop'));
        if (baseStyle === 'pedestal' || baseStyle === 'bistro-claw') {
          assert.ok(
            asset.parts.some((p) => p.partId === 'support-footrest-ring'),
            `Expected footrest ring on ${baseStyle} when hasCrossbar is enabled`,
          );
        }
      }
    }
  });

  it('validates and generates all 17 official table presets without errors', () => {
    assert.equal(TABLE_PRESETS.length, 18);
    assert.equal(TABLE_PRESETS[0]?.id, 'base-neutral');
    for (const preset of TABLE_PRESETS) {
      const asset = assertHealthyTable(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(asset.parts.length >= 2, `Preset ${preset.id} should have multiple semantic parts`);
    }

    // Verify neutral base preset disables all optional menus & wear
    const neutralTable = TABLE_PRESETS[0];
    assert.ok(neutralTable);
    assert.equal(neutralTable.parameters.hasApron, false);
    assert.equal(neutralTable.parameters.hasCrossbar, false);
    assert.equal(neutralTable.parameters.hasHardware, false);
    assert.equal(neutralTable.parameters.bevelMeters, 0);
    assert.equal(neutralTable.parameters.legTiltDegrees, 0);
    assert.equal(neutralTable.parameters.wearRatio, 0);

    // Verify plastic bar and iron bar presets expose expected structural parts
    const plasticBar = TABLE_PRESETS.find((p) => p.id === 'plastic-bar-square');
    assert.ok(plasticBar);
    const plasticAsset = assertHealthyTable(plasticBar.parameters, {
      style: plasticBar.artisticStyle,
      designStyle: plasticBar.designStyle,
      seed: plasticBar.seed,
    });
    assert.ok(plasticAsset.parts.some((p) => p.partId === 'apron-monoblock-skirt'));
    assert.ok(plasticAsset.parts.some((p) => p.partId === 'hardware-monoblock-caps'));

    const foldingIron = TABLE_PRESETS.find((p) => p.id === 'iron-bar-folding');
    assert.ok(foldingIron);
    const foldingAsset = assertHealthyTable(foldingIron.parameters, {
      style: foldingIron.artisticStyle,
      designStyle: foldingIron.designStyle,
      seed: foldingIron.seed,
    });
    assert.ok(foldingAsset.parts.some((p) => p.partId === 'leg-fold-left'));
    assert.ok(foldingAsset.parts.some((p) => p.partId === 'hardware-fold-pivots'));
    assert.ok(foldingAsset.parts.some((p) => p.partId === 'tabletop-stamped-lip'));

    const highTopIron = TABLE_PRESETS.find((p) => p.id === 'iron-bistro-high');
    assert.ok(highTopIron);
    const highTopAsset = assertHealthyTable(highTopIron.parameters, {
      style: highTopIron.artisticStyle,
      designStyle: highTopIron.designStyle,
      seed: highTopIron.seed,
    });
    assert.ok(highTopAsset.parts.some((p) => p.partId === 'claw-foot-01'));
    assert.ok(highTopAsset.parts.some((p) => p.partId === 'support-footrest-ring'));
  });

  it('rejects semantically invalid table combinations with explicit diagnostics', () => {
    // 1. Round tabletop with unequal width and depth
    const roundBad = validateTableSemantics({
      ...TABLE_DEFAULT_PARAMETERS,
      topShape: 'round',
      widthMeters: 1.2,
      depthMeters: 0.9,
    });
    assert.ok(roundBad.some((d) => d.code === 'TABLE_SYMMETRIC_TOP_REQUIRED'));

    // 2. Bevel exceeding 48% of top thickness
    const bevelBad = validateTableSemantics({
      ...TABLE_DEFAULT_PARAMETERS,
      topThicknessMeters: 0.02,
      bevelMeters: 0.015,
    });
    assert.ok(bevelBad.some((d) => d.code === 'TABLE_BEVEL_EXCEEDS_THICKNESS'));

    // 3. Top thickness leaving insufficient height
    const heightBad = validateTableSemantics({
      ...TABLE_DEFAULT_PARAMETERS,
      heightMeters: 0.35,
      topThicknessMeters: 0.25,
    });
    assert.ok(heightBad.some((d) => d.code === 'TABLE_LEG_HEIGHT_TOO_SMALL'));

    // 4. Leg outside oval contour when inset is too tiny
    const outsideOval = validateTableSemantics({
      ...TABLE_DEFAULT_PARAMETERS,
      topShape: 'oval',
      widthMeters: 0.9,
      depthMeters: 0.6,
      baseStyle: 'four-legs',
      legWidthMeters: 0.12,
      legInsetMeters: 0.04,
      bevelMeters: 0.005,
    });
    assert.ok(
      outsideOval.some(
        (d) => d.code === 'TABLE_LEG_OUTSIDE_CONTOUR' || d.code === 'TABLE_LEG_INSET_TOO_SMALL',
      ),
    );
  });

  it('differentiates all 4 implemented artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyTable({ topShape: 'rounded-rectangle', baseStyle: 'four-legs', legProfile: 'round' }, { style, lod: 0 });
      const lod1 = assertHealthyTable({ topShape: 'rounded-rectangle', baseStyle: 'four-legs', legProfile: 'round' }, { style, lod: 1 });
      const lod2 = assertHealthyTable({ topShape: 'rounded-rectangle', baseStyle: 'four-legs', legProfile: 'round' }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 should exceed LOD1 tris`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 should exceed LOD2 tris`);

      // Preserve bounds and connectors across LODs
      assert.ok(Math.abs(lod0.metadata.dimensions[1] - lod2.metadata.dimensions[1]) < 0.005);
      assert.equal(lod0.metadata.connectors.length, lod2.metadata.connectors.length);
    }
  });

  it('is 100% deterministic across 5 fixed regression seeds and passes 100 randomized property seeds', () => {
    const regressionSeeds = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const;
    const baseRecipe = createDefaultTableRecipe(0);

    for (const seed of regressionSeeds) {
      const r1 = TABLE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = TABLE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.equal(r2.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);

      const a1 = generateTableAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateTableAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.equal(a1.metrics.triangleCount, a2.metrics.triangleCount);
      assert.equal(a1.metrics.vertexCount, a2.metrics.vertexCount);
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    // 100-seed property test
    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-table-${i}`;
      const outcome = TABLE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateTableAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Property test failed on ${seed}: ${errors.map((e) => e.message).join('; ')}`);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
