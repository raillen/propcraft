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

export const STREET_BIN_GENERATOR_ID = 'street.street-bin';
export const STREET_BIN_GENERATOR_VERSION = 1;

export type StreetBinVariant = 'cylindrical' | 'rectangular' | 'mounted';
export type StreetBinLidStyle = 'open' | 'swing' | 'hinged';

export interface StreetBinParameters extends ParameterRecord {
  readonly heightMeters: number;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly wallThicknessMeters: number;
  readonly variant: StreetBinVariant;
  readonly lidStyle: StreetBinLidStyle;
  readonly lidAngleDegrees: number;
  readonly slotCount: number;
  readonly mountHeightMeters: number;
  readonly hasLiner: boolean;
  readonly shellMaterial: MaterialPresetId;
  readonly shellColor: string;
  readonly lidMaterial: MaterialPresetId;
  readonly lidColor: string;
  readonly linerMaterial: MaterialPresetId;
  readonly linerColor: string;
  readonly metalMaterial: MaterialPresetId;
  readonly metalColor: string;
  readonly shellRoughness: number;
  readonly metalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BIN_SHELL_MATERIALS = [
  { value: 'metal-painted', label: 'Painted Steel', weight: 3.0 },
  { value: 'metal-iron', label: 'Cast Iron', weight: 2.4 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.2 },
  { value: 'plastic-molded', label: 'Molded Polymer', weight: 2.2 },
  { value: 'wood-rustic', label: 'Timber Slatted', weight: 1.6 },
  { value: 'stone-marble', label: 'Precast Concrete', weight: 1.4 },
] as const;

const BIN_METAL_MATERIALS = [
  { value: 'metal-iron', label: 'Forged Iron', weight: 2.8 },
  { value: 'metal-steel', label: 'Galvanized Steel', weight: 2.8 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 2.2 },
  { value: 'metal-chrome', label: 'Stainless Steel', weight: 1.4 },
] as const;

const BIN_LINER_MATERIALS = [
  { value: 'plastic-molded', label: 'Heavy Trash Bag', weight: 3.5 },
  { value: 'metal-steel', label: 'Galvanized Insert', weight: 1.5 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2.8 },
  { value: 'satin', label: 'Satin', weight: 2.8 },
  { value: 'raw', label: 'Raw', weight: 1.8 },
  { value: 'gloss', label: 'Gloss', weight: 0.9 },
] as const;

export const STREET_BIN_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'variant',
    type: 'enum',
    label: 'Bin Variant',
    description: 'Silhouette and support style: cylindrical street drum, rectangular recycling station, or pole-mounted bin.',
    defaultValue: 'cylindrical',
    group: 'structure',
    choices: [
      { value: 'cylindrical', label: 'Cylindrical Drum', weight: 3.0 },
      { value: 'rectangular', label: 'Rectangular / Selective', weight: 2.6 },
      { value: 'mounted', label: 'Pole-Mounted', weight: 2.2 },
    ],
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.variant',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Total Height',
    description: 'Total vertical height from ground (Y=0) to top rim or closed lid.',
    unit: 'm',
    min: 0.35,
    max: 1.3,
    step: 0.01,
    defaultValue: 0.85,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bin.dimensions',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Outer width along X axis (equals diameter on cylindrical bins).',
    unit: 'm',
    min: 0.25,
    max: 0.95,
    step: 0.01,
    defaultValue: 0.42,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bin.dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Outer depth along Z axis (must match Width on cylindrical bins).',
    unit: 'm',
    min: 0.25,
    max: 0.95,
    step: 0.01,
    defaultValue: 0.42,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['variant', 'widthMeters'],
    subSeedComponent: 'bin.dimensions',
  },
  {
    key: 'wallThicknessMeters',
    type: 'float',
    label: 'Wall Thickness',
    description: 'Shell and internal divider thickness preserving a real hollow interior.',
    unit: 'm',
    min: 0.004,
    max: 0.04,
    step: 0.001,
    defaultValue: 0.015,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['widthMeters', 'depthMeters'],
    subSeedComponent: 'bin.wall',
  },
  {
    key: 'slotCount',
    type: 'int',
    label: 'Compartments',
    description: 'Number of side-by-side sorting compartments (rectangular variant only).',
    min: 1,
    max: 3,
    step: 1,
    defaultValue: 1,
    group: 'structure',
    visibleWhen: (p) => p['variant'] === 'rectangular',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['variant', 'widthMeters', 'wallThicknessMeters'],
    subSeedComponent: 'bin.slots',
  },
  {
    key: 'mountHeightMeters',
    type: 'float',
    label: 'Mount Clearance',
    description: 'Height from ground (Y=0) to the bottom of the suspended pole-mounted bin.',
    unit: 'm',
    min: 0.1,
    max: 0.6,
    step: 0.01,
    defaultValue: 0.2,
    group: 'geometry',
    visibleWhen: (p) => p['variant'] === 'mounted',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['variant', 'heightMeters'],
    subSeedComponent: 'bin.mount',
  },
  {
    key: 'lidStyle',
    type: 'enum',
    label: 'Lid Style',
    description: 'Top enclosure: open rim, hooded swing-flap canopy, or rear-hinged lid.',
    defaultValue: 'open',
    group: 'modules',
    choices: [
      { value: 'open', label: 'Open Top', weight: 3.0 },
      { value: 'swing', label: 'Hooded / Swing Flap', weight: 2.6 },
      { value: 'hinged', label: 'Hinged Lid', weight: 2.2 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.lid',
  },
  {
    key: 'lidAngleDegrees',
    type: 'float',
    label: 'Lid Open Angle',
    description: 'Articulation angle of the rear-hinged lid.',
    unit: '°',
    min: 0,
    max: 100,
    step: 1,
    defaultValue: 0,
    group: 'modules',
    visibleWhen: (p) => p['lidStyle'] === 'hinged',
    affects: 'geometry',
    randomPolicy: 'uniform',
    dependencies: ['lidStyle'],
    subSeedComponent: 'bin.pose',
  },
  {
    key: 'hasLiner',
    type: 'bool',
    label: 'Inner Liner Bag',
    description: 'Adds a sculpted inner trash bag tucked inside the cavity with a folded collar.',
    defaultValue: true,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.liner',
  },
  {
    key: 'shellMaterial',
    type: 'enum',
    label: 'Shell Material',
    description: 'Primary material of the bin body.',
    defaultValue: 'metal-painted',
    group: 'materials',
    choices: BIN_SHELL_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.materials',
  },
  {
    key: 'shellColor',
    type: 'color',
    label: 'Shell Color',
    description: 'Base albedo tint for the outer bin shell.',
    defaultValue: '#2d5742',
    group: 'appearance',
    palette: ['#2d5742', '#3a424d', '#285a8c', '#c85828', '#8d6442', '#b8b9b5'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.colors',
  },
  {
    key: 'lidMaterial',
    type: 'enum',
    label: 'Lid & Rim Material',
    description: 'Material for the top collar rim, canopy hood, or hinged lid.',
    defaultValue: 'metal-iron',
    group: 'materials',
    choices: BIN_METAL_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.materials',
  },
  {
    key: 'lidColor',
    type: 'color',
    label: 'Lid & Rim Color',
    description: 'Color tint for the rim or lid.',
    defaultValue: '#282d33',
    group: 'appearance',
    palette: ['#282d33', '#1f4232', '#9ea6b0', '#244e78', '#d07d1f'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.colors',
  },
  {
    key: 'linerMaterial',
    type: 'enum',
    label: 'Liner Material',
    description: 'Surface material for the internal bag liner.',
    defaultValue: 'plastic-molded',
    group: 'materials',
    choices: BIN_LINER_MATERIALS,
    visibleWhen: (p) => p['hasLiner'] === true,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.materials',
  },
  {
    key: 'linerColor',
    type: 'color',
    label: 'Liner Color',
    description: 'Color tint of the internal liner bag.',
    defaultValue: '#252930',
    group: 'appearance',
    visibleWhen: (p) => p['hasLiner'] === true,
    palette: ['#252930', '#334b63', '#3b3f46', '#7b8794'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.colors',
  },
  {
    key: 'metalMaterial',
    type: 'enum',
    label: 'Mount / Hardware Material',
    description: 'Material for mounting post, clamps, hinges, and reinforcement bands.',
    defaultValue: 'metal-steel',
    group: 'materials',
    choices: BIN_METAL_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.materials',
  },
  {
    key: 'metalColor',
    type: 'color',
    label: 'Mount / Hardware Color',
    description: 'Color tint for structural steel supports and hinges.',
    defaultValue: '#66707a',
    group: 'appearance',
    palette: ['#66707a', '#2c3138', '#9aa3ad'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bin.colors',
  },
  {
    key: 'shellRoughness',
    type: 'float',
    label: 'Shell Roughness',
    description: 'Surface roughness of the bin body.',
    min: 0.15,
    max: 0.95,
    step: 0.01,
    defaultValue: 0.48,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bin.finish',
  },
  {
    key: 'metalness',
    type: 'float',
    label: 'Metalness',
    description: 'Metallic reflectance for steel shells and hardware.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.6,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bin.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Tiling multiplier for procedural grain.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bin.finish',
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
    subSeedComponent: 'bin.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Urban Weathering',
    description: 'Controlled street scuffs and wear.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.25,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bin.wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Tonal Variation',
    description: 'Subtle deterministic tonal shift across panels.',
    min: 0,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.06,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bin.wear',
  },
];

export const STREET_BIN_DEFAULT_PARAMETERS: StreetBinParameters = {
  heightMeters: 0.85,
  widthMeters: 0.42,
  depthMeters: 0.42,
  wallThicknessMeters: 0.015,
  variant: 'cylindrical',
  lidStyle: 'open',
  lidAngleDegrees: 0,
  slotCount: 1,
  mountHeightMeters: 0.2,
  hasLiner: true,
  shellMaterial: 'metal-painted',
  shellColor: '#2d5742',
  lidMaterial: 'metal-iron',
  lidColor: '#282d33',
  linerMaterial: 'plastic-molded',
  linerColor: '#252930',
  metalMaterial: 'metal-steel',
  metalColor: '#66707a',
  shellRoughness: 0.48,
  metalness: 0.6,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.25,
  colorVariation: 0.06,
};

export function validateStreetBinSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as StreetBinParameters;
  const diagnostics: Diagnostic[] = [];

  const minPlan = Math.min(p.widthMeters, p.depthMeters);
  if (p.wallThicknessMeters >= minPlan / 4) {
    diagnostics.push({
      code: 'BIN_WALL_TOO_THICK',
      severity: 'error',
      path: 'parameters.wallThicknessMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.depthMeters'],
      message: `A espessura da parede (${(p.wallThicknessMeters * 100).toFixed(1)} cm) é grande demais para a largura/profundidade da lixeira (máximo: ${((minPlan / 4) * 100).toFixed(1)} cm).`,
      hint: 'Diminua a Espessura da Parede (Wall Thickness) ou aumente a Largura e Profundidade.',
    });
  }

  if (p.variant === 'cylindrical' && Math.abs(p.widthMeters - p.depthMeters) > 0.01) {
    diagnostics.push({
      code: 'BIN_CYLINDRICAL_NON_SQUARE',
      severity: 'error',
      path: 'parameters.depthMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.variant'],
      message: `A lixeira cilíndrica exige Largura (${p.widthMeters.toFixed(2)} m) igual à Profundidade (${p.depthMeters.toFixed(2)} m) para manter seção circular.`,
      hint: 'Iguale Largura e Profundidade ou troque a variante para Retangular.',
    });
  }

  if (p.variant === 'cylindrical' && p.slotCount > 1) {
    diagnostics.push({
      code: 'BIN_CYLINDRICAL_MULTI_SLOT',
      severity: 'error',
      path: 'parameters.slotCount',
      relatedPaths: ['parameters.variant'],
      message: `Lixeiras cilíndricas suportam apenas 1 compartimento (você selecionou ${p.slotCount}).`,
      hint: 'Ajuste Compartimentos para 1 ou mude a variante para Retangular / Seletiva.',
    });
  }

  if (p.variant === 'mounted' && p.slotCount > 1) {
    diagnostics.push({
      code: 'BIN_MOUNTED_MULTI_SLOT',
      severity: 'error',
      path: 'parameters.slotCount',
      relatedPaths: ['parameters.variant'],
      message: `Lixeiras montadas em poste suportam apenas 1 compartimento (você selecionou ${p.slotCount}).`,
      hint: 'Ajuste Compartimentos para 1 ou mude a variante para Retangular / Seletiva.',
    });
  }

  if (p.variant === 'rectangular') {
    const slotInnerW =
      (p.widthMeters - (p.slotCount + 1) * p.wallThicknessMeters) / Math.max(1, p.slotCount);
    if (slotInnerW < 0.12) {
      diagnostics.push({
        code: 'BIN_SLOT_TOO_NARROW',
        severity: 'error',
        path: 'parameters.slotCount',
        relatedPaths: ['parameters.widthMeters', 'parameters.wallThicknessMeters'],
        message: `Com ${p.slotCount} compartimentos em ${p.widthMeters.toFixed(2)} m de largura, cada seção interna ficou com apenas ${(slotInnerW * 100).toFixed(1)} cm (mínimo: 12 cm).`,
        hint: 'Aumente a Largura Total da lixeira ou reduza o número de Compartimentos.',
      });
    }
  }

  if (p.variant === 'mounted' && p.mountHeightMeters > p.heightMeters - 0.2) {
    diagnostics.push({
      code: 'BIN_MOUNT_HEIGHT_TOO_HIGH',
      severity: 'error',
      path: 'parameters.mountHeightMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: `A altura de montagem no poste (${(p.mountHeightMeters * 100).toFixed(0)} cm) deixou menos de 20 cm úteis para o cesto da lixeira.`,
      hint: 'Reduza a Altura de Montagem (Mount Clearance) ou aumente a Altura Total.',
    });
  }

  return diagnostics;
}

export interface StreetBinPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<StreetBinParameters>;
}

export const STREET_BIN_PRESETS: readonly StreetBinPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Lixeira cilíndrica neutra aberta sem saco interno ou desgaste, pronta para personalizar.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-base-neutral',
    parameters: {
      heightMeters: 0.78,
      widthMeters: 0.4,
      depthMeters: 0.4,
      wallThicknessMeters: 0.014,
      variant: 'cylindrical',
      lidStyle: 'open',
      lidAngleDegrees: 0,
      slotCount: 1,
      mountHeightMeters: 0.2,
      hasLiner: false,
      shellMaterial: 'metal-painted',
      shellColor: '#a6adb7',
      lidMaterial: 'metal-painted',
      lidColor: '#8d95a1',
      linerMaterial: 'plastic-molded',
      linerColor: '#48505a',
      metalMaterial: 'metal-steel',
      metalColor: '#7c8591',
      shellRoughness: 0.72,
      metalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'park-cylindrical',
    name: 'Lixeira de Praça Cilíndrica',
    description: 'Lixeira urbana cilíndrica verde-parque 0.85 m aberta com anéis metálicos, aro superior e saco interno.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-park-cylindrical',
    parameters: {
      heightMeters: 0.85,
      widthMeters: 0.42,
      depthMeters: 0.42,
      wallThicknessMeters: 0.015,
      variant: 'cylindrical',
      lidStyle: 'open',
      lidAngleDegrees: 0,
      slotCount: 1,
      mountHeightMeters: 0.2,
      hasLiner: true,
      shellMaterial: 'metal-painted',
      shellColor: '#2d5742',
      lidMaterial: 'metal-iron',
      lidColor: '#252a30',
      linerMaterial: 'plastic-molded',
      linerColor: '#22262c',
      metalMaterial: 'metal-steel',
      metalColor: '#66707a',
      shellRoughness: 0.46,
      metalness: 0.55,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.24,
      colorVariation: 0.06,
    },
  },
  {
    id: 'selective-recycling-3',
    name: 'Estação Seletiva (3 Seções)',
    description: 'Lixeira retangular modular de 0.90 m com 3 compartimentos independentes, divisórias reais e aros codificados.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-selective-3',
    parameters: {
      heightMeters: 0.88,
      widthMeters: 0.9,
      depthMeters: 0.4,
      wallThicknessMeters: 0.016,
      variant: 'rectangular',
      lidStyle: 'swing',
      lidAngleDegrees: 0,
      slotCount: 3,
      mountHeightMeters: 0.2,
      hasLiner: true,
      shellMaterial: 'metal-steel',
      shellColor: '#adb5bf',
      lidMaterial: 'metal-iron',
      lidColor: '#2d333b',
      linerMaterial: 'plastic-molded',
      linerColor: '#232830',
      metalMaterial: 'metal-steel',
      metalColor: '#76808a',
      shellRoughness: 0.34,
      metalness: 0.82,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.04,
    },
  },
  {
    id: 'pole-mounted-urban',
    name: 'Lixeira de Poste',
    description: 'Cesto urbano 0.32 × 0.30 m suspenso em poste metálico com abraçadeiras, cobertura anti-chuva e saco interno.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-pole-mounted',
    parameters: {
      heightMeters: 0.96,
      widthMeters: 0.32,
      depthMeters: 0.3,
      wallThicknessMeters: 0.012,
      variant: 'mounted',
      lidStyle: 'swing',
      lidAngleDegrees: 0,
      slotCount: 1,
      mountHeightMeters: 0.32,
      hasLiner: true,
      shellMaterial: 'plastic-molded',
      shellColor: '#c95c22',
      lidMaterial: 'metal-iron',
      lidColor: '#2a2f36',
      linerMaterial: 'plastic-molded',
      linerColor: '#22262c',
      metalMaterial: 'metal-steel',
      metalColor: '#7b8590',
      shellRoughness: 0.42,
      metalness: 0.15,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.26,
      colorVariation: 0.04,
    },
  },
  {
    id: 'swing-hood-plaza',
    name: 'Lixeira com Cobertura Basculante',
    description: 'Lixeira cilíndrica de aço escovado com cúpula superior fechada e abertura lateral basculante.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-swing-hood',
    parameters: {
      heightMeters: 0.98,
      widthMeters: 0.44,
      depthMeters: 0.44,
      wallThicknessMeters: 0.014,
      variant: 'cylindrical',
      lidStyle: 'swing',
      lidAngleDegrees: 0,
      slotCount: 1,
      mountHeightMeters: 0.2,
      hasLiner: true,
      shellMaterial: 'metal-iron',
      shellColor: '#343b44',
      lidMaterial: 'metal-steel',
      lidColor: '#98a2ad',
      linerMaterial: 'plastic-molded',
      linerColor: '#242930',
      metalMaterial: 'metal-steel',
      metalColor: '#76808b',
      shellRoughness: 0.44,
      metalness: 0.78,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.2,
      colorVariation: 0.05,
    },
  },
  {
    id: 'hinged-street-container',
    name: 'Lixeira com Tampa Articulada',
    description: 'Contêiner retangular robusto em polímero azul com tampa articulada aberta a 44° revelando cavidade e saco.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-hinged-container',
    parameters: {
      heightMeters: 0.86,
      widthMeters: 0.52,
      depthMeters: 0.46,
      wallThicknessMeters: 0.016,
      variant: 'rectangular',
      lidStyle: 'hinged',
      lidAngleDegrees: 44,
      slotCount: 1,
      mountHeightMeters: 0.2,
      hasLiner: true,
      shellMaterial: 'plastic-molded',
      shellColor: '#27598f',
      lidMaterial: 'metal-painted',
      lidColor: '#1f4570',
      linerMaterial: 'plastic-molded',
      linerColor: '#20242a',
      metalMaterial: 'metal-iron',
      metalColor: '#2f353d',
      shellRoughness: 0.38,
      metalness: 0.1,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.22,
      colorVariation: 0.04,
    },
  },
  {
    id: 'retrofuturist-pod',
    name: 'Lixeira Cápsula Retrofuturista',
    description: 'Lixeira urbana cilíndrica Space-Age de 0.96 m em cápsula creme com aros cromados largos, cúpula basculante laranja e indicador âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-retrofuturist-pod',
    parameters: {
      heightMeters: 0.96,
      widthMeters: 0.44,
      depthMeters: 0.44,
      wallThicknessMeters: 0.015,
      variant: 'cylindrical',
      lidStyle: 'swing',
      lidAngleDegrees: 0,
      slotCount: 1,
      mountHeightMeters: 0.2,
      hasLiner: true,
      shellMaterial: 'metal-painted',
      shellColor: '#e6dac4',
      lidMaterial: 'metal-painted',
      lidColor: '#ca4b16',
      linerMaterial: 'plastic-molded',
      linerColor: '#252930',
      metalMaterial: 'metal-chrome',
      metalColor: '#ccd3da',
      shellRoughness: 0.24,
      metalness: 0.85,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.06,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-pneumatic-bin',
    name: 'Lixeira Pneumática Steampunk',
    description: 'Lixeira urbana cilíndrica vitoriana de 0.98 m em cobre polido com cintas e cúpula de latão, manômetro frontal, tubo de vapor e válvula rubi.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'bin-steampunk-pneumatic',
    parameters: {
      heightMeters: 0.98,
      widthMeters: 0.44,
      depthMeters: 0.44,
      wallThicknessMeters: 0.015,
      variant: 'cylindrical',
      lidStyle: 'swing',
      lidAngleDegrees: 0,
      slotCount: 1,
      mountHeightMeters: 0.2,
      hasLiner: true,
      shellMaterial: 'metal-painted',
      shellColor: '#9c522d',
      lidMaterial: 'metal-steel',
      lidColor: '#c49844',
      linerMaterial: 'plastic-molded',
      linerColor: '#322d2a',
      metalMaterial: 'metal-steel',
      metalColor: '#b58d3d',
      shellRoughness: 0.34,
      metalness: 0.88,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.05,
    },
  },
];

export function createDefaultStreetBinRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<StreetBinParameters> {
  const showcase = STREET_BIN_PRESETS.find((p) => p.id === 'park-cylindrical') ?? STREET_BIN_PRESETS[0];
  const parameters: StreetBinParameters = showcase
    ? ({ ...STREET_BIN_DEFAULT_PARAMETERS, ...showcase.parameters } as StreetBinParameters)
    : { ...STREET_BIN_DEFAULT_PARAMETERS };

  return createCanonicalDefaultRecipe({
    generatorId: STREET_BIN_GENERATOR_ID,
    generatorVersion: STREET_BIN_GENERATOR_VERSION,
    seed,
    designStyle: showcase?.designStyle ?? 'neutral',
    artisticStyle: showcase?.artisticStyle ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'park-cylindrical',
    parameters,
  });
}
