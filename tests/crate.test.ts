import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateCrateAsset } from '../src/generators/containers/crate/generate';
import { CRATE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  CRATE_DEFAULT_PARAMETERS,
  CRATE_PRESETS,
  createDefaultCrateRecipe,
  type CrateLidStyle,
  type CrateParameters,
  type CrateVariant,
  validateCrateSemantics,
} from '../src/model/families/containers/crate';

function assertHealthyCrate(
  params: Partial<CrateParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateCrateAsset> {
  const base = createDefaultCrateRecipe(options.lod ?? 0, options.seed ?? 'crate-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...CRATE_DEFAULT_PARAMETERS,
      ...params,
    },
  };
  const validation = CRATE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid crate recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateCrateAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for crate (${recipe.parameters.variant}/${recipe.parameters.lidStyle}): ${errors.map((e) => e.message).join('; ')}`,
  );

  // Grounding & bounds invariants
  assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.002, `Expected Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`);
  assert.ok(asset.metadata.bounds.max[1] >= recipe.parameters.heightMeters - 0.004);
  assert.ok(asset.metrics.triangleCount > 0);
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'stack-bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'stack-top'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'interior-bottom'));
  return asset;
}

describe('Prop Family 4: containers.crate', () => {
  it('supports all 3 variants (wood, cardboard, plastic) and all 3 lid styles (open, closed, hinged)', () => {
    const variants: readonly CrateVariant[] = ['wood', 'cardboard', 'plastic'];
    const lids: readonly CrateLidStyle[] = ['open', 'closed', 'hinged'];

    for (const variant of variants) {
      for (const lidStyle of lids) {
        const asset = assertHealthyCrate({
          variant,
          lidStyle,
          lidAngleDegrees: lidStyle === 'hinged' ? 48 : 0,
          hasReinforcements: variant !== 'cardboard',
          wallThicknessMeters: variant === 'cardboard' ? 0.008 : 0.016,
          bodyMaterial:
            variant === 'cardboard'
              ? 'cardboard-kraft'
              : variant === 'plastic'
                ? 'plastic-molded'
                : 'wood-rustic',
        });

        // Verify real hollow cavity parts exist on every variant
        assert.ok(asset.parts.some((p) => p.partId === 'bottom'), `${variant}/${lidStyle} missing bottom`);
        assert.ok(asset.parts.some((p) => p.partId === 'wall-front'), `${variant}/${lidStyle} missing wall-front`);
        assert.ok(asset.parts.some((p) => p.partId === 'wall-back'), `${variant}/${lidStyle} missing wall-back`);
        assert.ok(asset.parts.some((p) => p.partId === 'wall-left'), `${variant}/${lidStyle} missing wall-left`);
        assert.ok(asset.parts.some((p) => p.partId === 'wall-right'), `${variant}/${lidStyle} missing wall-right`);

        if (lidStyle === 'closed') {
          assert.ok(asset.parts.some((p) => p.partId === 'lid'), `${variant}/closed missing lid`);
          assert.ok(
            asset.metadata.supportSurfaces.some((s) => s.id === 'lid-top'),
            `${variant}/closed must expose lid-top support surface`,
          );
        } else if (lidStyle === 'hinged') {
          const lidPart = asset.parts.find((p) => p.partId === 'lid');
          assert.ok(lidPart, `${variant}/hinged missing lid part`);
          // Open hinged lid at 48 deg must rise meaningfully above closed heightMeters
          assert.ok(
            lidPart.bounds.max[1] > 0.35 + 0.12,
            `Expected hinged lid at 48° to rise above crate height, got maxY=${lidPart.bounds.max[1]}`,
          );
          assert.ok(
            !asset.metadata.supportSurfaces.some((s) => s.id === 'lid-top'),
            'Open hinged lid should not claim flat lid-top support surface',
          );
        } else if (variant !== 'cardboard') {
          assert.ok(
            !asset.parts.some((p) => p.partId === 'lid'),
            `Open ${variant} crate should not have a solid covering lid blocking cavity`,
          );
        }
      }
    }
  });

  it('stacks two crates vertically via stack-top and stack-bottom connectors without penetration', () => {
    const lowerCrate = assertHealthyCrate({
      variant: 'wood',
      widthMeters: 0.55,
      depthMeters: 0.4,
      heightMeters: 0.35,
      lidStyle: 'closed',
      hasReinforcements: true,
    });
    const upperCrate = assertHealthyCrate({
      variant: 'plastic',
      widthMeters: 0.55,
      depthMeters: 0.4,
      heightMeters: 0.3,
      lidStyle: 'open',
      hasReinforcements: true,
    });

    const stackTop = lowerCrate.metadata.connectors.find((c) => c.id === 'stack-top');
    const stackBottom = upperCrate.metadata.connectors.find((c) => c.id === 'stack-bottom');
    assert.ok(stackTop && stackBottom);
    assert.ok(stackTop.compatibleTags.includes('crate-stack'));
    assert.ok(stackBottom.compatibleTags.includes('crate-stack'));
    assert.deepEqual(stackTop.normal, [0, 1, 0]);
    assert.deepEqual(stackBottom.normal, [0, -1, 0]);

    // Placing upperCrate at stackTop.position.y - stackBottom.position.y must have zero overlap with lowerCrate
    const offsetY = stackTop.position[1] - stackBottom.position[1];
    const upperMinY = upperCrate.metadata.bounds.min[1] + offsetY;
    assert.ok(
      upperMinY >= lowerCrate.metadata.bounds.max[1] - 0.003,
      `Stacked upper crate minY (${upperMinY}) penetrates lower crate maxY (${lowerCrate.metadata.bounds.max[1]})`,
    );
  });

  it('validates and generates all 10 official crate presets including Modelo Base (Neutro)', () => {
    assert.equal(CRATE_PRESETS.length, 11);
    assert.equal(CRATE_PRESETS[0]?.id, 'base-neutral');
    for (const preset of CRATE_PRESETS) {
      const asset = assertHealthyCrate(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(asset.parts.length >= 5, `Preset ${preset.id} should have bottom + 4 modular walls`);
    }

    const neutralCrate = CRATE_PRESETS[0];
    assert.ok(neutralCrate);
    assert.equal(neutralCrate.parameters.hasReinforcements, false);
    assert.equal(neutralCrate.parameters.slatGapMeters, 0);
    assert.equal(neutralCrate.parameters.wearRatio, 0);
    assert.equal(neutralCrate.parameters.colorVariation, 0);
  });

  it('rejects semantically invalid crate parameters per L3 crate spec', () => {
    // 1. Wall thickness >= min(w, d, h) / 3
    const wallTooThick = validateCrateSemantics({
      ...CRATE_DEFAULT_PARAMETERS,
      heightMeters: 0.12,
      wallThicknessMeters: 0.045,
    });
    assert.ok(wallTooThick.some((d) => d.code === 'CRATE_WALL_TOO_THICK'));

    // 2. Max slats + max gap at min height (spec test case) -> slat height < 0.015 m
    const slatsTooThin = validateCrateSemantics({
      ...CRATE_DEFAULT_PARAMETERS,
      variant: 'wood',
      heightMeters: 0.1,
      wallThicknessMeters: 0.015,
      slatCount: 8,
      slatGapMeters: 0.02,
      lidStyle: 'open',
    });
    assert.ok(slatsTooThin.some((d) => d.code === 'CRATE_SLAT_HEIGHT_TOO_SMALL'));

    // 3. Incompatible reinforcements on cardboard
    const cardboardReinforced = validateCrateSemantics({
      ...CRATE_DEFAULT_PARAMETERS,
      variant: 'cardboard',
      hasReinforcements: true,
    });
    assert.ok(cardboardReinforced.some((d) => d.code === 'CRATE_REINFORCEMENTS_UNSUPPORTED_ON_CARDBOARD'));
  });

  it('differentiates all 4 implemented artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyCrate(
        { variant: 'wood', lidStyle: 'hinged', lidAngleDegrees: 45, hasReinforcements: true },
        { style, lod: 0 },
      );
      const lod1 = assertHealthyCrate(
        { variant: 'wood', lidStyle: 'hinged', lidAngleDegrees: 45, hasReinforcements: true },
        { style, lod: 1 },
      );
      const lod2 = assertHealthyCrate(
        { variant: 'wood', lidStyle: 'hinged', lidAngleDegrees: 45, hasReinforcements: true },
        { style, lod: 2 },
      );

      assert.ok(
        lod0.metrics.triangleCount >= lod1.metrics.triangleCount,
        `${style}: LOD0 (${lod0.metrics.triangleCount}) should be >= LOD1 (${lod1.metrics.triangleCount})`,
      );
      assert.ok(
        lod1.metrics.triangleCount > lod2.metrics.triangleCount,
        `${style}: LOD1 (${lod1.metrics.triangleCount}) should exceed LOD2 (${lod2.metrics.triangleCount})`,
      );
      assert.ok(lod2.metrics.triangleCount <= 300, `${style}: LOD2 (${lod2.metrics.triangleCount}) must stay within 300-tri simple budget`);
      // Hollow cavity preserved at LOD2 (bottom + 4 walls still distinct)
      assert.ok(lod2.parts.some((p) => p.partId === 'wall-front'));
      assert.ok(lod2.parts.some((p) => p.partId === 'wall-left'));
    }
  });

  it('is 100% deterministic across 5 fixed regression seeds and passes 100 randomized property seeds', () => {
    const regressionSeeds = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const;
    const baseRecipe = createDefaultCrateRecipe(0);

    for (const seed of regressionSeeds) {
      const r1 = CRATE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = CRATE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.equal(r2.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);

      const a1 = generateCrateAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateCrateAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.equal(a1.metrics.triangleCount, a2.metrics.triangleCount);
      assert.equal(a1.metrics.vertexCount, a2.metrics.vertexCount);
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-crate-${i}`;
      const outcome = CRATE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateCrateAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Property test failed on ${seed}: ${errors.map((e) => e.message).join('; ')}`);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
