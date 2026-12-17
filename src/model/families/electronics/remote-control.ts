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

export const REMOTE_CONTROL_GENERATOR_ID = 'electronics.remote-control';
export const REMOTE_CONTROL_GENERATOR_VERSION = 1;

export type RemoteControlStyle =
  | 'streaming-minimal'
  | 'tv-standard'
  | 'universal-pro'
  | 'ac-climate'
  | 'retro-clicker';

export type RemoteStandStyle = 'flat' | 'cradle';

export const REMOTE_MAX_STREAMING_ROWS = 3;
export const REMOTE_MAX_RETRO_ROWS = 2;
export const REMOTE_MIN_LENGTH_TO_WIDTH_RATIO = 2.2;

export interface RemoteControlParameters extends ParameterRecord {
  readonly remoteStyle: RemoteControlStyle;
  readonly standStyle: RemoteStandStyle;
  readonly lengthMeters: number;
  readonly widthMeters: number;
  readonly thicknessMeters: number;
  readonly buttonRows: number;
  readonly hasScreen: boolean;
  readonly hasShuttleWheel: boolean;
  readonly hasSolarStrip: boolean;
  readonly isLit: boolean;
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
  { value: 'metal-steel', label: 'Brushed Aluminum', weight: 1.8 },
  { value: 'metal-iron', label: 'Dark Alloy', weight: 1.2 },
  { value: 'wood-dark', label: 'Walnut Veneer', weight: 0.7 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Elastomer / Dark Keys', weight: 2.8 },
  { value: 'plastic-molded', label: 'Polymer Keys', weight: 2.4 },
  { value: 'metal-chrome', label: 'Chrome Switches', weight: 1.4 },
  { value: 'metal-steel', label: 'Brushed Keys', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 0.7 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 3.0 },
  { value: 'satin', label: 'Satin', weight: 2.6 },
  { value: 'gloss', label: 'Gloss', weight: 1.0 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const REMOTE_CONTROL_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'remoteStyle',
    type: 'enum',
    label: 'Remote Architecture',
    description:
      'Layout & era: slim streaming wand, classic TV IR remote, LCD universal pro controller, HVAC climate remote, or 1970s mechanical clicker.',
    defaultValue: 'streaming-minimal',
    choices: [
      { value: 'streaming-minimal', label: 'Streaming Minimal Wand', weight: 3.0 },
      { value: 'tv-standard', label: 'Standard Smart TV', weight: 3.0 },
      { value: 'universal-pro', label: 'Universal Pro (LCD)', weight: 2.2 },
      { value: 'ac-climate', label: 'AC Climate LCD', weight: 1.8 },
      { value: 'retro-clicker', label: 'Retro 1970s Clicker', weight: 1.4 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'standStyle',
    type: 'enum',
    label: 'Resting Support',
    description: 'Lays flat on surface or docks upright in an angled tabletop cradle.',
    defaultValue: 'flat',
    choices: [
      { value: 'flat', label: 'Flat on Desk', weight: 3.4 },
      { value: 'cradle', label: 'Charging Cradle', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'lengthMeters',
    type: 'float',
    label: 'Length',
    description: 'Overall remote body length from base to IR tip.',
    unit: 'm',
    min: 0.12,
    max: 0.24,
    step: 0.005,
    defaultValue: 0.15,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['remoteStyle', 'buttonRows'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Handheld grip width in meters.',
    unit: 'm',
    min: 0.036,
    max: 0.068,
    step: 0.002,
    defaultValue: 0.042,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['remoteStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'thicknessMeters',
    type: 'float',
    label: 'Body Thickness',
    description: 'Ergonomic shell thickness in meters.',
    unit: 'm',
    min: 0.012,
    max: 0.03,
    step: 0.002,
    defaultValue: 0.016,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['remoteStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'buttonRows',
    type: 'int',
    label: 'Button Rows',
    description: 'Number of lower keypad rows below the navigation ring.',
    min: 1,
    max: 7,
    step: 1,
    defaultValue: 2,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'uniform',
    visibleWhen: (p) => p['remoteStyle'] !== 'retro-clicker',
    dependencies: ['remoteStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasScreen',
    type: 'bool',
    label: 'Top Status LCD',
    description: 'Adds a backlit status display above the directional ring.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['remoteStyle'] !== 'retro-clicker',
    dependencies: ['remoteStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasShuttleWheel',
    type: 'bool',
    label: 'Knurled Jog / Shuttle Wheel',
    description: 'Upgrades the directional hub into a precision knurled rotary jog-shuttle dial (streaming, TV, and universal controllers).',
    defaultValue: false,
    trueWeight: 0.3,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['remoteStyle'] !== 'retro-clicker' && p['remoteStyle'] !== 'ac-climate',
    dependencies: ['remoteStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasSolarStrip',
    type: 'bool',
    label: 'Photovoltaic Solar Strip',
    description: 'Inlays a recessed photovoltaic charging strip along the lower chin bezel.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['remoteStyle'] !== 'retro-clicker',
    dependencies: ['remoteStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isLit',
    type: 'bool',
    label: 'Backlight & Status LED',
    description: 'Illuminates the status screen, IR pulse indicator, and key backlight.',
    defaultValue: true,
    trueWeight: 0.8,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Shell Material',
    description: 'Primary remote housing material.',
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
    description: 'Primary remote shell tint.',
    defaultValue: '#1d222a',
    palette: ['#1d222a', '#eaecef', '#b4bcc7', '#353d49', '#5a3621'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Buttons & Ring Material',
    description: 'Material for D-pad ring, keypad caps, and trim.',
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
    label: 'Buttons & Accent Color',
    description: 'Base tint for buttons and navigation ring.',
    defaultValue: '#49525e',
    palette: ['#49525e', '#181c22', '#ccd3da', '#c83e2b', '#c49844'],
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
    min: 0.16,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.38,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural surface grain scale.',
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
    defaultValue: 'matte',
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
    description: 'Surface scuffing and button wear.',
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

export const REMOTE_CONTROL_DEFAULT_PARAMETERS: RemoteControlParameters = {
  remoteStyle: 'streaming-minimal',
  standStyle: 'flat',
  lengthMeters: 0.15,
  widthMeters: 0.042,
  thicknessMeters: 0.016,
  buttonRows: 2,
  hasScreen: false,
  hasShuttleWheel: false,
  hasSolarStrip: false,
  isLit: true,
  bodyMaterial: 'plastic-molded',
  bodyColor: '#1d222a',
  accentMaterial: 'metal-iron',
  accentColor: '#49525e',
  roughness: 0.38,
  textureScale: 1.0,
  finish: 'matte',
  wearRatio: 0.04,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateRemoteControlSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<RemoteControlParameters>;
  const remoteStyle: RemoteControlStyle = p.remoteStyle ?? 'streaming-minimal';
  const lengthMeters = readNumber(p.lengthMeters, REMOTE_CONTROL_DEFAULT_PARAMETERS.lengthMeters);
  const widthMeters = readNumber(p.widthMeters, REMOTE_CONTROL_DEFAULT_PARAMETERS.widthMeters);
  const buttonRows = Math.round(
    readNumber(p.buttonRows, REMOTE_CONTROL_DEFAULT_PARAMETERS.buttonRows),
  );
  const hasScreen = p.hasScreen ?? REMOTE_CONTROL_DEFAULT_PARAMETERS.hasScreen;

  if (remoteStyle === 'streaming-minimal' && buttonRows > REMOTE_MAX_STREAMING_ROWS) {
    diagnostics.push({
      code: 'REMOTE_STREAMING_BUTTON_LIMIT',
      severity: 'error',
      path: 'parameters.buttonRows',
      relatedPaths: ['parameters.remoteStyle'],
      message: `Controles minimalistas de streaming limitam o teclado inferior a ${REMOTE_MAX_STREAMING_ROWS} fileiras (atual ${buttonRows}).`,
      hint: 'Reduza buttonRows para <= 3 ou alterne para "tv-standard" ou "universal-pro".',
    });
  }

  if (remoteStyle === 'ac-climate' && !hasScreen) {
    diagnostics.push({
      code: 'REMOTE_AC_REQUIRES_SCREEN',
      severity: 'error',
      path: 'parameters.hasScreen',
      relatedPaths: ['parameters.remoteStyle'],
      message: 'Controles de ar-condicionado ("ac-climate") exigem visor LCD superior ativo para exibição de temperatura.',
      hint: 'Ative "hasScreen" ou selecione outro estilo de controle remoto.',
    });
  }

  if (remoteStyle === 'retro-clicker' && (hasScreen || buttonRows > REMOTE_MAX_RETRO_ROWS)) {
    diagnostics.push({
      code: 'REMOTE_RETRO_NO_SCREEN',
      severity: 'error',
      path: hasScreen ? 'parameters.hasScreen' : 'parameters.buttonRows',
      relatedPaths: ['parameters.remoteStyle'],
      message: 'O clicker clássico anos 1970 não possui tela LCD e utiliza no máximo 2 fileiras de teclas mecânicas.',
      hint: 'Desative "hasScreen" e reduza buttonRows para <= 2, ou escolha "universal-pro".',
    });
  }

  const hasShuttleWheel = p.hasShuttleWheel === true;
  const hasSolarStrip = p.hasSolarStrip === true;

  if (
    hasShuttleWheel &&
    (remoteStyle === 'retro-clicker' || remoteStyle === 'ac-climate')
  ) {
    diagnostics.push({
      code: 'REMOTE_SHUTTLE_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.hasShuttleWheel',
      relatedPaths: ['parameters.remoteStyle'],
      message: `O estilo "${remoteStyle}" não utiliza anel direcional rotativo jog-shuttle.`,
      hint: 'Desative "hasShuttleWheel" ou alterne para "streaming-minimal", "tv-standard" ou "universal-pro".',
    });
  }

  if (hasSolarStrip && remoteStyle === 'retro-clicker') {
    diagnostics.push({
      code: 'REMOTE_SOLAR_RETRO_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.hasSolarStrip',
      relatedPaths: ['parameters.remoteStyle'],
      message: 'O clicker clássico dos anos 1970 é totalmente mecânico e não possui painel solar fotovoltaico.',
      hint: 'Desative "hasSolarStrip" ou selecione um controle remoto moderno.',
    });
  }

  const minLengthForRows =
    0.075 + (hasScreen ? 0.036 : 0) + (hasSolarStrip ? 0.016 : 0) + buttonRows * 0.013;
  if (lengthMeters < widthMeters * REMOTE_MIN_LENGTH_TO_WIDTH_RATIO || lengthMeters < minLengthForRows) {
    diagnostics.push({
      code: 'REMOTE_DIMENSIONS_RATIO',
      severity: 'error',
      path: 'parameters.lengthMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.buttonRows', 'parameters.hasScreen', 'parameters.hasSolarStrip'],
      message: `O comprimento (${lengthMeters.toFixed(3)} m) precisa manter proporção ergonômica (>= 2,2× largura) e comportar as ${buttonRows} fileiras de botões (mínimo ${Math.max(widthMeters * REMOTE_MIN_LENGTH_TO_WIDTH_RATIO, minLengthForRows).toFixed(3)} m).`,
      hint: 'Aumente "lengthMeters" ou reduza largura/quantidade de fileiras de botões.',
    });
  }

  return diagnostics;
}

export interface RemoteControlPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<RemoteControlParameters>;
}

export const REMOTE_CONTROL_PRESETS: readonly RemoteControlPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Controle remoto minimalista neutro em polímero fosco com anel direcional tátil, 2 fileiras de atalho e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'remote-base-neutral-01',
    parameters: {
      remoteStyle: 'streaming-minimal',
      standStyle: 'flat',
      lengthMeters: 0.15,
      widthMeters: 0.042,
      thicknessMeters: 0.016,
      buttonRows: 2,
      hasScreen: false,
      isLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1d222a',
      accentMaterial: 'metal-iron',
      accentColor: '#49525e',
      roughness: 0.38,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'smart-tv-standard',
    name: 'Controle Smart TV Padrão',
    description:
      'Long ergonomic dark TV remote with red power button, navigation ring, dual rocker bars, and full 3x4 numeric pad.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'remote-tv-standard-02',
    parameters: {
      remoteStyle: 'tv-standard',
      standStyle: 'flat',
      lengthMeters: 0.21,
      widthMeters: 0.048,
      thicknessMeters: 0.018,
      buttonRows: 5,
      hasScreen: false,
      isLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1c2026',
      accentMaterial: 'plastic-molded',
      accentColor: '#3a414d',
      roughness: 0.4,
      finish: 'matte',
      wearRatio: 0.04,
    },
  },
  {
    id: 'universal-cradle-pro',
    name: 'Controle Universal Pro com Base',
    description:
      'Flagship home-theater universal controller with luminous upper OLED screen, multi-zone backlit buttons, and angled tabletop dock.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'remote-universal-pro-03',
    parameters: {
      remoteStyle: 'universal-pro',
      standStyle: 'cradle',
      lengthMeters: 0.225,
      widthMeters: 0.056,
      thicknessMeters: 0.02,
      buttonRows: 5,
      hasScreen: true,
      isLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#38404b',
      accentMaterial: 'metal-iron',
      accentColor: '#181c22',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'ac-climate-lcd',
    name: 'Controle Ar-Condicionado LCD',
    description:
      'Wide satin-white HVAC climate controller featuring a wide recessed monochrome LCD readout and temperature/fan buttons.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'remote-ac-climate-04',
    parameters: {
      remoteStyle: 'ac-climate',
      standStyle: 'flat',
      lengthMeters: 0.165,
      widthMeters: 0.058,
      thicknessMeters: 0.018,
      buttonRows: 3,
      hasScreen: true,
      isLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#eaecef',
      accentMaterial: 'plastic-molded',
      accentColor: '#5c6675',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-woodgrain-clicker',
    name: 'Clicker Clássico Madeira 1978',
    description:
      'Boxy 1970s walnut-and-brushed-silver ultrasonic TV clicker with single mechanical row of chrome toggle paddles.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'remote-retro-clicker-05',
    parameters: {
      remoteStyle: 'retro-clicker',
      standStyle: 'flat',
      lengthMeters: 0.155,
      widthMeters: 0.056,
      thicknessMeters: 0.026,
      buttonRows: 1,
      hasScreen: false,
      isLit: false,
      bodyMaterial: 'wood-dark',
      bodyColor: '#5a3621',
      accentMaterial: 'metal-chrome',
      accentColor: '#ccd3da',
      roughness: 0.46,
      finish: 'satin',
      wearRatio: 0.16,
    },
  },
  {
    id: 'slim-cinema-wand',
    name: 'Controle Minimalista Cinema',
    description:
      'Ultraslim brushed-aluminum cinema streamer wand with recessed circular D-pad and flush matte black buttons.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'remote-slim-cinema-06',
    parameters: {
      remoteStyle: 'streaming-minimal',
      standStyle: 'flat',
      lengthMeters: 0.145,
      widthMeters: 0.038,
      thicknessMeters: 0.012,
      buttonRows: 2,
      hasScreen: false,
      isLit: false,
      bodyMaterial: 'metal-steel',
      bodyColor: '#b4bcc7',
      accentMaterial: 'plastic-molded',
      accentColor: '#181c22',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'atompunk-raygun-clicker',
    name: 'Comando Orbital Atompunk',
    description:
      'Space-Age cream enamel remote docked on desk cradle with chrome perimeter bezel and glowing amber status indicators.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'remote-atompunk-07',
    parameters: {
      remoteStyle: 'universal-pro',
      standStyle: 'cradle',
      lengthMeters: 0.19,
      widthMeters: 0.052,
      thicknessMeters: 0.02,
      buttonRows: 3,
      hasScreen: true,
      isLit: true,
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
    id: 'steampunk-brass-telegraph',
    name: 'Comando Telegráfico Steampunk',
    description:
      'Victorian mahogany pocket commander with aged brass buttons, micro pressure dial, side clockwork gear, and charging cradle.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'remote-steampunk-08',
    parameters: {
      remoteStyle: 'universal-pro',
      standStyle: 'cradle',
      lengthMeters: 0.195,
      widthMeters: 0.056,
      thicknessMeters: 0.022,
      buttonRows: 3,
      hasScreen: true,
      isLit: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#522c19',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.18,
    },
  },
  {
    id: 'eco-solar-streaming',
    name: 'Controle Eco Solar Streaming',
    description:
      'Recycled matte-ivory streaming wand with recessed lower photovoltaic solar charging cell strip, tactile circular D-pad, and dual volume/channel rockers.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'remote-eco-solar-09',
    parameters: {
      remoteStyle: 'streaming-minimal',
      standStyle: 'flat',
      lengthMeters: 0.16,
      widthMeters: 0.042,
      thicknessMeters: 0.015,
      buttonRows: 2,
      hasScreen: false,
      hasShuttleWheel: false,
      hasSolarStrip: true,
      isLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#eaecef',
      accentMaterial: 'plastic-molded',
      accentColor: '#363d48',
      roughness: 0.34,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
  {
    id: 'studio-jog-av-controller',
    name: 'Controlador AV Estúdio com Jog-Wheel',
    description:
      'Brushed-titanium home-theater deck controller docked in angled charging cradle with upper OLED screen and knurled chrome shuttle wheel.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'remote-studio-jog-10',
    parameters: {
      remoteStyle: 'universal-pro',
      standStyle: 'cradle',
      lengthMeters: 0.22,
      widthMeters: 0.056,
      thicknessMeters: 0.02,
      buttonRows: 4,
      hasScreen: true,
      hasShuttleWheel: true,
      hasSolarStrip: false,
      isLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#2b313b',
      accentMaterial: 'metal-chrome',
      accentColor: '#ccd3da',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
] as const;

export function createDefaultRemoteControlRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<RemoteControlParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: REMOTE_CONTROL_GENERATOR_ID,
    generatorVersion: REMOTE_CONTROL_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...REMOTE_CONTROL_DEFAULT_PARAMETERS },
  });
}
