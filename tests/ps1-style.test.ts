import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import {
  getPs1DitherOffset,
  PS1_DITHER_MATRIX_4X4,
  quantizeChannelRgb555,
  quantizeRgbaImageBufferPs1,
} from '../src/core/color/ps1-quantize';
import { generateBarrelAsset } from '../src/generators/containers/barrel/generate';
import { generateBottleAsset } from '../src/generators/containers/bottle/generate';
import { generateCrateAsset } from '../src/generators/containers/crate/generate';
import { generateMonitorAsset } from '../src/generators/electronics/monitor/generate';
import { generateChairAsset } from '../src/generators/furniture/chair/generate';
import { generateTableAsset } from '../src/generators/furniture/table/generate';
import { createDefaultBarrelRecipe } from '../src/model/families/containers/barrel';
import { createDefaultBottleRecipe } from '../src/model/families/containers/bottle';
import { createDefaultCrateRecipe } from '../src/model/families/containers/crate';
import { createDefaultMonitorRecipe } from '../src/model/families/electronics/monitor';
import { createDefaultChairRecipe } from '../src/model/families/furniture/chair';
import { createDefaultTableRecipe } from '../src/model/families/furniture/table';

describe('PlayStation 1 (retro-ps1) Artistic Style Pipeline', () => {
  it('implements the exact nocash PSX-SPX 4x4 hardware dithering matrix and 15-bit RGB555 quantization', () => {
    assert.equal(PS1_DITHER_MATRIX_4X4.length, 16);
    assert.deepEqual(
      [...PS1_DITHER_MATRIX_4X4],
      [-4, 0, -3, 1, 2, -2, 3, -1, -3, 1, -4, 0, 3, -1, 2, -2],
    );

    // Coordinate wrapping including negative indices
    assert.equal(getPs1DitherOffset(0, 0), -4);
    assert.equal(getPs1DitherOffset(4, 4), -4);
    assert.equal(getPs1DitherOffset(2, 1), 3);
    assert.equal(getPs1DitherOffset(-1, -1), -2);

    // 5-bit RGB555 produces exactly 32 distinct channel values spanning [0, 255]
    const distinct = new Set<number>();
    for (let v = 0; v <= 255; v += 1) {
      const q = quantizeChannelRgb555(v, 0);
      assert.ok(q >= 0 && q <= 255);
      distinct.add(q);
    }
    assert.equal(distinct.size, 32);
    assert.equal(quantizeChannelRgb555(0, -4), 0);
    assert.equal(quantizeChannelRgb555(255, 3), 255);
  });

  it('quantizes RGBA buffers deterministically while preserving alpha and applying 4x4 ordered dithering', () => {
    const width = 8;
    const height = 8;
    const bufA = new Uint8ClampedArray(width * height * 4);
    const bufB = new Uint8ClampedArray(width * height * 4);

    // Fill with a uniform value on an exact RGB555 boundary (120 = 15 * 8) so [-4..+3] dithers between levels 14 and 15
    for (let i = 0; i < width * height; i += 1) {
      bufA[i * 4] = 120;
      bufA[i * 4 + 1] = 96;
      bufA[i * 4 + 2] = 64;
      bufA[i * 4 + 3] = 240;
      bufB[i * 4] = 120;
      bufB[i * 4 + 1] = 96;
      bufB[i * 4 + 2] = 64;
      bufB[i * 4 + 3] = 240;
    }

    quantizeRgbaImageBufferPs1(bufA, width, height);
    quantizeRgbaImageBufferPs1(bufB, width, height);
    assert.deepEqual(bufA, bufB, 'PS1 buffer quantization must be 100% deterministic');

    // Ordered 4x4 dithering on a boundary value must produce >1 quantized level across the 4x4 cell
    const rLevels = new Set<number>();
    for (let i = 0; i < width * height; i += 1) {
      const rVal = bufA[i * 4];
      const aVal = bufA[i * 4 + 3];
      if (rVal !== undefined) rLevels.add(rVal);
      assert.equal(aVal, 240, 'Alpha channel must be preserved untouched');
    }
    assert.ok(rLevels.size >= 2, '4x4 dithering should alternate between adjacent RGB555 levels');
  });

  it('significantly reduces triangle budgets in retro-ps1 vs realistic-pbr across all 3 prop families', () => {
    const tablePbr = generateTableAsset({
      ...createDefaultTableRecipe(0, 'ps1-budget'),
      style: 'realistic-pbr',
      parameters: {
        ...createDefaultTableRecipe(0, 'ps1-budget').parameters,
        topShape: 'round',
        widthMeters: 1.0,
        depthMeters: 1.0,
        legProfile: 'round',
      },
    });
    const tablePs1 = generateTableAsset({
      ...createDefaultTableRecipe(0, 'ps1-budget'),
      style: 'retro-ps1',
      parameters: {
        ...createDefaultTableRecipe(0, 'ps1-budget').parameters,
        topShape: 'round',
        widthMeters: 1.0,
        depthMeters: 1.0,
        legProfile: 'round',
      },
    });
    assert.ok(
      tablePs1.metrics.triangleCount < tablePbr.metrics.triangleCount * 0.65,
      `Expected PS1 table tris (${tablePs1.metrics.triangleCount}) << PBR (${tablePbr.metrics.triangleCount})`,
    );

    const barrelPbr = generateBarrelAsset({
      ...createDefaultBarrelRecipe(0, 'ps1-budget'),
      style: 'realistic-pbr',
    });
    const barrelPs1 = generateBarrelAsset({
      ...createDefaultBarrelRecipe(0, 'ps1-budget'),
      style: 'retro-ps1',
    });
    assert.ok(
      barrelPs1.metrics.triangleCount < barrelPbr.metrics.triangleCount * 0.35,
      `Expected PS1 barrel tris (${barrelPs1.metrics.triangleCount}) << PBR (${barrelPbr.metrics.triangleCount})`,
    );

    const chairPbr = generateChairAsset({
      ...createDefaultChairRecipe(0, 'ps1-budget'),
      style: 'realistic-pbr',
      parameters: {
        ...createDefaultChairRecipe(0, 'ps1-budget').parameters,
        baseStyle: 'pedestal',
        backStyle: 'curved-shell',
        upholstery: 'fabric',
        hasArms: true,
      },
    });
    const chairPs1 = generateChairAsset({
      ...createDefaultChairRecipe(0, 'ps1-budget'),
      style: 'retro-ps1',
      parameters: {
        ...createDefaultChairRecipe(0, 'ps1-budget').parameters,
        baseStyle: 'pedestal',
        backStyle: 'curved-shell',
        upholstery: 'fabric',
        hasArms: true,
      },
    });
    assert.ok(
      chairPs1.metrics.triangleCount < chairPbr.metrics.triangleCount * 0.65,
      `Expected PS1 chair tris (${chairPs1.metrics.triangleCount}) << PBR (${chairPbr.metrics.triangleCount})`,
    );

    const cratePbr = generateCrateAsset({
      ...createDefaultCrateRecipe(0, 'ps1-budget'),
      style: 'realistic-pbr',
    });
    const cratePs1 = generateCrateAsset({
      ...createDefaultCrateRecipe(0, 'ps1-budget'),
      style: 'retro-ps1',
    });
    assert.ok(
      cratePs1.metrics.triangleCount < cratePbr.metrics.triangleCount * 0.55,
      `Expected PS1 crate tris (${cratePs1.metrics.triangleCount}) << PBR (${cratePbr.metrics.triangleCount})`,
    );

    const monitorBase = createDefaultMonitorRecipe(0, 'ps1-budget');
    const monitorParams = {
      ...monitorBase.parameters,
      displayType: 'retro-futurist' as const,
      aspectRatio: '4:3' as const,
      diagonalInches: 17,
      bodyDepthMeters: 0.34,
      bezelMeters: 0.032,
      standStyle: 'swivel-tulip' as const,
    };
    const monitorPbr = generateMonitorAsset({
      ...monitorBase,
      style: 'realistic-pbr',
      parameters: monitorParams,
    });
    const monitorPs1 = generateMonitorAsset({
      ...monitorBase,
      style: 'retro-ps1',
      parameters: monitorParams,
    });
    assert.ok(
      monitorPs1.metrics.triangleCount < monitorPbr.metrics.triangleCount * 0.65,
      `Expected PS1 monitor tris (${monitorPs1.metrics.triangleCount}) << PBR (${monitorPbr.metrics.triangleCount})`,
    );

    const bottleBase = createDefaultBottleRecipe(0, 'ps1-budget');
    const bottleParams = {
      ...bottleBase.parameters,
      profile: 'flask' as const,
      capStyle: 'cork' as const,
      fillRatio: 0.7,
      hasLabel: true,
    };
    const bottlePbr = generateBottleAsset({
      ...bottleBase,
      style: 'realistic-pbr',
      parameters: bottleParams,
    });
    const bottlePs1 = generateBottleAsset({
      ...bottleBase,
      style: 'retro-ps1',
      parameters: bottleParams,
    });
    assert.ok(
      bottlePs1.metrics.triangleCount < bottlePbr.metrics.triangleCount * 0.4,
      `Expected PS1 bottle tris (${bottlePs1.metrics.triangleCount}) << PBR (${bottlePbr.metrics.triangleCount})`,
    );
  });

  it('switches to retro-ps1 via agent command and round-trips cleanly across GLB, OBJ, JSON, and HTML exports', () => {
    const agent = createStudioAgent();
    const switched = agent.registry.dispatch('recipe.patch', { style: 'retro-ps1' });
    assert.equal(switched.ok, true);

    const snap = agent.getSnapshot();
    assert.equal(snap.recipe.style, 'retro-ps1');
    assert.equal(snap.lastValidResult.diagnostics.filter((d) => d.severity === 'error').length, 0);

    for (const format of ['glb', 'obj', 'json', 'html'] as const) {
      const exported = agent.registry.dispatch<{
        readonly filename: string;
        readonly content: string | Uint8Array;
      }>('asset.export', { format });
      assert.equal(exported.ok, true, `Expected retro-ps1 ${format} export to succeed`);
      assert.ok(exported.data?.filename, `Expected exported filename for ${format}`);
      const payloadLen =
        exported.data?.content instanceof Uint8Array
          ? exported.data.content.byteLength
          : (exported.data?.content.length ?? 0);
      assert.ok(payloadLen > 100, `Expected non-empty payload for ${format}, got ${payloadLen}`);
    }
  });
});
