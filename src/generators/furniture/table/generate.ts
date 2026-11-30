import { createComponentRng } from '../../../core/random/prng';
import {
  getMaterialPresetDescriptor,
  type AssetRecipe,
  type AssetResult,
  type Diagnostic,
  type PartMaterialSpec,
  type VectorTuple,
} from '../../../model/assets/contract';
import {
  TABLE_GENERATOR_ID,
  TABLE_GENERATOR_VERSION,
  type TableParameters,
} from '../../../model/families/furniture/table';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  buildExtrudedPanelMesh,
  buildHollowContourSkirtMesh,
} from '../../shared/panel';
import { buildTableBase } from './supports';

function resolveTabletopSupportPolygon(params: TableParameters): readonly VectorTuple[] {
  const halfW = params.widthMeters * 0.5;
  const halfD = params.depthMeters * 0.5;
  const y = params.heightMeters;

  if (params.topShape === 'round' || params.topShape === 'oval') {
    const pts: VectorTuple[] = [];
    const steps = 16;
    for (let i = 0; i < steps; i += 1) {
      const theta = (i / steps) * Math.PI * 2;
      pts.push([Math.cos(theta) * halfW, y, -Math.sin(theta) * halfD]);
    }
    return pts;
  }

  return [
    [-halfW, y, halfD],
    [halfW, y, halfD],
    [halfW, y, -halfD],
    [-halfW, y, -halfD],
  ];
}

export function generateTableAsset(
  recipe: AssetRecipe<TableParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<TableParameters> {
  const startTime = typeof performance !== 'undefined' ? performance.now() : 0;
  const p = recipe.parameters;
  const assembly = createAssemblyBuilder();

  // Independent sub-seeds per component so material/detail changes do not perturb structural topology.
  const topFinishRng = createComponentRng(
    recipe.seed,
    TABLE_GENERATOR_ID,
    TABLE_GENERATOR_VERSION,
    'top.finish',
  );
  const baseFinishRng = createComponentRng(
    recipe.seed,
    TABLE_GENERATOR_ID,
    TABLE_GENERATOR_VERSION,
    'base.finish',
  );
  const hardwareFinishRng = createComponentRng(
    recipe.seed,
    TABLE_GENERATOR_ID,
    TABLE_GENERATOR_VERSION,
    'hardware.finish',
  );

  const topMatPreset = getMaterialPresetDescriptor(p.topMaterial);
  const structureMatPreset = getMaterialPresetDescriptor(p.structureMaterial);
  const hardwareMatPreset = getMaterialPresetDescriptor(p.hardwareMaterial);

  const topMaterial: PartMaterialSpec = {
    preset: p.topMaterial,
    baseColor: p.topColor,
    roughness: p.topRoughness,
    metalness: topMatPreset.category === 'metal' ? topMatPreset.defaultMetalness : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust:
      p.topMaterial === 'metal-oxidized'
        ? Math.max(0.28, p.wearRatio * 0.8)
        : p.topMaterial === 'metal-iron' && p.wearRatio > 0.45
          ? (p.wearRatio - 0.45) * 0.4
          : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: topFinishRng.seedInt,
  };

  const structureMaterial: PartMaterialSpec = {
    preset: p.structureMaterial,
    baseColor: p.structureColor,
    roughness: p.structureRoughness,
    metalness:
      structureMatPreset.category === 'metal'
        ? Math.max(p.structureMetalness, structureMatPreset.defaultMetalness * 0.65)
        : p.structureMetalness,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust:
      p.structureMaterial === 'metal-oxidized'
        ? Math.max(0.25, p.wearRatio)
        : p.structureMaterial === 'metal-iron' && p.wearRatio > 0.45
          ? (p.wearRatio - 0.45) * 0.35
          : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: baseFinishRng.seedInt,
  };

  const hardwareMaterial: PartMaterialSpec = {
    preset: p.hardwareMaterial,
    baseColor: p.hardwareColor,
    roughness: hardwareMatPreset.defaultRoughness,
    metalness: hardwareMatPreset.defaultMetalness,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.7,
    rust: p.hardwareMaterial === 'metal-oxidized' ? Math.max(0.3, p.wearRatio) : p.wearRatio * 0.2,
    colorVariation: p.colorVariation * 0.4,
    finish: p.hardwareMaterial === 'metal-chrome' ? 'gloss' : 'satin',
    grainDirection: 'horizontal',
    tintSeed: hardwareFinishRng.seedInt,
  };

  const legHeightMeters = p.heightMeters - p.topThicknessMeters;

  // Primary tabletop generated via the shared Panel Engine + Bevel Engine.
  const tabletopMesh = buildExtrudedPanelMesh({
    widthMeters: p.widthMeters,
    depthMeters: p.depthMeters,
    thicknessMeters: p.topThicknessMeters,
    shape: p.topShape,
    cornerRadiusMeters: p.topShape === 'rounded-rectangle' ? p.cornerRadiusMeters : 0,
    bevelMeters: p.bevelMeters,
    lod: recipe.lod,
    style: recipe.style,
    yBottomMeters: legHeightMeters,
  });

  assembly.addPart({
    partId: 'tabletop',
    parentId: null,
    label: 'Tabletop Panel',
    materialSlot: 'top',
    material: topMaterial,
    mesh: tabletopMesh,
    pivot: [0, legHeightMeters, 0],
  });

  // Stamped sheet-metal rolled edge lip on metal folding bar tabletops (LOD0/1)
  if (p.baseStyle === 'folding-x' && topMatPreset.category === 'metal' && recipe.lod < 2) {
    const lipH = Math.min(0.02, Math.max(0.012, p.topThicknessMeters * 0.95));
    const lipMesh = buildHollowContourSkirtMesh({
      widthMeters: Math.max(0.1, p.widthMeters - p.bevelMeters * 0.6),
      depthMeters: Math.max(0.1, p.depthMeters - p.bevelMeters * 0.6),
      heightMeters: lipH,
      wallThicknessMeters: 0.008,
      shape: p.topShape,
      cornerRadiusMeters: p.topShape === 'rounded-rectangle' ? p.cornerRadiusMeters : 0,
      lod: recipe.lod,
      style: recipe.style,
      yBottomMeters: legHeightMeters - lipH,
    });
    assembly.addPart({
      partId: 'tabletop-stamped-lip',
      parentId: 'tabletop',
      label: 'Stamped Sheet-Metal Lip',
      materialSlot: 'top',
      material: topMaterial,
      mesh: lipMesh,
    });
  }

  // Brass or polished-chrome perimeter bezel trim on marble bistro and chrome diner tabletops (LOD0/1)
  const needsEdgeBezel =
    p.hasHardware &&
    recipe.lod < 2 &&
    (p.topMaterial === 'stone-marble' ||
      (p.topMaterial === 'plastic-molded' && p.hardwareMaterial === 'metal-chrome'));
  if (needsEdgeBezel) {
    const bezelHeight = Math.max(0.008, p.topThicknessMeters - p.bevelMeters * 1.1);
    const bezelMesh = buildHollowContourSkirtMesh({
      widthMeters: p.widthMeters + 0.004,
      depthMeters: p.depthMeters + 0.004,
      heightMeters: bezelHeight,
      wallThicknessMeters: 0.004,
      shape: p.topShape,
      cornerRadiusMeters: p.topShape === 'rounded-rectangle' ? p.cornerRadiusMeters + 0.002 : 0,
      lod: recipe.lod,
      style: recipe.style,
      yBottomMeters: legHeightMeters + (p.topThicknessMeters - bezelHeight) * 0.5,
    });
    assembly.addPart({
      partId: 'tabletop-bezel-trim',
      parentId: 'tabletop',
      label: 'Metallic Tabletop Edge Trim',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: bezelMesh,
    });
  }

  // Modular base structure attached to the tabletop underside socket.
  buildTableBase({
    assembly,
    params: p,
    lod: recipe.lod,
    style: recipe.style,
    seed: recipe.seed,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  });

  // Semantic sockets & support surfaces per docs/props/specs/table.md.
  assembly.addConnector({
    id: 'ground-center',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'ground', 'interior'],
  });

  assembly.addConnector({
    id: 'underside-center',
    type: 'socket',
    position: [0, legHeightMeters, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['table-base', p.baseStyle],
  });

  assembly.addConnector({
    id: 'tabletop-center',
    type: 'surface',
    position: [0, p.heightMeters, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['prop-placement', 'tabletop', 'surface-item'],
  });

  assembly.addSupportSurface({
    id: 'tabletop',
    polygon: resolveTabletopSupportPolygon(p),
    normal: [0, 1, 0],
    elevationMeters: p.heightMeters,
  });

  const endTime = typeof performance !== 'undefined' ? performance.now() : 0;
  const elapsedMs = Math.max(0.01, Math.round((endTime - startTime) * 100) / 100);

  return assembly.build(recipe, extraDiagnostics, elapsedMs);
}
