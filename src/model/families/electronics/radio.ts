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

export const RADIO_GENERATOR_ID = 'electronics.radio';
export const RADIO_GENERATOR_VERSION = 1;

export type RadioStyle =
  | 'vintage-cathedral'
  | 'transistor-portable'
  | 'boombox'
  | 'midcentury-tabletop'
  | 'shortwave-receiver';
export type RadioGrilleStyle = 'slatted' | 'perforated' | 'cloth-frame' | 'sunburst';

export const RADIO_MIN_BOOMBOX_WIDTH_METERS = 0.42;
export const RADIO_MAX_PORTABLE_WIDTH_METERS = 0.36;
export const RADIO_MAX_PORTABLE_DEPTH_METERS = 0.14;
export const RADIO_MIN_MIDCENTURY_WIDTH_METERS = 0.34;
export const RADIO_MIN_SHORTWAVE_DEPTH_METERS = 0.14;

export interface RadioParameters extends ParameterRecord {
  readonly radioStyle: RadioStyle;
  readonly speakerCount: number;
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly depthMeters: number;
  readonly hasHandle: boolean;
  readonly hasAntenna: boolean;
  readonly antennaLengthMeters: number;
  readonly grilleStyle: RadioGrilleStyle;
  readonly hasEqualizer: boolean;
  readonly isDialLit: boolean;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly grilleMaterial: MaterialPresetId;
  readonly grilleColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BODY_MATERIAL_CHOICES = [
  { value: 'wood-dark', label: 'Walnut Wood', weight: 2.8 },
  { value: 'wood-light', label: 'Oak Wood', weight: 1.8 },
  { value: 'plastic-molded', label: 'Molded Bakelite / ABS', weight: 3.0 },
  { value: 'metal-iron', label: 'Anodized Dark Alloy', weight: 2.0 },
  { value: 'metal-painted', label: 'Enamel Shell', weight: 1.4 },
] as const;

const GRILLE_MATERIAL_CHOICES = [
  { value: 'fabric-woven', label: 'Woven Speaker Cloth', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Metal Mesh', weight: 2.4 },
  { value: 'metal-iron', label: 'Matte Black Grille', weight: 2.2 },
  { value: 'metal-chrome', label: 'Chrome Grille Trim', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Brass Lattice', weight: 1.2 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 1.8 },
  { value: 'metal-iron', label: 'Matte Black Controls', weight: 1.6 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.4 },
  { value: 'raw', label: 'Raw', weight: 0.6 },
] as const;

export const RADIO_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'radioStyle',
    type: 'enum',
    label: 'Radio Era / Architecture',
    description:
      'Silhouette: 1930s arched wood cathedral, 60s portable transistor, 80s stereo boombox, mid-century tabletop cabinet on splayed legs, or military/ham shortwave communications receiver.',
    defaultValue: 'vintage-cathedral',
    choices: [
      { value: 'vintage-cathedral', label: 'Vintage Cathedral (1930s)', weight: 2.4 },
      { value: 'transistor-portable', label: 'Transistor Portable (1960s)', weight: 2.6 },
      { value: 'boombox', label: 'Stereo Boombox (1980s)', weight: 2.2 },
      { value: 'midcentury-tabletop', label: 'Mid-Century Tabletop (1950s)', weight: 2.0 },
      { value: 'shortwave-receiver', label: 'Shortwave Receiver (Rack)', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'speakerCount',
    type: 'int',
    label: 'Speaker Count',
    description: 'Single mono driver or twin stereo drivers.',
    min: 1,
    max: 2,
    step: 1,
    defaultValue: 1,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'uniform',
    dependencies: ['radioStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Chassis Width',
    description: 'Overall left-to-right width.',
    unit: 'm',
    min: 0.18,
    max: 0.68,
    step: 0.02,
    defaultValue: 0.34,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['radioStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Chassis Height',
    description: 'Body height excluding top carrying handle and raised whip antenna.',
    unit: 'm',
    min: 0.14,
    max: 0.44,
    step: 0.02,
    defaultValue: 0.28,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['radioStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Chassis Depth',
    description: 'Front-to-back enclosure depth.',
    unit: 'm',
    min: 0.07,
    max: 0.26,
    step: 0.01,
    defaultValue: 0.16,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['radioStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'hasHandle',
    type: 'bool',
    label: 'Carrying Handle',
    description: 'Adds a sculpted top chrome carrying bail handle on portable radios and boomboxes.',
    defaultValue: false,
    trueWeight: 0.75,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['radioStyle'] === 'transistor-portable' || p['radioStyle'] === 'boombox',
    dependencies: ['radioStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasAntenna',
    type: 'bool',
    label: 'Telescoping Whip Antenna',
    description: 'Adds an extendable chrome telescoping antenna.',
    defaultValue: false,
    trueWeight: 0.65,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'antennaLengthMeters',
    type: 'float',
    label: 'Antenna Length',
    description: 'Extended length of the telescoping whip antenna.',
    unit: 'm',
    min: 0.12,
    max: 0.48,
    step: 0.02,
    defaultValue: 0.28,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => p['hasAntenna'] === true,
    dependencies: ['hasAntenna'],
    subSeedComponent: 'details',
  },
  {
    key: 'grilleStyle',
    type: 'enum',
    label: 'Speaker Grille Style',
    description: 'Front acoustic fascia pattern: slatted louvers, perforated mesh grid, framed cloth, or radial Art-Deco sunburst.',
    defaultValue: 'cloth-frame',
    choices: [
      { value: 'cloth-frame', label: 'Framed Woven Cloth', weight: 2.4 },
      { value: 'slatted', label: 'Horizontal Louver Slats', weight: 2.4 },
      { value: 'perforated', label: 'Perforated Acoustic Mesh', weight: 2.0 },
      { value: 'sunburst', label: 'Art-Deco Radial Sunburst', weight: 1.8 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasEqualizer',
    type: 'bool',
    label: 'Graphic Equalizer Bank',
    description: 'Adds a 5-band tactile EQ slider bank to boomboxes and shortwave receivers.',
    defaultValue: false,
    trueWeight: 0.6,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['radioStyle'] === 'boombox' || p['radioStyle'] === 'shortwave-receiver',
    dependencies: ['radioStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isDialLit',
    type: 'bool',
    label: 'Illuminated Tuning Dial',
    description: 'Lights up the analog frequency dial panel and pointer.',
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
    label: 'Enclosure Material',
    description: 'Primary material for the radio cabinet or portable shell.',
    defaultValue: 'wood-dark',
    choices: BODY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Enclosure Color',
    description: 'Primary albedo tint for the enclosure.',
    defaultValue: '#5a3822',
    palette: ['#5a3822', '#262b34', '#d8cfbe', '#c74828', '#8a623c', '#3c4552'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'grilleMaterial',
    type: 'material',
    label: 'Grille Material',
    description: 'Material for acoustic speaker grilles or cloth.',
    defaultValue: 'fabric-woven',
    choices: GRILLE_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'grilleColor',
    type: 'color',
    label: 'Grille Color',
    description: 'Base color for speaker cloth or perforated mesh.',
    defaultValue: '#bfa67a',
    palette: ['#bfa67a', '#242930', '#8d97a4', '#c94d1c', '#c69e4a'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Controls & Handle Material',
    description: 'Material for knobs, carrying handle, trim rings, and antenna.',
    defaultValue: 'metal-chrome',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Controls & Handle Color',
    description: 'Base tint for chrome/brass hardware and knobs.',
    defaultValue: '#c8d0d8',
    palette: ['#c8d0d8', '#c49844', '#8e98a4', '#262b33'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Enclosure surface roughness modulation.',
    min: 0.16,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.44,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural wood/cloth/polymer grain scale.',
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
    description: 'Enclosure exterior sheen.',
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
    description: 'Corner wear and cabinet patina.',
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
    description: 'Subtle wood or painted polymer tonal shift.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.04,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const RADIO_DEFAULT_PARAMETERS: RadioParameters = {
  radioStyle: 'vintage-cathedral',
  speakerCount: 1,
  widthMeters: 0.34,
  heightMeters: 0.28,
  depthMeters: 0.16,
  hasHandle: false,
  hasAntenna: false,
  antennaLengthMeters: 0.28,
  grilleStyle: 'cloth-frame',
  hasEqualizer: false,
  isDialLit: true,
  bodyMaterial: 'wood-dark',
  bodyColor: '#5a3822',
  grilleMaterial: 'fabric-woven',
  grilleColor: '#bfa67a',
  accentMaterial: 'metal-chrome',
  accentColor: '#c8d0d8',
  roughness: 0.44,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.04,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateRadioSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<RadioParameters>;
  const radioStyle: RadioStyle = p.radioStyle ?? 'vintage-cathedral';
  const speakerCount = readNumber(p.speakerCount, RADIO_DEFAULT_PARAMETERS.speakerCount);
  const width = readNumber(p.widthMeters, RADIO_DEFAULT_PARAMETERS.widthMeters);
  const depth = readNumber(p.depthMeters, RADIO_DEFAULT_PARAMETERS.depthMeters);

  if (radioStyle === 'boombox' && (speakerCount !== 2 || width < RADIO_MIN_BOOMBOX_WIDTH_METERS)) {
    diagnostics.push({
      code: 'RADIO_BOOMBOX_REQUIRES_STEREO',
      severity: 'error',
      path: speakerCount !== 2 ? 'parameters.speakerCount' : 'parameters.widthMeters',
      relatedPaths: ['parameters.radioStyle', 'parameters.speakerCount', 'parameters.widthMeters'],
      message: `O estilo "boombox" estéreo exige 2 alto-falantes e largura mínima de ${RADIO_MIN_BOOMBOX_WIDTH_METERS.toFixed(2)} m.`,
      hint: 'Ajuste para speakerCount = 2 e widthMeters >= 0,42 m, ou selecione "Transistor Portable".',
    });
  }

  if (radioStyle === 'vintage-cathedral' && (speakerCount !== 1 || p.hasHandle === true)) {
    diagnostics.push({
      code: 'RADIO_CATHEDRAL_CONSTRAINTS',
      severity: 'error',
      path: p.hasHandle === true ? 'parameters.hasHandle' : 'parameters.speakerCount',
      relatedPaths: ['parameters.radioStyle', 'parameters.speakerCount', 'parameters.hasHandle'],
      message: 'O rádio catedral ("vintage-cathedral") tem um único alto-falante central e não utiliza alça superior.',
      hint: 'Defina speakerCount = 1 e desative hasHandle, ou troque para "Transistor Portable" / "Stereo Boombox".',
    });
  }

  if (
    radioStyle === 'transistor-portable' &&
    (width > RADIO_MAX_PORTABLE_WIDTH_METERS || depth > RADIO_MAX_PORTABLE_DEPTH_METERS)
  ) {
    diagnostics.push({
      code: 'RADIO_PORTABLE_TOO_LARGE',
      severity: 'error',
      path: width > RADIO_MAX_PORTABLE_WIDTH_METERS ? 'parameters.widthMeters' : 'parameters.depthMeters',
      relatedPaths: ['parameters.radioStyle', 'parameters.widthMeters', 'parameters.depthMeters'],
      message: `O transistor portátil tem largura máxima de ${RADIO_MAX_PORTABLE_WIDTH_METERS.toFixed(2)} m e profundidade máxima de ${RADIO_MAX_PORTABLE_DEPTH_METERS.toFixed(2)} m.`,
      hint: 'Reduza largura (<= 0,36 m) e profundidade (<= 0,14 m), ou alterne para "Stereo Boombox".',
    });
  }

  if (
    radioStyle === 'midcentury-tabletop' &&
    (p.hasHandle === true || width < RADIO_MIN_MIDCENTURY_WIDTH_METERS)
  ) {
    diagnostics.push({
      code: 'RADIO_MIDCENTURY_CONSTRAINTS',
      severity: 'error',
      path: p.hasHandle === true ? 'parameters.hasHandle' : 'parameters.widthMeters',
      relatedPaths: ['parameters.radioStyle', 'parameters.widthMeters', 'parameters.hasHandle'],
      message: `O rádio de mesa Mid-Century exige largura mínima de ${RADIO_MIN_MIDCENTURY_WIDTH_METERS.toFixed(2)} m e não utiliza alça superior de transporte.`,
      hint: 'Ajuste a largura para >= 0,34 m e desative "Carrying Handle".',
    });
  }

  if (
    radioStyle === 'shortwave-receiver' &&
    (speakerCount !== 1 || p.hasHandle === true || depth < RADIO_MIN_SHORTWAVE_DEPTH_METERS)
  ) {
    diagnostics.push({
      code: 'RADIO_SHORTWAVE_CONSTRAINTS',
      severity: 'error',
      path:
        p.hasHandle === true
          ? 'parameters.hasHandle'
          : speakerCount !== 1
            ? 'parameters.speakerCount'
            : 'parameters.depthMeters',
      relatedPaths: ['parameters.radioStyle', 'parameters.speakerCount', 'parameters.depthMeters'],
      message: `O receptor de ondas curtas ("shortwave-receiver") usa 1 alto-falante, profundidade >= ${RADIO_MIN_SHORTWAVE_DEPTH_METERS.toFixed(2)} m e alças frontais integradas em vez de alça superior.`,
      hint: 'Defina speakerCount = 1, depthMeters >= 0,14 m e desative "Carrying Handle".',
    });
  }

  if (radioStyle === 'vintage-cathedral' && p.hasEqualizer === true) {
    diagnostics.push({
      code: 'RADIO_EQUALIZER_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.hasEqualizer',
      relatedPaths: ['parameters.radioStyle'],
      message: 'Rádios catedral da década de 1930 ("vintage-cathedral") não possuem equalizador gráfico deslizante.',
      hint: 'Desative "Graphic Equalizer Bank" ou troque para "Stereo Boombox (1980s)" / "Shortwave Receiver".',
    });
  }

  return diagnostics;
}

export interface RadioPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<RadioParameters>;
}

export const RADIO_PRESETS: readonly RadioPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Rádio de mesa catedral em nogueira neutra com tela acústica bege, mostrador aceso e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'radio-base-neutral-01',
    parameters: {
      radioStyle: 'vintage-cathedral',
      speakerCount: 1,
      widthMeters: 0.34,
      heightMeters: 0.28,
      depthMeters: 0.16,
      hasHandle: false,
      hasAntenna: false,
      grilleStyle: 'cloth-frame',
      isDialLit: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#5a3822',
      grilleMaterial: 'fabric-woven',
      grilleColor: '#bfa67a',
      accentMaterial: 'metal-chrome',
      accentColor: '#c8d0d8',
      roughness: 0.44,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'cathedral-tube-1938',
    name: 'Rádio Catedral Madeira 1938',
    description: '1938 arched mahogany tube radio with vertical wooden grille ribs and warm illuminated dial.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'radio-cathedral-1938-02',
    parameters: {
      radioStyle: 'vintage-cathedral',
      speakerCount: 1,
      widthMeters: 0.36,
      heightMeters: 0.34,
      depthMeters: 0.18,
      hasHandle: false,
      hasAntenna: false,
      grilleStyle: 'sunburst',
      isDialLit: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#4f2c19',
      grilleMaterial: 'fabric-woven',
      grilleColor: '#b89a68',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#b88f44',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.14,
    },
  },
  {
    id: 'retro-transistor-60s',
    name: 'Transistor Portátil Anos 60',
    description: '60s coral-red pocket transistor radio with chrome bail handle and extended whip antenna.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'radio-transistor-60s-03',
    parameters: {
      radioStyle: 'transistor-portable',
      speakerCount: 1,
      widthMeters: 0.24,
      heightMeters: 0.18,
      depthMeters: 0.08,
      hasHandle: true,
      hasAntenna: true,
      antennaLengthMeters: 0.28,
      grilleStyle: 'perforated',
      hasEqualizer: true,
      isDialLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#c74828',
      grilleMaterial: 'metal-steel',
      grilleColor: '#cfd5dd',
      accentMaterial: 'metal-chrome',
      accentColor: '#d9dfe6',
      roughness: 0.32,
      finish: 'gloss',
      wearRatio: 0.06,
    },
  },
  {
    id: 'street-boombox-80s',
    name: 'Boombox Estéreo Anos 80',
    description: 'Wide silver 80s street ghettoblaster with twin woofers, center tape deck, chrome handle, and antenna.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'radio-boombox-80s-04',
    parameters: {
      radioStyle: 'boombox',
      speakerCount: 2,
      widthMeters: 0.56,
      heightMeters: 0.3,
      depthMeters: 0.15,
      hasHandle: true,
      hasAntenna: true,
      antennaLengthMeters: 0.36,
      grilleStyle: 'perforated',
      hasEqualizer: true,
      isDialLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#aeb6c0',
      grilleMaterial: 'metal-iron',
      grilleColor: '#21262e',
      accentMaterial: 'metal-chrome',
      accentColor: '#dce2e8',
      roughness: 0.36,
      finish: 'satin',
      wearRatio: 0.1,
    },
  },
  {
    id: 'kitchen-wooden-fm',
    name: 'Rádio FM Madeira Bancada',
    description: 'Clean Scandinavian oak tabletop AM/FM stereo receiver with woven gray acoustic cloth.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'radio-kitchen-fm-05',
    parameters: {
      radioStyle: 'transistor-portable',
      speakerCount: 2,
      widthMeters: 0.34,
      heightMeters: 0.2,
      depthMeters: 0.12,
      hasHandle: false,
      hasAntenna: true,
      antennaLengthMeters: 0.22,
      grilleStyle: 'cloth-frame',
      isDialLit: true,
      bodyMaterial: 'wood-light',
      bodyColor: '#b99364',
      grilleMaterial: 'fabric-woven',
      grilleColor: '#545b64',
      accentMaterial: 'metal-steel',
      accentColor: '#b6bec8',
      roughness: 0.48,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
  {
    id: 'field-shortwave-scanner',
    name: 'Receptor Ondas Curtas',
    description: 'Matte tactical olive/black shortwave field receiver with heavy protective carry handle and long whip.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'radio-shortwave-06',
    parameters: {
      radioStyle: 'transistor-portable',
      speakerCount: 1,
      widthMeters: 0.3,
      heightMeters: 0.22,
      depthMeters: 0.11,
      hasHandle: true,
      hasAntenna: true,
      antennaLengthMeters: 0.42,
      grilleStyle: 'slatted',
      isDialLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#2c333b',
      grilleMaterial: 'metal-iron',
      grilleColor: '#1a1e24',
      accentMaterial: 'metal-steel',
      accentColor: '#8d97a4',
      roughness: 0.46,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
  {
    id: 'atompunk-transistor-sonic',
    name: 'Transistor Sônico Atompunk',
    description: 'Rádio portátil Space-Age em esmalte creme, tecido laranja, friso cromado e luzes de sintonia âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'radio-atompunk-07',
    parameters: {
      radioStyle: 'transistor-portable',
      speakerCount: 1,
      widthMeters: 0.28,
      heightMeters: 0.2,
      depthMeters: 0.1,
      hasHandle: true,
      hasAntenna: true,
      antennaLengthMeters: 0.28,
      grilleStyle: 'slatted',
      isDialLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      grilleMaterial: 'fabric-woven',
      grilleColor: '#c94d1c',
      accentMaterial: 'metal-chrome',
      accentColor: '#ccd3da',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-aether-receiver',
    name: 'Receptor Etérico Steampunk',
    description: 'Receptor vitoriano em mogno e latão com válvula de Edison, manômetro de frequência e engrenagens.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'radio-steampunk-08',
    parameters: {
      radioStyle: 'vintage-cathedral',
      speakerCount: 1,
      widthMeters: 0.36,
      heightMeters: 0.32,
      depthMeters: 0.18,
      hasHandle: false,
      hasAntenna: true,
      antennaLengthMeters: 0.26,
      grilleStyle: 'sunburst',
      isDialLit: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#522c19',
      grilleMaterial: 'fantasy-ornate',
      grilleColor: '#c49844',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.2,
    },
  },
  {
    id: 'midcentury-walnut-stereo',
    name: 'Rádio Mid-Century Nogueira Anos 60',
    description: '1950s walnut tabletop cabinet elevated on splayed brass-tipped legs with asymmetric speaker grille, slide-rule tuning glass, and concentric dials.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'radio-midcentury-09',
    parameters: {
      radioStyle: 'midcentury-tabletop',
      speakerCount: 1,
      widthMeters: 0.46,
      heightMeters: 0.24,
      depthMeters: 0.16,
      hasHandle: false,
      hasAntenna: false,
      grilleStyle: 'slatted',
      isDialLit: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#663c22',
      grilleMaterial: 'fabric-woven',
      grilleColor: '#cbb791',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c89e48',
      roughness: 0.38,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
  {
    id: 'shortwave-field-transceiver',
    name: 'Transceptor Militar Ondas Curtas',
    description: 'Rugged shortwave communications receiver featuring twin U-shaped front rack guard bars, weighted flywheel tuning dial, dual meters, and toggle switches.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'radio-shortwave-rack-10',
    parameters: {
      radioStyle: 'shortwave-receiver',
      speakerCount: 1,
      widthMeters: 0.38,
      heightMeters: 0.24,
      depthMeters: 0.2,
      hasHandle: false,
      hasAntenna: true,
      antennaLengthMeters: 0.42,
      grilleStyle: 'perforated',
      isDialLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#2d3530',
      grilleMaterial: 'metal-iron',
      grilleColor: '#1b201e',
      accentMaterial: 'metal-steel',
      accentColor: '#9aa4b0',
      roughness: 0.48,
      finish: 'matte',
      wearRatio: 0.16,
    },
  },
] as const;

export function createDefaultRadioRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<RadioParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: RADIO_GENERATOR_ID,
    generatorVersion: RADIO_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...RADIO_DEFAULT_PARAMETERS },
  });
}
