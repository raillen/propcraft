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

export const TABLET_GENERATOR_ID = 'electronics.tablet';
export const TABLET_GENERATOR_VERSION = 1;

export type TabletStyle =
  | 'pro-slim'
  | 'e-reader'
  | 'drawing-display'
  | 'rugged-field'
  | 'vintage-slate';

export type TabletStandStyle = 'folio-easel' | 'desk-cradle' | 'kickstand' | 'flat';
export type TabletOrientation = 'landscape' | 'portrait';
export type TabletScreenState =
  | 'off'
  | 'broadcast-bars'
  | 'generic-ui'
  | 'phosphor-amber'
  | 'solid-color';

export const TABLET_MAX_SLIM_THICKNESS_METERS = 0.011;
export const TABLET_MAX_EREADER_DIAGONAL_INCHES = 9;
export const TABLET_MIN_DRAWING_DIAGONAL_INCHES = 10;
export const TABLET_MIN_HEAVY_THICKNESS_METERS = 0.013;

export interface TabletParameters extends ParameterRecord {
  readonly tabletStyle: TabletStyle;
  readonly standStyle: TabletStandStyle;
  readonly orientation: TabletOrientation;
  readonly diagonalInches: number;
  readonly thicknessMeters: number;
  readonly tiltAngleDegrees: number;
  readonly hasStylus: boolean;
  readonly hasKeyboardCover: boolean;
  readonly screenState: TabletScreenState;
  readonly screenColor: string;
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

export function computeTabletDimensions(
  tabletStyle: TabletStyle,
  diagonalInches: number,
  orientation: TabletOrientation,
): {
  readonly screenWidthMeters: number;
  readonly screenHeightMeters: number;
  readonly leftBezelMeters: number;
  readonly rightBezelMeters: number;
  readonly topBezelMeters: number;
  readonly bottomBezelMeters: number;
  readonly outerWidthMeters: number;
  readonly outerHeightMeters: number;
} {
  const diagMeters = diagonalInches * 0.0254;
  // E-reader / vintage-slate use 4:3; modern tablets & drawing displays use 16:10
  const baseWRatio = tabletStyle === 'e-reader' || tabletStyle === 'vintage-slate' ? 4 : 16;
  const baseHRatio = tabletStyle === 'e-reader' || tabletStyle === 'vintage-slate' ? 3 : 10;
  const wRatio = orientation === 'landscape' ? baseWRatio : baseHRatio;
  const hRatio = orientation === 'landscape' ? baseHRatio : baseWRatio;
  const hyp = Math.hypot(wRatio, hRatio);
  const screenW = diagMeters * (wRatio / hyp);
  const screenH = diagMeters * (hRatio / hyp);

  let leftBezel = 0.009;
  let rightBezel = 0.009;
  let topBezel = 0.009;
  let bottomBezel = 0.009;

  if (tabletStyle === 'e-reader') {
    leftBezel = 0.024; // wide asymmetrical thumb grip with page buttons
    rightBezel = 0.01;
    topBezel = 0.011;
    bottomBezel = 0.013;
  } else if (tabletStyle === 'drawing-display') {
    leftBezel = 0.036; // express shortcut key rail + dial
    rightBezel = 0.012;
    topBezel = 0.012;
    bottomBezel = 0.012;
  } else if (tabletStyle === 'rugged-field') {
    leftBezel = 0.016;
    rightBezel = 0.016;
    topBezel = 0.016;
    bottomBezel = 0.018;
  } else if (tabletStyle === 'vintage-slate') {
    leftBezel = 0.015;
    rightBezel = 0.015;
    topBezel = 0.018;
    bottomBezel = 0.026;
  }

  return {
    screenWidthMeters: screenW,
    screenHeightMeters: screenH,
    leftBezelMeters: leftBezel,
    rightBezelMeters: rightBezel,
    topBezelMeters: topBezel,
    bottomBezelMeters: bottomBezel,
    outerWidthMeters: screenW + leftBezel + rightBezel,
    outerHeightMeters: screenH + topBezel + bottomBezel,
  };
}

const BODY_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Anodized Aluminum', weight: 3.2 },
  { value: 'metal-iron', label: 'Dark Alloy Chassis', weight: 2.4 },
  { value: 'plastic-molded', label: 'Matte ABS Polymer', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Silver Metal', weight: 1.0 },
  { value: 'wood-dark', label: 'Mahogany Frame', weight: 0.5 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Matte Alloy / Bumper', weight: 2.8 },
  { value: 'plastic-molded', label: 'Folio Polymer / Sleeve', weight: 2.4 },
  { value: 'fabric-woven', label: 'Woven Folio Fabric', weight: 1.8 },
  { value: 'metal-steel', label: 'Brushed Steel Stand', weight: 1.6 },
  { value: 'metal-chrome', label: 'Chrome Stand & Trim', weight: 1.0 },
  { value: 'fantasy-ornate', label: 'Aged Brass Trim', weight: 0.9 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.4 },
  { value: 'gloss', label: 'Gloss', weight: 1.2 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const TABLET_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'tabletStyle',
    type: 'enum',
    label: 'Tablet Architecture',
    description:
      'Slate chassis type: slim pro tablet, asymmetrical grip e-reader, artist pen display with shortcut keys, armored rugged field slate, or chunky 2000s slate.',
    defaultValue: 'pro-slim',
    choices: [
      { value: 'pro-slim', label: 'Slim Pro Slate', weight: 3.2 },
      { value: 'e-reader', label: 'Compact E-Reader', weight: 2.0 },
      { value: 'drawing-display', label: 'Drawing Pen Display', weight: 2.0 },
      { value: 'rugged-field', label: 'Rugged Field Slate', weight: 1.6 },
      { value: 'vintage-slate', label: 'Vintage 2000s Slate', weight: 1.4 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'standStyle',
    type: 'enum',
    label: 'Support / Stand',
    description: 'Triangular origami folio easel, weighted desk cradle, rear kickstand, or flat.',
    defaultValue: 'folio-easel',
    choices: [
      { value: 'folio-easel', label: 'Origami Folio Easel', weight: 3.0 },
      { value: 'desk-cradle', label: 'Weighted Desk Cradle', weight: 2.0 },
      { value: 'kickstand', label: 'Rear Kickstand', weight: 1.8 },
      { value: 'flat', label: 'Flat on Desk', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'orientation',
    type: 'enum',
    label: 'Screen Orientation',
    description: 'Horizontal landscape or vertical portrait orientation.',
    defaultValue: 'landscape',
    choices: [
      { value: 'landscape', label: 'Landscape', weight: 3.0 },
      { value: 'portrait', label: 'Portrait', weight: 2.2 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'diagonalInches',
    type: 'int',
    label: 'Screen Diagonal',
    description: 'Active display diagonal in inches (6"–14").',
    unit: 'in',
    min: 6,
    max: 14,
    step: 1,
    defaultValue: 11,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['tabletStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'thicknessMeters',
    type: 'float',
    label: 'Chassis Thickness',
    description: 'Thickness of the main slate enclosure.',
    unit: 'm',
    min: 0.006,
    max: 0.022,
    step: 0.001,
    defaultValue: 0.007,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['tabletStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'tiltAngleDegrees',
    type: 'int',
    label: 'Stand Tilt Angle',
    description: 'Elevation angle from desk surface (45 deg drawing tilt to 80 deg upright).',
    unit: 'deg',
    min: 45,
    max: 80,
    step: 5,
    defaultValue: 65,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => p['standStyle'] !== 'flat',
    dependencies: ['standStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'hasStylus',
    type: 'bool',
    label: 'Docked Active Stylus',
    description: 'Mounts a tapered magnetic stylus pen along the upper or side rail.',
    defaultValue: true,
    trueWeight: 0.78,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasKeyboardCover',
    type: 'bool',
    label: 'Detachable Keyboard Cover',
    description: 'Extends a slim magnetic keyboard deck with scissor key matrix and wide glass trackpad flush in front of the tilted tablet.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['orientation'] === 'landscape' &&
      (p['standStyle'] === 'folio-easel' || p['standStyle'] === 'kickstand') &&
      p['tabletStyle'] !== 'e-reader',
    dependencies: ['orientation', 'standStyle', 'tabletStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'screenState',
    type: 'enum',
    label: 'Display State',
    description: 'Procedural emissive display state.',
    defaultValue: 'generic-ui',
    choices: [
      { value: 'off', label: 'Powered Off', weight: 1.5 },
      { value: 'generic-ui', label: 'Canvas / Tablet UI', weight: 3.2 },
      { value: 'broadcast-bars', label: 'Calibration Bars', weight: 1.4 },
      { value: 'phosphor-amber', label: 'Warm E-Ink / Amber', weight: 1.8 },
      { value: 'solid-color', label: 'Solid Color', weight: 0.8 },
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
    description: 'Screen tint when powered off or using solid glow.',
    defaultValue: '#1a2838',
    palette: ['#1a2838', '#10141a', '#d8d2c3', '#26445e', '#d48b34'],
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
    description: 'Primary material for back shell and frame.',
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
    label: 'Chassis Color',
    description: 'Base albedo tint for the tablet chassis.',
    defaultValue: '#646e7a',
    palette: ['#646e7a', '#c9d0d8', '#21262e', '#d9d4c7', '#434b42', '#522c19'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Folio, Stylus & Bumper Material',
    description: 'Material for cover easel, bumpers, express dial, and pen.',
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
    label: 'Folio & Trim Color',
    description: 'Base tint for stand, stylus, and grip accents.',
    defaultValue: '#222730',
    palette: ['#222730', '#4f5a68', '#98432b', '#1b5e55', '#c49844'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global roughness of shell and stand.',
    min: 0.14,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.26,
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
    description: 'Corner anodizing wear and folio patina.',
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

export const TABLET_DEFAULT_PARAMETERS: TabletParameters = {
  tabletStyle: 'pro-slim',
  standStyle: 'folio-easel',
  orientation: 'landscape',
  diagonalInches: 11,
  thicknessMeters: 0.007,
  tiltAngleDegrees: 65,
  hasStylus: true,
  hasKeyboardCover: false,
  screenState: 'generic-ui',
  screenColor: '#1a2838',
  bodyMaterial: 'metal-steel',
  bodyColor: '#646e7a',
  accentMaterial: 'metal-iron',
  accentColor: '#222730',
  roughness: 0.26,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateTabletSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<TabletParameters>;
  const tabletStyle: TabletStyle = p.tabletStyle ?? 'pro-slim';
  const diagonalInches = readNumber(p.diagonalInches, TABLET_DEFAULT_PARAMETERS.diagonalInches);
  const thicknessMeters = readNumber(p.thicknessMeters, TABLET_DEFAULT_PARAMETERS.thicknessMeters);

  if (
    (tabletStyle === 'pro-slim' || tabletStyle === 'e-reader') &&
    thicknessMeters > TABLET_MAX_SLIM_THICKNESS_METERS
  ) {
    diagnostics.push({
      code: 'TABLET_PRO_TOO_THICK',
      severity: 'error',
      path: 'parameters.thicknessMeters',
      relatedPaths: ['parameters.tabletStyle'],
      message: `O modelo "${tabletStyle}" exige espessura máxima de ${TABLET_MAX_SLIM_THICKNESS_METERS.toFixed(3)} m (atual ${thicknessMeters.toFixed(3)} m).`,
      hint: 'Reduza a espessura para <= 0,011 m ou troque para "Rugged Field Slate" / "Vintage 2000s Slate".',
    });
  }

  if (tabletStyle === 'e-reader' && diagonalInches > TABLET_MAX_EREADER_DIAGONAL_INCHES) {
    diagnostics.push({
      code: 'TABLET_EREADER_TOO_LARGE',
      severity: 'error',
      path: 'parameters.diagonalInches',
      relatedPaths: ['parameters.tabletStyle'],
      message: `Leitores digitais ("e-reader") possuem porte compacto de até ${TABLET_MAX_EREADER_DIAGONAL_INCHES}" (atual ${diagonalInches}").`,
      hint: 'Reduza a diagonal para <= 9" ou selecione "Slim Pro Slate".',
    });
  }

  if (tabletStyle === 'drawing-display' && diagonalInches < TABLET_MIN_DRAWING_DIAGONAL_INCHES) {
    diagnostics.push({
      code: 'TABLET_DRAWING_TOO_SMALL',
      severity: 'error',
      path: 'parameters.diagonalInches',
      relatedPaths: ['parameters.tabletStyle'],
      message: `Mesas digitalizadoras ("drawing-display") exigem diagonal mínima de ${TABLET_MIN_DRAWING_DIAGONAL_INCHES}" (atual ${diagonalInches}").`,
      hint: 'Aumente a diagonal para pelo menos 10" ou alterne para "Slim Pro Slate".',
    });
  }

  if (
    (tabletStyle === 'rugged-field' || tabletStyle === 'vintage-slate') &&
    thicknessMeters < TABLET_MIN_HEAVY_THICKNESS_METERS
  ) {
    diagnostics.push({
      code: 'TABLET_HEAVY_TOO_THIN',
      severity: 'error',
      path: 'parameters.thicknessMeters',
      relatedPaths: ['parameters.tabletStyle'],
      message: `O chassi reforçado "${tabletStyle}" exige espessura mínima de ${TABLET_MIN_HEAVY_THICKNESS_METERS.toFixed(3)} m (atual ${thicknessMeters.toFixed(3)} m).`,
      hint: 'Aumente a espessura para >= 0,013 m ou troque para "Slim Pro Slate".',
    });
  }

  const standStyle: TabletStandStyle = p.standStyle ?? 'folio-easel';
  const orientation: TabletOrientation = p.orientation ?? 'landscape';

  if (
    p.hasKeyboardCover === true &&
    (orientation !== 'landscape' ||
      (standStyle !== 'folio-easel' && standStyle !== 'kickstand') ||
      tabletStyle === 'e-reader')
  ) {
    diagnostics.push({
      code: 'TABLET_KEYBOARD_COVER_CONSTRAINTS',
      severity: 'error',
      path: 'parameters.hasKeyboardCover',
      relatedPaths: [
        'parameters.hasKeyboardCover',
        'parameters.orientation',
        'parameters.standStyle',
        'parameters.tabletStyle',
      ],
      message:
        'A capa com teclado magnético requer orientação paisagem ("landscape"), apoio tipo folio/kickstand e chassi não E-Reader.',
      hint: 'Use orientação Landscape com apoio Folio Easel ou Kickstand (fora do modo E-Reader), ou desative a capa teclado.',
    });
  }

  return diagnostics;
}

export interface TabletPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<TabletParameters>;
}

export const TABLET_PRESETS: readonly TabletPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Tablet anodizado neutro de 11" em capa dobrada folio com caneta magnética e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'tablet-base-neutral-01',
    parameters: {
      tabletStyle: 'pro-slim',
      standStyle: 'folio-easel',
      orientation: 'landscape',
      diagonalInches: 11,
      thicknessMeters: 0.007,
      tiltAngleDegrees: 65,
      hasStylus: true,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#646e7a',
      accentMaterial: 'metal-iron',
      accentColor: '#222730',
      roughness: 0.26,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'pro-studio-12',
    name: 'Tablet Pro Estúdio 12"',
    description:
      '12-inch slim anodized slate resting in woven origami folio easel with magnetically docked stylus.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'tablet-pro-studio-02',
    parameters: {
      tabletStyle: 'pro-slim',
      standStyle: 'folio-easel',
      orientation: 'landscape',
      diagonalInches: 12,
      thicknessMeters: 0.007,
      tiltAngleDegrees: 70,
      hasStylus: true,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#c2cad3',
      accentMaterial: 'fabric-woven',
      accentColor: '#2b3948',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'ereader-paper-7',
    name: 'Leitor Digital E-Ink 7"',
    description:
      '7-inch portrait compact e-reader with asymmetric grip bezel, physical page-turn buttons, and warm paper glow.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'tablet-ereader-03',
    parameters: {
      tabletStyle: 'e-reader',
      standStyle: 'flat',
      orientation: 'portrait',
      diagonalInches: 7,
      thicknessMeters: 0.008,
      hasStylus: false,
      screenState: 'phosphor-amber',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#282d35',
      accentMaterial: 'plastic-molded',
      accentColor: '#1b5e55',
      roughness: 0.44,
      finish: 'matte',
      wearRatio: 0.05,
    },
  },
  {
    id: 'drawing-pen-display-13',
    name: 'Display Criativo 13" com Caneta',
    description:
      '13-inch artist pen display reclined at 50 deg with express shortcut key bar, rotary dial, and docked pen.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'tablet-drawing-13-04',
    parameters: {
      tabletStyle: 'drawing-display',
      standStyle: 'desk-cradle',
      orientation: 'landscape',
      diagonalInches: 13,
      thicknessMeters: 0.014,
      tiltAngleDegrees: 50,
      hasStylus: true,
      screenState: 'broadcast-bars',
      bodyMaterial: 'metal-iron',
      bodyColor: '#242931',
      accentMaterial: 'metal-steel',
      accentColor: '#76808d',
      roughness: 0.3,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'rugged-survey-10',
    name: 'Tablet Blindado de Campo 10"',
    description:
      '10-inch armored survey tablet propped on integrated kickstand with corner bumpers and tactical display.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'tablet-rugged-10-05',
    parameters: {
      tabletStyle: 'rugged-field',
      standStyle: 'kickstand',
      orientation: 'landscape',
      diagonalInches: 10,
      thicknessMeters: 0.019,
      tiltAngleDegrees: 65,
      hasStylus: true,
      screenState: 'phosphor-amber',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#444b42',
      accentMaterial: 'metal-iron',
      accentColor: '#1f2326',
      roughness: 0.54,
      finish: 'matte',
      wearRatio: 0.2,
    },
  },
  {
    id: 'vintage-slate-2003',
    name: 'Slate Clássico 2003',
    description:
      'Thick early-2000s 4:3 tablet PC resting in weighted brushed aluminum cradle with front directional nav buttons.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'tablet-vintage-06',
    parameters: {
      tabletStyle: 'vintage-slate',
      standStyle: 'desk-cradle',
      orientation: 'portrait',
      diagonalInches: 11,
      thicknessMeters: 0.018,
      tiltAngleDegrees: 70,
      hasStylus: true,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#c9c2b2',
      accentMaterial: 'metal-steel',
      accentColor: '#4e5661',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.14,
    },
  },
  {
    id: 'atompunk-databook',
    name: 'Prancheta Orbital Atompunk',
    description:
      'Prancheta cósmica Space-Age em creme acetinado sobre pedestal cromado com friso contínuo e indicadores âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'tablet-atompunk-07',
    parameters: {
      tabletStyle: 'vintage-slate',
      standStyle: 'desk-cradle',
      orientation: 'landscape',
      diagonalInches: 11,
      thicknessMeters: 0.016,
      tiltAngleDegrees: 65,
      hasStylus: false,
      screenState: 'off',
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
    id: 'steampunk-cartography-slate',
    name: 'Prancheta de Cartografia Steampunk',
    description:
      'Mesa de cartografia vitoriana em mogno e latão com cantoneiras rebitadas, engrenagem lateral e manômetro.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'tablet-steampunk-08',
    parameters: {
      tabletStyle: 'drawing-display',
      standStyle: 'desk-cradle',
      orientation: 'landscape',
      diagonalInches: 12,
      thicknessMeters: 0.018,
      tiltAngleDegrees: 60,
      hasStylus: true,
      screenState: 'off',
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
    id: 'pro-keyboard-workstation',
    name: 'Workstation Pro com Capa Teclado',
    description: '12-inch aluminum pro slate docked in an articulated magnetic folio keyboard cover with scissor keys, glass trackpad, and top-mounted stylus.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'tablet-pro-keyboard-09',
    parameters: {
      tabletStyle: 'pro-slim',
      standStyle: 'folio-easel',
      orientation: 'landscape',
      diagonalInches: 12,
      thicknessMeters: 0.007,
      tiltAngleDegrees: 70,
      hasStylus: true,
      hasKeyboardCover: true,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-iron',
      bodyColor: '#2d333d',
      accentMaterial: 'fabric-woven',
      accentColor: '#1e242d',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'artist-easel-14-studio',
    name: 'Mesa Digitalizadora Estúdio 14"',
    description: 'Flagship 14-inch artist pen display reclined at 50 deg on a brushed alloy cradle with express dial, shortcut bar, and stylus.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'tablet-artist-14-10',
    parameters: {
      tabletStyle: 'drawing-display',
      standStyle: 'desk-cradle',
      orientation: 'landscape',
      diagonalInches: 14,
      thicknessMeters: 0.015,
      tiltAngleDegrees: 50,
      hasStylus: true,
      hasKeyboardCover: false,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-iron',
      bodyColor: '#1e242c',
      accentMaterial: 'metal-steel',
      accentColor: '#8d98a6',
      roughness: 0.3,
      finish: 'matte',
      wearRatio: 0.01,
    },
  },
] as const;

export function createDefaultTabletRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<TabletParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: TABLET_GENERATOR_ID,
    generatorVersion: TABLET_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...TABLET_DEFAULT_PARAMETERS },
  });
}
