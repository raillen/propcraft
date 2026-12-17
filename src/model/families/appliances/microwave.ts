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

export const MICROWAVE_GENERATOR_ID = 'appliances.microwave';
export const MICROWAVE_GENERATOR_VERSION = 1;

export type MicrowaveStyle =
  | 'countertop-handle'
  | 'push-button-latch'
  | 'retro-dial'
  | 'built-in-trim'
  | 'compact-solo';

export const MICROWAVE_MIN_WIDTH_METERS = 0.4;
export const MICROWAVE_MIN_DEPTH_METERS = 0.3;
export const MICROWAVE_MIN_BUILTIN_WIDTH_METERS = 0.54;
export const MICROWAVE_MIN_GRILL_HEIGHT_METERS = 0.28;
export const MICROWAVE_MIN_GRILL_WIDTH_METERS = 0.46;
export const MICROWAVE_MAX_DOOR_ANGLE_DEGREES = 95;

export interface MicrowaveParameters extends ParameterRecord {
  readonly microwaveStyle: MicrowaveStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly doorOpenDegrees: number;
  readonly hasTurnTable: boolean;
  readonly hasGrillRack: boolean;
  readonly hasTopVentHood: boolean;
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
  { value: 'metal-steel', label: 'Brushed Stainless Steel', weight: 3.4 },
  { value: 'metal-painted', label: 'Painted Enamel', weight: 2.6 },
  { value: 'plastic-molded', label: 'Matte Appliance Polymer', weight: 1.8 },
  { value: 'metal-iron', label: 'Dark Matte Steel', weight: 1.4 },
  { value: 'metal-copper', label: 'Hammered Copper', weight: 0.4 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Matte Dark Alloy / Frame', weight: 2.8 },
  { value: 'metal-chrome', label: 'Chrome Trim & Handle', weight: 2.2 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.8 },
  { value: 'plastic-molded', label: 'Polymer Controls', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 0.7 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.6 },
  { value: 'raw', label: 'Raw', weight: 0.3 },
] as const;

export const MICROWAVE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'microwaveStyle',
    type: 'enum',
    label: 'Microwave Architecture',
    description:
      'Body and door interface style: modern pull-handle, classic push-button latch, 1950s retro twin-dial, built-in stainless trim frame, or compact rounded solo.',
    defaultValue: 'countertop-handle',
    choices: [
      { value: 'countertop-handle', label: 'Countertop Pull Handle', weight: 3.2 },
      { value: 'push-button-latch', label: 'Push-Button Latch', weight: 2.4 },
      { value: 'retro-dial', label: 'Retro 1950s Twin Dial', weight: 2.0 },
      { value: 'built-in-trim', label: 'Built-In Trim Frame', weight: 1.6 },
      { value: 'compact-solo', label: 'Compact Solo Dial', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Exterior cabinet width in meters.',
    unit: 'm',
    min: 0.4,
    max: 0.68,
    step: 0.02,
    defaultValue: 0.5,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['microwaveStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back cabinet depth in meters.',
    unit: 'm',
    min: 0.3,
    max: 0.48,
    step: 0.02,
    defaultValue: 0.38,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Overall exterior height in meters including feet.',
    unit: 'm',
    min: 0.24,
    max: 0.4,
    step: 0.02,
    defaultValue: 0.3,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'doorOpenDegrees',
    type: 'int',
    label: 'Door Open Angle',
    description: 'Articulated left-hinged door swing angle (0° closed to 95° open).',
    unit: 'deg',
    min: 0,
    max: 95,
    step: 5,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'motion',
  },
  {
    key: 'hasTurnTable',
    type: 'bool',
    label: 'Glass Turntable Plate',
    description: 'Includes rotating glass turntable platter and central drive hub inside the cavity.',
    defaultValue: true,
    trueWeight: 0.95,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasGrillRack',
    type: 'bool',
    label: 'Elevated Grill / Convection Rack',
    description: 'Places a stainless wire convection/grill rack inside the cavity above the turntable.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['heightMeters', 'widthMeters'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasTopVentHood',
    type: 'bool',
    label: 'Over-the-Range Exhaust Vent',
    description: 'Adds a full-width top front exhaust louver brow for over-the-range installation (not compatible with built-in niche trim).',
    defaultValue: false,
    trueWeight: 0.3,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['microwaveStyle'] !== 'built-in-trim',
    dependencies: ['microwaveStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredLit',
    type: 'bool',
    label: 'Digital Clock & Cavity Light',
    description: 'Illuminates the LED timer display and warm interior cavity lamp.',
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
    label: 'Cabinet Material',
    description: 'Exterior oven cabinet housing material.',
    defaultValue: 'metal-steel',
    choices: BODY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Cabinet Color',
    description: 'Exterior housing albedo tint.',
    defaultValue: '#cfd4dc',
    palette: ['#cfd4dc', '#eceff3', '#1f242c', '#e6dac4', '#b83c2c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Door Frame & Controls Material',
    description: 'Material for door trim, pull handle, latches, and rotary dials.',
    defaultValue: 'metal-iron',
    choices: HARDWARE_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareColor',
    type: 'color',
    label: 'Hardware & Handle Color',
    description: 'Base tint for handle, hinges, and control panel accents.',
    defaultValue: '#222730',
    palette: ['#222730', '#ccd3da', '#3c434f', '#c49844', '#eaecef'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global exterior surface roughness.',
    min: 0.14,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.32,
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
    defaultValue: 'satin',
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
    description: 'Kitchen wear and light surface scuffing.',
    min: 0,
    max: 0.85,
    step: 0.05,
    defaultValue: 0.06,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Subtle surface tonal variation.',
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

export const MICROWAVE_DEFAULT_PARAMETERS: MicrowaveParameters = {
  microwaveStyle: 'countertop-handle',
  widthMeters: 0.5,
  depthMeters: 0.38,
  heightMeters: 0.3,
  doorOpenDegrees: 0,
  hasTurnTable: true,
  hasGrillRack: false,
  hasTopVentHood: false,
  isPoweredLit: true,
  bodyMaterial: 'metal-steel',
  bodyColor: '#cfd4dc',
  hardwareMaterial: 'metal-iron',
  hardwareColor: '#222730',
  roughness: 0.32,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateMicrowaveSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<MicrowaveParameters>;
  const microwaveStyle: MicrowaveStyle = p.microwaveStyle ?? 'countertop-handle';
  const widthMeters = readNumber(p.widthMeters, MICROWAVE_DEFAULT_PARAMETERS.widthMeters);
  const depthMeters = readNumber(p.depthMeters, MICROWAVE_DEFAULT_PARAMETERS.depthMeters);
  const doorOpenDegrees = readNumber(
    p.doorOpenDegrees,
    MICROWAVE_DEFAULT_PARAMETERS.doorOpenDegrees,
  );

  if (widthMeters < MICROWAVE_MIN_WIDTH_METERS) {
    diagnostics.push({
      code: 'MICROWAVE_CAVITY_WIDTH_TOO_NARROW',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.microwaveStyle'],
      message: `A largura de ${widthMeters.toFixed(2)} m não comporta a câmara interna de aquecimento somada ao painel lateral de controle (mínimo ${MICROWAVE_MIN_WIDTH_METERS.toFixed(2)} m).`,
      hint: 'Aumente "widthMeters" para >= 0,40 m.',
    });
  }

  if (depthMeters < MICROWAVE_MIN_DEPTH_METERS) {
    diagnostics.push({
      code: 'MICROWAVE_CAVITY_DEPTH_TOO_SHALLOW',
      severity: 'error',
      path: 'parameters.depthMeters',
      relatedPaths: ['parameters.hasTurnTable'],
      message: `A profundidade de ${depthMeters.toFixed(2)} m é insuficiente para alojar a cavidade e o prato giratório (mínimo ${MICROWAVE_MIN_DEPTH_METERS.toFixed(2)} m).`,
      hint: 'Aumente "depthMeters" para >= 0,30 m.',
    });
  }

  if (microwaveStyle === 'built-in-trim' && widthMeters < MICROWAVE_MIN_BUILTIN_WIDTH_METERS) {
    diagnostics.push({
      code: 'MICROWAVE_BUILTIN_MIN_WIDTH',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.microwaveStyle'],
      message: `Micro-ondas de embutir ("built-in-trim") exigem largura mínima de ${MICROWAVE_MIN_BUILTIN_WIDTH_METERS.toFixed(2)} m com moldura de nicho (atual ${widthMeters.toFixed(2)} m).`,
      hint: 'Aumente a largura para >= 0,54 m ou alterne para "countertop-handle".',
    });
  }

  const heightMeters = readNumber(p.heightMeters, MICROWAVE_DEFAULT_PARAMETERS.heightMeters);

  if (
    p.hasGrillRack === true &&
    (heightMeters < MICROWAVE_MIN_GRILL_HEIGHT_METERS ||
      widthMeters < MICROWAVE_MIN_GRILL_WIDTH_METERS)
  ) {
    diagnostics.push({
      code: 'MICROWAVE_GRILL_RACK_CLEARANCE',
      severity: 'error',
      path: heightMeters < MICROWAVE_MIN_GRILL_HEIGHT_METERS ? 'parameters.heightMeters' : 'parameters.widthMeters',
      relatedPaths: ['parameters.hasGrillRack'],
      message: `A grelha elevada de convecção exige altura interna mínima (${heightMeters.toFixed(2)} m >= ${MICROWAVE_MIN_GRILL_HEIGHT_METERS.toFixed(2)} m) e largura >= ${MICROWAVE_MIN_GRILL_WIDTH_METERS.toFixed(2)} m.`,
      hint: 'Aumente altura (>= 0,28 m) e largura (>= 0,46 m) ou desative "hasGrillRack".',
    });
  }

  if (p.hasTopVentHood === true && microwaveStyle === 'built-in-trim') {
    diagnostics.push({
      code: 'MICROWAVE_VENT_BUILTIN_CONFLICT',
      severity: 'error',
      path: 'parameters.hasTopVentHood',
      relatedPaths: ['parameters.microwaveStyle'],
      message:
        'Modelos de embutir ("built-in-trim") fecham rente ao nicho do armário e não permitem exaustor frontal superior externo.',
      hint: 'Desative "hasTopVentHood" ou alterne para "countertop-handle" ou "push-button-latch".',
    });
  }

  if (doorOpenDegrees < 0 || doorOpenDegrees > MICROWAVE_MAX_DOOR_ANGLE_DEGREES) {
    diagnostics.push({
      code: 'MICROWAVE_DOOR_CLEARANCE',
      severity: 'error',
      path: 'parameters.doorOpenDegrees',
      relatedPaths: ['parameters.widthMeters'],
      message: `O ângulo de abertura da porta (${doorOpenDegrees}°) deve permanecer entre 0° e ${MICROWAVE_MAX_DOOR_ANGLE_DEGREES}° para não colidir com o gabinete.`,
      hint: 'Ajuste "doorOpenDegrees" para o intervalo de 0° a 95°.',
    });
  }

  return diagnostics;
}

export interface MicrowavePresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<MicrowaveParameters>;
}

export const MICROWAVE_PRESETS: readonly MicrowavePresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Micro-ondas neutro em aço escovado com cavidade real, prato giratório de vidro, puxador vertical e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'microwave-base-neutral-01',
    parameters: {
      microwaveStyle: 'countertop-handle',
      widthMeters: 0.5,
      depthMeters: 0.38,
      heightMeters: 0.3,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#cfd4dc',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#222730',
      roughness: 0.32,
      finish: 'satin',
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'family-stainless-handle',
    name: 'Micro-ondas Inox 30L',
    description:
      'Full-size brushed stainless kitchen microwave with tall vertical pull bar, smoked glass viewing door, and green LED clock.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'microwave-stainless-30l-02',
    parameters: {
      microwaveStyle: 'countertop-handle',
      widthMeters: 0.54,
      depthMeters: 0.4,
      heightMeters: 0.32,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#c4cad4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d0d6de',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'classic-white-latch',
    name: 'Micro-ondas Branco Botão Trava',
    description:
      'Everyday painted-enamel countertop microwave featuring a large mechanical push-button door release latch and membrane keypad.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'microwave-white-latch-03',
    parameters: {
      microwaveStyle: 'push-button-latch',
      widthMeters: 0.48,
      depthMeters: 0.36,
      heightMeters: 0.28,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#eceff3',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#2b313a',
      roughness: 0.34,
      finish: 'gloss',
      wearRatio: 0.06,
    },
  },
  {
    id: 'retro-cream-1955',
    name: 'Micro-ondas Retrô Creme Anos 50',
    description:
      'Mid-century rounded cream enamel microwave with arched chrome pull handle, twin rotary dials, and circular chrome bezel.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'microwave-retro-cream-04',
    parameters: {
      microwaveStyle: 'retro-dial',
      widthMeters: 0.48,
      depthMeters: 0.36,
      heightMeters: 0.3,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#e6dac4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      roughness: 0.26,
      finish: 'gloss',
      wearRatio: 0.08,
    },
  },
  {
    id: 'builtin-kitchen-trim',
    name: 'Micro-ondas de Embutir Inox',
    description:
      'Wide architectural kitchen-column built-in microwave surrounded by a flush brushed stainless perimeter trim bezel.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'microwave-builtin-05',
    parameters: {
      microwaveStyle: 'built-in-trim',
      widthMeters: 0.6,
      depthMeters: 0.42,
      heightMeters: 0.36,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#1d222a',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#aeb6c2',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'compact-dorm-open',
    name: 'Compacto Porta Aberta com Prato',
    description:
      'Compact matte-black dorm microwave shown with its hinged door swung open 65° revealing the illuminated cavity and glass turntable.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'microwave-compact-open-06',
    parameters: {
      microwaveStyle: 'compact-solo',
      widthMeters: 0.44,
      depthMeters: 0.34,
      heightMeters: 0.26,
      doorOpenDegrees: 65,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#252a33',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#98a1ad',
      roughness: 0.38,
      finish: 'matte',
      wearRatio: 0.08,
    },
  },
  {
    id: 'atompunk-radarange',
    name: 'Forno Radarange Atompunk',
    description:
      'Space-Age Radarange countertop oven in satin cream enamel with continuous chrome trim, aqua viewing glass, and amber indicators.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'microwave-atompunk-07',
    parameters: {
      microwaveStyle: 'retro-dial',
      widthMeters: 0.5,
      depthMeters: 0.38,
      heightMeters: 0.3,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#e6dac4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-copper-heater',
    name: 'Aquecedor de Cobre Steampunk',
    description:
      'Victorian brass-and-iron culinary heater with riveted corner plates, pressure dial, side steam valve, and alchemical glass door.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'microwave-steampunk-08',
    parameters: {
      microwaveStyle: 'retro-dial',
      widthMeters: 0.5,
      depthMeters: 0.38,
      heightMeters: 0.32,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#322d2a',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.44,
      finish: 'satin',
      wearRatio: 0.18,
    },
  },
  {
    id: 'convection-grill-stainless',
    name: 'Micro-ondas Convecção & Grill 34L',
    description:
      'Brushed-stainless 34L convection microwave with hinged door open 55°, interior glass turntable, and elevated stainless wire grill rack.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'microwave-convection-grill-09',
    parameters: {
      microwaveStyle: 'countertop-handle',
      widthMeters: 0.54,
      depthMeters: 0.42,
      heightMeters: 0.32,
      doorOpenDegrees: 55,
      hasTurnTable: true,
      hasGrillRack: true,
      hasTopVentHood: false,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#bcc4cf',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#252a33',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'over-range-exhaust-pro',
    name: 'Micro-ondas Exaustor Over-the-Range',
    description:
      'Wide matte-obsidian over-the-range kitchen exhaust microwave with brushed stainless top vent louver brow and tubular vertical pull bar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'microwave-over-range-10',
    parameters: {
      microwaveStyle: 'countertop-handle',
      widthMeters: 0.62,
      depthMeters: 0.4,
      heightMeters: 0.36,
      doorOpenDegrees: 0,
      hasTurnTable: true,
      hasGrillRack: false,
      hasTopVentHood: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#1c2128',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#aeb6c2',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
] as const;

export function createDefaultMicrowaveRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<MicrowaveParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: MICROWAVE_GENERATOR_ID,
    generatorVersion: MICROWAVE_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...MICROWAVE_DEFAULT_PARAMETERS },
  });
}
