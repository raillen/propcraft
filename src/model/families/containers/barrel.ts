import { createCanonicalDefaultRecipe } from '../../assets/recipe-factory';
import type { DesignStyleId } from '../../design-styles/contract';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  Diagnostic,
  MaterialPresetId,
  ParameterRecord,
  SurfaceFinish,
} from '../../assets/contract';
import type { ParameterDefinition } from '../../assets/parameter-schema';
import { DEFAULT_SEED } from '../../assets/seed';

export const BARREL_GENERATOR_ID = 'containers.barrel';
export const BARREL_GENERATOR_VERSION = 1;

export type BarrelVariant = 'wood' | 'metal' | 'fantasy';
export type BarrelProfileCurve = 'classic-sine' | 'tapered-cask' | 'industrial-drum';
export type BarrelTopStyle = 'closed' | 'open' | 'removable';

export interface BarrelParameters extends ParameterRecord {
  readonly variant: BarrelVariant;
  readonly profileCurve: BarrelProfileCurve;
  readonly heightMeters: number;
  readonly endRadiusMeters: number;
  readonly bulgeRatio: number;
  readonly wallThicknessMeters: number;
  readonly staveCount: number;
  readonly staveGapMeters: number;
  readonly bandCount: number;
  readonly bandWidthMeters: number;
  readonly bandThicknessMeters: number;
  readonly topStyle: BarrelTopStyle;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly bandMaterial: MaterialPresetId;
  readonly bandColor: string;
  readonly bodyRoughness: number;
  readonly bodyMetalness: number;
  readonly bandRoughness: number;
  readonly bandMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly rustRatio: number;
  readonly colorVariation: number;
}

const BARREL_BODY_MATERIALS = [
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 3 },
  { value: 'wood-light', label: 'Light Oak', weight: 2.5 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.5 },
  { value: 'wood-painted', label: 'Painted Wood', weight: 1 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2 },
  { value: 'metal-painted', label: 'Painted Metal', weight: 2 },
  { value: 'metal-oxidized', label: 'Oxidized Metal', weight: 1.5 },
  { value: 'stylized-craft', label: 'Stylized Craft', weight: 1.5 },
] as const;

const BARREL_BAND_MATERIALS = [
  { value: 'metal-iron', label: 'Forged Iron', weight: 3 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.5 },
  { value: 'metal-oxidized', label: 'Oxidized Metal', weight: 2 },
  { value: 'metal-painted', label: 'Painted Metal', weight: 1 },
  { value: 'fantasy-ornate', label: 'Fantasy Ornate', weight: 1.5 },
] as const;

const FINISH_CHOICES = [
  { value: 'raw', label: 'Raw', weight: 3 },
  { value: 'matte', label: 'Matte', weight: 2 },
  { value: 'satin', label: 'Satin', weight: 2 },
  { value: 'gloss', label: 'Gloss', weight: 1 },
] as const;

export const BARREL_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'variant',
    type: 'enum',
    label: 'Barrel Variant',
    description: 'Structural archetype determining stave, drum, or fantasy reinforcement build.',
    defaultValue: 'wood',
    group: 'structure',
    choices: [
      { value: 'wood', label: 'Traditional Wood', weight: 3 },
      { value: 'metal', label: 'Industrial Metal', weight: 2 },
      { value: 'fantasy', label: 'Stylized Fantasy', weight: 1.8 },
    ],
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'barrel.topology',
  },
  {
    key: 'profileCurve',
    type: 'enum',
    label: 'Radial Profile',
    description: 'Mathematical curve controlling bulge distribution from bottom to top.',
    defaultValue: 'classic-sine',
    group: 'geometry',
    choices: [
      { value: 'classic-sine', label: 'Classic Cask Bulge', weight: 3 },
      { value: 'tapered-cask', label: 'Tapered Vintage', weight: 1.8 },
      { value: 'industrial-drum', label: 'Industrial Drum', weight: 1.8 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['variant'],
    subSeedComponent: 'barrel.profile',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Total vertical height of the barrel from base (Y=0) to rim.',
    unit: 'm',
    min: 0.25,
    max: 1.4,
    step: 0.01,
    defaultValue: 0.82,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['variant'],
    subSeedComponent: 'barrel.dimensions',
  },
  {
    key: 'endRadiusMeters',
    type: 'float',
    label: 'End Radius',
    description: 'Outer radius at the bottom and top rims.',
    unit: 'm',
    min: 0.1,
    max: 0.5,
    step: 0.005,
    defaultValue: 0.24,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters'],
    subSeedComponent: 'barrel.dimensions',
  },
  {
    key: 'bulgeRatio',
    type: 'float',
    label: 'Center Bulge Ratio',
    description: 'Ratio of maximum belly radius to end radius (1.00 = straight cylinder).',
    min: 1.0,
    max: 1.4,
    step: 0.01,
    defaultValue: 1.18,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['variant', 'profileCurve'],
    subSeedComponent: 'barrel.profile',
  },
  {
    key: 'wallThicknessMeters',
    type: 'float',
    label: 'Wall Thickness',
    description: 'Real shell thickness visible on open/removable rims and interior cavity.',
    unit: 'm',
    min: 0.008,
    max: 0.06,
    step: 0.001,
    defaultValue: 0.022,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['endRadiusMeters'],
    subSeedComponent: 'barrel.dimensions',
  },
  {
    key: 'staveCount',
    type: 'int',
    label: 'Stave Count',
    description: 'Number of radial wooden staves around the circumference.',
    min: 8,
    max: 32,
    step: 1,
    defaultValue: 16,
    group: 'structure',
    visibleWhen: (p) => p['variant'] !== 'metal',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['variant'],
    subSeedComponent: 'barrel.staves',
  },
  {
    key: 'staveGapMeters',
    type: 'float',
    label: 'Stave Groove',
    description: 'Controlled seam indentation between wooden staves.',
    unit: 'm',
    min: 0.0,
    max: 0.006,
    step: 0.0005,
    defaultValue: 0.002,
    group: 'structure',
    visibleWhen: (p) => p['variant'] !== 'metal',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['variant', 'staveCount'],
    subSeedComponent: 'barrel.staves',
  },
  {
    key: 'bandCount',
    type: 'int',
    label: 'Hoop / Rib Count',
    description: 'Number of contoured metal hoops or structural rolling ribs.',
    min: 0,
    max: 5,
    step: 1,
    defaultValue: 4,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['variant', 'heightMeters'],
    subSeedComponent: 'barrel.bands',
  },
  {
    key: 'bandWidthMeters',
    type: 'float',
    label: 'Hoop Width',
    description: 'Vertical width of each metal band along the barrel wall.',
    unit: 'm',
    min: 0.012,
    max: 0.08,
    step: 0.002,
    defaultValue: 0.036,
    group: 'structure',
    visibleWhen: (p) => typeof p['bandCount'] === 'number' && p['bandCount'] > 0,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['bandCount', 'heightMeters'],
    subSeedComponent: 'barrel.bands',
  },
  {
    key: 'bandThicknessMeters',
    type: 'float',
    label: 'Hoop Thickness',
    description: 'Radial protrusion thickness of bands outside the local barrel curve.',
    unit: 'm',
    min: 0.003,
    max: 0.018,
    step: 0.001,
    defaultValue: 0.007,
    group: 'structure',
    visibleWhen: (p) => typeof p['bandCount'] === 'number' && p['bandCount'] > 0,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['bandCount'],
    subSeedComponent: 'barrel.bands',
  },
  {
    key: 'topStyle',
    type: 'enum',
    label: 'Lid Configuration',
    description: 'Closed head, open real hollow interior cavity, or removable independent lid.',
    defaultValue: 'closed',
    group: 'modules',
    choices: [
      { value: 'closed', label: 'Closed Head', weight: 3 },
      { value: 'open', label: 'Open Cavity', weight: 2 },
      { value: 'removable', label: 'Removable Lid', weight: 2 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'barrel.lid',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Body Material',
    description: 'Shared material preset for staves or drum shell.',
    defaultValue: 'wood-rustic',
    group: 'materials',
    choices: BARREL_BODY_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.body',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Body Color',
    description: 'Base albedo color for the barrel body.',
    defaultValue: '#7c5636',
    group: 'materials',
    palette: ['#7c5636', '#c19664', '#5c3c27', '#2f5d7c', '#7c8791', '#9c4034'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.body',
  },
  {
    key: 'bandMaterial',
    type: 'material',
    label: 'Band Material',
    description: 'Shared material preset for hoops, ribs, and rivets.',
    defaultValue: 'metal-iron',
    group: 'materials',
    choices: BARREL_BAND_MATERIALS,
    visibleWhen: (p) => typeof p['bandCount'] === 'number' && p['bandCount'] > 0,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.bands',
  },
  {
    key: 'bandColor',
    type: 'color',
    label: 'Band Color',
    description: 'Base metallic color for hoops and bands.',
    defaultValue: '#3b3f46',
    group: 'materials',
    palette: ['#3b3f46', '#9ca5ae', '#6f4e3d', '#c79a44', '#2d4c66'],
    visibleWhen: (p) => typeof p['bandCount'] === 'number' && p['bandCount'] > 0,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.bands',
  },
  {
    key: 'bodyRoughness',
    type: 'float',
    label: 'Body Roughness',
    description: 'Surface roughness of the barrel body.',
    min: 0.1,
    max: 0.95,
    step: 0.02,
    defaultValue: 0.74,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.body',
  },
  {
    key: 'bodyMetalness',
    type: 'float',
    label: 'Body Metalness',
    description: 'Metallic reflectance factor for drum shells.',
    min: 0.0,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.0,
    group: 'appearance',
    visibleWhen: (p) => p['variant'] === 'metal',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.body',
  },
  {
    key: 'bandRoughness',
    type: 'float',
    label: 'Band Roughness',
    description: 'Surface roughness of the metallic hoops.',
    min: 0.1,
    max: 0.95,
    step: 0.02,
    defaultValue: 0.46,
    group: 'appearance',
    visibleWhen: (p) => typeof p['bandCount'] === 'number' && p['bandCount'] > 0,
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.bands',
  },
  {
    key: 'bandMetalness',
    type: 'float',
    label: 'Band Metalness',
    description: 'Metallic reflectance of hoops and fasteners.',
    min: 0.0,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.84,
    group: 'appearance',
    visibleWhen: (p) => typeof p['bandCount'] === 'number' && p['bandCount'] > 0,
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.bands',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural wood grain or metal micro-detail tiling scale.',
    min: 0.5,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.body',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Coating sheen applied to the barrel shell.',
    defaultValue: 'raw',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.body',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Surface Wear',
    description: 'Edge scuffs, wood weathering, and contact darkening.',
    min: 0.0,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.25,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear.surface',
  },
  {
    key: 'rustRatio',
    type: 'float',
    label: 'Rust & Oxidation',
    description: 'Oxidation patina on metal hoops and industrial shells.',
    min: 0.0,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.18,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear.rust',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Stave Variation',
    description: 'Controlled tonal variation across individual wooden staves.',
    min: 0.0,
    max: 0.5,
    step: 0.02,
    defaultValue: 0.14,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear.variation',
  },
] as const;

export const BARREL_DEFAULT_PARAMETERS: BarrelParameters = {
  variant: 'wood',
  profileCurve: 'classic-sine',
  heightMeters: 0.82,
  endRadiusMeters: 0.24,
  bulgeRatio: 1.18,
  wallThicknessMeters: 0.022,
  staveCount: 16,
  staveGapMeters: 0.002,
  bandCount: 4,
  bandWidthMeters: 0.036,
  bandThicknessMeters: 0.007,
  topStyle: 'closed',
  bodyMaterial: 'wood-rustic',
  bodyColor: '#7c5636',
  bandMaterial: 'metal-iron',
  bandColor: '#3b3f46',
  bodyRoughness: 0.74,
  bodyMetalness: 0.0,
  bandRoughness: 0.46,
  bandMetalness: 0.84,
  textureScale: 1.0,
  finish: 'raw',
  wearRatio: 0.25,
  rustRatio: 0.18,
  colorVariation: 0.14,
};

export function sampleBarrelRadius(
  normalizedY: number,
  params: Pick<BarrelParameters, 'endRadiusMeters' | 'bulgeRatio' | 'profileCurve'>,
): number {
  const t = Math.max(0, Math.min(1, normalizedY));
  const extraBulge = params.bulgeRatio - 1;

  if (params.profileCurve === 'industrial-drum') {
    // Nearly straight cylindrical drum with subtle chime bevels at top and bottom.
    const chimeFactor = t < 0.06 ? 0.96 + (t / 0.06) * 0.04 : t > 0.94 ? 0.96 + ((1 - t) / 0.06) * 0.04 : 1.0;
    const drumBulge = 1 + extraBulge * 0.25 * Math.sin(Math.PI * t);
    return params.endRadiusMeters * chimeFactor * drumBulge;
  }

  if (params.profileCurve === 'tapered-cask') {
    // Slightly narrower base, wider shoulder above midpoint.
    const taper = 0.93 + 0.1 * t;
    const belly = 1 + extraBulge * Math.pow(Math.sin(Math.PI * t), 0.85);
    return params.endRadiusMeters * taper * belly;
  }

  // Classic coopered sine profile per docs/props/specs/barrel.md:
  // r(y) = endRadius * (1 + (bulgeRatio - 1) * sin(pi * y / height))
  return params.endRadiusMeters * (1 + extraBulge * Math.sin(Math.PI * t));
}

export function validateBarrelSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as BarrelParameters;
  const diagnostics: Diagnostic[] = [];

  if (p.wallThicknessMeters >= p.endRadiusMeters / 3) {
    diagnostics.push({
      code: 'BARREL_WALL_TOO_THICK',
      severity: 'error',
      path: 'parameters.wallThicknessMeters',
      relatedPaths: ['parameters.endRadiusMeters'],
      message: `A espessura da parede (${(p.wallThicknessMeters * 100).toFixed(1)} cm) é grossa demais para o raio das pontas (máximo: ${((p.endRadiusMeters / 3) * 100).toFixed(1)} cm).`,
      hint: 'Diminua a Espessura da Parede (Wall Thickness) ou aumente o Raio das Extremidades (End Radius).',
    });
  }

  if (p.wallThicknessMeters >= p.heightMeters * 0.2) {
    diagnostics.push({
      code: 'BARREL_WALL_EXCEEDS_HEIGHT_RATIO',
      severity: 'error',
      path: 'parameters.wallThicknessMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: 'A parede do barril ultrapassa 20% da altura total e fecharia o espaço interno.',
      hint: 'Reduza a Espessura da Parede (Wall Thickness) ou aumente a Altura do barril.',
    });
  }

  if (p.bandCount > 0 && p.bandCount * p.bandWidthMeters >= p.heightMeters * 0.65) {
    diagnostics.push({
      code: 'BARREL_BANDS_OVERLAP',
      severity: 'error',
      path: 'parameters.bandWidthMeters',
      relatedPaths: ['parameters.bandCount', 'parameters.heightMeters'],
      message: 'A soma da largura dos aros metálicos ocupa mais de 65% da altura do barril e faria os aros se sobreporem.',
      hint: 'Reduza a Largura dos Aros (Band Width), diminua a Quantidade de Aros ou aumente a altura do barril.',
    });
  }

  if (p.variant !== 'metal') {
    const endCircumference = 2 * Math.PI * p.endRadiusMeters;
    const stavePitch = endCircumference / p.staveCount;
    if (p.staveGapMeters >= stavePitch * 0.25) {
      diagnostics.push({
        code: 'BARREL_STAVE_GAP_TOO_WIDE',
        severity: 'error',
        path: 'parameters.staveGapMeters',
        relatedPaths: ['parameters.staveCount', 'parameters.endRadiusMeters'],
        message: 'A folga entre as aduelas (tábuas) ficou larga demais para o número de tábuas e o diâmetro do barril.',
        hint: 'Diminua a Folga das Aduelas (Stave Gap), reduza a quantidade de aduelas ou aumente o raio do barril.',
      });
    }
  }

  return diagnostics;
}

export interface BarrelPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<BarrelParameters>;
}

export const BARREL_PRESETS: readonly BarrelPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Barril neutro mínimo fechado, sem aros metálicos, sem ranhuras, desgaste ou ferrugem, pronto para personalizar do zero.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-base-neutral',
    parameters: {
      variant: 'wood',
      profileCurve: 'classic-sine',
      heightMeters: 0.8,
      endRadiusMeters: 0.24,
      bulgeRatio: 1.08,
      wallThicknessMeters: 0.02,
      staveCount: 16,
      staveGapMeters: 0.0,
      bandCount: 0,
      bandWidthMeters: 0.032,
      bandThicknessMeters: 0.006,
      topStyle: 'closed',
      bodyMaterial: 'wood-painted',
      bodyColor: '#9fa7b2',
      bandMaterial: 'metal-steel',
      bandColor: '#7c8591',
      bodyRoughness: 0.74,
      bodyMetalness: 0.0,
      bandRoughness: 0.5,
      bandMetalness: 0.8,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      rustRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'medieval-oak',
    name: 'Medieval Oak Barrel',
    description: 'Classic coopered oak cask with 16 staves and 4 forged iron hoops.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-medieval-oak',
    parameters: {
      variant: 'wood',
      profileCurve: 'classic-sine',
      heightMeters: 0.84,
      endRadiusMeters: 0.24,
      bulgeRatio: 1.2,
      wallThicknessMeters: 0.024,
      staveCount: 16,
      staveGapMeters: 0.0022,
      bandCount: 4,
      bandWidthMeters: 0.036,
      bandThicknessMeters: 0.007,
      topStyle: 'closed',
      bodyMaterial: 'wood-rustic',
      bodyColor: '#7a5232',
      bandMaterial: 'metal-iron',
      bandColor: '#363a40',
      bodyRoughness: 0.74,
      bodyMetalness: 0.0,
      bandRoughness: 0.48,
      bandMetalness: 0.84,
      finish: 'raw',
      wearRatio: 0.28,
      rustRatio: 0.2,
      colorVariation: 0.16,
    },
  },
  {
    id: 'light-wood-cask',
    name: 'Light Timber Cask',
    description: 'Fresh light oak wine cask with brushed steel hoops and removable lid.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-light-oak',
    parameters: {
      variant: 'wood',
      profileCurve: 'classic-sine',
      heightMeters: 0.78,
      endRadiusMeters: 0.23,
      bulgeRatio: 1.16,
      wallThicknessMeters: 0.02,
      staveCount: 18,
      staveGapMeters: 0.0016,
      bandCount: 4,
      bandWidthMeters: 0.032,
      bandThicknessMeters: 0.006,
      topStyle: 'removable',
      bodyMaterial: 'wood-light',
      bodyColor: '#c9a171',
      bandMaterial: 'metal-steel',
      bandColor: '#a2abb5',
      bodyRoughness: 0.62,
      bodyMetalness: 0.0,
      bandRoughness: 0.3,
      bandMetalness: 0.88,
      finish: 'satin',
      wearRatio: 0.1,
      rustRatio: 0.04,
      colorVariation: 0.12,
    },
  },
  {
    id: 'aged-weathered',
    name: 'Weathered Cellar Barrel',
    description: 'Open-top weathered oak barrel exposing real interior cavity and rusted iron hoops.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-aged-open',
    parameters: {
      variant: 'wood',
      profileCurve: 'tapered-cask',
      heightMeters: 0.76,
      endRadiusMeters: 0.235,
      bulgeRatio: 1.15,
      wallThicknessMeters: 0.025,
      staveCount: 14,
      staveGapMeters: 0.0028,
      bandCount: 3,
      bandWidthMeters: 0.04,
      bandThicknessMeters: 0.008,
      topStyle: 'open',
      bodyMaterial: 'wood-dark',
      bodyColor: '#58402e',
      bandMaterial: 'metal-oxidized',
      bandColor: '#694635',
      bodyRoughness: 0.86,
      bodyMetalness: 0.0,
      bandRoughness: 0.76,
      bandMetalness: 0.56,
      finish: 'raw',
      wearRatio: 0.68,
      rustRatio: 0.65,
      colorVariation: 0.24,
    },
  },
  {
    id: 'industrial-metal',
    name: 'Industrial Steel Drum',
    description: 'Heavy-duty brushed steel 200L-style industrial drum with rolling hoops.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-industrial-steel',
    parameters: {
      variant: 'metal',
      profileCurve: 'industrial-drum',
      heightMeters: 0.9,
      endRadiusMeters: 0.28,
      bulgeRatio: 1.03,
      wallThicknessMeters: 0.014,
      bandCount: 2,
      bandWidthMeters: 0.042,
      bandThicknessMeters: 0.011,
      topStyle: 'closed',
      bodyMaterial: 'metal-steel',
      bodyColor: '#98a2ac',
      bandMaterial: 'metal-steel',
      bandColor: '#818c97',
      bodyRoughness: 0.34,
      bodyMetalness: 0.86,
      bandRoughness: 0.38,
      bandMetalness: 0.88,
      finish: 'satin',
      wearRatio: 0.24,
      rustRatio: 0.14,
      colorVariation: 0.05,
    },
  },
  {
    id: 'painted-oil-drum',
    name: 'Painted Workshop Drum',
    description: 'Enamel-coated cobalt industrial drum with removable lid and subtle wear.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-painted-drum',
    parameters: {
      variant: 'metal',
      profileCurve: 'industrial-drum',
      heightMeters: 0.88,
      endRadiusMeters: 0.275,
      bulgeRatio: 1.02,
      wallThicknessMeters: 0.014,
      bandCount: 3,
      bandWidthMeters: 0.036,
      bandThicknessMeters: 0.01,
      topStyle: 'removable',
      bodyMaterial: 'metal-painted',
      bodyColor: '#2c5b7c',
      bandMaterial: 'metal-iron',
      bandColor: '#363b42',
      bodyRoughness: 0.38,
      bodyMetalness: 0.36,
      bandRoughness: 0.45,
      bandMetalness: 0.8,
      finish: 'gloss',
      wearRatio: 0.3,
      rustRatio: 0.22,
      colorVariation: 0.06,
    },
  },
  {
    id: 'fantasy-ornate',
    name: 'Ornate Fantasy Keg',
    description: 'Plump stylized tavern keg with bold staves, golden riveted hoops, and cozy proportions.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'barrel-fantasy-keg',
    parameters: {
      variant: 'fantasy',
      profileCurve: 'classic-sine',
      heightMeters: 0.62,
      endRadiusMeters: 0.2,
      bulgeRatio: 1.32,
      wallThicknessMeters: 0.026,
      staveCount: 12,
      staveGapMeters: 0.0032,
      bandCount: 4,
      bandWidthMeters: 0.044,
      bandThicknessMeters: 0.012,
      topStyle: 'closed',
      bodyMaterial: 'stylized-craft',
      bodyColor: '#9b6238',
      bandMaterial: 'fantasy-ornate',
      bandColor: '#c99b43',
      bodyRoughness: 0.66,
      bodyMetalness: 0.05,
      bandRoughness: 0.34,
      bandMetalness: 0.78,
      finish: 'satin',
      wearRatio: 0.2,
      rustRatio: 0.05,
      colorVariation: 0.18,
    },
  },
  {
    id: 'retrofuturist-capsule',
    name: 'Barril Cápsula Retrofuturista',
    description: 'Cápsula espacial de armazenamento de 0.84 m em esmalte creme, cintas cromadas, tampa laranja removível e luzes âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-retrofuturist-capsule',
    parameters: {
      variant: 'metal',
      profileCurve: 'classic-sine',
      heightMeters: 0.84,
      endRadiusMeters: 0.25,
      bulgeRatio: 1.18,
      wallThicknessMeters: 0.018,
      bandCount: 3,
      bandWidthMeters: 0.038,
      bandThicknessMeters: 0.01,
      topStyle: 'removable',
      bodyMaterial: 'metal-painted',
      bodyColor: '#e6dac4',
      bandMaterial: 'metal-steel',
      bandColor: '#ccd3da',
      bodyRoughness: 0.24,
      bodyMetalness: 0.2,
      bandRoughness: 0.14,
      bandMetalness: 0.95,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.05,
      rustRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-boiler',
    name: 'Barril Caldeira Steampunk',
    description: 'Caldeira vertical vitoriana de 0.86 m em cobre polido com 4 cintas rebitadas de latão, manômetro frontal, tubo de vapor lateral e válvula rubi.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'barrel-steampunk-boiler',
    parameters: {
      variant: 'metal',
      profileCurve: 'classic-sine',
      heightMeters: 0.86,
      endRadiusMeters: 0.26,
      bulgeRatio: 1.14,
      wallThicknessMeters: 0.018,
      bandCount: 4,
      bandWidthMeters: 0.036,
      bandThicknessMeters: 0.01,
      topStyle: 'closed',
      bodyMaterial: 'metal-painted',
      bodyColor: '#9c522d',
      bandMaterial: 'metal-steel',
      bandColor: '#b58d3d',
      bodyRoughness: 0.34,
      bodyMetalness: 0.86,
      bandRoughness: 0.3,
      bandMetalness: 0.9,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.18,
      rustRatio: 0.04,
      colorVariation: 0.05,
    },
  },
] as const;

export function createDefaultBarrelRecipe(
  lod: AssetLod = 0,
  seed = DEFAULT_SEED,
): AssetRecipe<BarrelParameters> {
  const firstPreset = BARREL_PRESETS.find((preset) => preset.id === 'medieval-oak') ?? BARREL_PRESETS[0];
  const mergedParams: BarrelParameters = firstPreset
    ? ({ ...BARREL_DEFAULT_PARAMETERS, ...firstPreset.parameters } as BarrelParameters)
    : { ...BARREL_DEFAULT_PARAMETERS };
  return createCanonicalDefaultRecipe({
    generatorId: BARREL_GENERATOR_ID,
    generatorVersion: BARREL_GENERATOR_VERSION,
    seed,
    designStyle: firstPreset ? firstPreset.designStyle : 'neutral',
    artisticStyle: firstPreset ? firstPreset.artisticStyle : 'realistic-pbr',
    lod,
    ...(firstPreset ? { presetId: firstPreset.id } : {}),
    parameters: mergedParams,
  });
}
