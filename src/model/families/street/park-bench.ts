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

export const PARK_BENCH_GENERATOR_ID = 'street.park-bench';
export const PARK_BENCH_GENERATOR_VERSION = 1;

export type ParkBenchFrameStyle = 'metal' | 'wood' | 'concrete';

export interface ParkBenchParameters extends ParameterRecord {
  readonly widthMeters: number;
  readonly seatDepthMeters: number;
  readonly seatHeightMeters: number;
  readonly backHeightMeters: number;
  readonly backTiltDegrees: number;
  readonly seatSlatCount: number;
  readonly backSlatCount: number;
  readonly slatGapMeters: number;
  readonly frameStyle: ParkBenchFrameStyle;
  readonly hasArms: boolean;
  readonly slatMaterial: MaterialPresetId;
  readonly slatColor: string;
  readonly frameMaterial: MaterialPresetId;
  readonly frameColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly slatRoughness: number;
  readonly frameMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BENCH_SLAT_MATERIALS = [
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 3.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.6 },
  { value: 'wood-light', label: 'Light Oak', weight: 2.2 },
  { value: 'wood-painted', label: 'Painted Wood', weight: 1.8 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.2 },
  { value: 'plastic-molded', label: 'Recycled Polymer', weight: 1.0 },
] as const;

const BENCH_FRAME_MATERIALS = [
  { value: 'metal-iron', label: 'Cast Iron', weight: 3.2 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 2.2 },
  { value: 'metal-oxidized', label: 'Weathered Iron', weight: 1.6 },
  { value: 'wood-dark', label: 'Hardwood Frame', weight: 2.0 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.8 },
  { value: 'stone-marble', label: 'Architectural Concrete', weight: 2.4 },
] as const;

const BENCH_HARDWARE_MATERIALS = [
  { value: 'metal-iron', label: 'Forged Iron', weight: 3.0 },
  { value: 'metal-steel', label: 'Galvanized Steel', weight: 2.6 },
  { value: 'metal-oxidized', label: 'Aged Metal', weight: 1.6 },
  { value: 'fantasy-ornate', label: 'Brushed Brass', weight: 1.0 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2.8 },
  { value: 'satin', label: 'Satin', weight: 2.4 },
  { value: 'raw', label: 'Raw', weight: 2.6 },
  { value: 'gloss', label: 'Gloss', weight: 0.6 },
] as const;

export const PARK_BENCH_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'frameStyle',
    type: 'enum',
    label: 'Frame Style',
    description: 'Side leg architecture: cast-iron scroll frames, timber A-frames, or cast-concrete piers.',
    defaultValue: 'metal',
    group: 'structure',
    choices: [
      { value: 'metal', label: 'Cast Iron / Metal', weight: 3.2 },
      { value: 'wood', label: 'Timber Frame', weight: 2.2 },
      { value: 'concrete', label: 'Concrete Piers', weight: 2.0 },
    ],
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.frameStyle',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Total bench width along X axis (automatically adds a center leg above 1.80 m).',
    unit: 'm',
    min: 0.8,
    max: 2.4,
    step: 0.01,
    defaultValue: 1.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.dimensions',
  },
  {
    key: 'seatDepthMeters',
    type: 'float',
    label: 'Seat Depth',
    description: 'Usable seat depth along Z axis.',
    unit: 'm',
    min: 0.32,
    max: 0.65,
    step: 0.01,
    defaultValue: 0.45,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.dimensions',
  },
  {
    key: 'seatHeightMeters',
    type: 'float',
    label: 'Seat Height',
    description: 'Elevation from floor (Y=0) to the top of the seat slats.',
    unit: 'm',
    min: 0.35,
    max: 0.6,
    step: 0.01,
    defaultValue: 0.45,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.dimensions',
  },
  {
    key: 'backHeightMeters',
    type: 'float',
    label: 'Backrest Height',
    description: 'Height of the backrest slat span above the seat plane.',
    unit: 'm',
    min: 0.2,
    max: 0.65,
    step: 0.01,
    defaultValue: 0.4,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.dimensions',
  },
  {
    key: 'backTiltDegrees',
    type: 'float',
    label: 'Backrest Tilt',
    description: 'Recline angle of the backrest uprights and slats.',
    unit: '°',
    min: 0,
    max: 25,
    step: 1,
    defaultValue: 12,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.ergonomics',
  },
  {
    key: 'seatSlatCount',
    type: 'int',
    label: 'Seat Slats',
    description: 'Number of horizontal slats composing the seat deck.',
    min: 3,
    max: 9,
    step: 1,
    defaultValue: 5,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['seatDepthMeters', 'slatGapMeters'],
    subSeedComponent: 'bench.slats',
  },
  {
    key: 'backSlatCount',
    type: 'int',
    label: 'Backrest Slats',
    description: 'Number of horizontal slats composing the backrest.',
    min: 2,
    max: 8,
    step: 1,
    defaultValue: 4,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['backHeightMeters', 'slatGapMeters'],
    subSeedComponent: 'bench.slats',
  },
  {
    key: 'slatGapMeters',
    type: 'float',
    label: 'Slat Gap',
    description: 'Drainage and breathing gap between consecutive slats.',
    unit: 'm',
    min: 0.004,
    max: 0.025,
    step: 0.001,
    defaultValue: 0.012,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['seatSlatCount', 'backSlatCount'],
    subSeedComponent: 'bench.slats',
  },
  {
    key: 'hasArms',
    type: 'bool',
    label: 'Armrests',
    description: 'Adds left and right armrests integrated into the side frames.',
    defaultValue: true,
    group: 'modules',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.arms',
  },
  {
    key: 'slatMaterial',
    type: 'enum',
    label: 'Slat Material',
    description: 'Material for seat and backrest planks.',
    defaultValue: 'wood-rustic',
    group: 'materials',
    choices: BENCH_SLAT_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.materials',
  },
  {
    key: 'slatColor',
    type: 'color',
    label: 'Slat Color',
    description: 'Base albedo tint for the bench slats.',
    defaultValue: '#8c5e38',
    group: 'appearance',
    palette: ['#8c5e38', '#68442a', '#b68654', '#325a44', '#58626e', '#a9845c'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.colors',
  },
  {
    key: 'frameMaterial',
    type: 'enum',
    label: 'Frame Material',
    description: 'Material for side supports, legs, and armrests.',
    defaultValue: 'metal-iron',
    group: 'materials',
    choices: BENCH_FRAME_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    dependencies: ['frameStyle'],
    subSeedComponent: 'bench.materials',
  },
  {
    key: 'frameColor',
    type: 'color',
    label: 'Frame Color',
    description: 'Color tint for the bench legs and side frames.',
    defaultValue: '#282d33',
    group: 'appearance',
    palette: ['#282d33', '#203b31', '#6e4e35', '#b9bcc0', '#484f58', '#8d8b84'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.colors',
  },
  {
    key: 'hardwareMaterial',
    type: 'enum',
    label: 'Hardware Material',
    description: 'Material for carriage bolts, floor anchors, and mounting plates.',
    defaultValue: 'metal-steel',
    group: 'materials',
    choices: BENCH_HARDWARE_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.materials',
  },
  {
    key: 'hardwareColor',
    type: 'color',
    label: 'Hardware Color',
    description: 'Color tint for bolts and anchor brackets.',
    defaultValue: '#5b636e',
    group: 'appearance',
    palette: ['#5b636e', '#2e333a', '#8f98a2'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.colors',
  },
  {
    key: 'slatRoughness',
    type: 'float',
    label: 'Slat Roughness',
    description: 'Surface roughness of the seat and backrest slats.',
    min: 0.2,
    max: 0.95,
    step: 0.01,
    defaultValue: 0.66,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.finish',
  },
  {
    key: 'frameMetalness',
    type: 'float',
    label: 'Frame Metalness',
    description: 'Metallic reflectance of the side frames.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.82,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Tiling multiplier for wood grain or cast concrete.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.finish',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Global sheen profile for outdoor surfaces.',
    defaultValue: 'matte',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bench.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Weathering & Wear',
    description: 'Controlled outdoor weathering, edge rubs, and patina.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.24,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Slat Tonal Variation',
    description: 'Deterministic color variation between individual timber planks.',
    min: 0,
    max: 0.35,
    step: 0.01,
    defaultValue: 0.12,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bench.wear',
  },
];

export const PARK_BENCH_DEFAULT_PARAMETERS: ParkBenchParameters = {
  widthMeters: 1.6,
  seatDepthMeters: 0.45,
  seatHeightMeters: 0.45,
  backHeightMeters: 0.4,
  backTiltDegrees: 12,
  seatSlatCount: 5,
  backSlatCount: 4,
  slatGapMeters: 0.012,
  frameStyle: 'metal',
  hasArms: true,
  slatMaterial: 'wood-rustic',
  slatColor: '#8c5e38',
  frameMaterial: 'metal-iron',
  frameColor: '#282d33',
  hardwareMaterial: 'metal-steel',
  hardwareColor: '#5b636e',
  slatRoughness: 0.66,
  frameMetalness: 0.82,
  textureScale: 1.0,
  finish: 'matte',
  wearRatio: 0.24,
  colorVariation: 0.12,
};

export function computeParkBenchSlatWidths(p: ParkBenchParameters): {
  readonly seatSlatWidthMeters: number;
  readonly backSlatHeightMeters: number;
  readonly hasCenterSupport: boolean;
} {
  const seatSlatWidthMeters =
    (p.seatDepthMeters - Math.max(0, p.seatSlatCount - 1) * p.slatGapMeters) /
    Math.max(1, p.seatSlatCount);
  const backSlatHeightMeters =
    (p.backHeightMeters - Math.max(0, p.backSlatCount - 1) * p.slatGapMeters) /
    Math.max(1, p.backSlatCount);
  return {
    seatSlatWidthMeters,
    backSlatHeightMeters,
    hasCenterSupport: p.widthMeters > 1.8,
  };
}

export function validateParkBenchSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as ParkBenchParameters;
  const diagnostics: Diagnostic[] = [];
  const slats = computeParkBenchSlatWidths(p);

  if (slats.seatSlatWidthMeters < 0.025) {
    diagnostics.push({
      code: 'BENCH_SEAT_SLAT_TOO_NARROW',
      severity: 'error',
      path: 'parameters.seatSlatCount',
      relatedPaths: ['parameters.seatDepthMeters', 'parameters.slatGapMeters'],
      message: `Cada ripa do assento ficou com apenas ${(slats.seatSlatWidthMeters * 1000).toFixed(1)} mm de largura (mínimo estrutural: 25 mm).`,
      hint: 'Diminua o número de Ripas do Assento (Seat Slats), reduza o espaçamento ou aumente a Profundidade do Assento.',
    });
  }

  if (slats.backSlatHeightMeters < 0.025) {
    diagnostics.push({
      code: 'BENCH_BACK_SLAT_TOO_NARROW',
      severity: 'error',
      path: 'parameters.backSlatCount',
      relatedPaths: ['parameters.backHeightMeters', 'parameters.slatGapMeters'],
      message: `Cada ripa do encosto ficou com apenas ${(slats.backSlatHeightMeters * 1000).toFixed(1)} mm de altura (mínimo estrutural: 25 mm).`,
      hint: 'Diminua o número de Ripas do Encosto (Backrest Slats), reduza o espaçamento ou aumente a Altura do Encosto.',
    });
  }

  return diagnostics;
}

export interface ParkBenchPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<ParkBenchParameters>;
}

export const PARK_BENCH_PRESETS: readonly ParkBenchPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Banco urbano neutro de 1.50 m em acabamento fosco sem braços ou desgaste, pronto para personalizar.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bench-base-neutral',
    parameters: {
      widthMeters: 1.5,
      seatDepthMeters: 0.44,
      seatHeightMeters: 0.45,
      backHeightMeters: 0.38,
      backTiltDegrees: 10,
      seatSlatCount: 4,
      backSlatCount: 3,
      slatGapMeters: 0.01,
      frameStyle: 'metal',
      hasArms: false,
      slatMaterial: 'wood-painted',
      slatColor: '#aeb5bf',
      frameMaterial: 'metal-painted',
      frameColor: '#7a838f',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#6d7580',
      slatRoughness: 0.72,
      frameMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'classic-park',
    name: 'Banco de Praça Clássico',
    description: 'Clássico banco de 1.60 m com laterais em ferro fundido preto, braços curvos e ripas de madeira envernizada.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bench-classic-park',
    parameters: {
      widthMeters: 1.6,
      seatDepthMeters: 0.45,
      seatHeightMeters: 0.45,
      backHeightMeters: 0.4,
      backTiltDegrees: 12,
      seatSlatCount: 5,
      backSlatCount: 4,
      slatGapMeters: 0.012,
      frameStyle: 'metal',
      hasArms: true,
      slatMaterial: 'wood-rustic',
      slatColor: '#8f5d36',
      frameMaterial: 'metal-iron',
      frameColor: '#262b30',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#565e68',
      slatRoughness: 0.62,
      frameMetalness: 0.84,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.24,
      colorVariation: 0.12,
    },
  },
  {
    id: 'garden-timber',
    name: 'Banco de Jardim em Madeira',
    description: 'Banco acolhedor de 1.20 m em madeira maciça sem braços com estrutura robusta de jardim.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bench-garden-timber',
    parameters: {
      widthMeters: 1.2,
      seatDepthMeters: 0.44,
      seatHeightMeters: 0.44,
      backHeightMeters: 0.42,
      backTiltDegrees: 10,
      seatSlatCount: 5,
      backSlatCount: 4,
      slatGapMeters: 0.01,
      frameStyle: 'wood',
      hasArms: false,
      slatMaterial: 'wood-light',
      slatColor: '#bd9261',
      frameMaterial: 'wood-dark',
      frameColor: '#6f4b2e',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#3a3f46',
      slatRoughness: 0.68,
      frameMetalness: 0.0,
      textureScale: 1.1,
      finish: 'raw',
      wearRatio: 0.22,
      colorVariation: 0.14,
    },
  },
  {
    id: 'modern-concrete',
    name: 'Banco Urbano de Concreto',
    description: 'Banco arquitetônico de 1.80 m sobre blocos trapezoidais de concreto aparente com 6 ripas de madeira.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bench-modern-concrete',
    parameters: {
      widthMeters: 1.8,
      seatDepthMeters: 0.48,
      seatHeightMeters: 0.45,
      backHeightMeters: 0.36,
      backTiltDegrees: 11,
      seatSlatCount: 6,
      backSlatCount: 4,
      slatGapMeters: 0.01,
      frameStyle: 'concrete',
      hasArms: false,
      slatMaterial: 'wood-dark',
      slatColor: '#6b4930',
      frameMaterial: 'stone-marble',
      frameColor: '#b8b9b6',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#767e87',
      slatRoughness: 0.64,
      frameMetalness: 0.0,
      textureScale: 1.3,
      finish: 'raw',
      wearRatio: 0.28,
      colorVariation: 0.1,
    },
  },
  {
    id: 'boulevard-long',
    name: 'Banco Longo de Alameda (2.25 m)',
    description: 'Banco extenso de 2.25 m com suporte central reforçado, pintura verde-parque e 6 ripas por plano.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bench-boulevard-long',
    parameters: {
      widthMeters: 2.25,
      seatDepthMeters: 0.46,
      seatHeightMeters: 0.46,
      backHeightMeters: 0.42,
      backTiltDegrees: 14,
      seatSlatCount: 6,
      backSlatCount: 5,
      slatGapMeters: 0.011,
      frameStyle: 'metal',
      hasArms: true,
      slatMaterial: 'wood-painted',
      slatColor: '#2c513e',
      frameMaterial: 'metal-iron',
      frameColor: '#23282d',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#6e7680',
      slatRoughness: 0.5,
      frameMetalness: 0.8,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.2,
      colorVariation: 0.06,
    },
  },
  {
    id: 'cozy-plaza',
    name: 'Banco Estilizado de Vila',
    description: 'Banco acolhedor estilizado com ripas quentes de carvalho, bordas suaves e estrutura em ferro grafite.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'bench-cozy-plaza',
    parameters: {
      widthMeters: 1.55,
      seatDepthMeters: 0.46,
      seatHeightMeters: 0.45,
      backHeightMeters: 0.44,
      backTiltDegrees: 13,
      seatSlatCount: 4,
      backSlatCount: 3,
      slatGapMeters: 0.014,
      frameStyle: 'metal',
      hasArms: true,
      slatMaterial: 'wood-light',
      slatColor: '#c78c52',
      frameMaterial: 'metal-iron',
      frameColor: '#303945',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#b99345',
      slatRoughness: 0.58,
      frameMetalness: 0.72,
      textureScale: 0.9,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.15,
    },
  },
  {
    id: 'retrofuturist-plaza',
    name: 'Banco Orbital Retrofuturista',
    description: 'Banco de praça Space-Age de 1.65 m com laterais cápsula em creme e cromo, pés disco alargados, ripas laranja e luzes âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'bench-retrofuturist-plaza',
    parameters: {
      widthMeters: 1.65,
      seatDepthMeters: 0.46,
      seatHeightMeters: 0.45,
      backHeightMeters: 0.42,
      backTiltDegrees: 14,
      seatSlatCount: 4,
      backSlatCount: 3,
      slatGapMeters: 0.014,
      frameStyle: 'metal',
      hasArms: true,
      slatMaterial: 'metal-painted',
      slatColor: '#ca4b16',
      frameMaterial: 'metal-painted',
      frameColor: '#e6dac4',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#ccd3da',
      slatRoughness: 0.26,
      frameMetalness: 0.78,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.06,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-victorian-bench',
    name: 'Banco Vitoriano Steampunk',
    description: 'Banco de praça vitoriano de 1.68 m com laterais em ferro fundido, ripas em mogno escuro, pés torneados e engrenagens laterais de latão.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'bench-steampunk-victorian',
    parameters: {
      widthMeters: 1.68,
      seatDepthMeters: 0.46,
      seatHeightMeters: 0.45,
      backHeightMeters: 0.43,
      backTiltDegrees: 13,
      seatSlatCount: 4,
      backSlatCount: 3,
      slatGapMeters: 0.014,
      frameStyle: 'metal',
      hasArms: true,
      slatMaterial: 'wood-dark',
      slatColor: '#4e2e1b',
      frameMaterial: 'metal-iron',
      frameColor: '#2c2724',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#b58d3d',
      slatRoughness: 0.46,
      frameMetalness: 0.86,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.06,
    },
  },
];

export function createDefaultParkBenchRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<ParkBenchParameters> {
  const showcase = PARK_BENCH_PRESETS.find((p) => p.id === 'classic-park') ?? PARK_BENCH_PRESETS[0];
  const parameters: ParkBenchParameters = showcase
    ? ({ ...PARK_BENCH_DEFAULT_PARAMETERS, ...showcase.parameters } as ParkBenchParameters)
    : { ...PARK_BENCH_DEFAULT_PARAMETERS };

  return createCanonicalDefaultRecipe({
    generatorId: PARK_BENCH_GENERATOR_ID,
    generatorVersion: PARK_BENCH_GENERATOR_VERSION,
    seed,
    designStyle: showcase?.designStyle ?? 'neutral',
    artisticStyle: showcase?.artisticStyle ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'classic-park',
    parameters,
  });
}
