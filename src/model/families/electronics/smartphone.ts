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

export const SMARTPHONE_GENERATOR_ID = 'electronics.smartphone';
export const SMARTPHONE_GENERATOR_VERSION = 1;

export type SmartphoneStyle =
  | 'modern-slab'
  | 'feature-phone'
  | 'flip-foldable'
  | 'rugged-armor'
  | 'slider-retro';

export type SmartphoneStandStyle = 'charging-dock' | 'kickstand' | 'flat';

export type SmartphoneCameraLayout =
  | 'single-lens'
  | 'dual-vertical'
  | 'triple-matrix'
  | 'visor-bar'
  | 'circular-island';

export type SmartphoneScreenState =
  | 'off'
  | 'broadcast-bars'
  | 'generic-ui'
  | 'phosphor-amber'
  | 'solid-color';

export const SMARTPHONE_MAX_SLIM_THICKNESS_METERS = 0.012;
export const SMARTPHONE_MIN_RETRO_THICKNESS_METERS = 0.012;
export const SMARTPHONE_MAX_FEATURE_SCREEN_INCHES = 4.2;
export const SMARTPHONE_MIN_SMART_SCREEN_INCHES = 5.4;

export interface SmartphoneParameters extends ParameterRecord {
  readonly phoneStyle: SmartphoneStyle;
  readonly standStyle: SmartphoneStandStyle;
  readonly screenInches: number;
  readonly thicknessMeters: number;
  readonly foldAngleDegrees: number;
  readonly cameraLayout: SmartphoneCameraLayout;
  readonly hasSideButtons: boolean;
  readonly hasProtectionCase: boolean;
  readonly hasStylus: boolean;
  readonly hasMagRing: boolean;
  readonly screenState: SmartphoneScreenState;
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

export function computeSmartphoneDimensions(
  phoneStyle: SmartphoneStyle,
  screenInches: number,
): {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly screenWidthMeters: number;
  readonly screenHeightMeters: number;
  readonly sideBezelMeters: number;
  readonly topBezelMeters: number;
  readonly bottomBezelMeters: number;
} {
  const diagMeters = screenInches * 0.0254;
  if (phoneStyle === 'feature-phone') {
    // Compact 4:3 screen sitting inside upper deck above physical 3x4 keypad
    const hyp = Math.hypot(4, 3);
    const screenW = diagMeters * (4 / hyp);
    const screenH = diagMeters * (3 / hyp);
    const sideBezel = 0.008;
    const topBezel = 0.014;
    const bottomBezel = Math.max(0.056, screenH * 1.15);
    return {
      widthMeters: screenW + sideBezel * 2,
      heightMeters: screenH + topBezel + bottomBezel,
      screenWidthMeters: screenW,
      screenHeightMeters: screenH,
      sideBezelMeters: sideBezel,
      topBezelMeters: topBezel,
      bottomBezelMeters: bottomBezel,
    };
  }
  if (phoneStyle === 'slider-retro') {
    const hyp = Math.hypot(9, 16);
    const screenW = diagMeters * (9 / hyp);
    const screenH = diagMeters * (16 / hyp);
    const sideBezel = 0.0055;
    const topBezel = 0.01;
    const bottomBezel = 0.013;
    return {
      widthMeters: screenW + sideBezel * 2,
      heightMeters: screenH + topBezel + bottomBezel,
      screenWidthMeters: screenW,
      screenHeightMeters: screenH,
      sideBezelMeters: sideBezel,
      topBezelMeters: topBezel,
      bottomBezelMeters: bottomBezel,
    };
  }
  if (phoneStyle === 'rugged-armor') {
    const hyp = Math.hypot(9, 19.5);
    const screenW = diagMeters * (9 / hyp);
    const screenH = diagMeters * (19.5 / hyp);
    const sideBezel = 0.0065;
    const topBezel = 0.01;
    const bottomBezel = 0.01;
    return {
      widthMeters: screenW + sideBezel * 2,
      heightMeters: screenH + topBezel + bottomBezel,
      screenWidthMeters: screenW,
      screenHeightMeters: screenH,
      sideBezelMeters: sideBezel,
      topBezelMeters: topBezel,
      bottomBezelMeters: bottomBezel,
    };
  }
  // modern-slab & flip-foldable (narrow 9:20 edge-to-edge display)
  const hyp = Math.hypot(9, 20);
  const screenW = diagMeters * (9 / hyp);
  const screenH = diagMeters * (20 / hyp);
  const sideBezel = 0.003;
  const topBezel = 0.004;
  const bottomBezel = 0.004;
  return {
    widthMeters: screenW + sideBezel * 2,
    heightMeters: screenH + topBezel + bottomBezel,
    screenWidthMeters: screenW,
    screenHeightMeters: screenH,
    sideBezelMeters: sideBezel,
    topBezelMeters: topBezel,
    bottomBezelMeters: bottomBezel,
  };
}

const BODY_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Dark Titanium / Alloy', weight: 3.0 },
  { value: 'metal-steel', label: 'Brushed Aluminum', weight: 2.6 },
  { value: 'plastic-molded', label: 'Polycarbonate Polymer', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Stainless Steel', weight: 1.4 },
  { value: 'metal-painted', label: 'Ceramic Coated Shell', weight: 1.4 },
  { value: 'wood-dark', label: 'Walnut Backplate', weight: 0.5 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Anodized Alloy Frame', weight: 2.8 },
  { value: 'metal-iron', label: 'Matte Gunmetal', weight: 2.4 },
  { value: 'metal-chrome', label: 'Chrome Camera Bezel', weight: 1.8 },
  { value: 'plastic-molded', label: 'TPU Grip Polymer', weight: 1.6 },
  { value: 'fantasy-ornate', label: 'Aged Brass Trim', weight: 1.0 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.8 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const SMARTPHONE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'phoneStyle',
    type: 'enum',
    label: 'Phone Architecture',
    description:
      'Form factor: slim modern flagship slab, retro numeric-keypad feature phone, hinged flip foldable, armored rugged handset, or sliding communicator.',
    defaultValue: 'modern-slab',
    choices: [
      { value: 'modern-slab', label: 'Modern Slab', weight: 3.4 },
      { value: 'feature-phone', label: 'Classic Feature Phone', weight: 1.8 },
      { value: 'flip-foldable', label: 'Flip Foldable', weight: 2.0 },
      { value: 'rugged-armor', label: 'Rugged Armor', weight: 1.8 },
      { value: 'slider-retro', label: 'Slider Communicator', weight: 1.5 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'standStyle',
    type: 'enum',
    label: 'Display Stand Pose',
    description:
      'Resting mount: upright wireless charging dock, angled rear kickstand prop, or horizontal flat rest.',
    defaultValue: 'charging-dock',
    choices: [
      { value: 'charging-dock', label: 'Charging Dock', weight: 3.0 },
      { value: 'kickstand', label: 'Rear Kickstand', weight: 1.8 },
      { value: 'flat', label: 'Flat on Desk', weight: 2.2 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['phoneStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'screenInches',
    type: 'float',
    label: 'Screen Diagonal',
    description: 'Active display diagonal in inches (3.0"–7.2").',
    unit: 'in',
    min: 3.0,
    max: 7.2,
    step: 0.1,
    defaultValue: 6.4,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['phoneStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'thicknessMeters',
    type: 'float',
    label: 'Chassis Thickness',
    description: 'Main handset thickness excluding camera bump.',
    unit: 'm',
    min: 0.007,
    max: 0.024,
    step: 0.001,
    defaultValue: 0.009,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['phoneStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'foldAngleDegrees',
    type: 'int',
    label: 'Clamshell Fold Angle',
    description: 'Hinge opening angle for flip-foldable devices (45 deg half-open to 180 deg flat).',
    unit: 'deg',
    min: 45,
    max: 180,
    step: 5,
    defaultValue: 125,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => p['phoneStyle'] === 'flip-foldable',
    dependencies: ['phoneStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'cameraLayout',
    type: 'enum',
    label: 'Rear Camera Module',
    description: 'Camera plateau configuration on the rear shell.',
    defaultValue: 'triple-matrix',
    choices: [
      { value: 'single-lens', label: 'Single Lens', weight: 1.6 },
      { value: 'dual-vertical', label: 'Dual Vertical Island', weight: 2.4 },
      { value: 'triple-matrix', label: 'Triple Pro Matrix', weight: 2.8 },
      { value: 'visor-bar', label: 'Full-Width Visor Bar', weight: 1.8 },
      { value: 'circular-island', label: 'Centered Circular Island', weight: 2.0 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['phoneStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasSideButtons',
    type: 'bool',
    label: 'Physical Side Buttons',
    description: 'Adds tactile volume rocker, power key, and action switch along the rails.',
    defaultValue: true,
    trueWeight: 0.9,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasProtectionCase',
    type: 'bool',
    label: 'Protective Bumper Case',
    description: 'Wraps a raised grip bumper sleeve around the outer frame.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasStylus',
    type: 'bool',
    label: 'Integrated Stylus Pen',
    description: 'Extends a precision titanium stylus partly docked along the handset silo.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['phoneStyle'] === 'modern-slab' || p['phoneStyle'] === 'rugged-armor',
    dependencies: ['phoneStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasMagRing',
    type: 'bool',
    label: 'Magnetic Charging Coil Ring',
    description: 'Embosses a flush Qi2/MagSafe alignment ring on the rear glass backplate.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['phoneStyle'] === 'modern-slab',
    dependencies: ['phoneStyle'],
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
      { value: 'generic-ui', label: 'Mobile OS UI', weight: 3.4 },
      { value: 'broadcast-bars', label: 'Calibration Bars', weight: 1.4 },
      { value: 'phosphor-amber', label: 'Amber Diagnostic', weight: 1.4 },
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
    description: 'Base screen color when powered off or solid glow.',
    defaultValue: '#1b293b',
    palette: ['#1b293b', '#10141a', '#26445e', '#d48b34', '#264b3c'],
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
    description: 'Primary rear shell and chassis body material.',
    defaultValue: 'metal-iron',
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
    description: 'Base albedo tint for the handset body.',
    defaultValue: '#2c323d',
    palette: ['#2c323d', '#c8cfd8', '#223b54', '#d8cfbf', '#3a4a3a', '#4f2c1a'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Trim, Dock & Case Material',
    description: 'Material for camera rings, rails, charging stand, and buttons.',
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
    label: 'Trim & Stand Color',
    description: 'Base tint for metallic rails, lens rings, and stand.',
    defaultValue: '#8f99a6',
    palette: ['#8f99a6', '#21262e', '#d3d8df', '#ca4b16', '#c49844'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global roughness of shell and frame.',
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
    description: 'Global finish sheen.',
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
    description: 'Rail patina and bumper wear.',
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

export const SMARTPHONE_DEFAULT_PARAMETERS: SmartphoneParameters = {
  phoneStyle: 'modern-slab',
  standStyle: 'charging-dock',
  screenInches: 6.4,
  thicknessMeters: 0.009,
  foldAngleDegrees: 125,
  cameraLayout: 'triple-matrix',
  hasSideButtons: true,
  hasProtectionCase: false,
  hasStylus: false,
  hasMagRing: false,
  screenState: 'generic-ui',
  screenColor: '#1b293b',
  bodyMaterial: 'metal-iron',
  bodyColor: '#2c323d',
  accentMaterial: 'metal-steel',
  accentColor: '#8f99a6',
  roughness: 0.24,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateSmartphoneSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<SmartphoneParameters>;
  const phoneStyle: SmartphoneStyle = p.phoneStyle ?? 'modern-slab';
  const standStyle: SmartphoneStandStyle = p.standStyle ?? 'charging-dock';
  const screenInches = readNumber(p.screenInches, SMARTPHONE_DEFAULT_PARAMETERS.screenInches);
  const thicknessMeters = readNumber(
    p.thicknessMeters,
    SMARTPHONE_DEFAULT_PARAMETERS.thicknessMeters,
  );
  const cameraLayout: SmartphoneCameraLayout = p.cameraLayout ?? 'triple-matrix';

  if (phoneStyle === 'flip-foldable' && standStyle === 'charging-dock') {
    diagnostics.push({
      code: 'SMARTPHONE_FLIP_NO_DOCK',
      severity: 'error',
      path: 'parameters.standStyle',
      relatedPaths: ['parameters.phoneStyle'],
      message:
        'Celulares dobráveis ("flip-foldable") se apoiam na própria dobradiça e não utilizam dock vertical ("charging-dock").',
      hint: 'Mude o apoio para "Flat on Desk" ou "Rear Kickstand", ou troque para "Modern Slab".',
    });
  }

  if (phoneStyle === 'modern-slab' && thicknessMeters > SMARTPHONE_MAX_SLIM_THICKNESS_METERS) {
    diagnostics.push({
      code: 'SMARTPHONE_SLIM_TOO_THICK',
      severity: 'error',
      path: 'parameters.thicknessMeters',
      relatedPaths: ['parameters.phoneStyle'],
      message: `O modelo "modern-slab" exige espessura máxima de ${SMARTPHONE_MAX_SLIM_THICKNESS_METERS.toFixed(3)} m (atual ${thicknessMeters.toFixed(3)} m).`,
      hint: 'Reduza a espessura para <= 0,012 m ou selecione "Rugged Armor" / "Classic Feature Phone".',
    });
  }

  if (
    (phoneStyle === 'feature-phone' ||
      phoneStyle === 'rugged-armor' ||
      phoneStyle === 'slider-retro') &&
    thicknessMeters < SMARTPHONE_MIN_RETRO_THICKNESS_METERS
  ) {
    diagnostics.push({
      code: 'SMARTPHONE_RETRO_MIN_THICKNESS',
      severity: 'error',
      path: 'parameters.thicknessMeters',
      relatedPaths: ['parameters.phoneStyle'],
      message: `O modelo "${phoneStyle}" exige espessura mínima de ${SMARTPHONE_MIN_RETRO_THICKNESS_METERS.toFixed(3)} m para abrigar teclado físico ou proteção blindada (atual ${thicknessMeters.toFixed(3)} m).`,
      hint: 'Aumente a espessura para pelo menos 0,012 m ou selecione "Modern Slab".',
    });
  }

  if (
    phoneStyle === 'feature-phone' &&
    cameraLayout !== 'single-lens' &&
    cameraLayout !== 'dual-vertical'
  ) {
    diagnostics.push({
      code: 'SMARTPHONE_CAMERA_LAYOUT_FEATURE',
      severity: 'error',
      path: 'parameters.cameraLayout',
      relatedPaths: ['parameters.phoneStyle'],
      message:
        'Celulares clássicos ("feature-phone") comportam apenas módulo de câmera "single-lens" ou "dual-vertical".',
      hint: 'Altere o módulo de câmera para "Single Lens" ou "Dual Vertical Island".',
    });
  }

  if (phoneStyle === 'feature-phone' && screenInches > SMARTPHONE_MAX_FEATURE_SCREEN_INCHES) {
    diagnostics.push({
      code: 'SMARTPHONE_SCREEN_DIAGONAL_RANGE',
      severity: 'error',
      path: 'parameters.screenInches',
      relatedPaths: ['parameters.phoneStyle'],
      message: `O formato "feature-phone" reserva metade frontal ao teclado físico e limita a tela a no máximo ${SMARTPHONE_MAX_FEATURE_SCREEN_INCHES.toFixed(1)}" (atual ${screenInches.toFixed(1)}").`,
      hint: 'Reduza a diagonal da tela para <= 4,2" ou troque para "Modern Slab".',
    });
  } else if (
    (phoneStyle === 'modern-slab' || phoneStyle === 'flip-foldable') &&
    screenInches < SMARTPHONE_MIN_SMART_SCREEN_INCHES
  ) {
    diagnostics.push({
      code: 'SMARTPHONE_SCREEN_DIAGONAL_RANGE',
      severity: 'error',
      path: 'parameters.screenInches',
      relatedPaths: ['parameters.phoneStyle'],
      message: `Modelos "${phoneStyle}" exigem tela cheia de pelo menos ${SMARTPHONE_MIN_SMART_SCREEN_INCHES.toFixed(1)}" (atual ${screenInches.toFixed(1)}").`,
      hint: 'Aumente a diagonal da tela para >= 5,4" ou alterne para "Classic Feature Phone".',
    });
  }

  if (p.hasStylus === true && phoneStyle !== 'modern-slab' && phoneStyle !== 'rugged-armor') {
    diagnostics.push({
      code: 'SMARTPHONE_STYLUS_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.hasStylus',
      relatedPaths: ['parameters.phoneStyle', 'parameters.hasStylus'],
      message: `O compartimento de caneta stylus integrada é exclusivo de modelos "modern-slab" e "rugged-armor" (atual "${phoneStyle}").`,
      hint: 'Desative a stylus integrada ou selecione "Modern Slab" / "Rugged Armor".',
    });
  }

  if (p.hasMagRing === true && phoneStyle !== 'modern-slab') {
    diagnostics.push({
      code: 'SMARTPHONE_MAGRING_SLAB_ONLY',
      severity: 'error',
      path: 'parameters.hasMagRing',
      relatedPaths: ['parameters.phoneStyle', 'parameters.hasMagRing'],
      message: `O anel magnético traseiro de carregamento sem fio aplica-se apenas ao chassi plano "modern-slab" (atual "${phoneStyle}").`,
      hint: 'Desative o anel magnético ou altere o formato para "Modern Slab".',
    });
  }

  return diagnostics;
}

export interface SmartphonePresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<SmartphoneParameters>;
}

export const SMARTPHONE_PRESETS: readonly SmartphonePresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Smartphone moderno neutro de 6,4" sobre base inclinada de carregamento sem fio e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'smartphone-base-neutral-01',
    parameters: {
      phoneStyle: 'modern-slab',
      standStyle: 'charging-dock',
      screenInches: 6.4,
      thicknessMeters: 0.009,
      cameraLayout: 'triple-matrix',
      hasSideButtons: true,
      hasProtectionCase: false,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-iron',
      bodyColor: '#2c323d',
      accentMaterial: 'metal-steel',
      accentColor: '#8f99a6',
      roughness: 0.24,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'flagship-slab-pro',
    name: 'Smartphone Pro Alumínio',
    description:
      'Flagship 6.7-inch titanium-alloy handset with triple-camera island and glowing OLED UI on wireless dock.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'smartphone-flagship-pro-02',
    parameters: {
      phoneStyle: 'modern-slab',
      standStyle: 'charging-dock',
      screenInches: 6.7,
      thicknessMeters: 0.008,
      cameraLayout: 'triple-matrix',
      hasSideButtons: true,
      hasProtectionCase: false,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#b7c0cb',
      accentMaterial: 'metal-chrome',
      accentColor: '#dce2e9',
      roughness: 0.2,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-feature-2004',
    name: 'Celular Clássico 2004',
    description:
      'Early-2000s candybar mobile phone with 3x4 tactile keypad, D-pad cluster, stubby antenna, and amber monochrome screen.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'smartphone-feature-2004-03',
    parameters: {
      phoneStyle: 'feature-phone',
      standStyle: 'flat',
      screenInches: 3.2,
      thicknessMeters: 0.019,
      cameraLayout: 'single-lens',
      hasSideButtons: true,
      hasProtectionCase: false,
      screenState: 'phosphor-amber',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#364a6b',
      accentMaterial: 'metal-steel',
      accentColor: '#aeb7c4',
      roughness: 0.42,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
  {
    id: 'clamshell-fold-5g',
    name: 'Dobrável Clamshell Articulado',
    description:
      'Articulated vertical flip foldable open at 125 deg with barrel hinge, outer notification screen, and visor camera strip.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'smartphone-flip-fold-04',
    parameters: {
      phoneStyle: 'flip-foldable',
      standStyle: 'flat',
      screenInches: 6.6,
      thicknessMeters: 0.009,
      foldAngleDegrees: 125,
      cameraLayout: 'visor-bar',
      hasSideButtons: true,
      hasProtectionCase: false,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-painted',
      bodyColor: '#25394a',
      accentMaterial: 'metal-chrome',
      accentColor: '#d0d7e0',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'rugged-tactical-field',
    name: 'Smartphone Blindado de Campo',
    description:
      'Reinforced shock-bumper rugged phone resting on rear kickstand prop with octagonal camera shroud.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'smartphone-rugged-field-05',
    parameters: {
      phoneStyle: 'rugged-armor',
      standStyle: 'kickstand',
      screenInches: 6.1,
      thicknessMeters: 0.017,
      cameraLayout: 'dual-vertical',
      hasSideButtons: true,
      hasProtectionCase: true,
      screenState: 'phosphor-amber',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#373e36',
      accentMaterial: 'metal-iron',
      accentColor: '#1f2328',
      roughness: 0.56,
      finish: 'matte',
      wearRatio: 0.22,
    },
  },
  {
    id: 'slider-communicator',
    name: 'Slider Comunicador Retrô',
    description:
      'Slide-open dual-deck communicator revealing physical 3x4 keypad beneath the elevated display screen.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'smartphone-slider-retro-06',
    parameters: {
      phoneStyle: 'slider-retro',
      standStyle: 'charging-dock',
      screenInches: 4.8,
      thicknessMeters: 0.016,
      cameraLayout: 'single-lens',
      hasSideButtons: true,
      hasProtectionCase: false,
      screenState: 'broadcast-bars',
      bodyMaterial: 'metal-iron',
      bodyColor: '#222730',
      accentMaterial: 'metal-chrome',
      accentColor: '#cad2dc',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.08,
    },
  },
  {
    id: 'atompunk-pocket-comm',
    name: 'Comunicador de Bolso Atompunk',
    description:
      'Comunicador espacial Space-Age em esmalte creme sobre dock aerodinâmico com friso cromado e leds âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'smartphone-atompunk-07',
    parameters: {
      phoneStyle: 'modern-slab',
      standStyle: 'charging-dock',
      screenInches: 6.2,
      thicknessMeters: 0.011,
      cameraLayout: 'visor-bar',
      hasSideButtons: true,
      hasProtectionCase: false,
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
    id: 'steampunk-brass-telegraph',
    name: 'Telégrafo de Bolso Steampunk',
    description:
      'Comunicador vitoriano em mogno e latão com cantoneiras rebitadas, engrenagem lateral e mostrador de pressão.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'smartphone-steampunk-08',
    parameters: {
      phoneStyle: 'rugged-armor',
      standStyle: 'charging-dock',
      screenInches: 6.0,
      thicknessMeters: 0.015,
      cameraLayout: 'dual-vertical',
      hasSideButtons: true,
      hasProtectionCase: false,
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
    id: 'ultra-note-stylus-pro',
    name: 'Ultra Note Titânio com Stylus',
    description: '6.9-inch flagship camera phone featuring centered circular optic plateau, magnetic charging ring, rear kickstand, and integrated stylus pen.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'smartphone-ultra-note-09',
    parameters: {
      phoneStyle: 'modern-slab',
      standStyle: 'kickstand',
      screenInches: 6.9,
      thicknessMeters: 0.009,
      cameraLayout: 'circular-island',
      hasSideButtons: true,
      hasProtectionCase: false,
      hasStylus: true,
      hasMagRing: true,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-iron',
      bodyColor: '#363b42',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#b79558',
      roughness: 0.22,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'minimal-flat-midnight',
    name: 'Minimalista Plano Meia-Noite',
    description: 'Slim 6.3-inch obsidian glass handset resting flat with dual-vertical cameras and magnetic rear charging alignment ring.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'smartphone-minimal-flat-10',
    parameters: {
      phoneStyle: 'modern-slab',
      standStyle: 'flat',
      screenInches: 6.3,
      thicknessMeters: 0.008,
      cameraLayout: 'dual-vertical',
      hasSideButtons: true,
      hasProtectionCase: false,
      hasStylus: false,
      hasMagRing: true,
      screenState: 'off',
      bodyMaterial: 'metal-iron',
      bodyColor: '#1b222c',
      accentMaterial: 'metal-steel',
      accentColor: '#6f7d8f',
      roughness: 0.2,
      finish: 'gloss',
      wearRatio: 0.01,
    },
  },
] as const;

export function createDefaultSmartphoneRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<SmartphoneParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: SMARTPHONE_GENERATOR_ID,
    generatorVersion: SMARTPHONE_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...SMARTPHONE_DEFAULT_PARAMETERS },
  });
}
