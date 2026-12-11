import { createCanonicalDefaultRecipe } from '../../assets/recipe-factory';
import type { DesignStyleId } from '../../design-styles/contract';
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

export const DESK_LAMP_GENERATOR_ID = 'lighting-decor.desk-lamp';
export const DESK_LAMP_GENERATOR_VERSION = 1;

export type DeskLampStyle =
  | 'articulated-architect'
  | 'classic-shade'
  | 'mushroom-dome'
  | 'banker'
  | 'gooseneck'
  | 'linear-bar';
export type DeskLampShadeShape =
  | 'cone'
  | 'cylinder'
  | 'dome'
  | 'banker-trough'
  | 'pleated'
  | 'linear-bar';
export type DeskLampBaseShape = 'round' | 'weighted-square' | 'clamp';

export interface DeskLampParameters extends ParameterRecord {
  readonly lampStyle: DeskLampStyle;
  readonly shadeShape: DeskLampShadeShape;
  readonly baseShape: DeskLampBaseShape;
  readonly heightMeters: number;
  readonly baseRadiusMeters: number;
  readonly shadeRadiusMeters: number;
  readonly shadeHeightMeters: number;
  readonly armReachMeters: number;
  readonly armAngleDegrees: number;
  readonly upperArmAngleDegrees: number;
  readonly headTiltDegrees: number;
  readonly hasExposedSprings: boolean;
  readonly hasPullChain: boolean;
  readonly isLit: boolean;
  readonly emissiveStrength: number;
  readonly glowColor: string;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly shadeMaterial: MaterialPresetId;
  readonly shadeColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BODY_MATERIAL_CHOICES = [
  { value: 'metal-painted', label: 'Painted Metal', weight: 3.0 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.2 },
  { value: 'metal-iron', label: 'Cast Iron', weight: 1.8 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.6 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.0 },
  { value: 'ceramic-glazed', label: 'Glazed Ceramic', weight: 1.8 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 1.5 },
  { value: 'wood-light', label: 'Light Oak', weight: 1.4 },
  { value: 'plastic-molded', label: 'Molded Polymer', weight: 1.4 },
] as const;

const SHADE_MATERIAL_CHOICES = [
  { value: 'metal-painted', label: 'Painted Metal', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.6 },
  { value: 'fabric-woven', label: 'Linen Fabric', weight: 2.4 },
  { value: 'glass-clear', label: 'Tinted Glass', weight: 2.0 },
  { value: 'plastic-molded', label: 'Opal Acrylic', weight: 1.8 },
  { value: 'ceramic-glazed', label: 'Glazed Ceramic', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Brass Shade', weight: 1.4 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.2 },
  { value: 'metal-iron', label: 'Blackened Iron', weight: 1.8 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.0 },
  { value: 'gloss', label: 'Gloss', weight: 2.2 },
  { value: 'matte', label: 'Matte', weight: 2.0 },
  { value: 'raw', label: 'Raw', weight: 0.8 },
] as const;

export const DESK_LAMP_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'lampStyle',
    type: 'enum',
    label: 'Lamp Archetype',
    description: 'Structural stem and arm architecture of the desk lamp.',
    defaultValue: 'articulated-architect',
    choices: [
      { value: 'articulated-architect', label: 'Articulated Architect', weight: 2.8 },
      { value: 'classic-shade', label: 'Classic Bedside Abajur', weight: 2.4 },
      { value: 'mushroom-dome', label: 'Mid-Century Mushroom', weight: 1.9 },
      { value: 'banker', label: 'Library Banker', weight: 1.9 },
      { value: 'gooseneck', label: 'Flexible Gooseneck', weight: 1.8 },
      { value: 'linear-bar', label: 'Cantilever LED Bar', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'shadeShape',
    type: 'enum',
    label: 'Shade Profile',
    description: 'Silhouette geometry of the lamp shade.',
    defaultValue: 'cone',
    choices: [
      { value: 'cone', label: 'Tapered Cone', weight: 2.8 },
      { value: 'cylinder', label: 'Drum Cylinder', weight: 2.1 },
      { value: 'dome', label: 'Hemispherical Dome', weight: 2.2 },
      { value: 'banker-trough', label: 'Banker Hood Trough', weight: 1.6 },
      { value: 'pleated', label: 'Pleated Accordion Skirt', weight: 1.7 },
      { value: 'linear-bar', label: 'Linear LED Diffuser Bar', weight: 1.4 },
    ],
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'baseShape',
    type: 'enum',
    label: 'Base Footing',
    description: 'Footprint geometry resting on the desk surface (Y=0).',
    defaultValue: 'round',
    choices: [
      { value: 'round', label: 'Weighted Round Disc', weight: 3.2 },
      { value: 'weighted-square', label: 'Stepped Square Plinth', weight: 2.0 },
      { value: 'clamp', label: 'Studio Desk Clamp', weight: 1.4 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'structure',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Lamp Height',
    description: 'Nominal height from desk surface (Y=0) to the upper shade pivot.',
    unit: 'm',
    min: 0.26,
    max: 0.78,
    step: 0.01,
    defaultValue: 0.48,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['shadeHeightMeters', 'shadeRadiusMeters', 'armReachMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'baseRadiusMeters',
    type: 'float',
    label: 'Base Radius',
    description: 'Half-width or radius of the desk base for physical stability.',
    unit: 'm',
    min: 0.055,
    max: 0.16,
    step: 0.005,
    defaultValue: 0.095,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['armReachMeters', 'lampStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'shadeRadiusMeters',
    type: 'float',
    label: 'Shade Radius',
    description: 'Outer mouth radius (or half-width for banker troughs) of the shade.',
    unit: 'm',
    min: 0.05,
    max: 0.19,
    step: 0.005,
    defaultValue: 0.09,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'shadeHeightMeters',
    type: 'float',
    label: 'Shade Height',
    description: 'Vertical span of the lamp shade.',
    unit: 'm',
    min: 0.07,
    max: 0.28,
    step: 0.01,
    defaultValue: 0.15,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'armReachMeters',
    type: 'float',
    label: 'Forward Arm Reach',
    description: 'Horizontal forward projection (+Z) of articulated or banker heads.',
    unit: 'm',
    min: 0.0,
    max: 0.38,
    step: 0.01,
    defaultValue: 0.22,
    group: 'geometry',
    visibleWhen: (p) =>
      p['lampStyle'] === 'articulated-architect' ||
      p['lampStyle'] === 'banker' ||
      p['lampStyle'] === 'gooseneck' ||
      p['lampStyle'] === 'linear-bar',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['lampStyle', 'heightMeters', 'baseRadiusMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'armAngleDegrees',
    type: 'float',
    label: 'Lower Joint Tilt',
    description: 'Inclination angle of the lower articulated arm or banker stem joint from the base.',
    unit: '°',
    min: -20,
    max: 45,
    step: 1,
    defaultValue: 22,
    group: 'geometry',
    visibleWhen: (p) => p['lampStyle'] === 'articulated-architect' || p['lampStyle'] === 'banker',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'upperArmAngleDegrees',
    type: 'float',
    label: 'Upper Joint Tilt',
    description: 'Inclination pitch of the upper arm joint extending from the elbow toward the lamp head.',
    unit: '°',
    min: -25,
    max: 75,
    step: 1,
    defaultValue: 36,
    group: 'geometry',
    visibleWhen: (p) => p['lampStyle'] === 'articulated-architect' || p['lampStyle'] === 'banker',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'headTiltDegrees',
    type: 'float',
    label: 'Head Joint Tilt',
    description: 'Downward aiming pitch of the lamp head swivel joint toward the workspace.',
    unit: '°',
    min: -20,
    max: 65,
    step: 1,
    defaultValue: 28,
    group: 'geometry',
    visibleWhen: (p) =>
      p['lampStyle'] === 'articulated-architect' ||
      p['lampStyle'] === 'banker' ||
      p['lampStyle'] === 'gooseneck' ||
      p['lampStyle'] === 'linear-bar',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'hasExposedSprings',
    type: 'bool',
    label: 'Exposed Tension Springs',
    description: 'Adds classic Anglepoise-style external helical tension springs flanking the lower arm struts.',
    defaultValue: false,
    trueWeight: 0.45,
    group: 'details',
    visibleWhen: (p) => p['lampStyle'] === 'articulated-architect',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['lampStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasPullChain',
    type: 'bool',
    label: 'Beaded Pull Chain',
    description: 'Adds a classic brass beaded pull-chain and acorn finial hanging beneath the lamp socket.',
    defaultValue: false,
    trueWeight: 0.38,
    group: 'details',
    visibleWhen: (p) =>
      p['lampStyle'] === 'classic-shade' ||
      p['lampStyle'] === 'mushroom-dome' ||
      p['lampStyle'] === 'banker',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['lampStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isLit',
    type: 'bool',
    label: 'Lamp Powered On',
    description: 'Activates warm emissive illumination on the bulb / diffuser core.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'lighting',
  },
  {
    key: 'emissiveStrength',
    type: 'float',
    label: 'Bulb Glow Intensity',
    description: 'Emissive intensity exported to PBR preview, GLB, and MTL.',
    min: 0.2,
    max: 2.5,
    step: 0.05,
    defaultValue: 1.35,
    group: 'details',
    visibleWhen: (p) => p['isLit'] === true,
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'lighting',
  },
  {
    key: 'glowColor',
    type: 'color',
    label: 'Light Color',
    description: 'Color temperature tint of the emissive bulb.',
    defaultValue: '#ffdca2',
    palette: ['#ffdca2', '#ffbe6e', '#fff2dc', '#b8e4ff', '#9cf2c8'],
    group: 'details',
    visibleWhen: (p) => p['isLit'] === true,
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'lighting',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Body & Stem Material',
    description: 'Primary material for the lamp base and structural stem.',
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
    label: 'Body Color',
    description: 'Albedo tint for the lamp base and stem.',
    defaultValue: '#2f3942',
    palette: ['#2f3942', '#c8a052', '#e5dfd2', '#1d4d3e', '#7e3128', '#523421', '#cfd6de'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'shadeMaterial',
    type: 'material',
    label: 'Shade Material',
    description: 'Surface material for the lamp shade or glass hood.',
    defaultValue: 'metal-painted',
    choices: SHADE_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'shadeColor',
    type: 'color',
    label: 'Shade Color',
    description: 'Albedo tint for the lamp shade.',
    defaultValue: '#2f3942',
    palette: ['#2f3942', '#ece2cf', '#1d6f49', '#cc5628', '#d9a441', '#f0ebe1', '#273a4c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Hardware & Joint Material',
    description: 'Material for pivot screws, springs, pull chains, and socket collars.',
    defaultValue: 'metal-chrome',
    choices: HARDWARE_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareColor',
    type: 'color',
    label: 'Hardware Color',
    description: 'Albedo tint for joints, collars, and toggle switches.',
    defaultValue: '#b6bec8',
    palette: ['#b6bec8', '#c8a048', '#2c3138', '#d4dce4'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Micro-surface roughness calibrated for enamel, brass, ceramic, or linen.',
    min: 0.12,
    max: 0.92,
    step: 0.02,
    defaultValue: 0.36,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural weave or brushed metal tiling density.',
    min: 0.6,
    max: 2.8,
    step: 0.1,
    defaultValue: 1.2,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Overall sheen profile for the lamp housing.',
    defaultValue: 'satin',
    choices: FINISH_CHOICES,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Edge Wear',
    description: 'Controlled patina along edges, rim, and adjustment joints.',
    min: 0.0,
    max: 0.85,
    step: 0.05,
    defaultValue: 0.06,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Subtle organic tonal variance across parts.',
    min: 0.0,
    max: 0.3,
    step: 0.02,
    defaultValue: 0.04,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const DESK_LAMP_DEFAULT_PARAMETERS: DeskLampParameters = {
  lampStyle: 'articulated-architect',
  shadeShape: 'cone',
  baseShape: 'round',
  heightMeters: 0.48,
  baseRadiusMeters: 0.095,
  shadeRadiusMeters: 0.09,
  shadeHeightMeters: 0.15,
  armReachMeters: 0.22,
  armAngleDegrees: 22,
  upperArmAngleDegrees: 36,
  headTiltDegrees: 28,
  hasExposedSprings: false,
  hasPullChain: false,
  isLit: true,
  emissiveStrength: 1.35,
  glowColor: '#ffdca2',
  bodyMaterial: 'metal-painted',
  bodyColor: '#2f3942',
  shadeMaterial: 'metal-painted',
  shadeColor: '#2f3942',
  hardwareMaterial: 'metal-chrome',
  hardwareColor: '#b6bec8',
  roughness: 0.36,
  textureScale: 1.2,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.04,
};

export interface DeskLampPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<DeskLampParameters>;
}

export const DESK_LAMP_PRESETS: readonly DeskLampPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Abajur de mesa neutro com haste reta, base redonda e cúpula cilíndrica cinza limpa para customização.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-base-neutral',
    parameters: {
      lampStyle: 'classic-shade',
      shadeShape: 'cylinder',
      baseShape: 'round',
      heightMeters: 0.44,
      baseRadiusMeters: 0.085,
      shadeRadiusMeters: 0.11,
      shadeHeightMeters: 0.16,
      armReachMeters: 0.0,
      armAngleDegrees: 0,
      upperArmAngleDegrees: 36,
      headTiltDegrees: 0,
      isLit: true,
      emissiveStrength: 1.1,
      glowColor: '#ffe7be',
      bodyMaterial: 'metal-painted',
      bodyColor: '#8d95a0',
      shadeMaterial: 'fabric-woven',
      shadeColor: '#d7dce2',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#7c8591',
      roughness: 0.56,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'architect-studio-lamp',
    name: 'Luminária Arquiteto Articulada',
    description: 'Clássica luminária de estúdio com braço duplo articulado, cúpula cônica grafite e juntas cromadas.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-architect-studio',
    parameters: {
      lampStyle: 'articulated-architect',
      shadeShape: 'cone',
      baseShape: 'round',
      heightMeters: 0.48,
      baseRadiusMeters: 0.095,
      shadeRadiusMeters: 0.09,
      shadeHeightMeters: 0.15,
      armReachMeters: 0.22,
      armAngleDegrees: 22,
      upperArmAngleDegrees: 36,
      headTiltDegrees: 28,
      isLit: true,
      emissiveStrength: 1.35,
      glowColor: '#ffdca2',
      bodyMaterial: 'metal-painted',
      bodyColor: '#2f3942',
      shadeMaterial: 'metal-painted',
      shadeColor: '#2f3942',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#b6bec8',
      roughness: 0.36,
      textureScale: 1.2,
      finish: 'satin',
      wearRatio: 0.06,
      colorVariation: 0.04,
    },
  },
  {
    id: 'classic-bedside-abajur',
    name: 'Abajur Clássico de Cabeceira',
    description: 'Abajur com base cerâmica esmaltada azul-ardósia, cúpula de linho creme e detalhe em latão.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-classic-abajur',
    parameters: {
      lampStyle: 'classic-shade',
      shadeShape: 'cone',
      baseShape: 'round',
      heightMeters: 0.46,
      baseRadiusMeters: 0.088,
      shadeRadiusMeters: 0.145,
      shadeHeightMeters: 0.18,
      armReachMeters: 0.0,
      isLit: true,
      emissiveStrength: 1.25,
      glowColor: '#ffda9e',
      bodyMaterial: 'ceramic-glazed',
      bodyColor: '#365269',
      shadeMaterial: 'fabric-woven',
      shadeColor: '#ece1cc',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c8a14c',
      roughness: 0.28,
      textureScale: 1.6,
      finish: 'gloss',
      wearRatio: 0.03,
      colorVariation: 0.04,
    },
  },
  {
    id: 'midcentury-mushroom',
    name: 'Luminária Cogumelo Mid-Century',
    description: 'Ícone escultural em domo hemisférico terracota brilhante sobre haste afunilada com difusor interno suave.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-mushroom',
    parameters: {
      lampStyle: 'mushroom-dome',
      shadeShape: 'dome',
      baseShape: 'round',
      heightMeters: 0.38,
      baseRadiusMeters: 0.085,
      shadeRadiusMeters: 0.145,
      shadeHeightMeters: 0.13,
      armReachMeters: 0.0,
      isLit: true,
      emissiveStrength: 1.4,
      glowColor: '#ffe0a8',
      bodyMaterial: 'metal-painted',
      bodyColor: '#c7572d',
      shadeMaterial: 'metal-painted',
      shadeColor: '#c7572d',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cfd6de',
      roughness: 0.22,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.02,
      colorVariation: 0.03,
    },
  },
  {
    id: 'library-banker-green',
    name: 'Luminária de Banqueiro Esmeralda',
    description: 'Tradicional luminária de biblioteca em latão envelhecido com calha de vidro verde-esmeralda e base escalonada.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-banker-green',
    parameters: {
      lampStyle: 'banker',
      shadeShape: 'banker-trough',
      baseShape: 'weighted-square',
      heightMeters: 0.42,
      baseRadiusMeters: 0.09,
      shadeRadiusMeters: 0.115,
      shadeHeightMeters: 0.09,
      armReachMeters: 0.09,
      armAngleDegrees: 0,
      upperArmAngleDegrees: 54,
      headTiltDegrees: 18,
      isLit: true,
      emissiveStrength: 1.45,
      glowColor: '#fff0be',
      bodyMaterial: 'fantasy-ornate',
      bodyColor: '#c49a44',
      shadeMaterial: 'glass-clear',
      shadeColor: '#196f47',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#cfa74e',
      roughness: 0.28,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.1,
      colorVariation: 0.04,
    },
  },
  {
    id: 'minimal-desk-clamp',
    name: 'Luminária Grampo de Prancheta',
    description: 'Luminária técnica compacta com grampo de mesa, braço articulado longo e cúpula metálica fosca.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-clamp',
    parameters: {
      lampStyle: 'articulated-architect',
      shadeShape: 'cone',
      baseShape: 'clamp',
      heightMeters: 0.56,
      baseRadiusMeters: 0.075,
      shadeRadiusMeters: 0.085,
      shadeHeightMeters: 0.14,
      armReachMeters: 0.26,
      armAngleDegrees: 28,
      upperArmAngleDegrees: 32,
      headTiltDegrees: 34,
      isLit: true,
      emissiveStrength: 1.5,
      glowColor: '#e8f3ff',
      bodyMaterial: 'metal-steel',
      bodyColor: '#363b42',
      shadeMaterial: 'metal-painted',
      shadeColor: '#d6dce2',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#c2cad3',
      roughness: 0.34,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.06,
      colorVariation: 0.03,
    },
  },
  {
    id: 'atompunk-cosmos-lamp',
    name: 'Luminária Cosmos Atompunk',
    description: 'Luminária cogumelo Space-Age em concha creme brilhante, cúpula laranja queimado, base cromada e luz âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-atompunk-cosmos',
    parameters: {
      lampStyle: 'mushroom-dome',
      shadeShape: 'dome',
      baseShape: 'round',
      heightMeters: 0.42,
      baseRadiusMeters: 0.095,
      shadeRadiusMeters: 0.15,
      shadeHeightMeters: 0.13,
      armReachMeters: 0.0,
      isLit: true,
      emissiveStrength: 1.55,
      glowColor: '#ffb85c',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      shadeMaterial: 'plastic-molded',
      shadeColor: '#ca4b16',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      roughness: 0.24,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.02,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-edison-lamp',
    name: 'Luminária Edison Steampunk',
    description: 'Luminária articulada em latão e cobre polido com bulbo Edison enjaulado, engrenagem no cotovelo e manômetro na base.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-steampunk-edison',
    parameters: {
      lampStyle: 'articulated-architect',
      shadeShape: 'cone',
      baseShape: 'weighted-square',
      heightMeters: 0.5,
      baseRadiusMeters: 0.1,
      shadeRadiusMeters: 0.095,
      shadeHeightMeters: 0.14,
      armReachMeters: 0.2,
      armAngleDegrees: 18,
      upperArmAngleDegrees: 38,
      headTiltDegrees: 24,
      isLit: true,
      emissiveStrength: 1.65,
      glowColor: '#ffa23c',
      bodyMaterial: 'fantasy-ornate',
      bodyColor: '#9e4d27',
      shadeMaterial: 'fantasy-ornate',
      shadeColor: '#c49844',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.34,
      textureScale: 1.1,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.06,
    },
  },
  {
    id: 'anglepoise-studio-cream',
    name: 'Luminária Anglepoise Molas Aparentes',
    description: 'Clássica luminária de arquiteto estilo Anglepoise em creme acetinado com molas externas visíveis, cúpula cônica e ferragens cromadas.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-anglepoise-cream',
    parameters: {
      lampStyle: 'articulated-architect',
      shadeShape: 'cone',
      baseShape: 'round',
      heightMeters: 0.52,
      baseRadiusMeters: 0.1,
      shadeRadiusMeters: 0.09,
      shadeHeightMeters: 0.15,
      armReachMeters: 0.24,
      armAngleDegrees: 24,
      upperArmAngleDegrees: 34,
      headTiltDegrees: 30,
      hasExposedSprings: true,
      hasPullChain: false,
      isLit: true,
      emissiveStrength: 1.4,
      glowColor: '#ffe0a8',
      bodyMaterial: 'metal-painted',
      bodyColor: '#e8dfc8',
      shadeMaterial: 'metal-painted',
      shadeColor: '#e8dfc8',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cfd7df',
      roughness: 0.28,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
      colorVariation: 0.03,
    },
  },
  {
    id: 'modern-led-task-bar',
    name: 'Luminária Linear LED Arquitetônica',
    description: 'Luminária cantilever contemporânea com barra difusora LED linear horizontal, haste inclinada e base quadrada escalonada.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-lamp-linear-led-bar',
    parameters: {
      lampStyle: 'linear-bar',
      shadeShape: 'linear-bar',
      baseShape: 'weighted-square',
      heightMeters: 0.44,
      baseRadiusMeters: 0.085,
      shadeRadiusMeters: 0.16,
      shadeHeightMeters: 0.08,
      armReachMeters: 0.2,
      armAngleDegrees: 16,
      upperArmAngleDegrees: 30,
      headTiltDegrees: 14,
      hasExposedSprings: false,
      hasPullChain: false,
      isLit: true,
      emissiveStrength: 1.55,
      glowColor: '#fff0d6',
      bodyMaterial: 'metal-steel',
      bodyColor: '#23272e',
      shadeMaterial: 'metal-steel',
      shadeColor: '#23272e',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#aeb7c2',
      roughness: 0.32,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.02,
      colorVariation: 0.02,
    },
  },
] as const;

export function createDefaultDeskLampRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<DeskLampParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: DESK_LAMP_GENERATOR_ID,
    generatorVersion: DESK_LAMP_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    presetId: 'architect-studio-lamp',
    parameters: { ...DESK_LAMP_DEFAULT_PARAMETERS },
  });
}

export function validateDeskLampSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  const lampStyle = String(parameters['lampStyle']);
  const baseShape = String(parameters['baseShape']);
  const height = Number(parameters['heightMeters']);
  const baseR = Number(parameters['baseRadiusMeters']);
  const shadeR = Number(parameters['shadeRadiusMeters']);
  const shadeH = Number(parameters['shadeHeightMeters']);
  const armReach = Number(parameters['armReachMeters']);

  if (
    baseShape === 'clamp' &&
    (lampStyle === 'classic-shade' || lampStyle === 'mushroom-dome')
  ) {
    diagnostics.push({
      code: 'DESK_LAMP_CLAMP_INCOMPATIBLE_STYLE',
      severity: 'error',
      path: 'parameters.baseShape',
      relatedPaths: ['parameters.lampStyle'],
      message:
        'A base tipo grampo de prancheta não tem área de apoio suficiente para sustentar corpos largos de abajur clássico ou luminária cogumelo sem sobras ou elementos flutuantes.',
      hint:
        'Altere a Base para Disco Redondo ou Base Quadrada Escalonada, ou troque o estilo para Arquiteto Articulado ou Banqueiro.',
    });
  }

  if (
    (lampStyle === 'classic-shade' || lampStyle === 'mushroom-dome') &&
    baseShape !== 'clamp' &&
    baseR < 0.075
  ) {
    diagnostics.push({
      code: 'DESK_LAMP_BASE_TOO_NARROW',
      severity: 'error',
      path: 'parameters.baseRadiusMeters',
      relatedPaths: ['parameters.lampStyle', 'parameters.baseShape'],
      message: `O raio da base (${(baseR * 100).toFixed(1)} cm) é estreito demais para acomodar o corpo da luminária e o interruptor/acessórios sem sobreposição.`,
      hint: 'Aumente o Raio da Base para pelo menos 0.075 m (7,5 cm).',
    });
  }

  if (baseShape === 'clamp' && baseR < 0.065) {
    diagnostics.push({
      code: 'DESK_LAMP_BASE_TOO_NARROW',
      severity: 'error',
      path: 'parameters.baseRadiusMeters',
      relatedPaths: ['parameters.baseShape'],
      message: `O grampo de mesa (raio ${(baseR * 100).toFixed(1)} cm) é pequeno demais para comportar a haste, o parafuso de aperto e o interruptor sem sobreposição.`,
      hint: 'Aumente o Raio da Base para pelo menos 0.065 m (6,5 cm).',
    });
  }

  if (shadeH > height * 0.55) {
    diagnostics.push({
      code: 'DESK_LAMP_SHADE_TOO_TALL',
      severity: 'error',
      path: 'parameters.shadeHeightMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: `A altura da cúpula (${(shadeH * 100).toFixed(0)} cm) ocupa mais de 55% da altura total (${(height * 100).toFixed(0)} cm), comprometendo a folga sobre a mesa.`,
      hint: `Reduza a Altura da Cúpula para no máximo ${(height * 0.55).toFixed(2)} m ou aumente a Altura Total da luminária.`,
    });
  }

  if (shadeR > height * 0.48) {
    diagnostics.push({
      code: 'DESK_LAMP_SHADE_TOO_WIDE',
      severity: 'error',
      path: 'parameters.shadeRadiusMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: `O raio da cúpula (${(shadeR * 100).toFixed(1)} cm) é largo demais para a altura atual (${(height * 100).toFixed(0)} cm).`,
      hint: `Reduza o Raio da Cúpula para no máximo ${(height * 0.48).toFixed(2)} m ou aumente a Altura Total.`,
    });
  }

  if (
    lampStyle === 'articulated-architect' ||
    lampStyle === 'gooseneck' ||
    lampStyle === 'linear-bar'
  ) {
    if (armReach > height * 0.85) {
      diagnostics.push({
        code: 'DESK_LAMP_REACH_TOO_LONG',
        severity: 'error',
        path: 'parameters.armReachMeters',
        relatedPaths: ['parameters.heightMeters'],
        message: `O alcance horizontal do braço (${armReach.toFixed(2)} m) excede 85% da altura total (${height.toFixed(2)} m).`,
        hint: `Reduza o Alcance do Braço para no máximo ${(height * 0.85).toFixed(2)} m ou aumente a Altura Total.`,
      });
    }
    if (baseShape !== 'clamp' && baseR < armReach * 0.24) {
      diagnostics.push({
        code: 'DESK_LAMP_BASE_UNSTABLE',
        severity: 'error',
        path: 'parameters.baseRadiusMeters',
        relatedPaths: ['parameters.armReachMeters', 'parameters.baseShape'],
        message: `A base (raio ${(baseR * 100).toFixed(1)} cm) é estreita demais para sustentar o braço projetado em ${(armReach * 100).toFixed(0)} cm sem tombar.`,
        hint: `Aumente o Raio da Base para pelo menos ${(armReach * 0.24).toFixed(3)} m ou reduza o Alcance do Braço.`,
      });
    }
  } else if (lampStyle === 'banker' && baseShape !== 'clamp') {
    const minBankerBaseR = Math.max(0.075, armReach * 0.24);
    if (baseR < minBankerBaseR) {
      diagnostics.push({
        code: 'DESK_LAMP_BASE_UNSTABLE',
        severity: 'error',
        path: 'parameters.baseRadiusMeters',
        relatedPaths: ['parameters.armReachMeters', 'parameters.baseShape'],
        message: `A base (raio ${(baseR * 100).toFixed(1)} cm) é estreita demais para sustentar a luminária de banqueiro e seus controles sem sobreposição ou tombamento.`,
        hint: `Aumente o Raio da Base para pelo menos ${minBankerBaseR.toFixed(3)} m ou reduza o Alcance do Braço.`,
      });
    }
  }

  return diagnostics;
}
