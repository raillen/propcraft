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

export const GAME_CONSOLE_GENERATOR_ID = 'electronics.game-console';
export const GAME_CONSOLE_GENERATOR_VERSION = 1;

export type GameConsoleStyle =
  | 'modern-tower'
  | 'slim-horizontal'
  | 'retro-cartridge'
  | 'retro-box'
  | 'handheld-docked';

export type GameConsoleOrientation = 'vertical' | 'horizontal';

export const CONSOLE_MIN_TOWER_VERTICAL_HEIGHT_METERS = 0.26;
export const CONSOLE_MAX_TOWER_VERTICAL_WIDTH_METERS = 0.18;
export const CONSOLE_MAX_HORIZONTAL_HEIGHT_METERS = 0.14;
export const CONSOLE_MIN_HORIZONTAL_WIDTH_METERS = 0.22;
export const CONSOLE_HANDHELD_MIN_HEIGHT_METERS = 0.1;
export const CONSOLE_HANDHELD_MAX_HEIGHT_METERS = 0.18;
export const CONSOLE_HANDHELD_MIN_WIDTH_METERS = 0.2;
export const CONSOLE_HANDHELD_MAX_DEPTH_METERS = 0.14;

export interface GameConsoleParameters extends ParameterRecord {
  readonly consoleStyle: GameConsoleStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly orientation: GameConsoleOrientation;
  readonly portCount: number;
  readonly hasStand: boolean;
  readonly isDigitalEdition: boolean;
  readonly hasGamepad: boolean;
  readonly isPoweredLit: boolean;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BODY_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Matte ABS Polymer', weight: 3.6 },
  { value: 'metal-steel', label: 'Brushed Aluminum', weight: 1.6 },
  { value: 'metal-iron', label: 'Powder-Coated Steel', weight: 1.4 },
  { value: 'metal-painted', label: 'Enamel Finish', weight: 1.1 },
  { value: 'wood-dark', label: 'Walnut Cabinet', weight: 0.5 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Anodized / Matte Core', weight: 2.8 },
  { value: 'plastic-molded', label: 'Contrast Polymer', weight: 2.4 },
  { value: 'metal-chrome', label: 'Chrome Trim', weight: 1.4 },
  { value: 'metal-steel', label: 'Brushed Metal Trim', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 0.8 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2.6 },
  { value: 'satin', label: 'Satin', weight: 3.0 },
  { value: 'gloss', label: 'Gloss', weight: 1.2 },
  { value: 'raw', label: 'Raw', weight: 0.3 },
] as const;

export const GAME_CONSOLE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'consoleStyle',
    type: 'enum',
    label: 'Console Architecture',
    description:
      'Hardware era and form factor: vertical finned modern tower, slim horizontal deck, 1990s cartridge console, 2000s disc box, or handheld seated in desktop dock.',
    defaultValue: 'modern-tower',
    choices: [
      { value: 'modern-tower', label: 'Modern Finned Tower', weight: 3.2 },
      { value: 'slim-horizontal', label: 'Slim Horizontal Deck', weight: 2.4 },
      { value: 'retro-cartridge', label: 'Retro Cartridge 90s', weight: 2.2 },
      { value: 'retro-box', label: 'Retro Box 2000s', weight: 1.8 },
      { value: 'handheld-docked', label: 'Handheld in Dock', weight: 2.0 },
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
    description: 'Left-to-right width of the console enclosure in meters.',
    unit: 'm',
    min: 0.09,
    max: 0.38,
    step: 0.01,
    defaultValue: 0.11,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['consoleStyle', 'orientation'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Chassis Depth',
    description: 'Front-to-back depth in meters.',
    unit: 'm',
    min: 0.06,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.26,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['consoleStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Chassis Height',
    description: 'Vertical height in meters.',
    unit: 'm',
    min: 0.044,
    max: 0.42,
    step: 0.004,
    defaultValue: 0.36,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['consoleStyle', 'orientation'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'orientation',
    type: 'enum',
    label: 'Placement Orientation',
    description: 'Standing upright tower vs flat horizontal deck.',
    defaultValue: 'vertical',
    choices: [
      { value: 'vertical', label: 'Vertical Tower', weight: 2.4 },
      { value: 'horizontal', label: 'Horizontal Deck', weight: 2.4 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['consoleStyle'] === 'modern-tower' || p['consoleStyle'] === 'slim-horizontal',
    dependencies: ['consoleStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'portCount',
    type: 'int',
    label: 'Controller / USB Ports',
    description: 'Number of front controller sockets or USB ports.',
    min: 2,
    max: 4,
    step: 1,
    defaultValue: 2,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'uniform',
    subSeedComponent: 'details',
  },
  {
    key: 'hasStand',
    type: 'bool',
    label: 'Pedestal / Feet Stand',
    description: 'Includes circular display pedestal (vertical) or raised isolation feet.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['consoleStyle'] !== 'handheld-docked',
    dependencies: ['consoleStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isDigitalEdition',
    type: 'bool',
    label: 'All-Digital (No Optical Drive)',
    description: 'Removes the optical disc slot and eject button for a clean symmetrical all-digital shell.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['consoleStyle'] === 'modern-tower' || p['consoleStyle'] === 'slim-horizontal',
    dependencies: ['consoleStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasGamepad',
    type: 'bool',
    label: 'Companion Gamepad Controller',
    description: 'Places a matching ergonomic wireless gamepad grounded in front of the console.',
    defaultValue: false,
    trueWeight: 0.45,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredLit',
    type: 'bool',
    label: 'Power & Accent Lighting',
    description: 'Lights up vertical LED bar, ring indicator, or handheld OLED display.',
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
    label: 'Shell Material',
    description: 'Primary outer housing material.',
    defaultValue: 'plastic-molded',
    choices: BODY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Shell Color',
    description: 'Primary outer plate or deck color.',
    defaultValue: '#eceff3',
    palette: ['#eceff3', '#1c2028', '#c6c4bd', '#333b48', '#224c78'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Core & Hardware Material',
    description: 'Material for recessed core, cartridge, buttons, and stand.',
    defaultValue: 'metal-iron',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Core & Trim Color',
    description: 'Base tint for recessed chassis core and controls.',
    defaultValue: '#1d222b',
    palette: ['#1d222b', '#4d5563', '#238c47', '#b83226', '#7b61a8'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global surface roughness.',
    min: 0.14,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.34,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural surface detail scale.',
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
    description: 'Scuffing and wear along shell edges.',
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

export const GAME_CONSOLE_DEFAULT_PARAMETERS: GameConsoleParameters = {
  consoleStyle: 'modern-tower',
  widthMeters: 0.11,
  depthMeters: 0.26,
  heightMeters: 0.36,
  orientation: 'vertical',
  portCount: 2,
  hasStand: true,
  isDigitalEdition: false,
  hasGamepad: false,
  isPoweredLit: true,
  bodyMaterial: 'plastic-molded',
  bodyColor: '#eceff3',
  accentMaterial: 'metal-iron',
  accentColor: '#1d222b',
  roughness: 0.34,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateGameConsoleSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<GameConsoleParameters>;
  const consoleStyle: GameConsoleStyle = p.consoleStyle ?? 'modern-tower';
  const orientation: GameConsoleOrientation = p.orientation ?? 'vertical';
  const widthMeters = readNumber(p.widthMeters, GAME_CONSOLE_DEFAULT_PARAMETERS.widthMeters);
  const depthMeters = readNumber(p.depthMeters, GAME_CONSOLE_DEFAULT_PARAMETERS.depthMeters);
  const heightMeters = readNumber(p.heightMeters, GAME_CONSOLE_DEFAULT_PARAMETERS.heightMeters);

  if (
    (consoleStyle === 'retro-cartridge' || consoleStyle === 'retro-box') &&
    orientation === 'vertical'
  ) {
    diagnostics.push({
      code: 'CONSOLE_RETRO_HORIZONTAL_ONLY',
      severity: 'error',
      path: 'parameters.orientation',
      relatedPaths: ['parameters.consoleStyle'],
      message: `Consoles clássicos "${consoleStyle}" possuem leitor superior de cartucho ou bandeja horizontal e devem permanecer na orientação horizontal.`,
      hint: 'Mude "orientation" para "horizontal" ou alterne o estilo para "modern-tower".',
    });
  }

  if (
    consoleStyle === 'modern-tower' &&
    orientation === 'vertical' &&
    (heightMeters < CONSOLE_MIN_TOWER_VERTICAL_HEIGHT_METERS ||
      widthMeters > CONSOLE_MAX_TOWER_VERTICAL_WIDTH_METERS)
  ) {
    diagnostics.push({
      code: 'CONSOLE_TOWER_VERTICAL_DIMENSIONS',
      severity: 'error',
      path: heightMeters < CONSOLE_MIN_TOWER_VERTICAL_HEIGHT_METERS ? 'parameters.heightMeters' : 'parameters.widthMeters',
      relatedPaths: ['parameters.consoleStyle', 'parameters.orientation'],
      message: `A torre vertical exige altura mínima de ${CONSOLE_MIN_TOWER_VERTICAL_HEIGHT_METERS.toFixed(2)} m e largura máxima de ${CONSOLE_MAX_TOWER_VERTICAL_WIDTH_METERS.toFixed(2)} m (atual ${widthMeters.toFixed(2)} m × ${heightMeters.toFixed(2)} m).`,
      hint: 'Aumente a altura para >= 0,26 m e reduza a largura para <= 0,18 m, ou mude a orientação para horizontal.',
    });
  }

  const isHorizontalDeck =
    consoleStyle === 'retro-cartridge' ||
    consoleStyle === 'retro-box' ||
    consoleStyle === 'slim-horizontal' ||
    (consoleStyle === 'modern-tower' && orientation === 'horizontal');

  if (
    isHorizontalDeck &&
    (heightMeters > CONSOLE_MAX_HORIZONTAL_HEIGHT_METERS ||
      widthMeters < CONSOLE_MIN_HORIZONTAL_WIDTH_METERS)
  ) {
    diagnostics.push({
      code: 'CONSOLE_HORIZONTAL_HEIGHT',
      severity: 'error',
      path: heightMeters > CONSOLE_MAX_HORIZONTAL_HEIGHT_METERS ? 'parameters.heightMeters' : 'parameters.widthMeters',
      relatedPaths: ['parameters.consoleStyle', 'parameters.orientation'],
      message: `Consoles horizontais exigem altura <= ${CONSOLE_MAX_HORIZONTAL_HEIGHT_METERS.toFixed(2)} m e largura >= ${CONSOLE_MIN_HORIZONTAL_WIDTH_METERS.toFixed(2)} m (atual ${widthMeters.toFixed(2)} m × ${heightMeters.toFixed(3)} m).`,
      hint: 'Ajuste largura >= 0,22 m e altura <= 0,14 m para proporção correta de deck.',
    });
  }

  if (
    consoleStyle === 'handheld-docked' &&
    (heightMeters < CONSOLE_HANDHELD_MIN_HEIGHT_METERS ||
      heightMeters > CONSOLE_HANDHELD_MAX_HEIGHT_METERS ||
      widthMeters < CONSOLE_HANDHELD_MIN_WIDTH_METERS ||
      depthMeters > CONSOLE_HANDHELD_MAX_DEPTH_METERS)
  ) {
    diagnostics.push({
      code: 'CONSOLE_HANDHELD_PROPORTIONS',
      severity: 'error',
      path:
        widthMeters < CONSOLE_HANDHELD_MIN_WIDTH_METERS
          ? 'parameters.widthMeters'
          : depthMeters > CONSOLE_HANDHELD_MAX_DEPTH_METERS
            ? 'parameters.depthMeters'
            : 'parameters.heightMeters',
      relatedPaths: ['parameters.consoleStyle'],
      message: `O portátil em dock exige largura >= ${CONSOLE_HANDHELD_MIN_WIDTH_METERS.toFixed(2)} m, profundidade <= ${CONSOLE_HANDHELD_MAX_DEPTH_METERS.toFixed(2)} m e altura entre 0,10 m e 0,18 m.`,
      hint: 'Ajuste para dimensões compactas de dock (ex.: 0,25 m × 0,07 m × 0,13 m).',
    });
  }

  if (
    p.isDigitalEdition === true &&
    consoleStyle !== 'modern-tower' &&
    consoleStyle !== 'slim-horizontal'
  ) {
    diagnostics.push({
      code: 'CONSOLE_DIGITAL_EDITION_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.isDigitalEdition',
      relatedPaths: ['parameters.consoleStyle'],
      message: `A arquitetura "${consoleStyle}" utiliza mídia física dedicada e não possui edição "All-Digital" sem leitor.`,
      hint: 'Desative "isDigitalEdition" ou alterne para "modern-tower" ou "slim-horizontal".',
    });
  }

  return diagnostics;
}

export interface GameConsolePresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<GameConsoleParameters>;
}

export const GAME_CONSOLE_PRESETS: readonly GameConsolePresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Console torre vertical neutro com placas brancas chanfradas, núcleo preto acetinado, fenda frontal e zero desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'console-base-neutral-01',
    parameters: {
      consoleStyle: 'modern-tower',
      widthMeters: 0.11,
      depthMeters: 0.26,
      heightMeters: 0.36,
      orientation: 'vertical',
      portCount: 2,
      hasStand: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#eceff3',
      accentMaterial: 'metal-iron',
      accentColor: '#1d222b',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'modern-slim-horizontal',
    name: 'Console Slim Horizontal',
    description:
      'Clean matte-black horizontal living-room console with stepped split bevel, recessed front disc slot, and crisp cyan status bar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'console-slim-horiz-02',
    parameters: {
      consoleStyle: 'slim-horizontal',
      widthMeters: 0.31,
      depthMeters: 0.23,
      heightMeters: 0.064,
      orientation: 'horizontal',
      portCount: 2,
      hasStand: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1b1f27',
      accentMaterial: 'metal-iron',
      accentColor: '#373e4a',
      roughness: 0.36,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-cartridge-90s',
    name: 'Console Cartucho Anos 90',
    description:
      'Nostalgic 16-bit/32-bit grey tabletop cartridge deck with seated game cartridge, twin front controller ports, and purple power/reset sliders.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'console-retro-cart-03',
    parameters: {
      consoleStyle: 'retro-cartridge',
      widthMeters: 0.26,
      depthMeters: 0.21,
      heightMeters: 0.068,
      orientation: 'horizontal',
      portCount: 2,
      hasStand: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#c7c5be',
      accentMaterial: 'plastic-molded',
      accentColor: '#6d54a3',
      roughness: 0.44,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
  {
    id: 'retro-xbox-classic',
    name: 'Console Caixa Clássico 2000s',
    description:
      'Chunky early-2000s media box with embossed top X-chassis, glowing green front ring button, optical tray, and 4 controller ports.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'console-retro-box-04',
    parameters: {
      consoleStyle: 'retro-box',
      widthMeters: 0.32,
      depthMeters: 0.25,
      heightMeters: 0.096,
      orientation: 'horizontal',
      portCount: 4,
      hasStand: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1f2329',
      accentMaterial: 'plastic-molded',
      accentColor: '#239e46',
      roughness: 0.4,
      finish: 'matte',
      wearRatio: 0.12,
    },
  },
  {
    id: 'handheld-oled-docked',
    name: 'Portátil Encaixado em Dock',
    description:
      'Hybrid portable gaming handheld with luminous screen, dual thumbsticks, D-pad, and face buttons seated in its desktop charging dock.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'console-handheld-dock-05',
    parameters: {
      consoleStyle: 'handheld-docked',
      widthMeters: 0.25,
      depthMeters: 0.07,
      heightMeters: 0.132,
      orientation: 'horizontal',
      portCount: 2,
      hasStand: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#222731',
      accentMaterial: 'plastic-molded',
      accentColor: '#d93d34',
      roughness: 0.32,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'compact-digital-tower',
    name: 'Torre Digital Preta Fosca',
    description:
      'Monolithic matte-obsidian vertical tower with perforated top exhaust louvers, side intake ports, and minimal footprint.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'console-digital-tower-06',
    parameters: {
      consoleStyle: 'modern-tower',
      widthMeters: 0.14,
      depthMeters: 0.15,
      heightMeters: 0.31,
      orientation: 'vertical',
      portCount: 3,
      hasStand: false,
      isDigitalEdition: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#1a1e24',
      accentMaterial: 'metal-steel',
      accentColor: '#3f4754',
      roughness: 0.38,
      finish: 'matte',
      wearRatio: 0.04,
    },
  },
  {
    id: 'atompunk-nucleonic-deck',
    name: 'Console Nucleônico Atompunk',
    description:
      'Space-Age cream enamel cartridge deck with continuous chrome trim strip, amber telemetry indicators, and burnt-orange accents.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'console-atompunk-07',
    parameters: {
      consoleStyle: 'retro-cartridge',
      widthMeters: 0.27,
      depthMeters: 0.22,
      heightMeters: 0.072,
      orientation: 'horizontal',
      portCount: 2,
      hasStand: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      accentMaterial: 'metal-chrome',
      accentColor: '#ccd3da',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-babbage-engine',
    name: 'Caixa de Jogos Babbage Steampunk',
    description:
      'Victorian mahogany arcade box with riveted brass corners, side differential gear, pressure dial, and glowing Edison valve.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'console-steampunk-08',
    parameters: {
      consoleStyle: 'retro-box',
      widthMeters: 0.3,
      depthMeters: 0.23,
      heightMeters: 0.096,
      orientation: 'horizontal',
      portCount: 4,
      hasStand: true,
      isPoweredLit: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#522c19',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.44,
      finish: 'satin',
      wearRatio: 0.18,
    },
  },
  {
    id: 'pro-tower-with-gamepad',
    name: 'Torre Pro com Controle Sem Fio',
    description:
      'Vertical obsidian pro tower console with disc-drive slot, blue illuminated core strip, circular pedestal, and matching wireless dual-stick gamepad.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'console-pro-gamepad-09',
    parameters: {
      consoleStyle: 'modern-tower',
      widthMeters: 0.12,
      depthMeters: 0.27,
      heightMeters: 0.37,
      orientation: 'vertical',
      portCount: 3,
      hasStand: true,
      isDigitalEdition: false,
      hasGamepad: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1b2029',
      accentMaterial: 'metal-iron',
      accentColor: '#2563eb',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-arcade-bundle-90s',
    name: 'Console 16-Bit Retrô com Controle',
    description:
      '1990s dark-charcoal cartridge deck with seated ribbed game cart, crimson power sliders, front controller bays, and companion ergonomic gamepad.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'console-retro-bundle-10',
    parameters: {
      consoleStyle: 'retro-cartridge',
      widthMeters: 0.27,
      depthMeters: 0.22,
      heightMeters: 0.068,
      orientation: 'horizontal',
      portCount: 2,
      hasStand: true,
      isDigitalEdition: false,
      hasGamepad: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#2a2e36',
      accentMaterial: 'plastic-molded',
      accentColor: '#c83e2b',
      roughness: 0.42,
      finish: 'matte',
      wearRatio: 0.1,
    },
  },
] as const;

export function createDefaultGameConsoleRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<GameConsoleParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: GAME_CONSOLE_GENERATOR_ID,
    generatorVersion: GAME_CONSOLE_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...GAME_CONSOLE_DEFAULT_PARAMETERS },
  });
}
