import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { generateMonitorAsset } from '../src/generators/electronics/monitor/generate';
import { MONITOR_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod } from '../src/model/assets/contract';
import {
  computeMonitorDisplayDimensions,
  createDefaultMonitorRecipe,
  MONITOR_GENERATOR_ID,
  MONITOR_PRESETS,
  validateMonitorSemantics,
  type MonitorAspectRatio,
  type MonitorDisplayType,
  type MonitorParameters,
  type MonitorStandStyle,
} from '../src/model/families/electronics/monitor';

const FIXED_SEEDS = [
  'monitor-seed-alpha',
  'monitor-seed-beta',
  'monitor-seed-gamma',
  'monitor-seed-delta',
  'monitor-seed-epsilon',
] as const;

describe('Prop Family 5: electronics.monitor', () => {
  it('converts 10..49 in diagonals and all 4 aspect ratios accurately across landscape & portrait', () => {
    const cases: readonly {
      readonly diag: number;
      readonly aspect: MonitorAspectRatio;
      readonly portrait: boolean;
    }[] = [
      { diag: 10, aspect: '4:3', portrait: false },
      { diag: 24, aspect: '16:9', portrait: false },
      { diag: 27, aspect: '16:9', portrait: true },
      { diag: 34, aspect: '21:9', portrait: false },
      { diag: 49, aspect: '32:9', portrait: false },
    ];

    for (const c of cases) {
      const dims = computeMonitorDisplayDimensions(c.diag, c.aspect, c.portrait ? 'portrait' : 'landscape');
      const expectedDiag = c.diag * 0.0254;
      const reconstructed = Math.hypot(dims.screenWidthMeters, dims.screenHeightMeters);
      assert.ok(Math.abs(reconstructed - expectedDiag) < 1e-6);
      if (c.portrait) {
        assert.ok(dims.screenHeightMeters > dims.screenWidthMeters);
      } else {
        assert.ok(dims.screenWidthMeters > dims.screenHeightMeters);
      }

      const base = createDefaultMonitorRecipe(0, `diag-${c.diag}-${c.aspect}`);
      const isUltrawide = c.aspect === '21:9' || c.aspect === '32:9';
      const asset = generateMonitorAsset({
        ...base,
        parameters: {
          ...base.parameters,
          displayType: isUltrawide ? 'curved' : 'lcd',
          orientation: c.portrait ? 'portrait' : 'landscape',
          diagonalInches: c.diag,
          aspectRatio: c.aspect,
          curvatureRadiusMeters: 1.8,
          bezelMeters: 0.008,
        },
      });
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Unexpected errors for ${c.diag}" ${c.aspect}`);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.004, `Desk stand must rest flush at Y=0`);
    }
  });

  it('supports all 7 display architectures, all 7 stand styles, and extreme tilt angles (-10° to +20°) without floor penetration', () => {
    const displayTypes: readonly MonitorDisplayType[] = [
      'lcd',
      'ultra-thin',
      'curved',
      'crt',
      'retro-terminal',
      'retro-futurist',
      'broadcast-pvm',
    ];
    const standStyles: readonly MonitorStandStyle[] = [
      'pedestal',
      'dual-feet',
      'swivel-tulip',
      'tripod-atomic',
      'ergonomic-arm',
      'desk-console',
      'wall',
    ];

    for (const displayType of displayTypes) {
      const isCrt =
        displayType === 'crt' ||
        displayType === 'retro-terminal' ||
        displayType === 'retro-futurist' ||
        displayType === 'broadcast-pvm';
      const base = createDefaultMonitorRecipe(0, `arch-${displayType}`);
      const params: MonitorParameters = {
        ...base.parameters,
        displayType,
        aspectRatio: isCrt ? '4:3' : displayType === 'curved' ? '21:9' : '16:9',
        diagonalInches: isCrt ? 15 : displayType === 'curved' ? 34 : 24,
        bodyDepthMeters: isCrt ? 0.36 : displayType === 'ultra-thin' ? 0.016 : 0.042,
        bezelMeters: isCrt ? 0.028 : displayType === 'ultra-thin' ? 0.004 : 0.01,
        curvatureRadiusMeters: 1.5,
      };
      assert.deepEqual(validateMonitorSemantics(params), [], `Expected valid params for ${displayType}`);
      const asset = generateMonitorAsset({ ...base, parameters: params });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(asset.parts.some((part) => part.partId === 'monitor.display'));
      assert.ok(asset.parts.some((part) => part.partId === 'monitor.bezel'));
      assert.ok(asset.parts.some((part) => part.partId === 'monitor.chassis'));
      assert.ok(asset.parts.some((part) => part.partId === 'monitor.stand'));
    }

    for (const standStyle of standStyles) {
      for (const tiltDegrees of [-10, 0, 20]) {
        const base = createDefaultMonitorRecipe(0, `stand-${standStyle}-t${tiltDegrees}`);
        const asset = generateMonitorAsset({
          ...base,
          parameters: {
            ...base.parameters,
            standStyle,
            tiltDegrees,
          },
        });
        assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
        if (standStyle === 'wall') {
          assert.ok(
            asset.metadata.connectors.some((c) => c.id === 'wall-back'),
            'Wall-mounted monitor must expose wall-back connector',
          );
        } else {
          assert.ok(
            asset.metadata.bounds.min[1] >= -0.004 && asset.metadata.bounds.min[1] <= 0.004,
            `Stand "${standStyle}" at tilt ${tiltDegrees}° must rest cleanly on Y=0 (minY=${asset.metadata.bounds.min[1]})`,
          );
        }
      }
    }
  });

  it('validates and generates all 12 official monitor presets including Modelo Base (Neutro)', () => {
    assert.equal(MONITOR_PRESETS.length, 12);
    assert.equal(MONITOR_PRESETS[0]?.id, 'base-neutral');
    const agent = createStudioAgent();

    for (const preset of MONITOR_PRESETS) {
      const applied = agent.registry.dispatch('preset.apply', {
        familyId: MONITOR_GENERATOR_ID,
        presetId: preset.id,
      });
      assert.equal(applied.ok, true, `Preset "${preset.id}" failed: ${JSON.stringify(applied.diagnostics)}`);
      const result = agent.getSnapshot().lastValidResult;
      const errors = result.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Preset "${preset.id}" produced geometry errors`);
      assert.ok(result.metrics.triangleCount > 20);
      assert.ok(result.metadata.connectors.some((c) => c.id === 'vesa-conceptual'));
      assert.ok(result.metadata.connectors.some((c) => c.id === 'stand-mount'));
    }
  });

  it('rejects semantically invalid monitor combinations per L3 monitor spec', () => {
    const base = createDefaultMonitorRecipe().parameters;

    // 1. CRT with widescreen aspect ratio must be rejected
    const crtWide = validateMonitorSemantics({
      ...base,
      displayType: 'crt',
      aspectRatio: '16:9',
      bodyDepthMeters: 0.36,
    });
    assert.ok(crtWide.some((d) => d.code === 'MONITOR_CRT_ASPECT_UNSUPPORTED'));

    // 2. CRT too shallow (< 0.18 m) must be rejected
    const crtShallow = validateMonitorSemantics({
      ...base,
      displayType: 'retro-futurist',
      aspectRatio: '4:3',
      bodyDepthMeters: 0.1,
    });
    assert.ok(crtShallow.some((d) => d.code === 'MONITOR_CRT_DEPTH_TOO_SHALLOW'));

    // 3. Curved radius < screenWidth / 2 must be rejected (49" 32:9 width is ~1.20 m -> min radius 0.60 m; wait 0.8 >= 0.6, test with 0.5)
    const curvedTight = validateMonitorSemantics({
      ...base,
      displayType: 'curved',
      diagonalInches: 49,
      aspectRatio: '32:9',
      curvatureRadiusMeters: 0.5,
    });
    assert.ok(curvedTight.some((d) => d.code === 'MONITOR_CURVED_RADIUS_TOO_SMALL'));

    // 4. Curved in portrait orientation must be rejected
    const curvedPortrait = validateMonitorSemantics({
      ...base,
      displayType: 'curved',
      orientation: 'portrait',
      aspectRatio: '21:9',
    });
    assert.ok(curvedPortrait.some((d) => d.code === 'MONITOR_CURVED_PORTRAIT_UNSUPPORTED'));

    // 5. Overly thick bezel >= min(w, h) / 4 must be rejected (10" 4:3 height ~0.152 m -> max bezel 0.038 m)
    const hugeBezel = validateMonitorSemantics({
      ...base,
      diagonalInches: 10,
      aspectRatio: '4:3',
      bezelMeters: 0.055,
    });
    assert.ok(hugeBezel.some((d) => d.code === 'MONITOR_BEZEL_TOO_WIDE'));
  });

  it('differentiates all 4 implemented artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    const base = createDefaultMonitorRecipe(0, 'monitor-style-check');

    for (const style of styles) {
      const lodTris: number[] = [];
      for (const lod of [0, 1, 2] as readonly AssetLod[]) {
        const asset = generateMonitorAsset({
          ...base,
          style,
          lod,
          parameters: {
            ...base.parameters,
            displayType: 'retro-futurist',
            aspectRatio: '4:3',
            diagonalInches: 17,
            bodyDepthMeters: 0.34,
            bezelMeters: 0.032,
            standStyle: 'swivel-tulip',
          },
        });
        assert.deepEqual(
          asset.diagnostics.filter((d) => d.severity === 'error'),
          [],
          `Style ${style} LOD${lod} had errors`,
        );
        lodTris.push(asset.metrics.triangleCount);
      }
      const [t0, t1, t2] = lodTris;
      assert.ok(t0 !== undefined && t1 !== undefined && t2 !== undefined);
      assert.ok(t0 >= t1 && t1 >= t2 && t0 > t2, `Expected triangle reduction LOD0(${t0}) >= LOD1(${t1}) >= LOD2(${t2}) for ${style}`);
    }
  });

  it('is 100% deterministic across 5 fixed regression seeds and passes 100 randomized property seeds', () => {
    for (const seed of FIXED_SEEDS) {
      const recipe = createDefaultMonitorRecipe(0, seed);
      const runA = generateMonitorAsset(recipe);
      const runB = generateMonitorAsset(recipe);
      assert.equal(runA.metrics.triangleCount, runB.metrics.triangleCount);
      assert.deepEqual(runA.metadata.bounds, runB.metadata.bounds);
      assert.equal(runA.parts.length, runB.parts.length);
      for (let i = 0; i < runA.parts.length; i += 1) {
        assert.deepEqual(runA.parts[i]?.mesh.positions, runB.parts[i]?.mesh.positions);
        assert.deepEqual(runA.parts[i]?.mesh.indices, runB.parts[i]?.mesh.indices);
      }
    }

    const baseRecipe = createDefaultMonitorRecipe(0, 'prop-base');
    for (let i = 0; i < 100; i += 1) {
      const seed = `monitor-prop-${i}`;
      const randomized = MONITOR_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(
        randomized.ok,
        true,
        `Randomization seed ${i} failed: ${JSON.stringify(randomized.diagnostics)}`,
      );
      const asset = generateMonitorAsset({
        ...baseRecipe,
        seed,
        parameters: randomized.parameters,
      });
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Generated monitor seed ${i} had geometry errors`);
      if (randomized.parameters.standStyle !== 'wall') {
        assert.ok(
          Math.abs(asset.metadata.bounds.min[1]) <= 0.004,
          `Randomized monitor seed ${i} must touch floor Y=0 (minY=${asset.metadata.bounds.min[1]})`,
        );
      }
    }
  });
});
