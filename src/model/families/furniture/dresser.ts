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

export const DRESSER_GENERATOR_ID = 'furniture.dresser';
export const DRESSER_GENERATOR_VERSION = 1;

export type DresserStyle = 'single-column' | 'double-column' | 'split-top' | 'triple-column';
export type DresserBaseStyle = 'tapered-legs' | 'recessed-plinth' | 'bun-feet' | 'metal-sled';
export type DresserHandleStyle = 'knob' | 'bar' | 'recessed';
export type DresserDrawerFrontStyle = 'flat' | 'shaker-framed' | 'fluted';

// Shared with the generator so validation, repair and geometry never drift apart.
export const DRESSER_TOP_THICKNESS_METERS = 0.028;
export const DRESSER_TOP_OVERHANG_METERS = 0.012;
export const DRESSER_PANEL_THICKNESS_METERS = 0.02;
export const DRESSER_DRAWER_GAP_METERS = 0.004;
export const DRESSER_MIN_DRAWER_FACE_HEIGHT_METERS = 0.11;
export const DRESSER_MIN_DRAWER_FACE_WIDTH_METERS = 0.26;

export interface DresserParameters extends ParameterRecord {
  readonly dresserStyle: DresserStyle;
  readonly baseStyle: DresserBaseStyle;
  readonly drawerFrontStyle: DresserDrawerFrontStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly legHeightMeters: number;
  readonly drawerCount: number;
  readonly drawerOpenRatio: number;
  readonly handleStyle: DresserHandleStyle;
  readonly hasMirror: boolean;
  readonly hasCrownMolding: boolean;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly topMaterial: MaterialPresetId;
  readonly topColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

/**
 * Visual drawer rows for a total drawer count: double-column splits each row in two,
 * triple-column splits each row in three, split-top keeps one split row on top of full-width rows.
 */
export function resolveDresserRowCount(style: DresserStyle, drawerCount: number): number {
  const total = Math.max(1, Math.round(drawerCount));
  if (style === 'triple-column') {
    return Math.max(1, Math.floor(total / 3));
  }
  if (style === 'double-column') {
    return Math.max(1, Math.floor(total / 2));
  }
  if (style === 'split-top') {
    return Math.max(1, total - 1);
  }
  return total;
}

export function computeDresserDrawerFaceHeightMeters(
  heightMeters: number,
  legHeightMeters: number,
  rowCount: number,
): number {
  const rows = Math.max(1, rowCount);
  const interiorH =
    heightMeters -
    legHeightMeters -
    DRESSER_TOP_THICKNESS_METERS -
    DRESSER_PANEL_THICKNESS_METERS;
  return (interiorH - DRESSER_DRAWER_GAP_METERS * (rows + 1)) / rows;
}

/** Narrowest drawer face width produced by a style, used to reject unusable columns. */
export function computeDresserDrawerFaceWidthMeters(
  widthMeters: number,
  style: DresserStyle,
): number {
  const carcassW = widthMeters - DRESSER_TOP_OVERHANG_METERS * 2;
  const innerW = carcassW - DRESSER_PANEL_THICKNESS_METERS * 2;
  const gap = DRESSER_DRAWER_GAP_METERS;
  if (style === 'single-column') {
    return innerW - gap * 2;
  }
  if (style === 'triple-column') {
    return (innerW - DRESSER_PANEL_THICKNESS_METERS * 2) / 3 - gap * 2;
  }
  return (innerW - DRESSER_PANEL_THICKNESS_METERS) / 2 - gap * 2;
}

const BODY_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.2 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 3.0 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.5 },
  { value: 'plastic-molded', label: 'Matte Lacquer', weight: 2.0 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.4 },
  { value: 'metal-iron', label: 'Industrial Iron', weight: 1.2 },
] as const;

const TOP_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.8 },
  { value: 'stone-marble', label: 'Carrara Marble', weight: 1.6 },
  { value: 'plastic-molded', label: 'Matte Lacquer', weight: 1.6 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.4 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.8 },
  { value: 'metal-iron', label: 'Matte Black', weight: 2.6 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.8 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.4 },
  { value: 'gloss', label: 'Gloss', weight: 1.2 },
  { value: 'raw', label: 'Raw', weight: 0.8 },
] as const;

export const DRESSER_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'dresserStyle',
    type: 'enum',
    label: 'Dresser Architecture',
    description: 'Structure: one full-width drawer stack, two columns, three columns, or a split top row above full-width drawers.',
    defaultValue: 'single-column',
    choices: [
      { value: 'single-column', label: 'Single Column Chest', weight: 3.0 },
      { value: 'double-column', label: 'Double Column Dresser', weight: 2.6 },
      { value: 'split-top', label: 'Split Top Row', weight: 2.0 },
      { value: 'triple-column', label: 'Triple Column Credenza', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'baseStyle',
    type: 'enum',
    label: 'Base Style',
    description: 'Support under the carcass: tapered legs, recessed plinth, turned bun feet, or welded metal sled frame.',
    defaultValue: 'tapered-legs',
    choices: [
      { value: 'tapered-legs', label: 'Tapered Legs', weight: 2.8 },
      { value: 'recessed-plinth', label: 'Recessed Plinth', weight: 2.4 },
      { value: 'bun-feet', label: 'Turned Bun Feet', weight: 1.8 },
      { value: 'metal-sled', label: 'Metal Sled Frame', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'drawerFrontStyle',
    type: 'enum',
    label: 'Drawer Front Style',
    description: 'Joinery detailing on drawer fronts: flat slab, mitered Shaker frame, or vertical fluted reeds.',
    defaultValue: 'flat',
    choices: [
      { value: 'flat', label: 'Flat Slab', weight: 3.0 },
      { value: 'shaker-framed', label: 'Shaker Framed', weight: 2.2 },
      { value: 'fluted', label: 'Fluted Reeds', weight: 2.0 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Left-to-right width along X.',
    unit: 'm',
    min: 0.7,
    max: 2.0,
    step: 0.02,
    defaultValue: 1.1,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back depth along Z.',
    unit: 'm',
    min: 0.38,
    max: 0.62,
    step: 0.02,
    defaultValue: 0.48,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Total Height',
    description: 'Overall vertical height from the floor to the dresser tabletop.',
    unit: 'm',
    min: 0.6,
    max: 1.4,
    step: 0.02,
    defaultValue: 0.86,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['legHeightMeters', 'drawerCount', 'hasMirror'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'legHeightMeters',
    type: 'float',
    label: 'Leg / Plinth Height',
    description: 'Clearance under the carcass for legs, bun feet, sled, or recessed plinth.',
    unit: 'm',
    min: 0.04,
    max: 0.24,
    step: 0.01,
    defaultValue: 0.12,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle', 'heightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'drawerCount',
    type: 'int',
    label: 'Drawer Count',
    description: 'Total number of sliding drawers (even for double-column, multiples of 3 for triple-column).',
    min: 3,
    max: 9,
    step: 1,
    defaultValue: 4,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['dresserStyle', 'heightMeters', 'legHeightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'drawerOpenRatio',
    type: 'float',
    label: 'Top Drawer Extension',
    description: 'Slides the top right drawer open (0 = closed, 0.7 = open revealing the inner drawer box).',
    min: 0,
    max: 0.7,
    step: 0.05,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'articulation',
  },
  {
    key: 'handleStyle',
    type: 'enum',
    label: 'Handle Style',
    description: 'Drawer pull hardware profile.',
    defaultValue: 'bar',
    choices: [
      { value: 'bar', label: 'Linear Bar Pull', weight: 2.8 },
      { value: 'knob', label: 'Turned Round Knob', weight: 2.6 },
      { value: 'recessed', label: 'Minimalist Recessed Finger Pull', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasMirror',
    type: 'bool',
    label: 'Rear Vanity Mirror',
    description: 'Mounts a framed vanity mirror on twin rear stanchions above the dresser top.',
    defaultValue: false,
    trueWeight: 0.28,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['heightMeters'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasCrownMolding',
    type: 'bool',
    label: 'Stepped Cornice Trim',
    description: 'Adds a classical stepped molding collar right below the top slab.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Carcass Material',
    description: 'Primary cabinet body and drawer face material.',
    defaultValue: 'wood-light',
    choices: BODY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Carcass Color',
    description: 'Base albedo color for cabinet body, drawers and legs.',
    defaultValue: '#c89f6e',
    palette: ['#c89f6e', '#5e3d28', '#eceae4', '#2e333b', '#7c5335', '#425651'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'topMaterial',
    type: 'material',
    label: 'Tabletop Material',
    description: 'Surface material for the beveled top slab.',
    defaultValue: 'wood-light',
    choices: TOP_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'topColor',
    type: 'color',
    label: 'Tabletop Color',
    description: 'Base tint for the top surface.',
    defaultValue: '#cfa776',
    palette: ['#cfa776', '#5e3d28', '#f0efe9', '#dedbd4', '#754e32'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Hardware Material',
    description: 'Material for pulls, brackets and decorative fittings.',
    defaultValue: 'fantasy-ornate',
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
    description: 'Base tint for pulls and corner fittings.',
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
    description: 'Procedural wood/stone grain scale.',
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
    description: 'Natural edge patina and wear.',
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
    description: 'Subtle wood panel tonal variation.',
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

export const DRESSER_DEFAULT_PARAMETERS: DresserParameters = {
  dresserStyle: 'single-column',
  baseStyle: 'tapered-legs',
  drawerFrontStyle: 'flat',
  widthMeters: 1.1,
  depthMeters: 0.48,
  heightMeters: 0.86,
  legHeightMeters: 0.12,
  drawerCount: 4,
  drawerOpenRatio: 0,
  handleStyle: 'bar',
  hasMirror: false,
  hasCrownMolding: false,
  bodyMaterial: 'wood-light',
  bodyColor: '#c89f6e',
  topMaterial: 'wood-light',
  topColor: '#cfa776',
  hardwareMaterial: 'fantasy-ornate',
  hardwareColor: '#c6a056',
  roughness: 0.46,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.05,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateDresserSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<DresserParameters>;
  const style = p.dresserStyle ?? 'single-column';
  const baseStyle = p.baseStyle ?? 'tapered-legs';
  const width = readNumber(p.widthMeters, DRESSER_DEFAULT_PARAMETERS.widthMeters);
  const height = readNumber(p.heightMeters, DRESSER_DEFAULT_PARAMETERS.heightMeters);
  const legH = readNumber(p.legHeightMeters, DRESSER_DEFAULT_PARAMETERS.legHeightMeters);
  const drawers = Math.round(readNumber(p.drawerCount, DRESSER_DEFAULT_PARAMETERS.drawerCount));

  if (style === 'double-column' && drawers % 2 !== 0) {
    diagnostics.push({
      code: 'DRESSER_DOUBLE_COLUMN_ODD_DRAWERS',
      severity: 'error',
      path: 'parameters.drawerCount',
      relatedPaths: ['parameters.dresserStyle'],
      message: `A arquitetura de coluna dupla divide as gavetas em duas colunas iguais e não aceita ${drawers} gavetas (número ímpar).`,
      hint: 'Escolha uma quantidade par de gavetas (4, 6 ou 8) ou troque para "Single Column Chest" ou "Split Top Row".',
    });
  }

  if (style === 'triple-column' && drawers % 3 !== 0) {
    diagnostics.push({
      code: 'DRESSER_TRIPLE_COLUMN_DRAWERS',
      severity: 'error',
      path: 'parameters.drawerCount',
      relatedPaths: ['parameters.dresserStyle'],
      message: `A cômoda de coluna tripla divide as gavetas em três colunas iguais e exige múltiplo de 3 (atual ${drawers}).`,
      hint: 'Escolha 3, 6 ou 9 gavetas, ou alterne para "Double Column Dresser" ou "Single Column Chest".',
    });
  }

  if (style === 'split-top' && drawers < 3) {
    diagnostics.push({
      code: 'DRESSER_SPLIT_TOP_TOO_FEW',
      severity: 'error',
      path: 'parameters.drawerCount',
      relatedPaths: ['parameters.dresserStyle'],
      message: `A fileira superior bipartida consome 2 gavetas e exige ao menos 1 fileira inteira abaixo (mínimo 3 gavetas; atual ${drawers}).`,
      hint: 'Aumente o número de gavetas para 3 ou mais, ou escolha "Single Column Chest".',
    });
  }

  if (baseStyle === 'recessed-plinth' && legH > 0.12) {
    diagnostics.push({
      code: 'DRESSER_PLINTH_TOO_TALL',
      severity: 'error',
      path: 'parameters.legHeightMeters',
      relatedPaths: ['parameters.baseStyle'],
      message: `O rodapé recuado (plinth) deve ter no máximo 0.12 m de altura (atual ${legH.toFixed(2)} m).`,
      hint: 'Reduza a altura da base para 0.05–0.10 m ou selecione "Tapered Legs".',
    });
  }

  if (p.hasMirror === true && height > 1.08) {
    diagnostics.push({
      code: 'DRESSER_MIRROR_TOO_TALL_DRESSER',
      severity: 'error',
      path: 'parameters.hasMirror',
      relatedPaths: ['parameters.heightMeters'],
      message: `O espelho acoplado ao tampo deve ser usado em cômodas baixas de até 1.08 m (atual ${height.toFixed(2)} m).`,
      hint: 'Reduza a altura da cômoda para 0.72–1.02 m ou desative o espelho superior.',
    });
  }

  const rows = resolveDresserRowCount(style, drawers);
  const faceH = computeDresserDrawerFaceHeightMeters(height, legH, rows);
  if (faceH < DRESSER_MIN_DRAWER_FACE_HEIGHT_METERS) {
    diagnostics.push({
      code: 'DRESSER_DRAWERS_TOO_CRAMPED',
      severity: 'error',
      path: 'parameters.drawerCount',
      relatedPaths: ['parameters.heightMeters', 'parameters.legHeightMeters', 'parameters.dresserStyle'],
      message: `${drawers} gaveta(s) em ${rows} fileira(s) não cabem na altura útil: ${(faceH * 100).toFixed(1)} cm por gaveta, mínimo ${(DRESSER_MIN_DRAWER_FACE_HEIGHT_METERS * 100).toFixed(0)} cm.`,
      hint: 'Reduza o número de gavetas, diminua a altura das pernas ou aumente a altura total da cômoda.',
    });
  }

  const faceW = computeDresserDrawerFaceWidthMeters(width, style);
  if (faceW < DRESSER_MIN_DRAWER_FACE_WIDTH_METERS) {
    diagnostics.push({
      code: 'DRESSER_COLUMN_TOO_NARROW',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.dresserStyle'],
      message: `A largura atual deixa cada frente de gaveta com ${(faceW * 100).toFixed(1)} cm, abaixo do mínimo utilizável de ${(DRESSER_MIN_DRAWER_FACE_WIDTH_METERS * 100).toFixed(0)} cm.`,
      hint: 'Aumente a largura total da cômoda ou troque para "Single Column Chest".',
    });
  }

  return diagnostics;
}

export interface DresserPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<DresserParameters>;
}

export const DRESSER_PRESETS: readonly DresserPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Cômoda neutra de 4 gavetas sobre pernas cônicas, sem desgaste, para personalizar do zero.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'dresser-base-neutral-01',
    parameters: {
      dresserStyle: 'single-column',
      baseStyle: 'tapered-legs',
      widthMeters: 1.0,
      depthMeters: 0.46,
      heightMeters: 0.84,
      legHeightMeters: 0.12,
      drawerCount: 4,
      drawerOpenRatio: 0,
      handleStyle: 'bar',
      bodyMaterial: 'wood-light',
      bodyColor: '#c7a47c',
      topMaterial: 'wood-light',
      topColor: '#c7a47c',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#9ea6ae',
      roughness: 0.48,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'midcentury-walnut-six',
    name: 'Mid-Century Walnut Six-Drawer',
    description: 'Tall walnut chest with six full-width drawers, splayed tapered legs and turned brass knobs.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'dresser-midcentury-walnut-02',
    parameters: {
      dresserStyle: 'single-column',
      baseStyle: 'tapered-legs',
      widthMeters: 0.92,
      depthMeters: 0.48,
      heightMeters: 1.16,
      legHeightMeters: 0.16,
      drawerCount: 6,
      drawerOpenRatio: 0.2,
      handleStyle: 'knob',
      bodyMaterial: 'wood-dark',
      bodyColor: '#5e3d28',
      topMaterial: 'wood-dark',
      topColor: '#6a4630',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c9a252',
      roughness: 0.42,
      wearRatio: 0.05,
    },
  },
  {
    id: 'modern-double-oak',
    name: 'Modern Double-Column Oak Dresser',
    description: 'Wide oak dresser with two drawer columns over a recessed plinth and linear bar pulls.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'dresser-modern-double-03',
    parameters: {
      dresserStyle: 'double-column',
      baseStyle: 'recessed-plinth',
      widthMeters: 1.5,
      depthMeters: 0.5,
      heightMeters: 0.82,
      legHeightMeters: 0.08,
      drawerCount: 6,
      drawerOpenRatio: 0,
      handleStyle: 'bar',
      bodyMaterial: 'wood-light',
      bodyColor: '#d2ab78',
      topMaterial: 'wood-light',
      topColor: '#d8b382',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2d3138',
      roughness: 0.44,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'farmhouse-split-top',
    name: 'Farmhouse Split-Top Dresser',
    description: 'Rustic timber dresser with a split top drawer row above three full-width drawers and round knobs.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'dresser-farmhouse-split-04',
    parameters: {
      dresserStyle: 'split-top',
      baseStyle: 'tapered-legs',
      widthMeters: 1.24,
      depthMeters: 0.5,
      heightMeters: 0.98,
      legHeightMeters: 0.1,
      drawerCount: 5,
      drawerOpenRatio: 0.3,
      handleStyle: 'knob',
      bodyMaterial: 'wood-rustic',
      bodyColor: '#7c5335',
      topMaterial: 'wood-rustic',
      topColor: '#865a3a',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2b2f36',
      roughness: 0.56,
      finish: 'matte',
      wearRatio: 0.2,
    },
  },
  {
    id: 'industrial-steel-eight',
    name: 'Industrial Steel Eight-Drawer',
    description: 'Loft dresser pairing blackened steel framing with a rustic timber top and eight drawers in two columns.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'dresser-industrial-steel-05',
    parameters: {
      dresserStyle: 'double-column',
      baseStyle: 'recessed-plinth',
      widthMeters: 1.6,
      depthMeters: 0.5,
      heightMeters: 1.02,
      legHeightMeters: 0.07,
      drawerCount: 8,
      drawerOpenRatio: 0,
      handleStyle: 'bar',
      bodyMaterial: 'metal-iron',
      bodyColor: '#2f343c',
      topMaterial: 'wood-rustic',
      topColor: '#7a5235',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#98a1a9',
      roughness: 0.54,
      finish: 'matte',
      wearRatio: 0.24,
    },
  },
  {
    id: 'japandi-low-wide',
    name: 'Japandi Low Wide Dresser',
    description: 'Low-profile ash dresser over a shadow plinth with recessed finger pulls and a calm matte finish.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'dresser-japandi-low-06',
    parameters: {
      dresserStyle: 'single-column',
      baseStyle: 'recessed-plinth',
      widthMeters: 1.4,
      depthMeters: 0.46,
      heightMeters: 0.66,
      legHeightMeters: 0.06,
      drawerCount: 3,
      drawerOpenRatio: 0,
      handleStyle: 'recessed',
      bodyMaterial: 'wood-light',
      bodyColor: '#ddc6a4',
      topMaterial: 'wood-light',
      topColor: '#e2cca9',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2d3138',
      roughness: 0.52,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'atompunk-orbital-dresser',
    name: 'Cômoda Orbital Atompunk',
    description: 'Console Space-Age de coluna dupla com moldura cromada no tampo, pés cônicos e indicadores âmbar frontais.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'dresser-atompunk-07',
    parameters: {
      dresserStyle: 'double-column',
      baseStyle: 'tapered-legs',
      widthMeters: 1.36,
      depthMeters: 0.48,
      heightMeters: 0.86,
      legHeightMeters: 0.16,
      drawerCount: 4,
      drawerOpenRatio: 0,
      handleStyle: 'bar',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#eef0ec',
      topMaterial: 'plastic-molded',
      topColor: '#2e9e97',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#e4e9ee',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-victorian-chest',
    name: 'Cômoda Vitoriana Steampunk',
    description: 'Baú alto vitoriano em mogno escuro com puxadores de latão, cantoneiras rebitadas, engrenagem lateral e manômetro sobre o tampo.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'dresser-steampunk-08',
    parameters: {
      dresserStyle: 'single-column',
      baseStyle: 'tapered-legs',
      widthMeters: 1.04,
      depthMeters: 0.5,
      heightMeters: 1.08,
      legHeightMeters: 0.12,
      drawerCount: 5,
      drawerOpenRatio: 0.15,
      handleStyle: 'knob',
      bodyMaterial: 'wood-dark',
      bodyColor: '#4e2e1d',
      topMaterial: 'wood-dark',
      topColor: '#3f2315',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c69948',
      roughness: 0.46,
      finish: 'satin',
      wearRatio: 0.24,
    },
  },
  {
    id: 'wide-triple-fluted-walnut',
    name: 'Triple-Column Fluted Walnut Credenza',
    description: 'Wide 6-drawer bedroom credenza with fluted vertical walnut fronts, welded matte-black sled base, and brushed brass bars.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'dresser-triple-fluted-09',
    parameters: {
      dresserStyle: 'triple-column',
      baseStyle: 'metal-sled',
      drawerFrontStyle: 'fluted',
      widthMeters: 1.72,
      depthMeters: 0.48,
      heightMeters: 0.78,
      legHeightMeters: 0.16,
      drawerCount: 6,
      drawerOpenRatio: 0.15,
      handleStyle: 'bar',
      hasMirror: false,
      hasCrownMolding: false,
      bodyMaterial: 'wood-dark',
      bodyColor: '#563724',
      topMaterial: 'wood-dark',
      topColor: '#63412b',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c9a252',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'vanity-shaker-mirror-oak',
    name: 'Vanity Shaker Oak Dresser with Mirror',
    description: 'Classic Shaker-paneled bedroom dresser on turned bun feet with cornice molding and a rear twin-stanchion vanity mirror.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'dresser-vanity-mirror-10',
    parameters: {
      dresserStyle: 'split-top',
      baseStyle: 'bun-feet',
      drawerFrontStyle: 'shaker-framed',
      widthMeters: 1.28,
      depthMeters: 0.48,
      heightMeters: 0.86,
      legHeightMeters: 0.1,
      drawerCount: 5,
      drawerOpenRatio: 0,
      handleStyle: 'knob',
      hasMirror: true,
      hasCrownMolding: true,
      bodyMaterial: 'wood-light',
      bodyColor: '#d0aa79',
      topMaterial: 'wood-light',
      topColor: '#d9b587',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c69e4d',
      roughness: 0.44,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
] as const;

export function createDefaultDresserRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<DresserParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: DRESSER_GENERATOR_ID,
    generatorVersion: DRESSER_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...DRESSER_DEFAULT_PARAMETERS },
  });
}
