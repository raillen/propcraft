import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import {
  getPs1DitherOffset,
  PS1_DITHER_MATRIX_4X4,
  quantizeChannelRgb555,
  quantizeRgbaImageBufferPs1,
} from '../src/core/color/ps1-quantize';
import { generateRefrigeratorAsset } from '../src/generators/appliances/refrigerator/generate';
import { generateBarrelAsset } from '../src/generators/containers/barrel/generate';
import { generateBottleAsset } from '../src/generators/containers/bottle/generate';
import { generateCrateAsset } from '../src/generators/containers/crate/generate';
import { generateMonitorAsset } from '../src/generators/electronics/monitor/generate';
import { generateCabinetAsset } from '../src/generators/furniture/cabinet/generate';
import { generateChairAsset } from '../src/generators/furniture/chair/generate';
import { generateShelfAsset } from '../src/generators/furniture/shelf/generate';
import { generateTableAsset } from '../src/generators/furniture/table/generate';
import { generateParkBenchAsset } from '../src/generators/street/park-bench/generate';
import { generateStreetBinAsset } from '../src/generators/street/street-bin/generate';
import { generateStreetLightAsset } from '../src/generators/street/street-light/generate';
import { createDefaultRefrigeratorRecipe } from '../src/model/families/appliances/refrigerator';
import { createDefaultBarrelRecipe } from '../src/model/families/containers/barrel';
import { createDefaultBottleRecipe } from '../src/model/families/containers/bottle';
import { createDefaultCrateRecipe } from '../src/model/families/containers/crate';
import { createDefaultMonitorRecipe } from '../src/model/families/electronics/monitor';
import { createDefaultCabinetRecipe } from '../src/model/families/furniture/cabinet';
import { createDefaultChairRecipe } from '../src/model/families/furniture/chair';
import { createDefaultShelfRecipe } from '../src/model/families/furniture/shelf';
import { createDefaultTableRecipe } from '../src/model/families/furniture/table';
import { createDefaultParkBenchRecipe } from '../src/model/families/street/park-bench';
import { createDefaultStreetBinRecipe } from '../src/model/families/street/street-bin';
import { createDefaultStreetLightRecipe } from '../src/model/families/street/street-light';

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

  it('significantly reduces triangle budgets in retro-ps1 vs realistic-pbr across all 12 P0 prop families', () => {
    const tablePbr = generateTableAsset({
      ...createDefaultTableRecipe(0, 'ps1-budget'),
      artisticStyle: 'realistic-pbr',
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
      artisticStyle: 'retro-ps1',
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
      artisticStyle: 'realistic-pbr',
    });
    const barrelPs1 = generateBarrelAsset({
      ...createDefaultBarrelRecipe(0, 'ps1-budget'),
      artisticStyle: 'retro-ps1',
    });
    assert.ok(
      barrelPs1.metrics.triangleCount < barrelPbr.metrics.triangleCount * 0.35,
      `Expected PS1 barrel tris (${barrelPs1.metrics.triangleCount}) << PBR (${barrelPbr.metrics.triangleCount})`,
    );

    const chairPbr = generateChairAsset({
      ...createDefaultChairRecipe(0, 'ps1-budget'),
      artisticStyle: 'realistic-pbr',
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
      artisticStyle: 'retro-ps1',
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
      artisticStyle: 'realistic-pbr',
    });
    const cratePs1 = generateCrateAsset({
      ...createDefaultCrateRecipe(0, 'ps1-budget'),
      artisticStyle: 'retro-ps1',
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
      artisticStyle: 'realistic-pbr',
      parameters: monitorParams,
    });
    const monitorPs1 = generateMonitorAsset({
      ...monitorBase,
      artisticStyle: 'retro-ps1',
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
      artisticStyle: 'realistic-pbr',
      parameters: bottleParams,
    });
    const bottlePs1 = generateBottleAsset({
      ...bottleBase,
      artisticStyle: 'retro-ps1',
      parameters: bottleParams,
    });
    assert.ok(
      bottlePs1.metrics.triangleCount < bottlePbr.metrics.triangleCount * 0.4,
      `Expected PS1 bottle tris (${bottlePs1.metrics.triangleCount}) << PBR (${bottlePbr.metrics.triangleCount})`,
    );

    const shelfBase = createDefaultShelfRecipe(0, 'ps1-budget');
    const shelfPbr = generateShelfAsset({ ...shelfBase, artisticStyle: 'realistic-pbr' });
    const shelfPs1 = generateShelfAsset({ ...shelfBase, artisticStyle: 'retro-ps1' });
    assert.ok(
      shelfPs1.metrics.triangleCount < shelfPbr.metrics.triangleCount * 0.75,
      `Expected PS1 shelf tris (${shelfPs1.metrics.triangleCount}) < PBR (${shelfPbr.metrics.triangleCount})`,
    );

    const cabinetBase = createDefaultCabinetRecipe(0, 'ps1-budget');
    const cabinetPbr = generateCabinetAsset({ ...cabinetBase, artisticStyle: 'realistic-pbr' });
    const cabinetPs1 = generateCabinetAsset({ ...cabinetBase, artisticStyle: 'retro-ps1' });
    assert.ok(
      cabinetPs1.metrics.triangleCount < cabinetPbr.metrics.triangleCount * 0.75,
      `Expected PS1 cabinet tris (${cabinetPs1.metrics.triangleCount}) < PBR (${cabinetPbr.metrics.triangleCount})`,
    );

    const benchBase = createDefaultParkBenchRecipe(0, 'ps1-budget');
    const benchPbr = generateParkBenchAsset({ ...benchBase, artisticStyle: 'realistic-pbr' });
    const benchPs1 = generateParkBenchAsset({ ...benchBase, artisticStyle: 'retro-ps1' });
    assert.ok(
      benchPs1.metrics.triangleCount < benchPbr.metrics.triangleCount * 0.75,
      `Expected PS1 park-bench tris (${benchPs1.metrics.triangleCount}) < PBR (${benchPbr.metrics.triangleCount})`,
    );

    const binBase = createDefaultStreetBinRecipe(0, 'ps1-budget');
    const binPbr = generateStreetBinAsset({ ...binBase, artisticStyle: 'realistic-pbr' });
    const binPs1 = generateStreetBinAsset({ ...binBase, artisticStyle: 'retro-ps1' });
    assert.ok(
      binPs1.metrics.triangleCount < binPbr.metrics.triangleCount * 0.65,
      `Expected PS1 street-bin tris (${binPs1.metrics.triangleCount}) < PBR (${binPbr.metrics.triangleCount})`,
    );

    const lightBase = createDefaultStreetLightRecipe(0, 'ps1-budget');
    const lightPbr = generateStreetLightAsset({ ...lightBase, artisticStyle: 'realistic-pbr' });
    const lightPs1 = generateStreetLightAsset({ ...lightBase, artisticStyle: 'retro-ps1' });
    assert.ok(
      lightPs1.metrics.triangleCount < lightPbr.metrics.triangleCount * 0.6,
      `Expected PS1 street-light tris (${lightPs1.metrics.triangleCount}) < PBR (${lightPbr.metrics.triangleCount})`,
    );

    const fridgeBase = createDefaultRefrigeratorRecipe(0, 'ps1-budget');
    const fridgePbr = generateRefrigeratorAsset({ ...fridgeBase, artisticStyle: 'realistic-pbr' });
    const fridgePs1 = generateRefrigeratorAsset({ ...fridgeBase, artisticStyle: 'retro-ps1' });
    assert.ok(
      fridgePs1.metrics.triangleCount < fridgePbr.metrics.triangleCount * 0.75,
      `Expected PS1 refrigerator tris (${fridgePs1.metrics.triangleCount}) < PBR (${fridgePbr.metrics.triangleCount})`,
    );
  });

  it('switches to retro-ps1 via agent command and round-trips cleanly across GLB, OBJ, JSON, and HTML exports', () => {
    const agent = createStudioAgent();
    const switched = agent.registry.dispatch('recipe.patch', { artisticStyle: 'retro-ps1' });
    assert.equal(switched.ok, true);

    const snap = agent.getSnapshot();
    assert.equal(snap.recipe.artisticStyle, 'retro-ps1');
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
