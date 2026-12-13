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

export const LAPTOP_GENERATOR_ID = 'electronics.laptop';
export const LAPTOP_GENERATOR_VERSION = 1;

export type LaptopType =
  | 'ultrabook'
  | 'gaming'
  | 'retro-chunky'
  | 'rugged-field'
  | 'convertible-2in1';
export type LaptopKeyboardLayout = 'compact' | 'full-numpad';
export type LaptopScreenState =
  | 'off'
  | 'broadcast-bars'
  | 'generic-ui'
  | 'phosphor-amber'
  | 'solid-color';

export const LAPTOP_MAX_ULTRABOOK_THICKNESS_METERS = 0.022;
export const LAPTOP_MIN_RETRO_THICKNESS_METERS = 0.026;
export const LAPTOP_MIN_RUGGED_THICKNESS_METERS = 0.024;
export const LAPTOP_MIN_NUMPAD_DIAGONAL_INCHES = 15;
export const LAPTOP_MIN_GAMING_DIAGONAL_INCHES = 14;
export const LAPTOP_MAX_CLAMSHELL_ANGLE_DEGREES = 145;

export interface LaptopParameters extends ParameterRecord {
  readonly laptopType: LaptopType;
  readonly diagonalInches: number;
  readonly lidAngleDegrees: number;
  readonly keyboardLayout: LaptopKeyboardLayout;
  readonly hasTouchpad: boolean;
  readonly hasSpeakerGrilles: boolean;
  readonly hasStylus: boolean;
  readonly hasPrivacyShutter: boolean;
  readonly hasKeyboardBacklight: boolean;
  readonly baseThicknessMeters: number;
  readonly screenState: LaptopScreenState;
  readonly screenColor: string;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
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

export function computeLaptopScreenDimensions(
  laptopType: LaptopType,
  diagonalInches: number,
): { readonly screenWidthMeters: number; readonly screenHeightMeters: number } {
  const diagMeters = diagonalInches * 0.0254;
  // 4:3 for 90s retro laptops, 16:10 for ultrabook/gaming/rugged/convertible laptops
  const wRatio = laptopType === 'retro-chunky' ? 4 : 16;
  const hRatio = laptopType === 'retro-chunky' ? 3 : 10;
  const hyp = Math.hypot(wRatio, hRatio);
  return {
    screenWidthMeters: diagMeters * (wRatio / hyp),
    screenHeightMeters: diagMeters * (hRatio / hyp),
  };
}

const BODY_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Anodized Aluminum', weight: 3.2 },
  { value: 'plastic-molded', label: 'Matte ABS Polymer', weight: 2.6 },
  { value: 'metal-iron', label: 'Dark Magnesium Alloy', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Silver Metal', weight: 1.2 },
  { value: 'metal-painted', label: 'Painted Chassis', weight: 1.2 },
  { value: 'wood-dark', label: 'Mahogany Veneer', weight: 0.6 },
] as const;

const KEYCAP_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Matte PBT Keycaps', weight: 3.4 },
  { value: 'metal-iron', label: 'Dark Anodized Keys', weight: 1.8 },
  { value: 'fantasy-ornate', label: 'Brass Typewriter Keys', weight: 0.8 },
  { value: 'wood-dark', label: 'Walnut Keycaps', weight: 0.6 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Matte Hinge Alloy', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.6 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.8 },
  { value: 'metal-painted', label: 'Painted Accent Trim', weight: 1.0 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 1.4 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.4 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.2 },
  { value: 'raw', label: 'Raw', weight: 0.5 },
] as const;

export const LAPTOP_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'laptopType',
    type: 'enum',
    label: 'Laptop Architecture',
    description:
      'Chassis profile: slim aluminum ultrabook, vented gaming rig, chunky 90s clamshell, armored rugged field laptop, or 360 convertible 2-in-1.',
    defaultValue: 'ultrabook',
    choices: [
      { value: 'ultrabook', label: 'Slim Ultrabook (16:10)', weight: 3.0 },
      { value: 'gaming', label: 'Gaming Rig (Rear Vents)', weight: 2.2 },
      { value: 'retro-chunky', label: 'Retro 90s Clamshell (4:3)', weight: 1.6 },
      { value: 'rugged-field', label: 'Rugged Field Armored', weight: 1.8 },
      { value: 'convertible-2in1', label: 'Convertible 2-in-1 (180 deg)', weight: 2.0 },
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
    description: 'Active display size in inches (11"–18").',
    unit: 'in',
    min: 11,
    max: 18,
    step: 1,
    defaultValue: 15,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['laptopType'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'lidAngleDegrees',
    type: 'int',
    label: 'Lid Open Angle',
    description: 'Hinge angle from closed (0 deg) to open/reclined (145 deg, or up to 180 deg flat on convertible 2-in-1).',
    unit: 'deg',
    min: 0,
    max: 180,
    step: 5,
    defaultValue: 108,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['laptopType'],
    subSeedComponent: 'topology',
  },
  {
    key: 'keyboardLayout',
    type: 'enum',
    label: 'Keyboard Layout',
    description: 'Compact tenkeyless deck or extended layout with numeric keypad (15"+).',
    defaultValue: 'compact',
    choices: [
      { value: 'compact', label: 'Compact Deck', weight: 3.0 },
      { value: 'full-numpad', label: 'Full + Numpad (15"+)', weight: 1.8 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['diagonalInches'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasTouchpad',
    type: 'bool',
    label: 'Precision Touchpad',
    description: 'Adds a recessed glass or polymer touchpad below the spacebar.',
    defaultValue: true,
    trueWeight: 0.9,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasSpeakerGrilles',
    type: 'bool',
    label: 'Stereo Speaker Grilles',
    description: 'Adds perforated stereo speaker bars flanking or sitting above the keyboard deck.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasStylus',
    type: 'bool',
    label: 'Docked Active Stylus',
    description: 'Attaches a magnetic or tethered stylus pen along the right chassis rail (not used on 90s retro).',
    defaultValue: false,
    trueWeight: 0.55,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['laptopType'] !== 'retro-chunky',
    dependencies: ['laptopType'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasPrivacyShutter',
    type: 'bool',
    label: 'Webcam Privacy Shutter',
    description: 'Adds a physical sliding webcam privacy cover and dual mic array on the upper display bezel.',
    defaultValue: true,
    trueWeight: 0.78,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['laptopType'] !== 'retro-chunky',
    dependencies: ['laptopType'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasKeyboardBacklight',
    type: 'bool',
    label: 'Keyboard Backlight',
    description: 'Illuminates the recessed keycap bed with subtle backlit glow (modern laptops only).',
    defaultValue: false,
    trueWeight: 0.48,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['laptopType'] !== 'retro-chunky',
    dependencies: ['laptopType'],
    subSeedComponent: 'details',
  },
  {
    key: 'baseThicknessMeters',
    type: 'float',
    label: 'Base Deck Thickness',
    description: 'Thickness of the lower palmrest/battery chassis.',
    unit: 'm',
    min: 0.011,
    max: 0.044,
    step: 0.002,
    defaultValue: 0.016,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['laptopType'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'screenState',
    type: 'enum',
    label: 'Display State',
    description: 'Procedural emissive display state when lid is open.',
    defaultValue: 'generic-ui',
    choices: [
      { value: 'off', label: 'Powered Off', weight: 1.6 },
      { value: 'generic-ui', label: 'Desktop / Code UI', weight: 3.2 },
      { value: 'broadcast-bars', label: 'Calibration Bars', weight: 1.6 },
      { value: 'phosphor-amber', label: 'Retro Terminal', weight: 1.4 },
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
    description: 'Screen color when off or using solid glow.',
    defaultValue: '#18222e',
    palette: ['#18222e', '#10141a', '#26445e', '#d48b34', '#264b3c'],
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
    description: 'Primary material for the unibody deck and top lid.',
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
    description: 'Base albedo tint for the laptop shell.',
    defaultValue: '#c8cfd8',
    palette: ['#c8cfd8', '#3e4550', '#1d2128', '#d6cfc2', '#52321e', '#a9b3bf'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'keycapMaterial',
    type: 'material',
    label: 'Keycap Material',
    description: 'Material for keyboard keys and inner screen bezel.',
    defaultValue: 'plastic-molded',
    choices: KEYCAP_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'keycapColor',
    type: 'color',
    label: 'Keycap Color',
    description: 'Color for keyboard keycaps and bezel.',
    defaultValue: '#1e232b',
    palette: ['#1e232b', '#2b303a', '#d8d0c0', '#4f483e'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Hinge & Feet Material',
    description: 'Material for hinge barrel, ports, vents, and rubber feet.',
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
    label: 'Hinge & Feet Color',
    description: 'Base tint for hinge barrel and mechanical details.',
    defaultValue: '#4f5864',
    palette: ['#4f5864', '#9aa4af', '#c89b44', '#ca4b16', '#20242c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global anodized/polymer roughness factor.',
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
    description: 'Procedural aluminum/polymer micro-grain scale.',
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
    description: 'Corner anodizing wear and palmrest patina.',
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
    defaultValue: 0.03,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const LAPTOP_DEFAULT_PARAMETERS: LaptopParameters = {
  laptopType: 'ultrabook',
  diagonalInches: 15,
  lidAngleDegrees: 108,
  keyboardLayout: 'compact',
  hasTouchpad: true,
  hasSpeakerGrilles: true,
  hasStylus: false,
  hasPrivacyShutter: true,
  hasKeyboardBacklight: false,
  baseThicknessMeters: 0.016,
  screenState: 'generic-ui',
  screenColor: '#18222e',
  bodyMaterial: 'metal-steel',
  bodyColor: '#c8cfd8',
  keycapMaterial: 'plastic-molded',
  keycapColor: '#1e232b',
  accentMaterial: 'metal-iron',
  accentColor: '#4f5864',
  roughness: 0.28,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.03,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateLaptopSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<LaptopParameters>;
  const laptopType: LaptopType = p.laptopType ?? 'ultrabook';
  const diagonalInches = readNumber(p.diagonalInches, LAPTOP_DEFAULT_PARAMETERS.diagonalInches);
  const lidAngleDegrees = readNumber(p.lidAngleDegrees, LAPTOP_DEFAULT_PARAMETERS.lidAngleDegrees);
  const baseThicknessMeters = readNumber(
    p.baseThicknessMeters,
    LAPTOP_DEFAULT_PARAMETERS.baseThicknessMeters,
  );
  const keyboardLayout: LaptopKeyboardLayout = p.keyboardLayout ?? 'compact';

  if (
    (laptopType === 'ultrabook' || laptopType === 'convertible-2in1') &&
    baseThicknessMeters > LAPTOP_MAX_ULTRABOOK_THICKNESS_METERS
  ) {
    diagnostics.push({
      code: 'LAPTOP_ULTRABOOK_TOO_THICK',
      severity: 'error',
      path: 'parameters.baseThicknessMeters',
      relatedPaths: ['parameters.laptopType'],
      message: `O modelo ${laptopType} exige espessura de base de no máximo ${LAPTOP_MAX_ULTRABOOK_THICKNESS_METERS.toFixed(3)} m (atual ${baseThicknessMeters.toFixed(3)} m).`,
      hint: 'Reduza a espessura da base para <= 0,022 m ou troque para "Gaming Rig" / "Rugged Field Armored".',
    });
  }

  if (laptopType === 'retro-chunky' && baseThicknessMeters < LAPTOP_MIN_RETRO_THICKNESS_METERS) {
    diagnostics.push({
      code: 'LAPTOP_RETRO_TOO_THIN',
      severity: 'error',
      path: 'parameters.baseThicknessMeters',
      relatedPaths: ['parameters.laptopType'],
      message: `O notebook retrô anos 90 exige espessura mínima de ${LAPTOP_MIN_RETRO_THICKNESS_METERS.toFixed(3)} m (atual ${baseThicknessMeters.toFixed(3)} m).`,
      hint: 'Aumente a espessura da base para pelo menos 0,026 m ou selecione "Slim Ultrabook".',
    });
  }

  if (laptopType === 'rugged-field' && baseThicknessMeters < LAPTOP_MIN_RUGGED_THICKNESS_METERS) {
    diagnostics.push({
      code: 'LAPTOP_RUGGED_TOO_THIN',
      severity: 'error',
      path: 'parameters.baseThicknessMeters',
      relatedPaths: ['parameters.laptopType'],
      message: `O notebook blindado "rugged-field" exige espessura mínima de ${LAPTOP_MIN_RUGGED_THICKNESS_METERS.toFixed(3)} m para acomodar amortecedores e alça (atual ${baseThicknessMeters.toFixed(3)} m).`,
      hint: 'Aumente a espessura da base para >= 0,024 m ou selecione outro chassi.',
    });
  }

  if (keyboardLayout === 'full-numpad' && diagonalInches < LAPTOP_MIN_NUMPAD_DIAGONAL_INCHES) {
    diagnostics.push({
      code: 'LAPTOP_NUMPAD_TOO_NARROW',
      severity: 'error',
      path: 'parameters.keyboardLayout',
      relatedPaths: ['parameters.diagonalInches'],
      message: `O teclado completo com bloco numérico (numpad) exige tela de pelo menos ${LAPTOP_MIN_NUMPAD_DIAGONAL_INCHES}" (atual ${diagonalInches}").`,
      hint: 'Aumente a diagonal da tela para >= 15" ou escolha "Compact Deck".',
    });
  }

  if (laptopType === 'gaming' && diagonalInches < LAPTOP_MIN_GAMING_DIAGONAL_INCHES) {
    diagnostics.push({
      code: 'LAPTOP_GAMING_TOO_SMALL',
      severity: 'error',
      path: 'parameters.diagonalInches',
      relatedPaths: ['parameters.laptopType'],
      message: `Notebooks gamer com saídas térmicas exigem tela mínima de ${LAPTOP_MIN_GAMING_DIAGONAL_INCHES}" (atual ${diagonalInches}").`,
      hint: 'Aumente a diagonal para pelo menos 14" ou selecione "Slim Ultrabook".',
    });
  }

  if (laptopType !== 'convertible-2in1' && lidAngleDegrees > LAPTOP_MAX_CLAMSHELL_ANGLE_DEGREES) {
    diagnostics.push({
      code: 'LAPTOP_OVER_EXTENDED_HINGE',
      severity: 'error',
      path: 'parameters.lidAngleDegrees',
      relatedPaths: ['parameters.laptopType'],
      message: `Apenas notebooks "convertible-2in1" abrem além de ${LAPTOP_MAX_CLAMSHELL_ANGLE_DEGREES}° (atual ${lidAngleDegrees}°).`,
      hint: 'Reduza o ângulo da tampa para <= 145° ou alterne para "Convertible 2-in-1 (180 deg)".',
    });
  }

  if (laptopType === 'retro-chunky' && p.hasStylus === true) {
    diagnostics.push({
      code: 'LAPTOP_RETRO_NO_STYLUS',
      severity: 'error',
      path: 'parameters.hasStylus',
      relatedPaths: ['parameters.laptopType'],
      message: 'Notebooks retrô dos anos 90 ("retro-chunky") não possuem dock magnético para caneta stylus.',
      hint: 'Desative "Docked Active Stylus" ou escolha "Convertible 2-in-1" / "Slim Ultrabook".',
    });
  }

  if (laptopType === 'retro-chunky' && p.hasKeyboardBacklight === true) {
    diagnostics.push({
      code: 'LAPTOP_RETRO_NO_BACKLIGHT',
      severity: 'error',
      path: 'parameters.hasKeyboardBacklight',
      relatedPaths: ['parameters.laptopType'],
      message: 'Notebooks retrô dos anos 90 ("retro-chunky") não possuem retroiluminação de teclado.',
      hint: 'Desative "Keyboard Backlight" ou escolha um chassi moderno ("ultrabook", "gaming", "convertible-2in1").',
    });
  }

  return diagnostics;
}

export interface LaptopPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<LaptopParameters>;
}

export const LAPTOP_PRESETS: readonly LaptopPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Ultrabook prateado neutro de 15" aberto a 108° com interface desktop limpa e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'laptop-base-neutral-01',
    parameters: {
      laptopType: 'ultrabook',
      diagonalInches: 15,
      lidAngleDegrees: 108,
      keyboardLayout: 'compact',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasStylus: false,
      hasPrivacyShutter: true,
      hasKeyboardBacklight: false,
      baseThicknessMeters: 0.016,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#c8cfd8',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#1e232b',
      accentMaterial: 'metal-iron',
      accentColor: '#4f5864',
      roughness: 0.28,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'ultrabook-pro-14',
    name: 'Ultrabook Alumínio 14"',
    description: '14-inch space-gray CNC aluminum ultrabook with wide precision trackpad.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'laptop-ultrabook-14-02',
    parameters: {
      laptopType: 'ultrabook',
      diagonalInches: 14,
      lidAngleDegrees: 112,
      keyboardLayout: 'compact',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasPrivacyShutter: true,
      hasKeyboardBacklight: true,
      baseThicknessMeters: 0.014,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-iron',
      bodyColor: '#454c57',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#171b22',
      accentMaterial: 'metal-iron',
      accentColor: '#252930',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'gaming-rig-17',
    name: 'Notebook Gamer 17"',
    description: '17-inch performance gaming laptop with stepped rear exhaust fins, numpad, and glowing accents.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'laptop-gaming-17-03',
    parameters: {
      laptopType: 'gaming',
      diagonalInches: 17,
      lidAngleDegrees: 110,
      keyboardLayout: 'full-numpad',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasPrivacyShutter: true,
      hasKeyboardBacklight: true,
      baseThicknessMeters: 0.028,
      screenState: 'broadcast-bars',
      bodyMaterial: 'metal-iron',
      bodyColor: '#1e232b',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#14171c',
      accentMaterial: 'metal-painted',
      accentColor: '#c73a2c',
      roughness: 0.34,
      finish: 'matte',
      wearRatio: 0.05,
    },
  },
  {
    id: 'closed-commuter-13',
    name: 'Portátil 13" Fechado',
    description: '13-inch compact clamshell notebook closed flat for desk stacking or carrying.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'laptop-closed-13-04',
    parameters: {
      laptopType: 'ultrabook',
      diagonalInches: 13,
      lidAngleDegrees: 0,
      keyboardLayout: 'compact',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasPrivacyShutter: true,
      hasKeyboardBacklight: false,
      baseThicknessMeters: 0.014,
      screenState: 'off',
      bodyMaterial: 'metal-steel',
      bodyColor: '#b9c2cc',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#20242c',
      accentMaterial: 'metal-steel',
      accentColor: '#8d96a1',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-90s-chunky',
    name: 'Notebook Vintage Anos 90',
    description: 'Thick 1990s beige 4:3 clamshell with latch clip, floppy bay, and amber terminal raster.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'laptop-retro-90s-05',
    parameters: {
      laptopType: 'retro-chunky',
      diagonalInches: 12,
      lidAngleDegrees: 98,
      keyboardLayout: 'compact',
      hasTouchpad: false,
      hasSpeakerGrilles: true,
      hasPrivacyShutter: false,
      hasKeyboardBacklight: false,
      baseThicknessMeters: 0.038,
      screenState: 'phosphor-amber',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#d7cfc0',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#8f887b',
      accentMaterial: 'metal-iron',
      accentColor: '#3f434a',
      roughness: 0.48,
      finish: 'matte',
      wearRatio: 0.18,
    },
  },
  {
    id: 'developer-workstation-16',
    name: 'Estação Móvel 16" Numpad',
    description: '16-inch studio mobile workstation open wide at 120° with numeric keypad.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'laptop-workstation-16-06',
    parameters: {
      laptopType: 'gaming',
      diagonalInches: 16,
      lidAngleDegrees: 120,
      keyboardLayout: 'full-numpad',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasPrivacyShutter: true,
      hasKeyboardBacklight: true,
      baseThicknessMeters: 0.022,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#9099a6',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#1a1e25',
      accentMaterial: 'metal-steel',
      accentColor: '#66707c',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'atompunk-orbital-book',
    name: 'Terminal Portátil Atompunk',
    description: 'Terminal portátil Space-Age em esmalte creme com friso cromado, tela cósmica e leds âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'laptop-atompunk-07',
    parameters: {
      laptopType: 'retro-chunky',
      diagonalInches: 14,
      lidAngleDegrees: 108,
      keyboardLayout: 'compact',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasPrivacyShutter: false,
      hasKeyboardBacklight: false,
      baseThicknessMeters: 0.032,
      screenState: 'off',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#ca4b16',
      accentMaterial: 'metal-chrome',
      accentColor: '#ccd3da',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-brass-ledger',
    name: 'Cronógrafo Portátil Steampunk',
    description: 'Caderno mecânico vitoriano em mogno com teclas e cantoneiras de latão, engrenagem e manômetro.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'laptop-steampunk-08',
    parameters: {
      laptopType: 'retro-chunky',
      diagonalInches: 14,
      lidAngleDegrees: 105,
      keyboardLayout: 'compact',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasPrivacyShutter: false,
      hasKeyboardBacklight: false,
      baseThicknessMeters: 0.036,
      screenState: 'off',
      bodyMaterial: 'wood-dark',
      bodyColor: '#522c19',
      keycapMaterial: 'fantasy-ornate',
      keycapColor: '#c49844',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.2,
    },
  },
  {
    id: 'rugged-field-expedition',
    name: 'Notebook Blindado de Campo',
    description: 'Armored rugged field notebook with shock-absorbing corner bumpers, ribbed lid armor, front carry handle, and amber tactical display.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'laptop-rugged-field-09',
    parameters: {
      laptopType: 'rugged-field',
      diagonalInches: 14,
      lidAngleDegrees: 105,
      keyboardLayout: 'compact',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasStylus: true,
      hasPrivacyShutter: true,
      hasKeyboardBacklight: false,
      baseThicknessMeters: 0.034,
      screenState: 'phosphor-amber',
      bodyMaterial: 'metal-iron',
      bodyColor: '#485043',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#1b1f23',
      accentMaterial: 'metal-iron',
      accentColor: '#25292d',
      roughness: 0.56,
      finish: 'matte',
      wearRatio: 0.22,
    },
  },
  {
    id: 'convertible-studio-2in1',
    name: 'Conversível 2-em-1 com Caneta',
    description: 'Ultra-slim 360-degree convertible studio notebook reclined to 165 deg with dual machined clutch hinges and docked active stylus.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'laptop-convertible-2in1-10',
    parameters: {
      laptopType: 'convertible-2in1',
      diagonalInches: 14,
      lidAngleDegrees: 165,
      keyboardLayout: 'compact',
      hasTouchpad: true,
      hasSpeakerGrilles: true,
      hasStylus: true,
      hasPrivacyShutter: true,
      hasKeyboardBacklight: true,
      baseThicknessMeters: 0.015,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#7b8794',
      keycapMaterial: 'plastic-molded',
      keycapColor: '#1c2026',
      accentMaterial: 'metal-chrome',
      accentColor: '#cfd6de',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
] as const;

export function createDefaultLaptopRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<LaptopParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: LAPTOP_GENERATOR_ID,
    generatorVersion: LAPTOP_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...LAPTOP_DEFAULT_PARAMETERS },
  });
}
