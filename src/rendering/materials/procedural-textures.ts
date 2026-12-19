import * as THREE from 'three';
import { quantizeRgbaImageBufferPs1 } from '../../core/color/ps1-quantize';
import { createMulberry32 } from '../../core/random/prng';
import {
  fbm2DPeriodic,
  hash2DPeriodic,
  synthesizeNormalMapFromHeightRgba,
  valueNoise2DPeriodic,
  voronoi2DPeriodic,
} from '../../core/textures/procedural-surface-math';
import {
  getMaterialPresetDescriptor,
  getStyleDescriptor,
  type ArtisticStyleId,
  type PartMaterialSpec,
} from '../../model/assets/contract';

export interface ProceduralTextureSet {
  readonly albedoMap: THREE.CanvasTexture;
  readonly bumpMap: THREE.CanvasTexture;
  readonly normalMap: THREE.CanvasTexture | null;
  readonly roughnessMap: THREE.CanvasTexture;
}

function parseHexRgb(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return [160, 140, 120];
  }
  return [r, g, b];
}

function clampByte(n: number): number {
  if (n <= 0) return 0;
  if (n >= 255) return 255;
  return Math.round(n);
}

function clamp01(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / Math.max(1e-6, edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function adjustSaturationRgb(
  r: number,
  g: number,
  b: number,
  multiplier: number,
): readonly [number, number, number] {
  const lum = 0.299 * r + 0.587 * g + 0.114 * b;
  return [
    clampByte(lum + (r - lum) * multiplier),
    clampByte(lum + (g - lum) * multiplier),
    clampByte(lum + (b - lum) * multiplier),
  ];
}

function createCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeat: number,
  maxAnisotropy: number,
  pixelated = false,
  clampEdge = false,
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  const wrap = clampEdge ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  texture.wrapS = wrap;
  texture.wrapT = wrap;
  texture.repeat.set(clampEdge ? 1 : repeat, clampEdge ? 1 : repeat);
  if (pixelated) {
    texture.minFilter = THREE.NearestFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.generateMipmaps = false;
    texture.anisotropy = 1;
  } else {
    texture.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
  }
  texture.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function downsampleCanvasToPs1(
  source: HTMLCanvasElement,
  targetSize: number,
  applyPs1ColorQuantize: boolean,
): HTMLCanvasElement {
  const out = createCanvas(targetSize);
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(source, 0, 0, targetSize, targetSize);
  if (applyPs1ColorQuantize) {
    const imgData = ctx.getImageData(0, 0, targetSize, targetSize);
    quantizeRgbaImageBufferPs1(imgData.data, targetSize, targetSize, {
      contrastBoost: 1.14,
      brightnessScale: 0.96,
    });
    ctx.putImageData(imgData, 0, 0);
  }
  return out;
}

interface SurfaceSynthesisContext {
  readonly size: number;
  readonly baseR: number;
  readonly baseG: number;
  readonly baseB: number;
  readonly baseRough: number;
  readonly colorVariation: number;
  readonly isHorizontal: boolean;
  readonly style: ArtisticStyleId;
  readonly seed: number;
  readonly albedoData: Uint8ClampedArray;
  readonly heightData: Uint8ClampedArray;
  readonly roughData: Uint8ClampedArray;
}

function writePixel(
  ctx: SurfaceSynthesisContext,
  idx: number,
  r: number,
  g: number,
  b: number,
  height01: number,
  rough01: number,
): void {
  const hByte = clampByte(height01 * 255);
  const rByte = clampByte(rough01 * 255);
  ctx.albedoData[idx] = clampByte(r);
  ctx.albedoData[idx + 1] = clampByte(g);
  ctx.albedoData[idx + 2] = clampByte(b);
  ctx.albedoData[idx + 3] = 255;

  ctx.heightData[idx] = hByte;
  ctx.heightData[idx + 1] = hByte;
  ctx.heightData[idx + 2] = hByte;
  ctx.heightData[idx + 3] = 255;

  ctx.roughData[idx] = rByte;
  ctx.roughData[idx + 1] = rByte;
  ctx.roughData[idx + 2] = rByte;
  ctx.roughData[idx + 3] = 255;
}

function synthesizeWoodSurface(ctx: SurfaceSynthesisContext, isStylized: boolean): void {
  const { size, baseR, baseG, baseB, baseRough, colorVariation, isHorizontal, style, seed } = ctx;
  const plankCount = isStylized ? 4 : 5;
  const ringFreq = style === 'cartoon-cozy' ? 12 : isStylized ? 16 : 22;
  const grainStrength = style === 'cartoon-cozy' ? 0.68 : 1.0;

  // Deterministic subtle tight wood knots (placed in seamless toroidal UV coordinates)
  const knotCount = style === 'cartoon-cozy' ? 1 : 2;
  const knots: { readonly along: number; readonly across: number; readonly rAlong: number; readonly rAcross: number }[] = [];
  for (let k = 0; k < knotCount; k += 1) {
    knots.push({
      along: hash2DPeriodic(k, 1, 16, 4, seed + 511),
      across: hash2DPeriodic(k, 2, 16, 4, seed + 887),
      rAlong: 0.06 + hash2DPeriodic(k, 3, 16, 4, seed + 991) * 0.04,
      rAcross: 0.018 + hash2DPeriodic(k, 4, 16, 4, seed + 1231) * 0.012,
    });
  }

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const along = isHorizontal ? u : v;
      const across = isHorizontal ? v : u;

      const plankPos = across * plankCount;
      const plankIdx = Math.floor(plankPos);
      const plankLocal = plankPos - plankIdx;
      const plankSeed = seed + plankIdx * 3571;

      // Per-plank warm tonal shift + subtle furniture joinery seam
      const plankTone = (hash2DPeriodic(plankIdx, 0, plankCount, 1, seed + 17) - 0.5) * (14 + colorVariation * 42);
      const distToSeam = Math.min(plankLocal, 1 - plankLocal);
      const seamFactor = smoothstep(0.0, 0.018, distToSeam);

      // Anisotropic domain-warped natural cathedral growth rings
      const macroWarp = fbm2DPeriodic(along, across, 2, 5, 3, plankSeed) - 0.5;
      const fineFiber = valueNoise2DPeriodic(along, across, 4, 72, plankSeed + 193) - 0.5;
      const vesselPores = valueNoise2DPeriodic(along, across, 24, 96, plankSeed + 709);

      // Subtle knot deflection & core darkening
      let knotDeflect = 0;
      let knotDark = 0;
      for (const kn of knots) {
        let da = Math.abs(along - kn.along);
        if (da > 0.5) da = 1 - da;
        let dc = Math.abs(across - kn.across);
        if (dc > 0.5) dc = 1 - dc;
        const normDist = Math.hypot(da / kn.rAlong, dc / kn.rAcross);
        if (normDist < 2.0) {
          const influence = Math.exp(-normDist * normDist * 1.3);
          knotDeflect += influence * 0.09;
          knotDark = Math.max(knotDark, Math.exp(-normDist * normDist * 4.0));
        }
      }

      const ringPhase = (across * ringFreq + macroWarp * 1.85 + knotDeflect * 6.0) * Math.PI * 2;
      const ringWave = Math.pow(0.5 + 0.5 * Math.sin(ringPhase), 1.45);
      const poreMask = vesselPores > 0.89 ? (vesselPores - 0.89) / 0.11 : 0;

      const grainDelta =
        ((ringWave - 0.45) * 18 + fineFiber * 12 - poreMask * 14 - knotDark * 34) * grainStrength;
      const ao = 0.9 + 0.1 * seamFactor;

      const r = (baseR + plankTone + grainDelta * 1.04) * ao;
      const g = (baseG + plankTone * 0.86 + grainDelta * 0.88) * ao;
      const b = (baseB + plankTone * 0.68 + grainDelta * 0.68) * ao;

      const height =
        (0.52 + (ringWave - 0.5) * 0.11 + fineFiber * 0.08 - poreMask * 0.18 - knotDark * 0.09) *
          (0.84 + 0.16 * seamFactor);
      const rough = clamp01(
        baseRough +
          (0.5 - ringWave) * 0.08 +
          poreMask * 0.12 +
          (1 - seamFactor) * 0.12 +
          knotDark * 0.06,
      );

      writePixel(ctx, (y * size + x) * 4, r, g, b, height, rough);
    }
  }
}

function synthesizeBrushedMetalSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, colorVariation, isHorizontal, seed } = ctx;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const along = isHorizontal ? u : v;
      const across = isHorizontal ? v : u;

      // Silky fine anisotropic hairline brush streaks + gentle rolling-mill sheen bands
      const fineStreak = valueNoise2DPeriodic(along, across, 2, 160, seed + 13) - 0.5;
      const microStreak = valueNoise2DPeriodic(along, across, 6, 240, seed + 109) - 0.5;
      const millBand = fbm2DPeriodic(along, across, 2, 10, 2, seed + 421) - 0.5;

      const brushSignal = fineStreak * 0.58 + microStreak * 0.42;
      const tonalShift = brushSignal * (13 + colorVariation * 14) + millBand * 8;

      const r = baseR + tonalShift;
      const g = baseG + tonalShift * 0.99;
      const b = baseB + tonalShift * 1.01;

      const height = 0.5 + brushSignal * 0.14 + millBand * 0.04;
      const rough = clamp01(baseRough + brushSignal * 0.09 + millBand * 0.05);

      writePixel(ctx, (y * size + x) * 4, r, g, b, height, rough);
    }
  }
}

function synthesizeForgedMetalSurface(
  ctx: SurfaceSynthesisContext,
  mode: 'forged-metal' | 'oxidized' | 'ornate',
): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  if (mode === 'forged-metal') {
    // Authentic fine sand-cast / matte dark wrought-iron grain (smooth micro-pebble, no coarse cobblestone cells)
    for (let y = 0; y < size; y += 1) {
      const v = y / size;
      for (let x = 0; x < size; x += 1) {
        const u = x / size;
        const castMacro = fbm2DPeriodic(u, v, 8, 8, 3, seed + 37) - 0.5;
        const sandGrain = valueNoise2DPeriodic(u, v, 64, 64, seed + 251) - 0.5;
        const microSpeck = valueNoise2DPeriodic(u, v, 112, 112, seed + 613) - 0.5;

        const tonal = castMacro * 12 + sandGrain * 9 + microSpeck * 5;
        const height = clamp01(0.5 + castMacro * 0.09 + sandGrain * 0.12 + microSpeck * 0.06);
        const rough = clamp01(baseRough + castMacro * 0.08 + Math.abs(sandGrain) * 0.09);

        writePixel(ctx, (y * size + x) * 4, baseR + tonal, baseG + tonal, baseB + tonal, height, rough);
      }
    }
    return;
  }

  const cells = mode === 'ornate' ? 16 : 22;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const cell = voronoi2DPeriodic(u, v, cells, cells, seed + 37, 0.82);
      const scaleNoise = fbm2DPeriodic(u, v, 10, 10, 3, seed + 251) - 0.5;

      // Soft subtle hammered dimple (no harsh bright polygon ridges)
      const dimple = smoothstep(0.0, 0.9, cell.f1);

      let ornamentRelief = 0;
      if (mode === 'ornate') {
        const scrollA = Math.sin(u * Math.PI * 10 + Math.cos(v * Math.PI * 10) * 1.2);
        const scrollB = Math.sin(v * Math.PI * 10 + Math.cos(u * Math.PI * 10) * 1.2);
        ornamentRelief = Math.max(0, scrollA * scrollB) * 0.24;
      }

      let r = baseR + ((dimple - 0.5) * 12 + scaleNoise * 14 + ornamentRelief * 24);
      let g = baseG + ((dimple - 0.5) * 11 + scaleNoise * 13 + ornamentRelief * 20);
      let b = baseB + ((dimple - 0.5) * 10 + scaleNoise * 12 + ornamentRelief * 12);

      let patinaMix = 0;
      if (mode === 'oxidized') {
        const patinaField = fbm2DPeriodic(u, v, 5, 5, 3, seed + 977);
        patinaMix = smoothstep(0.54, 0.8, patinaField);
        r = r * (1 - patinaMix * 0.42) + 74 * (patinaMix * 0.42);
        g = g * (1 - patinaMix * 0.42) + 128 * (patinaMix * 0.42);
        b = b * (1 - patinaMix * 0.42) + 114 * (patinaMix * 0.42);
      }

      const height = clamp01(0.48 + (dimple - 0.5) * 0.14 + scaleNoise * 0.08 + ornamentRelief * 0.22);
      const rough = clamp01(baseRough + (0.5 - dimple) * 0.08 + patinaMix * 0.22 - ornamentRelief * 0.1);

      writePixel(ctx, (y * size + x) * 4, r, g, b, height, rough);
    }
  }
}

function synthesizeFabricSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, colorVariation, seed } = ctx;
  const threadPairs = 32; // 64 interlaced threads per 256px tile -> crisp 4px yarn pitch
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const ty = v * threadPairs * 2;
    const iy = Math.floor(ty);
    const fy = ty - iy;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const tx = u * threadPairs * 2;
      const ix = Math.floor(tx);
      const fx = tx - ix;

      // 2x2 basket / twill weave phase
      const isWarpTop = ((ix + iy) & 1) === 0;
      const acrossThread = isWarpTop ? fx : fy;
      const alongThread = isWarpTop ? fy : fx;

      // Parabolic thread crown across width + gentle under-over undulation along thread
      const crossCrown = Math.sin(acrossThread * Math.PI);
      const archCrown = 0.62 + 0.38 * Math.sin(alongThread * Math.PI);
      const threadHeight = crossCrown * archCrown;

      // Organic heathered yarn slub & micro-fuzz
      const slub = valueNoise2DPeriodic(u, v, isWarpTop ? 6 : 48, isWarpTop ? 48 : 6, seed + 33) - 0.5;
      const heather = fbm2DPeriodic(u, v, 8, 8, 2, seed + 521) - 0.5;
      const shade = (threadHeight - 0.52) * 24 + slub * (14 + colorVariation * 26) + heather * 12;

      const weaveTint = isWarpTop ? 3 : -3;
      const r = baseR + shade + weaveTint;
      const g = baseG + shade + weaveTint * 0.5;
      const b = baseB + shade - weaveTint * 0.5;

      const height = clamp01(0.26 + threadHeight * 0.56 + slub * 0.06);
      const rough = clamp01(baseRough + (0.6 - threadHeight) * 0.12 + Math.abs(slub) * 0.06);

      writePixel(ctx, (y * size + x) * 4, r, g, b, height, rough);
    }
  }
}

function synthesizeLeatherSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  const cells = 28;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const cell = voronoi2DPeriodic(u, v, cells, cells, seed + 71, 0.86);
      const patina = fbm2DPeriodic(u, v, 4, 4, 3, seed + 307) - 0.5;

      // Domain-warped supple hide crease lines
      const creaseNoise = fbm2DPeriodic(u + patina * 0.1, v - patina * 0.08, 5, 4, 2, seed + 823);
      const crease = 1 - smoothstep(0.0, 0.07, Math.abs(creaseNoise - 0.5));

      // Rounded supple pebbled hide domes separated by subtle pore valleys
      const pebbleDome = smoothstep(0.02, 0.24, cell.edgeDist);
      const cellTint = (cell.cellHash - 0.5) * 10;
      const shade = (pebbleDome - 0.68) * 18 + patina * 18 + cellTint - crease * 12;

      const r = baseR + shade * 1.05;
      const g = baseG + shade * 0.94;
      const b = baseB + shade * 0.84;

      const height = clamp01(0.38 + pebbleDome * 0.34 - crease * 0.14 + patina * 0.06);
      const rough = clamp01(baseRough + (1 - pebbleDome) * 0.16 + crease * 0.12 - patina * 0.1);

      writePixel(ctx, (y * size + x) * 4, r, g, b, height, rough);
    }
  }
}

function synthesizeMarbleSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, style, seed } = ctx;
  const veinPower = style === 'cartoon-cozy' ? 4.5 : 7.5;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      // Domain-warped FBM mineral clouds + branching ridged Carrara veins
      const warpX = fbm2DPeriodic(u, v, 3, 3, 3, seed + 19) - 0.5;
      const warpY = fbm2DPeriodic(u, v, 3, 3, 3, seed + 157) - 0.5;
      const wu = u + warpX * 0.28;
      const wv = v + warpY * 0.28;

      const cloud = fbm2DPeriodic(wu, wv, 4, 4, 3, seed + 331);
      const primaryField = fbm2DPeriodic(wu * 1.0 + wv * 0.5, wv * 1.0 - wu * 0.35, 3, 3, 4, seed + 641);
      const secondaryField = fbm2DPeriodic(wu, wv, 6, 6, 3, seed + 911);

      const primaryVein = Math.pow(clamp01(1 - Math.abs(primaryField * 2 - 1)), veinPower);
      const secondaryVein = Math.pow(clamp01(1 - Math.abs(secondaryField * 2 - 1)), veinPower + 2) * 0.55;
      const totalVein = clamp01(primaryVein + secondaryVein);
      const crystalMicro = (valueNoise2DPeriodic(u, v, 96, 96, seed + 1103) - 0.5) * 6;

      // Mineral veins darken light marble and lighten dark Nero Marquina marble naturally
      const baseLum = 0.299 * baseR + 0.587 * baseG + 0.114 * baseB;
      const veinTargetR = baseLum > 110 ? 78 : 212;
      const veinTargetG = baseLum > 110 ? 82 : 206;
      const veinTargetB = baseLum > 110 ? 92 : 196;

      const cloudDelta = (cloud - 0.5) * 26 + crystalMicro;
      const cr = baseR + cloudDelta;
      const cg = baseG + cloudDelta * 0.96;
      const cb = baseB + cloudDelta * 0.92;

      const mix = totalVein * 0.62;
      const r = cr * (1 - mix) + veinTargetR * mix;
      const g = cg * (1 - mix) + veinTargetG * mix;
      const b = cb * (1 - mix) + veinTargetB * mix;

      const height = clamp01(0.56 - totalVein * 0.16 + (cloud - 0.5) * 0.06);
      const rough = clamp01(baseRough + totalVein * 0.16 + (cloud - 0.5) * 0.06);

      writePixel(ctx, (y * size + x) * 4, r, g, b, height, rough);
    }
  }
}

function synthesizePlasticSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      // Subtle EDM mold micro-pebble grain + gentle satin sheen undulations
      const microGrain = valueNoise2DPeriodic(u, v, 96, 96, seed + 47) - 0.5;
      const fineSparkle = valueNoise2DPeriodic(u, v, 180, 180, seed + 229) - 0.5;
      const sheenCloud = fbm2DPeriodic(u, v, 4, 4, 2, seed + 601) - 0.5;

      const shade = microGrain * 8 + fineSparkle * 5 + sheenCloud * 6;
      const height = clamp01(0.5 + microGrain * 0.18 + fineSparkle * 0.1);
      const rough = clamp01(baseRough + sheenCloud * 0.11 + microGrain * 0.05);

      writePixel(ctx, (y * size + x) * 4, baseR + shade, baseG + shade, baseB + shade, height, rough);
    }
  }
}

function synthesizeCeramicSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      // Wheel-thrown concentric lathe ridges + subtle kiln glaze orange-peel + iron speckles
      const lathe = Math.sin(v * Math.PI * 36 + (valueNoise2DPeriodic(u, v, 4, 16, seed + 11) - 0.5) * 1.4);
      const glazeWave = fbm2DPeriodic(u, v, 8, 8, 2, seed + 283) - 0.5;
      const speck = valueNoise2DPeriodic(u, v, 110, 110, seed + 859);
      const isSpeck = speck > 0.945 ? (speck - 0.945) / 0.055 : 0;

      const shade = lathe * 5 + glazeWave * 10 - isSpeck * 48;
      const height = clamp01(0.5 + lathe * 0.12 + glazeWave * 0.08 - isSpeck * 0.08);
      const rough = clamp01(baseRough + glazeWave * 0.07 + isSpeck * 0.18);

      writePixel(
        ctx,
        (y * size + x) * 4,
        baseR + shade,
        baseG + shade * 0.95,
        baseB + shade * 0.88,
        height,
        rough,
      );
    }
  }
}

function synthesizeCorkSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const granule = voronoi2DPeriodic(u, v, 26, 26, seed + 53, 0.9);
      const lenticel = valueNoise2DPeriodic(u, v, 14, 52, seed + 443);
      const micro = valueNoise2DPeriodic(u, v, 84, 84, seed + 773) - 0.5;

      const isPit = lenticel > 0.82 ? (lenticel - 0.82) / 0.18 : 0;
      const cellDelta = (granule.cellHash - 0.5) * 42;
      const borderGap = 1 - smoothstep(0.0, 0.14, granule.edgeDist);

      const shade = cellDelta + micro * 16 - borderGap * 22 - isPit * 64;
      const height = clamp01(0.62 - borderGap * 0.25 - isPit * 0.52 + micro * 0.12);
      const rough = clamp01(baseRough + isPit * 0.12 + borderGap * 0.08 - 0.04);

      writePixel(
        ctx,
        (y * size + x) * 4,
        baseR + shade * 1.05,
        baseG + shade * 0.88,
        baseB + shade * 0.68,
        height,
        rough,
      );
    }
  }
}

function synthesizeCardboardSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, isHorizontal, seed } = ctx;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const along = isHorizontal ? u : v;
      const across = isHorizontal ? v : u;

      const flute = Math.sin(across * Math.PI * 64);
      const pulp = fbm2DPeriodic(u, v, 16, 16, 3, seed + 97) - 0.5;
      const fleck = valueNoise2DPeriodic(along, across, 48, 128, seed + 509);
      const darkFleck = fleck > 0.88 ? (fleck - 0.88) / 0.12 : 0;
      const lightFleck = fleck < 0.09 ? (0.09 - fleck) / 0.09 : 0;

      const shade = flute * 6 + pulp * 20 - darkFleck * 34 + lightFleck * 22;
      const height = clamp01(0.5 + flute * 0.22 + pulp * 0.14 - darkFleck * 0.1);
      const rough = clamp01(baseRough + pulp * 0.1 + darkFleck * 0.08);

      writePixel(
        ctx,
        (y * size + x) * 4,
        baseR + shade,
        baseG + shade * 0.9,
        baseB + shade * 0.76,
        height,
        rough,
      );
    }
  }
}

function synthesizePaintedSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      // Fine powder-coat / baked enamel eggshell orange-peel micro-undulation
      const peel = fbm2DPeriodic(u, v, 24, 24, 2, seed + 61) - 0.5;
      const sheenCloud = fbm2DPeriodic(u, v, 4, 4, 2, seed + 349) - 0.5;

      const shade = peel * 8 + sheenCloud * 7;
      const height = clamp01(0.5 + peel * 0.2);
      const rough = clamp01(baseRough + sheenCloud * 0.09 + peel * 0.05);

      writePixel(ctx, (y * size + x) * 4, baseR + shade, baseG + shade, baseB + shade, height, rough);
    }
  }
}

function drawToroidalLine(
  ctx: CanvasRenderingContext2D,
  size: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): void {
  for (const ox of [-size, 0, size] as const) {
    for (const oy of [-size, 0, size] as const) {
      const minX = Math.min(x0 + ox, x1 + ox);
      const maxX = Math.max(x0 + ox, x1 + ox);
      const minY = Math.min(y0 + oy, y1 + oy);
      const maxY = Math.max(y0 + oy, y1 + oy);
      if (maxX < -4 || minX > size + 4 || maxY < -4 || minY > size + 4) continue;
      ctx.beginPath();
      ctx.moveTo(x0 + ox, y0 + oy);
      ctx.lineTo(x1 + ox, y1 + oy);
      ctx.stroke();
    }
  }
}

function drawToroidalRadialBlob(
  ctx: CanvasRenderingContext2D,
  size: number,
  cx: number,
  cy: number,
  rad: number,
  innerColor: string,
  midColor: string | null,
  outerColor: string,
): void {
  for (const ox of [-size, 0, size] as const) {
    for (const oy of [-size, 0, size] as const) {
      const px = cx + ox;
      const py = cy + oy;
      if (px + rad < 0 || px - rad > size || py + rad < 0 || py - rad > size) continue;
      const grad = ctx.createRadialGradient(px, py, 1, px, py, rad);
      grad.addColorStop(0, innerColor);
      if (midColor) {
        grad.addColorStop(0.58, midColor);
      }
      grad.addColorStop(1, outerColor);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawDisplayGlassCanvas(
  albedoCtx: CanvasRenderingContext2D,
  size: number,
  spec: PartMaterialSpec,
  baseR: number,
  baseG: number,
  baseB: number,
  rng: ReturnType<typeof createMulberry32>,
): void {
  const virtualSize = 256;
  const scale = size / virtualSize;
  const pattern = spec.screenPattern ?? 'off';

  albedoCtx.save();
  albedoCtx.scale(scale, scale);

  if (pattern === 'off') {
    const grad = albedoCtx.createLinearGradient(0, 0, virtualSize, virtualSize);
    grad.addColorStop(0, `rgb(${clampByte(baseR + 10)},${clampByte(baseG + 14)},${clampByte(baseB + 18)})`);
    grad.addColorStop(0.55, `rgb(${baseR},${baseG},${baseB})`);
    grad.addColorStop(1, `rgb(${clampByte(baseR - 8)},${clampByte(baseG - 8)},${clampByte(baseB - 6)})`);
    albedoCtx.fillStyle = grad;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
  } else if (pattern === 'solid-color') {
    const glowLevel = spec.emissiveIntensity ?? 0;
    if (glowLevel > 0.85) {
      const innerR = clampByte(baseR + (255 - baseR) * 0.65);
      const innerG = clampByte(baseG + (246 - baseG) * 0.65);
      const innerB = clampByte(baseB + (210 - baseB) * 0.65);
      const outerR = clampByte(baseR * 0.78);
      const outerG = clampByte(baseG * 0.56);
      const outerB = clampByte(baseB * 0.36);
      const rad = albedoCtx.createRadialGradient(
        virtualSize * 0.5,
        virtualSize * 0.5,
        virtualSize * 0.08,
        virtualSize * 0.5,
        virtualSize * 0.5,
        virtualSize * 0.66,
      );
      rad.addColorStop(0, `rgb(${innerR},${innerG},${innerB})`);
      rad.addColorStop(0.58, `rgb(${baseR},${baseG},${baseB})`);
      rad.addColorStop(1, `rgb(${outerR},${outerG},${outerB})`);
      albedoCtx.fillStyle = rad;
      albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
    } else {
      albedoCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
      const vig = albedoCtx.createRadialGradient(
        virtualSize * 0.5,
        virtualSize * 0.5,
        virtualSize * 0.2,
        virtualSize * 0.5,
        virtualSize * 0.5,
        virtualSize * 0.72,
      );
      vig.addColorStop(0, 'rgba(255,255,255,0.08)');
      vig.addColorStop(1, 'rgba(0,0,0,0.34)');
      albedoCtx.fillStyle = vig;
      albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
    }
  } else if (pattern === 'generic-ui') {
    albedoCtx.fillStyle = '#0f1722';
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
    albedoCtx.fillStyle = '#182436';
    albedoCtx.fillRect(0, 0, virtualSize, 18);
    albedoCtx.fillStyle = '#38bdf8';
    albedoCtx.fillRect(8, 6, 16, 6);
    albedoCtx.fillStyle = '#475569';
    albedoCtx.fillRect(32, 7, 26, 4);
    albedoCtx.fillRect(66, 7, 22, 4);
    albedoCtx.fillRect(96, 7, 28, 4);
    albedoCtx.fillStyle = '#131d2c';
    albedoCtx.fillRect(0, 18, 52, virtualSize - 32);
    for (let row = 0; row < 10; row += 1) {
      const y = 26 + row * 18;
      albedoCtx.fillStyle = row === 2 ? '#0ea5e9' : '#334155';
      albedoCtx.fillRect(8, y, 24 + ((row * 13) % 14), 5);
      albedoCtx.fillStyle = '#1e293b';
      albedoCtx.fillRect(8, y + 7, 34, 3);
    }
    albedoCtx.fillStyle = '#162233';
    albedoCtx.fillRect(60, 26, 128, 140);
    albedoCtx.strokeStyle = '#25354c';
    albedoCtx.lineWidth = 1;
    albedoCtx.strokeRect(60.5, 26.5, 127, 139);
    albedoCtx.strokeStyle = '#38bdf8';
    albedoCtx.lineWidth = 2;
    albedoCtx.beginPath();
    albedoCtx.moveTo(72, 136);
    albedoCtx.lineTo(96, 102);
    albedoCtx.lineTo(122, 118);
    albedoCtx.lineTo(148, 66);
    albedoCtx.lineTo(176, 84);
    albedoCtx.stroke();
    albedoCtx.fillStyle = 'rgba(56, 189, 248, 0.16)';
    albedoCtx.beginPath();
    albedoCtx.moveTo(72, 136);
    albedoCtx.lineTo(96, 102);
    albedoCtx.lineTo(122, 118);
    albedoCtx.lineTo(148, 66);
    albedoCtx.lineTo(176, 84);
    albedoCtx.lineTo(176, 152);
    albedoCtx.lineTo(72, 152);
    albedoCtx.closePath();
    albedoCtx.fill();
    albedoCtx.fillStyle = '#131d2c';
    albedoCtx.fillRect(194, 26, 54, 140);
    for (let row = 0; row < 6; row += 1) {
      const y = 34 + row * 20;
      albedoCtx.fillStyle = '#64748b';
      albedoCtx.fillRect(200, y, 28, 3);
      albedoCtx.fillStyle = '#0f1722';
      albedoCtx.fillRect(200, y + 6, 42, 6);
      albedoCtx.fillStyle = row % 2 === 0 ? '#14b8a6' : '#38bdf8';
      albedoCtx.fillRect(200, y + 6, 14 + ((row * 9) % 24), 6);
    }
    albedoCtx.fillStyle = '#111a28';
    albedoCtx.fillRect(60, 174, 188, 64);
    for (let track = 0; track < 4; track += 1) {
      const ty = 182 + track * 13;
      albedoCtx.fillStyle = '#1e293b';
      albedoCtx.fillRect(66, ty, 176, 8);
      albedoCtx.fillStyle = track === 0 ? '#14b8a6' : track === 1 ? '#f59e0b' : '#38bdf8';
      albedoCtx.fillRect(74 + track * 18, ty + 1, 56 + ((track * 17) % 34), 6);
    }
    albedoCtx.fillStyle = '#0c4a6e';
    albedoCtx.fillRect(0, virtualSize - 12, virtualSize, 12);
  } else if (pattern === 'phosphor-green' || pattern === 'phosphor-amber') {
    const isGreen = pattern === 'phosphor-green';
    const bgHex = isGreen ? '#04140a' : '#180c02';
    const fgBright = isGreen ? '#38ff7a' : '#ffba3b';
    const fgMid = isGreen ? '#19b852' : '#d6821c';
    const fgDim = isGreen ? '#0b4d24' : '#5e3409';

    albedoCtx.fillStyle = bgHex;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
    const glow = albedoCtx.createRadialGradient(
      virtualSize * 0.5,
      virtualSize * 0.5,
      10,
      virtualSize * 0.5,
      virtualSize * 0.5,
      virtualSize * 0.66,
    );
    glow.addColorStop(0, isGreen ? 'rgba(42, 255, 118, 0.22)' : 'rgba(255, 174, 48, 0.22)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0.65)');
    albedoCtx.fillStyle = glow;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

    albedoCtx.strokeStyle = fgMid;
    albedoCtx.lineWidth = 2;
    albedoCtx.strokeRect(14, 14, virtualSize - 28, virtualSize - 28);
    albedoCtx.fillStyle = fgMid;
    albedoCtx.fillRect(14, 14, virtualSize - 28, 16);
    albedoCtx.fillStyle = bgHex;
    albedoCtx.fillRect(22, 19, 64, 6);
    albedoCtx.fillRect(184, 19, 44, 6);

    for (let line = 0; line < 14; line += 1) {
      const y = 42 + line * 13;
      if (line === 6) {
        albedoCtx.fillStyle = fgDim;
        albedoCtx.fillRect(22, y + 3, virtualSize - 44, 2);
        continue;
      }
      albedoCtx.fillStyle = line === 0 || line === 13 ? fgBright : fgMid;
      albedoCtx.fillRect(22, y, 6, 5);
      let x = 34;
      const segments = 2 + Math.floor(rng.nextFloat() * 4);
      for (let s = 0; s < segments && x < virtualSize - 42; s += 1) {
        const w = 14 + Math.floor(rng.nextFloat() * 38);
        albedoCtx.fillRect(x, y, Math.min(w, virtualSize - 32 - x), 5);
        x += w + 8;
      }
      if (line === 13) {
        albedoCtx.fillStyle = fgBright;
        albedoCtx.fillRect(Math.min(x + 2, virtualSize - 34), y - 1, 8, 7);
      }
    }

    albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    for (let sy = 0; sy < virtualSize; sy += 3) {
      albedoCtx.fillRect(0, sy, virtualSize, 1.2);
    }
  } else if (pattern === 'retro-radar') {
    albedoCtx.fillStyle = '#041610';
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
    const glow = albedoCtx.createRadialGradient(
      virtualSize * 0.42,
      virtualSize * 0.5,
      8,
      virtualSize * 0.5,
      virtualSize * 0.5,
      virtualSize * 0.68,
    );
    glow.addColorStop(0, 'rgba(54, 255, 168, 0.24)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
    albedoCtx.fillStyle = glow;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

    albedoCtx.strokeStyle = '#2cf59b';
    albedoCtx.lineWidth = 2;
    albedoCtx.strokeRect(12, 12, virtualSize - 24, virtualSize - 24);

    const cx = 92;
    const cy = 114;
    albedoCtx.strokeStyle = 'rgba(44, 245, 155, 0.42)';
    albedoCtx.lineWidth = 1.4;
    for (const rad of [20, 40, 60]) {
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      albedoCtx.stroke();
    }
    albedoCtx.beginPath();
    albedoCtx.moveTo(cx - 64, cy);
    albedoCtx.lineTo(cx + 64, cy);
    albedoCtx.moveTo(cx, cy - 64);
    albedoCtx.lineTo(cx, cy + 64);
    albedoCtx.stroke();
    albedoCtx.fillStyle = 'rgba(56, 255, 168, 0.26)';
    albedoCtx.beginPath();
    albedoCtx.moveTo(cx, cy);
    albedoCtx.arc(cx, cy, 60, -0.85, -0.2);
    albedoCtx.closePath();
    albedoCtx.fill();
    albedoCtx.fillStyle = '#7dffbf';
    for (const [bx, by] of [
      [cx + 26, cy - 28],
      [cx - 32, cy + 16],
      [cx + 12, cy + 36],
    ]) {
      albedoCtx.beginPath();
      albedoCtx.arc(bx ?? cx, by ?? cy, 3.2, 0, Math.PI * 2);
      albedoCtx.fill();
    }

    for (let g = 0; g < 6; g += 1) {
      const gy = 30 + g * 24;
      albedoCtx.strokeStyle = '#25c982';
      albedoCtx.lineWidth = 1.2;
      albedoCtx.strokeRect(168, gy, 64, 14);
      const fillW = 18 + ((g * 23) % 42);
      albedoCtx.fillStyle = g === 4 ? '#facc15' : '#38ff9e';
      albedoCtx.fillRect(171, gy + 3, fillW, 8);
    }

    albedoCtx.strokeStyle = '#6bffb8';
    albedoCtx.lineWidth = 2.2;
    albedoCtx.beginPath();
    for (let x = 22; x <= virtualSize - 22; x += 4) {
      const t = (x - 22) / (virtualSize - 44);
      const y = 210 + Math.sin(t * Math.PI * 6) * 14 * Math.sin(t * Math.PI);
      if (x === 22) albedoCtx.moveTo(x, y);
      else albedoCtx.lineTo(x, y);
    }
    albedoCtx.stroke();

    albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    for (let sy = 0; sy < virtualSize; sy += 3) {
      albedoCtx.fillRect(0, sy, virtualSize, 1.2);
    }
  } else if (pattern === 'broadcast-bars') {
    const topColors = ['#c8c8c8', '#d4d428', '#28d4d4', '#28c828', '#c828c8', '#d42828', '#2828d4'];
    const barW = virtualSize / topColors.length;
    const topH = Math.round(virtualSize * 0.68);
    topColors.forEach((col, idx) => {
      albedoCtx.fillStyle = col;
      albedoCtx.fillRect(idx * barW, 0, Math.ceil(barW), topH);
    });
    const midColors = ['#2828d4', '#161616', '#c828c8', '#161616', '#28d4d4', '#161616', '#c8c8c8'];
    const midH = Math.round(virtualSize * 0.1);
    midColors.forEach((col, idx) => {
      albedoCtx.fillStyle = col;
      albedoCtx.fillRect(idx * barW, topH, Math.ceil(barW), midH);
    });
    const botY = topH + midH;
    const botH = virtualSize - botY;
    albedoCtx.fillStyle = '#0e284c';
    albedoCtx.fillRect(0, botY, virtualSize * 0.18, botH);
    albedoCtx.fillStyle = '#ececec';
    albedoCtx.fillRect(virtualSize * 0.18, botY, virtualSize * 0.18, botH);
    albedoCtx.fillStyle = '#2d145c';
    albedoCtx.fillRect(virtualSize * 0.36, botY, virtualSize * 0.18, botH);
    albedoCtx.fillStyle = '#141414';
    albedoCtx.fillRect(virtualSize * 0.54, botY, virtualSize * 0.46, botH);
    albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    for (let sy = 0; sy < virtualSize; sy += 3) {
      albedoCtx.fillRect(0, sy, virtualSize, 1);
    }
  } else if (pattern === 'space-cosmos') {
    const skyGrad = albedoCtx.createLinearGradient(0, 0, virtualSize, virtualSize);
    skyGrad.addColorStop(0, '#133544');
    skyGrad.addColorStop(0.55, '#1e4d5e');
    skyGrad.addColorStop(1, '#2b6778');
    albedoCtx.fillStyle = skyGrad;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

    const cx = virtualSize * 0.5;
    const cy = virtualSize * 0.52;
    const nebula = albedoCtx.createRadialGradient(cx, cy, virtualSize * 0.08, cx, cy, virtualSize * 0.46);
    nebula.addColorStop(0, 'rgba(154, 232, 228, 0.28)');
    nebula.addColorStop(0.55, 'rgba(72, 168, 178, 0.14)');
    nebula.addColorStop(1, 'rgba(19, 53, 68, 0)');
    albedoCtx.fillStyle = nebula;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

    for (let i = 0; i < 42; i += 1) {
      const sx = rng.nextRange(12, virtualSize - 12);
      const sy = rng.nextRange(12, virtualSize - 12);
      const r = rng.nextRange(0.9, 2.2);
      albedoCtx.fillStyle = i % 5 === 0 ? 'rgba(255, 244, 198, 0.92)' : 'rgba(220, 250, 248, 0.78)';
      albedoCtx.beginPath();
      albedoCtx.arc(sx, sy, r, 0, Math.PI * 2);
      albedoCtx.fill();
    }
    const sparkles: readonly [number, number, number][] = [
      [virtualSize * 0.18, virtualSize * 0.22, 11],
      [virtualSize * 0.82, virtualSize * 0.24, 13],
      [virtualSize * 0.22, virtualSize * 0.78, 9],
      [virtualSize * 0.84, virtualSize * 0.74, 10],
    ];
    for (const [sx, sy, arm] of sparkles) {
      albedoCtx.fillStyle = 'rgba(255, 246, 206, 0.95)';
      albedoCtx.beginPath();
      albedoCtx.moveTo(sx, sy - arm);
      albedoCtx.lineTo(sx + 2.4, sy - 2.4);
      albedoCtx.lineTo(sx + arm, sy);
      albedoCtx.lineTo(sx + 2.4, sy + 2.4);
      albedoCtx.lineTo(sx, sy + arm);
      albedoCtx.lineTo(sx - 2.4, sy + 2.4);
      albedoCtx.lineTo(sx - arm, sy);
      albedoCtx.lineTo(sx - 2.4, sy - 2.4);
      albedoCtx.closePath();
      albedoCtx.fill();
    }

    const planetR = virtualSize * 0.18;
    albedoCtx.save();
    albedoCtx.translate(cx, cy);
    albedoCtx.rotate(-0.42);
    albedoCtx.strokeStyle = 'rgba(232, 246, 240, 0.84)';
    albedoCtx.lineWidth = 6.5;
    albedoCtx.beginPath();
    albedoCtx.ellipse(0, 0, planetR * 1.95, planetR * 0.5, 0, Math.PI, Math.PI * 2);
    albedoCtx.stroke();
    albedoCtx.strokeStyle = 'rgba(255, 198, 110, 0.7)';
    albedoCtx.lineWidth = 2.6;
    albedoCtx.beginPath();
    albedoCtx.ellipse(0, 0, planetR * 1.68, planetR * 0.42, 0, Math.PI, Math.PI * 2);
    albedoCtx.stroke();
    albedoCtx.restore();

    const planetGrad = albedoCtx.createRadialGradient(
      cx - planetR * 0.34,
      cy - planetR * 0.34,
      planetR * 0.14,
      cx,
      cy,
      planetR * 1.15,
    );
    planetGrad.addColorStop(0, '#c6f6f0');
    planetGrad.addColorStop(0.55, '#6ec5c4');
    planetGrad.addColorStop(1, '#265c6b');
    albedoCtx.fillStyle = planetGrad;
    albedoCtx.beginPath();
    albedoCtx.arc(cx, cy, planetR, 0, Math.PI * 2);
    albedoCtx.fill();

    albedoCtx.save();
    albedoCtx.beginPath();
    albedoCtx.arc(cx, cy, planetR, 0, Math.PI * 2);
    albedoCtx.clip();
    albedoCtx.fillStyle = 'rgba(255, 252, 236, 0.16)';
    albedoCtx.fillRect(cx - planetR, cy - planetR * 0.42, planetR * 2, 5);
    albedoCtx.fillRect(cx - planetR, cy + planetR * 0.18, planetR * 2, 4);
    albedoCtx.restore();

    albedoCtx.save();
    albedoCtx.translate(cx, cy);
    albedoCtx.rotate(-0.42);
    albedoCtx.strokeStyle = 'rgba(242, 252, 246, 0.94)';
    albedoCtx.lineWidth = 6.5;
    albedoCtx.beginPath();
    albedoCtx.ellipse(0, 0, planetR * 1.95, planetR * 0.5, 0, 0, Math.PI);
    albedoCtx.stroke();
    albedoCtx.strokeStyle = 'rgba(255, 198, 110, 0.85)';
    albedoCtx.lineWidth = 2.6;
    albedoCtx.beginPath();
    albedoCtx.ellipse(0, 0, planetR * 1.68, planetR * 0.42, 0, 0, Math.PI);
    albedoCtx.stroke();
    albedoCtx.restore();
  } else if (pattern === 'steampunk-clockwork') {
    const bgGrad = albedoCtx.createRadialGradient(
      virtualSize * 0.5,
      virtualSize * 0.5,
      virtualSize * 0.08,
      virtualSize * 0.5,
      virtualSize * 0.5,
      virtualSize * 0.72,
    );
    bgGrad.addColorStop(0, '#174c31');
    bgGrad.addColorStop(0.65, '#0d311f');
    bgGrad.addColorStop(1, '#061a10');
    albedoCtx.fillStyle = bgGrad;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

    albedoCtx.strokeStyle = 'rgba(84, 232, 146, 0.14)';
    albedoCtx.lineWidth = 1;
    for (let g = 16; g < virtualSize; g += 16) {
      albedoCtx.beginPath();
      albedoCtx.moveTo(g, 12);
      albedoCtx.lineTo(g, virtualSize - 12);
      albedoCtx.stroke();
      albedoCtx.beginPath();
      albedoCtx.moveTo(12, g);
      albedoCtx.lineTo(virtualSize - 12, g);
      albedoCtx.stroke();
    }

    albedoCtx.strokeStyle = '#6cf0a2';
    albedoCtx.lineWidth = 2;
    albedoCtx.strokeRect(12, 12, virtualSize - 24, virtualSize - 24);
    albedoCtx.strokeStyle = 'rgba(108, 240, 162, 0.45)';
    albedoCtx.lineWidth = 1;
    albedoCtx.strokeRect(17, 17, virtualSize - 34, virtualSize - 34);

    const drawSchematicGear = (
      gx: number,
      gy: number,
      outerR: number,
      teeth: number,
      phase: number,
    ): void => {
      const innerR = outerR * 0.82;
      const hubR = outerR * 0.28;
      albedoCtx.strokeStyle = '#80ffb2';
      albedoCtx.lineWidth = 2;
      albedoCtx.beginPath();
      for (let t = 0; t < teeth; t += 1) {
        const a0 = phase + (t / teeth) * Math.PI * 2;
        const a1 = phase + ((t + 0.35) / teeth) * Math.PI * 2;
        const a2 = phase + ((t + 0.5) / teeth) * Math.PI * 2;
        const a3 = phase + ((t + 0.85) / teeth) * Math.PI * 2;
        const x0 = gx + Math.cos(a0) * innerR;
        const y0 = gy + Math.sin(a0) * innerR;
        if (t === 0) albedoCtx.moveTo(x0, y0);
        else albedoCtx.lineTo(x0, y0);
        albedoCtx.lineTo(gx + Math.cos(a1) * outerR, gy + Math.sin(a1) * outerR);
        albedoCtx.lineTo(gx + Math.cos(a2) * outerR, gy + Math.sin(a2) * outerR);
        albedoCtx.lineTo(gx + Math.cos(a3) * innerR, gy + Math.sin(a3) * innerR);
      }
      albedoCtx.closePath();
      albedoCtx.stroke();

      albedoCtx.strokeStyle = 'rgba(128, 255, 178, 0.72)';
      albedoCtx.lineWidth = 1.5;
      albedoCtx.beginPath();
      albedoCtx.arc(gx, gy, outerR * 0.64, 0, Math.PI * 2);
      albedoCtx.stroke();
      albedoCtx.beginPath();
      albedoCtx.arc(gx, gy, hubR, 0, Math.PI * 2);
      albedoCtx.stroke();
      for (let s = 0; s < 5; s += 1) {
        const sa = phase + (s / 5) * Math.PI * 2;
        albedoCtx.beginPath();
        albedoCtx.moveTo(gx + Math.cos(sa) * hubR, gy + Math.sin(sa) * hubR);
        albedoCtx.lineTo(gx + Math.cos(sa) * (outerR * 0.64), gy + Math.sin(sa) * (outerR * 0.64));
        albedoCtx.stroke();
      }
    };

    drawSchematicGear(virtualSize * 0.42, virtualSize * 0.52, 52, 14, 0.15);
    drawSchematicGear(virtualSize * 0.71, virtualSize * 0.36, 30, 10, 0.42);
    drawSchematicGear(virtualSize * 0.69, virtualSize * 0.69, 26, 9, 0.25);

    albedoCtx.fillStyle = '#8ef8b8';
    albedoCtx.fillRect(24, 26, 62, 5);
    albedoCtx.fillStyle = 'rgba(142, 248, 184, 0.55)';
    albedoCtx.fillRect(24, 36, 44, 3);
    albedoCtx.fillRect(24, virtualSize - 34, 78, 4);
    albedoCtx.fillRect(virtualSize - 78, virtualSize - 34, 52, 4);

    albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.26)';
    for (let sy = 0; sy < virtualSize; sy += 3) {
      albedoCtx.fillRect(0, sy, virtualSize, 1.1);
    }
  } else if (pattern === 'pressure-gauge') {
    const cx = virtualSize * 0.5;
    const cy = virtualSize * 0.5;
    const rad = virtualSize * 0.46;

    const faceGrad = albedoCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
    faceGrad.addColorStop(0, '#f5ecd4');
    faceGrad.addColorStop(0.75, '#e7d7b3');
    faceGrad.addColorStop(1, '#c4ad80');
    albedoCtx.fillStyle = faceGrad;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

    albedoCtx.strokeStyle = '#3d2e1e';
    albedoCtx.lineWidth = 4;
    albedoCtx.beginPath();
    albedoCtx.arc(cx, cy, rad * 0.92, 0, Math.PI * 2);
    albedoCtx.stroke();

    albedoCtx.strokeStyle = '#6c5234';
    albedoCtx.lineWidth = 1.6;
    albedoCtx.beginPath();
    albedoCtx.arc(cx, cy, rad * 0.78, Math.PI * 0.75, Math.PI * 2.25);
    albedoCtx.stroke();

    albedoCtx.strokeStyle = '#a83224';
    albedoCtx.lineWidth = 7;
    albedoCtx.beginPath();
    albedoCtx.arc(cx, cy, rad * 0.84, Math.PI * 1.9, Math.PI * 2.25);
    albedoCtx.stroke();

    for (let i = 0; i <= 24; i += 1) {
      const ang = Math.PI * 0.75 + (i / 24) * (Math.PI * 1.5);
      const isMajor = i % 4 === 0;
      const r0 = rad * (isMajor ? 0.66 : 0.75);
      const r1 = rad * 0.89;
      albedoCtx.strokeStyle = i >= 20 ? '#96281c' : '#241c15';
      albedoCtx.lineWidth = isMajor ? 3.2 : 1.6;
      albedoCtx.beginPath();
      albedoCtx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
      albedoCtx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      albedoCtx.stroke();
    }

    albedoCtx.fillStyle = '#3a2b1d';
    albedoCtx.fillRect(cx - 26, cy + rad * 0.36, 52, 5);
    albedoCtx.fillStyle = 'rgba(58, 43, 29, 0.55)';
    albedoCtx.fillRect(cx - 18, cy + rad * 0.48, 36, 3);

    const needleAng = -Math.PI * 0.28;
    albedoCtx.save();
    albedoCtx.translate(cx, cy);
    albedoCtx.rotate(needleAng);
    albedoCtx.fillStyle = '#1b1612';
    albedoCtx.beginPath();
    albedoCtx.moveTo(-rad * 0.22, -4.5);
    albedoCtx.lineTo(rad * 0.74, 0);
    albedoCtx.lineTo(-rad * 0.22, 4.5);
    albedoCtx.closePath();
    albedoCtx.fill();
    albedoCtx.restore();

    albedoCtx.fillStyle = '#b48738';
    albedoCtx.beginPath();
    albedoCtx.arc(cx, cy, rad * 0.12, 0, Math.PI * 2);
    albedoCtx.fill();
    albedoCtx.strokeStyle = '#2c2014';
    albedoCtx.lineWidth = 2;
    albedoCtx.stroke();
  } else if (pattern === 'washer-display') {
    const glowHex = `rgb(${clampByte(baseR)},${clampByte(baseG)},${clampByte(baseB)})`;
    const glowSoft = `rgba(${clampByte(baseR)},${clampByte(baseG)},${clampByte(baseB)}, 0.42)`;
    const bgGrad = albedoCtx.createLinearGradient(0, 0, 0, virtualSize);
    bgGrad.addColorStop(0, '#070b11');
    bgGrad.addColorStop(1, '#101824');
    albedoCtx.fillStyle = bgGrad;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

    // Subtle crisp glass frame bezel line
    albedoCtx.strokeStyle = 'rgba(200, 224, 244, 0.2)';
    albedoCtx.lineWidth = 3;
    albedoCtx.strokeRect(8, 8, virtualSize - 16, virtualSize - 16);

    // Digital 7-segment cycle timer "0:48" cleanly centered with safe margins
    const drawSevenSegDigit = (ox: number, oy: number, wSeg: number, hSeg: number, segs: readonly number[]): void => {
      const t = 5.5;
      const halfH = hSeg * 0.5;
      albedoCtx.fillStyle = glowHex;
      if (segs[0]) albedoCtx.fillRect(ox + t, oy, wSeg - t * 2, t);
      if (segs[1]) albedoCtx.fillRect(ox + wSeg - t, oy + t * 0.6, t, halfH - t * 0.8);
      if (segs[2]) albedoCtx.fillRect(ox + wSeg - t, oy + halfH + t * 0.2, t, halfH - t * 0.8);
      if (segs[3]) albedoCtx.fillRect(ox + t, oy + hSeg - t, wSeg - t * 2, t);
      if (segs[4]) albedoCtx.fillRect(ox, oy + halfH + t * 0.2, t, halfH - t * 0.8);
      if (segs[5]) albedoCtx.fillRect(ox, oy + t * 0.6, t, halfH - t * 0.8);
      if (segs[6]) albedoCtx.fillRect(ox + t, oy + halfH - t * 0.5, wSeg - t * 2, t);
    };

    // Soft LED ambient bloom behind timer digits
    const bloom = albedoCtx.createRadialGradient(170, 74, 8, 170, 74, 72);
    bloom.addColorStop(0, glowSoft);
    bloom.addColorStop(1, 'rgba(0, 0, 0, 0)');
    albedoCtx.fillStyle = bloom;
    albedoCtx.fillRect(88, 16, 160, 112);

    drawSevenSegDigit(110, 32, 32, 78, [1, 1, 1, 1, 1, 1, 0]); // 0
    albedoCtx.fillStyle = glowHex;
    albedoCtx.fillRect(149, 52, 6, 9);
    albedoCtx.fillRect(149, 82, 6, 9);
    drawSevenSegDigit(163, 32, 32, 78, [0, 1, 1, 0, 0, 1, 1]); // 4
    drawSevenSegDigit(203, 32, 32, 78, [1, 1, 1, 1, 1, 1, 1]); // 8

    // Left-side program telemetry stack (TEMP 40° / SPIN 1200 / STEAM bars)
    albedoCtx.fillStyle = glowSoft;
    albedoCtx.fillRect(22, 34, 68, 9);
    albedoCtx.fillStyle = glowHex;
    albedoCtx.fillRect(22, 52, 52, 8);
    albedoCtx.fillStyle = glowSoft;
    albedoCtx.fillRect(22, 72, 72, 7);
    albedoCtx.fillStyle = '#f8fafc';
    albedoCtx.fillRect(22, 90, 58, 8);

    // Cycle phase progress bar across mid-lower panel
    albedoCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
    albedoCtx.fillRect(22, 138, virtualSize - 44, 10);
    albedoCtx.fillStyle = glowHex;
    albedoCtx.fillRect(22, 138, (virtualSize - 44) * 0.66, 10);

    // 4 cycle phase status icons (Wash / Rinse / Spin / Door Lock)
    const iconXs = [44, 102, 160, 214];
    for (let idx = 0; idx < iconXs.length; idx += 1) {
      const ix = iconXs[idx] ?? 44;
      const active = idx < 3;
      albedoCtx.strokeStyle = active ? glowHex : 'rgba(180, 200, 220, 0.3)';
      albedoCtx.fillStyle = active ? glowHex : 'rgba(180, 200, 220, 0.24)';
      albedoCtx.lineWidth = 3.5;
      albedoCtx.beginPath();
      albedoCtx.arc(ix, 196, 18, 0, Math.PI * 2);
      albedoCtx.stroke();
      albedoCtx.beginPath();
      albedoCtx.arc(ix, 196, active ? 7.5 : 4, 0, Math.PI * 2);
      albedoCtx.fill();
    }

    // Subtle glass reflection diagonal band
    const sheenGrad = albedoCtx.createLinearGradient(0, 0, virtualSize, virtualSize);
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.13)');
    sheenGrad.addColorStop(0.32, 'rgba(255, 255, 255, 0.03)');
    sheenGrad.addColorStop(0.38, 'rgba(255, 255, 255, 0)');
    albedoCtx.fillStyle = sheenGrad;
    albedoCtx.fillRect(0, 0, virtualSize, virtualSize);
  }

  albedoCtx.restore();
}

function synthesizePerforatedDrumSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  const cells = 8;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      // Subtle circumferential brushed stainless steel micro-grain
      const brush = valueNoise2DPeriodic(u * 4, v * 56, 4, 56, seed + 13) - 0.5;
      // Diamond-embossed pillow grid (classic stainless steel diamond wash drum)
      const cu = (u * cells) % 1;
      const cv = (v * cells) % 1;
      const du = cu - 0.5;
      const dv = cv - 0.5;
      const diamondDist = Math.abs(du) + Math.abs(dv); // 0 at center, 0.5 at diamond edge, 1.0 at corner

      // Circular drainage perforation punched at every diamond center + offset half-cell
      const holeR1 = Math.hypot(du, dv);
      const du2 = ((u * cells + 0.5) % 1) - 0.5;
      const dv2 = ((v * cells + 0.5) % 1) - 0.5;
      const holeR2 = Math.hypot(du2, dv2);
      const holeDist = Math.min(holeR1, holeR2);

      const holeRadius = 0.12;
      const chamferOuter = 0.195;

      let height = 0.62 + (0.5 - Math.min(0.5, diamondDist)) * 0.28 + brush * 0.03;
      let shade = 1.02 + brush * 0.06 + (0.35 - Math.min(0.5, diamondDist)) * 0.2;
      let rough = baseRough - 0.06 + brush * 0.05;

      if (holeDist < holeRadius) {
        // Deep dark perforation cavity
        const rimT = smoothstep(holeRadius * 0.65, holeRadius, holeDist);
        height = 0.04 + rimT * 0.1;
        shade = 0.11 + rimT * 0.14;
        rough = 0.96;
      } else if (holeDist < chamferOuter) {
        // Bright stamped stainless bevel lip around each drainage hole
        const bevelT = smoothstep(holeRadius, chamferOuter, holeDist);
        height = 0.26 + bevelT * 0.48;
        shade = 0.78 + Math.sin(bevelT * Math.PI) * 0.36;
        rough = baseRough - 0.14;
      }

      // Subtle diamond crease lines between embossed facets
      const ridgeBand = Math.abs(diamondDist - 0.5);
      if (ridgeBand < 0.06) {
        const crease = 1 - ridgeBand / 0.06;
        height -= crease * 0.1;
        shade -= crease * 0.11;
      }

      writePixel(
        ctx,
        idx,
        baseR * shade,
        baseG * shade,
        baseB * shade,
        clamp01(height),
        clamp01(rough),
      );
    }
  }
}

function synthesizeRubberGasketSurface(ctx: SurfaceSynthesisContext): void {
  const { size, baseR, baseG, baseB, baseRough, seed } = ctx;
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const pleat = Math.sin(v * Math.PI * 6) * 0.5 + 0.5;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const fine = hash2DPeriodic(Math.floor(u * 96), Math.floor(v * 96), 96, 96, seed + 29) - 0.5;
      const macro = fbm2DPeriodic(u, v, 6, 6, 3, seed + 41) - 0.5;
      const shade = 0.86 + pleat * 0.18 + macro * 0.08 + fine * 0.04;
      const height = 0.38 + pleat * 0.36 + fine * 0.06;
      const rough = baseRough + 0.08 + macro * 0.04;
      writePixel(ctx, idx, baseR * shade, baseG * shade, baseB * shade, clamp01(height), clamp01(rough));
    }
  }
}

function drawBottleLabelCanvas(
  albedoCtx: CanvasRenderingContext2D,
  bumpCtx: CanvasRenderingContext2D,
  size: number,
  spec: PartMaterialSpec,
  baseR: number,
  baseG: number,
  baseB: number,
  rng: ReturnType<typeof createMulberry32>,
): void {
  const virtualSize = 256;
  const scale = size / virtualSize;

  albedoCtx.save();
  albedoCtx.scale(scale, scale);
  bumpCtx.save();
  bumpCtx.scale(scale, scale);

  albedoCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  albedoCtx.fillRect(0, 0, virtualSize, virtualSize);

  // Fine cotton-paper deckle fiber grain in both albedo and height
  for (let i = 0; i < 420; i += 1) {
    const fx = rng.nextFloat() * virtualSize;
    const fy = rng.nextFloat() * virtualSize;
    const fw = rng.nextRange(1, 3.2);
    const light = rng.nextBoolean(0.5);
    albedoCtx.fillStyle = light ? 'rgba(255,252,245,0.08)' : 'rgba(60,48,36,0.06)';
    albedoCtx.fillRect(fx, fy, fw, 1);
    bumpCtx.fillStyle = light ? 'rgba(146,146,146,0.32)' : 'rgba(110,110,110,0.32)';
    bumpCtx.fillRect(fx, fy, fw, 1);
  }

  const lum = 0.299 * baseR + 0.587 * baseG + 0.114 * baseB;
  const inkPrimary = lum > 135 ? 'rgba(34, 38, 44, 0.88)' : 'rgba(238, 240, 244, 0.90)';
  const inkMuted = lum > 135 ? 'rgba(72, 78, 88, 0.55)' : 'rgba(186, 196, 208, 0.55)';
  const accentGold = lum > 135 ? 'rgba(168, 124, 52, 0.85)' : 'rgba(222, 182, 92, 0.90)';

  albedoCtx.fillStyle = accentGold;
  albedoCtx.fillRect(0, 12, virtualSize, 4);
  albedoCtx.fillRect(0, virtualSize - 16, virtualSize, 4);

  const drawHeroCrest = (cx: number): void => {
    albedoCtx.save();
    albedoCtx.translate(cx, 0);
    albedoCtx.scale(0.45, 1);
    if (spec.labelStyle === 'apothecary-potion') {
      albedoCtx.strokeStyle = inkPrimary;
      albedoCtx.lineWidth = 5;
      albedoCtx.strokeRect(-72, 24, 144, virtualSize - 48);
      albedoCtx.strokeStyle = accentGold;
      albedoCtx.lineWidth = 3;
      albedoCtx.strokeRect(-62, 34, 124, virtualSize - 68);
      albedoCtx.strokeStyle = inkPrimary;
      albedoCtx.lineWidth = 4.5;
      albedoCtx.beginPath();
      albedoCtx.arc(0, virtualSize * 0.42, 34, 0, Math.PI * 2);
      albedoCtx.stroke();
      albedoCtx.beginPath();
      albedoCtx.moveTo(0, virtualSize * 0.42 - 24);
      albedoCtx.lineTo(22, virtualSize * 0.42 + 16);
      albedoCtx.lineTo(-22, virtualSize * 0.42 + 16);
      albedoCtx.closePath();
      albedoCtx.stroke();
      albedoCtx.fillStyle = inkPrimary;
      albedoCtx.fillRect(-44, virtualSize * 0.68, 88, 9);
      albedoCtx.fillStyle = inkMuted;
      albedoCtx.fillRect(-30, virtualSize * 0.77, 60, 5);
    } else if (spec.labelStyle === 'craft-band') {
      albedoCtx.fillStyle = inkPrimary;
      albedoCtx.fillRect(-96, virtualSize * 0.34, 192, virtualSize * 0.32);
      albedoCtx.fillStyle = accentGold;
      albedoCtx.beginPath();
      albedoCtx.arc(0, virtualSize * 0.5, 48, 0, Math.PI * 2);
      albedoCtx.fill();
      albedoCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
      albedoCtx.beginPath();
      albedoCtx.arc(0, virtualSize * 0.5, 32, 0, Math.PI * 2);
      albedoCtx.fill();
      albedoCtx.fillStyle = inkPrimary;
      albedoCtx.fillRect(-18, virtualSize * 0.47, 36, 8);
    } else if (spec.labelStyle === 'minimal-modern') {
      albedoCtx.fillStyle = inkPrimary;
      albedoCtx.fillRect(-62, virtualSize * 0.28, 124, 14);
      albedoCtx.fillStyle = accentGold;
      albedoCtx.fillRect(-62, virtualSize * 0.43, 52, 5);
      albedoCtx.fillStyle = inkMuted;
      albedoCtx.fillRect(-62, virtualSize * 0.55, 102, 5);
      albedoCtx.fillRect(-62, virtualSize * 0.63, 82, 5);
      albedoCtx.fillRect(-62, virtualSize * 0.71, 90, 5);
    } else {
      albedoCtx.strokeStyle = accentGold;
      albedoCtx.lineWidth = 4;
      albedoCtx.strokeRect(-72, 24, 144, virtualSize - 48);
      albedoCtx.fillStyle = accentGold;
      albedoCtx.beginPath();
      albedoCtx.moveTo(0, 42);
      albedoCtx.lineTo(26, 56);
      albedoCtx.lineTo(20, 86);
      albedoCtx.lineTo(0, 100);
      albedoCtx.lineTo(-20, 86);
      albedoCtx.lineTo(-26, 56);
      albedoCtx.closePath();
      albedoCtx.fill();
      albedoCtx.fillStyle = inkPrimary;
      albedoCtx.fillRect(-50, virtualSize * 0.49, 100, 10);
      albedoCtx.fillStyle = inkMuted;
      albedoCtx.fillRect(-38, virtualSize * 0.61, 76, 5);
      albedoCtx.fillRect(-30, virtualSize * 0.69, 60, 5);
      albedoCtx.fillStyle = accentGold;
      albedoCtx.fillRect(-18, virtualSize * 0.78, 36, 4);
    }
    albedoCtx.restore();
  };

  const heroX = virtualSize * 0.8;
  drawHeroCrest(heroX);
  drawHeroCrest(heroX - virtualSize);

  const backX = virtualSize * 0.3;
  albedoCtx.fillStyle = inkMuted;
  for (let row = 0; row < 5; row += 1) {
    albedoCtx.fillRect(backX - 24, 72 + row * 18, 48 - (row % 2) * 10, 4);
  }

  albedoCtx.restore();
  bumpCtx.restore();
}

export function buildProceduralTextureSet(
  spec: PartMaterialSpec,
  style: ArtisticStyleId,
  maxAnisotropy: number,
): ProceduralTextureSet {
  const isPs1 = style === 'retro-ps1';
  const preset = getMaterialPresetDescriptor(spec.preset);
  const isDisplayGlass = preset.grainPattern === 'display-glass';
  const isGlass = preset.grainPattern === 'glass';
  const isLabel = Boolean(spec.labelStyle);
  // Crisp 512x512 for vector display screens & bottle labels; 256x256 seamless tiles for fast real-time PBR synthesis
  const size = isPs1 ? 256 : isDisplayGlass || isLabel ? 512 : 256;
  const albedoCanvas = createCanvas(size);
  const bumpCanvas = createCanvas(size);
  const roughCanvas = createCanvas(size);

  const albedoCtx = albedoCanvas.getContext('2d');
  const bumpCtx = bumpCanvas.getContext('2d');
  const roughCtx = roughCanvas.getContext('2d');

  if (!albedoCtx || !bumpCtx || !roughCtx) {
    return {
      albedoMap: configureTexture(albedoCanvas, true, spec.textureScale, maxAnisotropy),
      bumpMap: configureTexture(bumpCanvas, false, spec.textureScale, maxAnisotropy),
      normalMap: null,
      roughnessMap: configureTexture(roughCanvas, false, spec.textureScale, maxAnisotropy),
    };
  }

  const styleDesc = getStyleDescriptor(style);
  const rng = createMulberry32(spec.tintSeed ^ 0x9e3779b9);

  const [rawR, rawG, rawB] = parseHexRgb(spec.baseColor);
  const [baseR, baseG, baseB] = adjustSaturationRgb(rawR, rawG, rawB, styleDesc.saturationMultiplier);
  // Encode roughnessMap as a normalized micro-variation multiplier centered at 0.88 so
  // Three.js (material.roughness * roughnessMap) hits the exact physical roughness without squaring.
  const baseRough = 0.88;
  const baseRoughByte = clampByte(baseRough * 255);

  // Neutral baseline fills (used directly by glass/display/label paths)
  albedoCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  albedoCtx.fillRect(0, 0, size, size);
  bumpCtx.fillStyle = 'rgb(128,128,128)';
  bumpCtx.fillRect(0, 0, size, size);
  roughCtx.fillStyle = `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})`;
  roughCtx.fillRect(0, 0, size, size);

  const isHorizontal = spec.grainDirection === 'horizontal';
  const isCleanGlassOrLabel = isDisplayGlass || isGlass || isLabel;

  if (isDisplayGlass) {
    drawDisplayGlassCanvas(albedoCtx, size, spec, baseR, baseG, baseB, rng);
  } else if (isLabel) {
    drawBottleLabelCanvas(albedoCtx, bumpCtx, size, spec, baseR, baseG, baseB, rng);
  } else if (isGlass) {
    const grad = albedoCtx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, `rgb(${clampByte(baseR * 1.18 + 26)},${clampByte(baseG * 1.18 + 30)},${clampByte(baseB * 1.18 + 34)})`);
    grad.addColorStop(0.26, `rgb(${clampByte(baseR * 1.04 + 8)},${clampByte(baseG * 1.04 + 10)},${clampByte(baseB * 1.04 + 12)})`);
    grad.addColorStop(0.54, `rgb(${baseR},${baseG},${baseB})`);
    grad.addColorStop(0.82, `rgb(${clampByte(baseR * 0.88)},${clampByte(baseG * 0.9)},${clampByte(baseB * 0.94)})`);
    grad.addColorStop(1, `rgb(${clampByte(baseR * 0.78)},${clampByte(baseG * 0.8)},${clampByte(baseB * 0.84)})`);
    albedoCtx.fillStyle = grad;
    albedoCtx.fillRect(0, 0, size, size);

    // Subtle crisp optical specular reflection band across curved glass
    albedoCtx.save();
    albedoCtx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    albedoCtx.beginPath();
    albedoCtx.moveTo(size * 0.08, 0);
    albedoCtx.lineTo(size * 0.28, 0);
    albedoCtx.lineTo(0, size * 0.42);
    albedoCtx.lineTo(0, size * 0.16);
    albedoCtx.closePath();
    albedoCtx.fill();
    albedoCtx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    albedoCtx.beginPath();
    albedoCtx.moveTo(size * 0.36, 0);
    albedoCtx.lineTo(size * 0.44, 0);
    albedoCtx.lineTo(0, size * 0.66);
    albedoCtx.lineTo(0, size * 0.54);
    albedoCtx.closePath();
    albedoCtx.fill();
    albedoCtx.restore();
  } else {
    // High-resolution toroidally seamless per-pixel procedural PBR synthesis
    const albedoImg = albedoCtx.createImageData(size, size);
    const heightImg = bumpCtx.createImageData(size, size);
    const roughImg = roughCtx.createImageData(size, size);
    const synthCtx: SurfaceSynthesisContext = {
      size,
      baseR,
      baseG,
      baseB,
      baseRough,
      colorVariation: spec.colorVariation,
      isHorizontal,
      style,
      seed: spec.tintSeed ^ 0x517cc1b7,
      albedoData: albedoImg.data,
      heightData: heightImg.data,
      roughData: roughImg.data,
    };

    if (spec.surfaceDetail === 'perforated-drum') {
      synthesizePerforatedDrumSurface(synthCtx);
    } else if (spec.surfaceDetail === 'rubber-gasket') {
      synthesizeRubberGasketSurface(synthCtx);
    } else if (preset.grainPattern === 'wood' || preset.grainPattern === 'stylized') {
      synthesizeWoodSurface(synthCtx, preset.grainPattern === 'stylized');
    } else if (preset.grainPattern === 'brushed-metal') {
      synthesizeBrushedMetalSurface(synthCtx);
    } else if (
      preset.grainPattern === 'forged-metal' ||
      preset.grainPattern === 'oxidized' ||
      preset.grainPattern === 'ornate'
    ) {
      synthesizeForgedMetalSurface(synthCtx, preset.grainPattern);
    } else if (preset.grainPattern === 'fabric') {
      synthesizeFabricSurface(synthCtx);
    } else if (preset.grainPattern === 'leather') {
      synthesizeLeatherSurface(synthCtx);
    } else if (preset.grainPattern === 'marble') {
      synthesizeMarbleSurface(synthCtx);
    } else if (preset.grainPattern === 'plastic') {
      synthesizePlasticSurface(synthCtx);
    } else if (preset.grainPattern === 'ceramic') {
      synthesizeCeramicSurface(synthCtx);
    } else if (preset.grainPattern === 'cork') {
      synthesizeCorkSurface(synthCtx);
    } else if (preset.grainPattern === 'cardboard') {
      synthesizeCardboardSurface(synthCtx);
    } else {
      synthesizePaintedSurface(synthCtx);
    }

    albedoCtx.putImageData(albedoImg, 0, 0);
    bumpCtx.putImageData(heightImg, 0, 0);
    roughCtx.putImageData(roughImg, 0, 0);
  }

  const resScale = size / 256;

  // Controlled seamless edge wear & carved micro-scratches
  if (!isCleanGlassOrLabel && spec.wear > 0.02) {
    const scratchCount = Math.round(spec.wear * 95);
    for (let s = 0; s < scratchCount; s += 1) {
      const x0 = rng.nextFloat() * size;
      const y0 = rng.nextFloat() * size;
      const len = rng.nextRange(8, 38) * resScale;
      const angle = rng.nextFloat() * Math.PI * 2;
      const x1 = x0 + Math.cos(angle) * len;
      const y1 = y0 + Math.sin(angle) * len;
      const lw = rng.nextRange(0.7, 1.5) * resScale;

      albedoCtx.strokeStyle =
        preset.category === 'metal'
          ? `rgba(220, 226, 234, ${0.08 + spec.wear * 0.16})`
          : `rgba(218, 194, 162, ${0.09 + spec.wear * 0.2})`;
      albedoCtx.lineWidth = lw;
      drawToroidalLine(albedoCtx, size, x0, y0, x1, y1);

      bumpCtx.strokeStyle = `rgba(74, 74, 74, ${0.18 + spec.wear * 0.24})`;
      bumpCtx.lineWidth = lw * 1.1;
      drawToroidalLine(bumpCtx, size, x0, y0, x1, y1);

      roughCtx.strokeStyle = `rgba(224, 224, 224, ${0.16 + spec.wear * 0.24})`;
      roughCtx.lineWidth = lw * 1.3;
      drawToroidalLine(roughCtx, size, x0, y0, x1, y1);
    }
  }

  // Seamless rust & oxidation patina overlay with soft feathered radial falloff & pitted relief
  if (!isCleanGlassOrLabel && spec.rust > 0.03) {
    const rustBlobs = Math.round(spec.rust * 80);
    for (let r = 0; r < rustBlobs; r += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(6, 26) * resScale;

      drawToroidalRadialBlob(
        albedoCtx,
        size,
        cx,
        cy,
        rad,
        `rgba(148, 66, 28, ${0.22 + spec.rust * 0.42})`,
        `rgba(116, 52, 24, ${0.12 + spec.rust * 0.24})`,
        'rgba(116, 52, 24, 0)',
      );
      drawToroidalRadialBlob(
        roughCtx,
        size,
        cx,
        cy,
        rad,
        `rgba(238, 238, 238, ${0.24 + spec.rust * 0.36})`,
        null,
        'rgba(238, 238, 238, 0)',
      );
      drawToroidalRadialBlob(
        bumpCtx,
        size,
        cx,
        cy,
        rad * 0.85,
        `rgba(72, 72, 72, ${0.22 + spec.rust * 0.28})`,
        null,
        'rgba(128, 128, 128, 0)',
      );
    }
  }

  const effectiveRepeat = isLabel ? 1 : spec.textureScale;

  if (isPs1) {
    if (!isCleanGlassOrLabel) {
      // Authentic late-90s PS1 baked grime & edge darkening so 64x64 textures stay punchy without normal maps
      const grimeCount = 110;
      for (let g = 0; g < grimeCount; g += 1) {
        const gx = Math.floor(rng.nextFloat() * 64) * 4;
        const gy = Math.floor(rng.nextFloat() * 64) * 4;
        const gw = Math.floor(rng.nextRange(1, 3.5)) * 4;
        const gh = Math.floor(rng.nextRange(1, 3.5)) * 4;
        const dark = rng.nextBoolean(0.62);
        albedoCtx.fillStyle = dark ? 'rgba(14, 12, 10, 0.13)' : 'rgba(242, 232, 214, 0.08)';
        albedoCtx.fillRect(gx, gy, gw, gh);
      }

      const edgeGradTop = albedoCtx.createLinearGradient(0, 0, 0, 20);
      edgeGradTop.addColorStop(0, 'rgba(10, 8, 6, 0.24)');
      edgeGradTop.addColorStop(1, 'rgba(10, 8, 6, 0)');
      albedoCtx.fillStyle = edgeGradTop;
      albedoCtx.fillRect(0, 0, size, 20);

      const edgeGradBot = albedoCtx.createLinearGradient(0, size - 20, 0, size);
      edgeGradBot.addColorStop(0, 'rgba(10, 8, 6, 0)');
      edgeGradBot.addColorStop(1, 'rgba(10, 8, 6, 0.24)');
      albedoCtx.fillStyle = edgeGradBot;
      albedoCtx.fillRect(0, size - 20, size, 20);
    }

    const ps1Size = 64;
    const ps1Albedo = downsampleCanvasToPs1(albedoCanvas, ps1Size, true);
    const ps1Bump = downsampleCanvasToPs1(bumpCanvas, ps1Size, false);
    const ps1Rough = downsampleCanvasToPs1(roughCanvas, ps1Size, false);
    return {
      albedoMap: configureTexture(ps1Albedo, true, effectiveRepeat, 1, true, isDisplayGlass),
      bumpMap: configureTexture(ps1Bump, false, effectiveRepeat, 1, true, isDisplayGlass),
      normalMap: null,
      roughnessMap: configureTexture(ps1Rough, false, effectiveRepeat, 1, true, isDisplayGlass),
    };
  }

  // Synthesize crisp Sobel tangent-space normal map from the height buffer for all relief surfaces
  let normalMap: THREE.CanvasTexture | null = null;
  if (!isDisplayGlass && !isGlass) {
    const normalCanvas = createCanvas(size);
    const normalCtx = normalCanvas.getContext('2d');
    if (normalCtx) {
      const heightImg = bumpCtx.getImageData(0, 0, size, size);
      const reliefGain =
        spec.surfaceDetail === 'perforated-drum'
          ? 2.4
          : spec.surfaceDetail === 'rubber-gasket'
            ? 1.5
            : preset.grainPattern === 'fabric'
              ? 2.6
              : preset.grainPattern === 'cork'
                ? 2.8
                : preset.grainPattern === 'leather'
                  ? 2.0
                  : preset.grainPattern === 'oxidized' || preset.grainPattern === 'ornate'
                    ? 1.8
                    : preset.grainPattern === 'forged-metal'
                      ? 1.2
                      : preset.grainPattern === 'wood' || preset.grainPattern === 'stylized'
                        ? 1.6
                        : preset.grainPattern === 'cardboard'
                          ? 1.6
                          : preset.grainPattern === 'brushed-metal'
                            ? 1.0
                            : preset.grainPattern === 'marble'
                              ? 0.9
                              : isLabel
                                ? 0.9
                                : 1.0;
      const normalRgba = synthesizeNormalMapFromHeightRgba(
        heightImg.data,
        size,
        size,
        reliefGain,
        !isLabel,
      );
      const normalImg = normalCtx.createImageData(size, size);
      normalImg.data.set(normalRgba);
      normalCtx.putImageData(normalImg, 0, 0);
      normalMap = configureTexture(normalCanvas, false, effectiveRepeat, maxAnisotropy, false, false);
    }
  }

  return {
    albedoMap: configureTexture(albedoCanvas, true, effectiveRepeat, maxAnisotropy, false, isDisplayGlass),
    bumpMap: configureTexture(bumpCanvas, false, effectiveRepeat, maxAnisotropy, false, isDisplayGlass),
    normalMap,
    roughnessMap: configureTexture(roughCanvas, false, effectiveRepeat, maxAnisotropy, false, isDisplayGlass),
  };
}
