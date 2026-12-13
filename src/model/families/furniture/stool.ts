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

export const STOOL_GENERATOR_ID = 'furniture.stool';
export const STOOL_GENERATOR_VERSION = 1;

export type StoolStyle =
  | 'four-legs'
  | 'three-legs'
  | 'pedestal-swivel'
  | 'drafting-screw'
  | 'cantilever-sled';
export type StoolSeatShape = 'round' | 'square' | 'saddle' | 'cushioned-drum' | 'tractor';
export type StoolFootrestStyle = 'ring' | 'double-ring' | 'stretchers';

export interface StoolParameters extends ParameterRecord {
  readonly stoolStyle: StoolStyle;
  readonly seatShape: StoolSeatShape;
  readonly seatHeightMeters: number;
  readonly seatDiameterMeters: number;
  readonly seatThicknessMeters: number;
  readonly legSplayDegrees: number;
  readonly hasFootrest: boolean;
  readonly footrestStyle: StoolFootrestStyle;
  readonly footrestHeightRatio: number;
  readonly hasLowBack: boolean;
  readonly seatMaterial: MaterialPresetId;
  readonly seatColor: string;
  readonly frameMaterial: MaterialPresetId;
  readonly frameColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const SEAT_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.6 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.5 },
  { value: 'leather-grain', label: 'Vinyl / Leather', weight: 2.4 },
  { value: 'fabric-woven', label: 'Woven Fabric', weight: 1.6 },
  { value: 'plastic-molded', label: 'Molded Shell', weight: 1.5 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.2 },
] as const;

const FRAME_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 2.6 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.2 },
  { value: 'metal-iron', label: 'Blackened Iron', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.4 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.6 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.6 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.4 },
  { value: 'metal-iron', label: 'Cast Iron', weight: 2.2 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.0 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.8 },
  { value: 'raw', label: 'Raw', weight: 0.8 },
] as const;

export const STOOL_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'stoolStyle',
    type: 'enum',
    label: 'Stool Architecture',
    description: 'Support structure: four-leg, sculptural three-leg, swivel pedestal, adjustable workshop screw, or cantilever sled.',
    defaultValue: 'four-legs',
    choices: [
      { value: 'four-legs', label: 'Four-Leg Frame', weight: 2.8 },
      { value: 'three-legs', label: 'Three-Leg Tripod', weight: 2.0 },
      { value: 'pedestal-swivel', label: 'Swivel Pedestal', weight: 2.2 },
      { value: 'drafting-screw', label: 'Drafting Screw Spindle', weight: 1.8 },
      { value: 'cantilever-sled', label: 'Cantilever Tubular Sled', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'seatShape',
    type: 'enum',
    label: 'Seat Profile',
    description: 'Seat silhouette: circular top, rounded square, contoured saddle, cushioned diner drum, or sculpted tractor bucket.',
    defaultValue: 'round',
    choices: [
      { value: 'round', label: 'Round Turned Seat', weight: 3.0 },
      { value: 'square', label: 'Rounded Square', weight: 1.8 },
      { value: 'saddle', label: 'Contoured Saddle', weight: 1.8 },
      { value: 'cushioned-drum', label: 'Cushioned Diner Drum', weight: 2.2 },
      { value: 'tractor', label: 'Sculpted Tractor Bucket', weight: 1.5 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['stoolStyle'],
    subSeedComponent: 'topology',
  },
  {
    key: 'seatHeightMeters',
    type: 'float',
    label: 'Seat Height',
    description: 'Total vertical height from floor to top of seat (0.45 m low, 0.65 m counter, 0.76 m bar).',
    unit: 'm',
    min: 0.42,
    max: 0.86,
    step: 0.02,
    defaultValue: 0.72,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'seatDiameterMeters',
    type: 'float',
    label: 'Seat Width / Diameter',
    description: 'Outer seat span across X/Z.',
    unit: 'm',
    min: 0.28,
    max: 0.46,
    step: 0.01,
    defaultValue: 0.36,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'seatThicknessMeters',
    type: 'float',
    label: 'Seat Thickness',
    description: 'Vertical thickness of the seat slab or cushion.',
    unit: 'm',
    min: 0.025,
    max: 0.12,
    step: 0.005,
    defaultValue: 0.04,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['seatShape', 'seatHeightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'legSplayDegrees',
    type: 'float',
    label: 'Leg Splay Angle',
    description: 'Outward stability rake of legs for multi-leg and drafting frames.',
    unit: '°',
    min: 0,
    max: 14,
    step: 1,
    defaultValue: 6,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) =>
      p['stoolStyle'] === 'four-legs' || p['stoolStyle'] === 'three-legs' || p['stoolStyle'] === 'drafting-screw',
    dependencies: ['stoolStyle'],
    subSeedComponent: 'structure',
  },
  {
    key: 'hasFootrest',
    type: 'bool',
    label: 'Footrest Ring / Stretchers',
    description: 'Adds a continuous footrest ring or perimeter stretcher bars connecting the frame.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'structure',
  },
  {
    key: 'footrestStyle',
    type: 'enum',
    label: 'Footrest Profile',
    description: 'Footrest profile: continuous ring, twin double-ring diner rail, or perimeter stretchers.',
    defaultValue: 'ring',
    choices: [
      { value: 'ring', label: 'Single Footrest Ring', weight: 3.0 },
      { value: 'double-ring', label: 'Double-Ring Pub Rail', weight: 1.8 },
      { value: 'stretchers', label: 'Perimeter Stretchers', weight: 2.0 },
    ],
    group: 'structure',
    visibleWhen: (p) => p['hasFootrest'] === true,
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['hasFootrest', 'stoolStyle'],
    subSeedComponent: 'structure',
  },
  {
    key: 'footrestHeightRatio',
    type: 'float',
    label: 'Footrest Height Ratio',
    description: 'Vertical fraction of leg span where the footrest ring sits.',
    unit: '×',
    min: 0.22,
    max: 0.46,
    step: 0.02,
    defaultValue: 0.32,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => p['hasFootrest'] === true,
    dependencies: ['hasFootrest', 'seatHeightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'hasLowBack',
    type: 'bool',
    label: 'Low Lumbar Backrest',
    description: 'Adds a contoured low bar backrest mounted to the rear under-seat frame.',
    defaultValue: false,
    trueWeight: 0.3,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'structure',
  },
  {
    key: 'seatMaterial',
    type: 'material',
    label: 'Seat Material',
    description: 'Primary surface material for the seat top or upholstery.',
    defaultValue: 'wood-light',
    choices: SEAT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'seatColor',
    type: 'color',
    label: 'Seat Color',
    description: 'Base albedo tint for the seat.',
    defaultValue: '#c69a67',
    palette: ['#c69a67', '#6c4932', '#b8322a', '#2b3038', '#d6c8b2', '#355c4a', '#2d5a7b'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'frameMaterial',
    type: 'material',
    label: 'Frame Material',
    description: 'Material for legs, pedestal column, and base.',
    defaultValue: 'wood-light',
    choices: FRAME_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'frameColor',
    type: 'color',
    label: 'Frame Color',
    description: 'Base albedo tint for the frame.',
    defaultValue: '#b88c5a',
    palette: ['#b88c5a', '#5c3d29', '#2b2f36', '#c8cfd6', '#d8dde3', '#42474f'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Hardware & Footrest Metal',
    description: 'Material for footrest ring, spindle screw, collars, and mounting plates.',
    defaultValue: 'metal-steel',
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
    description: 'Base tint for footrest ring and metallic fittings.',
    defaultValue: '#a6aeb6',
    palette: ['#a6aeb6', '#d9dfe6', '#b8944a', '#30343b'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global roughness modulation across seat and frame.',
    min: 0.12,
    max: 0.92,
    step: 0.02,
    defaultValue: 0.46,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural wood/leather grain scale.',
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
    description: 'Topcoat specular finish preset.',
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
    description: 'Subtle scuffing along seat edge and footrest.',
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
    description: 'Natural tonal shift across wood planks and metal parts.',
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

export const STOOL_DEFAULT_PARAMETERS: StoolParameters = {
  stoolStyle: 'four-legs',
  seatShape: 'round',
  seatHeightMeters: 0.72,
  seatDiameterMeters: 0.36,
  seatThicknessMeters: 0.04,
  legSplayDegrees: 6,
  hasFootrest: true,
  footrestStyle: 'ring',
  footrestHeightRatio: 0.32,
  hasLowBack: false,
  seatMaterial: 'wood-light',
  seatColor: '#c69a67',
  frameMaterial: 'wood-light',
  frameColor: '#b88c5a',
  hardwareMaterial: 'metal-steel',
  hardwareColor: '#a6aeb6',
  roughness: 0.46,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.08,
  colorVariation: 0.06,
};

export function validateStoolSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<StoolParameters>;
  const seatH = typeof p.seatHeightMeters === 'number' ? p.seatHeightMeters : 0.72;
  const seatD = typeof p.seatDiameterMeters === 'number' ? p.seatDiameterMeters : 0.36;
  const seatT = typeof p.seatThicknessMeters === 'number' ? p.seatThicknessMeters : 0.04;
  const style = p.stoolStyle ?? 'four-legs';
  const shape = p.seatShape ?? 'round';
  const hasFootrest = p.hasFootrest !== false;
  const footRatio = typeof p.footrestHeightRatio === 'number' ? p.footrestHeightRatio : 0.32;

  if (seatT > seatH * 0.28) {
    diagnostics.push({
      code: 'STOOL_SEAT_TOO_THICK',
      severity: 'error',
      path: 'parameters.seatThicknessMeters',
      relatedPaths: ['parameters.seatHeightMeters'],
      message: `A espessura do assento (${seatT.toFixed(3)} m) é grande demais para a altura total da banqueta (${seatH.toFixed(2)} m).`,
      hint: `Reduza a espessura do assento para no máximo ${(seatH * 0.25).toFixed(3)} m ou aumente a altura da banqueta.`,
    });
  }

  if (style === 'drafting-screw' && shape === 'saddle') {
    diagnostics.push({
      code: 'STOOL_SADDLE_ON_SCREW',
      severity: 'error',
      path: 'parameters.seatShape',
      relatedPaths: ['parameters.stoolStyle'],
      message: 'Banquetas com fuso giratório de oficina exigem assento simétrico (redondo, quadrado ou estofado) em vez de sela direcional.',
      hint: 'Altere o perfil do assento para "Round Turned Seat" ou troque a arquitetura para "Four-Leg Frame".',
    });
  }

  if (hasFootrest) {
    const legSpan = seatH - seatT;
    const footY = legSpan * footRatio;
    if (footY < 0.08) {
      diagnostics.push({
        code: 'STOOL_FOOTREST_TOO_LOW',
        severity: 'error',
        path: 'parameters.footrestHeightRatio',
        relatedPaths: ['parameters.seatHeightMeters'],
        message: `O apoio de pés ficaria baixo demais (${footY.toFixed(2)} m do piso), dificultando o apoio ergonômico.`,
        hint: 'Aumente a altura da banqueta ou suba a razão de altura do apoio de pés para pelo menos 0.26.',
      });
    }
    if (legSpan - footY < 0.16) {
      diagnostics.push({
        code: 'STOOL_FOOTREST_TOO_CLOSE_TO_SEAT',
        severity: 'error',
        path: 'parameters.footrestHeightRatio',
        relatedPaths: ['parameters.seatHeightMeters', 'parameters.seatThicknessMeters'],
        message: `O apoio de pés ficaria próximo demais do assento (folga inferior a 0.16 m).`,
        hint: 'Reduza a razão de altura do apoio de pés ou aumente a altura total da banqueta.',
      });
    }
  }

  if (seatD < 0.3 && p.hasLowBack === true) {
    diagnostics.push({
      code: 'STOOL_NARROW_FOR_BACKREST',
      severity: 'error',
      path: 'parameters.hasLowBack',
      relatedPaths: ['parameters.seatDiameterMeters'],
      message: `Assentos com diâmetro inferior a 0.30 m (${seatD.toFixed(2)} m) não comportam encosto lombar com segurança estrutural.`,
      hint: 'Aumente a largura/diâmetro do assento para pelo menos 0.32 m ou desative o encosto lombar.',
    });
  }

  if (shape === 'tractor' && seatD < 0.34) {
    diagnostics.push({
      code: 'STOOL_TRACTOR_TOO_NARROW',
      severity: 'error',
      path: 'parameters.seatDiameterMeters',
      relatedPaths: ['parameters.seatShape'],
      message: `Assentos tipo trator (${seatD.toFixed(2)} m) exigem largura mínima de 0,34 m para esculpir as cavidades ergonômicas.`,
      hint: 'Aumente o Diâmetro / Largura do Assento para pelo menos 0,34 m ou escolha o assento redondo.',
    });
  }

  return diagnostics;
}

export interface StoolPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<StoolParameters>;
}

export const STOOL_PRESETS: readonly StoolPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Banqueta neutra mínima de 4 pernas retas e assento circular liso para personalizar do zero.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'stool-base-neutral-01',
    parameters: {
      stoolStyle: 'four-legs',
      seatShape: 'round',
      seatHeightMeters: 0.66,
      seatDiameterMeters: 0.34,
      seatThicknessMeters: 0.035,
      legSplayDegrees: 4,
      hasFootrest: true,
      footrestHeightRatio: 0.3,
      hasLowBack: false,
      seatMaterial: 'wood-light',
      seatColor: '#c7a47c',
      frameMaterial: 'wood-light',
      frameColor: '#b9936a',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#9ea6ae',
      roughness: 0.48,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'nordic-oak-bar',
    name: 'Nordic Oak Bar Stool',
    description: 'Tall Scandinavian light oak bar stool with splayed tapered legs, brushed steel footrest, and subtle low backrest.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'stool-nordic-oak-02',
    parameters: {
      stoolStyle: 'four-legs',
      seatShape: 'round',
      seatHeightMeters: 0.74,
      seatDiameterMeters: 0.37,
      seatThicknessMeters: 0.04,
      legSplayDegrees: 7,
      hasFootrest: true,
      footrestHeightRatio: 0.32,
      hasLowBack: true,
      seatMaterial: 'wood-light',
      seatColor: '#d2ad7d',
      frameMaterial: 'wood-light',
      frameColor: '#c9a16f',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2c3037',
      roughness: 0.44,
      wearRatio: 0.05,
    },
  },
  {
    id: 'retro-chrome-diner',
    name: 'Retro Chrome Diner Stool',
    description: 'Classic 1950s crimson vinyl cushioned drum bar stool over a gleaming chrome swivel pedestal and twin footrest ring.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'stool-retro-diner-03',
    parameters: {
      stoolStyle: 'pedestal-swivel',
      seatShape: 'cushioned-drum',
      seatHeightMeters: 0.76,
      seatDiameterMeters: 0.38,
      seatThicknessMeters: 0.095,
      hasFootrest: true,
      footrestHeightRatio: 0.34,
      hasLowBack: false,
      seatMaterial: 'leather-grain',
      seatColor: '#b32825',
      frameMaterial: 'metal-chrome',
      frameColor: '#dde3e9',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#e4e9ee',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'industrial-drafting-screw',
    name: 'Industrial Workshop Drafting Stool',
    description: 'Adjustable cast-iron workshop screw stool with central steel spindle, flared iron legs, and weathered walnut top.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'stool-drafting-screw-04',
    parameters: {
      stoolStyle: 'drafting-screw',
      seatShape: 'round',
      seatHeightMeters: 0.68,
      seatDiameterMeters: 0.35,
      seatThicknessMeters: 0.04,
      legSplayDegrees: 9,
      hasFootrest: true,
      footrestHeightRatio: 0.32,
      hasLowBack: false,
      seatMaterial: 'wood-rustic',
      seatColor: '#754e32',
      frameMaterial: 'metal-iron',
      frameColor: '#2c3036',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#8d969e',
      roughness: 0.56,
      finish: 'matte',
      wearRatio: 0.28,
    },
  },
  {
    id: 'scandi-three-leg-counter',
    name: 'Sculptural Three-Leg Birch Stool',
    description: 'Minimalist three-legged café and kitchen island stool with 120° splayed legs and solid timber stretcher triangle.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'stool-scandi-three-05',
    parameters: {
      stoolStyle: 'three-legs',
      seatShape: 'round',
      seatHeightMeters: 0.64,
      seatDiameterMeters: 0.34,
      seatThicknessMeters: 0.035,
      legSplayDegrees: 8,
      hasFootrest: true,
      footrestHeightRatio: 0.34,
      hasLowBack: false,
      seatMaterial: 'wood-light',
      seatColor: '#dfc39a',
      frameMaterial: 'wood-light',
      frameColor: '#d4b487',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#a7afb8',
      roughness: 0.42,
      wearRatio: 0.04,
    },
  },
  {
    id: 'saddle-kitchen-island',
    name: 'Walnut Saddle Counter Stool',
    description: 'Ergonomic carved dark walnut saddle seat over sturdy square legs with blackened steel footrest rail.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'stool-saddle-island-06',
    parameters: {
      stoolStyle: 'four-legs',
      seatShape: 'saddle',
      seatHeightMeters: 0.66,
      seatDiameterMeters: 0.42,
      seatThicknessMeters: 0.045,
      legSplayDegrees: 4,
      hasFootrest: true,
      footrestHeightRatio: 0.3,
      hasLowBack: false,
      seatMaterial: 'wood-dark',
      seatColor: '#5c3c28',
      frameMaterial: 'wood-dark',
      frameColor: '#4e3120',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2d3138',
      roughness: 0.44,
      wearRatio: 0.1,
    },
  },
  {
    id: 'atompunk-orbital-stool',
    name: 'Banqueta Orbital Atompunk',
    description: 'Banqueta Space-Age de base tulipa cromada, assento tambor estofado turquesa, friso cromado e indicadores âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'stool-atompunk-07',
    parameters: {
      stoolStyle: 'pedestal-swivel',
      seatShape: 'cushioned-drum',
      seatHeightMeters: 0.74,
      seatDiameterMeters: 0.38,
      seatThicknessMeters: 0.09,
      hasFootrest: true,
      footrestHeightRatio: 0.34,
      hasLowBack: true,
      seatMaterial: 'leather-grain',
      seatColor: '#2e9e97',
      frameMaterial: 'metal-chrome',
      frameColor: '#e2e7ec',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#eef2f6',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-foundry-stool',
    name: 'Banqueta Oficina Steampunk',
    description: 'Banqueta vitoriana de fuso regulável em ferro fundido e latão envelhecido com engrenagem lateral e volante de válvula.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'stool-steampunk-08',
    parameters: {
      stoolStyle: 'drafting-screw',
      seatShape: 'cushioned-drum',
      seatHeightMeters: 0.7,
      seatDiameterMeters: 0.36,
      seatThicknessMeters: 0.075,
      legSplayDegrees: 9,
      hasFootrest: true,
      footrestHeightRatio: 0.32,
      hasLowBack: false,
      seatMaterial: 'leather-grain',
      seatColor: '#5c2c1d',
      frameMaterial: 'metal-iron',
      frameColor: '#2f2925',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c39748',
      roughness: 0.44,
      wearRatio: 0.24,
    },
  },
  {
    id: 'tractor-industrial-cast-iron',
    name: 'Banqueta Trator Ferro Fundido',
    description: 'Banqueta industrial com assento trator anatômico estampado, fuso giratório em ferro fundido, aro metálico e apoio lombar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'stool-tractor-cast-iron-09',
    parameters: {
      stoolStyle: 'drafting-screw',
      seatShape: 'tractor',
      seatHeightMeters: 0.7,
      seatDiameterMeters: 0.42,
      seatThicknessMeters: 0.05,
      legSplayDegrees: 9,
      hasFootrest: true,
      footrestStyle: 'ring',
      footrestHeightRatio: 0.32,
      hasLowBack: true,
      seatMaterial: 'metal-painted',
      seatColor: '#4a3c31',
      frameMaterial: 'metal-iron',
      frameColor: '#2c3036',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#8d969e',
      roughness: 0.46,
      finish: 'satin',
      wearRatio: 0.16,
    },
  },
  {
    id: 'modern-cantilever-bar',
    name: 'Banqueta Cantilever Couro & Aço',
    description: 'Banqueta contemporânea de estrutura trenó cantilever em aço preto fosco, assento estofado em couro conhaque e apoio de pés integrado.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'stool-cantilever-bar-10',
    parameters: {
      stoolStyle: 'cantilever-sled',
      seatShape: 'cushioned-drum',
      seatHeightMeters: 0.74,
      seatDiameterMeters: 0.38,
      seatThicknessMeters: 0.085,
      hasFootrest: true,
      footrestStyle: 'ring',
      footrestHeightRatio: 0.34,
      hasLowBack: true,
      seatMaterial: 'leather-grain',
      seatColor: '#6c4932',
      frameMaterial: 'metal-iron',
      frameColor: '#24282f',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#98a1ac',
      roughness: 0.44,
      finish: 'satin',
      wearRatio: 0.06,
    },
  },
] as const;

export function createDefaultStoolRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<StoolParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: STOOL_GENERATOR_ID,
    generatorVersion: STOOL_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...STOOL_DEFAULT_PARAMETERS },
  });
}
