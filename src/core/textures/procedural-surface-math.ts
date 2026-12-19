/**
 * Pure, headless, deterministic 2D procedural surface math for seamless PBR texture synthesis.
 * Zero DOM, zero Three.js, zero nondeterministic RNG — safe for Node unit tests and browser rendering.
 */

export interface VoronoiSample {
  /** Distance from sample point to nearest cell site (in cell-grid units). */
  readonly f1: number;
  /** Distance from sample point to second-nearest cell site (in cell-grid units). */
  readonly f2: number;
  /** Approximate distance to nearest Voronoi cell border (`f2 - f1`). */
  readonly edgeDist: number;
  /** Deterministic hash value in [0, 1) associated with the nearest cell. */
  readonly cellHash: number;
}

function wrapInt(value: number, period: number): number {
  const m = value % period;
  return m < 0 ? m + period : m;
}

function quinticFade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

/**
 * Fast 32-bit integer avalanche hash over a toroidally periodic 2D integer lattice.
 * Returns a deterministic float in [0, 1).
 */
export function hash2DPeriodic(
  ix: number,
  iy: number,
  periodX: number,
  periodY: number,
  seed: number,
): number {
  const px = Math.max(1, Math.round(periodX));
  const py = Math.max(1, Math.round(periodY));
  const wx = wrapInt(ix, px);
  const wy = wrapInt(iy, py);
  let h = (Math.imul(wx, 374761393) + Math.imul(wy, 668265263) + Math.imul(seed | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = (h ^ (h >>> 16)) >>> 0;
  return h / 4294967296;
}

/**
 * Smooth C2-continuous toroidally periodic value noise in [0, 1].
 * Guaranteed exact equality across u=0/u=1 and v=0/v=1 boundaries.
 */
export function valueNoise2DPeriodic(
  u: number,
  v: number,
  periodX: number,
  periodY: number,
  seed: number,
): number {
  const px = Math.max(1, Math.round(periodX));
  const py = Math.max(1, Math.round(periodY));
  const fx = u * px;
  const fy = v * py;
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const tx = quinticFade(fx - ix);
  const ty = quinticFade(fy - iy);

  const n00 = hash2DPeriodic(ix, iy, px, py, seed);
  const n10 = hash2DPeriodic(ix + 1, iy, px, py, seed);
  const n01 = hash2DPeriodic(ix, iy + 1, px, py, seed);
  const n11 = hash2DPeriodic(ix + 1, iy + 1, px, py, seed);

  const nx0 = n00 + (n10 - n00) * tx;
  const nx1 = n01 + (n11 - n01) * tx;
  return nx0 + (nx1 - nx0) * ty;
}

/**
 * Multi-octave toroidally seamless fractal Brownian motion in [0, 1].
 */
export function fbm2DPeriodic(
  u: number,
  v: number,
  basePeriodX: number,
  basePeriodY: number,
  octaves: number,
  seed: number,
  persistence = 0.5,
): number {
  let total = 0;
  let amplitude = 1;
  let norm = 0;
  let px = Math.max(1, Math.round(basePeriodX));
  let py = Math.max(1, Math.round(basePeriodY));
  const count = Math.max(1, Math.min(8, Math.round(octaves)));

  for (let o = 0; o < count; o += 1) {
    total += valueNoise2DPeriodic(u, v, px, py, seed + o * 1013) * amplitude;
    norm += amplitude;
    amplitude *= persistence;
    px *= 2;
    py *= 2;
  }

  return norm > 0 ? total / norm : 0.5;
}

/**
 * Toroidally seamless 2D Voronoi cellular distance field (Euclidean).
 * Ideal for pebbled leather, hammered forged metal dimples, stone pores, and cork granules.
 */
export function voronoi2DPeriodic(
  u: number,
  v: number,
  cellsX: number,
  cellsY: number,
  seed: number,
  jitter = 0.84,
): VoronoiSample {
  const cxCount = Math.max(1, Math.round(cellsX));
  const cyCount = Math.max(1, Math.round(cellsY));
  const fx = u * cxCount;
  const fy = v * cyCount;
  const baseIx = Math.floor(fx);
  const baseIy = Math.floor(fy);
  const clampedJitter = Math.max(0, Math.min(0.96, jitter));
  const offsetBias = (1 - clampedJitter) * 0.5;

  let minD1Sq = 1e9;
  let minD2Sq = 1e9;
  let bestHash = 0.5;

  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const nx = baseIx + dx;
      const ny = baseIy + dy;
      const jx = offsetBias + hash2DPeriodic(nx, ny, cxCount, cyCount, seed) * clampedJitter;
      const jy = offsetBias + hash2DPeriodic(nx, ny, cxCount, cyCount, seed + 7919) * clampedJitter;
      const diffX = nx + jx - fx;
      const diffY = ny + jy - fy;
      const dSq = diffX * diffX + diffY * diffY;
      if (dSq < minD1Sq) {
        minD2Sq = minD1Sq;
        minD1Sq = dSq;
        bestHash = hash2DPeriodic(nx, ny, cxCount, cyCount, seed + 15731);
      } else if (dSq < minD2Sq) {
        minD2Sq = dSq;
      }
    }
  }

  const f1 = Math.sqrt(minD1Sq);
  const f2 = Math.sqrt(minD2Sq);
  return {
    f1,
    f2,
    edgeDist: Math.max(0, f2 - f1),
    cellHash: bestHash,
  };
}

function clampByte(n: number): number {
  if (n <= 0) return 0;
  if (n >= 255) return 255;
  return Math.round(n);
}

/**
 * Synthesizes an OpenGL tangent-space normal map RGBA buffer from an 8-bit heightfield RGBA buffer
 * using a 3x3 Sobel gradient operator.
 *
 * Sign convention matches Three.js CanvasTexture (flipY = true, +U right, +V up):
 * - Higher height toward +X (right) tilts normal toward -X (nx < 0)
 * - Higher height toward +Y (down in canvas = -V) tilts normal toward +V (ny > 0)
 */
export function synthesizeNormalMapFromHeightRgba(
  heightRgba: Uint8ClampedArray,
  width: number,
  height: number,
  strength: number,
  wrapEdges = true,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(width * height * 4);
  if (width <= 0 || height <= 0) return out;

  const sample = (x: number, y: number): number => {
    const sx = wrapEdges ? wrapInt(x, width) : Math.max(0, Math.min(width - 1, x));
    const sy = wrapEdges ? wrapInt(y, height) : Math.max(0, Math.min(height - 1, y));
    return (heightRgba[(sy * width + sx) * 4] ?? 128) / 255;
  };

  // Scale Sobel derivative (/8 normalization) by requested surface relief strength
  const gain = strength * 0.25;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const tl = sample(x - 1, y - 1);
      const tc = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const ml = sample(x - 1, y);
      const mr = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const bc = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dX = tr + 2 * mr + br - (tl + 2 * ml + bl);
      const dY = bl + 2 * bc + br - (tl + 2 * tc + tr);

      let nx = -dX * gain;
      let ny = dY * gain;
      let nz = 1.0;
      const invLen = 1 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * width + x) * 4;
      out[idx] = clampByte((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = clampByte((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = clampByte((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  return out;
}
