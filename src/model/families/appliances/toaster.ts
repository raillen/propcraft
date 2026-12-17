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

export const TOASTER_GENERATOR_ID = 'appliances.toaster';
export const TOASTER_GENERATOR_VERSION = 1;

export type ToasterStyle =
  | 'two-slot-classic'
  | 'four-slot-wide'
  | 'long-slot-bagel'
  | 'retro-chrome-rounded'
  | 'smart-touchscreen';

export const TOASTER_FOUR_SLOT_MIN_WIDTH_METERS = 0.26;
export const TOASTER_LONG_SLOT_MIN_DEPTH_METERS = 0.32;

export interface ToasterParameters extends ParameterRecord {
  readonly toasterStyle: ToasterStyle;
  readonly slotCount: number;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly leverDepressedRatio: number;
  readonly hasToastSlices: boolean;
  readonly hasWarmingRack: boolean;
  readonly hasCrumbTray: boolean;
  readonly isPoweredLit: boolean;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BODY_MATERIAL_CHOICES = [
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 3.0 },
  { value: 'metal-steel', label: 'Brushed Stainless Steel', weight: 3.2 },
  { value: 'metal-painted', label: 'Painted Pastel Enamel', weight: 2.6 },
  { value: 'plastic-molded', label: 'Matte Appliance Polymer', weight: 1.5 },
  { value: 'metal-iron', label: 'Dark Anodized Iron', weight: 1.2 },
  { value: 'fantasy-ornate', label: 'Hammered Bronze / Copper', weight: 0.4 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Bakelite / Matte Polymer', weight: 3.0 },
  { value: 'metal-chrome', label: 'Chrome Lever & Trim', weight: 2.4 },
  { value: 'metal-iron', label: 'Dark Anodized Alloy', weight: 1.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 0.6 },
] as const;

const FINISH_CHOICES = [
  { value: 'gloss', label: 'Gloss', weight: 3.0 },
  { value: 'satin', label: 'Satin', weight: 2.8 },
  { value: 'matte', label: 'Matte', weight: 1.5 },
  { value: 'raw', label: 'Raw', weight: 0.3 },
] as const;

export const TOASTER_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'toasterStyle',
    type: 'enum',
    label: 'Toaster Architecture',
    description:
      'Countertop toaster style: classic 2-slot stainless, wide 4-slot double bay, long-slot artisan bagel, rounded 1950s chrome retro, or digital touchscreen.',
    defaultValue: 'two-slot-classic',
    choices: [
      { value: 'two-slot-classic', label: 'Classic 2-Slot Stainless', weight: 3.2 },
      { value: 'four-slot-wide', label: 'Wide 4-Slot Family', weight: 2.2 },
      { value: 'long-slot-bagel', label: 'Long-Slot Bagel', weight: 1.8 },
      { value: 'retro-chrome-rounded', label: 'Retro 1950s Domed Chrome', weight: 2.0 },
      { value: 'smart-touchscreen', label: 'Smart Touchscreen', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'slotCount',
    type: 'int',
    label: 'Bread Slot Count',
    description: 'Number of side-by-side bread slots across the toaster deck (2 or 4).',
    min: 2,
    max: 4,
    step: 2,
    defaultValue: 2,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['toasterStyle'] !== 'two-slot-classic' && p['toasterStyle'] !== 'long-slot-bagel',
    dependencies: ['toasterStyle', 'widthMeters'],
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Left-to-right body width in meters.',
    unit: 'm',
    min: 0.16,
    max: 0.38,
    step: 0.02,
    defaultValue: 0.2,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['toasterStyle', 'slotCount'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back toaster length in meters.',
    unit: 'm',
    min: 0.24,
    max: 0.42,
    step: 0.02,
    defaultValue: 0.28,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['toasterStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Overall exterior height in meters including rubber feet.',
    unit: 'm',
    min: 0.17,
    max: 0.24,
    step: 0.01,
    defaultValue: 0.2,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'leverDepressedRatio',
    type: 'float',
    label: 'Carriage Lever Depression',
    description: 'Slide position of the toast carriage lever (0.0 popped up to 1.0 locked down toasting).',
    min: 0,
    max: 1,
    step: 0.1,
    defaultValue: 0.2,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'motion',
  },
  {
    key: 'hasToastSlices',
    type: 'bool',
    label: 'Toasted Bread Slices',
    description: 'Places golden toasted bread slices inside each active slot moving with the carriage.',
    defaultValue: true,
    trueWeight: 0.72,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasWarmingRack',
    type: 'bool',
    label: 'Overhead Bun Warming Rack',
    description: 'Adds a raised stainless wire bun/croissant warming rack across the top deck.',
    defaultValue: false,
    trueWeight: 0.25,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['hasToastSlices', 'leverDepressedRatio'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasCrumbTray',
    type: 'bool',
    label: 'Removable Crumb Tray Tab',
    description: 'Includes a recessed bottom crumb tray edge and pull tab.',
    defaultValue: true,
    trueWeight: 0.92,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredLit',
    type: 'bool',
    label: 'LED Buttons & Heater Glow',
    description: 'Illuminates mode buttons/touch panel and heats internal element glow when depressed.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Housing Material',
    description: 'Exterior toaster shell material.',
    defaultValue: 'metal-chrome',
    choices: BODY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Housing Color',
    description: 'Exterior shell metal or enamel tint.',
    defaultValue: '#d8dde5',
    palette: ['#d8dde5', '#232830', '#cde0d9', '#e6dac4', '#b83c2c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Lever, Base & Dial Material',
    description: 'Material for carriage knobs, browning dial, rubber feet, and base plinth.',
    defaultValue: 'plastic-molded',
    choices: HARDWARE_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareColor',
    type: 'color',
    label: 'Hardware Color',
    description: 'Tint for levers, buttons, and bottom plinth trim.',
    defaultValue: '#1e232b',
    palette: ['#1e232b', '#ccd3da', '#3c434f', '#c49844', '#8e3b2e'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global housing surface roughness.',
    min: 0.12,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.24,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural brushed grain scale.',
    min: 0.5,
    max: 2.5,
    step: 0.1,
    defaultValue: 1.0,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Global surface sheen.',
    defaultValue: 'gloss',
    choices: FINISH_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Edge Wear',
    description: 'Countertop wear and light polishing marks.',
    min: 0,
    max: 0.85,
    step: 0.05,
    defaultValue: 0.05,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Subtle shell tonal variation.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.02,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const TOASTER_DEFAULT_PARAMETERS: ToasterParameters = {
  toasterStyle: 'two-slot-classic',
  slotCount: 2,
  widthMeters: 0.2,
  depthMeters: 0.28,
  heightMeters: 0.2,
  leverDepressedRatio: 0.2,
  hasToastSlices: true,
  hasWarmingRack: false,
  hasCrumbTray: true,
  isPoweredLit: true,
  bodyMaterial: 'metal-chrome',
  bodyColor: '#d8dde5',
  hardwareMaterial: 'plastic-molded',
  hardwareColor: '#1e232b',
  roughness: 0.24,
  textureScale: 1.0,
  finish: 'gloss',
  wearRatio: 0.05,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateToasterSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<ToasterParameters>;
  const toasterStyle: ToasterStyle = p.toasterStyle ?? 'two-slot-classic';
  const slotCount = readNumber(p.slotCount, TOASTER_DEFAULT_PARAMETERS.slotCount);
  const widthMeters = readNumber(p.widthMeters, TOASTER_DEFAULT_PARAMETERS.widthMeters);
  const depthMeters = readNumber(p.depthMeters, TOASTER_DEFAULT_PARAMETERS.depthMeters);
  const leverDepressedRatio = readNumber(
    p.leverDepressedRatio,
    TOASTER_DEFAULT_PARAMETERS.leverDepressedRatio,
  );

  if (
    (toasterStyle === 'two-slot-classic' || toasterStyle === 'long-slot-bagel') &&
    slotCount !== 2
  ) {
    diagnostics.push({
      code: 'TOASTER_TWO_SLOT_MAX_SLOTS',
      severity: 'error',
      path: 'parameters.slotCount',
      relatedPaths: ['parameters.toasterStyle'],
      message: `A arquitetura "${toasterStyle}" comporta exatamente 2 fendas no deck superior (atual ${slotCount}).`,
      hint: 'Defina "slotCount = 2" ou alterne para "four-slot-wide" / "smart-touchscreen".',
    });
  }

  if (
    (slotCount === 4 || toasterStyle === 'four-slot-wide') &&
    widthMeters < TOASTER_FOUR_SLOT_MIN_WIDTH_METERS
  ) {
    diagnostics.push({
      code: 'TOASTER_FOUR_SLOT_MIN_WIDTH',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.slotCount', 'parameters.toasterStyle'],
      message: `Torradeiras com 4 fendas exigem largura mínima de ${TOASTER_FOUR_SLOT_MIN_WIDTH_METERS.toFixed(2)} m para acomodar as duas câmaras sem cruzar a borda (atual ${widthMeters.toFixed(2)} m).`,
      hint: 'Aumente "widthMeters" para >= 0,26 m ou reduza para 2 fendas.',
    });
  }

  if (
    toasterStyle === 'long-slot-bagel' &&
    depthMeters < TOASTER_LONG_SLOT_MIN_DEPTH_METERS
  ) {
    diagnostics.push({
      code: 'TOASTER_LONG_SLOT_MIN_DEPTH',
      severity: 'error',
      path: 'parameters.depthMeters',
      relatedPaths: ['parameters.toasterStyle'],
      message: `O modelo alongado ("long-slot-bagel") exige profundidade mínima de ${TOASTER_LONG_SLOT_MIN_DEPTH_METERS.toFixed(2)} m para fatias compridas (atual ${depthMeters.toFixed(2)} m).`,
      hint: 'Aumente "depthMeters" para >= 0,32 m ou alterne para "two-slot-classic".',
    });
  }

  if (
    p.hasWarmingRack === true &&
    p.hasToastSlices === true &&
    leverDepressedRatio < 0.5
  ) {
    diagnostics.push({
      code: 'TOASTER_WARMING_RACK_TOAST_CONFLICT',
      severity: 'error',
      path: 'parameters.hasWarmingRack',
      relatedPaths: ['parameters.hasToastSlices', 'parameters.leverDepressedRatio'],
      message:
        'A grade superior de aquecimento de pães ("hasWarmingRack") colide com fatias levantadas no topo das fendas.',
      hint: 'Abaixe a alavanca ("leverDepressedRatio >= 0,5"), desative as fatias ou remova a grade superior.',
    });
  }

  return diagnostics;
}

export interface ToasterPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<ToasterParameters>;
}

export const TOASTER_PRESETS: readonly ToasterPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Torradeira clássica neutra em inox cromado de 2 fendas com alavanca abaixada, fatias douradas e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'toaster-base-neutral-01',
    parameters: {
      toasterStyle: 'two-slot-classic',
      slotCount: 2,
      widthMeters: 0.2,
      depthMeters: 0.28,
      heightMeters: 0.2,
      leverDepressedRatio: 0.2,
      hasToastSlices: true,
      hasWarmingRack: false,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-chrome',
      bodyColor: '#d8dde5',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#1e232b',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'classic-chrome-2slice',
    name: 'Torradeira Clássica Aço Escovado',
    description:
      'Brushed stainless steel 2-slice countertop toaster with knurled browning dial, illuminated buttons, and pulled-down heating carriage.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'toaster-classic-steel-02',
    parameters: {
      toasterStyle: 'two-slot-classic',
      slotCount: 2,
      widthMeters: 0.2,
      depthMeters: 0.28,
      heightMeters: 0.2,
      leverDepressedRatio: 0.8,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#c7cfd9',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#242a34',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'family-stainless-4slot',
    name: 'Torradeira Familiar 4 Fendas Inox',
    description:
      'Wide dual-bank 4-slot stainless family toaster equipped with dual independent carriage levers and dual illuminated control clusters.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'toaster-family-4slot-03',
    parameters: {
      toasterStyle: 'four-slot-wide',
      slotCount: 4,
      widthMeters: 0.32,
      depthMeters: 0.3,
      heightMeters: 0.2,
      leverDepressedRatio: 0.1,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#ced5de',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#1e232a',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
  {
    id: 'long-bagel-matte-black',
    name: 'Torradeira Long-Slot Bagel Preto Fosco',
    description:
      'Narrow elongated matte-obsidian long-slot artisan bread and bagel toaster with brushed steel lever.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'toaster-long-bagel-04',
    parameters: {
      toasterStyle: 'long-slot-bagel',
      slotCount: 2,
      widthMeters: 0.18,
      depthMeters: 0.38,
      heightMeters: 0.2,
      leverDepressedRatio: 0.3,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#21262e',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#b5bec9',
      roughness: 0.36,
      finish: 'matte',
      wearRatio: 0.04,
    },
  },
  {
    id: 'retro-mint-chrome-50s',
    name: 'Torradeira Retrô Menta & Cromo 1955',
    description:
      'Domed 1950s pastel mint enameled chrome toaster with fluted beltline wrap, bakelite ball lever, and flared skirt.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'toaster-retro-mint-05',
    parameters: {
      toasterStyle: 'retro-chrome-rounded',
      slotCount: 2,
      widthMeters: 0.22,
      depthMeters: 0.3,
      heightMeters: 0.21,
      leverDepressedRatio: 0.2,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#b9dad0',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d4dbe4',
      roughness: 0.2,
      finish: 'gloss',
      wearRatio: 0.08,
    },
  },
  {
    id: 'smart-touch-graphite',
    name: 'Torradeira Digital Touchscreen Grafite',
    description:
      'Clean architectural smart toaster featuring a smoked front LED touch glass display and motorized flush carriage bar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'toaster-smart-touch-06',
    parameters: {
      toasterStyle: 'smart-touchscreen',
      slotCount: 2,
      widthMeters: 0.2,
      depthMeters: 0.28,
      heightMeters: 0.2,
      leverDepressedRatio: 0.7,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#2d333d',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#9ba4b0',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'morning-toast-up',
    name: 'Torradeira Matinal com Fatias Ejetadas',
    description:
      'Warm crimson enameled toaster posed at breakfast time with golden-toasted slices popped all the way up.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'toaster-morning-up-07',
    parameters: {
      toasterStyle: 'retro-chrome-rounded',
      slotCount: 2,
      widthMeters: 0.2,
      depthMeters: 0.28,
      heightMeters: 0.2,
      leverDepressedRatio: 0.0,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: false,
      bodyMaterial: 'metal-painted',
      bodyColor: '#b83c2c',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d8dfe6',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.05,
    },
  },
  {
    id: 'warming-rack-cream',
    name: 'Torradeira Creme com Grade Superior',
    description:
      'Warm cream-enamel 2-slot toaster fitted with a raised wire croissant warming rack over depressed heating slots.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'toaster-warming-rack-08',
    parameters: {
      toasterStyle: 'two-slot-classic',
      slotCount: 2,
      widthMeters: 0.2,
      depthMeters: 0.28,
      heightMeters: 0.2,
      leverDepressedRatio: 0.9,
      hasToastSlices: false,
      hasWarmingRack: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#e6dac4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cbd3dc',
      roughness: 0.25,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'atompunk-rocket-toaster',
    name: 'Torradeira Atompunk Turquesa & Aletas',
    description:
      'Space-Age domed chrome toaster with continuous wraparound chrome belt trim, streamlined cream body, and amber indicator lenses.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'toaster-atompunk-09',
    parameters: {
      toasterStyle: 'retro-chrome-rounded',
      slotCount: 2,
      widthMeters: 0.22,
      depthMeters: 0.3,
      heightMeters: 0.2,
      leverDepressedRatio: 0.3,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#e6dac4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      roughness: 0.22,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-copper-toasting-press',
    name: 'Tostador de Cobre & Latão Steampunk',
    description:
      'Victorian brass-and-iron steam toasting press with riveted plates, side gear drive, copper steam conduit, and pressure dial.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'toaster-steampunk-10',
    parameters: {
      toasterStyle: 'retro-chrome-rounded',
      slotCount: 2,
      widthMeters: 0.22,
      depthMeters: 0.3,
      heightMeters: 0.21,
      leverDepressedRatio: 0.6,
      hasToastSlices: true,
      hasCrumbTray: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#352f2a',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.16,
    },
  },
] as const;

export function createDefaultToasterRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<ToasterParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: TOASTER_GENERATOR_ID,
    generatorVersion: TOASTER_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...TOASTER_DEFAULT_PARAMETERS },
  });
}
