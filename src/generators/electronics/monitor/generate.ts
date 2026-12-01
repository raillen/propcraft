import {
  computeMeshBounds,
  degreesToRadians,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
} from '../../../model/assets/contract';
import {
  computeMonitorDisplayDimensions,
  isCrtMonitorType,
  type MonitorParameters,
} from '../../../model/families/electronics/monitor';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  buildCrtDisplayHead,
  buildCurvedDisplayHead,
  buildFlatDisplayHead,
  type DisplayHeadGeometry,
} from './screen-geometry';
import { buildMonitorStandGeometry } from './stand-geometry';

function rotateAroundXAnchor(
  mesh: MeshData,
  angleRad: number,
  pivotY: number,
  pivotZ: number,
): MeshData {
  if (Math.abs(angleRad) < 1e-5) {
    return mesh;
  }
  const shifted = translateMesh(mesh, 0, -pivotY, -pivotZ);
  const rotated = rotateMeshEulerXYZ(shifted, angleRad, 0, 0);
  return translateMesh(rotated, 0, pivotY, pivotZ);
}

function resolveScreenBaseColor(p: MonitorParameters): string {
  switch (p.screenState) {
    case 'phosphor-green':
      return '#22e064';
    case 'phosphor-amber':
      return '#f5a028';
    case 'retro-radar':
      return '#2ee098';
    case 'broadcast-bars':
      return '#c4cbd4';
    case 'generic-ui':
      return '#2b4464';
    case 'solid-color':
      return p.screenColor;
    case 'off':
    default:
      return p.screenColor || '#141a22';
  }
}

function resolveScreenEmissive(p: MonitorParameters): number {
  switch (p.screenState) {
    case 'off':
      return 0;
    case 'phosphor-green':
    case 'phosphor-amber':
    case 'retro-radar':
      return 0.78;
    case 'broadcast-bars':
      return 0.56;
    case 'generic-ui':
      return 0.48;
    case 'solid-color':
      return 0.32;
    default:
      return 0;
  }
}

function createMonitorMaterials(
  recipe: AssetRecipe<MonitorParameters>,
): {
  readonly body: PartMaterialSpec;
  readonly bezel: PartMaterialSpec;
  readonly display: PartMaterialSpec;
  readonly stand: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const isCrt = isCrtMonitorType(p.displayType);

  const isMetalBody =
    p.bodyMaterial.startsWith('metal-') || p.bodyMaterial === 'fantasy-ornate';
  const isMetalBezel =
    p.bezelMaterial.startsWith('metal-') || p.bezelMaterial === 'fantasy-ornate';
  const isMetalStand =
    p.standMaterial.startsWith('metal-') || p.standMaterial === 'fantasy-ornate';

  const body: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyRoughness,
    metalness: isMetalBody ? (p.bodyMaterial === 'metal-steel' ? 0.78 : 0.45) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial === 'metal-oxidized' ? Math.min(0.6, p.wearRatio * 0.85) : p.wearRatio * 0.12,
    colorVariation: 0.04,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.body'),
  };

  const bezel: PartMaterialSpec = {
    preset: p.bezelMaterial,
    baseColor: p.bezelColor,
    roughness: Math.min(0.88, p.bodyRoughness + 0.04),
    metalness: isMetalBezel ? 0.52 : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.7,
    rust: 0,
    colorVariation: 0.02,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.bezel'),
  };

  const display: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: resolveScreenBaseColor(p),
    roughness: isCrt ? 0.1 : 0.2,
    metalness: 0.04,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0,
    finish: 'gloss',
    grainDirection: 'horizontal',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.display'),
    screenPattern: p.screenState,
    emissiveIntensity: resolveScreenEmissive(p),
  };

  const stand: PartMaterialSpec = {
    preset: p.standMaterial,
    baseColor: p.standColor,
    roughness: Math.max(0.14, p.bodyRoughness - (isMetalStand ? 0.14 : 0)),
    metalness: isMetalStand ? p.standMetalness : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.55,
    rust: p.standMaterial === 'metal-oxidized' ? p.wearRatio * 0.45 : 0,
    colorVariation: 0.02,
    finish: isMetalStand && p.standMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'vertical',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.stand'),
  };

  const accent: PartMaterialSpec = {
    preset: p.standMaterial === 'plastic-molded' ? 'metal-iron' : p.standMaterial,
    baseColor: p.displayType === 'broadcast-pvm' ? '#c8d0d8' : p.standColor,
    roughness: 0.28,
    metalness: p.displayType === 'crt' ? 0.15 : 0.82,
    textureScale: 1.0,
    wear: p.wearRatio * 0.4,
    rust: 0,
    colorVariation: 0,
    finish: 'satin',
    grainDirection: 'horizontal',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.accent'),
  };

  return { body, bezel, display, stand, accent };
}

export function generateMonitorAsset(
  recipe: AssetRecipe<MonitorParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<MonitorParameters> {
  const startTime = performance.now();
  const p = recipe.parameters;
  const { lod, style } = recipe;

  const dims = computeMonitorDisplayDimensions(
    p.diagonalInches,
    p.aspectRatio,
    p.orientation,
  );
  const isCrt = isCrtMonitorType(p.displayType);

  let head: DisplayHeadGeometry;
  if (p.displayType === 'curved') {
    head = buildCurvedDisplayHead(p, dims.screenWidthMeters, dims.screenHeightMeters, lod, style);
  } else if (isCrt) {
    head = buildCrtDisplayHead(p, dims.screenWidthMeters, dims.screenHeightMeters, lod, style);
  } else {
    head = buildFlatDisplayHead(p, dims.screenWidthMeters, dims.screenHeightMeters, lod, style);
  }

  // Compute safe display elevation so even at extreme tilt angles (-10..+20°),
  // the bottom bezel stays strictly clear of the desk plane (Y >= 0.008 m) when on a desk stand.
  const tiltRad = -degreesToRadians(p.tiltDegrees);
  const tiltDrop =
    Math.abs(Math.sin(tiltRad)) * (head.outerHeight * 0.5 + (isCrt ? p.bodyDepthMeters * 0.35 : 0.02));
  const requestedClearance = p.standStyle === 'wall' ? 0.05 : p.standHeightMeters;
  const effectiveClearance =
    p.standStyle === 'wall'
      ? head.outerHeight * 0.5
      : Math.max(requestedClearance, tiltDrop + 0.018);
  const headCenterY =
    p.standStyle === 'wall'
      ? head.outerHeight * 0.5
      : effectiveClearance + head.outerHeight * 0.5;

  const stand = buildMonitorStandGeometry({
    params: p,
    outerWidth: head.outerWidth,
    outerHeight: head.outerHeight,
    rearMountZ: head.rearMountZ,
    headCenterY,
    lod,
    style,
  });

  // Translate display head to headCenterY and apply tilt rotation around the rear hinge pivot
  const placeHeadMesh = (raw: MeshData): MeshData => {
    const lifted = translateMesh(raw, 0, headCenterY, 0);
    return rotateAroundXAnchor(lifted, tiltRad, stand.hingePivot[1], stand.hingePivot[2]);
  };

  let bodyMesh = placeHeadMesh(head.bodyMesh);
  let bezelMesh = placeHeadMesh(head.bezelMesh);
  let screenMesh = placeHeadMesh(head.screenMesh);
  let accentMesh = head.accentMesh ? placeHeadMesh(head.accentMesh) : null;
  const standMesh = stand.standMesh;

  // Guarantee zero floor penetration under any extreme tilt on desk stands
  if (p.standStyle !== 'wall') {
    const headBounds = computeMeshBounds(bezelMesh);
    const bodyBounds = computeMeshBounds(bodyMesh);
    const minHeadY = Math.min(headBounds.min[1], bodyBounds.min[1]);
    if (minHeadY < 0.006) {
      const liftDelta = 0.008 - minHeadY;
      bodyMesh = translateMesh(bodyMesh, 0, liftDelta, 0);
      bezelMesh = translateMesh(bezelMesh, 0, liftDelta, 0);
      screenMesh = translateMesh(screenMesh, 0, liftDelta, 0);
      if (accentMesh) {
        accentMesh = translateMesh(accentMesh, 0, liftDelta, 0);
      }
    }
  }

  const materials = createMonitorMaterials(recipe);
  const assembly = createAssemblyBuilder();

  assembly.addPart({
    partId: 'monitor.chassis',
    parentId: null,
    label: 'Monitor Chassis',
    materialSlot: 'body',
    material: materials.body,
    mesh: bodyMesh,
  });
  assembly.addPart({
    partId: 'monitor.bezel',
    parentId: 'monitor.chassis',
    label: 'Front Bezel',
    materialSlot: 'bezel',
    material: materials.bezel,
    mesh: bezelMesh,
  });
  assembly.addPart({
    partId: 'monitor.display',
    parentId: 'monitor.chassis',
    label: 'Display Screen',
    materialSlot: 'display',
    material: materials.display,
    mesh: screenMesh,
  });
  assembly.addPart({
    partId: 'monitor.stand',
    parentId: null,
    label: p.standStyle === 'wall' ? 'Wall VESA Bracket' : 'Monitor Stand',
    materialSlot: 'stand',
    material: materials.stand,
    mesh: standMesh,
  });

  if (accentMesh) {
    assembly.addPart({
      partId: 'monitor.controls',
      parentId: 'monitor.chassis',
      label: 'Controls & Trim',
      materialSlot: 'stand',
      material: materials.accent,
      mesh: accentMesh,
    });
  }

  assembly.addConnector({
    id: 'stand-mount',
    type: 'socket',
    position: stand.hingePivot,
    rotation: [tiltRad, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['monitor-stand', 'vesa-arm'],
    radiusMeters: 0.05,
  });
  assembly.addConnector({
    id: 'vesa-conceptual',
    type: 'socket',
    position: [0, headCenterY, head.rearMountZ],
    rotation: [tiltRad, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['vesa-100', 'monitor-arm', 'wall-mount'],
    radiusMeters: 0.05,
  });
  assembly.addConnector({
    id: 'screen-front',
    type: 'surface',
    position: [0, headCenterY, head.frontScreenZ],
    rotation: [tiltRad, 0, 0],
    normal: [0, Math.sin(degreesToRadians(p.tiltDegrees)), Math.cos(degreesToRadians(p.tiltDegrees))],
    compatibleTags: ['screen-view', 'decal-target'],
  });

  if (stand.wallBackZ !== null) {
    assembly.addConnector({
      id: 'wall-back',
      type: 'surface',
      position: [0, headCenterY, stand.wallBackZ],
      rotation: [0, 0, 0],
      normal: [0, 0, -1],
      compatibleTags: ['wall-surface', 'interior-wall'],
    });
  }

  if (stand.baseFootprint.length >= 3) {
    assembly.addSupportSurface({
      id: 'desk-footprint',
      polygon: stand.baseFootprint,
      normal: [0, -1, 0],
      elevationMeters: 0,
    });
  }

  for (const pt of stand.groundContacts) {
    assembly.addGroundContact(pt);
  }

  return assembly.build(recipe, extraDiagnostics, performance.now() - startTime);
}
