import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateSofaAsset } from '../src/generators/furniture/sofa/generate';
import { SOFA_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  createDefaultSofaRecipe,
  SOFA_DEFAULT_PARAMETERS,
  SOFA_PRESETS,
  type SofaArmStyle,
  type SofaBackStyle,
  type SofaBaseStyle,
  type SofaFrameStyle,
  type SofaLayout,
  type SofaParameters,
  type SofaSeatStyle,
  validateSofaSemantics,
} from '../src/model/families/furniture/sofa';

function assertHealthySofa(
  params: Partial<SofaParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateSofaAsset> {
  const base = createDefaultSofaRecipe(options.lod ?? 0, options.seed ?? 'sofa-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...SOFA_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = SOFA_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid sofa recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateSofaAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for sofa: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected sofa Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= recipe.parameters.seatHeightMeters + 0.2,
    `Expected sofa Ymax (${asset.metadata.bounds.max[1]}) well above seatHeight (${recipe.parameters.seatHeightMeters})`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'sofa-deck'));
  assert.ok(asset.parts.some((p) => p.partId === 'sofa-base'));
  assert.ok(asset.parts.some((p) => p.partId === 'sofa-back-frame'));
  if (recipe.parameters.hasCushions !== false || recipe.parameters.frameStyle === 'upholstered' || recipe.parameters.frameStyle === 'chesterfield' || recipe.parameters.frameStyle === 'wood-slatted') {
    assert.ok(asset.parts.some((p) => p.partId === 'sofa-seat-cushions'));
  } else {
    assert.ok(!asset.parts.some((p) => p.partId === 'sofa-seat-cushions'));
  }
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'seat'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-anchor'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'wall-back'));

  return asset;
}

describe('Prop Family: furniture.sofa', () => {
  it('supports all 5 frame architectures, 4 layouts, 4 arm styles, 3 back styles, and 4 base styles with clean grounding', () => {
    const frameStyles: readonly SofaFrameStyle[] = [
      'upholstered',
      'chesterfield',
      'wood-frame',
      'wood-slatted',
      'bamboo',
    ];
    for (const frameStyle of frameStyles) {
      const lod0 = assertHealthySofa({ frameStyle, hasCushions: true }, { lod: 0 });
      const lod1 = assertHealthySofa({ frameStyle, hasCushions: true }, { lod: 1 });
      const lod2 = assertHealthySofa({ frameStyle, hasCushions: true }, { lod: 2 });
      assert.ok(
        lod0.metrics.triangleCount >= lod1.metrics.triangleCount,
        `${frameStyle}: expected LOD0 (${lod0.metrics.triangleCount}) >= LOD1 (${lod1.metrics.triangleCount})`,
      );
      assert.ok(
        lod1.metrics.triangleCount > lod2.metrics.triangleCount,
        `${frameStyle}: expected LOD1 (${lod1.metrics.triangleCount}) > LOD2 (${lod2.metrics.triangleCount})`,
      );
      assert.ok(lod0.metrics.triangleCount <= 18000, `${frameStyle}: LOD0 <= 18000`);
      assert.ok(lod1.metrics.triangleCount <= 7000, `${frameStyle}: LOD1 <= 7000`);
      assert.ok(lod2.metrics.triangleCount <= 2000, `${frameStyle}: LOD2 <= 2000`);
    }

    // Bare artisanal bamboo bench without cushions
    assertHealthySofa({ frameStyle: 'bamboo', hasCushions: false, hasThrowPillows: false });

    // Throw pillow toggle cleanly adds / removes corner pillows without geometry errors
    const withThrows = assertHealthySofa({ frameStyle: 'upholstered', hasThrowPillows: true });
    const withoutThrows = assertHealthySofa({ frameStyle: 'upholstered', hasThrowPillows: false });
    assert.ok(
      withThrows.metrics.triangleCount > withoutThrows.metrics.triangleCount,
      'Expected hasThrowPillows=true to add corner accent pillow geometry',
    );

    const layouts: readonly SofaLayout[] = ['standard', 'chaise-left', 'chaise-right', 'sectional-l'];
    const armStyles: readonly SofaArmStyle[] = ['track', 'rolled', 'sloped', 'tuxedo', 'armless'];
    const backStyles: readonly SofaBackStyle[] = ['loose-cushions', 'tight-tufted', 'channel-ribbed'];
    const baseStyles: readonly SofaBaseStyle[] = ['tapered-wood', 'metal-sled', 'plinth', 'bun-feet'];
    const seatStyles: readonly SofaSeatStyle[] = ['individual', 'bench-single'];

    for (const layout of layouts) {
      const asset = assertHealthySofa({
        layout,
        seatCount: layout === 'sectional-l' ? 4 : 3,
        widthMeters: layout === 'sectional-l' ? 2.75 : 2.25,
        chaiseLengthMeters: 1.6,
      });
      if (layout !== 'standard') {
        assert.ok(
          asset.metadata.supportSurfaces.some((s) => s.id === 'chaise'),
          `Expected chaise support surface for ${layout}`,
        );
        assert.ok(
          asset.metadata.bounds.max[2] - asset.metadata.bounds.min[2] > 1.4,
          `Expected extended Z depth for ${layout}`,
        );
      }
    }

    for (const armStyle of armStyles) {
      const asset = assertHealthySofa({ armStyle, hasPiping: armStyle === 'tuxedo' });
      if (armStyle === 'armless') {
        assert.ok(!asset.metadata.supportSurfaces.some((s) => s.id === 'arm-left'));
      } else {
        assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'arm-left'));
        assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'arm-right'));
      }
    }

    for (const seatStyle of seatStyles) {
      assertHealthySofa({ seatStyle, hasPiping: seatStyle === 'bench-single' });
      assertHealthySofa({ frameStyle: 'chesterfield', seatStyle });
      assertHealthySofa({ frameStyle: 'wood-frame', seatStyle });
    }

    for (const backStyle of backStyles) {
      assertHealthySofa({ backStyle });
    }

    for (const baseStyle of baseStyles) {
      assertHealthySofa({ baseStyle, legHeightMeters: baseStyle === 'plinth' ? 0.08 : 0.14 });
    }
  });

  it('validates and generates all 14 official sofa presets within complex LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(SOFA_PRESETS.length, 14);
    assert.equal(SOFA_PRESETS[0]?.id, 'base-neutral');

    for (const preset of SOFA_PRESETS) {
      const asset = assertHealthySofa(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 18000,
        `Preset ${preset.id} exceeds complex LOD0 budget: ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = SOFA_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid sofa configs with didactic Portuguese hints', () => {
    const narrowSeats = validateSofaSemantics({
      ...SOFA_DEFAULT_PARAMETERS,
      seatCount: 4,
      widthMeters: 1.5,
      armStyle: 'track',
      armWidthMeters: 0.2,
    });
    const d1 = narrowSeats.find((d) => d.code === 'SOFA_SEAT_TOO_NARROW');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.seatCount'));

    const lowBack = validateSofaSemantics({
      ...SOFA_DEFAULT_PARAMETERS,
      seatHeightMeters: 0.5,
      backHeightMeters: 0.7,
    });
    assert.ok(lowBack.some((d) => d.code === 'SOFA_BACK_TOO_LOW'));

    const highLegs = validateSofaSemantics({
      ...SOFA_DEFAULT_PARAMETERS,
      seatHeightMeters: 0.36,
      legHeightMeters: 0.24,
    });
    assert.ok(highLegs.some((d) => d.code === 'SOFA_SEAT_TOO_LOW_FOR_LEGS'));

    const shortChaise = validateSofaSemantics({
      ...SOFA_DEFAULT_PARAMETERS,
      layout: 'chaise-right',
      depthMeters: 1.05,
      chaiseLengthMeters: 1.2,
    });
    assert.ok(shortChaise.some((d) => d.code === 'SOFA_CHAISE_TOO_SHORT'));

    const tuxedoNonUpholstered = validateSofaSemantics({
      ...SOFA_DEFAULT_PARAMETERS,
      frameStyle: 'chesterfield',
      armStyle: 'tuxedo',
    });
    assert.ok(tuxedoNonUpholstered.some((d) => d.code === 'SOFA_TUXEDO_UPHOLSTERED_ONLY'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthySofa({ layout: 'chaise-right', widthMeters: 2.35, backStyle: 'tight-tufted' }, { style, lod: 0 });
      const lod1 = assertHealthySofa({ layout: 'chaise-right', widthMeters: 2.35, backStyle: 'tight-tufted' }, { style, lod: 1 });
      const lod2 = assertHealthySofa({ layout: 'chaise-right', widthMeters: 2.35, backStyle: 'tight-tufted' }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 18000, `${style}: LOD0 <= 18000`);
      assert.ok(lod1.metrics.triangleCount <= 7000, `${style}: LOD1 <= 7000`);
      assert.ok(lod2.metrics.triangleCount <= 2000, `${style}: LOD2 <= 2000`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultSofaRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = SOFA_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = SOFA_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateSofaAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateSofaAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['layout', 'armStyle'],
      parameters: { ...baseRecipe.parameters, layout: 'sectional-l' as const, armStyle: 'rolled' as const },
    };
    const lockedOut = SOFA_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-sofa');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.layout, 'sectional-l');
    assert.equal(lockedOut.parameters.armStyle, 'rolled');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-sofa-${i}`;
      const outcome = SOFA_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateSofaAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
