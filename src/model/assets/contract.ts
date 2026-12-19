import type { AssetConditionId } from '../conditions/contract';
import type {
  ComponentInstanceDescriptor,
  DesignStyleId,
  MaterialSlotOverride,
} from '../design-styles/types';

export type { AssetConditionId, ComponentInstanceDescriptor, DesignStyleId, MaterialSlotOverride };

export type VectorTuple = readonly [number, number, number];

export type AssetLod = 0 | 1 | 2;

export type ConnectorType =
  | 'linear'
  | 'surface'
  | 'socket'
  | 'corner'
  | 'stack'
  | 'path';

export type ArtisticStyleId =
  | 'realistic-pbr'
  | 'realistic-low-poly'
  | 'stylized-hq'
  | 'cartoon-cozy'
  | 'hand-painted'
  | 'toon-fantasy'
  | 'retro-ps1';

export type LegacyArtisticStyleId = ArtisticStyleId | 'retro-futurist' | 'steampunk';

export type MaterialPresetId =
  | 'wood-light'
  | 'wood-dark'
  | 'wood-rustic'
  | 'wood-painted'
  | 'metal-steel'
  | 'metal-iron'
  | 'metal-painted'
  | 'metal-oxidized'
  | 'metal-chrome'
  | 'plastic-molded'
  | 'stone-marble'
  | 'fabric-woven'
  | 'leather-grain'
  | 'cardboard-kraft'
  | 'display-glass'
  | 'glass-clear'
  | 'ceramic-glazed'
  | 'cork-natural'
  | 'stylized-craft'
  | 'fantasy-ornate';

export type SurfaceFinish = 'matte' | 'satin' | 'gloss' | 'raw';

export interface ArtisticStyleDescriptor {
  readonly id: ArtisticStyleId;
  readonly label: string;
  readonly description: string;
  readonly isImplemented: boolean;
  readonly bevelMultiplier: number;
  readonly segmentMultiplier: number;
  readonly roughnessBias: number;
  readonly saturationMultiplier: number;
}

export const ARTISTIC_STYLES: readonly ArtisticStyleDescriptor[] = [
  {
    id: 'realistic-pbr',
    label: 'Realistic PBR',
    description: 'Physically calibrated proportions, restrained chamfers, and realistic studio PBR surfaces.',
    isImplemented: true,
    bevelMultiplier: 1.0,
    segmentMultiplier: 1.0,
    roughnessBias: 0.0,
    saturationMultiplier: 1.0,
  },
  {
    id: 'stylized-hq',
    label: 'Stylized HQ',
    description: 'Expressive silhouettes, emphasized bevels, harmonized palettes, and sculpted readable details.',
    isImplemented: true,
    bevelMultiplier: 1.55,
    segmentMultiplier: 0.9,
    roughnessBias: 0.06,
    saturationMultiplier: 1.18,
  },
  {
    id: 'cartoon-cozy',
    label: 'Cartoon Cozy',
    description: 'Soft rounded edges, welcoming proportions, gentle cosmetic irregularities, and warm craft tones.',
    isImplemented: true,
    bevelMultiplier: 2.1,
    segmentMultiplier: 1.15,
    roughnessBias: 0.14,
    saturationMultiplier: 1.24,
  },
  {
    id: 'realistic-low-poly',
    label: 'Realistic Low Poly',
    description: 'Planned: disciplined silhouette budgets with realistic color values and crisp shading.',
    isImplemented: false,
    bevelMultiplier: 0.6,
    segmentMultiplier: 0.5,
    roughnessBias: 0.04,
    saturationMultiplier: 1.0,
  },
  {
    id: 'hand-painted',
    label: 'Hand Painted',
    description: 'Planned: painterly brushwork textures with baked curvature emphasis.',
    isImplemented: false,
    bevelMultiplier: 1.35,
    segmentMultiplier: 0.85,
    roughnessBias: 0.2,
    saturationMultiplier: 1.15,
  },
  {
    id: 'toon-fantasy',
    label: 'Toon Fantasy',
    description: 'Planned: stepped cel shading with bold fantasy trim proportions.',
    isImplemented: false,
    bevelMultiplier: 1.6,
    segmentMultiplier: 0.85,
    roughnessBias: 0.25,
    saturationMultiplier: 1.3,
  },
  {
    id: 'retro-ps1',
    label: 'Retro PS1',
    description:
      'Authentic 32-bit PlayStation 1 pipeline: low-poly faceted silhouettes, 64x64 nearest-neighbor RGB555 dithered textures, GTE vertex snapping, affine UVs, and Gouraud lighting.',
    isImplemented: true,
    bevelMultiplier: 0.0,
    segmentMultiplier: 0.34,
    roughnessBias: 0.22,
    saturationMultiplier: 0.88,
  },
] as const;

export interface MaterialPresetDescriptor {
  readonly id: MaterialPresetId;
  readonly label: string;
  readonly category: 'wood' | 'metal' | 'polymer' | 'stone' | 'textile' | 'paper' | 'glass' | 'stylized';
  readonly defaultColor: string;
  readonly defaultRoughness: number;
  readonly defaultMetalness: number;
  readonly grainPattern:
    | 'wood'
    | 'brushed-metal'
    | 'forged-metal'
    | 'painted'
    | 'oxidized'
    | 'plastic'
    | 'marble'
    | 'fabric'
    | 'leather'
    | 'cardboard'
    | 'display-glass'
    | 'glass'
    | 'ceramic'
    | 'cork'
    | 'stylized'
    | 'ornate';
}

export const MATERIAL_PRESETS: readonly MaterialPresetDescriptor[] = [
  {
    id: 'wood-light',
    label: 'Light Oak',
    category: 'wood',
    defaultColor: '#c9a273',
    defaultRoughness: 0.62,
    defaultMetalness: 0.0,
    grainPattern: 'wood',
  },
  {
    id: 'wood-dark',
    label: 'Dark Walnut',
    category: 'wood',
    defaultColor: '#5c3c28',
    defaultRoughness: 0.54,
    defaultMetalness: 0.0,
    grainPattern: 'wood',
  },
  {
    id: 'wood-rustic',
    label: 'Rustic Timber',
    category: 'wood',
    defaultColor: '#7b583a',
    defaultRoughness: 0.78,
    defaultMetalness: 0.0,
    grainPattern: 'wood',
  },
  {
    id: 'wood-painted',
    label: 'Painted Wood',
    category: 'wood',
    defaultColor: '#cfd6dc',
    defaultRoughness: 0.46,
    defaultMetalness: 0.0,
    grainPattern: 'painted',
  },
  {
    id: 'metal-steel',
    label: 'Brushed Steel',
    category: 'metal',
    defaultColor: '#a6afb8',
    defaultRoughness: 0.28,
    defaultMetalness: 0.88,
    grainPattern: 'brushed-metal',
  },
  {
    id: 'metal-iron',
    label: 'Forged Iron',
    category: 'metal',
    defaultColor: '#3d4147',
    defaultRoughness: 0.48,
    defaultMetalness: 0.82,
    grainPattern: 'forged-metal',
  },
  {
    id: 'metal-painted',
    label: 'Painted Metal',
    category: 'metal',
    defaultColor: '#2f5d7c',
    defaultRoughness: 0.36,
    defaultMetalness: 0.35,
    grainPattern: 'painted',
  },
  {
    id: 'metal-oxidized',
    label: 'Oxidized Metal',
    category: 'metal',
    defaultColor: '#6f4e3d',
    defaultRoughness: 0.72,
    defaultMetalness: 0.55,
    grainPattern: 'oxidized',
  },
  {
    id: 'metal-chrome',
    label: 'Polished Chrome',
    category: 'metal',
    defaultColor: '#d7dde4',
    defaultRoughness: 0.14,
    defaultMetalness: 0.95,
    grainPattern: 'brushed-metal',
  },
  {
    id: 'plastic-molded',
    label: 'Molded Plastic',
    category: 'polymer',
    defaultColor: '#eef2f5',
    defaultRoughness: 0.34,
    defaultMetalness: 0.0,
    grainPattern: 'plastic',
  },
  {
    id: 'stone-marble',
    label: 'Polished Marble',
    category: 'stone',
    defaultColor: '#ebe7df',
    defaultRoughness: 0.24,
    defaultMetalness: 0.0,
    grainPattern: 'marble',
  },
  {
    id: 'fabric-woven',
    label: 'Woven Fabric',
    category: 'textile',
    defaultColor: '#4a5f78',
    defaultRoughness: 0.88,
    defaultMetalness: 0.0,
    grainPattern: 'fabric',
  },
  {
    id: 'leather-grain',
    label: 'Supple Leather',
    category: 'textile',
    defaultColor: '#6d3e26',
    defaultRoughness: 0.44,
    defaultMetalness: 0.0,
    grainPattern: 'leather',
  },
  {
    id: 'cardboard-kraft',
    label: 'Corrugated Cardboard',
    category: 'paper',
    defaultColor: '#b98d5c',
    defaultRoughness: 0.88,
    defaultMetalness: 0.0,
    grainPattern: 'cardboard',
  },
  {
    id: 'display-glass',
    label: 'Display Screen Glass',
    category: 'glass',
    defaultColor: '#141a22',
    defaultRoughness: 0.16,
    defaultMetalness: 0.05,
    grainPattern: 'display-glass',
  },
  {
    id: 'glass-clear',
    label: 'Blown Glass',
    category: 'glass',
    defaultColor: '#9ed6c8',
    defaultRoughness: 0.08,
    defaultMetalness: 0.0,
    grainPattern: 'glass',
  },
  {
    id: 'ceramic-glazed',
    label: 'Glazed Ceramic',
    category: 'stone',
    defaultColor: '#d9cfc0',
    defaultRoughness: 0.28,
    defaultMetalness: 0.0,
    grainPattern: 'ceramic',
  },
  {
    id: 'cork-natural',
    label: 'Natural Cork',
    category: 'wood',
    defaultColor: '#b78b5b',
    defaultRoughness: 0.86,
    defaultMetalness: 0.0,
    grainPattern: 'cork',
  },
  {
    id: 'stylized-craft',
    label: 'Stylized Craft',
    category: 'stylized',
    defaultColor: '#b9814f',
    defaultRoughness: 0.68,
    defaultMetalness: 0.05,
    grainPattern: 'stylized',
  },
  {
    id: 'fantasy-ornate',
    label: 'Fantasy Ornate',
    category: 'stylized',
    defaultColor: '#c79a44',
    defaultRoughness: 0.34,
    defaultMetalness: 0.76,
    grainPattern: 'ornate',
  },
] as const;

export function getStyleDescriptor(styleId: ArtisticStyleId): ArtisticStyleDescriptor {
  const found = ARTISTIC_STYLES.find((entry) => entry.id === styleId);
  if (!found) {
    throw new Error(`Unknown artistic style: ${styleId}`);
  }
  return found;
}

export function getMaterialPresetDescriptor(materialId: MaterialPresetId): MaterialPresetDescriptor {
  const found = MATERIAL_PRESETS.find((entry) => entry.id === materialId);
  if (!found) {
    throw new Error(`Unknown material preset: ${materialId}`);
  }
  return found;
}

export interface GenerationContext {
  readonly familyId: string;
  readonly generatorVersion: number;
  readonly designStyle: DesignStyleId;
  readonly designStyleVersion: number;
  readonly artisticStyle: ArtisticStyleId;
  readonly structuralArchetype: string;
  readonly condition: AssetConditionId;
  readonly lod: AssetLod;
  readonly seed: string;
}

export interface BoundingBox3D {
  readonly min: VectorTuple;
  readonly max: VectorTuple;
}

export interface LocalTransform {
  readonly position: VectorTuple;
  readonly rotation: VectorTuple;
  readonly scale: VectorTuple;
}

export interface AssetConnector {
  readonly id: string;
  readonly type: ConnectorType;
  readonly position: VectorTuple;
  readonly rotation: VectorTuple;
  readonly normal: VectorTuple;
  readonly compatibleTags: readonly string[];
  readonly radiusMeters?: number;
}

export interface InternalSocket {
  readonly id: string;
  readonly ownerPartId: string;
  readonly socketType: 'point' | 'surface' | 'edge' | 'path' | 'socket';
  readonly position: VectorTuple;
  readonly normal: VectorTuple;
  readonly tangent?: VectorTuple;
  readonly usableRadiusMeters?: number;
  readonly compatibleTags: readonly string[];
  readonly isRequired: boolean;
}

export interface PlannedPart {
  readonly id: string;
  readonly parentId: string | null;
  readonly componentInstanceId: string;
  readonly role: 'structural' | 'functional' | 'decorative';
  readonly materialSlot: string;
  readonly isRequired: boolean;
  readonly dependencyIds: readonly string[];
}

export interface AssemblyPlan {
  readonly context: GenerationContext;
  readonly parts: readonly PlannedPart[];
  readonly activeComponents: readonly ComponentInstanceDescriptor[];
}

export interface SupportSurface {
  readonly id: string;
  readonly polygon: readonly VectorTuple[];
  readonly normal: VectorTuple;
  readonly elevationMeters: number;
}

export interface PartMaterialSpec {
  readonly preset: MaterialPresetId;
  readonly baseColor: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly textureScale: number;
  readonly wear: number;
  readonly rust: number;
  readonly colorVariation: number;
  readonly finish: SurfaceFinish;
  readonly grainDirection: 'horizontal' | 'vertical';
  readonly tintSeed: number;
  readonly clearcoat?: number;
  readonly clearcoatRoughness?: number;
  readonly bumpScaleFactor?: number;
  readonly envMapIntensity?: number;
  readonly screenPattern?:
    | 'off'
    | 'generic-ui'
    | 'phosphor-green'
    | 'phosphor-amber'
    | 'retro-radar'
    | 'broadcast-bars'
    | 'space-cosmos'
    | 'steampunk-clockwork'
    | 'pressure-gauge'
    | 'washer-display'
    | 'solid-color';
  readonly emissiveIntensity?: number;
  readonly opacity?: number;
  readonly surfaceDetail?: 'perforated-drum' | 'rubber-gasket';
  readonly labelStyle?:
    | 'classic-vintage'
    | 'minimal-modern'
    | 'apothecary-potion'
    | 'craft-band';
}

export interface MeshData {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint32Array;
}

export interface AssetPart {
  readonly partId: string;
  readonly parentId: string | null;
  readonly label: string;
  readonly materialSlot: string;
  readonly material: PartMaterialSpec;
  readonly transform: LocalTransform;
  readonly pivot: VectorTuple;
  readonly bounds: BoundingBox3D;
  readonly mesh: MeshData;
}

export interface AssetMetadata {
  readonly dimensions: VectorTuple;
  readonly pivot: VectorTuple;
  readonly bounds: BoundingBox3D;
  readonly connectors: readonly AssetConnector[];
  readonly internalSockets?: readonly InternalSocket[];
  readonly assemblyPlan?: AssemblyPlan;
  readonly generationContext?: GenerationContext;
  readonly supportSurfaces: readonly SupportSurface[];
  readonly groundContacts: readonly VectorTuple[];
  readonly collisionBounds: readonly BoundingBox3D[];
  readonly materialSlots: readonly string[];
  readonly lodLevels: readonly AssetLod[];
  readonly styleTags: readonly string[];
  readonly exportSettings: { readonly unitScale: number };
}

export interface AssetMetrics {
  readonly triangleCount: number;
  readonly vertexCount: number;
  readonly partCount: number;
  readonly meshCount: number;
  readonly materialCount: number;
  readonly estimatedDrawCalls: number;
  readonly generationTimeMs: number;
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  readonly code: string;
  readonly severity: DiagnosticSeverity;
  readonly path: string;
  readonly message: string;
  readonly hint?: string;
  readonly relatedPaths?: readonly string[];
}

export type ParameterValue = number | string | boolean;

export type ParameterRecord = Readonly<Record<string, ParameterValue>>;

export interface AssetRecipe<TParameters extends ParameterRecord = ParameterRecord> {
  readonly schemaVersion: number;
  readonly generatorId: string;
  readonly generatorVersion: number;
  readonly seed: string;
  readonly designStyle: DesignStyleId;
  readonly designStyleVersion: number;
  readonly artisticStyle: ArtisticStyleId;
  readonly structuralArchetype: string;
  readonly condition: AssetConditionId;
  readonly lod: AssetLod;
  readonly presetId?: string;
  readonly lockedParameters: readonly string[];
  readonly parameters: TParameters;
  readonly designParameters?: ParameterRecord;
  readonly componentInstances?: readonly ComponentInstanceDescriptor[];
  readonly componentParameters?: Readonly<Record<string, ParameterRecord>>;
  readonly materialOverrides?: Readonly<Record<string, MaterialSlotOverride>>;
}

export interface AssetResult<TParameters extends ParameterRecord = ParameterRecord> {
  readonly recipe: AssetRecipe<TParameters>;
  readonly parts: readonly AssetPart[];
  readonly metadata: AssetMetadata;
  readonly diagnostics: readonly Diagnostic[];
  readonly metrics: AssetMetrics;
}

export const GEOMETRY_EPSILON = 1e-5;
export const CONTACT_TOLERANCE_METERS = 0.002;
export const MAX_RANDOMIZE_ATTEMPTS = 16;
