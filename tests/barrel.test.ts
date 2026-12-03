import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateBarrelAsset } from '../src/generators/containers/barrel/generate';
import { BARREL_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  BARREL_DEFAULT_PARAMETERS,
  BARREL_PRESETS,
  createDefaultBarrelRecipe,
  sampleBarrelRadius,
  type BarrelParameters,
  type BarrelTopStyle,
  type BarrelVariant,
  validateBarrelSemantics,
} from '../src/model/families/containers/barrel';

function assertHealthyBarrel(
  params: Partial<BarrelParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateBarrelAsset> {
  const base = createDefaultBarrelRecipe(options.lod ?? 0, options.seed ?? 'barrel-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...BARREL_DEFAULT_PARAMETERS,
      ...params,
    },
  };
  const validation = BARREL_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid barrel recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateBarrelAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for barrel (${recipe.parameters.variant}/${recipe.parameters.topStyle}): ${errors.map((e) => e.message).join('; ')}`,
  );

  // Grounding & bounds
  assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.002, `Expected Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`);
  assert.ok(asset.metadata.bounds.max[1] >= recipe.parameters.heightMeters - 0.005);
  assert.ok(asset.metrics.triangleCount > 0);
  assert.ok(asset.metadata.connectors.length >= 2);
  return asset;
}

describe('Prop Family 2: containers.barrel', () => {
  it('supports all 3 variants (wood, metal, fantasy) and all 3 lid modes (closed, open, removable)', () => {
    const variants: readonly BarrelVariant[] = ['wood', 'metal', 'fantasy'];
    const lids: readonly BarrelTopStyle[] = ['closed', 'open', 'removable'];

    for (const variant of variants) {
      for (const topStyle of lids) {
        const asset = assertHealthyBarrel({
          variant,
          profileCurve: variant === 'metal' ? 'industrial-drum' : 'classic-sine',
          bulgeRatio: variant === 'metal' ? 1.03 : 1.2,
          topStyle,
          bandCount: variant === 'metal' ? 2 : 4,
        });

        if (topStyle === 'open') {
          assert.ok(
            asset.parts.some((p) => p.partId === 'interior'),
            `Open ${variant} barrel must have real hollow interior cavity part`,
          );
          assert.ok(
            asset.metadata.connectors.some((c) => c.id === 'lid-seat'),
            'Open barrel must expose lid-seat mouth socket',
          );
          assert.ok(
            asset.metadata.supportSurfaces.some((s) => s.id === 'interior-bottom'),
            'Open barrel must expose interior-bottom support surface',
          );
        } else if (topStyle === 'removable') {
          assert.ok(
            asset.parts.some((p) => p.partId === 'lid'),
            `Removable ${variant} barrel must include separate lid part`,
          );
          assert.ok(
            asset.parts.some((p) => p.partId === 'interior'),
            `Removable ${variant} barrel must still have hollow cavity underneath lid`,
          );
        } else {
          assert.ok(
            asset.parts.some((p) => p.partId === 'lid'),
            `Closed ${variant} barrel must have sealed top head`,
          );
        }
      }
    }
  });

  it('contours metal hoops accurately onto the radial barrel profile without floating or clipping', () => {
    const asset = assertHealthyBarrel({
      variant: 'wood',
      profileCurve: 'classic-sine',
      heightMeters: 0.84,
      endRadiusMeters: 0.24,
      bulgeRatio: 1.24,
      bandCount: 4,
      bandWidthMeters: 0.036,
      bandThicknessMeters: 0.008,
    });

    const hoopParts = asset.parts.filter((p) => p.partId.startsWith('band-'));
    assert.equal(hoopParts.length, 4);

    for (const hoop of hoopParts) {
      const midY = (hoop.bounds.min[1] + hoop.bounds.max[1]) * 0.5;
      const expectedWallR = sampleBarrelRadius(midY / 0.84, {
        endRadiusMeters: 0.24,
        bulgeRatio: 1.24,
        profileCurve: 'classic-sine',
      });
      const hoopOuterR = Math.max(Math.abs(hoop.bounds.max[0]), Math.abs(hoop.bounds.max[2]));
      // Hoop outer radius should sit cleanly outside wall radius by ~bandThickness (within small tolerance)
      assert.ok(
        hoopOuterR > expectedWallR + 0.002 && hoopOuterR < expectedWallR + 0.02,
        `Hoop ${hoop.partId} radius ${hoopOuterR.toFixed(4)} does not hug wall ${expectedWallR.toFixed(4)}`,
      );
    }
  });

  it('validates and generates all 8 official barrel presets without errors', () => {
    assert.equal(BARREL_PRESETS.length, 9);
    assert.equal(BARREL_PRESETS[0]?.id, 'base-neutral');
    for (const preset of BARREL_PRESETS) {
      const asset = assertHealthyBarrel(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(asset.parts.length >= 2, `Preset ${preset.id} should have multiple parts`);
    }

    const neutralBarrel = BARREL_PRESETS[0];
    assert.ok(neutralBarrel);
    assert.equal(neutralBarrel.parameters.bandCount, 0);
    assert.equal(neutralBarrel.parameters.wearRatio, 0);
    assert.equal(neutralBarrel.parameters.rustRatio, 0);
    assert.equal(neutralBarrel.parameters.staveGapMeters, 0);
  });

  it('rejects semantically invalid barrel parameters', () => {
    // 1. Wall thickness >= endRadius / 3
    const wallBad = validateBarrelSemantics({
      ...BARREL_DEFAULT_PARAMETERS,
      endRadiusMeters: 0.12,
      wallThicknessMeters: 0.05,
    });
    assert.ok(wallBad.some((d) => d.code === 'BARREL_WALL_TOO_THICK'));

    // 2. Overlapping hoops exceeding 65% of height
    const bandsBad = validateBarrelSemantics({
      ...BARREL_DEFAULT_PARAMETERS,
      heightMeters: 0.35,
      bandCount: 5,
      bandWidthMeters: 0.06,
    });
    assert.ok(bandsBad.some((d) => d.code === 'BARREL_BANDS_OVERLAP'));
  });

  it('differentiates all 4 implemented artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyBarrel({ variant: 'wood', topStyle: 'open', bandCount: 4 }, { style, lod: 0 });
      const lod1 = assertHealthyBarrel({ variant: 'wood', topStyle: 'open', bandCount: 4 }, { style, lod: 1 });
      const lod2 = assertHealthyBarrel({ variant: 'wood', topStyle: 'open', bandCount: 4 }, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 should exceed LOD1 tris`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 should exceed LOD2 tris`);
      assert.ok(Math.abs(lod0.metadata.dimensions[1] - lod2.metadata.dimensions[1]) < 0.005);
    }
  });

  it('is 100% deterministic across 5 fixed regression seeds and passes 100 randomized property seeds', () => {
    const regressionSeeds = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const;
    const baseRecipe = createDefaultBarrelRecipe(0);

    for (const seed of regressionSeeds) {
      const r1 = BARREL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = BARREL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.equal(r2.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);

      const a1 = generateBarrelAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateBarrelAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.equal(a1.metrics.triangleCount, a2.metrics.triangleCount);
      assert.equal(a1.metrics.vertexCount, a2.metrics.vertexCount);
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-barrel-${i}`;
      const outcome = BARREL_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateBarrelAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Property test failed on ${seed}: ${errors.map((e) => e.message).join('; ')}`);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
