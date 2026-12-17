import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateRouterAsset } from '../src/generators/electronics/router/generate';
import { ROUTER_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  ROUTER_DEFAULT_PARAMETERS,
  ROUTER_PRESETS,
  type RouterParameters,
  type RouterStyle,
  createDefaultRouterRecipe,
  validateRouterSemantics,
} from '../src/model/families/electronics/router';

function assertHealthyRouter(
  params: Partial<RouterParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateRouterAsset> {
  const base = createDefaultRouterRecipe(options.lod ?? 0, options.seed ?? 'router-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...ROUTER_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = ROUTER_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid router recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateRouterAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for router: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected router Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'router-body'));
  assert.ok(asset.parts.some((p) => p.partId === 'router-status-leds'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.router', () => {
  it('supports all 5 router architectures, external antenna counts, port bays, and LED status telemetry', () => {
    const styles: readonly RouterStyle[] = [
      'consumer-desktop',
      'mesh-cylinder',
      'gaming-spider',
      'rackmount-1u',
      'retro-modem',
    ];

    for (const routerStyle of styles) {
      const cfg: Partial<RouterParameters> =
        routerStyle === 'mesh-cylinder'
          ? {
              routerStyle,
              widthMeters: 0.12,
              depthMeters: 0.12,
              heightMeters: 0.21,
              antennaCount: 0,
              portCount: 3,
            }
          : routerStyle === 'gaming-spider'
            ? {
                routerStyle,
                widthMeters: 0.28,
                depthMeters: 0.24,
                heightMeters: 0.06,
                antennaCount: 6,
                antennaAngleDegrees: 25,
                portCount: 8,
              }
            : routerStyle === 'rackmount-1u'
              ? {
                  routerStyle,
                  widthMeters: 0.45,
                  depthMeters: 0.22,
                  heightMeters: 0.044,
                  antennaCount: 2,
                  portCount: 10,
                }
              : routerStyle === 'retro-modem'
                ? {
                    routerStyle,
                    widthMeters: 0.08,
                    depthMeters: 0.16,
                    heightMeters: 0.19,
                    antennaCount: 1,
                    portCount: 4,
                  }
                : {
                    routerStyle,
                    widthMeters: 0.24,
                    depthMeters: 0.16,
                    heightMeters: 0.044,
                    antennaCount: 4,
                    portCount: 5,
                  };
      assertHealthyRouter(cfg);
    }

    const noAntennas = assertHealthyRouter({ routerStyle: 'consumer-desktop', antennaCount: 0 });
    const fourAntennas = assertHealthyRouter({ routerStyle: 'consumer-desktop', antennaCount: 4 });
    assert.ok(
      fourAntennas.metadata.bounds.max[1] > noAntennas.metadata.bounds.max[1] + 0.08,
      'External whip antennas must increase overall router height visibly',
    );

    const withOledAndFins = assertHealthyRouter({
      routerStyle: 'consumer-desktop',
      hasDisplayScreen: true,
      hasHeatSinkFins: true,
    });
    assert.ok(
      withOledAndFins.parts.some(
        (p) => p.partId === 'router-oled-screen' && p.material.screenPattern === 'generic-ui',
      ),
      'Router with hasDisplayScreen=true must emit luminous generic-ui OLED display mesh',
    );
    assert.ok(
      withOledAndFins.metrics.triangleCount > fourAntennas.metrics.triangleCount,
      'Anodized heatsink fins and OLED bezel should add geometric detail cleanly within budget',
    );
  });

  it('validates and generates all 10 official router presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(ROUTER_PRESETS.length, 10);
    assert.equal(ROUTER_PRESETS[0]?.id, 'base-neutral');

    for (const preset of ROUTER_PRESETS) {
      const asset = assertHealthyRouter(preset.parameters, {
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

    const neutral = ROUTER_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid router configs with didactic Portuguese hints and relatedPaths', () => {
    const meshWithAntennas = validateRouterSemantics({
      ...ROUTER_DEFAULT_PARAMETERS,
      routerStyle: 'mesh-cylinder',
      widthMeters: 0.12,
      depthMeters: 0.12,
      heightMeters: 0.2,
      antennaCount: 4,
    });
    const d1 = meshWithAntennas.find((d) => d.code === 'ROUTER_MESH_NO_ANTENNAS');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.routerStyle'));

    const crampedAntennas = validateRouterSemantics({
      ...ROUTER_DEFAULT_PARAMETERS,
      routerStyle: 'consumer-desktop',
      widthMeters: 0.1,
      antennaCount: 6,
    });
    assert.ok(crampedAntennas.some((d) => d.code === 'ROUTER_ANTENNA_SPACING'));

    const narrowRack = validateRouterSemantics({
      ...ROUTER_DEFAULT_PARAMETERS,
      routerStyle: 'rackmount-1u',
      widthMeters: 0.24,
      heightMeters: 0.12,
    });
    assert.ok(narrowRack.some((d) => d.code === 'ROUTER_RACKMOUNT_DIMENSIONS'));

    const flatMesh = validateRouterSemantics({
      ...ROUTER_DEFAULT_PARAMETERS,
      routerStyle: 'mesh-cylinder',
      widthMeters: 0.18,
      depthMeters: 0.12,
      heightMeters: 0.05,
      antennaCount: 0,
    });
    assert.ok(flatMesh.some((d) => d.code === 'ROUTER_MESH_PROPORTIONS'));

    const retroOled = validateRouterSemantics({
      ...ROUTER_DEFAULT_PARAMETERS,
      routerStyle: 'retro-modem',
      widthMeters: 0.08,
      depthMeters: 0.16,
      heightMeters: 0.19,
      antennaCount: 1,
      hasDisplayScreen: true,
    });
    const dRetro = retroOled.find((d) => d.code === 'ROUTER_RETRO_NO_DISPLAY');
    assert.ok(dRetro);
    assert.ok(dRetro.hint && dRetro.hint.length > 5);
    assert.ok((dRetro.relatedPaths ?? []).includes('parameters.routerStyle'));

    const rackFins = validateRouterSemantics({
      ...ROUTER_DEFAULT_PARAMETERS,
      routerStyle: 'rackmount-1u',
      widthMeters: 0.45,
      heightMeters: 0.044,
      antennaCount: 2,
      hasHeatSinkFins: true,
    });
    assert.ok(rackFins.some((d) => d.code === 'ROUTER_STYLE_NO_HEATSINK_FINS'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<RouterParameters> = {
        routerStyle: 'consumer-desktop',
        widthMeters: 0.25,
        depthMeters: 0.16,
        heightMeters: 0.044,
        antennaCount: 4,
        portCount: 5,
      };
      const lod0 = assertHealthyRouter(params, { style, lod: 0 });
      const lod1 = assertHealthyRouter(params, { style, lod: 1 });
      const lod2 = assertHealthyRouter(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultRouterRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = ROUTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = ROUTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateRouterAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateRouterAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['routerStyle', 'widthMeters'],
      parameters: {
        ...baseRecipe.parameters,
        routerStyle: 'rackmount-1u' as const,
        widthMeters: 0.44,
        heightMeters: 0.044,
      },
    };
    const lockedOut = ROUTER_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-router');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.routerStyle, 'rackmount-1u');
    assert.equal(lockedOut.parameters.widthMeters, 0.44);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-router-${i}`;
      const outcome = ROUTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateRouterAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
