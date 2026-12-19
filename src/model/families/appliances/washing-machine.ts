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

export const WASHING_MACHINE_GENERATOR_ID = 'appliances.washing-machine';
export const WASHING_MACHINE_GENERATOR_VERSION = 1;

export type WasherStyle =
  | 'front-load'
  | 'top-load'
  | 'washer-dryer-combo'
  | 'stacked-laundry'
  | 'retro-wringer'
  | 'commercial-laundromat'
  | 'twin-tub';

export type WasherDoorRimStyle =
  | 'modern-chrome'
  | 'smoked-acrylic'
  | 'matte-minimal'
  | 'riveted-industrial';

export type WasherGlassTint = 'clear' | 'smoked' | 'aqua';

export type WasherPanelLayout = 'center-dial' | 'dial-right' | 'full-touch';

export const WASHER_MIN_WIDTH_METERS = 0.5;
export const WASHER_MIN_DEPTH_METERS = 0.48;
export const WASHER_TWIN_TUB_MIN_WIDTH_METERS = 0.68;
export const WASHER_STACKED_MIN_HEIGHT_METERS = 1.46;
export const WASHER_SINGLE_MAX_HEIGHT_METERS = 1.12;
export const WASHER_MAX_DOOR_ANGLE_DEGREES = 115;

export interface WashingMachineParameters extends ParameterRecord {
  readonly washerStyle: WasherStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly doorOpenDegrees: number;
  readonly drawerOpenRatio: number;
  readonly doorRimStyle: WasherDoorRimStyle;
  readonly glassTint: WasherGlassTint;
  readonly panelLayout: WasherPanelLayout;
  readonly hasPedestal: boolean;
  readonly hasInternalDrum: boolean;
  readonly isPoweredLit: boolean;
  readonly hasDrainFilterHatch: boolean;
  readonly hasRearPlumbing: boolean;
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
  { value: 'metal-painted', label: 'Painted Enamel', weight: 3.4 },
  { value: 'metal-steel', label: 'Brushed Stainless Steel', weight: 2.8 },
  { value: 'plastic-molded', label: 'Matte Appliance Polymer', weight: 1.4 },
  { value: 'metal-iron', label: 'Dark Matte Steel', weight: 1.2 },
  { value: 'fantasy-ornate', label: 'Hammered Bronze / Copper', weight: 0.3 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Smoked Dark Alloy', weight: 2.8 },
  { value: 'metal-chrome', label: 'Polished Chrome Rim', weight: 2.5 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.8 },
  { value: 'plastic-molded', label: 'Polymer Controls', weight: 1.2 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 0.6 },
] as const;

const FINISH_CHOICES = [
  { value: 'gloss', label: 'Gloss', weight: 3.0 },
  { value: 'satin', label: 'Satin', weight: 2.8 },
  { value: 'matte', label: 'Matte', weight: 1.6 },
  { value: 'raw', label: 'Raw', weight: 0.3 },
] as const;

const DOOR_RIM_CHOICES = [
  { value: 'modern-chrome', label: 'Modern Chrome & Dark Inner Ring', weight: 3.2 },
  { value: 'smoked-acrylic', label: 'Full-Cover Smoked Acrylic', weight: 2.6 },
  { value: 'matte-minimal', label: 'Flush Matte Minimalist', weight: 1.8 },
  { value: 'riveted-industrial', label: 'Riveted Heavy Industrial', weight: 1.2 },
] as const;

const GLASS_TINT_CHOICES = [
  { value: 'clear', label: 'Crystal Clear Glass', weight: 3.4 },
  { value: 'smoked', label: 'Smoked Charcoal Glass', weight: 2.6 },
  { value: 'aqua', label: 'Cool Aqua Tinted Glass', weight: 1.4 },
] as const;

const PANEL_LAYOUT_CHOICES = [
  { value: 'center-dial', label: 'Center Jog Dial + Wide LED', weight: 3.2 },
  { value: 'dial-right', label: 'Right Dial + Split Status Bar', weight: 2.2 },
  { value: 'full-touch', label: 'Sleek Full-Touch Glass Bar', weight: 2.0 },
] as const;

const isFrontPortholeStyle = (style: unknown): boolean =>
  style === 'front-load' ||
  style === 'washer-dryer-combo' ||
  style === 'stacked-laundry' ||
  style === 'commercial-laundromat';

export const WASHING_MACHINE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'washerStyle',
    type: 'enum',
    label: 'Washer Architecture',
    description:
      'Laundry architecture: modern front-load porthole, vertical top-load agitator, sleek washer-dryer combo, tall stacked laundry tower, commercial laundromat coin washer, dual twin-tub semi-auto, or 1950s retro wringer.',
    defaultValue: 'front-load',
    choices: [
      { value: 'front-load', label: 'Front-Load Porthole', weight: 3.4 },
      { value: 'top-load', label: 'Top-Load Agitator', weight: 2.4 },
      { value: 'washer-dryer-combo', label: 'Washer-Dryer Combo', weight: 2.2 },
      { value: 'stacked-laundry', label: 'Stacked Laundry Tower', weight: 1.6 },
      { value: 'commercial-laundromat', label: 'Commercial Laundromat', weight: 1.5 },
      { value: 'twin-tub', label: 'Twin-Tub Semi-Auto', weight: 1.3 },
      { value: 'retro-wringer', label: 'Retro 1950s Wringer', weight: 1.2 },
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
    min: 0.5,
    max: 0.84,
    step: 0.02,
    defaultValue: 0.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['washerStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back cabinet depth in meters.',
    unit: 'm',
    min: 0.48,
    max: 0.78,
    step: 0.02,
    defaultValue: 0.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Overall height in meters (including leveling feet or pedestal/stacked unit).',
    unit: 'm',
    min: 0.78,
    max: 1.86,
    step: 0.02,
    defaultValue: 0.86,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['washerStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'doorOpenDegrees',
    type: 'int',
    label: 'Door / Lid Open Angle',
    description: 'Swing angle for front porthole door or top-load lid (0° closed to 115° open).',
    unit: 'deg',
    min: 0,
    max: 115,
    step: 5,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'motion',
  },
  {
    key: 'drawerOpenRatio',
    type: 'float',
    label: 'Detergent Drawer Slide',
    description: 'Slide extension of the upper-left detergent dispenser drawer (0 closed to 0.8 open).',
    min: 0,
    max: 0.8,
    step: 0.1,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => isFrontPortholeStyle(p['washerStyle']),
    dependencies: ['washerStyle'],
    subSeedComponent: 'motion',
  },
  {
    key: 'doorRimStyle',
    type: 'enum',
    label: 'Porthole Door Rim Style',
    description: 'Visual design of the front porthole frame, handle scoop, and hardware bolts.',
    defaultValue: 'modern-chrome',
    choices: DOOR_RIM_CHOICES,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => isFrontPortholeStyle(p['washerStyle']),
    dependencies: ['washerStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'glassTint',
    type: 'enum',
    label: 'Viewing Glass Tint',
    description: 'Optical tint of the concave porthole glass bowl or panoramic top viewing lid.',
    defaultValue: 'clear',
    choices: GLASS_TINT_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['washerStyle'] !== 'retro-wringer',
    dependencies: ['washerStyle'],
    subSeedComponent: 'materials',
  },
  {
    key: 'panelLayout',
    type: 'enum',
    label: 'Control Panel Layout',
    description: 'Arrangement of the program jog dial, touch buttons, and digital cycle display.',
    defaultValue: 'center-dial',
    choices: PANEL_LAYOUT_CHOICES,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['washerStyle'] === 'front-load' ||
      p['washerStyle'] === 'washer-dryer-combo' ||
      p['washerStyle'] === 'stacked-laundry',
    dependencies: ['washerStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasPedestal',
    type: 'bool',
    label: 'Raised Storage Pedestal',
    description: 'Mounts the front-load unit atop a matching lower storage drawer pedestal.',
    defaultValue: false,
    trueWeight: 0.25,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['washerStyle'] === 'front-load' ||
      p['washerStyle'] === 'washer-dryer-combo' ||
      p['washerStyle'] === 'commercial-laundromat',
    dependencies: ['washerStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'hasInternalDrum',
    type: 'bool',
    label: 'Perforated Steel Drum',
    description: 'Includes internal diamond-perforated stainless steel drum and agitator lifters visible through glass or open door.',
    defaultValue: true,
    trueWeight: 0.96,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredLit',
    type: 'bool',
    label: 'Cycle Display & LED Ring',
    description: 'Illuminates the digital 0:48 program timer, indicator bars, and start button.',
    defaultValue: true,
    trueWeight: 0.88,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasDrainFilterHatch',
    type: 'bool',
    label: 'Drain Pump Filter Hatch',
    description: 'Adds the lower-right service flap with release notch for the lint and drain pump filter.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => isFrontPortholeStyle(p['washerStyle']),
    dependencies: ['washerStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasRearPlumbing',
    type: 'bool',
    label: 'Rear Water Valves & Drain Hose',
    description: 'Models rear cold/hot water inlet valves, corrugated U-loop drain hose, and power cord entry.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Cabinet Material',
    description: 'Exterior laundry cabinet shell material.',
    defaultValue: 'metal-painted',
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
    description: 'Exterior cabinet enamel or steel tint.',
    defaultValue: '#f1f4f8',
    palette: ['#f1f4f8', '#c6cdd6', '#333b46', '#d8e3df', '#e6dac4'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Door Bezel & Controls Material',
    description: 'Material for door ring, program dial, trim strips, and leveling feet.',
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
    label: 'Bezel & Controls Color',
    description: 'Tint for porthole ring, hinges, and control panel dial.',
    defaultValue: '#262d38',
    palette: ['#262d38', '#ccd3da', '#3c434f', '#c49844', '#eaecef'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global cabinet roughness.',
    min: 0.14,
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
    description: 'Procedural surface finish scale.',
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
    description: 'Global exterior enamel or metal sheen.',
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
    description: 'Utility room scuffing and light edge wear.',
    min: 0,
    max: 0.85,
    step: 0.05,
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
    description: 'Subtle enamel panel tonal variation.',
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

export const WASHING_MACHINE_DEFAULT_PARAMETERS: WashingMachineParameters = {
  washerStyle: 'front-load',
  widthMeters: 0.6,
  depthMeters: 0.6,
  heightMeters: 0.86,
  doorOpenDegrees: 0,
  drawerOpenRatio: 0,
  doorRimStyle: 'modern-chrome',
  glassTint: 'clear',
  panelLayout: 'center-dial',
  hasPedestal: false,
  hasInternalDrum: true,
  isPoweredLit: true,
  hasDrainFilterHatch: true,
  hasRearPlumbing: true,
  bodyMaterial: 'metal-painted',
  bodyColor: '#f1f4f8',
  hardwareMaterial: 'metal-iron',
  hardwareColor: '#262d38',
  roughness: 0.24,
  textureScale: 1.0,
  finish: 'gloss',
  wearRatio: 0.04,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateWashingMachineSemantics(
  parameters: ParameterRecord,
): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<WashingMachineParameters>;
  const washerStyle: WasherStyle = p.washerStyle ?? 'front-load';
  const widthMeters = readNumber(
    p.widthMeters,
    WASHING_MACHINE_DEFAULT_PARAMETERS.widthMeters,
  );
  const depthMeters = readNumber(
    p.depthMeters,
    WASHING_MACHINE_DEFAULT_PARAMETERS.depthMeters,
  );
  const heightMeters = readNumber(
    p.heightMeters,
    WASHING_MACHINE_DEFAULT_PARAMETERS.heightMeters,
  );
  const doorOpenDegrees = readNumber(
    p.doorOpenDegrees,
    WASHING_MACHINE_DEFAULT_PARAMETERS.doorOpenDegrees,
  );
  const drawerOpenRatio = readNumber(
    p.drawerOpenRatio,
    WASHING_MACHINE_DEFAULT_PARAMETERS.drawerOpenRatio,
  );

  if (widthMeters < WASHER_MIN_WIDTH_METERS || depthMeters < WASHER_MIN_DEPTH_METERS) {
    diagnostics.push({
      code: 'WASHER_PROPORTIONS_TOO_COMPACT',
      severity: 'error',
      path: widthMeters < WASHER_MIN_WIDTH_METERS ? 'parameters.widthMeters' : 'parameters.depthMeters',
      relatedPaths: ['parameters.hasInternalDrum'],
      message: `As dimensões (${widthMeters.toFixed(2)} × ${depthMeters.toFixed(2)} m) são compactas demais para alojar a cuba e o tambor interno (mínimo 0,50 × 0,48 m).`,
      hint: 'Ajuste "widthMeters >= 0,50 m" e "depthMeters >= 0,48 m".',
    });
  }

  if (washerStyle === 'twin-tub' && widthMeters < WASHER_TWIN_TUB_MIN_WIDTH_METERS) {
    diagnostics.push({
      code: 'WASHER_TWIN_TUB_MIN_WIDTH',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.washerStyle'],
      message: `O modelo de cuba dupla ("twin-tub") exige largura mínima de ${WASHER_TWIN_TUB_MIN_WIDTH_METERS.toFixed(2)} m para acomodar o tanque de lavagem e a centrífuga lado a lado (atual ${widthMeters.toFixed(2)} m).`,
      hint: 'Aumente "widthMeters" para >= 0,68 m ou selecione uma lavadora de câmara única.',
    });
  }

  if (washerStyle === 'stacked-laundry' && heightMeters < WASHER_STACKED_MIN_HEIGHT_METERS) {
    diagnostics.push({
      code: 'WASHER_STACKED_MIN_HEIGHT',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.washerStyle'],
      message: `A torre empilhada ("stacked-laundry") exige altura mínima de ${WASHER_STACKED_MIN_HEIGHT_METERS.toFixed(2)} m para acomodar lavadora inferior e secadora superior sem comprimir os tambores (atual ${heightMeters.toFixed(2)} m).`,
      hint: 'Aumente "heightMeters" para >= 1,46 m ou selecione um modelo de câmara única.',
    });
  }

  if (washerStyle !== 'stacked-laundry' && heightMeters > WASHER_SINGLE_MAX_HEIGHT_METERS) {
    diagnostics.push({
      code: 'WASHER_SINGLE_MAX_HEIGHT',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.washerStyle'],
      message: `Lavadoras de módulo único não devem ultrapassar ${WASHER_SINGLE_MAX_HEIGHT_METERS.toFixed(2)} m de altura (atual ${heightMeters.toFixed(2)} m).`,
      hint: 'Reduza "heightMeters" para <= 1,12 m ou alterne para "stacked-laundry".',
    });
  }

  if (
    p.hasPedestal === true &&
    washerStyle !== 'front-load' &&
    washerStyle !== 'washer-dryer-combo' &&
    washerStyle !== 'commercial-laundromat'
  ) {
    diagnostics.push({
      code: 'WASHER_PEDESTAL_CONFLICT',
      severity: 'error',
      path: 'parameters.hasPedestal',
      relatedPaths: ['parameters.washerStyle'],
      message: `O pedestal inferior elevado é compatível apenas com unidades frontais de módulo único (incompatível com "${washerStyle}").`,
      hint: 'Desative "hasPedestal" ou escolha "front-load", "washer-dryer-combo" ou "commercial-laundromat".',
    });
  }

  if (drawerOpenRatio > 0 && !isFrontPortholeStyle(washerStyle)) {
    diagnostics.push({
      code: 'WASHER_DRAWER_CONFLICT',
      severity: 'error',
      path: 'parameters.drawerOpenRatio',
      relatedPaths: ['parameters.washerStyle'],
      message: `A gaveta frontal deslizante de sabão não se aplica a lavadoras de abertura superior ("${washerStyle}").`,
      hint: 'Defina "drawerOpenRatio" como 0 ou alterne para um modelo frontal.',
    });
  }

  if (doorOpenDegrees < 0 || doorOpenDegrees > WASHER_MAX_DOOR_ANGLE_DEGREES) {
    diagnostics.push({
      code: 'WASHER_DOOR_ANGLE_RANGE',
      severity: 'error',
      path: 'parameters.doorOpenDegrees',
      relatedPaths: ['parameters.washerStyle'],
      message: `O ângulo de abertura da porta/tampa (${doorOpenDegrees}°) deve permanecer entre 0° e ${WASHER_MAX_DOOR_ANGLE_DEGREES}°.`,
      hint: 'Ajuste "doorOpenDegrees" para 0..115°.',
    });
  }

  return diagnostics;
}

export interface WashingMachinePresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<WashingMachineParameters>;
}

export const WASHING_MACHINE_PRESETS: readonly WashingMachinePresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Lavadora frontal branca neutra com tambor inox perfurado, escotilha em vidro cristalino côncavo, aro cromado e visor digital sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-base-neutral-01',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.6,
      depthMeters: 0.6,
      heightMeters: 0.86,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'modern-chrome',
      glassTint: 'clear',
      panelLayout: 'center-dial',
      hasPedestal: false,
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#f1f4f8',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#262d38',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'front-load-inox',
    name: 'Lavadora Frontal Inox 12kg',
    description:
      'Brushed stainless 12 kg front-loading washer with polished chrome porthole bezel, central jog dial, crystal concave glass, and LED readout.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-front-inox-02',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.62,
      depthMeters: 0.62,
      heightMeters: 0.86,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'modern-chrome',
      glassTint: 'clear',
      panelLayout: 'center-dial',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#c4ccd6',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d4dbe3',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'front-load-open-drum',
    name: 'Frontal Aberta com Gaveta & Tambor',
    description:
      'White front-load washer posed with its concave glass door swung open 72° and 3-compartment detergent drawer extended 65% to showcase the perforated stainless drum.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-open-drum-03',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.6,
      depthMeters: 0.6,
      heightMeters: 0.86,
      doorOpenDegrees: 72,
      drawerOpenRatio: 0.65,
      doorRimStyle: 'modern-chrome',
      glassTint: 'clear',
      panelLayout: 'center-dial',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#edf1f6',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#252c36',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'front-load-smoked-bespoke',
    name: 'Frontal Bespoke Acrílico Fumê',
    description:
      'Minimalist snow-white front-load washer with full-cover smoked acrylic door rim, tinted optical porthole, and sleek full-touch glass control bar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-bespoke-smoked-04',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.6,
      depthMeters: 0.6,
      heightMeters: 0.86,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'smoked-acrylic',
      glassTint: 'smoked',
      panelLayout: 'full-touch',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#f6f8fb',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#191e26',
      roughness: 0.2,
      finish: 'gloss',
      wearRatio: 0.0,
    },
  },
  {
    id: 'front-load-obsidian-touch',
    name: 'Lava e Seca Obsidian Full-Touch',
    description:
      'Matte charcoal obsidian washer-dryer combo with flush full-touch LED fascia, smoked acrylic rim, and deep diamond stainless drum.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-obsidian-touch-05',
    parameters: {
      washerStyle: 'washer-dryer-combo',
      widthMeters: 0.6,
      depthMeters: 0.6,
      heightMeters: 0.86,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'smoked-acrylic',
      glassTint: 'smoked',
      panelLayout: 'full-touch',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#252b34',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#14181f',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'top-load-agitator-white',
    name: 'Lavadora Vertical Top-Load Branca',
    description:
      'Classic vertical top-loading agitator washer with 14° sloped rear console, half-raised panoramic glass lid, and perforated stainless basket with helical agitator.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-top-load-06',
    parameters: {
      washerStyle: 'top-load',
      widthMeters: 0.64,
      depthMeters: 0.66,
      heightMeters: 0.98,
      doorOpenDegrees: 48,
      drawerOpenRatio: 0,
      glassTint: 'clear',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#f3f5f8',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cfd6de',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.03,
    },
  },
  {
    id: 'top-load-inox-glass',
    name: 'Lavadora Vertical Inox Tampa Vidro',
    description:
      'Modern brushed-steel top-load washer with closed smoked panoramic glass lid revealing the perforated stainless drum and central agitator inside.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-top-inox-07',
    parameters: {
      washerStyle: 'top-load',
      widthMeters: 0.64,
      depthMeters: 0.66,
      heightMeters: 0.98,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      glassTint: 'smoked',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#bcc5cf',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#222831',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'stacked-laundry-tower',
    name: 'Torre Lavadora e Secadora Empilhada',
    description:
      'Full-height dual-drum stacked washer & dryer laundry tower with central dual-cycle command bridge and two glazed concave porthole doors.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-stacked-tower-08',
    parameters: {
      washerStyle: 'stacked-laundry',
      widthMeters: 0.64,
      depthMeters: 0.68,
      heightMeters: 1.74,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'smoked-acrylic',
      glassTint: 'smoked',
      panelLayout: 'center-dial',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#bfc7d1',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#1d222b',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'washer-dryer-compact',
    name: 'Lava e Seca Grafite Escovado',
    description:
      'Sleek graphite European washer-dryer combo featuring a full-width dark control visor, right-side jog dial, and chrome-rimmed porthole.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-dryer-combo-09',
    parameters: {
      washerStyle: 'washer-dryer-combo',
      widthMeters: 0.6,
      depthMeters: 0.56,
      heightMeters: 0.86,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'modern-chrome',
      glassTint: 'smoked',
      panelLayout: 'dial-right',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#363e4a',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#b8c0cc',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'pedestal-graphite-pro',
    name: 'Frontal Profissional com Pedestal',
    description:
      'Elevated high-capacity front-load washer mounted atop a matching pull-out laundry storage pedestal for ergonomic loading height.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-pedestal-pro-10',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.66,
      depthMeters: 0.68,
      heightMeters: 1.08,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'modern-chrome',
      glassTint: 'clear',
      panelLayout: 'center-dial',
      hasPedestal: true,
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#2c333d',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#c4ccd6',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'commercial-coin-inox',
    name: 'Lavadora Industrial Lavanderia Inox',
    description:
      'Heavy-duty self-service laundromat stainless washer with bolted industrial plinth, top coin/card pay terminal, riveted steel porthole, and heavy cast latch handle.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-commercial-coin-11',
    parameters: {
      washerStyle: 'commercial-laundromat',
      widthMeters: 0.68,
      depthMeters: 0.72,
      heightMeters: 1.06,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'riveted-industrial',
      glassTint: 'clear',
      panelLayout: 'center-dial',
      hasPedestal: false,
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#c5ccd4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cfd6de',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.06,
    },
  },
  {
    id: 'twin-tub-classic',
    name: 'Tanquinho Cuba Dupla Clássico',
    description:
      'Compact semi-automatic twin-tub washer with left pulsator wash basin, right stainless spin-dryer drum, aqua tinted dual top lids, and triple rotary timers.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-twin-tub-12',
    parameters: {
      washerStyle: 'twin-tub',
      widthMeters: 0.76,
      depthMeters: 0.48,
      heightMeters: 0.88,
      doorOpenDegrees: 30,
      drawerOpenRatio: 0,
      glassTint: 'aqua',
      hasPedestal: false,
      hasInternalDrum: true,
      isPoweredLit: false,
      hasDrainFilterHatch: false,
      hasRearPlumbing: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#eef2f6',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#2d4b6e',
      roughness: 0.3,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-wringer-1950s',
    name: 'Lavadora Retrô com Espremedor 1954',
    description:
      'Nostalgic 1950s seafoam-mint enameled tub washer topped with twin chrome wringer rollers, side hand crank, domed lid, and mechanical dial.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'washer-retro-wringer-13',
    parameters: {
      washerStyle: 'retro-wringer',
      widthMeters: 0.56,
      depthMeters: 0.56,
      heightMeters: 0.96,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      hasInternalDrum: true,
      isPoweredLit: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#cde0d9',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d0d7df',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.06,
    },
  },
  {
    id: 'atompunk-bubble-wash',
    name: 'Cápsula Lavadora Atompunk Turquesa',
    description:
      'Space-Age rounded cream-and-aqua laundry pod with continuous chrome perimeter trim, aqua concave porthole glass, and amber telemetry lights.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'washer-atompunk-14',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.62,
      depthMeters: 0.62,
      heightMeters: 0.88,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'modern-chrome',
      glassTint: 'aqua',
      panelLayout: 'center-dial',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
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
    id: 'steampunk-brass-tumbler',
    name: 'Tambor de Vapor Steampunk Mogno e Latão',
    description:
      'Victorian brass-bound steam tumbler washer with riveted industrial porthole, corner brackets, copper steam feed pipes, side valve wheel, and pressure dial.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'washer-steampunk-15',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.62,
      depthMeters: 0.62,
      heightMeters: 0.88,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      doorRimStyle: 'riveted-industrial',
      glassTint: 'clear',
      panelLayout: 'center-dial',
      hasInternalDrum: true,
      isPoweredLit: true,
      hasDrainFilterHatch: true,
      hasRearPlumbing: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#352f2b',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.4,
      finish: 'satin',
      wearRatio: 0.14,
    },
  },
] as const;

export function createDefaultWashingMachineRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<WashingMachineParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: WASHING_MACHINE_GENERATOR_ID,
    generatorVersion: WASHING_MACHINE_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...WASHING_MACHINE_DEFAULT_PARAMETERS },
  });
}
