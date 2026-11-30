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
): THREE.CanvasTexture {
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeat, repeat);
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

  // Controlled edge wear & surface scratches
  if (spec.wear > 0.02) {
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
  if (spec.rust > 0.03) {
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

  if (style === 'retro-ps1') {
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

    const ps1Size = 64;
    const ps1Albedo = downsampleCanvasToPs1(albedoCanvas, ps1Size, true);
    const ps1Bump = downsampleCanvasToPs1(bumpCanvas, ps1Size, false);
    const ps1Rough = downsampleCanvasToPs1(roughCanvas, ps1Size, false);
    return {
      albedoMap: configureTexture(ps1Albedo, true, spec.textureScale, 1, true),
      bumpMap: configureTexture(ps1Bump, false, spec.textureScale, 1, true),
      roughnessMap: configureTexture(ps1Rough, false, spec.textureScale, 1, true),
    };
  }

  return {
    albedoMap: configureTexture(albedoCanvas, true, spec.textureScale, maxAnisotropy),
    bumpMap: configureTexture(bumpCanvas, false, spec.textureScale, maxAnisotropy),
    roughnessMap: configureTexture(roughCanvas, false, spec.textureScale, maxAnisotropy),
  };
}
