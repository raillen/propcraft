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
import type {
  ParameterChoice,
  ParameterDefinition,
} from '../../assets/parameter-schema';

export const MONITOR_GENERATOR_ID = 'electronics.monitor';
export const MONITOR_GENERATOR_VERSION = 1;
const DEFAULT_MONITOR_SEED = 'propcraft-alpha-01';

export type MonitorDisplayType =
  | 'lcd'
  | 'ultra-thin'
  | 'crt'
  | 'curved'
  | 'retro-terminal'
  | 'retro-futurist'
  | 'broadcast-pvm';

export type MonitorAspectRatio = '4:3' | '16:9' | '21:9' | '32:9';

export type MonitorOrientation = 'landscape' | 'portrait';

export type MonitorStandStyle =
  | 'pedestal'
  | 'dual-feet'
  | 'swivel-tulip'
  | 'tripod-atomic'
  | 'ergonomic-arm'
  | 'desk-console'
  | 'wall';

export type MonitorScreenState =
  | 'off'
  | 'generic-ui'
  | 'phosphor-green'
  | 'phosphor-amber'
  | 'retro-radar'
  | 'broadcast-bars'
  | 'solid-color';

export interface MonitorParameters extends ParameterRecord {
  readonly displayType: MonitorDisplayType;
  readonly orientation: MonitorOrientation;
  readonly diagonalInches: number;
  readonly aspectRatio: MonitorAspectRatio;
  readonly bezelMeters: number;
  readonly bodyDepthMeters: number;
  readonly standStyle: MonitorStandStyle;
  readonly standHeightMeters: number;
  readonly tiltDegrees: number;
  readonly curvatureRadiusMeters: number;
  readonly hasHood: boolean;
  readonly screenState: MonitorScreenState;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly bezelMaterial: MaterialPresetId;
  readonly bezelColor: string;
  readonly standMaterial: MaterialPresetId;
  readonly standColor: string;
  readonly screenColor: string;
  readonly bodyRoughness: number;
  readonly standMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
}

export interface MonitorPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly style: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<MonitorParameters>;
}

export interface MonitorDisplayDimensions {
  readonly diagonalMeters: number;
  readonly screenWidthMeters: number;
  readonly screenHeightMeters: number;
  readonly aspectNumeric: number;
}

const INCH_TO_METERS = 0.0254;

export function isCrtMonitorType(displayType: MonitorDisplayType): boolean {
  return (
    displayType === 'crt' ||
    displayType === 'retro-terminal' ||
    displayType === 'retro-futurist' ||
    displayType === 'broadcast-pvm'
  );
}

export function parseAspectRatioTuple(aspectRatio: MonitorAspectRatio): readonly [number, number] {
  switch (aspectRatio) {
    case '4:3':
      return [4, 3];
    case '21:9':
      return [21, 9];
    case '32:9':
      return [32, 9];
    case '16:9':
    default:
      return [16, 9];
  }
}

/**
 * Converts nominal display diagonal (inches), aspect ratio, and orientation
 * into exact physical screen width and height in meters.
 */
export function computeMonitorDisplayDimensions(
  diagonalInches: number,
  aspectRatio: MonitorAspectRatio,
  orientation: MonitorOrientation,
): MonitorDisplayDimensions {
  const [a, b] = parseAspectRatioTuple(aspectRatio);
  const diagMeters = diagonalInches * INCH_TO_METERS;
  const norm = Math.hypot(a, b);
  const landscapeW = (diagMeters * a) / norm;
  const landscapeH = (diagMeters * b) / norm;

  if (orientation === 'portrait') {
    return {
      diagonalMeters: diagMeters,
      screenWidthMeters: landscapeH,
      screenHeightMeters: landscapeW,
      aspectNumeric: b / a,
    };
  }
  return {
    diagonalMeters: diagMeters,
    screenWidthMeters: landscapeW,
    screenHeightMeters: landscapeH,
    aspectNumeric: a / b,
  };
}

const DISPLAY_TYPE_CHOICES: readonly ParameterChoice[] = [
  { value: 'lcd', label: 'Flat LCD', weight: 2.2 },
  { value: 'ultra-thin', label: 'Ultra-Thin OLED', weight: 1.5 },
  { value: 'curved', label: 'Curved Widescreen', weight: 1.4 },
  { value: 'crt', label: 'Classic CRT', weight: 1.3 },
  { value: 'retro-terminal', label: 'Retro Phosphor Terminal', weight: 1.0 },
  { value: 'retro-futurist', label: 'Retrofuturist Pod (Atompunk / Space Age)', weight: 0.9 },
  { value: 'broadcast-pvm', label: 'Broadcast Studio PVM CRT', weight: 0.8 },
];

const ORIENTATION_CHOICES: readonly ParameterChoice[] = [
  { value: 'landscape', label: 'Landscape (Horizontal)', weight: 4.0 },
  { value: 'portrait', label: 'Portrait (Vertical)', weight: 1.0 },
];

const ASPECT_RATIO_CHOICES: readonly ParameterChoice[] = [
  { value: '4:3', label: '4:3 Classic', weight: 1.4 },
  { value: '16:9', label: '16:9 Widescreen', weight: 2.6 },
  { value: '21:9', label: '21:9 Ultrawide', weight: 1.1 },
  { value: '32:9', label: '32:9 Super Ultrawide', weight: 0.6 },
];

const STAND_STYLE_CHOICES: readonly ParameterChoice[] = [
  { value: 'pedestal', label: 'Pedestal Stand', weight: 2.2 },
  { value: 'dual-feet', label: 'V-Splayed Dual Feet', weight: 1.5 },
  { value: 'swivel-tulip', label: 'Space-Age Swivel Tulip', weight: 1.0 },
  { value: 'tripod-atomic', label: 'Atomic Sputnik Tripod', weight: 0.8 },
  { value: 'ergonomic-arm', label: 'Ergonomic Desk Arm', weight: 1.1 },
  { value: 'desk-console', label: 'Heavy Console Plinth', weight: 1.0 },
  { value: 'wall', label: 'Wall VESA Mount', weight: 0.7 },
];

const SCREEN_STATE_CHOICES: readonly ParameterChoice[] = [
  { value: 'off', label: 'Powered Off (Dark Glass)', weight: 1.4 },
  { value: 'generic-ui', label: 'Studio Workspace UI', weight: 2.0 },
  { value: 'phosphor-green', label: 'P1 Green Phosphor CLI', weight: 1.2 },
  { value: 'phosphor-amber', label: 'P3 Amber Phosphor CLI', weight: 0.9 },
  { value: 'retro-radar', label: 'Retrofuturist Radar / Scope', weight: 0.9 },
  { value: 'broadcast-bars', label: 'SMPTE Broadcast Bars', weight: 0.7 },
  { value: 'solid-color', label: 'Solid Calibrated Color', weight: 0.6 },
];

const BODY_MATERIAL_CHOICES: readonly ParameterChoice[] = [
  { value: 'plastic-molded', label: 'Molded ABS / Polymer', weight: 2.8 },
  { value: 'metal-painted', label: 'Painted Industrial Steel', weight: 1.6 },
  { value: 'metal-steel', label: 'Brushed Aluminum / Steel', weight: 1.3 },
  { value: 'metal-iron', label: 'Dark Cast Steel', weight: 0.8 },
  { value: 'metal-oxidized', label: 'Weathered Vault Steel', weight: 0.6 },
  { value: 'stylized-craft', label: 'Stylized Retro Shell', weight: 0.6 },
];

const STAND_MATERIAL_CHOICES: readonly ParameterChoice[] = [
  { value: 'metal-steel', label: 'Brushed Aluminum / Steel', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.4 },
  { value: 'plastic-molded', label: 'Molded Polymer', weight: 1.6 },
  { value: 'metal-iron', label: 'Matte Black Steel', weight: 1.4 },
  { value: 'metal-painted', label: 'Enamel Painted Metal', weight: 1.0 },
  { value: 'fantasy-ornate', label: 'Retro Brass Accent', weight: 0.5 },
];

const FINISH_CHOICES: readonly ParameterChoice[] = [
  { value: 'matte', label: 'Matte', weight: 2.0 },
  { value: 'satin', label: 'Satin', weight: 1.8 },
  { value: 'gloss', label: 'Gloss', weight: 0.9 },
  { value: 'raw', label: 'Raw Industrial', weight: 0.6 },
];

export const MONITOR_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'displayType',
    type: 'enum',
    label: 'Display Architecture',
    description: 'Chassis silhouette: flat LCD, ultra-thin OLED, curved widescreen, classic CRT, phosphor terminal, retrofuturist pod, or broadcast PVM.',
    defaultValue: 'lcd',
    group: 'structure',
    choices: DISPLAY_TYPE_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.architecture',
  },
  {
    key: 'orientation',
    type: 'enum',
    label: 'Screen Orientation',
    description: 'Landscape horizontal or 90-degree rotated portrait vertical monitor.',
    defaultValue: 'landscape',
    group: 'dimensions',
    choices: ORIENTATION_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'diagonalInches',
    type: 'float',
    label: 'Screen Diagonal',
    description: 'Nominal screen diagonal measured in inches (converted accurately to meters).',
    unit: 'in',
    min: 10,
    max: 49,
    step: 1,
    defaultValue: 24,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'aspectRatio',
    type: 'enum',
    label: 'Aspect Ratio',
    description: 'Active screen width-to-height ratio (4:3 for CRTs; 16:9, 21:9, or 32:9 for widescreen/ultrawide).',
    defaultValue: '16:9',
    group: 'dimensions',
    choices: ASPECT_RATIO_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'bezelMeters',
    type: 'float',
    label: 'Bezel Width',
    description: 'Frame border width surrounding the active display panel.',
    unit: 'm',
    min: 0.003,
    max: 0.06,
    step: 0.001,
    defaultValue: 0.012,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'bodyDepthMeters',
    type: 'float',
    label: 'Chassis Depth',
    description: 'Total front-to-back housing depth (ultra-thin 0.016 m, LCD ~0.045 m, CRT >= 0.18 m).',
    unit: 'm',
    min: 0.014,
    max: 0.55,
    step: 0.005,
    defaultValue: 0.045,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'curvatureRadiusMeters',
    type: 'float',
    label: 'Curvature Radius',
    description: 'Horizontal cylindrical bend radius in meters for curved widescreen monitors (lower = tighter curve).',
    unit: 'm',
    min: 0.8,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.5,
    group: 'dimensions',
    visibleWhen: (p) => p['displayType'] === 'curved',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['displayType', 'diagonalInches', 'aspectRatio'],
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'standStyle',
    type: 'enum',
    label: 'Stand / Mount Style',
    description: 'Desk support architecture: pedestal, dual V-feet, space-age tulip, atomic tripod, articulated arm, console plinth, or wall mount.',
    defaultValue: 'pedestal',
    group: 'structure',
    choices: STAND_STYLE_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.stand',
  },
  {
    key: 'standHeightMeters',
    type: 'float',
    label: 'Stand Clearance',
    description: 'Clearance height from the desk surface (Y = 0) up to the bottom bezel edge.',
    unit: 'm',
    min: 0.04,
    max: 0.32,
    step: 0.01,
    defaultValue: 0.12,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] !== 'wall',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle'],
    subSeedComponent: 'monitor.stand',
  },
  {
    key: 'tiltDegrees',
    type: 'float',
    label: 'Screen Tilt',
    description: 'Vertical pitch tilt around the rear hinge mount (-10° downward to +20° upward).',
    unit: 'deg',
    min: -10,
    max: 20,
    step: 1,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.stand',
  },
  {
    key: 'hasHood',
    type: 'bool',
    label: 'Glare Shield Hood',
    description: 'Add a 3-sided studio calibration glare shield or armored retrofuturist brow hood.',
    defaultValue: false,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.details',
  },
  {
    key: 'screenState',
    type: 'enum',
    label: 'Screen Display',
    description: 'Active screen glass rendering: powered off, studio UI, green/amber phosphor terminal, retro radar, SMPTE bars, or solid tint.',
    defaultValue: 'generic-ui',
    group: 'appearance',
    choices: SCREEN_STATE_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.screen',
  },
  {
    key: 'screenColor',
    type: 'color',
    label: 'Screen Tint',
    description: 'Display color used for solid calibrated screen or subtle off-glass hue.',
    defaultValue: '#1c2b3a',
    group: 'appearance',
    visibleWhen: (p) => p['screenState'] === 'solid-color' || p['screenState'] === 'off',
    palette: ['#141a22', '#1c2b3a', '#123828', '#224c78', '#2e2138', '#382414'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.screen',
  },
  {
    key: 'bodyMaterial',
    type: 'enum',
    label: 'Chassis Material',
    description: 'Material preset for the rear housing and main monitor shell.',
    defaultValue: 'plastic-molded',
    group: 'materials',
    choices: BODY_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Chassis Color',
    description: 'Primary color of the monitor rear shell and body.',
    defaultValue: '#252a32',
    group: 'appearance',
    palette: [
      '#252a32',
      '#d9d1bc',
      '#4a5943',
      '#4eb3ad',
      '#353940',
      '#c7ccd4',
      '#8d4c3b',
      '#e3c36e',
    ],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.colors',
  },
  {
    key: 'bezelMaterial',
    type: 'enum',
    label: 'Bezel Material',
    description: 'Material preset for the front frame bezel and trim controls.',
    defaultValue: 'plastic-molded',
    group: 'materials',
    choices: BODY_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.materials',
  },
  {
    key: 'bezelColor',
    type: 'color',
    label: 'Bezel Color',
    description: 'Front frame bezel color surrounding the screen.',
    defaultValue: '#1b1f26',
    group: 'appearance',
    palette: ['#1b1f26', '#cfc6b0', '#384434', '#eaf0f2', '#2b2f36', '#c5cdd6'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.colors',
  },
  {
    key: 'standMaterial',
    type: 'enum',
    label: 'Stand Material',
    description: 'Material preset for the desk stand, swivel neck, or wall bracket.',
    defaultValue: 'metal-steel',
    group: 'materials',
    choices: STAND_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.materials',
  },
  {
    key: 'standColor',
    type: 'color',
    label: 'Stand Color',
    description: 'Finish color of the stand base, column, or articulated arm.',
    defaultValue: '#8f98a3',
    group: 'appearance',
    palette: ['#8f98a3', '#272c34', '#d8dfe6', '#cfc6b0', '#3d4a39', '#c79f48'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.colors',
  },
  {
    key: 'bodyRoughness',
    type: 'float',
    label: 'Chassis Roughness',
    description: 'Surface micro-roughness for monitor housing and bezel.',
    min: 0.14,
    max: 0.9,
    step: 0.01,
    defaultValue: 0.42,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'standMetalness',
    type: 'float',
    label: 'Stand Metalness',
    description: 'Metallic reflectance of the monitor stand and hardware accents.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.82,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural surface grain tiling factor.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Clearcoat and sheen profile applied across monitor housing.',
    defaultValue: 'satin',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Surface Wear',
    description: 'Controlled scuffs, aging, and studio/industrial handling wear on the casing.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.08,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.wear',
  },
];

export const MONITOR_DEFAULT_PARAMETERS: MonitorParameters = {
  displayType: 'lcd',
  orientation: 'landscape',
  diagonalInches: 24,
  aspectRatio: '16:9',
  bezelMeters: 0.012,
  bodyDepthMeters: 0.045,
  standStyle: 'pedestal',
  standHeightMeters: 0.12,
  tiltDegrees: 0,
  curvatureRadiusMeters: 1.5,
  hasHood: false,
  screenState: 'generic-ui',
  bodyMaterial: 'plastic-molded',
  bodyColor: '#252a32',
  bezelMaterial: 'plastic-molded',
  bezelColor: '#1b1f26',
  standMaterial: 'metal-steel',
  standColor: '#98a1ac',
  screenColor: '#141a22',
  bodyRoughness: 0.42,
  standMetalness: 0.82,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
};

export function validateMonitorSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as MonitorParameters;
  const diagnostics: Diagnostic[] = [];

  const dims = computeMonitorDisplayDimensions(p.diagonalInches, p.aspectRatio, p.orientation);
  const isCrt = isCrtMonitorType(p.displayType);

  if (isCrt && p.aspectRatio !== '4:3') {
    diagnostics.push({
      code: 'MONITOR_CRT_ASPECT_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.aspectRatio',
      message: `CRT-family display "${p.displayType}" requires 4:3 aspect ratio (received "${p.aspectRatio}").`,
    });
  }

  if (isCrt && p.bodyDepthMeters < 0.18) {
    diagnostics.push({
      code: 'MONITOR_CRT_DEPTH_TOO_SHALLOW',
      severity: 'error',
      path: 'parameters.bodyDepthMeters',
      message: `CRT-family display "${p.displayType}" requires bodyDepthMeters >= 0.18 m to house the cathode-ray tube (received ${p.bodyDepthMeters} m).`,
    });
  }

  if (p.displayType === 'curved' && p.orientation === 'portrait') {
    diagnostics.push({
      code: 'MONITOR_CURVED_PORTRAIT_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.orientation',
      message: 'Curved widescreen displays cannot be mounted in portrait orientation.',
    });
  }

  if (p.displayType === 'curved' && p.aspectRatio === '4:3') {
    diagnostics.push({
      code: 'MONITOR_CURVED_ASPECT_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.aspectRatio',
      message: 'Curved monitors require a widescreen aspect ratio (16:9, 21:9, or 32:9).',
    });
  }

  if (p.displayType === 'curved') {
    const minRadius = dims.screenWidthMeters * 0.5;
    if (p.curvatureRadiusMeters < minRadius) {
      diagnostics.push({
        code: 'MONITOR_CURVED_RADIUS_TOO_SMALL',
        severity: 'error',
        path: 'parameters.curvatureRadiusMeters',
        message: `Curvature radius (${p.curvatureRadiusMeters} m) must be >= half the screen chord width (${minRadius.toFixed(3)} m).`,
      });
    }
  }

  const maxBezel = Math.min(dims.screenWidthMeters, dims.screenHeightMeters) / 4;
  if (p.bezelMeters >= maxBezel) {
    diagnostics.push({
      code: 'MONITOR_BEZEL_TOO_WIDE',
      severity: 'error',
      path: 'parameters.bezelMeters',
      message: `Bezel width (${p.bezelMeters} m) must be strictly less than one-quarter of the smallest screen dimension (${maxBezel.toFixed(3)} m).`,
    });
  }

  if (p.tiltDegrees < -10 || p.tiltDegrees > 20) {
    diagnostics.push({
      code: 'MONITOR_TILT_OUT_OF_RANGE',
      severity: 'error',
      path: 'parameters.tiltDegrees',
      message: `Tilt angle (${p.tiltDegrees}°) must stay within [-10°, 20°].`,
    });
  }

  return diagnostics;
}

export const MONITOR_PRESETS: readonly MonitorPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Monitor plano neutro 24" 16:9 em acabamento fosco cinza sobre pedestal reto, tela desligada, sem inclinação, quebra-sol ou desgaste — ideal para personalizar do zero.',
    style: 'realistic-pbr',
    seed: 'monitor-base-neutral',
    parameters: {
      displayType: 'lcd',
      orientation: 'landscape',
      diagonalInches: 24,
      aspectRatio: '16:9',
      bezelMeters: 0.012,
      bodyDepthMeters: 0.04,
      standStyle: 'pedestal',
      standHeightMeters: 0.12,
      tiltDegrees: 0,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'off',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#a4acb6',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#8d95a1',
      standMaterial: 'plastic-molded',
      standColor: '#98a1ac',
      screenColor: '#1b2028',
      bodyRoughness: 0.64,
      standMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
    },
  },
  {
    id: 'modern-lcd-24',
    name: 'Modern Studio LCD 24"',
    description:
      'Clean 24" 16:9 flat desktop LCD monitor with matte obsidian bezel, brushed aluminum pedestal, and active dark-mode studio workspace display.',
    style: 'realistic-pbr',
    seed: 'monitor-modern-lcd-24',
    parameters: {
      displayType: 'lcd',
      orientation: 'landscape',
      diagonalInches: 24,
      aspectRatio: '16:9',
      bezelMeters: 0.01,
      bodyDepthMeters: 0.04,
      standStyle: 'pedestal',
      standHeightMeters: 0.13,
      tiltDegrees: 3,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#252a32',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#191d24',
      standMaterial: 'metal-steel',
      standColor: '#aeb6c0',
      screenColor: '#141a22',
      bodyRoughness: 0.4,
      standMetalness: 0.86,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'ultrathin-oled-27',
    name: 'Ultra-Thin Frameless OLED 27"',
    description:
      'Razor-thin 27" 16:9 frameless aluminum OLED display with micro-bezel, ultra-slim upper blade profile, and minimalist machined stand.',
    style: 'realistic-pbr',
    seed: 'monitor-ultrathin-oled-27',
    parameters: {
      displayType: 'ultra-thin',
      orientation: 'landscape',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.004,
      bodyDepthMeters: 0.016,
      standStyle: 'pedestal',
      standHeightMeters: 0.13,
      tiltDegrees: 4,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#cfd5dc',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#12151a',
      standMaterial: 'metal-steel',
      standColor: '#d2d8e0',
      screenColor: '#10141a',
      bodyRoughness: 0.24,
      standMetalness: 0.92,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'curved-ultrawide-34',
    name: 'Curved Ultrawide 34" (21:9)',
    description:
      'Immersive 34" 21:9 panoramic curved monitor (1.5 m radius) supported on V-splayed matte aluminum gaming feet.',
    style: 'realistic-pbr',
    seed: 'monitor-curved-ultrawide-34',
    parameters: {
      displayType: 'curved',
      orientation: 'landscape',
      diagonalInches: 34,
      aspectRatio: '21:9',
      bezelMeters: 0.008,
      bodyDepthMeters: 0.045,
      standStyle: 'dual-feet',
      standHeightMeters: 0.13,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#20242c',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#161920',
      standMaterial: 'metal-iron',
      standColor: '#363d48',
      screenColor: '#10161e',
      bodyRoughness: 0.36,
      standMetalness: 0.8,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
  {
    id: 'super-ultrawide-49',
    name: 'Super Ultrawide 49" (32:9)',
    description:
      'Command-center 49" 32:9 deeply curved panoramic display (1.8 m radius) anchored on wide V-splayed titanium-tone legs.',
    style: 'realistic-pbr',
    seed: 'monitor-super-ultrawide-49',
    parameters: {
      displayType: 'curved',
      orientation: 'landscape',
      diagonalInches: 49,
      aspectRatio: '32:9',
      bezelMeters: 0.009,
      bodyDepthMeters: 0.05,
      standStyle: 'dual-feet',
      standHeightMeters: 0.14,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.8,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1d222a',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#14171d',
      standMaterial: 'metal-steel',
      standColor: '#7b8594',
      screenColor: '#10161e',
      bodyRoughness: 0.34,
      standMetalness: 0.85,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'vertical-dev-27',
    name: 'Vertical Coding Monitor 27" (Portrait)',
    description:
      '27" 16:9 flat monitor rotated 90° into vertical portrait orientation on an articulated studio C-clamp desk arm.',
    style: 'realistic-pbr',
    seed: 'monitor-vertical-dev-27',
    parameters: {
      displayType: 'lcd',
      orientation: 'portrait',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.008,
      bodyDepthMeters: 0.036,
      standStyle: 'ergonomic-arm',
      standHeightMeters: 0.14,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#232830',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#181c22',
      standMaterial: 'metal-iron',
      standColor: '#2d323b',
      screenColor: '#141a22',
      bodyRoughness: 0.42,
      standMetalness: 0.78,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.06,
    },
  },
  {
    id: 'classic-crt-90s',
    name: 'Classic 90s Beige CRT 17"',
    description:
      'Iconic 1990s 17" 4:3 warm-beige office CRT with convex glass tube, deep tapered louvered rear shell, chin controls, and swivel pedestal.',
    style: 'realistic-pbr',
    seed: 'monitor-classic-crt-90s',
    parameters: {
      displayType: 'crt',
      orientation: 'landscape',
      diagonalInches: 17,
      aspectRatio: '4:3',
      bezelMeters: 0.036,
      bodyDepthMeters: 0.38,
      standStyle: 'pedestal',
      standHeightMeters: 0.10,
      tiltDegrees: 3,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#dad2be',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#cfc6b0',
      standMaterial: 'plastic-molded',
      standColor: '#c9bfaa',
      screenColor: '#1b2226',
      bodyRoughness: 0.54,
      standMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.22,
    },
  },
  {
    id: 'green-phosphor-terminal',
    name: 'Vintage Green Phosphor Terminal (P1)',
    description:
      'Authentic 1970s/80s monochrome P1 green phosphor 14" 4:3 CRT computer terminal with deep sloped console deck, rotary knobs, and glowing green scanlines.',
    style: 'realistic-pbr',
    seed: 'monitor-green-phosphor-p1',
    parameters: {
      displayType: 'retro-terminal',
      orientation: 'landscape',
      diagonalInches: 14,
      aspectRatio: '4:3',
      bezelMeters: 0.034,
      bodyDepthMeters: 0.35,
      standStyle: 'desk-console',
      standHeightMeters: 0.06,
      tiltDegrees: 6,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'phosphor-green',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#cdc4ad',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#36383a',
      standMaterial: 'metal-painted',
      standColor: '#484b4e',
      screenColor: '#0c2b16',
      bodyRoughness: 0.58,
      standMetalness: 0.28,
      textureScale: 1.1,
      finish: 'matte',
      wearRatio: 0.3,
    },
  },
  {
    id: 'amber-phosphor-terminal',
    name: 'Retro Amber Phosphor Terminal (P3)',
    description:
      'Classic 1980s warm charcoal monochrome P3 amber phosphor CRT terminal (14", 4:3) with tactile rotary dials and luminous amber scanline CLI.',
    style: 'realistic-pbr',
    seed: 'monitor-amber-phosphor-p3',
    parameters: {
      displayType: 'retro-terminal',
      orientation: 'landscape',
      diagonalInches: 14,
      aspectRatio: '4:3',
      bezelMeters: 0.032,
      bodyDepthMeters: 0.34,
      standStyle: 'desk-console',
      standHeightMeters: 0.06,
      tiltDegrees: 5,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'phosphor-amber',
      bodyMaterial: 'metal-painted',
      bodyColor: '#3f3d39',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#252320',
      standMaterial: 'metal-iron',
      standColor: '#302e2b',
      screenColor: '#2c1806',
      bodyRoughness: 0.56,
      standMetalness: 0.48,
      textureScale: 1.1,
      finish: 'matte',
      wearRatio: 0.34,
    },
  },
  {
    id: 'fallout-atompunk-terminal',
    name: 'Atompunk Vault Terminal (Fallout-Style)',
    description:
      'Heavy olive-drab weathered steel retrofuturist 15" 4:3 CRT terminal with armored visor hood, bubble glass, industrial side cooling fins, dials, and glowing radar scope.',
    style: 'realistic-pbr',
    seed: 'monitor-fallout-atompunk',
    parameters: {
      displayType: 'retro-futurist',
      orientation: 'landscape',
      diagonalInches: 15,
      aspectRatio: '4:3',
      bezelMeters: 0.038,
      bodyDepthMeters: 0.38,
      standStyle: 'desk-console',
      standHeightMeters: 0.06,
      tiltDegrees: 6,
      curvatureRadiusMeters: 1.5,
      hasHood: true,
      screenState: 'retro-radar',
      bodyMaterial: 'metal-painted',
      bodyColor: '#4c5b44',
      bezelMaterial: 'metal-painted',
      bezelColor: '#353e33',
      standMaterial: 'metal-painted',
      standColor: '#3b4238',
      screenColor: '#0b2b1d',
      bodyRoughness: 0.56,
      standMetalness: 0.65,
      textureScale: 1.2,
      finish: 'matte',
      wearRatio: 0.38,
    },
  },
  {
    id: 'jetsons-spaceage-pod',
    name: 'Space-Age Swivel Pod (Jetsons / Predicta)',
    description:
      'Mid-century 1960s retrofuturist pastel-turquoise bubble CRT pod (17", 4:3) floating on a flared chrome swivel tulip pedestal with atomic roof fin.',
    style: 'stylized-hq',
    seed: 'monitor-jetsons-spaceage',
    parameters: {
      displayType: 'retro-futurist',
      orientation: 'landscape',
      diagonalInches: 17,
      aspectRatio: '4:3',
      bezelMeters: 0.032,
      bodyDepthMeters: 0.32,
      standStyle: 'swivel-tulip',
      standHeightMeters: 0.16,
      tiltDegrees: 5,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'retro-radar',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#49b5ae',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#f0ece0',
      standMaterial: 'metal-chrome',
      standColor: '#dce3ea',
      screenColor: '#0c2e28',
      bodyRoughness: 0.24,
      standMetalness: 0.94,
      textureScale: 0.9,
      finish: 'gloss',
      wearRatio: 0.06,
    },
  },
  {
    id: 'broadcast-pvm-sony',
    name: 'Broadcast Studio PVM Monitor',
    description:
      'Rugged dark-gunmetal studio Sony PVM/BVM reference CRT (15", 4:3) with tubular chrome grab handles, calibration dial deck, sun hood, and SMPTE color bars.',
    style: 'realistic-pbr',
    seed: 'monitor-broadcast-pvm',
    parameters: {
      displayType: 'broadcast-pvm',
      orientation: 'landscape',
      diagonalInches: 15,
      aspectRatio: '4:3',
      bezelMeters: 0.028,
      bodyDepthMeters: 0.38,
      standStyle: 'desk-console',
      standHeightMeters: 0.04,
      tiltDegrees: 0,
      curvatureRadiusMeters: 1.5,
      hasHood: true,
      screenState: 'broadcast-bars',
      bodyMaterial: 'metal-painted',
      bodyColor: '#373c44',
      bezelMaterial: 'metal-painted',
      bezelColor: '#252930',
      standMaterial: 'metal-chrome',
      standColor: '#c8d0d8',
      screenColor: '#1b1f26',
      bodyRoughness: 0.46,
      standMetalness: 0.88,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
];

export function createDefaultMonitorRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_MONITOR_SEED,
): AssetRecipe<MonitorParameters> {
  const showcase =
    MONITOR_PRESETS.find((preset) => preset.id === 'modern-lcd-24') ?? MONITOR_PRESETS[0];
  const parameters: MonitorParameters = showcase
    ? ({ ...MONITOR_DEFAULT_PARAMETERS, ...showcase.parameters } as MonitorParameters)
    : { ...MONITOR_DEFAULT_PARAMETERS };

  return {
    schemaVersion: RECIPE_SCHEMA_VERSION,
    generatorId: MONITOR_GENERATOR_ID,
    generatorVersion: MONITOR_GENERATOR_VERSION,
    seed,
    style: showcase?.style ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'modern-lcd-24',
    lockedParameters: [],
    parameters,
  };
}
