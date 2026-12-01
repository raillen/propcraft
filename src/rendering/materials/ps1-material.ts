import * as THREE from 'three';
import type { PartMaterialSpec } from '../../model/assets/contract';

export interface Ps1EnvironmentState {
  readonly fogColor: THREE.Color;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly isLight: boolean;
}

export interface Ps1SharedUniforms {
  readonly uFogColor: { value: THREE.Color };
  readonly uFogNear: { value: number };
  readonly uFogFar: { value: number };
  readonly uSnapResolution: { value: THREE.Vector2 };
  readonly uAmbientTop: { value: THREE.Color };
  readonly uAmbientBottom: { value: THREE.Color };
  readonly uKeyIntensity: { value: number };
  readonly uAffineStrength: { value: number };
}

export function createPs1SharedUniforms(): Ps1SharedUniforms {
  return {
    uFogColor: { value: new THREE.Color('#edf2f7') },
    uFogNear: { value: 9.0 },
    uFogFar: { value: 24.0 },
    // Classic PlayStation 1 GTE fixed-point clip-space grid (~320x240 half-NDC precision).
    uSnapResolution: { value: new THREE.Vector2(170, 128) },
    uAmbientTop: { value: new THREE.Color('#e6eef8') },
    uAmbientBottom: { value: new THREE.Color('#707b8c') },
    uKeyIntensity: { value: 1.08 },
    uAffineStrength: { value: 0.84 },
  };
}

export function syncPs1SharedUniforms(
  shared: Ps1SharedUniforms,
  env: Ps1EnvironmentState,
): void {
  shared.uFogColor.value.copy(env.fogColor);
  shared.uFogNear.value = env.fogNear;
  shared.uFogFar.value = env.fogFar;
  if (env.isLight) {
    shared.uAmbientTop.value.set('#eef4fc');
    shared.uAmbientBottom.value.set('#8492a6');
    shared.uKeyIntensity.value = 1.06;
  } else {
    shared.uAmbientTop.value.set('#d2e0f5');
    shared.uAmbientBottom.value.set('#4c5870');
    shared.uKeyIntensity.value = 1.22;
  }
}

const PS1_VERTEX_SHADER = /* glsl */ `
uniform vec2 uSnapResolution;
uniform vec2 uUvRepeat;
uniform vec3 uAmbientTop;
uniform vec3 uAmbientBottom;
uniform float uKeyIntensity;
uniform float uMetalness;
uniform float uRoughness;

varying vec2 vAffineUv;
varying vec2 vPerspUv;
varying float vClipW;
varying vec3 vGouraudLight;
varying vec3 vGouraudSpec;
varying float vFogDepth;

void main() {
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vec4 clipPos = projectionMatrix * mvPosition;

  // Sony PS1 GTE fixed-point screen-space vertex snapping (signature geometric wobble)
  vec4 snapped = clipPos;
  if (abs(snapped.w) > 0.0001) {
    vec2 ndc = snapped.xy / snapped.w;
    ndc = floor(ndc * uSnapResolution + 0.5) / uSnapResolution;
    snapped.xy = ndc * snapped.w;
  }
  gl_Position = snapped;

  // True affine UV pre-multiplication (cancels WebGL perspective-correct interpolation)
  vec2 tiledUv = uv * uUvRepeat;
  float safeW = max(snapped.w, 0.08);
  vAffineUv = tiledUv * safeW;
  vPerspUv = tiledUv;
  vClipW = safeW;
  vFogDepth = -mvPosition.z;

  // Per-vertex Gouraud shading (interpolated linearly across triangle faces like PSX GPU)
  vec3 worldNormal = normalize(mat3(modelMatrix) * normal);
  vec3 worldPos = (modelMatrix * vec4(position, 1.0)).xyz;
  vec3 viewDir = normalize(cameraPosition - worldPos);

  vec3 keyDir = normalize(vec3(3.4, 5.2, 3.6));
  vec3 rimDir = normalize(vec3(-3.2, 2.6, -3.4));

  // Half-Lambert wrapped diffuse preserves chunky PS1 texture legibility in shadow areas
  float keyDot = max(dot(worldNormal, keyDir), 0.0);
  float keyWrap = 0.24 + 0.76 * keyDot;
  float rimDot = max(dot(worldNormal, rimDir), 0.0);

  vec3 hemi = mix(uAmbientBottom, uAmbientTop, clamp(worldNormal.y * 0.5 + 0.5, 0.0, 1.0));
  vec3 keyContrib = vec3(1.0, 0.96, 0.89) * keyWrap * uKeyIntensity * 0.72;
  vec3 rimContrib = vec3(0.76, 0.85, 1.0) * rimDot * 0.38;

  // Metallic props darken diffuse slightly and boost crisp per-vertex Gouraud specular highlights
  float diffuseScale = mix(1.0, 0.74, uMetalness);
  vGouraudLight = (hemi * 0.54 + keyContrib + rimContrib) * diffuseScale;

  vec3 halfVec = normalize(keyDir + viewDir);
  float shininess = mix(6.0, 26.0, clamp(1.0 - uRoughness, 0.0, 1.0));
  float specPow = pow(max(dot(worldNormal, halfVec), 0.0), shininess);
  float specWeight = mix(0.08, 0.72, uMetalness) * mix(0.25, 1.0, clamp(1.0 - uRoughness, 0.0, 1.0));
  vGouraudSpec = vec3(1.0, 0.97, 0.92) * specPow * specWeight * uKeyIntensity;
}
`;

const PS1_FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uMap;
uniform vec3 uFogColor;
uniform float uFogNear;
uniform float uFogFar;
uniform float uAffineStrength;
uniform vec3 uEmissiveColor;
uniform float uEmissiveIntensity;
uniform float uSelfLit;
uniform float uOpacity;

varying vec2 vAffineUv;
varying vec2 vPerspUv;
varying float vClipW;
varying vec3 vGouraudLight;
varying vec3 vGouraudSpec;
varying float vFogDepth;

// Exact Sony PS1 GPU 4x4 ordered dithering matrix (nocash PSX-SPX spec: values in [-4, +3])
float getPs1DitherOffset(vec2 fragCoord) {
  int x = int(mod(floor(fragCoord.x), 4.0));
  int y = int(mod(floor(fragCoord.y), 4.0));
  int idx = y * 4 + x;
  if (idx == 0) return -4.0;
  if (idx == 1) return 0.0;
  if (idx == 2) return -3.0;
  if (idx == 3) return 1.0;
  if (idx == 4) return 2.0;
  if (idx == 5) return -2.0;
  if (idx == 6) return 3.0;
  if (idx == 7) return -1.0;
  if (idx == 8) return -3.0;
  if (idx == 9) return 1.0;
  if (idx == 10) return -4.0;
  if (idx == 11) return 0.0;
  if (idx == 12) return 3.0;
  if (idx == 13) return -1.0;
  if (idx == 14) return 2.0;
  return -2.0;
}

void main() {
  // Affine texture coordinate reconstruction with subtle near-plane safety blend
  vec2 affineUv = vAffineUv / max(vClipW, 0.001);
  vec2 sampledUv = mix(vPerspUv, affineUv, uAffineStrength);

  vec4 texel = texture2D(uMap, sampledUv);

  // Combine Gouraud vertex illumination + self-lit screen glow + metallic specular + part selection highlight
  vec3 effectiveLight = mix(vGouraudLight, vec3(1.15), uSelfLit);
  vec3 litLinear = texel.rgb * effectiveLight + vGouraudSpec + uEmissiveColor * uEmissiveIntensity;

  // Classic PlayStation 1 depth-cueing fog toward studio backdrop
  float fogFactor = smoothstep(uFogNear, uFogFar, vFogDepth);
  vec3 foggedLinear = mix(litLinear, uFogColor, fogFactor);

  // Convert linear to display sRGB before hardware RGB555 framebuffer quantization & 4x4 dithering
  vec3 srgb = pow(clamp(foggedLinear, 0.0, 1.0), vec3(1.0 / 2.2));
  float dither = getPs1DitherOffset(gl_FragCoord.xy);
  vec3 dithered8 = clamp(srgb * 255.0 + vec3(dither), 0.0, 255.0);
  vec3 rgb555 = floor(dithered8 / 8.0) / 31.0;

  gl_FragColor = vec4(rgb555, uOpacity);
}
`;

export function createPs1ShaderMaterial(
  spec: PartMaterialSpec,
  albedoMap: THREE.CanvasTexture,
  sharedUniforms: Ps1SharedUniforms,
  wireframe: boolean,
  isHighlighted: boolean,
): THREE.ShaderMaterial {
  const isFabric = spec.preset === 'fabric-woven';
  const isLeather = spec.preset === 'leather-grain';
  const effectiveMetalness = isFabric || isLeather ? 0 : Math.max(0, Math.min(1, spec.metalness));
  const effectiveRoughness = Math.max(0.12, Math.min(0.98, spec.roughness + 0.16));

  const opacity = spec.opacity !== undefined ? Math.max(0.12, Math.min(1, spec.opacity)) : 1;
  const isTranslucent = opacity < 0.99;

  return new THREE.ShaderMaterial({
    vertexShader: PS1_VERTEX_SHADER,
    fragmentShader: PS1_FRAGMENT_SHADER,
    uniforms: {
      uMap: { value: albedoMap },
      uUvRepeat: {
        value: new THREE.Vector2(
          spec.preset === 'display-glass' || spec.labelStyle ? 1 : spec.textureScale,
          spec.preset === 'display-glass' || spec.labelStyle ? 1 : spec.textureScale,
        ),
      },
      uMetalness: { value: effectiveMetalness },
      uRoughness: { value: effectiveRoughness },
      uEmissiveColor: {
        value: isHighlighted ? new THREE.Color(0xd97706) : new THREE.Color(0x000000),
      },
      uEmissiveIntensity: { value: isHighlighted ? 0.36 : 0.0 },
      uSelfLit: {
        value: (spec.emissiveIntensity ?? 0) > 0 ? Math.min(1, spec.emissiveIntensity ?? 0) : 0.0,
      },
      uOpacity: { value: opacity },
      uFogColor: sharedUniforms.uFogColor,
      uFogNear: sharedUniforms.uFogNear,
      uFogFar: sharedUniforms.uFogFar,
      uSnapResolution: sharedUniforms.uSnapResolution,
      uAmbientTop: sharedUniforms.uAmbientTop,
      uAmbientBottom: sharedUniforms.uAmbientBottom,
      uKeyIntensity: sharedUniforms.uKeyIntensity,
      uAffineStrength: sharedUniforms.uAffineStrength,
    },
    transparent: isTranslucent,
    depthWrite: !isTranslucent,
    wireframe,
    toneMapped: false,
  });
}
