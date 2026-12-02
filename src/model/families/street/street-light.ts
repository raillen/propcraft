import { RECIPE_SCHEMA_VERSION } from '../../../app-version';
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

export const STREET_LIGHT_GENERATOR_ID = 'street.street-light';
export const STREET_LIGHT_GENERATOR_VERSION = 1;

export type StreetLightHeadStyle = 'led' | 'lantern' | 'globe';
export type StreetLightMountStyle = 'flanged' | 'embedded';

export interface StreetLightParameters extends ParameterRecord {
  readonly heightMeters: number;
  readonly baseRadiusMeters: number;
  readonly poleRadiusMeters: number;
  readonly taperRatio: number;
  readonly armCount: number;
  readonly armReachMeters: number;
  readonly headStyle: StreetLightHeadStyle;
  readonly headWidthMeters: number;
  readonly emissionStrength: number;
  readonly mountStyle: StreetLightMountStyle;
  readonly poleMaterial: MaterialPresetId;
  readonly poleColor: string;
  readonly headMaterial: MaterialPresetId;
  readonly headColor: string;
  readonly diffuserColor: string;
  readonly poleRoughness: number;
  readonly poleMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const POLE_MATERIALS = [
  { value: 'metal-iron', label: 'Cast Iron', weight: 3.0 },
  { value: 'metal-steel', label: 'Galvanized Steel', weight: 2.8 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 2.4 },
  { value: 'metal-oxidized', label: 'Weathered Bronze', weight: 1.6 },
  { value: 'stone-marble', label: 'Concrete Column', weight: 1.2 },
] as const;

const HEAD_MATERIALS = [
  { value: 'metal-iron', label: 'Cast Iron', weight: 2.8 },
  { value: 'metal-steel', label: 'Anodized Aluminum', weight: 3.0 },
  { value: 'metal-painted', label: 'Painted Housing', weight: 2.2 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 1.2 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2.8 },
  { value: 'satin', label: 'Satin', weight: 2.8 },
  { value: 'raw', label: 'Raw', weight: 1.8 },
  { value: 'gloss', label: 'Gloss', weight: 0.7 },
] as const;

export const STREET_LIGHT_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'headStyle',
    type: 'enum',
    label: 'Luminaire Style',
    description: 'Lamp head design: modern LED cobra head, classic heritage lantern, or opal boulevard globe.',
    defaultValue: 'led',
    group: 'structure',
    choices: [
      { value: 'led', label: 'Modern LED', weight: 3.0 },
      { value: 'lantern', label: 'Classic Lantern', weight: 2.6 },
      { value: 'globe', label: 'Opal Globe', weight: 2.4 },
    ],
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.headStyle',
  },
  {
    key: 'mountStyle',
    type: 'enum',
    label: 'Base Mount',
    description: 'Ground anchoring style: bolted flange plate or embedded concrete/iron plinth.',
    defaultValue: 'flanged',
    group: 'structure',
    choices: [
      { value: 'flanged', label: 'Bolted Flange', weight: 3.0 },
      { value: 'embedded', label: 'Embedded Plinth', weight: 2.2 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.mount',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Total vertical height from ground (Y=0) to the luminaire mounting apex.',
    unit: 'm',
    min: 1.5,
    max: 10.0,
    step: 0.05,
    defaultValue: 4.0,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.dimensions',
  },
  {
    key: 'baseRadiusMeters',
    type: 'float',
    label: 'Base Radius',
    description: 'Outer radius of the decorative pedestal base / ground flange.',
    unit: 'm',
    min: 0.08,
    max: 0.45,
    step: 0.01,
    defaultValue: 0.18,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['poleRadiusMeters'],
    subSeedComponent: 'light.base',
  },
  {
    key: 'poleRadiusMeters',
    type: 'float',
    label: 'Pole Lower Radius',
    description: 'Lower radius of the tapered main pole shaft.',
    unit: 'm',
    min: 0.025,
    max: 0.18,
    step: 0.005,
    defaultValue: 0.065,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseRadiusMeters'],
    subSeedComponent: 'light.pole',
  },
  {
    key: 'taperRatio',
    type: 'float',
    label: 'Shaft Taper Ratio',
    description: 'Ratio of top pole radius relative to lower pole radius.',
    min: 0.35,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.65,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.pole',
  },
  {
    key: 'armCount',
    type: 'int',
    label: 'Arm Count',
    description: 'Number of symmetrical radial luminaire arms distributed around the pole top.',
    min: 1,
    max: 3,
    step: 1,
    defaultValue: 1,
    group: 'modules',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['armReachMeters', 'headWidthMeters'],
    subSeedComponent: 'light.arms',
  },
  {
    key: 'armReachMeters',
    type: 'float',
    label: 'Arm Reach',
    description: 'Horizontal cantilevered reach from pole center to each luminaire center.',
    unit: 'm',
    min: 0.2,
    max: 2.0,
    step: 0.05,
    defaultValue: 0.8,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['armCount', 'headWidthMeters', 'heightMeters'],
    subSeedComponent: 'light.arms',
  },
  {
    key: 'headWidthMeters',
    type: 'float',
    label: 'Luminaire Width',
    description: 'Characteristic width/diameter of each luminaire head.',
    unit: 'm',
    min: 0.12,
    max: 0.6,
    step: 0.01,
    defaultValue: 0.26,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['armCount', 'armReachMeters'],
    subSeedComponent: 'light.head',
  },
  {
    key: 'emissionStrength',
    type: 'float',
    label: 'Lamp Glow Intensity',
    description: 'Visual emissive brightness of the luminaire lens / bulb core (0 = off).',
    min: 0,
    max: 4.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.emissive',
  },
  {
    key: 'poleMaterial',
    type: 'enum',
    label: 'Pole & Base Material',
    description: 'Surface material of the main shaft, pedestal base, and arms.',
    defaultValue: 'metal-steel',
    group: 'materials',
    choices: POLE_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.materials',
  },
  {
    key: 'poleColor',
    type: 'color',
    label: 'Pole Color',
    description: 'Base albedo tint for the pole, base, and bracket arms.',
    defaultValue: '#5c6670',
    group: 'appearance',
    palette: ['#5c6670', '#252a30', '#1f362c', '#8f98a2', '#4a4035', '#9c9e9a'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.colors',
  },
  {
    key: 'headMaterial',
    type: 'enum',
    label: 'Luminaire Housing Material',
    description: 'Material for the top housing hood, cooling fins, or lantern cage.',
    defaultValue: 'metal-steel',
    group: 'materials',
    choices: HEAD_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.materials',
  },
  {
    key: 'headColor',
    type: 'color',
    label: 'Housing Color',
    description: 'Color tint of the luminaire hood.',
    defaultValue: '#3a424c',
    group: 'appearance',
    palette: ['#3a424c', '#22272c', '#7c8590', '#20382e', '#8b6e3c'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.colors',
  },
  {
    key: 'diffuserColor',
    type: 'color',
    label: 'Light / Diffuser Tint',
    description: 'Tint of the glowing lamp lens, opal globe, or warm lantern bulb.',
    defaultValue: '#fff3d1',
    group: 'appearance',
    palette: ['#fff3d1', '#e8f4ff', '#ffd28a', '#fff8eb', '#ffba5c'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.colors',
  },
  {
    key: 'poleRoughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Micro-surface roughness of the metallic pole and housing.',
    min: 0.15,
    max: 0.9,
    step: 0.01,
    defaultValue: 0.42,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.finish',
  },
  {
    key: 'poleMetalness',
    type: 'float',
    label: 'Pole Metalness',
    description: 'Metallic reflectance of the pole and arms.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.84,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Tiling scale for metal grain or patina.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.finish',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Global sheen profile.',
    defaultValue: 'satin',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'light.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Weathering & Patina',
    description: 'Outdoor oxidation and weathering near the base.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.22,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Tonal Variation',
    description: 'Subtle tonal variation across parts.',
    min: 0,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.05,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'light.wear',
  },
];

export const STREET_LIGHT_DEFAULT_PARAMETERS: StreetLightParameters = {
  heightMeters: 4.0,
  baseRadiusMeters: 0.18,
  poleRadiusMeters: 0.065,
  taperRatio: 0.65,
  armCount: 1,
  armReachMeters: 0.8,
  headStyle: 'led',
  headWidthMeters: 0.26,
  emissionStrength: 1.0,
  mountStyle: 'flanged',
  poleMaterial: 'metal-steel',
  poleColor: '#5c6670',
  headMaterial: 'metal-steel',
  headColor: '#3a424c',
  diffuserColor: '#fff3d1',
  poleRoughness: 0.42,
  poleMetalness: 0.84,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.22,
  colorVariation: 0.05,
};

export function validateStreetLightSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as StreetLightParameters;
  const diagnostics: Diagnostic[] = [];

  if (p.baseRadiusMeters <= p.poleRadiusMeters + 0.005) {
    diagnostics.push({
      code: 'LIGHT_BASE_NARROWER_THAN_POLE',
      severity: 'error',
      path: 'parameters.baseRadiusMeters',
      relatedPaths: ['parameters.poleRadiusMeters'],
      message: `O raio da base (${(p.baseRadiusMeters * 100).toFixed(1)} cm) precisa ser maior que o raio da haste (${(p.poleRadiusMeters * 100).toFixed(1)} cm) para sustentar o poste.`,
      hint: 'Aumente o Raio da Base (Base Radius) ou reduza o Raio da Haste (Pole Lower Radius).',
    });
  }

  if (p.armReachMeters > p.heightMeters * 0.55) {
    diagnostics.push({
      code: 'LIGHT_REACH_TOO_LONG_FOR_HEIGHT',
      severity: 'error',
      path: 'parameters.armReachMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: `O alcance do braço (${p.armReachMeters.toFixed(2)} m) está desproporcional para um poste de ${p.heightMeters.toFixed(2)} m (máximo: ${(p.heightMeters * 0.55).toFixed(2)} m).`,
      hint: 'Reduza o Alcance do Braço (Arm Reach) ou aumente a Altura do poste.',
    });
  }

  if (p.armCount > 1) {
    const chordDistance = 2 * p.armReachMeters * Math.sin(Math.PI / p.armCount);
    const minRequired = p.headWidthMeters + 0.04;
    if (chordDistance <= minRequired) {
      diagnostics.push({
        code: 'LIGHT_HEADS_COLLIDE',
        severity: 'error',
        path: 'parameters.armReachMeters',
        relatedPaths: ['parameters.armCount', 'parameters.headWidthMeters'],
        message: `Com ${p.armCount} braços de alcance ${p.armReachMeters.toFixed(2)} m e luminária de ${(p.headWidthMeters * 100).toFixed(0)} cm, os cabeçotes colidem entre si (distância: ${(chordDistance * 100).toFixed(0)} cm, mínimo: ${(minRequired * 100).toFixed(0)} cm).`,
        hint: 'Aumente o Alcance do Braço (Arm Reach), diminua a Largura da Luminária ou reduza a quantidade de braços.',
      });
    }
  }

  return diagnostics;
}

export interface StreetLightPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly style: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<StreetLightParameters>;
}

export const STREET_LIGHT_PRESETS: readonly StreetLightPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Poste neutro simples de 3.20 m com 1 braço LED desligado e acabamento fosco, pronto para personalizar.',
    style: 'realistic-pbr',
    seed: 'light-base-neutral',
    parameters: {
      heightMeters: 3.2,
      baseRadiusMeters: 0.14,
      poleRadiusMeters: 0.055,
      taperRatio: 0.7,
      armCount: 1,
      armReachMeters: 0.65,
      headStyle: 'led',
      headWidthMeters: 0.22,
      emissionStrength: 0.0,
      mountStyle: 'flanged',
      poleMaterial: 'metal-painted',
      poleColor: '#98a1ac',
      headMaterial: 'metal-painted',
      headColor: '#7e8792',
      diffuserColor: '#e5e9ef',
      poleRoughness: 0.72,
      poleMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'urban-led',
    name: 'Poste Urbano LED',
    description: 'Poste contemporâneo de 4.0 m em aço galvanizado com flange parafusada, braço curvo e luminária LED branca.',
    style: 'realistic-pbr',
    seed: 'light-urban-led',
    parameters: {
      heightMeters: 4.0,
      baseRadiusMeters: 0.18,
      poleRadiusMeters: 0.065,
      taperRatio: 0.65,
      armCount: 1,
      armReachMeters: 0.8,
      headStyle: 'led',
      headWidthMeters: 0.26,
      emissionStrength: 1.4,
      mountStyle: 'flanged',
      poleMaterial: 'metal-steel',
      poleColor: '#5c6670',
      headMaterial: 'metal-steel',
      headColor: '#37404a',
      diffuserColor: '#edf5ff',
      poleRoughness: 0.38,
      poleMetalness: 0.85,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.2,
      colorVariation: 0.04,
    },
  },
  {
    id: 'classic-plaza-lantern',
    name: 'Poste de Praça Clássico (2 Lanternas)',
    description: 'Poste ornamental de ferro fundido 2.80 m com base escalonada, 2 lanternas coloniais envidraçadas e luz âmbar.',
    style: 'realistic-pbr',
    seed: 'light-classic-plaza',
    parameters: {
      heightMeters: 2.8,
      baseRadiusMeters: 0.2,
      poleRadiusMeters: 0.065,
      taperRatio: 0.6,
      armCount: 2,
      armReachMeters: 0.45,
      headStyle: 'lantern',
      headWidthMeters: 0.24,
      emissionStrength: 1.8,
      mountStyle: 'flanged',
      poleMaterial: 'metal-iron',
      poleColor: '#22272c',
      headMaterial: 'metal-iron',
      headColor: '#1e2328',
      diffuserColor: '#ffd485',
      poleRoughness: 0.46,
      poleMetalness: 0.82,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.28,
      colorVariation: 0.05,
    },
  },
  {
    id: 'boulevard-double-led',
    name: 'Poste Boulevard Duplo (6.5 m)',
    description: 'Poste alto de avenida de 6.50 m com braço duplo simétrico de 1.20 m e luminárias LED de alta potência.',
    style: 'realistic-pbr',
    seed: 'light-boulevard-double',
    parameters: {
      heightMeters: 6.5,
      baseRadiusMeters: 0.24,
      poleRadiusMeters: 0.095,
      taperRatio: 0.55,
      armCount: 2,
      armReachMeters: 1.2,
      headStyle: 'led',
      headWidthMeters: 0.32,
      emissionStrength: 1.8,
      mountStyle: 'flanged',
      poleMaterial: 'metal-steel',
      poleColor: '#76808a',
      headMaterial: 'metal-steel',
      headColor: '#48525d',
      diffuserColor: '#f0f7ff',
      poleRoughness: 0.34,
      poleMetalness: 0.88,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.03,
    },
  },
  {
    id: 'park-globe-trio',
    name: 'Poste Globo Triplo de Parque',
    description: 'Luminária de alameda 3.60 m em verde-escuro com 3 braços a 120° e globos opalescentes quentes.',
    style: 'realistic-pbr',
    seed: 'light-park-globe-trio',
    parameters: {
      heightMeters: 3.6,
      baseRadiusMeters: 0.21,
      poleRadiusMeters: 0.07,
      taperRatio: 0.6,
      armCount: 3,
      armReachMeters: 0.45,
      headStyle: 'globe',
      headWidthMeters: 0.28,
      emissionStrength: 1.6,
      mountStyle: 'embedded',
      poleMaterial: 'metal-painted',
      poleColor: '#1f3b2e',
      headMaterial: 'metal-iron',
      headColor: '#1d2422',
      diffuserColor: '#fff1cc',
      poleRoughness: 0.42,
      poleMetalness: 0.62,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.22,
      colorVariation: 0.04,
    },
  },
  {
    id: 'heritage-single-lantern',
    name: 'Lampião Colonial Estilizado',
    description: 'Poste de calçada estilizado de 3.20 m em bronze oxidado com 1 braço curvo e lanterna quente.',
    style: 'stylized-hq',
    seed: 'light-heritage-single',
    parameters: {
      heightMeters: 3.2,
      baseRadiusMeters: 0.22,
      poleRadiusMeters: 0.075,
      taperRatio: 0.6,
      armCount: 1,
      armReachMeters: 0.55,
      headStyle: 'lantern',
      headWidthMeters: 0.3,
      emissionStrength: 2.2,
      mountStyle: 'embedded',
      poleMaterial: 'metal-oxidized',
      poleColor: '#4a4338',
      headMaterial: 'fantasy-ornate',
      headColor: '#78623b',
      diffuserColor: '#ffcb70',
      poleRoughness: 0.54,
      poleMetalness: 0.72,
      textureScale: 0.9,
      finish: 'satin',
      wearRatio: 0.35,
      colorVariation: 0.08,
    },
  },
  {
    id: 'retrofuturist-orbital-globe',
    name: 'Poste Orbital Saturno Retrofuturista',
    description: 'Poste Space-Age de 3.80 m com base tulipa cromada, 2 globos luminosos com anéis orbitais de Saturno e indicador âmbar na haste.',
    style: 'retro-futurist',
    seed: 'light-retrofuturist-orbital',
    parameters: {
      heightMeters: 3.8,
      baseRadiusMeters: 0.22,
      poleRadiusMeters: 0.07,
      taperRatio: 0.6,
      armCount: 2,
      armReachMeters: 0.55,
      headStyle: 'globe',
      headWidthMeters: 0.32,
      emissionStrength: 1.9,
      mountStyle: 'flanged',
      poleMaterial: 'metal-steel',
      poleColor: '#ccd3da',
      headMaterial: 'metal-painted',
      headColor: '#e6dac4',
      diffuserColor: '#ffb347',
      poleRoughness: 0.2,
      poleMetalness: 0.92,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.05,
      colorVariation: 0.02,
    },
  },
];

export function createDefaultStreetLightRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<StreetLightParameters> {
  const showcase = STREET_LIGHT_PRESETS.find((p) => p.id === 'urban-led') ?? STREET_LIGHT_PRESETS[0];
  const parameters: StreetLightParameters = showcase
    ? ({ ...STREET_LIGHT_DEFAULT_PARAMETERS, ...showcase.parameters } as StreetLightParameters)
    : { ...STREET_LIGHT_DEFAULT_PARAMETERS };

  return {
    schemaVersion: RECIPE_SCHEMA_VERSION,
    generatorId: STREET_LIGHT_GENERATOR_ID,
    generatorVersion: STREET_LIGHT_GENERATOR_VERSION,
    seed,
    style: showcase?.style ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'urban-led',
    lockedParameters: [],
    parameters,
  };
}
