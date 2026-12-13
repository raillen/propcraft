import { createCanonicalDefaultRecipe } from '../../assets/recipe-factory';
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
import type { DesignStyleId } from '../../design-styles/contract';

export const SPEAKER_GENERATOR_ID = 'electronics.speaker';
export const SPEAKER_GENERATOR_VERSION = 1;

export type SpeakerStyle =
  | 'studio-monitor'
  | 'bookshelf'
  | 'floorstanding-tower'
  | 'portable-cylinder'
  | 'vintage-hi-fi';
export type SpeakerDriverConfig = 'full-range' | '2-way' | '3-way';
export type SpeakerGrilleStyle = 'open' | 'cloth-frame' | 'metal-mesh';
export type SpeakerWaveguideStyle = 'flush' | 'elliptical-waveguide' | 'vintage-horn';

export const SPEAKER_MIN_TOWER_HEIGHT_METERS = 0.72;
export const SPEAKER_MAX_COMPACT_HEIGHT_METERS = 0.56;
export const SPEAKER_MAX_PORTABLE_WIDTH_METERS = 0.24;
export const SPEAKER_MIN_THREE_WAY_HEIGHT_METERS = 0.36;

export interface SpeakerParameters extends ParameterRecord {
  readonly speakerStyle: SpeakerStyle;
  readonly driverConfig: SpeakerDriverConfig;
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly depthMeters: number;
  readonly grilleStyle: SpeakerGrilleStyle;
  readonly waveguideStyle: SpeakerWaveguideStyle;
  readonly hasBassPort: boolean;
  readonly hasIsolationStand: boolean;
  readonly isPoweredLit: boolean;
  readonly cabinetMaterial: MaterialPresetId;
  readonly cabinetColor: string;
  readonly baffleMaterial: MaterialPresetId;
  readonly baffleColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const CABINET_MATERIAL_CHOICES = [
  { value: 'wood-dark', label: 'Walnut Veneer', weight: 2.8 },
  { value: 'wood-light', label: 'Birch / Oak Veneer', weight: 1.8 },
  { value: 'plastic-molded', label: 'Damped Acoustic Polymer', weight: 2.4 },
  { value: 'metal-iron', label: 'Matte Black Vinyl / Alloy', weight: 2.4 },
  { value: 'metal-painted', label: 'Lacquer Enamel Cabinet', weight: 1.4 },
] as const;

const BAFFLE_MATERIAL_CHOICES = [
  { value: 'fabric-woven', label: 'Woven Acoustic Cloth', weight: 2.4 },
  { value: 'plastic-molded', label: 'Kevlar / Polymer Cone', weight: 2.6 },
  { value: 'metal-steel', label: 'Perforated Steel Mesh', weight: 1.8 },
  { value: 'metal-iron', label: 'Matte Black Baffle', weight: 2.0 },
  { value: 'fantasy-ornate', label: 'Hammered Brass Cone / Mesh', weight: 0.8 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Brushed Steel Hardware', weight: 2.6 },
  { value: 'metal-chrome', label: 'Polished Chrome Rings', weight: 1.8 },
  { value: 'fantasy-ornate', label: 'Machined Brass / Copper', weight: 1.6 },
  { value: 'plastic-molded', label: 'Satin Polymer Trim', weight: 1.8 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.0 },
  { value: 'matte', label: 'Matte', weight: 2.8 },
  { value: 'gloss', label: 'Gloss', weight: 1.2 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const SPEAKER_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'speakerStyle',
    type: 'enum',
    label: 'Speaker Architecture',
    description:
      'Enclosure class: chamfered active studio monitor, classic 2-way bookshelf, slender floorstanding tower with spike outriggers, portable Bluetooth cylinder, or wide 70s vintage walnut hi-fi monitor.',
    defaultValue: 'studio-monitor',
    choices: [
      { value: 'studio-monitor', label: 'Studio Monitor (Nearfield)', weight: 2.8 },
      { value: 'bookshelf', label: 'Bookshelf Hi-Fi', weight: 2.4 },
      { value: 'floorstanding-tower', label: 'Floorstanding Tower', weight: 2.0 },
      { value: 'portable-cylinder', label: 'Portable Bluetooth Cylinder', weight: 2.0 },
      { value: 'vintage-hi-fi', label: 'Vintage 70s Monitor', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'driverConfig',
    type: 'enum',
    label: 'Acoustic Driver Layout',
    description: 'Single full-range transducer, 2-way woofer + tweeter, or 3-way woofer + midrange + tweeter.',
    defaultValue: '2-way',
    choices: [
      { value: '2-way', label: '2-Way (Woofer + Tweeter)', weight: 3.2 },
      { value: '3-way', label: '3-Way (Woofer + Mid + Tweeter)', weight: 1.8 },
      { value: 'full-range', label: 'Full-Range Driver', weight: 1.4 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['speakerStyle', 'heightMeters'],
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Cabinet Width',
    description: 'Left-to-right width (or outer diameter for portable cylinders).',
    unit: 'm',
    min: 0.09,
    max: 0.44,
    step: 0.01,
    defaultValue: 0.21,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['speakerStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Cabinet Height',
    description: 'Enclosure height excluding lower stand/spike plinth.',
    unit: 'm',
    min: 0.18,
    max: 1.16,
    step: 0.02,
    defaultValue: 0.34,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['speakerStyle', 'driverConfig'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Cabinet Depth',
    description: 'Front-to-back enclosure depth.',
    unit: 'm',
    min: 0.09,
    max: 0.42,
    step: 0.01,
    defaultValue: 0.24,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['speakerStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'grilleStyle',
    type: 'enum',
    label: 'Front Acoustic Grille',
    description: 'Expose open sculpted drivers, add a magnetic woven cloth frame, or fit a perforated steel mesh screen.',
    defaultValue: 'open',
    choices: [
      { value: 'open', label: 'Open Exposed Drivers', weight: 3.0 },
      { value: 'cloth-frame', label: 'Framed Acoustic Cloth', weight: 2.0 },
      { value: 'metal-mesh', label: 'Perforated Metal Mesh', weight: 1.6 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['speakerStyle'] !== 'portable-cylinder',
    dependencies: ['speakerStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'waveguideStyle',
    type: 'enum',
    label: 'Tweeter Waveguide / Horn',
    description:
      'High-frequency acoustic surround: flush ring mount, contoured elliptical waveguide dish, or continuous sectoral vintage horn flare.',
    defaultValue: 'flush',
    choices: [
      { value: 'flush', label: 'Flush Trim Ring', weight: 2.2 },
      { value: 'elliptical-waveguide', label: 'Elliptical Waveguide', weight: 2.8 },
      { value: 'vintage-horn', label: 'Vintage Acoustic Horn', weight: 1.8 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['driverConfig'] !== 'full-range' && p['speakerStyle'] !== 'portable-cylinder',
    dependencies: ['speakerStyle', 'driverConfig'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasBassPort',
    type: 'bool',
    label: 'Bass-Reflex Port',
    description: 'Adds a flared acoustic bass-reflex port tube on front baffle or rear panel.',
    defaultValue: true,
    trueWeight: 0.8,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasIsolationStand',
    type: 'bool',
    label: 'Isolation Stand / Feet',
    description: 'Adds acoustic foam wedge, angled vintage stand, or tower spike outriggers anchored at Y = 0.',
    defaultValue: true,
    trueWeight: 0.78,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredLit',
    type: 'bool',
    label: 'Active Power LED / Ring',
    description: 'Illuminates the front active power indicator LED or illuminated volume dial.',
    defaultValue: true,
    trueWeight: 0.8,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'cabinetMaterial',
    type: 'material',
    label: 'Enclosure Material',
    description: 'Primary material for the acoustic cabinet walls.',
    defaultValue: 'metal-iron',
    choices: CABINET_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'cabinetColor',
    type: 'color',
    label: 'Enclosure Color',
    description: 'Primary cabinet veneer or enclosure finish color.',
    defaultValue: '#22262e',
    palette: ['#22262e', '#5e3922', '#b99466', '#e6e4de', '#1e3c4c', '#3c434d'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'baffleMaterial',
    type: 'material',
    label: 'Cone / Grille Material',
    description: 'Material for acoustic driver cones and removable cloth/mesh grilles.',
    defaultValue: 'plastic-molded',
    choices: BAFFLE_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'baffleColor',
    type: 'color',
    label: 'Cone / Grille Color',
    description: 'Color for woofer/midrange cones or acoustic grille cloth.',
    defaultValue: '#d4a62a',
    palette: ['#1b1f26', '#d4a62a', '#e8e8e4', '#38414e', '#bfa67a', '#b64326'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Hardware & Trim Material',
    description: 'Material for trim rings, waveguides, binding posts, and isolation spikes.',
    defaultValue: 'metal-steel',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Hardware & Trim Color',
    description: 'Finish color for trim rings and isolation feet.',
    defaultValue: '#b4beca',
    palette: ['#b4beca', '#262b33', '#c89c46', '#d8dee6', '#b8683a'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Cabinet finish roughness.',
    unit: 'ratio',
    min: 0.14,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.4,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural wood/cloth grain scale.',
    unit: 'x',
    min: 0.5,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Clear coat finish on the cabinet.',
    defaultValue: 'satin',
    choices: FINISH_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Wear & Patina',
    description: 'Edge patina and cabinet wear.',
    unit: 'ratio',
    min: 0.0,
    max: 1.0,
    step: 0.02,
    defaultValue: 0.04,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Deterministic micro-tint variation.',
    unit: 'ratio',
    min: 0.0,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.03,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
];

export const SPEAKER_DEFAULT_PARAMETERS: SpeakerParameters = {
  speakerStyle: 'studio-monitor',
  driverConfig: '2-way',
  widthMeters: 0.21,
  heightMeters: 0.34,
  depthMeters: 0.24,
  grilleStyle: 'open',
  waveguideStyle: 'flush',
  hasBassPort: true,
  hasIsolationStand: true,
  isPoweredLit: true,
  cabinetMaterial: 'metal-iron',
  cabinetColor: '#22262e',
  baffleMaterial: 'plastic-molded',
  baffleColor: '#d4a62a',
  accentMaterial: 'metal-steel',
  accentColor: '#b4beca',
  roughness: 0.4,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.03,
};

export function validateSpeakerSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const params = {
    ...SPEAKER_DEFAULT_PARAMETERS,
    ...(parameters as Partial<SpeakerParameters>),
  };
  const diagnostics: Diagnostic[] = [];

  if (
    params.speakerStyle === 'floorstanding-tower' &&
    (params.heightMeters < SPEAKER_MIN_TOWER_HEIGHT_METERS - 1e-4 ||
      params.driverConfig === 'full-range')
  ) {
    diagnostics.push({
      code: 'SPEAKER_TOWER_CONSTRAINTS',
      severity: 'error',
      message: `A torre de piso ("floorstanding-tower") exige altura mínima de ${SPEAKER_MIN_TOWER_HEIGHT_METERS.toFixed(2)} m e configuração multivias ("2-way" ou "3-way").`,
      hint: 'Aumente a altura para >= 0,72 m e use 2-way ou 3-way, ou troque para Bookshelf / Studio Monitor.',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.speakerStyle', 'parameters.driverConfig', 'parameters.heightMeters'],
    });
  }

  if (
    (params.speakerStyle === 'studio-monitor' ||
      params.speakerStyle === 'bookshelf' ||
      params.speakerStyle === 'portable-cylinder') &&
    params.heightMeters > SPEAKER_MAX_COMPACT_HEIGHT_METERS + 1e-4
  ) {
    diagnostics.push({
      code: 'SPEAKER_COMPACT_TOO_TALL',
      severity: 'error',
      message: `Caixas compactas ("${params.speakerStyle}") não devem ultrapassar ${SPEAKER_MAX_COMPACT_HEIGHT_METERS.toFixed(2)} m de altura (atual: ${params.heightMeters.toFixed(2)} m).`,
      hint: 'Reduza a altura para <= 0,56 m ou troque para Torre de Piso.',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.speakerStyle', 'parameters.heightMeters'],
    });
  }

  if (
    params.speakerStyle === 'portable-cylinder' &&
    (params.driverConfig !== 'full-range' ||
      params.widthMeters > SPEAKER_MAX_PORTABLE_WIDTH_METERS + 1e-4)
  ) {
    diagnostics.push({
      code: 'SPEAKER_PORTABLE_CONSTRAINTS',
      severity: 'error',
      message: `A caixa Bluetooth cilíndrica portátil exige configuração "full-range" e diâmetro/largura máxima de ${SPEAKER_MAX_PORTABLE_WIDTH_METERS.toFixed(2)} m.`,
      hint: 'Selecione "full-range" e mantenha a largura <= 0,24 m.',
      path: 'parameters.driverConfig',
      relatedPaths: ['parameters.speakerStyle', 'parameters.driverConfig', 'parameters.widthMeters'],
    });
  }

  if (
    params.driverConfig === '3-way' &&
    params.heightMeters < SPEAKER_MIN_THREE_WAY_HEIGHT_METERS - 1e-4
  ) {
    diagnostics.push({
      code: 'SPEAKER_THREE_WAY_MIN_HEIGHT',
      severity: 'error',
      message: `A configuração 3 vias (woofer + médio + tweeter) exige altura mínima de ${SPEAKER_MIN_THREE_WAY_HEIGHT_METERS.toFixed(2)} m para acomodar os três alto-falantes sem colisão.`,
      hint: 'Aumente a altura para >= 0,36 m ou reduza para 2 vias.',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.driverConfig', 'parameters.heightMeters'],
    });
  }

  if (
    (params.driverConfig === 'full-range' || params.speakerStyle === 'portable-cylinder') &&
    params.waveguideStyle !== 'flush'
  ) {
    diagnostics.push({
      code: 'SPEAKER_WAVEGUIDE_INCOMPATIBLE',
      severity: 'error',
      message: `Guias de onda de tweeter e cornetas ("${params.waveguideStyle}") exigem caixa multivias ("2-way" ou "3-way") fora do formato cilíndrico portátil.`,
      hint: 'Selecione "Flush Trim Ring" ou troque a configuração de vias para "2-Way" / "3-Way".',
      path: 'parameters.waveguideStyle',
      relatedPaths: ['parameters.speakerStyle', 'parameters.driverConfig', 'parameters.waveguideStyle'],
    });
  }

  return diagnostics;
}

export interface SpeakerPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<SpeakerParameters>;
}

export const SPEAKER_PRESETS: readonly SpeakerPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Monitor de estúdio 2 vias neutro com cone amarelo âmbar clássico, guia de ondas e base isolante sem desgaste.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-base-neutral-01',
    parameters: {
      speakerStyle: 'studio-monitor',
      driverConfig: '2-way',
      widthMeters: 0.21,
      heightMeters: 0.34,
      depthMeters: 0.24,
      grilleStyle: 'open',
      waveguideStyle: 'elliptical-waveguide',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: true,
      cabinetMaterial: 'metal-iron',
      cabinetColor: '#22262e',
      baffleMaterial: 'plastic-molded',
      baffleColor: '#d4a62a',
      accentMaterial: 'metal-steel',
      accentColor: '#b4beca',
      roughness: 0.4,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'studio-nearfield-white',
    name: 'Monitor de Estúdio Branco & Preto',
    description: 'Active reference nearfield studio monitor with satin alabaster-cone woofer, elliptical tweeter waveguide, and acoustic isolation wedge.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-studio-white-02',
    parameters: {
      speakerStyle: 'studio-monitor',
      driverConfig: '2-way',
      widthMeters: 0.22,
      heightMeters: 0.35,
      depthMeters: 0.25,
      grilleStyle: 'open',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: true,
      cabinetMaterial: 'metal-iron',
      cabinetColor: '#1d2128',
      baffleMaterial: 'plastic-molded',
      baffleColor: '#eceef2',
      accentMaterial: 'metal-steel',
      accentColor: '#b4beca',
      roughness: 0.38,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
  {
    id: 'bookshelf-walnut-hifi',
    name: 'Bookshelf Nogueira Hi-Fi',
    description: 'Warm walnut bookshelf hi-fi monitor with brushed brass trim rings, framed woven acoustic cloth option, and rear binding posts.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-bookshelf-walnut-03',
    parameters: {
      speakerStyle: 'bookshelf',
      driverConfig: '2-way',
      widthMeters: 0.19,
      heightMeters: 0.32,
      depthMeters: 0.25,
      grilleStyle: 'cloth-frame',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: false,
      cabinetMaterial: 'wood-dark',
      cabinetColor: '#5c3924',
      baffleMaterial: 'fabric-woven',
      baffleColor: '#363b42',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'tower-audiophile-3way',
    name: 'Torre Audiófila 3 Vias',
    description: 'Slender 1-meter floorstanding 3-way audiophile tower with twin bass drivers, midrange, dome tweeter, and spiked outrigger plinth.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-tower-3way-04',
    parameters: {
      speakerStyle: 'floorstanding-tower',
      driverConfig: '3-way',
      widthMeters: 0.22,
      heightMeters: 0.98,
      depthMeters: 0.3,
      grilleStyle: 'open',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: true,
      cabinetMaterial: 'wood-dark',
      cabinetColor: '#482d1c',
      baffleMaterial: 'plastic-molded',
      baffleColor: '#252a32',
      accentMaterial: 'metal-chrome',
      accentColor: '#d0d7e0',
      roughness: 0.28,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'portable-outdoor-cyl',
    name: 'Caixa Bluetooth Portátil',
    description: 'Rugged cylindrical Bluetooth speaker wrapped in teal woven fabric with flared dual passive radiators and top tactile buttons.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'speaker-portable-cyl-05',
    parameters: {
      speakerStyle: 'portable-cylinder',
      driverConfig: 'full-range',
      widthMeters: 0.11,
      heightMeters: 0.24,
      depthMeters: 0.11,
      grilleStyle: 'cloth-frame',
      hasBassPort: false,
      hasIsolationStand: true,
      isPoweredLit: true,
      cabinetMaterial: 'plastic-molded',
      cabinetColor: '#1e3c4c',
      baffleMaterial: 'fabric-woven',
      baffleColor: '#24586a',
      accentMaterial: 'metal-steel',
      accentColor: '#8d97a4',
      roughness: 0.54,
      finish: 'matte',
      wearRatio: 0.06,
    },
  },
  {
    id: 'vintage-studio-1975',
    name: 'Monitor Vintage Madeira 1975',
    description: 'Wide 1970s three-way walnut studio monitor with recessed matte baffle, dual L-pad attenuators, and angled metal floor tilt stand.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-vintage-1975-06',
    parameters: {
      speakerStyle: 'vintage-hi-fi',
      driverConfig: '3-way',
      widthMeters: 0.36,
      heightMeters: 0.56,
      depthMeters: 0.28,
      grilleStyle: 'open',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: false,
      cabinetMaterial: 'wood-dark',
      cabinetColor: '#663c22',
      baffleMaterial: 'plastic-molded',
      baffleColor: '#e5e2da',
      accentMaterial: 'metal-steel',
      accentColor: '#aeb7c2',
      roughness: 0.44,
      finish: 'satin',
      wearRatio: 0.08,
    },
  },
  {
    id: 'atompunk-sonic-monolith',
    name: 'Caixa Sônica Atompunk',
    description: 'Monolito acústico Space-Age em esmalte creme com tela laranja, moldura cromada e luzes âmbar de potência.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-atompunk-07',
    parameters: {
      speakerStyle: 'bookshelf',
      driverConfig: '2-way',
      widthMeters: 0.22,
      heightMeters: 0.36,
      depthMeters: 0.24,
      grilleStyle: 'metal-mesh',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: true,
      cabinetMaterial: 'plastic-molded',
      cabinetColor: '#e6dac4',
      baffleMaterial: 'fabric-woven',
      baffleColor: '#c94d1c',
      accentMaterial: 'metal-chrome',
      accentColor: '#d0d7e0',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'steampunk-gramophone-cab',
    name: 'Caixa Acústica Steampunk',
    description: 'Gabinete acústico vitoriano em mogno e latão com válvula de Edison, manômetro de pressão sonora e engrenagens laterais.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-steampunk-08',
    parameters: {
      speakerStyle: 'vintage-hi-fi',
      driverConfig: '2-way',
      widthMeters: 0.3,
      heightMeters: 0.44,
      depthMeters: 0.26,
      grilleStyle: 'open',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: true,
      cabinetMaterial: 'wood-dark',
      cabinetColor: '#522c18',
      baffleMaterial: 'fantasy-ornate',
      baffleColor: '#c49844',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.4,
      finish: 'satin',
      wearRatio: 0.16,
    },
  },
  {
    id: 'vintage-horn-oak-monitor',
    name: 'Monitor Corneta Acústica Vintage',
    description: '1970s golden oak two-way studio monitor featuring a turned sectoral brass acoustic horn throat with phase plug and twin binding posts.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-vintage-horn-09',
    parameters: {
      speakerStyle: 'vintage-hi-fi',
      driverConfig: '2-way',
      widthMeters: 0.34,
      heightMeters: 0.52,
      depthMeters: 0.28,
      grilleStyle: 'open',
      waveguideStyle: 'vintage-horn',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: false,
      cabinetMaterial: 'wood-light',
      cabinetColor: '#b99364',
      baffleMaterial: 'plastic-molded',
      baffleColor: '#1b1f26',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c89c46',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.06,
    },
  },
  {
    id: 'nordic-birch-bookshelf',
    name: 'Bookshelf Nórdico Bétula & Linho',
    description: 'Compact Scandinavian pale-birch two-way bookshelf speaker wrapped with oatmeal acoustic linen cloth and steel feet.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'speaker-nordic-birch-10',
    parameters: {
      speakerStyle: 'bookshelf',
      driverConfig: '2-way',
      widthMeters: 0.18,
      heightMeters: 0.3,
      depthMeters: 0.23,
      grilleStyle: 'cloth-frame',
      waveguideStyle: 'elliptical-waveguide',
      hasBassPort: true,
      hasIsolationStand: true,
      isPoweredLit: false,
      cabinetMaterial: 'wood-light',
      cabinetColor: '#d2b48c',
      baffleMaterial: 'fabric-woven',
      baffleColor: '#ded8cc',
      accentMaterial: 'metal-steel',
      accentColor: '#a8b2be',
      roughness: 0.46,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
] as const;

export function createDefaultSpeakerRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<SpeakerParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: SPEAKER_GENERATOR_ID,
    generatorVersion: SPEAKER_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...SPEAKER_DEFAULT_PARAMETERS },
  });
}
