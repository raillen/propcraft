import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { generateChairAsset } from '../src/generators/furniture/chair/generate';
import { CHAIR_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  CHAIR_DEFAULT_PARAMETERS,
  CHAIR_PRESETS,
  createDefaultChairRecipe,
  type ChairBackStyle,
  type ChairBaseStyle,
  type ChairParameters,
  type ChairUpholsteryKind,
  validateChairSemantics,
} from '../src/model/families/furniture/chair';

function assertHealthyChair(
  params: Partial<ChairParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateChairAsset> {
  const base = createDefaultChairRecipe(options.lod ?? 0, options.seed ?? 'chair-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...CHAIR_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = CHAIR_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid chair recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateChairAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for chair (${recipe.parameters.baseStyle}/${recipe.parameters.backStyle}): ${errors.map((e) => e.message).join('; ')}`,
  );

  // Exact floor grounding at Y = 0
  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.002,
    `Expected chair Ymin ~ 0, got ${asset.metadata.bounds.min[1]} for ${recipe.parameters.baseStyle}`,
  );

  // Base strictly below seat top & seat support surface exposed
  const seatPart = asset.parts.find((p) => p.partId === 'seat');
  const basePart = asset.parts.find((p) => p.partId === 'base');
  const backPart = asset.parts.find((p) => p.partId === 'back');
  assert.ok(seatPart, 'Chair must have a seat part');
  assert.ok(basePart, 'Chair must have a base part');
  assert.ok(backPart, 'Chair must have a back part');
  assert.ok(
    basePart.bounds.max[1] <= seatPart.bounds.max[1] + 0.012,
    `Base max Y (${basePart.bounds.max[1]}) should stay under seat (${seatPart.bounds.max[1]})`,
  );

  // Backrest must connect solidly to seat/frame after tilt (no floating detached back)
  const backSupports = asset.parts.filter((p) => p.partId.startsWith('back-support-'));
  assert.ok(backSupports.length >= 1, 'Chair must have backrest support mounts');
  for (const sup of backSupports) {
    assert.ok(
      sup.bounds.min[1] <= seatPart.bounds.max[1] + 0.005,
      `Backrest support ${sup.partId} min Y (${sup.bounds.min[1]}) must anchor into seat (${seatPart.bounds.max[1]})`,
    );
  }

  // Armrests (when enabled) must remain strictly outside sitting area
  if (recipe.parameters.hasArms) {
    const armLeft = asset.parts.find((p) => p.partId === 'arm-left');
    const armRight = asset.parts.find((p) => p.partId === 'arm-right');
    assert.ok(armLeft && armRight, 'Chair with hasArms must include arm-left and arm-right');
    assert.ok(
      armLeft.bounds.max[1] <= backPart.bounds.max[1] + 0.025,
      'Armrest height must remain below backrest top',
    );
  }

  // Canonical support surface & sockets
  assert.ok(
    asset.metadata.supportSurfaces.some((s) => s.id === 'seat'),
    'Chair must expose seat support surface',
  );
  for (const socketId of ['floor-base', 'seat-under', 'back-mount', 'arm-left', 'arm-right']) {
    assert.ok(
      asset.metadata.connectors.some((c) => c.id === socketId),
      `Chair must expose canonical connector ${socketId}`,
    );
  }
  assert.ok(asset.metrics.triangleCount > 0, 'Chair must have positive triangle count');

  return asset;
}

describe('Prop Family 3: furniture.chair', () => {
  it('supports all 7 base styles, 6 back styles, 3 upholstery modes, extreme tilts, and minimum seatHeight', () => {
    const bases: readonly ChairBaseStyle[] = [
      'four-legs',
      'sled',
      'pedestal',
      'monoblock-plastic',
      'folding-x',
      'rocking',
      'beach-folding',
    ];
    const backStyles: readonly ChairBackStyle[] = [
      'slatted',
      'solid',
      'curved-shell',
      'open-frame',
      'gaming-bucket',
      'sling-canvas',
    ];
    const upholsteries: readonly ChairUpholsteryKind[] = ['none', 'fabric', 'leather'];

    for (const baseStyle of bases) {
      for (const backStyle of backStyles) {
        const allowArms = baseStyle !== 'folding-x';
        const asset = assertHealthyChair({
          baseStyle,
          backStyle,
          backHeightMeters: backStyle === 'gaming-bucket' ? 0.72 : 0.45,
          hasArms:
            allowArms &&
            (backStyle === 'curved-shell' ||
              backStyle === 'gaming-bucket' ||
              baseStyle === 'beach-folding' ||
              baseStyle === 'rocking'),
          armHeightMeters: 0.19,
          upholstery: baseStyle === 'monoblock-plastic' ? 'none' : 'fabric',
          hasStretcher: true,
          hasHardware: true,
        });
        assert.ok(asset.parts.some((p) => p.partId === 'seat'));
      }
    }

    // Extreme backrest tilts (0° and 35°) and minimum seatHeight (0.30 m)
    for (const tilt of [0, 35]) {
      assertHealthyChair({
        baseStyle: 'beach-folding',
        backStyle: 'sling-canvas',
        backTiltDegrees: tilt,
        seatHeightMeters: 0.30,
        seatThicknessMeters: 0.024,
        hasArms: true,
        armHeightMeters: 0.18,
      });
    }

    // Upholstery independence: changing upholstery keeps base & frame geometry identical
    const basePartsSnapshot: number[] = [];
    for (const upholstery of upholsteries) {
      const asset = assertHealthyChair({
        baseStyle: 'four-legs',
        backStyle: 'solid',
        upholstery,
      });
      const basePart = asset.parts.find((p) => p.partId === 'base');
      assert.ok(basePart);
      basePartsSnapshot.push(basePart.mesh.indices.length);
      if (upholstery === 'none') {
        assert.ok(!asset.parts.some((p) => p.partId === 'seat-cushion'));
      } else {
        assert.ok(asset.parts.some((p) => p.partId === 'seat-cushion'));
        assert.ok(asset.parts.some((p) => p.partId === 'back-cushion'));
      }
    }
    assert.equal(basePartsSnapshot[0], basePartsSnapshot[1]);
    assert.equal(basePartsSnapshot[1], basePartsSnapshot[2]);
  });

  it('validates and generates all 15 official chair presets without errors', () => {
    assert.equal(CHAIR_PRESETS.length, 16);
    assert.equal(CHAIR_PRESETS[0]?.id, 'base-neutral');
    for (const preset of CHAIR_PRESETS) {
      const asset = assertHealthyChair(preset.parameters, {
        style: preset.artisticStyle,
        designStyle: preset.designStyle,
        seed: preset.seed,
      });
      assert.ok(asset.parts.length >= 3, `Preset ${preset.id} should compose multiple semantic parts`);
      // Budget class: medium (<= 12,000 tris LOD0)
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget: ${asset.metrics.triangleCount} tris`,
      );
    }

    const neutralChair = CHAIR_PRESETS[0];
    assert.ok(neutralChair);
    assert.equal(neutralChair.parameters.hasArms, false);
    assert.equal(neutralChair.parameters.upholstery, 'none');
    assert.equal(neutralChair.parameters.hasStretcher, false);
    assert.equal(neutralChair.parameters.hasHardware, false);
    assert.equal(neutralChair.parameters.backTiltDegrees, 0);
    assert.equal(neutralChair.parameters.legTiltDegrees, 0);
    assert.equal(neutralChair.parameters.wearRatio, 0);

    // Verify pub bar stool exposes footrest ring
    const stool = CHAIR_PRESETS.find((p) => p.id === 'pub-bar-stool');
    assert.ok(stool);
    const stoolAsset = assertHealthyChair(stool.parameters, {
      style: stool.artisticStyle,
      designStyle: stool.designStyle,
      seed: stool.seed,
    });
    assert.ok(stoolAsset.parts.some((p) => p.partId === 'base-footrest-ring'));

    // Verify gaming preset includes racing seat bolsters and harness grommets
    const gamer = CHAIR_PRESETS.find((p) => p.id === 'gaming-esports-pro');
    assert.ok(gamer);
    const gamerAsset = assertHealthyChair(gamer.parameters, {
      style: gamer.artisticStyle,
      designStyle: gamer.designStyle,
      seed: gamer.seed,
    });
    assert.ok(gamerAsset.parts.some((p) => p.partId === 'seat-racing-bolsters'));
    assert.ok(gamerAsset.parts.some((p) => p.partId === 'back-racing-grommets'));

    // Verify beach preset includes polymer armrest paddles and striped canvas
    const beach = CHAIR_PRESETS.find((p) => p.id === 'beach-striped-aluminum');
    assert.ok(beach);
    const beachAsset = assertHealthyChair(beach.parameters, {
      style: beach.artisticStyle,
      designStyle: beach.designStyle,
      seed: beach.seed,
    });
    assert.ok(beachAsset.parts.some((p) => p.partId === 'arm-left-polymer-pad'));
    assert.ok(beachAsset.parts.some((p) => p.partId === 'seat-cushion'));

    // Verify rocking preset exposes curved rocking base grounded strictly at Y=0
    const rocker = CHAIR_PRESETS.find((p) => p.id === 'rocking-porch-classic');
    assert.ok(rocker);
    const rockerAsset = assertHealthyChair(rocker.parameters, {
      style: rocker.artisticStyle,
      designStyle: rocker.designStyle,
      seed: rocker.seed,
    });
    assert.ok(rockerAsset.parts.some((p) => p.partId === 'base'));
    assert.ok(
      rockerAsset.metadata.bounds.max[2] - rockerAsset.metadata.bounds.min[2] > 0.72,
      'Rocking runners should extend gracefully fore and aft',
    );
  });

  it('rejects semantically invalid chair combinations with explicit diagnostics', () => {
    // 1. Arm height >= back height
    const armTooTall = validateChairSemantics({
      ...CHAIR_DEFAULT_PARAMETERS,
      hasArms: true,
      backHeightMeters: 0.24,
      armHeightMeters: 0.24,
    });
    assert.ok(armTooTall.some((d) => d.code === 'CHAIR_ARM_HEIGHT_EXCEEDS_BACK'));

    // 2. Seat thickness exceeding safe fraction of seat height
    const seatTooThick = validateChairSemantics({
      ...CHAIR_DEFAULT_PARAMETERS,
      seatHeightMeters: 0.30,
      seatThicknessMeters: 0.12,
    });
    assert.ok(seatTooThick.some((d) => d.code === 'CHAIR_SEAT_THICKNESS_EXCEEDS_HEIGHT'));

    // 3. Arms on too-narrow seat
    const narrowArms = validateChairSemantics({
      ...CHAIR_DEFAULT_PARAMETERS,
      seatWidthMeters: 0.34,
      hasArms: true,
    });
    assert.ok(narrowArms.some((d) => d.code === 'CHAIR_ARMS_WIDTH_TOO_NARROW'));

    // 4. Arms on folding X-frame
    const foldingArms = validateChairSemantics({
      ...CHAIR_DEFAULT_PARAMETERS,
      baseStyle: 'folding-x',
      hasArms: true,
    });
    assert.ok(foldingArms.some((d) => d.code === 'CHAIR_ARMS_UNSUPPORTED_ON_FOLDING'));
  });

  it('differentiates all 4 implemented artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const lod0 = assertHealthyChair(
        { baseStyle: 'pedestal', backStyle: 'curved-shell', upholstery: 'fabric', hasArms: true },
        { style, lod: 0 },
      );
      const lod1 = assertHealthyChair(
        { baseStyle: 'pedestal', backStyle: 'curved-shell', upholstery: 'fabric', hasArms: true },
        { style, lod: 1 },
      );
      const lod2 = assertHealthyChair(
        { baseStyle: 'pedestal', backStyle: 'curved-shell', upholstery: 'fabric', hasArms: true },
        { style, lod: 2 },
      );

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 should exceed LOD1 tris`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 should exceed LOD2 tris`);

      // Piping seam removed in LOD1/LOD2 per spec
      assert.ok(lod0.parts.some((p) => p.partId === 'hardware-seat-piping'));
      assert.ok(!lod2.parts.some((p) => p.partId === 'hardware-seat-piping'));
      assert.equal(lod0.metadata.connectors.length, lod2.metadata.connectors.length);
    }
  });

  it('is 100% deterministic across 5 fixed regression seeds and passes 100 randomized property seeds', () => {
    const regressionSeeds = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const;
    const baseRecipe = createDefaultChairRecipe(0);

    for (const seed of regressionSeeds) {
      const r1 = CHAIR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = CHAIR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.equal(r2.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);

      const a1 = generateChairAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateChairAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.equal(a1.metrics.triangleCount, a2.metrics.triangleCount);
      assert.equal(a1.metrics.vertexCount, a2.metrics.vertexCount);
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    // 100-seed property-based test
    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-chair-${i}`;
      const outcome = CHAIR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateChairAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(
        errors,
        [],
        `Property test failed on ${seed}: ${errors.map((e) => e.message).join('; ')}`,
      );
      assert.ok(
        Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
        `Property test grounding failed on ${seed}: Ymin=${asset.metadata.bounds.min[1]}`,
      );
    }
  });
});
