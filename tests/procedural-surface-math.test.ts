import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  fbm2DPeriodic,
  hash2DPeriodic,
  synthesizeNormalMapFromHeightRgba,
  valueNoise2DPeriodic,
  voronoi2DPeriodic,
} from '../src/core/textures/procedural-surface-math';

describe('Procedural Surface Math (Seamless Noise, Voronoi & Sobel Normal Maps)', () => {
  it('is 100% deterministic and strictly periodic across u=0..1 and v=0..1 boundaries', () => {
    const seed = 4219;
    for (let i = 0; i <= 16; i += 1) {
      const t = i / 16;
      // Hash wraps modulo period
      assert.equal(hash2DPeriodic(0, i, 8, 8, seed), hash2DPeriodic(8, i, 8, 8, seed));
      assert.equal(hash2DPeriodic(i, 0, 8, 8, seed), hash2DPeriodic(i, 8, 8, 8, seed));

      // Value noise & FBM match identically on opposite UV seams
      const nLeft = valueNoise2DPeriodic(0, t, 12, 12, seed);
      const nRight = valueNoise2DPeriodic(1, t, 12, 12, seed);
      assert.ok(Math.abs(nLeft - nRight) < 1e-12, `Expected seamless X noise, diff=${Math.abs(nLeft - nRight)}`);

      const nBot = valueNoise2DPeriodic(t, 0, 12, 12, seed);
      const nTop = valueNoise2DPeriodic(t, 1, 12, 12, seed);
      assert.ok(Math.abs(nBot - nTop) < 1e-12, `Expected seamless Y noise, diff=${Math.abs(nBot - nTop)}`);

      const fLeft = fbm2DPeriodic(0, t, 6, 6, 4, seed);
      const fRight = fbm2DPeriodic(1, t, 6, 6, 4, seed);
      assert.ok(Math.abs(fLeft - fRight) < 1e-12, 'Expected seamless X FBM');
      assert.ok(fLeft >= 0 && fLeft <= 1, 'Expected FBM normalized to [0, 1]');

      const vLeft = voronoi2DPeriodic(0, t, 10, 10, seed);
      const vRight = voronoi2DPeriodic(1, t, 10, 10, seed);
      assert.ok(Math.abs(vLeft.f1 - vRight.f1) < 1e-12, 'Expected seamless X Voronoi f1');
      assert.ok(Math.abs(vLeft.edgeDist - vRight.edgeDist) < 1e-12, 'Expected seamless X Voronoi edgeDist');
      assert.equal(vLeft.cellHash, vRight.cellHash, 'Expected seamless X Voronoi cellHash');
      assert.ok(vLeft.f1 <= vLeft.f2, 'Expected Voronoi f1 <= f2');
      assert.ok(vLeft.edgeDist >= 0, 'Expected non-negative Voronoi edgeDist');
    }
  });

  it('synthesizes flat neutral normal (128, 128, 255) on uniform heightfields and accurate tangent slopes on ramps', () => {
    const w = 16;
    const h = 16;
    const flat = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i += 1) {
      flat[i * 4] = 128;
      flat[i * 4 + 1] = 128;
      flat[i * 4 + 2] = 128;
      flat[i * 4 + 3] = 255;
    }

    const flatNormals = synthesizeNormalMapFromHeightRgba(flat, w, h, 2.5, true);
    for (let i = 0; i < w * h; i += 1) {
      assert.equal(flatNormals[i * 4], 128);
      assert.equal(flatNormals[i * 4 + 1], 128);
      assert.equal(flatNormals[i * 4 + 2], 255);
      assert.equal(flatNormals[i * 4 + 3], 255);
    }

    // Height dome centered at (8, 8): top edge slopes up toward +V (G > 128), left edge tilts left (R < 128)
    const dome = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const dist = Math.hypot(x - 8, y - 8);
        const val = Math.max(0, Math.min(255, Math.round(255 * Math.max(0, 1 - dist / 6))));
        const idx = (y * w + x) * 4;
        dome[idx] = val;
        dome[idx + 1] = val;
        dome[idx + 2] = val;
        dome[idx + 3] = 255;
      }
    }

    const domeNormals = synthesizeNormalMapFromHeightRgba(dome, w, h, 3.0, false);
    const topIdx = (5 * w + 8) * 4;
    const botIdx = (11 * w + 8) * 4;
    const leftIdx = (8 * w + 5) * 4;
    const rightIdx = (8 * w + 11) * 4;

    assert.ok((domeNormals[topIdx + 1] ?? 128) > 140, 'Top of bump should point toward +V (G > 128)');
    assert.ok((domeNormals[botIdx + 1] ?? 128) < 116, 'Bottom of bump should point toward -V (G < 128)');
    assert.ok((domeNormals[leftIdx] ?? 128) < 116, 'Left of bump should point toward -U (R < 128)');
    assert.ok((domeNormals[rightIdx] ?? 128) > 140, 'Right of bump should point toward +U (R > 128)');

    // Every normal vector is normalized to unit length
    for (let i = 0; i < w * h; i += 1) {
      const nx = ((domeNormals[i * 4] ?? 128) / 255) * 2 - 1;
      const ny = ((domeNormals[i * 4 + 1] ?? 128) / 255) * 2 - 1;
      const nz = ((domeNormals[i * 4 + 2] ?? 255) / 255) * 2 - 1;
      const len = Math.hypot(nx, ny, nz);
      assert.ok(Math.abs(len - 1) < 0.03, `Expected unit normal length, got ${len}`);
    }
  });
});
