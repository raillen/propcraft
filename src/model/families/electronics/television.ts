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

export const TELEVISION_GENERATOR_ID = 'electronics.television';
export const TELEVISION_GENERATOR_VERSION = 1;

export type TelevisionType = 'flat-led' | 'crt-box' | 'vintage-console' | 'retro-space';
export type TelevisionMountStyle =
  | 'feet'
  | 'pedestal'
  | 'console-legs'
  | 'wall-mount'
  | 'tripod-easel';
export type TelevisionScreenState =
  | 'off'
  | 'broadcast-bars'
  | 'generic-ui'
  | 'phosphor-amber'
  | 'solid-color';

export const TELEVISION_MAX_CRT_DIAGONAL_INCHES = 36;
export const TELEVISION_MIN_CRT_DEPTH_METERS = 0.24;
export const TELEVISION_MAX_FLAT_DEPTH_METERS = 0.1;
export const TELEVISION_MIN_FLAT_DIAGONAL_INCHES = 24;

export interface TelevisionParameters extends ParameterRecord {
  readonly tvType: TelevisionType;
  readonly mountStyle: TelevisionMountStyle;
  readonly diagonalInches: number;
  readonly bezelMeters: number;
  readonly bodyDepthMeters: number;
  readonly hasAntenna: boolean;
  readonly hasSoundbar: boolean;
  readonly hasBiasLight: boolean;
  readonly screenState: TelevisionScreenState;
  readonly screenColor: string;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly bezelMaterial: MaterialPresetId;
  readonly bezelColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

export function isCrtTelevisionType(tvType: TelevisionType): boolean {
  return tvType === 'crt-box' || tvType === 'vintage-console' || tvType === 'retro-space';
}

export function computeTelevisionScreenDimensions(
  tvType: TelevisionType,
  diagonalInches: number,
): { readonly screenWidthMeters: number; readonly screenHeightMeters: number } {
  const diagMeters = diagonalInches * 0.0254;
  const isCrt = isCrtTelevisionType(tvType);
  const wRatio = isCrt ? 4 : 16;
  const hRatio = isCrt ? 3 : 9;
  const hyp = Math.hypot(wRatio, hRatio);
  return {
    screenWidthMeters: diagMeters * (wRatio / hyp),
    screenHeightMeters: diagMeters * (hRatio / hyp),
  };
}

const BODY_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Molded ABS Polymer', weight: 3.0 },
  { value: 'wood-dark', label: 'Walnut Veneer', weight: 2.2 },
  { value: 'wood-light', label: 'Oak Cabinet', weight: 1.6 },
  { value: 'metal-iron', label: 'Matte Black Alloy', weight: 2.0 },
  { value: 'metal-painted', label: 'Enamel Casing', weight: 1.4 },
] as const;

const BEZEL_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Matte Black Frame', weight: 3.0 },
  { value: 'plastic-molded', label: 'Molded Bezel', weight: 2.6 },
  { value: 'metal-steel', label: 'Brushed Aluminum', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass Trim', weight: 1.2 },
  { value: 'wood-dark', label: 'Wood Trim', weight: 1.2 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.8 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.0 },
  { value: 'metal-iron', label: 'Matte Black Metal', weight: 2.0 },
  { value: 'wood-dark', label: 'Walnut Tripod / Trim', weight: 1.0 },
  { value: 'wood-light', label: 'Oak Tripod / Trim', weight: 0.8 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.6 },
  { value: 'raw', label: 'Raw', weight: 0.6 },
] as const;

export const TELEVISION_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'tvType',
    type: 'enum',
    label: 'Television Era / Chassis',
    description: 'Architecture: modern flat LED, 90s CRT box, 60s wood console, or 70s capsule CRT.',
    defaultValue: 'flat-led',
    choices: [
      { value: 'flat-led', label: 'Flat Smart TV (16:9)', weight: 3.2 },
      { value: 'crt-box', label: 'Classic CRT Box (4:3)', weight: 2.4 },
      { value: 'vintage-console', label: 'Vintage Wood Console (4:3)', weight: 2.0 },
      { value: 'retro-space', label: 'Space-Age Capsule (4:3)', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'mountStyle',
    type: 'enum',
    label: 'Mount / Base Style',
    description:
      'Mounting: lateral V-feet, center pedestal, slanted console legs, VESA wall bracket, or gallery tripod easel.',
    defaultValue: 'feet',
    choices: [
      { value: 'feet', label: 'Twin V-Feet', weight: 2.8 },
      { value: 'pedestal', label: 'Center Pedestal', weight: 2.6 },
      { value: 'console-legs', label: 'Tapered Console Legs', weight: 1.8 },
      { value: 'wall-mount', label: 'Wall Mount (VESA)', weight: 1.8 },
      { value: 'tripod-easel', label: 'Studio Tripod Easel', weight: 1.4 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['tvType'],
    subSeedComponent: 'topology',
  },
  {
    key: 'diagonalInches',
    type: 'int',
    label: 'Screen Diagonal',
    description: 'Active screen diagonal in inches (24–75" flat, 19–36" CRT).',
    unit: 'in',
    min: 19,
    max: 75,
    step: 1,
    defaultValue: 50,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['tvType'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'bezelMeters',
    type: 'float',
    label: 'Bezel Width',
    description: 'Width of the surrounding screen frame.',
    unit: 'm',
    min: 0.006,
    max: 0.055,
    step: 0.002,
    defaultValue: 0.014,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'bodyDepthMeters',
    type: 'float',
    label: 'Chassis Depth',
    description: 'Front-to-back housing depth (slim for flat LED, deep for CRT tube).',
    unit: 'm',
    min: 0.03,
    max: 0.46,
    step: 0.01,
    defaultValue: 0.05,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['tvType'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'hasAntenna',
    type: 'bool',
    label: 'Rabbit-Ear Antenna',
    description: 'Adds a telescoping V-shaped dipole antenna on top of CRT models.',
    defaultValue: false,
    trueWeight: 0.55,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['tvType'] !== 'flat-led',
    dependencies: ['tvType'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasSoundbar',
    type: 'bool',
    label: 'Integrated Soundbar',
    description: 'Adds a front speaker bar under the screen.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['tvType'] === 'flat-led',
    dependencies: ['tvType'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasBiasLight',
    type: 'bool',
    label: 'Rear Bias Backlight',
    description: 'Adds a recessed ambient LED glow bar behind flat-panel Smart TVs.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['tvType'] === 'flat-led',
    dependencies: ['tvType'],
    subSeedComponent: 'details',
  },
  {
    key: 'screenState',
    type: 'enum',
    label: 'Screen State',
    description: 'Procedural display content and emissive glow.',
    defaultValue: 'broadcast-bars',
    choices: [
      { value: 'off', label: 'Powered Off', weight: 1.8 },
      { value: 'broadcast-bars', label: 'Broadcast Color Bars', weight: 2.8 },
      { value: 'generic-ui', label: 'Smart TV Interface', weight: 2.4 },
      { value: 'phosphor-amber', label: 'Warm Phosphor Raster', weight: 1.2 },
      { value: 'solid-color', label: 'Custom Solid Glow', weight: 1.0 },
    ],
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'screenColor',
    type: 'color',
    label: 'Screen Tint',
    description: 'Screen color when powered off or set to solid glow.',
    defaultValue: '#16202c',
    palette: ['#16202c', '#20384e', '#466882', '#d48b34', '#2a4a3c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    visibleWhen: (p) => p['screenState'] === 'off' || p['screenState'] === 'solid-color',
    dependencies: ['screenState'],
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Chassis Material',
    description: 'Primary material for the TV housing or wood cabinet.',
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
    label: 'Chassis Color',
    description: 'Base albedo color for the television cabinet/housing.',
    defaultValue: '#1e232b',
    palette: ['#1e232b', '#573926', '#c49b6a', '#d7d3cb', '#7a3322', '#2f3842'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'bezelMaterial',
    type: 'material',
    label: 'Bezel Material',
    description: 'Frame material surrounding the screen glass.',
    defaultValue: 'metal-iron',
    choices: BEZEL_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bezelColor',
    type: 'color',
    label: 'Bezel Color',
    description: 'Base tint for the bezel frame.',
    defaultValue: '#15181e',
    palette: ['#15181e', '#9ba4ae', '#d4d9df', '#4d3221', '#e5dfd2'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Stand & Hardware Material',
    description: 'Material for stands, antennas, rotary dials, and trims.',
    defaultValue: 'metal-steel',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Stand & Hardware Color',
    description: 'Base tint for stands, dials, and metal accents.',
    defaultValue: '#9ba4ae',
    palette: ['#9ba4ae', '#dce2e8', '#c69e4a', '#262a31'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global housing roughness modulation.',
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
    description: 'Procedural wood, polymer, and metal grain scale.',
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
    description: 'Housing surface finish.',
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
    description: 'Cabinet corner wear and patina.',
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
    description: 'Subtle tonal variation.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.03,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const TELEVISION_DEFAULT_PARAMETERS: TelevisionParameters = {
  tvType: 'flat-led',
  mountStyle: 'feet',
  diagonalInches: 50,
  bezelMeters: 0.014,
  bodyDepthMeters: 0.05,
  hasAntenna: false,
  hasSoundbar: false,
  hasBiasLight: false,
  screenState: 'broadcast-bars',
  screenColor: '#16202c',
  bodyMaterial: 'plastic-molded',
  bodyColor: '#1e232b',
  bezelMaterial: 'metal-iron',
  bezelColor: '#15181e',
  accentMaterial: 'metal-steel',
  accentColor: '#9ba4ae',
  roughness: 0.34,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.03,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateTelevisionSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<TelevisionParameters>;
  const tvType: TelevisionType = p.tvType ?? 'flat-led';
  const mountStyle: TelevisionMountStyle = p.mountStyle ?? 'feet';
  const diag = readNumber(p.diagonalInches, TELEVISION_DEFAULT_PARAMETERS.diagonalInches);
  const depth = readNumber(p.bodyDepthMeters, TELEVISION_DEFAULT_PARAMETERS.bodyDepthMeters);
  const isCrt = isCrtTelevisionType(tvType);

  if (isCrt && mountStyle === 'wall-mount') {
    diagnostics.push({
      code: 'TELEVISION_WALL_MOUNT_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.mountStyle',
      relatedPaths: ['parameters.tvType'],
      message: `O suporte de parede (VESA) não é compatível com televisores CRT profundos ("${tvType}").`,
      hint: 'Escolha "Twin V-Feet", "Center Pedestal" ou "Tapered Console Legs", ou troque para "Flat Smart TV".',
    });
  }

  if (isCrt && mountStyle === 'tripod-easel') {
    diagnostics.push({
      code: 'TELEVISION_EASEL_FLAT_ONLY',
      severity: 'error',
      path: 'parameters.mountStyle',
      relatedPaths: ['parameters.tvType'],
      message: `O cavalete tripé de galeria ("tripod-easel") suporta apenas painéis planos LED/OLED, não gabinetes CRT ("${tvType}").`,
      hint: 'Troque para "Flat Smart TV (16:9)" ou escolha "Center Pedestal" / "Tapered Console Legs".',
    });
  }

  if (isCrt && diag > TELEVISION_MAX_CRT_DIAGONAL_INCHES) {
    diagnostics.push({
      code: 'TELEVISION_CRT_TOO_LARGE',
      severity: 'error',
      path: 'parameters.diagonalInches',
      relatedPaths: ['parameters.tvType'],
      message: `Televisores CRT têm diagonal máxima de ${TELEVISION_MAX_CRT_DIAGONAL_INCHES}" (atual ${diag}").`,
      hint: 'Reduza a diagonal para no máximo 36" ou troque para "Flat Smart TV".',
    });
  }

  if (isCrt && depth < TELEVISION_MIN_CRT_DEPTH_METERS) {
    diagnostics.push({
      code: 'TELEVISION_CRT_TOO_SHALLOW',
      severity: 'error',
      path: 'parameters.bodyDepthMeters',
      relatedPaths: ['parameters.tvType'],
      message: `O tubo de imagem CRT exige profundidade mínima de ${TELEVISION_MIN_CRT_DEPTH_METERS.toFixed(2)} m (atual ${depth.toFixed(2)} m).`,
      hint: 'Aumente a profundidade do gabinete para pelo menos 0,24 m.',
    });
  }

  if (!isCrt && depth > TELEVISION_MAX_FLAT_DEPTH_METERS) {
    diagnostics.push({
      code: 'TELEVISION_FLAT_TOO_THICK',
      severity: 'error',
      path: 'parameters.bodyDepthMeters',
      relatedPaths: ['parameters.tvType'],
      message: `A TV plana LED/OLED exige profundidade máxima de ${TELEVISION_MAX_FLAT_DEPTH_METERS.toFixed(2)} m (atual ${depth.toFixed(2)} m).`,
      hint: 'Reduza a profundidade (bodyDepthMeters) para no máximo 0,10 m.',
    });
  }

  if (!isCrt && diag < TELEVISION_MIN_FLAT_DIAGONAL_INCHES) {
    diagnostics.push({
      code: 'TELEVISION_FLAT_TOO_SMALL',
      severity: 'error',
      path: 'parameters.diagonalInches',
      relatedPaths: ['parameters.tvType'],
      message: `A Smart TV plana exige diagonal mínima de ${TELEVISION_MIN_FLAT_DIAGONAL_INCHES}" (atual ${diag}").`,
      hint: 'Aumente a diagonal para pelo menos 24" ou selecione um modelo CRT.',
    });
  }

  return diagnostics;
}

export interface TelevisionPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<TelevisionParameters>;
}

export const TELEVISION_PRESETS: readonly TelevisionPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Smart TV plana neutra de 50" sobre pés laterais com barra de cores e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'television-base-neutral-01',
    parameters: {
      tvType: 'flat-led',
      mountStyle: 'feet',
      diagonalInches: 50,
      bezelMeters: 0.014,
      bodyDepthMeters: 0.05,
      hasAntenna: false,
      hasSoundbar: false,
      screenState: 'broadcast-bars',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#242932',
      bezelMaterial: 'metal-iron',
      bezelColor: '#1a1d24',
      accentMaterial: 'metal-steel',
      accentColor: '#9ba4ae',
      roughness: 0.34,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'smart-oled-55-feet',
    name: 'Smart TV 55" Ultra-Fina',
    description: '55-inch ultra-slim living room OLED TV with integrated soundbar and smart UI screen.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'television-smart-oled-02',
    parameters: {
      tvType: 'flat-led',
      mountStyle: 'feet',
      diagonalInches: 55,
      bezelMeters: 0.008,
      bodyDepthMeters: 0.03,
      hasAntenna: false,
      hasSoundbar: true,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-iron',
      bodyColor: '#1a1e24',
      bezelMaterial: 'metal-iron',
      bezelColor: '#12151a',
      accentMaterial: 'metal-steel',
      accentColor: '#a2abb5',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'wall-cinema-65',
    name: 'TV 65" Montada na Parede',
    description: '65-inch home cinema flat panel mounted on a VESA rear wall bracket.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'television-wall-cinema-03',
    parameters: {
      tvType: 'flat-led',
      mountStyle: 'wall-mount',
      diagonalInches: 65,
      bezelMeters: 0.01,
      bodyDepthMeters: 0.04,
      hasAntenna: false,
      hasSoundbar: true,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1a1e24',
      bezelMaterial: 'metal-iron',
      bezelColor: '#14171c',
      accentMaterial: 'metal-iron',
      accentColor: '#262a31',
      roughness: 0.32,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-crt-90s-27',
    name: 'TV CRT Clássica 27"',
    description: '90s charcoal 4:3 CRT television with convex glass screen, pedestal base, and rabbit ears.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'television-crt-90s-04',
    parameters: {
      tvType: 'crt-box',
      mountStyle: 'pedestal',
      diagonalInches: 27,
      bezelMeters: 0.036,
      bodyDepthMeters: 0.36,
      hasAntenna: true,
      hasSoundbar: false,
      screenState: 'broadcast-bars',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#2f343c',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#252930',
      accentMaterial: 'metal-chrome',
      accentColor: '#cfd6dd',
      roughness: 0.44,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
  {
    id: 'vintage-wood-console-60s',
    name: 'TV Console Madeira Anos 60',
    description: 'Mid-century walnut floor console TV with slatted speaker panel, twin dials, and tapered legs.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'television-vintage-console-05',
    parameters: {
      tvType: 'vintage-console',
      mountStyle: 'console-legs',
      diagonalInches: 24,
      bezelMeters: 0.032,
      bodyDepthMeters: 0.34,
      hasAntenna: true,
      hasSoundbar: false,
      screenState: 'phosphor-amber',
      bodyMaterial: 'wood-dark',
      bodyColor: '#5a3924',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#dfd6c4',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c69e4a',
      roughness: 0.48,
      finish: 'satin',
      wearRatio: 0.18,
    },
  },
  {
    id: 'space-age-capsule-tv',
    name: 'TV Cápsula Anos 70',
    description: 'Vibrant orange-shell 70s capsule CRT television on a spun swivel pedestal.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'television-capsule-70s-06',
    parameters: {
      tvType: 'retro-space',
      mountStyle: 'pedestal',
      diagonalInches: 21,
      bezelMeters: 0.03,
      bodyDepthMeters: 0.32,
      hasAntenna: true,
      hasSoundbar: false,
      screenState: 'broadcast-bars',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#cc4e1a',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#eae3d5',
      accentMaterial: 'metal-chrome',
      accentColor: '#dce2e8',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.06,
    },
  },
  {
    id: 'atompunk-orbital-telly',
    name: 'Televisor Orbital Atompunk',
    description: 'Televisor cápsula Space-Age sobre pedestal cônico cromado com visor cósmico e luzes âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'television-atompunk-07',
    parameters: {
      tvType: 'retro-space',
      mountStyle: 'pedestal',
      diagonalInches: 22,
      bezelMeters: 0.032,
      bodyDepthMeters: 0.34,
      hasAntenna: true,
      hasSoundbar: false,
      screenState: 'off',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      bezelMaterial: 'metal-chrome',
      bezelColor: '#dce2e8',
      accentMaterial: 'metal-chrome',
      accentColor: '#dce2e8',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-aetheric-viewer',
    name: 'Televisor Etérico Steampunk',
    description: 'Gabinete vitoriano em mogno com tela clockwork verde, engrenagens, manômetro e tubulação.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'television-steampunk-08',
    parameters: {
      tvType: 'vintage-console',
      mountStyle: 'console-legs',
      diagonalInches: 24,
      bezelMeters: 0.036,
      bodyDepthMeters: 0.36,
      hasAntenna: true,
      hasSoundbar: false,
      screenState: 'off',
      bodyMaterial: 'wood-dark',
      bodyColor: '#522c19',
      bezelMaterial: 'fantasy-ornate',
      bezelColor: '#c49844',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.2,
    },
  },
  {
    id: 'gallery-easel-oled-55',
    name: 'TV Galeria 55" Cavalete',
    description: '55-inch architectural gallery OLED display mounted on a splayed walnut tripod easel with rear ambient bias lighting.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'television-gallery-easel-09',
    parameters: {
      tvType: 'flat-led',
      mountStyle: 'tripod-easel',
      diagonalInches: 55,
      bezelMeters: 0.008,
      bodyDepthMeters: 0.03,
      hasAntenna: false,
      hasSoundbar: false,
      hasBiasLight: true,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-iron',
      bodyColor: '#1a1e24',
      bezelMaterial: 'metal-iron',
      bezelColor: '#12151a',
      accentMaterial: 'wood-dark',
      accentColor: '#6b4228',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'crt-studio-monitor-21',
    name: 'Monitor TV CRT Estúdio 21"',
    description: 'Broadcast studio 4:3 CRT reference monitor in matte gunmetal steel enclosure with calibrated color bars.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'television-crt-studio-10',
    parameters: {
      tvType: 'crt-box',
      mountStyle: 'feet',
      diagonalInches: 21,
      bezelMeters: 0.034,
      bodyDepthMeters: 0.38,
      hasAntenna: false,
      hasSoundbar: false,
      hasBiasLight: false,
      screenState: 'broadcast-bars',
      bodyMaterial: 'metal-iron',
      bodyColor: '#2d333b',
      bezelMaterial: 'metal-iron',
      bezelColor: '#1c2026',
      accentMaterial: 'metal-steel',
      accentColor: '#a6b0bc',
      roughness: 0.4,
      finish: 'matte',
      wearRatio: 0.12,
    },
  },
] as const;

export function createDefaultTelevisionRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<TelevisionParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: TELEVISION_GENERATOR_ID,
    generatorVersion: TELEVISION_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...TELEVISION_DEFAULT_PARAMETERS },
  });
}
