import * as THREE from 'three';
import {
  getMaterialPresetDescriptor,
  getStyleDescriptor,
  type ArtisticStyleId,
  type PartMaterialSpec,
} from '../../model/assets/contract';
import {
  buildProceduralTextureSet,
  type ProceduralTextureSet,
} from './procedural-textures';
import {
  createPs1ShaderMaterial,
  createPs1SharedUniforms,
  syncPs1SharedUniforms,
  type Ps1EnvironmentState,
} from './ps1-material';

export interface MaterialLibrary {
  getMaterial(
    spec: PartMaterialSpec,
    style: ArtisticStyleId,
    wireframe: boolean,
    isHighlighted: boolean,
  ): THREE.Material;
  setPs1Environment(env: Ps1EnvironmentState): void;
  getCachedCount(): { readonly materials: number; readonly textureSets: number };
  dispose(): void;
}

const MAX_CACHE_SIZE = 96;

function disposeTextureSet(set: ProceduralTextureSet): void {
  set.albedoMap.dispose();
  set.bumpMap.dispose();
  set.normalMap?.dispose();
  set.roughnessMap.dispose();
}

function buildFabricSheenColor(hex: string): THREE.Color {
  const base = new THREE.Color(hex);
  const white = new THREE.Color(0xffffff);
  return base.lerp(white, 0.36);
}

export function createMaterialLibrary(maxAnisotropy: number): MaterialLibrary {
  const textureCache = new Map<string, ProceduralTextureSet>();
  const materialCache = new Map<string, THREE.Material>();
  const ps1SharedUniforms = createPs1SharedUniforms();

  const buildTextureKey = (spec: PartMaterialSpec, style: ArtisticStyleId): string =>
    [
      spec.preset,
      spec.baseColor,
      Math.round(spec.roughness * 50),
      Math.round(spec.textureScale * 20),
      Math.round(spec.wear * 40),
      Math.round(spec.rust * 40),
      Math.round(spec.colorVariation * 40),
      spec.grainDirection,
      spec.tintSeed,
      spec.screenPattern ?? '',
      spec.surfaceDetail ?? '',
      spec.labelStyle ?? '',
      Math.round((spec.emissiveIntensity ?? 0) * 20),
      Math.round((spec.opacity ?? 1) * 50),
      style,
    ].join('|');

  const getTextureSet = (spec: PartMaterialSpec, style: ArtisticStyleId): ProceduralTextureSet => {
    const key = buildTextureKey(spec, style);
    const existing = textureCache.get(key);
    if (existing) {
      return existing;
    }

    if (textureCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = textureCache.keys().next().value;
      if (oldestKey !== undefined) {
        const old = textureCache.get(oldestKey);
        if (old) {
          disposeTextureSet(old);
        }
        textureCache.delete(oldestKey);
      }
    }

    const built = buildProceduralTextureSet(spec, style, maxAnisotropy);
    textureCache.set(key, built);
    return built;
  };

  return {
    getMaterial(
      spec: PartMaterialSpec,
      style: ArtisticStyleId,
      wireframe: boolean,
      isHighlighted: boolean,
    ): THREE.Material {
      const matKey = [
        buildTextureKey(spec, style),
        `m:${Math.round(spec.metalness * 50)}`,
        `f:${spec.finish}`,
        `cc:${spec.clearcoat !== undefined ? Math.round(spec.clearcoat * 50) : -1}`,
        `ccr:${spec.clearcoatRoughness !== undefined ? Math.round(spec.clearcoatRoughness * 50) : -1}`,
        `bf:${spec.bumpScaleFactor !== undefined ? Math.round(spec.bumpScaleFactor * 50) : -1}`,
        `env:${spec.envMapIntensity !== undefined ? Math.round(spec.envMapIntensity * 50) : -1}`,
        `w:${wireframe ? 1 : 0}`,
        `h:${isHighlighted ? 1 : 0}`,
      ].join('|');
      const cached = materialCache.get(matKey);
      if (cached) {
        return cached;
      }

      if (materialCache.size >= MAX_CACHE_SIZE) {
        const oldestKey = materialCache.keys().next().value;
        if (oldestKey !== undefined) {
          materialCache.get(oldestKey)?.dispose();
          materialCache.delete(oldestKey);
        }
      }

      const textures = getTextureSet(spec, style);

      if (style === 'retro-ps1') {
        const ps1Material = createPs1ShaderMaterial(
          spec,
          textures.albedoMap,
          ps1SharedUniforms,
          wireframe,
          isHighlighted,
        );
        materialCache.set(matKey, ps1Material);
        return ps1Material;
      }

      const styleDesc = getStyleDescriptor(style);

      const finishRoughDelta =
        spec.finish === 'gloss'
          ? -0.22
          : spec.finish === 'satin'
            ? -0.06
            : spec.finish === 'raw'
              ? 0.1
              : 0.02;
      const effectiveRoughness = Math.max(
        0.08,
        Math.min(0.98, spec.roughness + styleDesc.roughnessBias + finishRoughDelta),
      );
      const isPolymerOrStone = spec.preset === 'plastic-molded' || spec.preset === 'stone-marble';
      const isDisplayGlass = spec.preset === 'display-glass';
      const isClearGlass = spec.preset === 'glass-clear';
      const isCeramic = spec.preset === 'ceramic-glazed';
      const isCork = spec.preset === 'cork-natural';
      const isFabric = spec.preset === 'fabric-woven';
      const isLeather = spec.preset === 'leather-grain';
      const presetDesc = getMaterialPresetDescriptor(spec.preset);
      const isBrushedMetal = presetDesc.grainPattern === 'brushed-metal';
      const opacity = spec.opacity !== undefined ? Math.max(0.08, Math.min(1, spec.opacity)) : 1;
      const isTranslucent = opacity < 0.99;

      const defaultClearcoat = isClearGlass
        ? 1.0
        : isDisplayGlass
          ? 0.85
          : isCeramic
            ? spec.finish === 'matte'
              ? 0.15
              : 0.84
            : isFabric || isCork
              ? 0.0
              : spec.finish === 'gloss'
                ? 0.74
                : spec.finish === 'satin'
                  ? isPolymerOrStone
                    ? 0.36
                    : isLeather
                      ? 0.12
                      : 0.2
                  : isPolymerOrStone
                    ? 0.12
                    : 0.0;
      const clearcoat =
        spec.clearcoat !== undefined
          ? Math.max(0, Math.min(1, spec.clearcoat))
          : defaultClearcoat;

      // Tangent-space normal map scale calibrated per material & artistic style
      const styleNormalBase =
        style === 'cartoon-cozy' ? 0.24 : style === 'stylized-hq' ? 0.42 : 0.56;
      const defaultReliefFactor =
        isDisplayGlass || isClearGlass
          ? 0.0
          : spec.surfaceDetail === 'perforated-drum'
            ? 1.15
            : spec.surfaceDetail === 'rubber-gasket'
              ? 0.68
              : spec.labelStyle
                ? 0.16
                : isCork
                  ? 1.0
                  : isFabric
                    ? 0.92
                    : isLeather
                      ? 0.72
                      : isCeramic
                        ? 0.24
                        : spec.preset === 'plastic-molded'
                          ? 0.24
                          : spec.preset === 'stone-marble'
                            ? 0.18
                            : isBrushedMetal
                              ? 0.32
                              : presetDesc.grainPattern === 'forged-metal'
                                ? 0.38
                                : 0.52;
      const effectiveNormalStrength =
        textures.normalMap && !isDisplayGlass && !isClearGlass
          ? styleNormalBase * (spec.bumpScaleFactor ?? defaultReliefFactor)
          : 0;

      const defaultClearcoatRoughness = isClearGlass
        ? 0.04
        : isDisplayGlass
          ? 0.08
          : isCeramic
            ? 0.11
            : spec.preset === 'stone-marble'
              ? 0.14
              : isLeather
                ? 0.48
                : 0.22;
      const clearcoatRoughness =
        spec.clearcoatRoughness !== undefined
          ? Math.max(0.02, Math.min(1, spec.clearcoatRoughness))
          : defaultClearcoatRoughness;

      const defaultEnvIntensity = isClearGlass
        ? 1.48
        : isBrushedMetal
          ? 1.14
          : isFabric
            ? 0.78
            : 1.02;
      const styleEnvScale = style === 'cartoon-cozy' ? 0.74 : 1.0;
      const envMapIntensity =
        (spec.envMapIntensity ?? defaultEnvIntensity) * (isClearGlass ? 1.0 : styleEnvScale);

      const selfGlow = (spec.emissiveIntensity ?? 0) > 0;
      const brushedAnisotropy =
        isBrushedMetal && style !== 'cartoon-cozy' && spec.metalness >= 0.55
          ? spec.preset === 'metal-chrome'
            ? 0.28
            : 0.52
          : 0;

      const targetRoughness = isClearGlass
        ? Math.max(0.04, Math.min(0.45, spec.roughness))
        : isDisplayGlass
          ? Math.max(0.08, Math.min(0.45, spec.roughness))
          : isCork
            ? Math.max(0.78, effectiveRoughness)
            : isFabric
              ? Math.max(0.76, effectiveRoughness)
              : isLeather
                ? Math.max(0.54, effectiveRoughness)
                : effectiveRoughness;
      // Compensate for the 0.88 neutral center of roughnessMap so final roughness matches targetRoughness
      const calibratedRoughness = Math.max(0.04, Math.min(1.0, targetRoughness / 0.88));

      // Always keep material.color white when an albedo map is attached so textures are not double-darkened.
      const material = new THREE.MeshPhysicalMaterial({
        color: 0xffffff,
        map: textures.albedoMap,
        normalMap: effectiveNormalStrength > 0 ? textures.normalMap : null,
        normalScale: new THREE.Vector2(effectiveNormalStrength, effectiveNormalStrength),
        bumpMap: null,
        bumpScale: 0,
        roughnessMap: textures.roughnessMap,
        roughness: calibratedRoughness,
        metalness:
          isFabric || isLeather || isDisplayGlass || isClearGlass || isCeramic || isCork
            ? 0
            : Math.max(0, Math.min(1, spec.metalness)),
        clearcoat,
        clearcoatRoughness,
        anisotropy: brushedAnisotropy,
        anisotropyRotation: spec.grainDirection === 'horizontal' ? 0 : Math.PI * 0.5,
        ior: isClearGlass ? 1.52 : 1.48,
        reflectivity: isClearGlass ? 0.96 : 0.52,
        transparent: isTranslucent,
        opacity,
        depthWrite: !isTranslucent,
        side: isClearGlass ? THREE.DoubleSide : THREE.FrontSide,
        sheen: isFabric ? 0.48 : 0,
        sheenRoughness: isFabric ? 0.72 : 1,
        sheenColor: isFabric ? buildFabricSheenColor(spec.baseColor) : new THREE.Color(0x000000),
        envMapIntensity,
        wireframe,
        emissive: isHighlighted
          ? new THREE.Color(0xd97706)
          : selfGlow
            ? new THREE.Color(0xffffff)
            : new THREE.Color(0x000000),
        emissiveMap: !isHighlighted && selfGlow ? textures.albedoMap : null,
        emissiveIntensity: isHighlighted
          ? 0.28
          : selfGlow
            ? (spec.emissiveIntensity ?? 0.65)
            : 0,
      });

      materialCache.set(matKey, material);
      return material;
    },

    setPs1Environment(env: Ps1EnvironmentState): void {
      syncPs1SharedUniforms(ps1SharedUniforms, env);
    },

    getCachedCount() {
      return {
        materials: materialCache.size,
        textureSets: textureCache.size,
      };
    },

    dispose(): void {
      for (const mat of materialCache.values()) {
        mat.dispose();
      }
      materialCache.clear();
      for (const tex of textureCache.values()) {
        disposeTextureSet(tex);
      }
      textureCache.clear();
    },
  };
}
