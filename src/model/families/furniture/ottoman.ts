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

export const OTTOMAN_GENERATOR_ID = 'furniture.ottoman';
export const OTTOMAN_GENERATOR_VERSION = 1;

export type OttomanStyle = 'round' | 'cube' | 'storage-chest' | 'bench-long';
export type OttomanFootStyle = 'tapered-wood' | 'bun-feet' | 'metal-sled' | 'plinth' | 'cross-base';
export type OttomanCushionStyle = 'smooth' | 'channel-pleated' | 'biscuit-tufted';

// Shared with the generator so validation, repair and geometry never drift apart.
export const OTTOMAN_MIN_BODY_HEIGHT_METERS = 0.22;
export const OTTOMAN_MIN_CHEST_WIDTH_METERS = 0.5;
export const OTTOMAN_MIN_CHEST_DEPTH_METERS = 0.4;
export const OTTOMAN_MIN_BENCH_WIDTH_METERS = 0.85;
export const OTTOMAN_ROUND_DEPTH_TOLERANCE_METERS = 0.01;

export interface OttomanParameters extends ParameterRecord {
  readonly ottomanStyle: OttomanStyle;
  readonly footStyle: OttomanFootStyle;
  readonly cushionStyle: OttomanCushionStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly legHeightMeters: number;
  readonly lidOpenDegrees: number;
  readonly hasTufting: boolean;
  readonly hasPiping: boolean;
  readonly hasServingTray: boolean;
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

export function computeOttomanCushionHeightMeters(
  heightMeters: number,
  legHeightMeters: number,
): number {
  const bodyH = heightMeters - legHeightMeters;
  return Math.max(0.09, Math.min(0.2, bodyH * 0.42));
}

const UPHOLSTERY_MATERIAL_CHOICES = [
  { value: 'fabric-woven', label: 'Woven Fabric', weight: 3.4 },
  { value: 'leather-grain', label: 'Supple Leather', weight: 2.2 },
  { value: 'stylized-craft', label: 'Stylized Upholstery', weight: 0.8 },
] as const;

const FRAME_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.8 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.4 },
  { value: 'metal-iron', label: 'Forged Iron', weight: 1.4 },
  { value: 'plastic-molded', label: 'Matte Lacquer', weight: 1.2 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.4 },
  { value: 'metal-iron', label: 'Matte Black', weight: 2.2 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.6 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.8 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.4 },
  { value: 'gloss', label: 'Gloss', weight: 1.2 },
  { value: 'raw', label: 'Raw', weight: 0.8 },
] as const;

export const OTTOMAN_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'ottomanStyle',
    type: 'enum',
    label: 'Ottoman Architecture',
    description: 'Structure: round pouf, square ottoman, hinged storage chest, or elongated entryway bench.',
    defaultValue: 'cube',
    choices: [
      { value: 'cube', label: 'Square Ottoman', weight: 3.0 },
      { value: 'round', label: 'Round Pouf', weight: 2.8 },
      { value: 'storage-chest', label: 'Hinged Storage Chest', weight: 2.2 },
      { value: 'bench-long', label: 'Upholstered Long Bench', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'footStyle',
    type: 'enum',
    label: 'Foot Style',
    description: 'Support under the upholstered body.',
    defaultValue: 'tapered-wood',
    choices: [
      { value: 'tapered-wood', label: 'Tapered Wood Legs', weight: 2.8 },
      { value: 'bun-feet', label: 'Turned Bun Feet', weight: 2.4 },
      { value: 'metal-sled', label: 'Metal Sled Runners', weight: 2.0 },
      { value: 'plinth', label: 'Recessed Plinth', weight: 2.0 },
      { value: 'cross-base', label: 'Architectural X-Pedestal', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'cushionStyle',
    type: 'enum',
    label: 'Cushion Profile',
    description: 'Upholstery tailoring: smooth loft, stitched channel-pleated ribs, or quilted biscuit grid.',
    defaultValue: 'smooth',
    choices: [
      { value: 'smooth', label: 'Smooth Crown', weight: 3.0 },
      { value: 'channel-pleated', label: 'Channel-Pleated Ribs', weight: 2.2 },
      { value: 'biscuit-tufted', label: 'Biscuit Seam Grid', weight: 1.8 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width / Diameter',
    description: 'Left-to-right width along X; also the diameter for the round pouf.',
    unit: 'm',
    min: 0.4,
    max: 1.45,
    step: 0.02,
    defaultValue: 0.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back depth along Z; the round pouf always mirrors the width.',
    unit: 'm',
    min: 0.4,
    max: 1.2,
    step: 0.02,
    defaultValue: 0.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => p['ottomanStyle'] !== 'round',
    dependencies: ['ottomanStyle', 'widthMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Total Height',
    description: 'Overall vertical height from the floor to the cushion crown.',
    unit: 'm',
    min: 0.3,
    max: 0.6,
    step: 0.02,
    defaultValue: 0.42,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['legHeightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'legHeightMeters',
    type: 'float',
    label: 'Foot / Plinth Height',
    description: 'Clearance under the upholstered body.',
    unit: 'm',
    min: 0.04,
    max: 0.18,
    step: 0.01,
    defaultValue: 0.1,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['footStyle', 'heightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'lidOpenDegrees',
    type: 'float',
    label: 'Lid Opening',
    description: 'Rotates the storage chest lid around its rear hinge (0 = closed, 100 = fully open).',
    unit: '°',
    min: 0,
    max: 100,
    step: 5,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'fixed',
    visibleWhen: (p) => p['ottomanStyle'] === 'storage-chest',
    subSeedComponent: 'articulation',
  },
  {
    key: 'hasTufting',
    type: 'bool',
    label: 'Button Tufting',
    description: 'Adds fabric-covered tufting buttons across the cushion top.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasPiping',
    type: 'bool',
    label: 'Seam Piping',
    description: 'Adds a fabric welt along the seam between body and cushion.',
    defaultValue: true,
    trueWeight: 0.55,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasServingTray',
    type: 'bool',
    label: 'Wood Cocktail Serving Tray',
    description: 'Places a framed hardwood serving tray with metal side handles centered on top of the cushion.',
    defaultValue: false,
    trueWeight: 0.28,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => !(p['ottomanStyle'] === 'storage-chest' && Number(p['lidOpenDegrees'] ?? 0) > 0),
    dependencies: ['ottomanStyle', 'lidOpenDegrees'],
    subSeedComponent: 'details',
  },
  {
    key: 'upholsteryMaterial',
    type: 'material',
    label: 'Upholstery Material',
    description: 'Primary textile or leather material for the cushion and piping.',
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
    description: 'Base albedo color for cushion, buttons and piping.',
    defaultValue: '#5c6f7e',
    palette: ['#5c6f7e', '#a6632c', '#c9bca8', '#2d4d42', '#434952', '#ded5c3', '#7a3b34'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'frameMaterial',
    type: 'material',
    label: 'Frame Material',
    description: 'Material for the upholstered body base, chest walls, lid board and wooden feet.',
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
    description: 'Base albedo color for the body base and feet.',
    defaultValue: '#c89f6e',
    palette: ['#c89f6e', '#5e3d28', '#2e333b', '#7c5335', '#eceae4'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Hardware Material',
    description: 'Material for metal runners, trims, gears and gauges.',
    defaultValue: 'fantasy-ornate',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Hardware Color',
    description: 'Base tint for metal hardware.',
    defaultValue: '#c6a056',
    palette: ['#c6a056', '#2b2f36', '#a8b0b8', '#dce1e7'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global roughness modulation.',
    min: 0.14,
    max: 0.9,
    step: 0.02,
    defaultValue: 0.56,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural fabric and wood grain scale.',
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
    description: 'Natural edge patina and fabric rub.',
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
    description: 'Subtle panel and fabric tonal variation.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.05,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const OTTOMAN_DEFAULT_PARAMETERS: OttomanParameters = {
  ottomanStyle: 'cube',
  footStyle: 'tapered-wood',
  cushionStyle: 'smooth',
  widthMeters: 0.6,
  depthMeters: 0.6,
  heightMeters: 0.42,
  legHeightMeters: 0.1,
  lidOpenDegrees: 0,
  hasTufting: false,
  hasPiping: true,
  hasServingTray: false,
  upholsteryMaterial: 'fabric-woven',
  upholsteryColor: '#5c6f7e',
  frameMaterial: 'wood-light',
  frameColor: '#c89f6e',
  accentMaterial: 'fantasy-ornate',
  accentColor: '#c6a056',
  roughness: 0.56,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.05,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateOttomanSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<OttomanParameters>;
  const style = p.ottomanStyle ?? 'cube';
  const width = readNumber(p.widthMeters, OTTOMAN_DEFAULT_PARAMETERS.widthMeters);
  const depth = readNumber(p.depthMeters, OTTOMAN_DEFAULT_PARAMETERS.depthMeters);
  const height = readNumber(p.heightMeters, OTTOMAN_DEFAULT_PARAMETERS.heightMeters);
  const legH = readNumber(p.legHeightMeters, OTTOMAN_DEFAULT_PARAMETERS.legHeightMeters);
  const lidOpen = readNumber(p.lidOpenDegrees, 0);

  if (style === 'round' && Math.abs(width - depth) > OTTOMAN_ROUND_DEPTH_TOLERANCE_METERS) {
    diagnostics.push({
      code: 'OTTOMAN_ROUND_DEPTH_MISMATCH',
      severity: 'error',
      path: 'parameters.depthMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.ottomanStyle'],
      message: `O pufe redondo usa a largura como diâmetro e exige profundidade igual (largura ${width.toFixed(2)} m, profundidade ${depth.toFixed(2)} m).`,
      hint: 'Iguale a profundidade à largura ou troque para "Square Ottoman" ou "Hinged Storage Chest".',
    });
  }

  if (style === 'storage-chest' && (width < OTTOMAN_MIN_CHEST_WIDTH_METERS || depth < OTTOMAN_MIN_CHEST_DEPTH_METERS)) {
    diagnostics.push({
      code: 'OTTOMAN_CHEST_TOO_SMALL',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.depthMeters', 'parameters.ottomanStyle'],
      message: `O baú precisa de espaço interno utilizável: mínimo ${OTTOMAN_MIN_CHEST_WIDTH_METERS.toFixed(2)} m de largura e ${OTTOMAN_MIN_CHEST_DEPTH_METERS.toFixed(2)} m de profundidade (atual ${width.toFixed(2)} × ${depth.toFixed(2)} m).`,
      hint: 'Aumente a largura e a profundidade, ou escolha "Square Ottoman" ou "Round Pouf".',
    });
  }

  if (style === 'bench-long' && (width < OTTOMAN_MIN_BENCH_WIDTH_METERS || width < depth + 0.25)) {
    diagnostics.push({
      code: 'OTTOMAN_BENCH_TOO_SHORT',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.depthMeters', 'parameters.ottomanStyle'],
      message: `O banco alongado precisa de proporção horizontal clara (largura mínima ${OTTOMAN_MIN_BENCH_WIDTH_METERS.toFixed(2)} m e ao menos 0.25 m maior que a profundidade; atual ${width.toFixed(2)} × ${depth.toFixed(2)} m).`,
      hint: 'Aumente a largura para 0.90–1.40 m ou reduza a profundidade para 0.42–0.52 m.',
    });
  }

  if (p.hasServingTray === true && style === 'storage-chest' && lidOpen > 1) {
    diagnostics.push({
      code: 'OTTOMAN_TRAY_OPEN_LID_CONFLICT',
      severity: 'error',
      path: 'parameters.hasServingTray',
      relatedPaths: ['parameters.lidOpenDegrees', 'parameters.ottomanStyle'],
      message: 'A bandeja removível de apoio não pode ficar apoiada sobre a tampa enquanto o baú estiver aberto.',
      hint: 'Feche a tampa do baú (0°) ou desative a bandeja de servir.',
    });
  }

  const bodyH = height - legH;
  if (bodyH < OTTOMAN_MIN_BODY_HEIGHT_METERS) {
    diagnostics.push({
      code: 'OTTOMAN_BODY_TOO_SHALLOW',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.legHeightMeters'],
      message: `O corpo estofado ficaria com apenas ${bodyH.toFixed(2)} m de altura; o mínimo é ${OTTOMAN_MIN_BODY_HEIGHT_METERS.toFixed(2)} m para acomodar base e almofada.`,
      hint: 'Aumente a altura total ou reduza a altura dos pés.',
    });
  }

  return diagnostics;
}

export interface OttomanPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<OttomanParameters>;
}

export const OTTOMAN_PRESETS: readonly OttomanPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Pufe quadrado neutro sobre pés cônicos, sem capitonê e sem desgaste, para personalizar do zero.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'ottoman-base-neutral-01',
    parameters: {
      ottomanStyle: 'cube',
      footStyle: 'tapered-wood',
      widthMeters: 0.6,
      depthMeters: 0.6,
      heightMeters: 0.42,
      legHeightMeters: 0.1,
      lidOpenDegrees: 0,
      hasTufting: false,
      hasPiping: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#8d949e',
      frameMaterial: 'wood-light',
      frameColor: '#c7a47c',
      accentMaterial: 'metal-steel',
      accentColor: '#9ea6ae',
      roughness: 0.56,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'round-tufted-leather',
    name: 'Round Tufted Leather Pouf',
    description: 'Cognac leather round pouf with button tufting, seam piping and turned bun feet.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'ottoman-round-leather-02',
    parameters: {
      ottomanStyle: 'round',
      footStyle: 'bun-feet',
      widthMeters: 0.62,
      depthMeters: 0.62,
      heightMeters: 0.4,
      legHeightMeters: 0.07,
      hasTufting: true,
      hasPiping: true,
      upholsteryMaterial: 'leather-grain',
      upholsteryColor: '#a6632c',
      frameMaterial: 'wood-dark',
      frameColor: '#583925',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c9a252',
      roughness: 0.48,
      wearRatio: 0.08,
    },
  },
  {
    id: 'square-boucle-sled',
    name: 'Square Bouclé Sled Ottoman',
    description: 'Cream bouclé ottoman on brushed steel sled runners with a clean piped seam.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'ottoman-square-boucle-03',
    parameters: {
      ottomanStyle: 'cube',
      footStyle: 'metal-sled',
      widthMeters: 0.72,
      depthMeters: 0.56,
      heightMeters: 0.44,
      legHeightMeters: 0.12,
      hasTufting: false,
      hasPiping: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#ded5c3',
      frameMaterial: 'wood-light',
      frameColor: '#d2ab78',
      accentMaterial: 'metal-steel',
      accentColor: '#a8b0b8',
      roughness: 0.62,
      wearRatio: 0.04,
    },
  },
  {
    id: 'storage-chest-linen',
    name: 'Linen Storage Chest Ottoman',
    description: 'Hinged storage ottoman in oat linen with a hollow interior, open lid and matte black plinth.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'ottoman-storage-linen-04',
    parameters: {
      ottomanStyle: 'storage-chest',
      footStyle: 'plinth',
      widthMeters: 0.9,
      depthMeters: 0.5,
      heightMeters: 0.46,
      legHeightMeters: 0.05,
      lidOpenDegrees: 40,
      hasTufting: false,
      hasPiping: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#c9bca8',
      frameMaterial: 'wood-light',
      frameColor: '#c7a47c',
      accentMaterial: 'metal-iron',
      accentColor: '#2d3138',
      roughness: 0.58,
      finish: 'matte',
      wearRatio: 0.05,
    },
  },
  {
    id: 'japandi-round-low',
    name: 'Japandi Low Round Pouf',
    description: 'Low ash-framed round pouf over a recessed plinth with a calm slate cushion.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'ottoman-japandi-round-05',
    parameters: {
      ottomanStyle: 'round',
      footStyle: 'plinth',
      widthMeters: 0.7,
      depthMeters: 0.7,
      heightMeters: 0.36,
      legHeightMeters: 0.05,
      hasTufting: false,
      hasPiping: false,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#434952',
      frameMaterial: 'wood-light',
      frameColor: '#ddc6a4',
      accentMaterial: 'metal-iron',
      accentColor: '#2d3138',
      roughness: 0.6,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'industrial-cube-iron',
    name: 'Industrial Iron Cube Ottoman',
    description: 'Charcoal cube ottoman with forged iron sled runners and a dark canvas cushion.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'ottoman-industrial-cube-06',
    parameters: {
      ottomanStyle: 'cube',
      footStyle: 'metal-sled',
      widthMeters: 0.56,
      depthMeters: 0.56,
      heightMeters: 0.44,
      legHeightMeters: 0.14,
      hasTufting: true,
      hasPiping: false,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#2c3035',
      frameMaterial: 'metal-iron',
      frameColor: '#2f343c',
      accentMaterial: 'metal-iron',
      accentColor: '#3d4147',
      roughness: 0.6,
      finish: 'matte',
      wearRatio: 0.22,
    },
  },
  {
    id: 'atompunk-orbital-pouf',
    name: 'Pufe Orbital Atompunk',
    description: 'Pufe redondo Space-Age com friso cromado na base, pés cônicos e indicadores âmbar frontais.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'ottoman-atompunk-07',
    parameters: {
      ottomanStyle: 'round',
      footStyle: 'bun-feet',
      widthMeters: 0.68,
      depthMeters: 0.68,
      heightMeters: 0.42,
      legHeightMeters: 0.12,
      hasTufting: false,
      hasPiping: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#e4ddd0',
      frameMaterial: 'plastic-molded',
      frameColor: '#eef0ec',
      accentMaterial: 'metal-chrome',
      accentColor: '#e4e9ee',
      roughness: 0.3,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-victorian-footstool',
    name: 'Pufe Vitoriano Steampunk',
    description: 'Pufe quadrado em couro conhaque com capitonê, debrum, engrenagem lateral e manômetro frontal.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'ottoman-steampunk-08',
    parameters: {
      ottomanStyle: 'cube',
      footStyle: 'bun-feet',
      widthMeters: 0.58,
      depthMeters: 0.58,
      heightMeters: 0.4,
      legHeightMeters: 0.09,
      hasTufting: true,
      hasPiping: true,
      upholsteryMaterial: 'leather-grain',
      upholsteryColor: '#8a4b22',
      frameMaterial: 'wood-dark',
      frameColor: '#4e2e1d',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c69948',
      roughness: 0.46,
      finish: 'satin',
      wearRatio: 0.22,
    },
  },
  {
    id: 'cocktail-tray-velvet-ottoman',
    name: 'Cocktail Tray Velvet Ottoman',
    description: 'Deep forest-green piped velvet square ottoman over an architectural brass X-pedestal with a walnut cocktail serving tray.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'ottoman-cocktail-tray-09',
    parameters: {
      ottomanStyle: 'cube',
      footStyle: 'cross-base',
      cushionStyle: 'smooth',
      widthMeters: 0.78,
      depthMeters: 0.78,
      heightMeters: 0.44,
      legHeightMeters: 0.14,
      lidOpenDegrees: 0,
      hasTufting: false,
      hasPiping: true,
      hasServingTray: true,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#294c40',
      frameMaterial: 'wood-dark',
      frameColor: '#563724',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c9a252',
      roughness: 0.5,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'channel-pleated-boucle-bench',
    name: 'Channel-Pleated Bouclé Bench',
    description: 'Elongated bedroom-end bench in warm cream bouclé with sculpted channel-pleated upholstery and splayed walnut tapered legs.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'ottoman-channel-bench-10',
    parameters: {
      ottomanStyle: 'bench-long',
      footStyle: 'tapered-wood',
      cushionStyle: 'channel-pleated',
      widthMeters: 1.24,
      depthMeters: 0.46,
      heightMeters: 0.46,
      legHeightMeters: 0.16,
      lidOpenDegrees: 0,
      hasTufting: false,
      hasPiping: true,
      hasServingTray: false,
      upholsteryMaterial: 'fabric-woven',
      upholsteryColor: '#e2dac9',
      frameMaterial: 'wood-dark',
      frameColor: '#5c3c27',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c6a056',
      roughness: 0.62,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
] as const;

export function createDefaultOttomanRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<OttomanParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: OTTOMAN_GENERATOR_ID,
    generatorVersion: OTTOMAN_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...OTTOMAN_DEFAULT_PARAMETERS },
  });
}
