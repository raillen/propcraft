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

export const KEYBOARD_GENERATOR_ID = 'electronics.keyboard';
export const KEYBOARD_GENERATOR_VERSION = 1;

export type KeyboardLayout =
  | 'full-size'
  | 'tkl'
  | 'compact-60'
  | 'retro-ibm'
  | 'ergo-split';

export const KEYBOARD_MIN_FULLSIZE_WIDTH_METERS = 0.4;
export const KEYBOARD_MAX_COMPACT_WIDTH_METERS = 0.36;
export const KEYBOARD_MAX_COMPACT_DEPTH_METERS = 0.14;
export const KEYBOARD_MIN_ERGO_WIDTH_METERS = 0.36;
export const KEYBOARD_MIN_ERGO_DEPTH_METERS = 0.15;

export interface KeyboardParameters extends ParameterRecord {
  readonly keyboardLayout: KeyboardLayout;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly hasWristRest: boolean;
  readonly hasInclineFeet: boolean;
  readonly hasCable: boolean;
  readonly isBacklit: boolean;
  readonly hasRotaryEncoder: boolean;
  readonly hasWeightBar: boolean;
  readonly caseMaterial: MaterialPresetId;
  readonly caseColor: string;
  readonly keycapMaterial: MaterialPresetId;
  readonly keycapColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const CASE_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Anodized Dark Aluminum', weight: 3.0 },
  { value: 'metal-steel', label: 'Brushed Silver Aluminum', weight: 2.2 },
  { value: 'plastic-molded', label: 'Molded ABS / Polycarbonate', weight: 2.8 },
  { value: 'wood-dark', label: 'Walnut Wood Frame', weight: 1.4 },
  { value: 'wood-light', label: 'Maple Wood Frame', weight: 1.0 },
] as const;

const KEYCAP_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'PBT / ABS Keycaps', weight: 3.8 },
  { value: 'metal-steel', label: 'Machined Metal Caps', weight: 0.7 },
  { value: 'fantasy-ornate', label: 'Brass / Cream Caps', weight: 0.5 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Accent Polymer Keycaps', weight: 3.2 },
  { value: 'metal-chrome', label: 'Polished Chrome Trim', weight: 1.8 },
  { value: 'metal-steel', label: 'Brushed Steel Weight / Trim', weight: 1.6 },
  { value: 'fantasy-ornate', label: 'Aged Brass Trim', weight: 1.4 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.0 },
  { value: 'matte', label: 'Matte', weight: 2.8 },
  { value: 'gloss', label: 'Gloss', weight: 1.0 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const KEYBOARD_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'keyboardLayout',
    type: 'enum',
    label: 'Keyboard Layout / Architecture',
    description:
      'Form factor: full-size 104-key with numpad, compact 80% TKL, minimalist 60%, heavy stepped 1980s terminal, or sculpted split Alice ergonomic layout.',
    defaultValue: 'tkl',
    choices: [
      { value: 'tkl', label: 'TKL (80% Tenkeyless)', weight: 3.0 },
      { value: 'full-size', label: 'Full-Size (100% Numpad)', weight: 2.4 },
      { value: 'compact-60', label: 'Compact 60%', weight: 2.2 },
      { value: 'retro-ibm', label: 'Retro Stepped Terminal (1980s)', weight: 1.6 },
      { value: 'ergo-split', label: 'Ergonomic Split Alice', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Chassis Width',
    description: 'Left-to-right width of the keyboard chassis.',
    unit: 'm',
    min: 0.28,
    max: 0.52,
    step: 0.01,
    defaultValue: 0.36,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['keyboardLayout'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Chassis Depth',
    description: 'Front-to-back depth of the keyboard body excluding optional palm rest.',
    unit: 'm',
    min: 0.1,
    max: 0.22,
    step: 0.01,
    defaultValue: 0.14,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['keyboardLayout'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Rear Profile Height',
    description: 'Total height from the desk surface to the top rear bezel edge.',
    unit: 'm',
    min: 0.022,
    max: 0.056,
    step: 0.002,
    defaultValue: 0.032,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['keyboardLayout'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'hasWristRest',
    type: 'bool',
    label: 'Ergonomic Wrist Rest',
    description: 'Places a contoured palm rest directly flush in front of the keyboard.',
    defaultValue: false,
    trueWeight: 0.45,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasInclineFeet',
    type: 'bool',
    label: 'Flip-Out Incline Feet',
    description: 'Deploys angled rear kickstands with rubber pads grounded at Y = 0.',
    defaultValue: true,
    trueWeight: 0.78,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasCable',
    type: 'bool',
    label: 'Coiled Aviator Cable',
    description: 'Attaches a rear USB-C braided and coiled cable with a machined aviator coupler.',
    defaultValue: true,
    trueWeight: 0.72,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'isBacklit',
    type: 'bool',
    label: 'Per-Key Backlighting',
    description: 'Illuminates the under-key switch plate and top status LEDs.',
    defaultValue: true,
    trueWeight: 0.75,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasRotaryEncoder',
    type: 'bool',
    label: 'Rotary Volume Knob',
    description: 'Adds a knurled CNC rotary media encoder and machined collar bezel in the upper-right deck.',
    defaultValue: false,
    trueWeight: 0.45,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['keyboardLayout'] !== 'retro-ibm',
    dependencies: ['keyboardLayout'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasWeightBar',
    type: 'bool',
    label: 'Chamfered Acoustic Weight Bar',
    description: 'Mounts a contrasting metallic acoustic weight bar and side accent strip along the rear underside.',
    defaultValue: false,
    trueWeight: 0.5,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'caseMaterial',
    type: 'material',
    label: 'Chassis Material',
    description: 'Material for the main CNC aluminum, ABS, or wood keyboard housing.',
    defaultValue: 'metal-iron',
    choices: CASE_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'caseColor',
    type: 'color',
    label: 'Chassis Color',
    description: 'Primary housing finish color.',
    defaultValue: '#262b33',
    palette: ['#262b33', '#d4d8de', '#dcd4c0', '#5a3a26', '#1e423d', '#3a424e'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'keycapMaterial',
    type: 'material',
    label: 'Keycap Material',
    description: 'Material for primary alphanumeric keycaps.',
    defaultValue: 'plastic-molded',
    choices: KEYCAP_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'keycapColor',
    type: 'color',
    label: 'Alphanumeric Keycap Color',
    description: 'Base color of the main alphanumeric keycaps.',
    defaultValue: '#d8dce2',
    palette: ['#d8dce2', '#2b3038', '#e2d9c5', '#c8d6cf', '#1b2028', '#d2c2ab'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Modifier & Trim Material',
    description: 'Material for modifier caps, Escape/Enter accents, and cable coupler.',
    defaultValue: 'plastic-molded',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Modifier & Trim Color',
    description: 'Color for Esc, Enter, spacebar/modifier keys, and hardware.',
    defaultValue: '#1d7a6c',
    palette: ['#1d7a6c', '#c94c24', '#4b5563', '#c89b44', '#2a568f', '#b8c2cc'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Overall tactile finish roughness for chassis and keycaps.',
    unit: 'ratio',
    min: 0.15,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.38,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural grain scale.',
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
    description: 'Specular coat applied to housing and trim.',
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
    label: 'Wear & Shine',
    description: 'Keycap shine and chassis edge wear intensity.',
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

export const KEYBOARD_DEFAULT_PARAMETERS: KeyboardParameters = {
  keyboardLayout: 'tkl',
  widthMeters: 0.36,
  depthMeters: 0.14,
  heightMeters: 0.032,
  hasWristRest: false,
  hasInclineFeet: true,
  hasCable: true,
  isBacklit: true,
  hasRotaryEncoder: false,
  hasWeightBar: false,
  caseMaterial: 'metal-iron',
  caseColor: '#262b33',
  keycapMaterial: 'plastic-molded',
  keycapColor: '#d8dce2',
  accentMaterial: 'plastic-molded',
  accentColor: '#1d7a6c',
  roughness: 0.38,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.03,
};

export function validateKeyboardSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const params = {
    ...KEYBOARD_DEFAULT_PARAMETERS,
    ...(parameters as Partial<KeyboardParameters>),
  };
  const diagnostics: Diagnostic[] = [];

  if (
    (params.keyboardLayout === 'full-size' || params.keyboardLayout === 'retro-ibm') &&
    params.widthMeters < KEYBOARD_MIN_FULLSIZE_WIDTH_METERS - 1e-4
  ) {
    diagnostics.push({
      code: 'KEYBOARD_FULLSIZE_TOO_NARROW',
      severity: 'error',
      message: `O layout "${params.keyboardLayout}" com bloco numérico exige largura mínima de ${KEYBOARD_MIN_FULLSIZE_WIDTH_METERS.toFixed(2)} m (atual: ${params.widthMeters.toFixed(2)} m).`,
      hint: 'Aumente a largura para pelo menos 0,40 m ou troque para TKL / Compact 60%.',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.keyboardLayout', 'parameters.widthMeters'],
    });
  }

  if (
    params.keyboardLayout === 'compact-60' &&
    (params.widthMeters > KEYBOARD_MAX_COMPACT_WIDTH_METERS + 1e-4 ||
      params.depthMeters > KEYBOARD_MAX_COMPACT_DEPTH_METERS + 1e-4)
  ) {
    diagnostics.push({
      code: 'KEYBOARD_COMPACT_TOO_WIDE',
      severity: 'error',
      message: `Teclado compacto 60% não deve exceder ${KEYBOARD_MAX_COMPACT_WIDTH_METERS.toFixed(2)} m × ${KEYBOARD_MAX_COMPACT_DEPTH_METERS.toFixed(2)} m (atual: ${params.widthMeters.toFixed(2)} m × ${params.depthMeters.toFixed(2)} m).`,
      hint: 'Reduza largura/profundidade do formato 60% ou altere o layout para TKL ou Full-Size.',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.keyboardLayout', 'parameters.widthMeters', 'parameters.depthMeters'],
    });
  }

  if (
    params.keyboardLayout === 'ergo-split' &&
    (params.widthMeters < KEYBOARD_MIN_ERGO_WIDTH_METERS - 1e-4 ||
      params.depthMeters < KEYBOARD_MIN_ERGO_DEPTH_METERS - 1e-4)
  ) {
    diagnostics.push({
      code: 'KEYBOARD_ERGO_NEEDS_ENVELOPE',
      severity: 'error',
      message: `O layout ergonômico bipartido exige largura mínima de ${KEYBOARD_MIN_ERGO_WIDTH_METERS.toFixed(2)} m e profundidade mínima de ${KEYBOARD_MIN_ERGO_DEPTH_METERS.toFixed(2)} m.`,
      hint: 'Ajuste a largura para >= 0,36 m e a profundidade para >= 0,15 m para acomodar as alas anguladas.',
      path: 'parameters.depthMeters',
      relatedPaths: ['parameters.keyboardLayout', 'parameters.widthMeters', 'parameters.depthMeters'],
    });
  }

  if (params.keyboardLayout === 'retro-ibm' && params.hasRotaryEncoder) {
    diagnostics.push({
      code: 'KEYBOARD_RETRO_NO_ENCODER',
      severity: 'error',
      message: 'O terminal clássico dos anos 80 ("retro-ibm") não comporta knob rotativo de mídia no chassi escalonado.',
      hint: 'Desative o knob rotativo ou troque para TKL, Compact 60%, Full-Size ou Ergonomic Split.',
      path: 'parameters.hasRotaryEncoder',
      relatedPaths: ['parameters.keyboardLayout', 'parameters.hasRotaryEncoder'],
    });
  }

  return diagnostics;
}

export interface KeyboardPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<KeyboardParameters>;
}

export const KEYBOARD_PRESETS: readonly KeyboardPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Teclado mecânico TKL 80% neutro em alumínio grafite com keycaps cinza-claro, destaque verde-petróleo e sem desgaste.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-base-neutral-01',
    parameters: {
      keyboardLayout: 'tkl',
      widthMeters: 0.36,
      depthMeters: 0.14,
      heightMeters: 0.032,
      hasWristRest: false,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: true,
      caseMaterial: 'metal-iron',
      caseColor: '#262b33',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#d8dce2',
      accentMaterial: 'plastic-molded',
      accentColor: '#1d7a6c',
      roughness: 0.38,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'custom-mechanical-tkl',
    name: 'Mecânico TKL Custom Cabo Espiral',
    description: 'Custom CNC TKL mechanical keyboard with dark keycaps, vermilion Esc/Enter accents, backlit plate, and coiled aviator cable.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-custom-tkl-02',
    parameters: {
      keyboardLayout: 'tkl',
      widthMeters: 0.37,
      depthMeters: 0.14,
      heightMeters: 0.034,
      hasWristRest: true,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: true,
      caseMaterial: 'metal-steel',
      caseColor: '#b5bdc7',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#2c323b',
      accentMaterial: 'plastic-molded',
      accentColor: '#d14b28',
      roughness: 0.32,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'fullsize-workstation-100',
    name: 'Teclado Completo 104 Teclas',
    description: 'Full-size 104-key workstation keyboard with integrated numeric keypad, status indicator cluster, and brushed steel body.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-fullsize-100-03',
    parameters: {
      keyboardLayout: 'full-size',
      widthMeters: 0.45,
      depthMeters: 0.14,
      heightMeters: 0.03,
      hasWristRest: false,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: true,
      caseMaterial: 'metal-iron',
      caseColor: '#1f242c',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#373e48',
      accentMaterial: 'metal-steel',
      accentColor: '#6f7c8c',
      roughness: 0.4,
      finish: 'matte',
      wearRatio: 0.05,
    },
  },
  {
    id: 'compact-60-minimal',
    name: 'Compacto 60% Minimalista',
    description: 'Ultra-compact 60% wireless desk deck in matte cream and cobalt accents without distracting cables.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'keyboard-compact-60-04',
    parameters: {
      keyboardLayout: 'compact-60',
      widthMeters: 0.3,
      depthMeters: 0.11,
      heightMeters: 0.028,
      hasWristRest: false,
      hasInclineFeet: false,
      hasCable: false,
      isBacklit: true,
      caseMaterial: 'plastic-molded',
      caseColor: '#e4dfd2',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#f1ede4',
      accentMaterial: 'plastic-molded',
      accentColor: '#2b5d9a',
      roughness: 0.36,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-terminal-1984',
    name: 'Terminal Clássico 1984',
    description: 'Heavy 1980s beige stepped buckling-spring terminal keyboard with tall F-row shelf, front badge, and thick coiled cable.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-retro-ibm-05',
    parameters: {
      keyboardLayout: 'retro-ibm',
      widthMeters: 0.48,
      depthMeters: 0.2,
      heightMeters: 0.048,
      hasWristRest: false,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: false,
      caseMaterial: 'plastic-molded',
      caseColor: '#d6ccb4',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#e3dac6',
      accentMaterial: 'plastic-molded',
      accentColor: '#8d8470',
      roughness: 0.48,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
  {
    id: 'ergo-alice-walnut',
    name: 'Ergonômico Alice Nogueira',
    description: 'Sculpted walnut Alice split ergonomic keyboard with angled key banks, divided spacebars, and matching wrist rest.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-ergo-alice-06',
    parameters: {
      keyboardLayout: 'ergo-split',
      widthMeters: 0.4,
      depthMeters: 0.16,
      heightMeters: 0.036,
      hasWristRest: true,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: true,
      caseMaterial: 'wood-dark',
      caseColor: '#5c3a24',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#e2d8c5',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c59946',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'atompunk-console-deck',
    name: 'Console Orbital Atompunk',
    description: 'Teclado Space-Age em esmalte creme com friso cromado, teclas coral e iluminação âmbar de telemetria.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-atompunk-07',
    parameters: {
      keyboardLayout: 'tkl',
      widthMeters: 0.37,
      depthMeters: 0.15,
      heightMeters: 0.034,
      hasWristRest: true,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: true,
      caseMaterial: 'plastic-molded',
      caseColor: '#e6dac4',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#f0eadc',
      accentMaterial: 'metal-chrome',
      accentColor: '#ca4b16',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'steampunk-typewriter-deck',
    name: 'Teclado Máquina Steampunk',
    description: 'Chassi vitoriano em mogno e latão rebitado com teclas de marfim envelhecido, micro-manômetro e engrenagens laterais.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-steampunk-08',
    parameters: {
      keyboardLayout: 'retro-ibm',
      widthMeters: 0.46,
      depthMeters: 0.19,
      heightMeters: 0.044,
      hasWristRest: true,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: true,
      caseMaterial: 'wood-dark',
      caseColor: '#532e1a',
      keycapMaterial: 'fantasy-ornate',
      keycapColor: '#d8c59e',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49642',
      roughness: 0.4,
      finish: 'satin',
      wearRatio: 0.16,
    },
  },
  {
    id: 'custom-75-knob-olive',
    name: 'Custom CNC Oliva com Knob Rotativo',
    description: 'Anodized forest-olive enthusiast mechanical TKL with knurled brass rotary encoder, rear acoustic weight bar, and warm cream keycaps.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'keyboard-custom-olive-09',
    parameters: {
      keyboardLayout: 'tkl',
      widthMeters: 0.36,
      depthMeters: 0.14,
      heightMeters: 0.034,
      hasWristRest: true,
      hasInclineFeet: true,
      hasCable: true,
      isBacklit: true,
      hasRotaryEncoder: true,
      hasWeightBar: true,
      caseMaterial: 'metal-iron',
      caseColor: '#253d34',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#e2dac7',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49642',
      roughness: 0.32,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'wireless-slim-aluminum',
    name: 'Compacto Alumínio Sem Fio',
    description: 'Clean brushed silver wireless 60% deck with rear steel weight bar, tactile rotary dial, and crisp slate keycaps.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'keyboard-wireless-silver-10',
    parameters: {
      keyboardLayout: 'compact-60',
      widthMeters: 0.31,
      depthMeters: 0.11,
      heightMeters: 0.026,
      hasWristRest: false,
      hasInclineFeet: false,
      hasCable: false,
      isBacklit: true,
      hasRotaryEncoder: true,
      hasWeightBar: true,
      caseMaterial: 'metal-steel',
      caseColor: '#c7cfd8',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#f0f2f5',
      accentMaterial: 'metal-steel',
      accentColor: '#374151',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.01,
    },
  },
] as const;

export function createDefaultKeyboardRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<KeyboardParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: KEYBOARD_GENERATOR_ID,
    generatorVersion: KEYBOARD_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...KEYBOARD_DEFAULT_PARAMETERS },
  });
}
