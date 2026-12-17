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
  | 'retro-wringer';

export const WASHER_MIN_WIDTH_METERS = 0.5;
export const WASHER_MIN_DEPTH_METERS = 0.48;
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
  readonly hasPedestal: boolean;
  readonly hasInternalDrum: boolean;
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

export const WASHING_MACHINE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'washerStyle',
    type: 'enum',
    label: 'Washer Architecture',
    description:
      'Laundry architecture: modern front-load porthole, vertical top-load agitator, sleek washer-dryer combo, tall stacked laundry tower, or 1950s retro wringer.',
    defaultValue: 'front-load',
    choices: [
      { value: 'front-load', label: 'Front-Load Porthole', weight: 3.4 },
      { value: 'top-load', label: 'Top-Load Agitator', weight: 2.6 },
      { value: 'washer-dryer-combo', label: 'Washer-Dryer Combo', weight: 2.2 },
      { value: 'stacked-laundry', label: 'Stacked Laundry Tower', weight: 1.6 },
      { value: 'retro-wringer', label: 'Retro 1950s Wringer', weight: 1.4 },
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
    max: 0.78,
    step: 0.02,
    defaultValue: 0.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back cabinet depth in meters.',
    unit: 'm',
    min: 0.48,
    max: 0.76,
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
    visibleWhen: (p) => p['washerStyle'] !== 'top-load' && p['washerStyle'] !== 'retro-wringer',
    dependencies: ['washerStyle'],
    subSeedComponent: 'motion',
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
      p['washerStyle'] === 'front-load' || p['washerStyle'] === 'washer-dryer-combo',
    dependencies: ['washerStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'hasInternalDrum',
    type: 'bool',
    label: 'Perforated Steel Drum',
    description: 'Includes internal stainless drum basket and agitator paddles visible through glass or open lid.',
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
    description: 'Illuminates the digital program timer, indicator lights, and drum halo.',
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
    defaultValue: 0.28,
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
  hasPedestal: false,
  hasInternalDrum: true,
  isPoweredLit: true,
  bodyMaterial: 'metal-painted',
  bodyColor: '#f1f4f8',
  hardwareMaterial: 'metal-iron',
  hardwareColor: '#262d38',
  roughness: 0.28,
  textureScale: 1.0,
  finish: 'gloss',
  wearRatio: 0.05,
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
    washerStyle !== 'washer-dryer-combo'
  ) {
    diagnostics.push({
      code: 'WASHER_PEDESTAL_CONFLICT',
      severity: 'error',
      path: 'parameters.hasPedestal',
      relatedPaths: ['parameters.washerStyle'],
      message: `O pedestal inferior elevado é compatível apenas com unidades frontais de módulo único (incompatível com "${washerStyle}").`,
      hint: 'Desative "hasPedestal" ou escolha "front-load" / "washer-dryer-combo".',
    });
  }

  if (
    drawerOpenRatio > 0 &&
    (washerStyle === 'top-load' || washerStyle === 'retro-wringer')
  ) {
    diagnostics.push({
      code: 'WASHER_DRAWER_CONFLICT',
      severity: 'error',
      path: 'parameters.drawerOpenRatio',
      relatedPaths: ['parameters.washerStyle'],
      message: `A gaveta frontal deslizante de sabão não se aplica a lavadoras verticais ("${washerStyle}").`,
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
      'Lavadora frontal branca neutra com tambor interno em aço, escotilha envidraçada, gaveta de sabão e painel digital sem desgaste.',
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
      hasPedestal: false,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#f1f4f8',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#262d38',
      roughness: 0.28,
      finish: 'gloss',
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'front-load-inox',
    name: 'Lavadora Frontal Inox 12kg',
    description:
      'Brushed stainless 12 kg front-loading washer with chrome door rim, central jog dial, and turquoise LED program readout.',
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
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#c4ccd6',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d0d7e0',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'front-load-open-drum',
    name: 'Frontal Aberta com Gaveta & Tambor',
    description:
      'White laundry washer posed with its glass porthole door swung open 65° and detergent dispenser drawer extended 60%.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-open-drum-03',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.6,
      depthMeters: 0.6,
      heightMeters: 0.86,
      doorOpenDegrees: 65,
      drawerOpenRatio: 0.6,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#edf1f6',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#252c36',
      roughness: 0.28,
      finish: 'gloss',
      wearRatio: 0.03,
    },
  },
  {
    id: 'top-load-agitator-white',
    name: 'Lavadora Vertical Top-Load Branca',
    description:
      'Classic vertical top-loading agitator washer with angled rear console, half-raised glass viewing lid, and inner perforated tub.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-top-load-04',
    parameters: {
      washerStyle: 'top-load',
      widthMeters: 0.64,
      depthMeters: 0.66,
      heightMeters: 0.98,
      doorOpenDegrees: 45,
      drawerOpenRatio: 0,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#f3f5f8',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cfd6de',
      roughness: 0.3,
      finish: 'gloss',
      wearRatio: 0.05,
    },
  },
  {
    id: 'stacked-laundry-tower',
    name: 'Torre Lavadora e Secadora Empilhada',
    description:
      'Full-height dual-drum stacked washer & dryer laundry tower with dark smoked central command band and dual porthole windows.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-stacked-tower-05',
    parameters: {
      washerStyle: 'stacked-laundry',
      widthMeters: 0.64,
      depthMeters: 0.68,
      heightMeters: 1.72,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#bfc7d1',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#1d222b',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'washer-dryer-compact',
    name: 'Lava e Seca Grafite Escovado',
    description:
      'Sleek graphite European washer-dryer combo featuring a full-width recessed dark control visor and large smoked porthole bezel.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-dryer-combo-06',
    parameters: {
      washerStyle: 'washer-dryer-combo',
      widthMeters: 0.6,
      depthMeters: 0.56,
      heightMeters: 0.86,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#363e4a',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#aab2be',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'pedestal-graphite-pro',
    name: 'Frontal Profissional com Pedestal',
    description:
      'Elevated commercial front-load washer mounted on a matching drawer storage pedestal for ergonomic loading height.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'washer-pedestal-pro-07',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.66,
      depthMeters: 0.68,
      heightMeters: 1.08,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      hasPedestal: true,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#2c333d',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#c4ccd6',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'retro-wringer-1950s',
    name: 'Lavadora Retrô com Espremedor 1954',
    description:
      'Nostalgic 1950s seafoam-mint enameled tub washer topped with twin chrome wringer rollers and mechanical agitator knob.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'washer-retro-wringer-08',
    parameters: {
      washerStyle: 'retro-wringer',
      widthMeters: 0.56,
      depthMeters: 0.56,
      heightMeters: 0.96,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#cde0d9',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d0d7df',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.08,
    },
  },
  {
    id: 'atompunk-bubble-wash',
    name: 'Cápsula Lavadora Atompunk Turquesa',
    description:
      'Space-Age rounded cream-and-aqua laundry pod with continuous chrome perimeter trim, aqua porthole dome, and amber telemetry lights.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'washer-atompunk-09',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.62,
      depthMeters: 0.62,
      heightMeters: 0.88,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      hasInternalDrum: true,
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
    id: 'steampunk-brass-tumbler',
    name: 'Tambor de Vapor Steampunk Mogno e Latão',
    description:
      'Victorian brass-bound steam tumbler washer with riveted corner brackets, copper steam feed pipes, side valve wheel, and pressure dial.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'washer-steampunk-10',
    parameters: {
      washerStyle: 'front-load',
      widthMeters: 0.62,
      depthMeters: 0.62,
      heightMeters: 0.88,
      doorOpenDegrees: 0,
      drawerOpenRatio: 0,
      hasInternalDrum: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#352f2b',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.16,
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
