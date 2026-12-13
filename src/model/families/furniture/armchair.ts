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

export const ARMCHAIR_GENERATOR_ID = 'furniture.armchair';
export const ARMCHAIR_GENERATOR_VERSION = 1;

export type ArmchairStyle = 'club' | 'wingback' | 'midcentury-shell' | 'modern-tub' | 'egg-pod';
export type ArmchairBaseStyle =
  | 'tapered-wood'
  | 'metal-sled'
  | 'swivel-pedestal'
  | 'four-star-swivel'
  | 'bun-feet';
export type ArmchairArmStyle = 'rolled' | 'track' | 'sloped' | 'wood-frame';

export interface ArmchairParameters extends ParameterRecord {
  readonly armchairStyle: ArmchairStyle;
  readonly baseStyle: ArmchairBaseStyle;
  readonly armStyle: ArmchairArmStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly seatHeightMeters: number;
  readonly backHeightMeters: number;
  readonly legHeightMeters: number;
  readonly backReclineDegrees: number;
  readonly hasLumbarPillow: boolean;
  readonly hasOttoman: boolean;
  readonly hasTufting: boolean;
  readonly hasPiping: boolean;
  readonly upholsteryMaterial: MaterialPresetId;
  readonly upholsteryColor: string;
  readonly frameMaterial: MaterialPresetId;
  readonly frameColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const UPHOLSTERY_MATERIAL_CHOICES = [
  { value: 'fabric-woven', label: 'Woven Fabric / Velvet', weight: 3.2 },
  { value: 'leather-grain', label: 'Full-Grain Leather', weight: 2.8 },
  { value: 'plastic-molded', label: 'Molded Shell', weight: 1.0 },
] as const;

const FRAME_MATERIAL_CHOICES = [
  { value: 'wood-dark', label: 'Dark Walnut', weight: 3.0 },
  { value: 'wood-light', label: 'Light Oak', weight: 2.8 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.4 },
  { value: 'metal-iron', label: 'Matte Black Steel', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.8 },
  { value: 'plastic-molded', label: 'Molded Shell / Polymer', weight: 1.4 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'fabric-woven', label: 'Accent Fabric', weight: 3.0 },
  { value: 'leather-grain', label: 'Contrast Leather', weight: 2.0 },
  { value: 'fantasy-ornate', label: 'Aged Brass Trim', weight: 1.6 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.4 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 3.0 },
  { value: 'satin', label: 'Satin', weight: 2.8 },
  { value: 'gloss', label: 'Gloss', weight: 1.0 },
  { value: 'raw', label: 'Raw', weight: 0.8 },
] as const;

export const ARMCHAIR_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'armchairStyle',
    type: 'enum',
    label: 'Armchair Silhouette',
    description: 'Structural architecture: deep club, reading wingback, molded mid-century shell, curved barrel tub, or enveloping egg pod.',
    defaultValue: 'club',
    choices: [
      { value: 'club', label: 'Classic Club Armchair', weight: 2.8 },
      { value: 'wingback', label: 'Reading Wingback', weight: 2.2 },
      { value: 'midcentury-shell', label: 'Mid-Century Lounge Shell', weight: 2.2 },
      { value: 'modern-tub', label: 'Modern Curved Tub', weight: 2.0 },
      { value: 'egg-pod', label: 'Sculptural Egg Pod', weight: 1.5 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'baseStyle',
    type: 'enum',
    label: 'Base / Legs',
    description: 'Lower support architecture grounded on the floor.',
    defaultValue: 'tapered-wood',
    choices: [
      { value: 'tapered-wood', label: 'Splayed Tapered Legs', weight: 2.8 },
      { value: 'metal-sled', label: 'Tubular Metal Sled', weight: 2.0 },
      { value: 'swivel-pedestal', label: 'Swivel Pedestal Base', weight: 1.8 },
      { value: 'four-star-swivel', label: '4-Star Cast Swivel Base', weight: 1.8 },
      { value: 'bun-feet', label: 'Turned Bun Feet', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['armchairStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'armStyle',
    type: 'enum',
    label: 'Armrest Profile',
    description: 'Arm shape for club and wingback silhouettes.',
    defaultValue: 'track',
    choices: [
      { value: 'track', label: 'Tailored Track Arms', weight: 2.8 },
      { value: 'rolled', label: 'Rolled Club Arms', weight: 2.4 },
      { value: 'sloped', label: 'Sloped Lounge Arms', weight: 2.2 },
      { value: 'wood-frame', label: 'Exposed Timber Arms', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['armchairStyle'] === 'club' || p['armchairStyle'] === 'wingback',
    dependencies: ['armchairStyle'],
    subSeedComponent: 'structure',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Overall Width',
    description: 'Total armchair width across arms.',
    unit: 'm',
    min: 0.68,
    max: 1.12,
    step: 0.02,
    defaultValue: 0.84,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Overall Depth',
    description: 'Front-to-back lounge depth.',
    unit: 'm',
    min: 0.68,
    max: 1.05,
    step: 0.02,
    defaultValue: 0.84,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'seatHeightMeters',
    type: 'float',
    label: 'Seat Height',
    description: 'Height from floor to top of seat cushion.',
    unit: 'm',
    min: 0.36,
    max: 0.5,
    step: 0.01,
    defaultValue: 0.44,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['legHeightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'backHeightMeters',
    type: 'float',
    label: 'Total Back Height',
    description: 'Height from floor to top of backrest crown.',
    unit: 'm',
    min: 0.72,
    max: 1.14,
    step: 0.02,
    defaultValue: 0.86,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['armchairStyle', 'seatHeightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'legHeightMeters',
    type: 'float',
    label: 'Leg / Base Height',
    description: 'Clearance between floor and underside of seat deck.',
    unit: 'm',
    min: 0.06,
    max: 0.28,
    step: 0.01,
    defaultValue: 0.16,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle', 'seatHeightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'backReclineDegrees',
    type: 'float',
    label: 'Backrest Recline',
    description: 'Ergonomic rearward tilt angle of the backrest.',
    unit: '°',
    min: 6,
    max: 24,
    step: 1,
    defaultValue: 13,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'structure',
  },
  {
    key: 'hasLumbarPillow',
    type: 'bool',
    label: 'Accent Lumbar Pillow',
    description: 'Adds a soft lofted lumbar cushion seated naturally against the backrest.',
    defaultValue: true,
    trueWeight: 0.6,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasOttoman',
    type: 'bool',
    label: 'Matching Lounge Ottoman',
    description: 'Pairs the armchair with a matching coordinated footrest ottoman grounded in front of the seat.',
    defaultValue: false,
    trueWeight: 0.25,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasTufting',
    type: 'bool',
    label: 'Button Tufting',
    description: 'Adds tailored recessed button tufts across the inner backrest cushion.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    visibleWhen: (p) =>
      p['armchairStyle'] === 'club' ||
      p['armchairStyle'] === 'wingback' ||
      p['armchairStyle'] === 'midcentury-shell',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['armchairStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasPiping',
    type: 'bool',
    label: 'Tailored Cushion Piping',
    description: 'Adds contrasted stitched welt cord edging around the seat cushion perimeter.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'upholsteryMaterial',
    type: 'material',
    label: 'Upholstery Material',
    description: 'Primary cushion and body upholstery.',
    defaultValue: 'fabric-woven',
    choices: UPHOLSTERY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'upholsteryColor',
    type: 'color',
    label: 'Upholstery Color',
    description: 'Base albedo color for seat and back upholstery.',
    defaultValue: '#395c50',
    palette: ['#395c50', '#8d4c2c', '#d7cfc2', '#31445c', '#7b3230', '#5a5f66', '#c29245'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'frameMaterial',
    type: 'material',
    label: 'Frame / Legs Material',
    description: 'Material for legs, pedestal, exposed wood arms, or outer plywood shell.',
    defaultValue: 'wood-dark',
    choices: FRAME_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'frameColor',
    type: 'color',
    label: 'Frame / Legs Color',
    description: 'Base albedo tint for legs and exposed wood/metal structure.',
    defaultValue: '#5e3d28',
    palette: ['#5e3d28', '#c8a06e', '#2c3037', '#d2d8df', '#7d5638', '#42464d'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Pillow / Accent Material',
    description: 'Material for the accent lumbar pillow and trim buttons.',
    defaultValue: 'fabric-woven',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Pillow / Accent Color',
    description: 'Contrast tint for the lumbar pillow and trim details.',
    defaultValue: '#d8b67b',
    palette: ['#d8b67b', '#dcd5c7', '#b55638', '#4a6b7c', '#c39748', '#2f343c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global roughness override for upholstery and frame.',
    min: 0.18,
    max: 0.94,
    step: 0.02,
    defaultValue: 0.72,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural weave/leather/grain scale.',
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
    description: 'Topcoat finish.',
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
    label: 'Wear / Patina',
    description: 'Natural crease wear and edge patina.',
    min: 0,
    max: 0.85,
    step: 0.05,
    defaultValue: 0.08,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Subtle tonal shift across upholstery panels.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.06,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
] as const;

export const ARMCHAIR_DEFAULT_PARAMETERS: ArmchairParameters = {
  armchairStyle: 'club',
  baseStyle: 'tapered-wood',
  armStyle: 'track',
  widthMeters: 0.84,
  depthMeters: 0.84,
  seatHeightMeters: 0.44,
  backHeightMeters: 0.86,
  legHeightMeters: 0.16,
  backReclineDegrees: 13,
  hasLumbarPillow: true,
  hasOttoman: false,
  hasTufting: false,
  hasPiping: false,
  upholsteryMaterial: 'fabric-woven',
  upholsteryColor: '#395c50',
  frameMaterial: 'wood-dark',
  frameColor: '#5e3d28',
  accentMaterial: 'fabric-woven',
  accentColor: '#d8b67b',
  roughness: 0.72,
  textureScale: 1.0,
  finish: 'matte',
  wearRatio: 0.08,
  colorVariation: 0.06,
};

export function validateArmchairSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<ArmchairParameters>;
  const style = p.armchairStyle ?? 'club';
  const base = p.baseStyle ?? 'tapered-wood';
  const seatH = typeof p.seatHeightMeters === 'number' ? p.seatHeightMeters : 0.44;
  const backH = typeof p.backHeightMeters === 'number' ? p.backHeightMeters : 0.86;
  const legH = typeof p.legHeightMeters === 'number' ? p.legHeightMeters : 0.16;

  if (seatH < legH + 0.14) {
    diagnostics.push({
      code: 'ARMCHAIR_SEAT_DECK_TOO_THIN',
      severity: 'error',
      path: 'parameters.legHeightMeters',
      relatedPaths: ['parameters.seatHeightMeters'],
      message: `A altura das pernas (${legH.toFixed(2)} m) deixa menos de 0.14 m para o deck e almofada do assento (altura do assento ${seatH.toFixed(2)} m).`,
      hint: `Reduza a altura das pernas para no máximo ${(seatH - 0.15).toFixed(2)} m ou aumente a altura do assento.`,
    });
  }

  if (backH < seatH + 0.28) {
    diagnostics.push({
      code: 'ARMCHAIR_BACK_TOO_LOW',
      severity: 'error',
      path: 'parameters.backHeightMeters',
      relatedPaths: ['parameters.seatHeightMeters'],
      message: `O encosto (${backH.toFixed(2)} m) precisa subir pelo menos 0.28 m acima do assento (${seatH.toFixed(2)} m).`,
      hint: `Aumente a altura do encosto para pelo menos ${(seatH + 0.32).toFixed(2)} m.`,
    });
  }

  if (style === 'wingback' && backH < 0.92) {
    diagnostics.push({
      code: 'ARMCHAIR_WINGBACK_NEEDS_TALL_BACK',
      severity: 'error',
      path: 'parameters.backHeightMeters',
      relatedPaths: ['parameters.armchairStyle'],
      message: `Poltronas Wingback exigem encosto alto (mínimo 0.92 m; atual ${backH.toFixed(2)} m) para acomodar as abas laterais.`,
      hint: 'Aumente a altura total do encosto para pelo menos 0.96 m ou troque o estilo para Club ou Tub.',
    });
  }

  if (style === 'egg-pod' && backH < 0.94) {
    diagnostics.push({
      code: 'ARMCHAIR_EGG_POD_NEEDS_TALL_BACK',
      severity: 'error',
      path: 'parameters.backHeightMeters',
      relatedPaths: ['parameters.armchairStyle'],
      message: `Poltronas Egg Pod exigem concha envolvente alta (mínimo 0.94 m; atual ${backH.toFixed(2)} m) acima da cabeça.`,
      hint: 'Aumente a altura total do encosto para pelo menos 0.98 m ou selecione outro estilo de poltrona.',
    });
  }

  if (base === 'bun-feet' && legH > 0.15) {
    diagnostics.push({
      code: 'ARMCHAIR_BUN_FEET_TOO_TALL',
      severity: 'error',
      path: 'parameters.legHeightMeters',
      relatedPaths: ['parameters.baseStyle'],
      message: `Pés torneados baixos (bun feet) suportam até 0.15 m de altura (atual ${legH.toFixed(2)} m).`,
      hint: 'Reduza a altura dos pés para no máximo 0.14 m ou troque a base para pernas cônicas.',
    });
  }

  return diagnostics;
}

export interface ArmchairPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<ArmchairParameters>;
}

export const ARMCHAIR_PRESETS: readonly ArmchairPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Poltrona neutra limpa com braços retos, almofada única e 4 pernas cônicas sem adereços extras.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'armchair-base-neutral-01',
    parameters: {
      armchairStyle: 'club',
      baseStyle: 'tapered-wood',
      armStyle: 'track',
      widthMeters: 0.82,
      depthMeters: 0.82,
      seatHeightMeters: 0.43,
      backHeightMeters: 0.84,
      legHeightMeters: 0.16,
      backReclineDegrees: 12,
      hasLumbarPillow: false,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#b9b4aa',
      frameMaterial: 'wood-light',
      frameColor: '#b8946b',
      accentMaterial: 'fabric-woven',
      accentColor: '#9c968b',
      roughness: 0.78,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'heritage-leather-club',
    name: 'Heritage Cognac Leather Club',
    description: 'Deep cognac leather club armchair with rolled arms, lofted cushion, and turned dark walnut bun feet.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'armchair-leather-club-02',
    parameters: {
      armchairStyle: 'club',
      baseStyle: 'bun-feet',
      armStyle: 'rolled',
      widthMeters: 0.92,
      depthMeters: 0.9,
      seatHeightMeters: 0.44,
      backHeightMeters: 0.86,
      legHeightMeters: 0.1,
      backReclineDegrees: 13,
      hasLumbarPillow: true,
      upholsteryMaterial: 'leather-grain',
      upholsteryColor: '#8d4c2c',
      frameMaterial: 'wood-dark',
      frameColor: '#4a2e1d',
      accentMaterial: 'fabric-woven',
      accentColor: '#d7c8ab',
      roughness: 0.46,
      finish: 'satin',
      wearRatio: 0.18,
    },
  },
  {
    id: 'emerald-velvet-wingback',
    name: 'Emerald Velvet Wingback',
    description: 'Tall reading wingback armchair upholstered in deep forest velvet with swept side wings and walnut tapered legs.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'armchair-emerald-wingback-03',
    parameters: {
      armchairStyle: 'wingback',
      baseStyle: 'tapered-wood',
      armStyle: 'sloped',
      widthMeters: 0.84,
      depthMeters: 0.86,
      seatHeightMeters: 0.45,
      backHeightMeters: 1.06,
      legHeightMeters: 0.18,
      backReclineDegrees: 14,
      hasLumbarPillow: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#255246',
      frameMaterial: 'wood-dark',
      frameColor: '#543522',
      accentMaterial: 'fabric-woven',
      accentColor: '#d6b06c',
      roughness: 0.8,
      wearRatio: 0.06,
    },
  },
  {
    id: 'midcentury-walnut-shell',
    name: 'Mid-Century Molded Shell Lounge',
    description: 'Curved walnut plywood lounge shell cradling plush espresso leather pads over a brushed chrome swivel pedestal.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'armchair-midcentury-shell-04',
    parameters: {
      armchairStyle: 'midcentury-shell',
      baseStyle: 'swivel-pedestal',
      armStyle: 'sloped',
      widthMeters: 0.84,
      depthMeters: 0.86,
      seatHeightMeters: 0.42,
      backHeightMeters: 0.86,
      legHeightMeters: 0.2,
      backReclineDegrees: 17,
      hasLumbarPillow: false,
      upholsteryMaterial: 'leather-grain',
      upholsteryColor: '#2d2927',
      frameMaterial: 'wood-dark',
      frameColor: '#6f472d',
      accentMaterial: 'metal-chrome',
      accentColor: '#d9dfe6',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.08,
    },
  },
  {
    id: 'boucle-modern-tub',
    name: 'Cream Bouclé Modern Tub',
    description: 'Sculptural wrap-around barrel tub armchair in warm cream bouclé fabric over matte black metal sled runners.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'armchair-boucle-tub-05',
    parameters: {
      armchairStyle: 'modern-tub',
      baseStyle: 'metal-sled',
      armStyle: 'sloped',
      widthMeters: 0.78,
      depthMeters: 0.78,
      seatHeightMeters: 0.43,
      backHeightMeters: 0.78,
      legHeightMeters: 0.18,
      backReclineDegrees: 10,
      hasLumbarPillow: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#dfd7c8',
      frameMaterial: 'metal-iron',
      frameColor: '#252930',
      accentMaterial: 'fabric-woven',
      accentColor: '#b56a46',
      roughness: 0.86,
      wearRatio: 0.04,
    },
  },
  {
    id: 'scandi-oak-woodframe',
    name: 'Scandi Oak Exposed-Frame Armchair',
    description: 'Airy Scandinavian lounge chair with solid light oak exposed armrests, side stretchers, and slate-blue wool cushions.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'armchair-scandi-oak-06',
    parameters: {
      armchairStyle: 'club',
      baseStyle: 'tapered-wood',
      armStyle: 'wood-frame',
      widthMeters: 0.76,
      depthMeters: 0.8,
      seatHeightMeters: 0.42,
      backHeightMeters: 0.82,
      legHeightMeters: 0.2,
      backReclineDegrees: 15,
      hasLumbarPillow: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#48627a',
      frameMaterial: 'wood-light',
      frameColor: '#cfa977',
      accentMaterial: 'fabric-woven',
      accentColor: '#e2d7c2',
      roughness: 0.74,
      wearRatio: 0.04,
    },
  },
  {
    id: 'atompunk-pod-lounge',
    name: 'Poltrona Cápsula Atompunk',
    description: 'Poltrona Space-Age com concha branca moldada, estofado laranja-coral, base giratória cromada e friso orbital.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'armchair-atompunk-07',
    parameters: {
      armchairStyle: 'midcentury-shell',
      baseStyle: 'swivel-pedestal',
      armStyle: 'sloped',
      widthMeters: 0.86,
      depthMeters: 0.86,
      seatHeightMeters: 0.43,
      backHeightMeters: 0.88,
      legHeightMeters: 0.2,
      backReclineDegrees: 16,
      hasLumbarPillow: true,
      upholsteryMaterial: 'leather-grain',
      upholsteryColor: '#e36b32',
      frameMaterial: 'plastic-molded',
      frameColor: '#f1eee8',
      accentMaterial: 'metal-chrome',
      accentColor: '#e4e9ee',
      roughness: 0.34,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-victorian-club',
    name: 'Poltrona Vitoriana Steampunk',
    description: 'Poltrona wingback de couro bordô envelhecido com estrutura em mogno, engrenagem de latão lateral e manômetro no rodapé.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'armchair-steampunk-08',
    parameters: {
      armchairStyle: 'wingback',
      baseStyle: 'bun-feet',
      armStyle: 'rolled',
      widthMeters: 0.9,
      depthMeters: 0.88,
      seatHeightMeters: 0.44,
      backHeightMeters: 1.04,
      legHeightMeters: 0.1,
      backReclineDegrees: 13,
      hasLumbarPillow: true,
      upholsteryMaterial: 'leather-grain',
      upholsteryColor: '#5e231f',
      frameMaterial: 'wood-dark',
      frameColor: '#45281a',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c39748',
      roughness: 0.48,
      finish: 'satin',
      wearRatio: 0.26,
    },
  },
  {
    id: 'eames-lounge-ottoman',
    name: 'Poltrona Lounge & Puff Executivo',
    description: 'Clássico lounge com concha em nogueira moldada, almofadas capitonê em couro preto, base giratória 4 pontas e puff apoia-pés.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'armchair-eames-lounge-09',
    parameters: {
      armchairStyle: 'midcentury-shell',
      baseStyle: 'four-star-swivel',
      armStyle: 'sloped',
      widthMeters: 0.86,
      depthMeters: 0.88,
      seatHeightMeters: 0.42,
      backHeightMeters: 0.86,
      legHeightMeters: 0.18,
      backReclineDegrees: 18,
      hasLumbarPillow: false,
      hasOttoman: true,
      hasTufting: true,
      hasPiping: false,
      upholsteryMaterial: 'leather-grain',
      upholsteryColor: '#232020',
      frameMaterial: 'wood-dark',
      frameColor: '#6b4228',
      accentMaterial: 'metal-chrome',
      accentColor: '#d9dfe6',
      roughness: 0.4,
      finish: 'satin',
      wearRatio: 0.08,
    },
  },
  {
    id: 'midcentury-egg-cocoon',
    name: 'Poltrona Ovo Escultural Giratória',
    description: 'Poltrona Egg envolvente em lã terracota com abas superiores curvas, vivo de acabamento contrastante e base giratória em alumínio.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'armchair-egg-cocoon-10',
    parameters: {
      armchairStyle: 'egg-pod',
      baseStyle: 'four-star-swivel',
      armStyle: 'sloped',
      widthMeters: 0.86,
      depthMeters: 0.84,
      seatHeightMeters: 0.43,
      backHeightMeters: 1.08,
      legHeightMeters: 0.18,
      backReclineDegrees: 15,
      hasLumbarPillow: true,
      hasOttoman: false,
      hasTufting: false,
      hasPiping: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#b55638',
      frameMaterial: 'metal-chrome',
      frameColor: '#d2d8df',
      accentMaterial: 'fabric-woven',
      accentColor: '#d8b67b',
      roughness: 0.78,
      finish: 'matte',
      wearRatio: 0.04,
    },
  },
] as const;

export function createDefaultArmchairRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<ArmchairParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: ARMCHAIR_GENERATOR_ID,
    generatorVersion: ARMCHAIR_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...ARMCHAIR_DEFAULT_PARAMETERS },
  });
}
