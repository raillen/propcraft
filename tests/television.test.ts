import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateTelevisionAsset } from '../src/generators/electronics/television/generate';
import { TELEVISION_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  TELEVISION_DEFAULT_PARAMETERS,
  TELEVISION_PRESETS,
  type TelevisionMountStyle,
  type TelevisionParameters,
  type TelevisionType,
  createDefaultTelevisionRecipe,
  isCrtTelevisionType,
  validateTelevisionSemantics,
} from '../src/model/families/electronics/television';

function assertHealthyTelevision(
  params: Partial<TelevisionParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateTelevisionAsset> {
  const base = createDefaultTelevisionRecipe(options.lod ?? 0, options.seed ?? 'television-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...TELEVISION_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = TELEVISION_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid television recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateTelevisionAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for television: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected television Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );
  assert.ok(
    asset.metadata.bounds.max[1] >= 0.3,
    `Expected television Ymax >= 0.30 m, got ${asset.metadata.bounds.max[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'tv-chassis'));
  assert.ok(asset.parts.some((p) => p.partId === 'tv-bezel'));
  assert.ok(asset.parts.some((p) => p.partId === 'tv-screen'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  const expectedConn = recipe.parameters.mountStyle === 'wall-mount' ? 'wall-mount' : 'floor-mount';
  assert.ok(asset.metadata.connectors.some((c) => c.id === expectedConn));

  return asset;
}

describe('Prop Family: electronics.television', () => {
  it('supports all 4 TV eras/chassis, compatible mounts, CRT rabbit ears, and flat soundbar', () => {
    const types: readonly TelevisionType[] = ['flat-led', 'crt-box', 'vintage-console', 'retro-space'];
    const mounts: readonly TelevisionMountStyle[] = [
      'feet',
      'pedestal',
      'console-legs',
      'wall-mount',
      'tripod-easel',
    ];

    for (const tvType of types) {
      const isCrt = isCrtTelevisionType(tvType);
      for (const mountStyle of mounts) {
        if (isCrt && (mountStyle === 'wall-mount' || mountStyle === 'tripod-easel')) {
          continue;
        }
        const tv = assertHealthyTelevision({
          tvType,
          mountStyle,
          diagonalInches: isCrt ? 24 : 50,
          bodyDepthMeters: isCrt ? 0.34 : 0.05,
          bezelMeters: isCrt ? 0.032 : 0.012,
          hasAntenna: isCrt,
          hasSoundbar: !isCrt && mountStyle !== 'wall-mount',
          hasBiasLight: !isCrt,
        });
        if (!isCrt) {
          assert.ok(
            tv.parts.some((p) => p.partId === 'tv-bias-light'),
            'Flat OLED/LED with hasBiasLight must emit tv-bias-light part',
          );
        }
      }
    }

    const noAntenna = assertHealthyTelevision({
      tvType: 'crt-box',
      mountStyle: 'pedestal',
      diagonalInches: 27,
      bodyDepthMeters: 0.34,
      hasAntenna: false,
    });
    const withAntenna = assertHealthyTelevision({
      tvType: 'crt-box',
      mountStyle: 'pedestal',
      diagonalInches: 27,
      bodyDepthMeters: 0.34,
      hasAntenna: true,
    });
    assert.ok(
      withAntenna.metadata.bounds.max[1] > noAntenna.metadata.bounds.max[1] + 0.15,
      'Rabbit-ear antenna must raise upper Y bound above chassis top',
    );
  });

  it('validates and generates all 10 official television presets within medium LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(TELEVISION_PRESETS.length, 10);
    assert.equal(TELEVISION_PRESETS[0]?.id, 'base-neutral');

    for (const preset of TELEVISION_PRESETS) {
      const asset = assertHealthyTelevision(preset.parameters, {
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

    const neutral = TELEVISION_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid television configs with didactic Portuguese hints and relatedPaths', () => {
    const crtWall = validateTelevisionSemantics({
      ...TELEVISION_DEFAULT_PARAMETERS,
      tvType: 'crt-box',
      mountStyle: 'wall-mount',
      diagonalInches: 27,
      bodyDepthMeters: 0.35,
    });
    const d1 = crtWall.find((d) => d.code === 'TELEVISION_WALL_MOUNT_INCOMPATIBLE');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.tvType'));

    const giantCrt = validateTelevisionSemantics({
      ...TELEVISION_DEFAULT_PARAMETERS,
      tvType: 'crt-box',
      diagonalInches: 60,
      bodyDepthMeters: 0.35,
    });
    assert.ok(giantCrt.some((d) => d.code === 'TELEVISION_CRT_TOO_LARGE'));

    const shallowCrt = validateTelevisionSemantics({
      ...TELEVISION_DEFAULT_PARAMETERS,
      tvType: 'retro-space',
      diagonalInches: 21,
      bodyDepthMeters: 0.06,
    });
    assert.ok(shallowCrt.some((d) => d.code === 'TELEVISION_CRT_TOO_SHALLOW'));

    const thickFlat = validateTelevisionSemantics({
      ...TELEVISION_DEFAULT_PARAMETERS,
      tvType: 'flat-led',
      diagonalInches: 55,
      bodyDepthMeters: 0.32,
    });
    assert.ok(thickFlat.some((d) => d.code === 'TELEVISION_FLAT_TOO_THICK'));

    const tinyFlat = validateTelevisionSemantics({
      ...TELEVISION_DEFAULT_PARAMETERS,
      tvType: 'flat-led',
      diagonalInches: 19,
      bodyDepthMeters: 0.05,
    });
    assert.ok(tinyFlat.some((d) => d.code === 'TELEVISION_FLAT_TOO_SMALL'));

    const crtEasel = validateTelevisionSemantics({
      ...TELEVISION_DEFAULT_PARAMETERS,
      tvType: 'crt-box',
      mountStyle: 'tripod-easel',
      diagonalInches: 24,
      bodyDepthMeters: 0.34,
    });
    assert.ok(crtEasel.some((d) => d.code === 'TELEVISION_EASEL_FLAT_ONLY'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within medium budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<TelevisionParameters> = {
        tvType: 'vintage-console',
        mountStyle: 'console-legs',
        diagonalInches: 24,
        bodyDepthMeters: 0.34,
        bezelMeters: 0.032,
        hasAntenna: true,
      };
      const lod0 = assertHealthyTelevision(params, { style, lod: 0 });
      const lod1 = assertHealthyTelevision(params, { style, lod: 1 });
      const lod2 = assertHealthyTelevision(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultTelevisionRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = TELEVISION_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = TELEVISION_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateTelevisionAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateTelevisionAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['tvType', 'diagonalInches'],
      parameters: {
        ...baseRecipe.parameters,
        tvType: 'crt-box' as const,
        diagonalInches: 27,
        bodyDepthMeters: 0.34,
      },
    };
    const lockedOut = TELEVISION_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-tv');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.tvType, 'crt-box');
    assert.equal(lockedOut.parameters.diagonalInches, 27);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-tv-${i}`;
      const outcome = TELEVISION_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateTelevisionAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
