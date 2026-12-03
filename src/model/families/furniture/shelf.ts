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

export const SHELF_GENERATOR_ID = 'furniture.shelf';
export const SHELF_GENERATOR_VERSION = 1;

export type ShelfFrameStyle = 'panel' | 'industrial';

export interface ShelfParameters extends ParameterRecord {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly panelThicknessMeters: number;
  readonly shelfCount: number;
  readonly columnCount: number;
  readonly hasBackPanel: boolean;
  readonly baseClearanceMeters: number;
  readonly frameStyle: ShelfFrameStyle;
  readonly panelMaterial: MaterialPresetId;
  readonly panelColor: string;
  readonly frameMaterial: MaterialPresetId;
  readonly frameColor: string;
  readonly backingMaterial: MaterialPresetId;
  readonly backingColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly panelRoughness: number;
  readonly frameMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const SHELF_PANEL_MATERIALS = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.6 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 2.0 },
  { value: 'wood-painted', label: 'Painted Wood', weight: 2.2 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.4 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.2 },
  { value: 'stylized-craft', label: 'Stylized Craft', weight: 1.0 },
] as const;

const SHELF_FRAME_MATERIALS = [
  { value: 'wood-light', label: 'Light Oak', weight: 2.4 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.2 },
  { value: 'wood-painted', label: 'Painted Wood', weight: 2.0 },
  { value: 'metal-iron', label: 'Forged Iron', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.2 },
  { value: 'metal-painted', label: 'Painted Metal', weight: 1.8 },
  { value: 'metal-oxidized', label: 'Oxidized Metal', weight: 1.2 },
] as const;

const SHELF_HARDWARE_MATERIALS = [
  { value: 'metal-iron', label: 'Forged Iron', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.6 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.6 },
  { value: 'fantasy-ornate', label: 'Brushed Brass', weight: 1.2 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2.8 },
  { value: 'satin', label: 'Satin', weight: 3.0 },
  { value: 'raw', label: 'Raw', weight: 1.6 },
  { value: 'gloss', label: 'Gloss', weight: 0.9 },
] as const;

export const SHELF_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'frameStyle',
    type: 'enum',
    label: 'Frame Style',
    description: 'Structural architecture: solid side panels or open industrial steel uprights.',
    defaultValue: 'panel',
    group: 'structure',
    choices: [
      { value: 'panel', label: 'Solid Panels', weight: 3.0 },
      { value: 'industrial', label: 'Industrial Frame', weight: 2.4 },
    ],
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.frameStyle',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Total exterior width along X axis.',
    unit: 'm',
    min: 0.3,
    max: 2.4,
    step: 0.01,
    defaultValue: 0.9,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Total exterior depth along Z axis.',
    unit: 'm',
    min: 0.18,
    max: 0.8,
    step: 0.01,
    defaultValue: 0.32,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Total height from floor (Y=0) to top surface.',
    unit: 'm',
    min: 0.5,
    max: 2.8,
    step: 0.01,
    defaultValue: 1.8,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.dimensions',
  },
  {
    key: 'panelThicknessMeters',
    type: 'float',
    label: 'Panel Thickness',
    description: 'Thickness of horizontal shelves, side panels, and vertical dividers.',
    unit: 'm',
    min: 0.012,
    max: 0.06,
    step: 0.001,
    defaultValue: 0.025,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['widthMeters', 'heightMeters'],
    subSeedComponent: 'shelf.thickness',
  },
  {
    key: 'shelfCount',
    type: 'int',
    label: 'Shelf Levels',
    description: 'Total number of horizontal shelf levels including base and top.',
    min: 2,
    max: 10,
    step: 1,
    defaultValue: 5,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters', 'baseClearanceMeters', 'panelThicknessMeters'],
    subSeedComponent: 'shelf.levels',
  },
  {
    key: 'columnCount',
    type: 'int',
    label: 'Columns',
    description: 'Number of vertical bay columns divided by internal uprights.',
    min: 1,
    max: 4,
    step: 1,
    defaultValue: 1,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['widthMeters', 'panelThicknessMeters'],
    subSeedComponent: 'shelf.columns',
  },
  {
    key: 'hasBackPanel',
    type: 'bool',
    label: 'Back Panel',
    description: 'Includes a recessed rear backing panel (or open X-braces when disabled on industrial frames).',
    defaultValue: true,
    group: 'modules',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.backing',
  },
  {
    key: 'baseClearanceMeters',
    type: 'float',
    label: 'Base Clearance',
    description: 'Height of bottom plinth or leveling feet elevating the lowest shelf off the floor.',
    unit: 'm',
    min: 0,
    max: 0.2,
    step: 0.01,
    defaultValue: 0.05,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters'],
    subSeedComponent: 'shelf.base',
  },
  {
    key: 'panelMaterial',
    type: 'enum',
    label: 'Shelf Material',
    description: 'Surface material applied to horizontal shelves and internal dividers.',
    defaultValue: 'wood-light',
    group: 'materials',
    choices: SHELF_PANEL_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.materials',
  },
  {
    key: 'panelColor',
    type: 'color',
    label: 'Shelf Color',
    description: 'Base tint for horizontal shelves.',
    defaultValue: '#c69d6d',
    group: 'appearance',
    palette: ['#c69d6d', '#6e4a31', '#e8ebef', '#3d444e', '#8b6342', '#d7c5ad'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.colors',
  },
  {
    key: 'frameMaterial',
    type: 'enum',
    label: 'Frame / Upright Material',
    description: 'Material for side panels or industrial steel uprights.',
    defaultValue: 'wood-light',
    group: 'materials',
    choices: SHELF_FRAME_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    dependencies: ['frameStyle'],
    subSeedComponent: 'shelf.materials',
  },
  {
    key: 'frameColor',
    type: 'color',
    label: 'Frame Color',
    description: 'Color tint for side panels or steel uprights.',
    defaultValue: '#b88d5d',
    group: 'appearance',
    palette: ['#b88d5d', '#5c3c28', '#2f343c', '#545d68', '#e2e6eb', '#3b4a56'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.colors',
  },
  {
    key: 'backingMaterial',
    type: 'enum',
    label: 'Back Panel Material',
    description: 'Material for the recessed rear backing panel.',
    defaultValue: 'wood-painted',
    group: 'materials',
    choices: SHELF_PANEL_MATERIALS,
    visibleWhen: (p) => p['hasBackPanel'] === true,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.materials',
  },
  {
    key: 'backingColor',
    type: 'color',
    label: 'Back Panel Color',
    description: 'Color tint for the rear backing panel.',
    defaultValue: '#d8ccb8',
    group: 'appearance',
    visibleWhen: (p) => p['hasBackPanel'] === true,
    palette: ['#d8ccb8', '#b99366', '#563a27', '#eef1f5', '#404854'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.colors',
  },
  {
    key: 'hardwareMaterial',
    type: 'enum',
    label: 'Hardware Material',
    description: 'Material for corner brackets, shelf pins, bolts, and cross-braces.',
    defaultValue: 'metal-iron',
    group: 'materials',
    choices: SHELF_HARDWARE_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.materials',
  },
  {
    key: 'hardwareColor',
    type: 'color',
    label: 'Hardware Color',
    description: 'Color tint for brackets and fasteners.',
    defaultValue: '#3a3f47',
    group: 'appearance',
    palette: ['#3a3f47', '#9aa3ad', '#c59742', '#262a30'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.colors',
  },
  {
    key: 'panelRoughness',
    type: 'float',
    label: 'Panel Roughness',
    description: 'Micro-surface roughness of the shelves.',
    min: 0.15,
    max: 0.95,
    step: 0.01,
    defaultValue: 0.56,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.finish',
  },
  {
    key: 'frameMetalness',
    type: 'float',
    label: 'Frame Metalness',
    description: 'Metallic reflectance for the upright structure.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Tiling multiplier for procedural grain.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.finish',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Global sheen profile applied to shelf surfaces.',
    defaultValue: 'satin',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'shelf.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Edge Wear',
    description: 'Controlled patina and shelf-edge usage wear.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.12,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Plank Color Variation',
    description: 'Subtle deterministic tonal difference across shelves.',
    min: 0,
    max: 0.35,
    step: 0.01,
    defaultValue: 0.08,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'shelf.wear',
  },
];

export const SHELF_DEFAULT_PARAMETERS: ShelfParameters = {
  widthMeters: 0.9,
  depthMeters: 0.32,
  heightMeters: 1.8,
  panelThicknessMeters: 0.025,
  shelfCount: 5,
  columnCount: 1,
  hasBackPanel: true,
  baseClearanceMeters: 0.05,
  frameStyle: 'panel',
  panelMaterial: 'wood-light',
  panelColor: '#c69d6d',
  frameMaterial: 'wood-light',
  frameColor: '#b88d5d',
  backingMaterial: 'wood-painted',
  backingColor: '#d8ccb8',
  hardwareMaterial: 'metal-iron',
  hardwareColor: '#3a3f47',
  panelRoughness: 0.56,
  frameMetalness: 0.0,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.12,
  colorVariation: 0.08,
};

export function computeShelfLayoutMetrics(p: ShelfParameters): {
  readonly usableHeightMeters: number;
  readonly verticalGapMeters: number;
  readonly nicheWidthMeters: number;
  readonly uprightThicknessMeters: number;
} {
  const uprightThicknessMeters =
    p.frameStyle === 'industrial'
      ? Math.max(0.024, Math.min(0.048, p.panelThicknessMeters * 1.15))
      : p.panelThicknessMeters;
  const usableHeightMeters =
    p.heightMeters - p.baseClearanceMeters - p.shelfCount * p.panelThicknessMeters;
  const verticalGapMeters = usableHeightMeters / Math.max(1, p.shelfCount - 1);
  const nicheWidthMeters =
    (p.widthMeters - (p.columnCount + 1) * uprightThicknessMeters) / Math.max(1, p.columnCount);
  return {
    usableHeightMeters,
    verticalGapMeters,
    nicheWidthMeters,
    uprightThicknessMeters,
  };
}

export function validateShelfSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as ShelfParameters;
  const diagnostics: Diagnostic[] = [];
  const metrics = computeShelfLayoutMetrics(p);

  if (p.baseClearanceMeters > p.heightMeters * 0.4) {
    diagnostics.push({
      code: 'SHELF_CLEARANCE_TOO_HIGH',
      severity: 'error',
      path: 'parameters.baseClearanceMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: `A altura da base (${(p.baseClearanceMeters * 100).toFixed(0)} cm) ultrapassa 40% da altura total da estante (${(p.heightMeters * 100).toFixed(0)} cm).`,
      hint: 'Reduza a Altura da Base (Base Clearance) ou aumente a Altura Total da estante.',
    });
  }

  if (metrics.verticalGapMeters < 0.12) {
    diagnostics.push({
      code: 'SHELF_GAP_TOO_SMALL',
      severity: 'error',
      path: 'parameters.shelfCount',
      relatedPaths: ['parameters.heightMeters', 'parameters.panelThicknessMeters', 'parameters.baseClearanceMeters'],
      message: `Com ${p.shelfCount} níveis nessa altura (${p.heightMeters.toFixed(2)} m), o vão vertical entre prateleiras caiu para ${(metrics.verticalGapMeters * 100).toFixed(1)} cm (mínimo: 12 cm).`,
      hint: 'Diminua o número de Níveis (Shelf Levels), reduza a espessura dos painéis ou aumente a Altura da estante.',
    });
  }

  if (metrics.nicheWidthMeters < 0.12) {
    diagnostics.push({
      code: 'SHELF_NICHE_TOO_NARROW',
      severity: 'error',
      path: 'parameters.columnCount',
      relatedPaths: ['parameters.widthMeters', 'parameters.panelThicknessMeters'],
      message: `Com ${p.columnCount} colunas em ${p.widthMeters.toFixed(2)} m de largura, cada nicho ficou com apenas ${(metrics.nicheWidthMeters * 100).toFixed(1)} cm (mínimo: 12 cm).`,
      hint: 'Reduza o número de Colunas (Columns) ou aumente a Largura Total da estante.',
    });
  }

  return diagnostics;
}

export interface ShelfPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<ShelfParameters>;
}

export const SHELF_PRESETS: readonly ShelfPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Estante neutra limpa de 1 coluna e 4 níveis em acabamento fosco sem desgaste, pronta para personalizar.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'shelf-base-neutral',
    parameters: {
      widthMeters: 0.85,
      depthMeters: 0.3,
      heightMeters: 1.5,
      panelThicknessMeters: 0.022,
      shelfCount: 4,
      columnCount: 1,
      hasBackPanel: false,
      baseClearanceMeters: 0.0,
      frameStyle: 'panel',
      panelMaterial: 'wood-painted',
      panelColor: '#aeb5bf',
      frameMaterial: 'wood-painted',
      frameColor: '#98a0ac',
      backingMaterial: 'wood-painted',
      backingColor: '#c4cad2',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#7c8591',
      panelRoughness: 0.72,
      frameMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'classic-bookcase',
    name: 'Estante de Livros Clássica',
    description: 'Estante de carvalho claro 0.90 × 0.32 × 1.80 m com 5 níveis, fundo recuado e rodapé elevado.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'shelf-classic-bookcase',
    parameters: {
      widthMeters: 0.9,
      depthMeters: 0.32,
      heightMeters: 1.8,
      panelThicknessMeters: 0.025,
      shelfCount: 5,
      columnCount: 1,
      hasBackPanel: true,
      baseClearanceMeters: 0.05,
      frameStyle: 'panel',
      panelMaterial: 'wood-light',
      panelColor: '#c69d6d',
      frameMaterial: 'wood-light',
      frameColor: '#b58a5a',
      backingMaterial: 'wood-painted',
      backingColor: '#dfd4c1',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#3a3f47',
      panelRoughness: 0.56,
      frameMetalness: 0.0,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.1,
      colorVariation: 0.08,
    },
  },
  {
    id: 'industrial-loft-rack',
    name: 'Estante Industrial Aberta',
    description: 'Rack industrial 1.40 × 0.50 × 2.10 m com montantes em aço forjado, tirantes em X e 5 prateleiras rústicas.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'shelf-industrial-loft',
    parameters: {
      widthMeters: 1.4,
      depthMeters: 0.5,
      heightMeters: 2.1,
      panelThicknessMeters: 0.032,
      shelfCount: 5,
      columnCount: 1,
      hasBackPanel: false,
      baseClearanceMeters: 0.08,
      frameStyle: 'industrial',
      panelMaterial: 'wood-rustic',
      panelColor: '#8d623e',
      frameMaterial: 'metal-iron',
      frameColor: '#2d3239',
      backingMaterial: 'wood-painted',
      backingColor: '#2d3239',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#6f7883',
      panelRoughness: 0.72,
      frameMetalness: 0.86,
      textureScale: 1.1,
      finish: 'raw',
      wearRatio: 0.32,
      colorVariation: 0.14,
    },
  },
  {
    id: 'retail-display-shelf',
    name: 'Estante de Loja (2 Colunas)',
    description: 'Expositor modular 1.20 × 0.40 × 1.50 m em 2 colunas simétricas com acabamento branco acetinado e fundo.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'shelf-retail-display',
    parameters: {
      widthMeters: 1.2,
      depthMeters: 0.4,
      heightMeters: 1.5,
      panelThicknessMeters: 0.024,
      shelfCount: 5,
      columnCount: 2,
      hasBackPanel: true,
      baseClearanceMeters: 0.06,
      frameStyle: 'panel',
      panelMaterial: 'wood-painted',
      panelColor: '#e8ecf0',
      frameMaterial: 'wood-painted',
      frameColor: '#dce2e8',
      backingMaterial: 'wood-painted',
      backingColor: '#d2dae2',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cdd4dc',
      panelRoughness: 0.42,
      frameMetalness: 0.0,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.05,
      colorVariation: 0.02,
    },
  },
  {
    id: 'library-wide-wall',
    name: 'Biblioteca 3 Colunas',
    description: 'Estante alta de nogueira escura 2.00 × 0.34 × 2.20 m com 3 colunas, 6 níveis e fundo estrutural.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'shelf-library-wide',
    parameters: {
      widthMeters: 2.0,
      depthMeters: 0.34,
      heightMeters: 2.2,
      panelThicknessMeters: 0.026,
      shelfCount: 6,
      columnCount: 3,
      hasBackPanel: true,
      baseClearanceMeters: 0.07,
      frameStyle: 'panel',
      panelMaterial: 'wood-dark',
      panelColor: '#5c3b27',
      frameMaterial: 'wood-dark',
      frameColor: '#4c301f',
      backingMaterial: 'wood-dark',
      backingColor: '#442b1c',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#b99043',
      panelRoughness: 0.52,
      frameMetalness: 0.0,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.14,
      colorVariation: 0.1,
    },
  },
  {
    id: 'warehouse-heavy-rack',
    name: 'Estante Metálica de Estoque',
    description: 'Rack industrial de 2 colunas em aço azul-ardósia com 4 níveis fundos para caixas e logística.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'shelf-warehouse-rack',
    parameters: {
      widthMeters: 1.8,
      depthMeters: 0.56,
      heightMeters: 1.95,
      panelThicknessMeters: 0.028,
      shelfCount: 4,
      columnCount: 2,
      hasBackPanel: false,
      baseClearanceMeters: 0.06,
      frameStyle: 'industrial',
      panelMaterial: 'metal-painted',
      panelColor: '#c98836',
      frameMaterial: 'metal-painted',
      frameColor: '#2d4b6e',
      backingMaterial: 'metal-painted',
      backingColor: '#2d4b6e',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#8d96a2',
      panelRoughness: 0.46,
      frameMetalness: 0.65,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.24,
      colorVariation: 0.05,
    },
  },
  {
    id: 'retrofuturist-display',
    name: 'Estante Cápsula Retrofuturista',
    description: 'Estante expositora Space-Age de 1.30 m com 2 colunas, 4 níveis, pés cônicos cromados, acabamento creme/laranja e luzes âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'shelf-retrofuturist-display',
    parameters: {
      widthMeters: 1.3,
      depthMeters: 0.36,
      heightMeters: 1.65,
      panelThicknessMeters: 0.024,
      shelfCount: 4,
      columnCount: 2,
      hasBackPanel: true,
      baseClearanceMeters: 0.09,
      frameStyle: 'panel',
      panelMaterial: 'wood-painted',
      panelColor: '#e6dac4',
      frameMaterial: 'wood-painted',
      frameColor: '#e6dac4',
      backingMaterial: 'wood-painted',
      backingColor: '#ca4b16',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      panelRoughness: 0.24,
      frameMetalness: 0.0,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-apothecary',
    name: 'Estante Boticário Steampunk',
    description: 'Estante vitoriana de 1.28 m em mogno escuro com 2 colunas, 4 prateleiras, cantoneiras de latão rebitadas, pés torneados, engrenagens e tubo de cobre.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'shelf-steampunk-apothecary',
    parameters: {
      widthMeters: 1.28,
      depthMeters: 0.36,
      heightMeters: 1.66,
      panelThicknessMeters: 0.024,
      shelfCount: 4,
      columnCount: 2,
      hasBackPanel: true,
      baseClearanceMeters: 0.08,
      frameStyle: 'panel',
      panelMaterial: 'wood-dark',
      panelColor: '#4e2e1b',
      frameMaterial: 'wood-dark',
      frameColor: '#462817',
      backingMaterial: 'wood-dark',
      backingColor: '#3c2214',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#b58d3d',
      panelRoughness: 0.45,
      frameMetalness: 0.0,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.05,
    },
  },
];

export function createDefaultShelfRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<ShelfParameters> {
  const showcase = SHELF_PRESETS.find((p) => p.id === 'classic-bookcase') ?? SHELF_PRESETS[0];
  const parameters: ShelfParameters = showcase
    ? ({ ...SHELF_DEFAULT_PARAMETERS, ...showcase.parameters } as ShelfParameters)
    : { ...SHELF_DEFAULT_PARAMETERS };

  return createCanonicalDefaultRecipe({
    generatorId: SHELF_GENERATOR_ID,
    generatorVersion: SHELF_GENERATOR_VERSION,
    seed,
    designStyle: showcase?.designStyle ?? 'neutral',
    artisticStyle: showcase?.artisticStyle ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'classic-bookcase',
    parameters,
  });
}
