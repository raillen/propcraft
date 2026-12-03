import * as THREE from 'three';
import { quantizeRgbaImageBufferPs1 } from '../../core/color/ps1-quantize';
import { createMulberry32 } from '../../core/random/prng';
import {
  getMaterialPresetDescriptor,
  getStyleDescriptor,
  type ArtisticStyleId,
  type PartMaterialSpec,
} from '../../model/assets/contract';

export interface ProceduralTextureSet {
  readonly albedoMap: THREE.CanvasTexture;
  readonly bumpMap: THREE.CanvasTexture;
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
  return Math.max(0, Math.min(255, Math.round(n)));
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

export function buildProceduralTextureSet(
  spec: PartMaterialSpec,
  style: ArtisticStyleId,
  maxAnisotropy: number,
): ProceduralTextureSet {
  const size = 256;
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
      roughnessMap: configureTexture(roughCanvas, false, spec.textureScale, maxAnisotropy),
    };
  }

  const preset = getMaterialPresetDescriptor(spec.preset);
  const styleDesc = getStyleDescriptor(style);
  const rng = createMulberry32(spec.tintSeed ^ 0x9e3779b9);

  const [rawR, rawG, rawB] = parseHexRgb(spec.baseColor);
  const [baseR, baseG, baseB] = adjustSaturationRgb(rawR, rawG, rawB, styleDesc.saturationMultiplier);

  // Fill base tones
  albedoCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
  albedoCtx.fillRect(0, 0, size, size);

  bumpCtx.fillStyle = 'rgb(128,128,128)';
  bumpCtx.fillRect(0, 0, size, size);

  const baseRoughByte = clampByte((spec.roughness + styleDesc.roughnessBias) * 255);
  roughCtx.fillStyle = `rgb(${baseRoughByte},${baseRoughByte},${baseRoughByte})`;
  roughCtx.fillRect(0, 0, size, size);

  const isHorizontal = spec.grainDirection === 'horizontal';

  if (preset.grainPattern === 'wood' || preset.grainPattern === 'stylized') {
    // Plank / stave tonal bands + organic wood grain streaks
    const plankCount = preset.grainPattern === 'stylized' ? 4 : 6;
    const plankSize = size / plankCount;
    for (let i = 0; i < plankCount; i += 1) {
      const delta = (rng.nextFloat() - 0.5) * 2 * (14 + spec.colorVariation * 55);
      const pr = clampByte(baseR + delta);
      const pg = clampByte(baseG + delta * 0.85);
      const pb = clampByte(baseB + delta * 0.65);
      albedoCtx.fillStyle = `rgb(${pr},${pg},${pb})`;
      if (isHorizontal) {
        albedoCtx.fillRect(0, i * plankSize, size, plankSize);
      } else {
        albedoCtx.fillRect(i * plankSize, 0, plankSize, size);
      }
      // Subtle seam line between planks/staves
      albedoCtx.fillStyle = 'rgba(20, 12, 6, 0.22)';
      bumpCtx.fillStyle = 'rgba(40, 40, 40, 0.55)';
      if (isHorizontal) {
        albedoCtx.fillRect(0, i * plankSize, size, 1.5);
        bumpCtx.fillRect(0, i * plankSize, size, 2);
      } else {
        albedoCtx.fillRect(i * plankSize, 0, 1.5, size);
        bumpCtx.fillRect(i * plankSize, 0, 2, size);
      }
    }

    // Layered wood fibers & subtle wavy growth rings
    const fiberCount = style === 'cartoon-cozy' ? 90 : style === 'stylized-hq' ? 130 : 210;
    for (let f = 0; f < fiberCount; f += 1) {
      const offset = rng.nextFloat() * size;
      const amp = rng.nextRange(1.2, style === 'cartoon-cozy' ? 4.5 : 3.2);
      const freq = rng.nextRange(0.015, 0.045);
      const phase = rng.nextFloat() * Math.PI * 2;
      const isDark = rng.nextBoolean(0.6);
      const alpha = rng.nextRange(0.05, style === 'cartoon-cozy' ? 0.14 : 0.2);

      albedoCtx.strokeStyle = isDark
        ? `rgba(28, 16, 8, ${alpha})`
        : `rgba(245, 224, 195, ${alpha * 0.7})`;
      albedoCtx.lineWidth = rng.nextRange(0.8, style === 'cartoon-cozy' ? 2.6 : 1.8);

      bumpCtx.strokeStyle = isDark ? 'rgba(95,95,95,0.28)' : 'rgba(165,165,165,0.22)';
      bumpCtx.lineWidth = albedoCtx.lineWidth;

      albedoCtx.beginPath();
      bumpCtx.beginPath();
      for (let t = 0; t <= size; t += 16) {
        const wave = Math.sin(t * freq + phase) * amp;
        const x = isHorizontal ? t : offset + wave;
        const y = isHorizontal ? offset + wave : t;
        if (t === 0) {
          albedoCtx.moveTo(x, y);
          bumpCtx.moveTo(x, y);
        } else {
          albedoCtx.lineTo(x, y);
          bumpCtx.lineTo(x, y);
        }
      }
      albedoCtx.stroke();
      bumpCtx.stroke();
    }
  } else if (preset.grainPattern === 'brushed-metal') {
    // Fine directional brushed metal streaks
    for (let i = 0; i < 320; i += 1) {
      const pos = rng.nextFloat() * size;
      const bright = rng.nextBoolean(0.5);
      const alpha = rng.nextRange(0.04, 0.14);
      albedoCtx.strokeStyle = bright
        ? `rgba(255,255,255,${alpha})`
        : `rgba(18,22,28,${alpha})`;
      albedoCtx.lineWidth = rng.nextRange(0.5, 1.4);
      albedoCtx.beginPath();
      if (isHorizontal) {
        albedoCtx.moveTo(0, pos);
        albedoCtx.lineTo(size, pos);
      } else {
        albedoCtx.moveTo(pos, 0);
        albedoCtx.lineTo(pos, size);
      }
      albedoCtx.stroke();

      bumpCtx.strokeStyle = bright ? 'rgba(155,155,155,0.22)' : 'rgba(105,105,105,0.22)';
      bumpCtx.beginPath();
      if (isHorizontal) {
        bumpCtx.moveTo(0, pos);
        bumpCtx.lineTo(size, pos);
      } else {
        bumpCtx.moveTo(pos, 0);
        bumpCtx.lineTo(pos, size);
      }
      bumpCtx.stroke();
    }
  } else if (
    preset.grainPattern === 'forged-metal' ||
    preset.grainPattern === 'oxidized' ||
    preset.grainPattern === 'ornate'
  ) {
    // Hammered / forged micro-dimples & subtle specular mottling
    const dimples = preset.grainPattern === 'ornate' ? 140 : 220;
    for (let i = 0; i < dimples; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(4, 16);
      const light = rng.nextBoolean(0.45);
      albedoCtx.fillStyle = light ? 'rgba(255,248,236,0.06)' : 'rgba(12,14,18,0.12)';
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      albedoCtx.fill();

      bumpCtx.fillStyle = light ? 'rgba(154,154,154,0.26)' : 'rgba(96,96,96,0.26)';
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      bumpCtx.fill();
    }
  } else if (preset.grainPattern === 'plastic') {
    // Injection-molded polypropylene subtle micro-pebble grain & satin sheen variation
    for (let i = 0; i < 420; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(1.2, 4.2);
      const light = rng.nextBoolean(0.5);
      albedoCtx.fillStyle = light ? 'rgba(255,255,255,0.024)' : 'rgba(20,25,35,0.022)';
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      albedoCtx.fill();

      bumpCtx.fillStyle = light ? 'rgba(138,138,138,0.22)' : 'rgba(118,118,118,0.22)';
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      bumpCtx.fill();
    }
    // Subtle molded glossy patches
    for (let i = 0; i < 18; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(16, 44);
      const grad = roughCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      const delta = rng.nextBoolean(0.5) ? -18 : 14;
      const rByte = clampByte(baseRoughByte + delta);
      grad.addColorStop(0, `rgba(${rByte},${rByte},${rByte},0.28)`);
      grad.addColorStop(1, `rgba(${rByte},${rByte},${rByte},0)`);
      roughCtx.fillStyle = grad;
      roughCtx.beginPath();
      roughCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      roughCtx.fill();
    }
  } else if (preset.grainPattern === 'marble') {
    // Soft stone mineral clouding + organic diagonal Carrara veins
    for (let i = 0; i < 36; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(20, 64);
      const warm = rng.nextBoolean(0.5);
      const grad = albedoCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      grad.addColorStop(
        0,
        warm ? 'rgba(210, 202, 188, 0.14)' : 'rgba(148, 152, 160, 0.13)',
      );
      grad.addColorStop(1, 'rgba(180, 180, 180, 0)');
      albedoCtx.fillStyle = grad;
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      albedoCtx.fill();
    }

    const veinCount = style === 'cartoon-cozy' ? 11 : 20;
    for (let v = 0; v < veinCount; v += 1) {
      let vx = rng.nextFloat() * size;
      let vy = rng.nextFloat() * size;
      const baseAngle = rng.nextRange(0.25, 0.95);
      const alpha = rng.nextRange(0.15, 0.34);
      const width = rng.nextRange(0.8, 2.5);
      albedoCtx.strokeStyle = `rgba(82, 86, 96, ${alpha})`;
      albedoCtx.lineWidth = width;
      bumpCtx.strokeStyle = 'rgba(116, 116, 116, 0.16)';
      bumpCtx.lineWidth = width;

      albedoCtx.beginPath();
      bumpCtx.beginPath();
      albedoCtx.moveTo(vx, vy);
      bumpCtx.moveTo(vx, vy);
      for (let step = 0; step < 14; step += 1) {
        const jitterAngle = baseAngle + rng.nextRange(-0.55, 0.55);
        const stepLen = rng.nextRange(10, 24);
        vx += Math.cos(jitterAngle) * stepLen;
        vy += Math.sin(jitterAngle) * stepLen;
        albedoCtx.lineTo(vx, vy);
        bumpCtx.lineTo(vx, vy);
      }
      albedoCtx.stroke();
      bumpCtx.stroke();
    }
  } else if (preset.grainPattern === 'fabric') {
    // Interlaced woven upholstery warp & weft threads with matte depth
    const threadPitch = 4;
    for (let y = 0; y < size; y += threadPitch) {
      const shade = rng.nextBoolean(0.5) ? 1 : -1;
      albedoCtx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.055)' : 'rgba(12,14,20,0.065)';
      albedoCtx.fillRect(0, y, size, 2);
      bumpCtx.fillStyle = shade > 0 ? 'rgba(154,154,154,0.45)' : 'rgba(102,102,102,0.45)';
      bumpCtx.fillRect(0, y, size, 2);
    }
    for (let x = 0; x < size; x += threadPitch) {
      const shade = rng.nextBoolean(0.5) ? 1 : -1;
      albedoCtx.fillStyle = shade > 0 ? 'rgba(255,255,255,0.05)' : 'rgba(12,14,20,0.06)';
      albedoCtx.fillRect(x, 0, 2, size);
      bumpCtx.fillStyle = shade > 0 ? 'rgba(162,162,162,0.42)' : 'rgba(94,94,94,0.42)';
      bumpCtx.fillRect(x, 0, 2, size);
    }
    // Subtle organic heathered fiber flecks
    for (let i = 0; i < 240; i += 1) {
      const fx = rng.nextFloat() * size;
      const fy = rng.nextFloat() * size;
      const light = rng.nextBoolean(0.5);
      albedoCtx.fillStyle = light ? 'rgba(255,252,245,0.045)' : 'rgba(10,12,16,0.055)';
      albedoCtx.fillRect(fx, fy, rng.nextRange(2, 6), 1.2);
    }
  } else if (preset.grainPattern === 'leather') {
    // Pebbled full-grain leather cells + gentle supple crease lines
    for (let i = 0; i < 520; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(1.8, 4.6);
      const light = rng.nextBoolean(0.48);
      albedoCtx.fillStyle = light ? 'rgba(255,236,214,0.045)' : 'rgba(18,10,6,0.055)';
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      albedoCtx.fill();

      bumpCtx.fillStyle = light ? 'rgba(150,150,150,0.34)' : 'rgba(102,102,102,0.34)';
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      bumpCtx.fill();
    }
    // Soft patina sheen variation across leather surface
    for (let i = 0; i < 16; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(18, 48);
      const grad = roughCtx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      const delta = rng.nextBoolean(0.55) ? -22 : 18;
      const rByte = clampByte(baseRoughByte + delta);
      grad.addColorStop(0, `rgba(${rByte},${rByte},${rByte},0.3)`);
      grad.addColorStop(1, `rgba(${rByte},${rByte},${rByte},0)`);
      roughCtx.fillStyle = grad;
      roughCtx.beginPath();
      roughCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      roughCtx.fill();
    }
  } else if (preset.grainPattern === 'cardboard') {
    // Corrugated kraft paper: subtle micro-fluting lines + recycled pulp fiber flecks
    const flutePitch = 6;
    for (let p = 0; p < size; p += flutePitch) {
      albedoCtx.fillStyle = 'rgba(62, 40, 20, 0.055)';
      bumpCtx.fillStyle = 'rgba(104, 104, 104, 0.34)';
      if (isHorizontal) {
        albedoCtx.fillRect(0, p, size, 2.2);
        bumpCtx.fillRect(0, p, size, 2.6);
      } else {
        albedoCtx.fillRect(p, 0, 2.2, size);
        bumpCtx.fillRect(p, 0, 2.6, size);
      }
      albedoCtx.fillStyle = 'rgba(250, 232, 202, 0.04)';
      bumpCtx.fillStyle = 'rgba(150, 150, 150, 0.28)';
      if (isHorizontal) {
        albedoCtx.fillRect(0, p + 3, size, 1.8);
        bumpCtx.fillRect(0, p + 3, size, 2.0);
      } else {
        albedoCtx.fillRect(p + 3, 0, 1.8, size);
        bumpCtx.fillRect(p + 3, 0, 2.0, size);
      }
    }
    // Recycled kraft paper pulp flecks & fibrous mottling
    for (let i = 0; i < 650; i += 1) {
      const fx = rng.nextFloat() * size;
      const fy = rng.nextFloat() * size;
      const len = rng.nextRange(1.2, 5.5);
      const dark = rng.nextBoolean(0.62);
      albedoCtx.fillStyle = dark ? 'rgba(54, 34, 18, 0.085)' : 'rgba(246, 224, 192, 0.07)';
      albedoCtx.fillRect(fx, fy, len, rng.nextRange(0.7, 1.6));
      bumpCtx.fillStyle = dark ? 'rgba(112, 112, 112, 0.22)' : 'rgba(142, 142, 142, 0.22)';
      bumpCtx.fillRect(fx, fy, len, 1.2);
    }
  } else if (preset.grainPattern === 'display-glass') {
    const pattern = spec.screenPattern ?? 'off';
    if (pattern === 'off') {
      const grad = albedoCtx.createLinearGradient(0, 0, size, size);
      grad.addColorStop(0, `rgb(${clampByte(baseR + 10)},${clampByte(baseG + 14)},${clampByte(baseB + 18)})`);
      grad.addColorStop(0.55, `rgb(${baseR},${baseG},${baseB})`);
      grad.addColorStop(1, `rgb(${clampByte(baseR - 8)},${clampByte(baseG - 8)},${clampByte(baseB - 6)})`);
      albedoCtx.fillStyle = grad;
      albedoCtx.fillRect(0, 0, size, size);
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
          size * 0.5,
          size * 0.5,
          size * 0.08,
          size * 0.5,
          size * 0.5,
          size * 0.66,
        );
        rad.addColorStop(0, `rgb(${innerR},${innerG},${innerB})`);
        rad.addColorStop(0.58, `rgb(${baseR},${baseG},${baseB})`);
        rad.addColorStop(1, `rgb(${outerR},${outerG},${outerB})`);
        albedoCtx.fillStyle = rad;
        albedoCtx.fillRect(0, 0, size, size);
      } else {
        albedoCtx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
        albedoCtx.fillRect(0, 0, size, size);
        const vig = albedoCtx.createRadialGradient(
          size * 0.5,
          size * 0.5,
          size * 0.2,
          size * 0.5,
          size * 0.5,
          size * 0.72,
        );
        vig.addColorStop(0, 'rgba(255,255,255,0.08)');
        vig.addColorStop(1, 'rgba(0,0,0,0.34)');
        albedoCtx.fillStyle = vig;
        albedoCtx.fillRect(0, 0, size, size);
      }
    } else if (pattern === 'generic-ui') {
      // Modern dark-mode studio workspace (generic non-trademarked UI layout)
      albedoCtx.fillStyle = '#0f1722';
      albedoCtx.fillRect(0, 0, size, size);
      // Top app bar
      albedoCtx.fillStyle = '#182436';
      albedoCtx.fillRect(0, 0, size, 18);
      albedoCtx.fillStyle = '#38bdf8';
      albedoCtx.fillRect(8, 6, 16, 6);
      albedoCtx.fillStyle = '#475569';
      albedoCtx.fillRect(32, 7, 26, 4);
      albedoCtx.fillRect(66, 7, 22, 4);
      albedoCtx.fillRect(96, 7, 28, 4);
      // Left sidebar
      albedoCtx.fillStyle = '#131d2c';
      albedoCtx.fillRect(0, 18, 52, size - 32);
      for (let row = 0; row < 10; row += 1) {
        const y = 26 + row * 18;
        albedoCtx.fillStyle = row === 2 ? '#0ea5e9' : '#334155';
        albedoCtx.fillRect(8, y, 24 + ((row * 13) % 14), 5);
        albedoCtx.fillStyle = '#1e293b';
        albedoCtx.fillRect(8, y + 7, 34, 3);
      }
      // Center canvas/editor card
      albedoCtx.fillStyle = '#162233';
      albedoCtx.fillRect(60, 26, 128, 140);
      albedoCtx.strokeStyle = '#25354c';
      albedoCtx.lineWidth = 1;
      albedoCtx.strokeRect(60.5, 26.5, 127, 139);
      // Abstract wireframe / chart graphic in main viewport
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
      // Right inspector pane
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
      // Bottom timeline / console strip
      albedoCtx.fillStyle = '#111a28';
      albedoCtx.fillRect(60, 174, 188, 64);
      for (let track = 0; track < 4; track += 1) {
        const ty = 182 + track * 13;
        albedoCtx.fillStyle = '#1e293b';
        albedoCtx.fillRect(66, ty, 176, 8);
        albedoCtx.fillStyle = track === 0 ? '#14b8a6' : track === 1 ? '#f59e0b' : '#38bdf8';
        albedoCtx.fillRect(74 + track * 18, ty + 1, 56 + ((track * 17) % 34), 6);
      }
      // Bottom status bar
      albedoCtx.fillStyle = '#0c4a6e';
      albedoCtx.fillRect(0, size - 12, size, 12);
    } else if (pattern === 'phosphor-green' || pattern === 'phosphor-amber') {
      const isGreen = pattern === 'phosphor-green';
      const bgHex = isGreen ? '#04140a' : '#180c02';
      const fgBright = isGreen ? '#38ff7a' : '#ffba3b';
      const fgMid = isGreen ? '#19b852' : '#d6821c';
      const fgDim = isGreen ? '#0b4d24' : '#5e3409';

      albedoCtx.fillStyle = bgHex;
      albedoCtx.fillRect(0, 0, size, size);
      // Phosphor central glow
      const glow = albedoCtx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.66);
      glow.addColorStop(0, isGreen ? 'rgba(42, 255, 118, 0.22)' : 'rgba(255, 174, 48, 0.22)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0.65)');
      albedoCtx.fillStyle = glow;
      albedoCtx.fillRect(0, 0, size, size);

      // Header frame box
      albedoCtx.strokeStyle = fgMid;
      albedoCtx.lineWidth = 2;
      albedoCtx.strokeRect(14, 14, size - 28, size - 28);
      albedoCtx.fillStyle = fgMid;
      albedoCtx.fillRect(14, 14, size - 28, 16);
      albedoCtx.fillStyle = bgHex;
      albedoCtx.fillRect(22, 19, 64, 6);
      albedoCtx.fillRect(184, 19, 44, 6);

      // Simulated monospace terminal text lines + blinking block cursor
      for (let line = 0; line < 14; line += 1) {
        const y = 42 + line * 13;
        if (line === 6) {
          albedoCtx.fillStyle = fgDim;
          albedoCtx.fillRect(22, y + 3, size - 44, 2);
          continue;
        }
        albedoCtx.fillStyle = line === 0 || line === 13 ? fgBright : fgMid;
        // Prompt chevron block
        albedoCtx.fillRect(22, y, 6, 5);
        // Segmented monospace words
        let x = 34;
        const segments = 2 + Math.floor(rng.nextFloat() * 4);
        for (let s = 0; s < segments && x < size - 42; s += 1) {
          const w = 14 + Math.floor(rng.nextFloat() * 38);
          albedoCtx.fillRect(x, y, Math.min(w, size - 32 - x), 5);
          x += w + 8;
        }
        if (line === 13) {
          albedoCtx.fillStyle = fgBright;
          albedoCtx.fillRect(Math.min(x + 2, size - 34), y - 1, 8, 7);
        }
      }

      // Authentic horizontal CRT scanlines
      albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.32)';
      for (let sy = 0; sy < size; sy += 3) {
        albedoCtx.fillRect(0, sy, size, 1.2);
      }
    } else if (pattern === 'retro-radar') {
      // Atompunk / Fallout / Space-Age glowing vector scope & diagnostic bars
      albedoCtx.fillStyle = '#041610';
      albedoCtx.fillRect(0, 0, size, size);
      const glow = albedoCtx.createRadialGradient(size * 0.42, size * 0.5, 8, size * 0.5, size * 0.5, size * 0.68);
      glow.addColorStop(0, 'rgba(54, 255, 168, 0.24)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
      albedoCtx.fillStyle = glow;
      albedoCtx.fillRect(0, 0, size, size);

      // Outer bezel frame
      albedoCtx.strokeStyle = '#2cf59b';
      albedoCtx.lineWidth = 2;
      albedoCtx.strokeRect(12, 12, size - 24, size - 24);

      // Left circular vector radar scope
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
      // Sweeping radar wedge + glowing blips
      albedoCtx.fillStyle = 'rgba(56, 255, 168, 0.26)';
      albedoCtx.beginPath();
      albedoCtx.moveTo(cx, cy);
      albedoCtx.arc(cx, cy, 60, -0.85, -0.2);
      albedoCtx.closePath();
      albedoCtx.fill();
      albedoCtx.fillStyle = '#7dffbf';
      for (const [bx, by] of [[cx + 26, cy - 28], [cx - 32, cy + 16], [cx + 12, cy + 36]]) {
        albedoCtx.beginPath();
        albedoCtx.arc(bx ?? cx, by ?? cy, 3.2, 0, Math.PI * 2);
        albedoCtx.fill();
      }

      // Right diagnostic gauges
      for (let g = 0; g < 6; g += 1) {
        const gy = 30 + g * 24;
        albedoCtx.strokeStyle = '#25c982';
        albedoCtx.lineWidth = 1.2;
        albedoCtx.strokeRect(168, gy, 64, 14);
        const fillW = 18 + ((g * 23) % 42);
        albedoCtx.fillStyle = g === 4 ? '#facc15' : '#38ff9e';
        albedoCtx.fillRect(171, gy + 3, fillW, 8);
      }

      // Bottom oscilloscope sine wave
      albedoCtx.strokeStyle = '#6bffb8';
      albedoCtx.lineWidth = 2.2;
      albedoCtx.beginPath();
      for (let x = 22; x <= size - 22; x += 4) {
        const t = (x - 22) / (size - 44);
        const y = 210 + Math.sin(t * Math.PI * 6) * 14 * Math.sin(t * Math.PI);
        if (x === 22) albedoCtx.moveTo(x, y);
        else albedoCtx.lineTo(x, y);
      }
      albedoCtx.stroke();

      // CRT scanlines
      albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      for (let sy = 0; sy < size; sy += 3) {
        albedoCtx.fillRect(0, sy, size, 1.2);
      }
    } else if (pattern === 'broadcast-bars') {
      // Classic SMPTE studio calibration color bars + lower pluge strip
      const topColors = ['#c8c8c8', '#d4d428', '#28d4d4', '#28c828', '#c828c8', '#d42828', '#2828d4'];
      const barW = size / topColors.length;
      const topH = Math.round(size * 0.68);
      topColors.forEach((col, idx) => {
        albedoCtx.fillStyle = col;
        albedoCtx.fillRect(idx * barW, 0, Math.ceil(barW), topH);
      });
      const midColors = ['#2828d4', '#161616', '#c828c8', '#161616', '#28d4d4', '#161616', '#c8c8c8'];
      const midH = Math.round(size * 0.1);
      midColors.forEach((col, idx) => {
        albedoCtx.fillStyle = col;
        albedoCtx.fillRect(idx * barW, topH, Math.ceil(barW), midH);
      });
      const botY = topH + midH;
      const botH = size - botY;
      albedoCtx.fillStyle = '#0e284c';
      albedoCtx.fillRect(0, botY, size * 0.18, botH);
      albedoCtx.fillStyle = '#ececec';
      albedoCtx.fillRect(size * 0.18, botY, size * 0.18, botH);
      albedoCtx.fillStyle = '#2d145c';
      albedoCtx.fillRect(size * 0.36, botY, size * 0.18, botH);
      albedoCtx.fillStyle = '#141414';
      albedoCtx.fillRect(size * 0.54, botY, size * 0.46, botH);
      // Aperture-grille scanlines
      albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let sy = 0; sy < size; sy += 3) {
        albedoCtx.fillRect(0, sy, size, 1);
      }
    } else if (pattern === 'space-cosmos') {
      // Mid-century Space-Age starry cosmic teal backdrop with glowing ringed Saturn planet
      const skyGrad = albedoCtx.createLinearGradient(0, 0, size, size);
      skyGrad.addColorStop(0, '#133544');
      skyGrad.addColorStop(0.55, '#1e4d5e');
      skyGrad.addColorStop(1, '#2b6778');
      albedoCtx.fillStyle = skyGrad;
      albedoCtx.fillRect(0, 0, size, size);

      // Soft celestial radial aura around central Saturn
      const cx = size * 0.5;
      const cy = size * 0.52;
      const nebula = albedoCtx.createRadialGradient(cx, cy, size * 0.08, cx, cy, size * 0.46);
      nebula.addColorStop(0, 'rgba(154, 232, 228, 0.28)');
      nebula.addColorStop(0.55, 'rgba(72, 168, 178, 0.14)');
      nebula.addColorStop(1, 'rgba(19, 53, 68, 0)');
      albedoCtx.fillStyle = nebula;
      albedoCtx.fillRect(0, 0, size, size);

      // Starry field & 4-point Space-Age starburst sparkles
      for (let i = 0; i < 42; i += 1) {
        const sx = rng.nextRange(12, size - 12);
        const sy = rng.nextRange(12, size - 12);
        const r = rng.nextRange(0.9, 2.2);
        albedoCtx.fillStyle = i % 5 === 0 ? 'rgba(255, 244, 198, 0.92)' : 'rgba(220, 250, 248, 0.78)';
        albedoCtx.beginPath();
        albedoCtx.arc(sx, sy, r, 0, Math.PI * 2);
        albedoCtx.fill();
      }
      const sparkles: readonly [number, number, number][] = [
        [size * 0.18, size * 0.22, 11],
        [size * 0.82, size * 0.24, 13],
        [size * 0.22, size * 0.78, 9],
        [size * 0.84, size * 0.74, 10],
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

      const planetR = size * 0.18;
      // Back half of tilted elliptical ring (drawn behind planet)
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

      // Planet sphere with warm atmospheric limb shading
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

      // Subtle atmospheric latitude stripes clipped inside sphere
      albedoCtx.save();
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, planetR, 0, Math.PI * 2);
      albedoCtx.clip();
      albedoCtx.fillStyle = 'rgba(255, 252, 236, 0.16)';
      albedoCtx.fillRect(cx - planetR, cy - planetR * 0.42, planetR * 2, 5);
      albedoCtx.fillRect(cx - planetR, cy + planetR * 0.18, planetR * 2, 4);
      albedoCtx.restore();

      // Front half of tilted Saturn ring passing across planet face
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
      // Victorian difference-engine phosphor emerald CRT displaying interlocking gear schematics
      const bgGrad = albedoCtx.createRadialGradient(
        size * 0.5,
        size * 0.5,
        size * 0.08,
        size * 0.5,
        size * 0.5,
        size * 0.72,
      );
      bgGrad.addColorStop(0, '#174c31');
      bgGrad.addColorStop(0.65, '#0d311f');
      bgGrad.addColorStop(1, '#061a10');
      albedoCtx.fillStyle = bgGrad;
      albedoCtx.fillRect(0, 0, size, size);

      // Fine phosphor drafting grid
      albedoCtx.strokeStyle = 'rgba(84, 232, 146, 0.14)';
      albedoCtx.lineWidth = 1;
      for (let g = 16; g < size; g += 16) {
        albedoCtx.beginPath();
        albedoCtx.moveTo(g, 12);
        albedoCtx.lineTo(g, size - 12);
        albedoCtx.stroke();
        albedoCtx.beginPath();
        albedoCtx.moveTo(12, g);
        albedoCtx.lineTo(size - 12, g);
        albedoCtx.stroke();
      }

      // Technical outer border + corner ticks
      albedoCtx.strokeStyle = '#6cf0a2';
      albedoCtx.lineWidth = 2;
      albedoCtx.strokeRect(12, 12, size - 24, size - 24);
      albedoCtx.strokeStyle = 'rgba(108, 240, 162, 0.45)';
      albedoCtx.lineWidth = 1;
      albedoCtx.strokeRect(17, 17, size - 34, size - 34);

      // Helper to draw a crisp technical schematic gear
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

        // Inner ring & spokes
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

      // Interlocking triple clockwork assembly
      drawSchematicGear(size * 0.42, size * 0.52, 52, 14, 0.15);
      drawSchematicGear(size * 0.71, size * 0.36, 30, 10, 0.42);
      drawSchematicGear(size * 0.69, size * 0.69, 26, 9, 0.25);

      // Drafting callout lines & calibration bars
      albedoCtx.fillStyle = '#8ef8b8';
      albedoCtx.fillRect(24, 26, 62, 5);
      albedoCtx.fillStyle = 'rgba(142, 248, 184, 0.55)';
      albedoCtx.fillRect(24, 36, 44, 3);
      albedoCtx.fillRect(24, size - 34, 78, 4);
      albedoCtx.fillRect(size - 78, size - 34, 52, 4);

      // Subtle CRT scanlines
      albedoCtx.fillStyle = 'rgba(0, 0, 0, 0.26)';
      for (let sy = 0; sy < size; sy += 3) {
        albedoCtx.fillRect(0, sy, size, 1.1);
      }
    } else if (pattern === 'pressure-gauge') {
      // Aged ivory Victorian steam pressure gauge dial with radial ticks, red danger arc, and needle
      const cx = size * 0.5;
      const cy = size * 0.5;
      const rad = size * 0.46;

      const faceGrad = albedoCtx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      faceGrad.addColorStop(0, '#f5ecd4');
      faceGrad.addColorStop(0.75, '#e7d7b3');
      faceGrad.addColorStop(1, '#c4ad80');
      albedoCtx.fillStyle = faceGrad;
      albedoCtx.fillRect(0, 0, size, size);

      // Subtle aged parchment border ring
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

      // Red overpressure warning arc (upper-right quadrant)
      albedoCtx.strokeStyle = '#a83224';
      albedoCtx.lineWidth = 7;
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad * 0.84, Math.PI * 1.9, Math.PI * 2.25);
      albedoCtx.stroke();

      // Major & minor calibration tick marks around 270 deg sweep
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

      // Lower PSI / BAR decorative plate bar
      albedoCtx.fillStyle = '#3a2b1d';
      albedoCtx.fillRect(cx - 26, cy + rad * 0.36, 52, 5);
      albedoCtx.fillStyle = 'rgba(58, 43, 29, 0.55)';
      albedoCtx.fillRect(cx - 18, cy + rad * 0.48, 36, 3);

      // Victorian spade indicator needle pointing into active pressure band (~1:30 o'clock)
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

      // Central brass pivot boss
      albedoCtx.fillStyle = '#b48738';
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad * 0.12, 0, Math.PI * 2);
      albedoCtx.fill();
      albedoCtx.strokeStyle = '#2c2014';
      albedoCtx.lineWidth = 2;
      albedoCtx.stroke();
    }
    // Display glass is optically smooth (flat neutral bump & low uniform roughness)
    bumpCtx.fillStyle = 'rgb(128,128,128)';
    bumpCtx.fillRect(0, 0, size, size);
  } else if (spec.labelStyle) {
    // Procedural generic brand-free bottle label (hero graphic centered around u=0.80 so it faces +Z / 3/4 hero view)
    const paperR = baseR;
    const paperG = baseG;
    const paperB = baseB;
    albedoCtx.fillStyle = `rgb(${paperR},${paperG},${paperB})`;
    albedoCtx.fillRect(0, 0, size, size);

    // Subtle cotton-paper fiber speckles
    for (let i = 0; i < 320; i += 1) {
      const fx = rng.nextFloat() * size;
      const fy = rng.nextFloat() * size;
      albedoCtx.fillStyle = rng.nextBoolean(0.5) ? 'rgba(255,252,245,0.08)' : 'rgba(60,48,36,0.06)';
      albedoCtx.fillRect(fx, fy, rng.nextRange(1, 3), 1);
    }

    const lum = 0.299 * paperR + 0.587 * paperG + 0.114 * paperB;
    const inkPrimary = lum > 135 ? 'rgba(34, 38, 44, 0.88)' : 'rgba(238, 240, 244, 0.90)';
    const inkMuted = lum > 135 ? 'rgba(72, 78, 88, 0.55)' : 'rgba(186, 196, 208, 0.55)';
    const accentGold = lum > 135 ? 'rgba(168, 124, 52, 0.85)' : 'rgba(222, 182, 92, 0.90)';

    // Top & bottom trim rules around the entire circumference
    albedoCtx.fillStyle = accentGold;
    albedoCtx.fillRect(0, 12, size, 4);
    albedoCtx.fillRect(0, size - 16, size, 4);

    // Draw hero graphic twice (at x=size*0.80 and wrapped x=size*-0.20) so it wraps seamlessly without edge clip.
    // Compensate horizontal aspect (2*pi*r / labelHeight ~ 2.6x) so circles, shields, and borders read crisp 1:1.
    const drawHeroCrest = (cx: number): void => {
      albedoCtx.save();
      albedoCtx.translate(cx, 0);
      albedoCtx.scale(0.45, 1);
      if (spec.labelStyle === 'apothecary-potion') {
        // Ornate apothecary parchment frame + geometric alchemical circle & chevron emblem
        albedoCtx.strokeStyle = inkPrimary;
        albedoCtx.lineWidth = 5;
        albedoCtx.strokeRect(-72, 24, 144, size - 48);
        albedoCtx.strokeStyle = accentGold;
        albedoCtx.lineWidth = 3;
        albedoCtx.strokeRect(-62, 34, 124, size - 68);
        // Alchemical sun/flask triangle emblem
        albedoCtx.strokeStyle = inkPrimary;
        albedoCtx.lineWidth = 4.5;
        albedoCtx.beginPath();
        albedoCtx.arc(0, size * 0.42, 34, 0, Math.PI * 2);
        albedoCtx.stroke();
        albedoCtx.beginPath();
        albedoCtx.moveTo(0, size * 0.42 - 24);
        albedoCtx.lineTo(22, size * 0.42 + 16);
        albedoCtx.lineTo(-22, size * 0.42 + 16);
        albedoCtx.closePath();
        albedoCtx.stroke();
        // Faux calligraphic script bars
        albedoCtx.fillStyle = inkPrimary;
        albedoCtx.fillRect(-44, size * 0.68, 88, 9);
        albedoCtx.fillStyle = inkMuted;
        albedoCtx.fillRect(-30, size * 0.77, 60, 5);
      } else if (spec.labelStyle === 'craft-band') {
        // Bold horizontal color stripe + circular badge emblem
        albedoCtx.fillStyle = inkPrimary;
        albedoCtx.fillRect(-96, size * 0.34, 192, size * 0.32);
        albedoCtx.fillStyle = accentGold;
        albedoCtx.beginPath();
        albedoCtx.arc(0, size * 0.5, 48, 0, Math.PI * 2);
        albedoCtx.fill();
        albedoCtx.fillStyle = `rgb(${paperR},${paperG},${paperB})`;
        albedoCtx.beginPath();
        albedoCtx.arc(0, size * 0.5, 32, 0, Math.PI * 2);
        albedoCtx.fill();
        albedoCtx.fillStyle = inkPrimary;
        albedoCtx.fillRect(-18, size * 0.47, 36, 8);
      } else if (spec.labelStyle === 'minimal-modern') {
        // Clean Swiss/Scandinavian typographic grid bars
        albedoCtx.fillStyle = inkPrimary;
        albedoCtx.fillRect(-62, size * 0.28, 124, 14);
        albedoCtx.fillStyle = accentGold;
        albedoCtx.fillRect(-62, size * 0.43, 52, 5);
        albedoCtx.fillStyle = inkMuted;
        albedoCtx.fillRect(-62, size * 0.55, 102, 5);
        albedoCtx.fillRect(-62, size * 0.63, 82, 5);
        albedoCtx.fillRect(-62, size * 0.71, 90, 5);
      } else {
        // classic-vintage estate crest layout (winery / gourmet glass bottle)
        albedoCtx.strokeStyle = accentGold;
        albedoCtx.lineWidth = 4;
        albedoCtx.strokeRect(-72, 24, 144, size - 48);
        // Crest shield silhouette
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
        // Title & vintage year abstract bars
        albedoCtx.fillStyle = inkPrimary;
        albedoCtx.fillRect(-50, size * 0.49, 100, 10);
        albedoCtx.fillStyle = inkMuted;
        albedoCtx.fillRect(-38, size * 0.61, 76, 5);
        albedoCtx.fillRect(-30, size * 0.69, 60, 5);
        albedoCtx.fillStyle = accentGold;
        albedoCtx.fillRect(-18, size * 0.78, 36, 4);
      }
      albedoCtx.restore();
    };

    const heroX = size * 0.8;
    drawHeroCrest(heroX);
    drawHeroCrest(heroX - size);

    // Subtle back-of-bottle info block centered around u=0.30
    const backX = size * 0.3;
    albedoCtx.fillStyle = inkMuted;
    for (let row = 0; row < 5; row += 1) {
      albedoCtx.fillRect(backX - 24, 72 + row * 18, 48 - (row % 2) * 10, 4);
    }
  } else if (preset.grainPattern === 'glass') {
    // Blown studio glass: ultra-smooth subtle vertical optical depth gradient + whisper-soft specular shimmer
    const grad = albedoCtx.createLinearGradient(0, 0, 0, size);
    grad.addColorStop(0, `rgb(${clampByte(baseR * 1.08)},${clampByte(baseG * 1.08)},${clampByte(baseB * 1.08)})`);
    grad.addColorStop(0.5, `rgb(${baseR},${baseG},${baseB})`);
    grad.addColorStop(1, `rgb(${clampByte(baseR * 0.82)},${clampByte(baseG * 0.82)},${clampByte(baseB * 0.82)})`);
    albedoCtx.fillStyle = grad;
    albedoCtx.fillRect(0, 0, size, size);
    // Neutral flat bump map for crisp liquid/glass speculars
    bumpCtx.fillStyle = 'rgb(128,128,128)';
    bumpCtx.fillRect(0, 0, size, size);
  } else if (preset.grainPattern === 'ceramic') {
    // Wheel-thrown kiln-glazed stoneware / porcelain with delicate horizontal lathe rings & warm glaze speckles
    for (let y = 0; y < size; y += 4) {
      const wave = Math.sin(y * 0.19) * 5 + (rng.nextFloat() - 0.5) * 4;
      albedoCtx.fillStyle =
        wave > 0 ? `rgba(255,252,246,${Math.min(0.06, wave * 0.01)})` : `rgba(30,24,18,${Math.min(0.06, -wave * 0.01)})`;
      albedoCtx.fillRect(0, y, size, 3);
      const bVal = clampByte(128 + wave * 2.2);
      bumpCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bumpCtx.fillRect(0, y, size, 3);
    }
    for (let i = 0; i < 240; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      albedoCtx.fillStyle = rng.nextBoolean(0.65) ? 'rgba(55,40,28,0.09)' : 'rgba(255,252,248,0.08)';
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rng.nextRange(0.7, 2.2), 0, Math.PI * 2);
      albedoCtx.fill();
    }
  } else if (preset.grainPattern === 'cork') {
    // Natural bark cork: warm tan granular matrix + dark elongated lenticel pores
    for (let i = 0; i < 650; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const w = rng.nextRange(2, 9);
      const h = rng.nextRange(1.5, 4);
      const dark = rng.nextBoolean(0.55);
      albedoCtx.fillStyle = dark ? 'rgba(64, 38, 18, 0.24)' : 'rgba(235, 205, 165, 0.16)';
      albedoCtx.fillRect(cx, cy, w, h);
      bumpCtx.fillStyle = dark ? 'rgba(56, 56, 56, 0.45)' : 'rgba(176, 176, 176, 0.25)';
      bumpCtx.fillRect(cx, cy, w, h);
    }
    for (let p = 0; p < 55; p += 1) {
      const px = rng.nextFloat() * size;
      const py = rng.nextFloat() * size;
      albedoCtx.fillStyle = 'rgba(42, 24, 10, 0.42)';
      albedoCtx.fillRect(px, py, rng.nextRange(4, 14), rng.nextRange(1.5, 3));
      bumpCtx.fillStyle = 'rgba(30, 30, 30, 0.72)';
      bumpCtx.fillRect(px, py, rng.nextRange(4, 14), rng.nextRange(1.5, 3));
    }
  } else {
    // Painted subtle eggshell micro-texture
    for (let i = 0; i < 180; i += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(2, 9);
      const light = rng.nextBoolean(0.5);
      albedoCtx.fillStyle = light ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)';
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      albedoCtx.fill();
    }
  }

  const isDisplayGlass = preset.grainPattern === 'display-glass';
  const isCleanGlassOrLabel = isDisplayGlass || preset.grainPattern === 'glass' || Boolean(spec.labelStyle);

  // Controlled edge wear & surface scratches
  if (!isCleanGlassOrLabel && spec.wear > 0.02) {
    const scratchCount = Math.round(spec.wear * 85);
    for (let s = 0; s < scratchCount; s += 1) {
      const x0 = rng.nextFloat() * size;
      const y0 = rng.nextFloat() * size;
      const len = rng.nextRange(8, 36);
      const angle = rng.nextFloat() * Math.PI * 2;
      const x1 = x0 + Math.cos(angle) * len;
      const y1 = y0 + Math.sin(angle) * len;

      albedoCtx.strokeStyle =
        preset.category === 'metal'
          ? `rgba(210, 218, 226, ${0.08 + spec.wear * 0.16})`
          : `rgba(215, 190, 158, ${0.09 + spec.wear * 0.2})`;
      albedoCtx.lineWidth = rng.nextRange(0.7, 1.5);
      albedoCtx.beginPath();
      albedoCtx.moveTo(x0, y0);
      albedoCtx.lineTo(x1, y1);
      albedoCtx.stroke();

      roughCtx.strokeStyle = `rgba(220, 220, 220, ${0.14 + spec.wear * 0.22})`;
      roughCtx.lineWidth = 1.6;
      roughCtx.beginPath();
      roughCtx.moveTo(x0, y0);
      roughCtx.lineTo(x1, y1);
      roughCtx.stroke();
    }
  }

  // Rust & oxidation patina overlay with soft feathered radial falloff (avoids hard roughness spots)
  if (!isCleanGlassOrLabel && spec.rust > 0.03) {
    const rustBlobs = Math.round(spec.rust * 75);
    for (let r = 0; r < rustBlobs; r += 1) {
      const cx = rng.nextFloat() * size;
      const cy = rng.nextFloat() * size;
      const rad = rng.nextRange(6, 24);
      const grad = albedoCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
      grad.addColorStop(0, `rgba(148, 66, 28, ${0.22 + spec.rust * 0.42})`);
      grad.addColorStop(0.6, `rgba(116, 52, 24, ${0.12 + spec.rust * 0.24})`);
      grad.addColorStop(1, 'rgba(116, 52, 24, 0)');
      albedoCtx.fillStyle = grad;
      albedoCtx.beginPath();
      albedoCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      albedoCtx.fill();

      const roughGrad = roughCtx.createRadialGradient(cx, cy, 1, cx, cy, rad);
      roughGrad.addColorStop(0, `rgba(235, 235, 235, ${0.22 + spec.rust * 0.35})`);
      roughGrad.addColorStop(1, 'rgba(235, 235, 235, 0)');
      roughCtx.fillStyle = roughGrad;
      roughCtx.beginPath();
      roughCtx.arc(cx, cy, rad, 0, Math.PI * 2);
      roughCtx.fill();

      const bumpGrad = bumpCtx.createRadialGradient(cx, cy, 1, cx, cy, rad * 0.8);
      bumpGrad.addColorStop(0, `rgba(82, 82, 82, ${0.16 + spec.rust * 0.24})`);
      bumpGrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
      bumpCtx.fillStyle = bumpGrad;
      bumpCtx.beginPath();
      bumpCtx.arc(cx, cy, rad * 0.8, 0, Math.PI * 2);
      bumpCtx.fill();
    }
  }

  const effectiveRepeat = spec.labelStyle ? 1 : spec.textureScale;

  if (style === 'retro-ps1') {
    if (!isCleanGlassOrLabel) {
      // Classic late-90s PS1 baked grime & edge darkening so 64x64 textures stay punchy without normal maps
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

      // Subtle baked border crevice AO along tile seams (iconic PSX texture-page feel)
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
      roughnessMap: configureTexture(ps1Rough, false, effectiveRepeat, 1, true, isDisplayGlass),
    };
  }

  return {
    albedoMap: configureTexture(albedoCanvas, true, effectiveRepeat, maxAnisotropy, false, isDisplayGlass),
    bumpMap: configureTexture(bumpCanvas, false, effectiveRepeat, maxAnisotropy, false, isDisplayGlass),
    roughnessMap: configureTexture(roughCanvas, false, effectiveRepeat, maxAnisotropy, false, isDisplayGlass),
  };
}
