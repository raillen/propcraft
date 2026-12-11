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

export const CABINET_GENERATOR_ID = 'furniture.cabinet';
export const CABINET_GENERATOR_VERSION = 1;

export type CabinetDoorStyle = 'shaker' | 'flat' | 'glazed-vitrine' | 'louvered';
export type CabinetBaseStyle =
  | 'toe-kick'
  | 'tapered-legs'
  | 'bun-feet'
  | 'hairpin'
  | 'metal-frame';
export type CabinetHandleStyle = 'bar' | 'knob' | 'cup-pull' | 'edge-pull';

export interface CabinetParameters extends ParameterRecord {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly depthMeters: number;
  readonly panelThicknessMeters: number;
  readonly doorCount: number;
  readonly drawerCount: number;
  readonly shelfCount: number;
  readonly gapMeters: number;
  readonly doorStyle: CabinetDoorStyle;
  readonly baseStyle: CabinetBaseStyle;
  readonly handleStyle: CabinetHandleStyle;
  readonly hasCrownMolding: boolean;
  readonly hasMullions: boolean;
  readonly doorAngleDegrees: number;
  readonly drawerExtensionRatio: number;
  readonly carcassMaterial: MaterialPresetId;
  readonly carcassColor: string;
  readonly frontMaterial: MaterialPresetId;
  readonly frontColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly carcassRoughness: number;
  readonly hardwareMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const CABINET_WOOD_MATERIALS = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.8 },
  { value: 'wood-painted', label: 'Painted Lacquer', weight: 2.8 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.8 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.6 },
  { value: 'stylized-craft', label: 'Stylized Craft', weight: 1.0 },
] as const;

const CABINET_HARDWARE_MATERIALS = [
  { value: 'metal-steel', label: 'Brushed Steel', weight: 3.0 },
  { value: 'metal-iron', label: 'Matte Black Iron', weight: 2.8 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.0 },
  { value: 'fantasy-ornate', label: 'Brushed Brass', weight: 2.0 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2.6 },
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.4 },
  { value: 'raw', label: 'Raw', weight: 1.0 },
] as const;

export const CABINET_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'doorStyle',
    type: 'enum',
    label: 'Door Joinery Style',
    description: 'Door construction: classic recessed Shaker frame-and-panel, flush flat slab, glazed display vitrine, or angled louvered slats.',
    defaultValue: 'shaker',
    group: 'structure',
    choices: [
      { value: 'shaker', label: 'Shaker Frame & Panel', weight: 3.0 },
      { value: 'flat', label: 'Flush Flat Slab', weight: 2.2 },
      { value: 'glazed-vitrine', label: 'Glazed Display Vitrine', weight: 1.8 },
      { value: 'louvered', label: 'Louvered Vented Slats', weight: 1.4 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.doorStyle',
  },
  {
    key: 'baseStyle',
    type: 'enum',
    label: 'Base / Leg Style',
    description: 'Lower support architecture: recessed toe-kick plinth, splayed tapered legs, turned bun feet, hairpin rods, or open steel frame.',
    defaultValue: 'toe-kick',
    group: 'structure',
    choices: [
      { value: 'toe-kick', label: 'Recessed Toe-Kick', weight: 3.0 },
      { value: 'tapered-legs', label: 'Tapered Mid-Century Legs', weight: 2.0 },
      { value: 'bun-feet', label: 'Turned Bun Feet', weight: 1.5 },
      { value: 'hairpin', label: 'Hairpin Steel Legs', weight: 1.2 },
      { value: 'metal-frame', label: 'Perimeter Steel Frame', weight: 1.3 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['heightMeters', 'drawerCount', 'shelfCount'],
    subSeedComponent: 'cabinet.baseStyle',
  },
  {
    key: 'handleStyle',
    type: 'enum',
    label: 'Hardware Pull Style',
    description: 'Shape of door and drawer pulls: architectural bar, turned knob, apothecary cup pull, or flush edge tab.',
    defaultValue: 'bar',
    group: 'details',
    choices: [
      { value: 'bar', label: 'Bar Pull', weight: 3.0 },
      { value: 'knob', label: 'Turned Knob', weight: 2.2 },
      { value: 'cup-pull', label: 'Cup / Shell Pull', weight: 1.5 },
      { value: 'edge-pull', label: 'Minimalist Edge Tab', weight: 1.6 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.handles',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Exterior width of the cabinet carcass along X axis.',
    unit: 'm',
    min: 0.45,
    max: 2.4,
    step: 0.01,
    defaultValue: 1.2,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Exterior height from floor (Y=0) to top panel.',
    unit: 'm',
    min: 0.5,
    max: 2.4,
    step: 0.01,
    defaultValue: 1.8,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Exterior depth along Z axis.',
    unit: 'm',
    min: 0.25,
    max: 0.8,
    step: 0.01,
    defaultValue: 0.55,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.dimensions',
  },
  {
    key: 'panelThicknessMeters',
    type: 'float',
    label: 'Panel Thickness',
    description: 'Thickness of structural side, top, bottom, and shelf panels.',
    unit: 'm',
    min: 0.015,
    max: 0.05,
    step: 0.001,
    defaultValue: 0.022,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['widthMeters', 'depthMeters'],
    subSeedComponent: 'cabinet.panels',
  },
  {
    key: 'doorCount',
    type: 'int',
    label: 'Hinged Doors',
    description: 'Number of side-hinged upper doors (1–4 leaves).',
    min: 1,
    max: 4,
    step: 1,
    defaultValue: 2,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['widthMeters', 'gapMeters', 'doorStyle'],
    subSeedComponent: 'cabinet.doors',
  },
  {
    key: 'drawerCount',
    type: 'int',
    label: 'Lower Drawers',
    description: 'Number of stacked sliding drawers in the lower zone (0–4).',
    min: 0,
    max: 4,
    step: 1,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['heightMeters', 'panelThicknessMeters', 'baseStyle'],
    subSeedComponent: 'cabinet.drawers',
  },
  {
    key: 'shelfCount',
    type: 'int',
    label: 'Internal Shelves',
    description: 'Number of horizontal interior shelves behind the hinged doors.',
    min: 0,
    max: 6,
    step: 1,
    defaultValue: 2,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters', 'drawerCount', 'baseStyle'],
    subSeedComponent: 'cabinet.shelves',
  },
  {
    key: 'gapMeters',
    type: 'float',
    label: 'Reveal Gap',
    description: 'Precision clearance gap between doors, drawers, and carcass edges.',
    unit: 'm',
    min: 0.002,
    max: 0.008,
    step: 0.001,
    defaultValue: 0.003,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.gaps',
  },
  {
    key: 'hasCrownMolding',
    type: 'bool',
    label: 'Top Crown Cornice',
    description: 'Adds a stepped architectural cornice molding just beneath the top slab overhang.',
    defaultValue: false,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.crown',
  },
  {
    key: 'hasMullions',
    type: 'bool',
    label: 'Vitrine Glass Mullions',
    description: 'Divides glazed vitrine door panes with slim muntin bars.',
    defaultValue: true,
    group: 'details',
    visibleWhen: (p) => p['doorStyle'] === 'glazed-vitrine',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['doorStyle'],
    subSeedComponent: 'cabinet.mullions',
  },
  {
    key: 'doorAngleDegrees',
    type: 'float',
    label: 'Door Open Angle',
    description: 'Articulated swing angle of hinged doors around their vertical side hinges.',
    unit: '°',
    min: 0,
    max: 110,
    step: 1,
    defaultValue: 0,
    group: 'modules',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'cabinet.pose',
  },
  {
    key: 'drawerExtensionRatio',
    type: 'float',
    label: 'Drawer Extension',
    description: 'Proportional forward extension of lower drawers along +Z.',
    min: 0,
    max: 0.8,
    step: 0.05,
    defaultValue: 0,
    group: 'modules',
    visibleWhen: (p) => typeof p['drawerCount'] === 'number' && p['drawerCount'] > 0,
    affects: 'geometry',
    randomPolicy: 'fixed',
    dependencies: ['drawerCount'],
    subSeedComponent: 'cabinet.pose',
  },
  {
    key: 'carcassMaterial',
    type: 'enum',
    label: 'Carcass Material',
    description: 'Material for the outer body, plinth, and interior shelves.',
    defaultValue: 'wood-dark',
    group: 'materials',
    choices: CABINET_WOOD_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.materials',
  },
  {
    key: 'carcassColor',
    type: 'color',
    label: 'Carcass Color',
    description: 'Base albedo tint for the cabinet body.',
    defaultValue: '#63412b',
    group: 'appearance',
    palette: ['#63412b', '#c69e70', '#e5e8ec', '#35434f', '#4b3322', '#9b8d7a'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.colors',
  },
  {
    key: 'frontMaterial',
    type: 'enum',
    label: 'Door & Drawer Material',
    description: 'Material for hinged door leaves and drawer fronts.',
    defaultValue: 'wood-dark',
    group: 'materials',
    choices: CABINET_WOOD_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.materials',
  },
  {
    key: 'frontColor',
    type: 'color',
    label: 'Door & Drawer Color',
    description: 'Color tint for doors and drawer fronts.',
    defaultValue: '#6d4830',
    group: 'appearance',
    palette: ['#6d4830', '#cfa87a', '#f0f2f5', '#2f4b5c', '#576b59', '#3b424c'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.colors',
  },
  {
    key: 'hardwareMaterial',
    type: 'enum',
    label: 'Hardware Material',
    description: 'Material for door pulls, drawer handles, hinges, legs, and runner rails.',
    defaultValue: 'fantasy-ornate',
    group: 'materials',
    choices: CABINET_HARDWARE_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.materials',
  },
  {
    key: 'hardwareColor',
    type: 'color',
    label: 'Hardware Color',
    description: 'Color tint for pulls and hinges.',
    defaultValue: '#c2994a',
    group: 'appearance',
    palette: ['#c2994a', '#2b3038', '#b8c0c9', '#7d8690'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.colors',
  },
  {
    key: 'carcassRoughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Micro-surface roughness of the cabinet finish.',
    min: 0.15,
    max: 0.9,
    step: 0.01,
    defaultValue: 0.48,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.finish',
  },
  {
    key: 'hardwareMetalness',
    type: 'float',
    label: 'Hardware Metalness',
    description: 'Metallic reflectance of handles and hinges.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.86,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Tiling multiplier for wood grain or painted finish.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.finish',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Global sheen profile.',
    defaultValue: 'satin',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'cabinet.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Edge Wear',
    description: 'Subtle wear along handle zones and edges.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.1,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Panel Tonal Variation',
    description: 'Subtle tonal variation between individual doors and drawers.',
    min: 0,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.06,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'cabinet.wear',
  },
];

export const CABINET_DEFAULT_PARAMETERS: CabinetParameters = {
  widthMeters: 1.2,
  heightMeters: 1.8,
  depthMeters: 0.55,
  panelThicknessMeters: 0.022,
  doorCount: 2,
  drawerCount: 0,
  shelfCount: 2,
  gapMeters: 0.003,
  doorStyle: 'shaker',
  baseStyle: 'toe-kick',
  handleStyle: 'bar',
  hasCrownMolding: false,
  hasMullions: true,
  doorAngleDegrees: 0,
  drawerExtensionRatio: 0,
  carcassMaterial: 'wood-dark',
  carcassColor: '#63412b',
  frontMaterial: 'wood-dark',
  frontColor: '#6d4830',
  hardwareMaterial: 'fantasy-ornate',
  hardwareColor: '#c2994a',
  carcassRoughness: 0.48,
  hardwareMetalness: 0.86,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.1,
  colorVariation: 0.06,
};

export interface CabinetLayoutMetrics {
  readonly plinthHeightMeters: number;
  readonly innerWidthMeters: number;
  readonly innerHeightMeters: number;
  readonly innerDepthMeters: number;
  readonly doorLeafWidthMeters: number;
  readonly drawerZoneHeightMeters: number;
  readonly singleDrawerHeightMeters: number;
  readonly doorZoneHeightMeters: number;
  readonly shelfGapMeters: number;
}

export function resolveCabinetBaseHeightMeters(p: CabinetParameters): number {
  const baseStyle = p.baseStyle ?? 'toe-kick';
  if (baseStyle === 'tapered-legs' || baseStyle === 'hairpin' || baseStyle === 'metal-frame') {
    return Math.min(0.2, Math.max(0.09, p.heightMeters * 0.13));
  }
  if (baseStyle === 'bun-feet') {
    return Math.min(0.095, Math.max(0.055, p.heightMeters * 0.052));
  }
  return Math.min(0.08, Math.max(0.04, p.heightMeters * 0.045));
}

export function computeCabinetLayoutMetrics(p: CabinetParameters): CabinetLayoutMetrics {
  const plinthHeightMeters = resolveCabinetBaseHeightMeters(p);
  const innerWidthMeters = p.widthMeters - p.panelThicknessMeters * 2;
  const innerHeightMeters = p.heightMeters - plinthHeightMeters - p.panelThicknessMeters * 2;
  const backPanelThickness = Math.min(0.01, p.panelThicknessMeters * 0.45);
  const doorThickness = Math.min(0.022, p.panelThicknessMeters * 0.95);
  const innerDepthMeters = p.depthMeters - backPanelThickness - doorThickness;

  const doorLeafWidthMeters =
    (p.widthMeters - (p.doorCount + 1) * p.gapMeters) / Math.max(1, p.doorCount);

  let drawerZoneHeightMeters = 0;
  let singleDrawerHeightMeters = 0;
  let doorZoneHeightMeters = innerHeightMeters;

  if (p.drawerCount > 0) {
    // Target ~0.16..0.22 m per drawer while reserving at least 42% of inner height for upper doors
    const idealDrawerTotal = p.drawerCount * 0.18;
    const maxDrawerZone = Math.max(0, innerHeightMeters - p.panelThicknessMeters - 0.24);
    drawerZoneHeightMeters = Math.min(
      Math.max(idealDrawerTotal, p.drawerCount * 0.115),
      Math.min(innerHeightMeters * 0.56, maxDrawerZone),
    );
    singleDrawerHeightMeters =
      (drawerZoneHeightMeters - (p.drawerCount + 1) * p.gapMeters) / p.drawerCount;
    doorZoneHeightMeters = innerHeightMeters - drawerZoneHeightMeters - p.panelThicknessMeters;
  }

  const shelfGapMeters =
    p.shelfCount > 0
      ? (doorZoneHeightMeters - p.shelfCount * p.panelThicknessMeters) / (p.shelfCount + 1)
      : doorZoneHeightMeters;

  return {
    plinthHeightMeters,
    innerWidthMeters,
    innerHeightMeters,
    innerDepthMeters,
    doorLeafWidthMeters,
    drawerZoneHeightMeters,
    singleDrawerHeightMeters,
    doorZoneHeightMeters,
    shelfGapMeters,
  };
}

export function validateCabinetSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as CabinetParameters;
  const diagnostics: Diagnostic[] = [];
  const layout = computeCabinetLayoutMetrics(p);

  if (p.panelThicknessMeters * 2 >= Math.min(p.widthMeters, p.depthMeters) * 0.45) {
    diagnostics.push({
      code: 'CABINET_PANEL_TOO_THICK',
      severity: 'error',
      path: 'parameters.panelThicknessMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.depthMeters'],
      message: `A espessura dos painéis (${(p.panelThicknessMeters * 100).toFixed(1)} cm) é grande demais para as dimensões do armário.`,
      hint: 'Reduza a Espessura dos Painéis (Panel Thickness) ou aumente a Largura e Profundidade.',
    });
  }

  const minDoorWidth = p.doorStyle === 'glazed-vitrine' ? 0.2 : 0.15;
  if (layout.doorLeafWidthMeters < minDoorWidth) {
    diagnostics.push({
      code: 'CABINET_DOOR_TOO_NARROW',
      severity: 'error',
      path: 'parameters.doorCount',
      relatedPaths: ['parameters.widthMeters', 'parameters.gapMeters', 'parameters.doorStyle'],
      message: `Com ${p.doorCount} portas em ${p.widthMeters.toFixed(2)} m de largura, cada folha ficou com apenas ${(layout.doorLeafWidthMeters * 100).toFixed(1)} cm (mínimo: ${(minDoorWidth * 100).toFixed(0)} cm).`,
      hint: 'Reduza a quantidade de Portas (Hinged Doors) ou aumente a Largura do armário.',
    });
  }

  if (p.drawerCount > 0 && layout.singleDrawerHeightMeters < 0.1) {
    diagnostics.push({
      code: 'CABINET_DRAWER_TOO_SHORT',
      severity: 'error',
      path: 'parameters.drawerCount',
      relatedPaths: ['parameters.heightMeters', 'parameters.baseStyle'],
      message: `Com ${p.drawerCount} gavetas em um armário de ${p.heightMeters.toFixed(2)} m de altura, cada gaveta ficou com apenas ${(Math.max(0, layout.singleDrawerHeightMeters) * 100).toFixed(1)} cm (mínimo: 10 cm).`,
      hint: 'Diminua o número de Gavetas Inferiores (Lower Drawers), escolha base baixa (Toe-Kick) ou aumente a Altura do armário.',
    });
  }

  if (p.shelfCount > 0 && layout.shelfGapMeters < 0.12) {
    diagnostics.push({
      code: 'CABINET_SHELF_GAP_TOO_SMALL',
      severity: 'error',
      path: 'parameters.shelfCount',
      relatedPaths: ['parameters.heightMeters', 'parameters.drawerCount', 'parameters.baseStyle'],
      message: `Com ${p.shelfCount} prateleiras internas nessa zona superior, o vão útil ficou com apenas ${(Math.max(0, layout.shelfGapMeters) * 100).toFixed(1)} cm (mínimo: 12 cm).`,
      hint: 'Reduza as Prateleiras Internas (Internal Shelves), diminua as gavetas ou aumente a Altura do armário.',
    });
  }

  return diagnostics;
}

export interface CabinetPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<CabinetParameters>;
}

export const CABINET_PRESETS: readonly CabinetPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Armário neutro fechado de 2 portas e 1 prateleira em acabamento fosco sem desgaste, pronto para personalizar.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-base-neutral',
    parameters: {
      widthMeters: 1.0,
      heightMeters: 1.6,
      depthMeters: 0.5,
      panelThicknessMeters: 0.022,
      doorCount: 2,
      drawerCount: 0,
      shelfCount: 1,
      gapMeters: 0.003,
      doorStyle: 'flat',
      baseStyle: 'toe-kick',
      handleStyle: 'bar',
      hasCrownMolding: false,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-painted',
      carcassColor: '#aeb5bf',
      frontMaterial: 'wood-painted',
      frontColor: '#c0c6cf',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#7a828e',
      carcassRoughness: 0.72,
      hardwareMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'wardrobe-classic',
    name: 'Roupeiro Clássico (2 Portas)',
    description: 'Roupeiro 1.20 × 0.55 × 1.80 m em nogueira escura com 2 portas molduradas Shaker, puxadores em latão e 2 prateleiras.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-wardrobe-classic',
    parameters: {
      widthMeters: 1.2,
      heightMeters: 1.8,
      depthMeters: 0.55,
      panelThicknessMeters: 0.022,
      doorCount: 2,
      drawerCount: 0,
      shelfCount: 2,
      gapMeters: 0.003,
      doorStyle: 'shaker',
      baseStyle: 'toe-kick',
      handleStyle: 'bar',
      hasCrownMolding: true,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-dark',
      carcassColor: '#5f3e29',
      frontMaterial: 'wood-dark',
      frontColor: '#6d4730',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c2994a',
      carcassRoughness: 0.48,
      hardwareMetalness: 0.86,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.08,
      colorVariation: 0.06,
    },
  },
  {
    id: 'kitchen-base-cabinet',
    name: 'Armário de Cozinha (2 Portas + Gaveta)',
    description: 'Módulo de cozinha 0.90 × 0.55 × 0.85 m laqueado verde-sálvia com 2 portas Shaker, 1 gaveta com puxador concha e tampo.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-kitchen-base',
    parameters: {
      widthMeters: 0.9,
      heightMeters: 0.85,
      depthMeters: 0.55,
      panelThicknessMeters: 0.022,
      doorCount: 2,
      drawerCount: 1,
      shelfCount: 1,
      gapMeters: 0.003,
      doorStyle: 'shaker',
      baseStyle: 'toe-kick',
      handleStyle: 'cup-pull',
      hasCrownMolding: false,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-light',
      carcassColor: '#c9a374',
      frontMaterial: 'wood-painted',
      frontColor: '#546b5c',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#292e36',
      carcassRoughness: 0.42,
      hardwareMetalness: 0.82,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.06,
      colorVariation: 0.03,
    },
  },
  {
    id: 'office-file-cabinet',
    name: 'Arquivo de Escritório (1 Porta)',
    description: 'Armário metálico vertical 0.60 × 0.45 × 1.30 m com 1 porta articulada e 3 prateleiras internas para pastas.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-office-file',
    parameters: {
      widthMeters: 0.6,
      heightMeters: 1.3,
      depthMeters: 0.45,
      panelThicknessMeters: 0.018,
      doorCount: 1,
      drawerCount: 0,
      shelfCount: 3,
      gapMeters: 0.003,
      doorStyle: 'flat',
      baseStyle: 'toe-kick',
      handleStyle: 'bar',
      hasCrownMolding: false,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'metal-painted',
      carcassColor: '#48525e',
      frontMaterial: 'metal-painted',
      frontColor: '#566270',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#cfd6de',
      carcassRoughness: 0.36,
      hardwareMetalness: 0.92,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.14,
      colorVariation: 0.02,
    },
  },
  {
    id: 'open-showcase-wardrobe',
    name: 'Armário Aberto (Portas + Gavetas)',
    description: 'Armário em carvalho claro 1.30 × 0.56 × 1.90 m demonstrando portas abertas a 62° e 2 gavetas inferiores estendidas.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-open-showcase',
    parameters: {
      widthMeters: 1.3,
      heightMeters: 1.9,
      depthMeters: 0.56,
      panelThicknessMeters: 0.022,
      doorCount: 2,
      drawerCount: 2,
      shelfCount: 3,
      gapMeters: 0.003,
      doorStyle: 'shaker',
      baseStyle: 'toe-kick',
      handleStyle: 'bar',
      hasCrownMolding: false,
      hasMullions: false,
      doorAngleDegrees: 62,
      drawerExtensionRatio: 0.55,
      carcassMaterial: 'wood-light',
      carcassColor: '#c79e6e',
      frontMaterial: 'wood-light',
      frontColor: '#d1ab7c',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2d323a',
      carcassRoughness: 0.52,
      hardwareMetalness: 0.84,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.08,
      colorVariation: 0.08,
    },
  },
  {
    id: 'credenza-four-door',
    name: 'Buffet / Aparador (4 Portas)',
    description: 'Aparador baixo de 1.80 × 0.48 × 0.84 m em branco acetinado com base estrutural em aço preto e 4 folhas articuladas.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-credenza-4',
    parameters: {
      widthMeters: 1.8,
      heightMeters: 0.84,
      depthMeters: 0.48,
      panelThicknessMeters: 0.022,
      doorCount: 4,
      drawerCount: 0,
      shelfCount: 1,
      gapMeters: 0.003,
      doorStyle: 'flat',
      baseStyle: 'metal-frame',
      handleStyle: 'edge-pull',
      hasCrownMolding: false,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-light',
      carcassColor: '#bc9160',
      frontMaterial: 'wood-painted',
      frontColor: '#eef1f4',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2b3038',
      carcassRoughness: 0.4,
      hardwareMetalness: 0.85,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.05,
      colorVariation: 0.02,
    },
  },
  {
    id: 'glazed-display-vitrine',
    name: 'Cristaleira / Vitrine Envidraçada',
    description: 'Cristaleira clássica 1.08 × 0.40 × 1.94 m com portas envidraçadas com quadriculado, coroa superior, 1 gaveta e pés torneados.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-glazed-vitrine',
    parameters: {
      widthMeters: 1.08,
      heightMeters: 1.94,
      depthMeters: 0.4,
      panelThicknessMeters: 0.022,
      doorCount: 2,
      drawerCount: 1,
      shelfCount: 4,
      gapMeters: 0.003,
      doorStyle: 'glazed-vitrine',
      baseStyle: 'bun-feet',
      handleStyle: 'knob',
      hasCrownMolding: true,
      hasMullions: true,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-painted',
      carcassColor: '#2a3642',
      frontMaterial: 'wood-painted',
      frontColor: '#313f4d',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c69f4f',
      carcassRoughness: 0.42,
      hardwareMetalness: 0.88,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.08,
      colorVariation: 0.04,
    },
  },
  {
    id: 'louvered-media-credenza',
    name: 'Rack Credenza Ripado Mid-Century',
    description: 'Credenza baixa 1.65 × 0.44 × 0.78 m em carvalho com 3 portas venezianas ripadas, pés cônicos abertos e puxadores embutidos.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-louvered-credenza',
    parameters: {
      widthMeters: 1.65,
      heightMeters: 0.78,
      depthMeters: 0.44,
      panelThicknessMeters: 0.022,
      doorCount: 3,
      drawerCount: 0,
      shelfCount: 1,
      gapMeters: 0.003,
      doorStyle: 'louvered',
      baseStyle: 'tapered-legs',
      handleStyle: 'edge-pull',
      hasCrownMolding: false,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-light',
      carcassColor: '#b98955',
      frontMaterial: 'wood-light',
      frontColor: '#c49663',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#b89246',
      carcassRoughness: 0.48,
      hardwareMetalness: 0.86,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.06,
      colorVariation: 0.08,
    },
  },
  {
    id: 'retrofuturist-console',
    name: 'Armário Console Retrofuturista',
    description: 'Console modular Space-Age 1.32 × 0.50 × 1.18 m com 2 portas, 2 gavetas, pés cônicos cromados, moldura frontal e detalhes âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-retrofuturist-console',
    parameters: {
      widthMeters: 1.32,
      heightMeters: 1.18,
      depthMeters: 0.5,
      panelThicknessMeters: 0.022,
      doorCount: 2,
      drawerCount: 2,
      shelfCount: 1,
      gapMeters: 0.003,
      doorStyle: 'flat',
      baseStyle: 'toe-kick',
      handleStyle: 'bar',
      hasCrownMolding: false,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-painted',
      carcassColor: '#e6dac4',
      frontMaterial: 'wood-painted',
      frontColor: '#ca4b16',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      carcassRoughness: 0.24,
      hardwareMetalness: 0.94,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-clockwork-cabinet',
    name: 'Armário Relojoeiro Steampunk',
    description: 'Armário vitoriano de oficina 1.24 × 0.48 × 1.26 m em mogno escuro com cantoneiras rebitadas de latão, pés torneados, engrenagens laterais e manômetro.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'cabinet-steampunk-clockwork',
    parameters: {
      widthMeters: 1.24,
      heightMeters: 1.26,
      depthMeters: 0.48,
      panelThicknessMeters: 0.022,
      doorCount: 2,
      drawerCount: 3,
      shelfCount: 2,
      gapMeters: 0.003,
      doorStyle: 'shaker',
      baseStyle: 'toe-kick',
      handleStyle: 'cup-pull',
      hasCrownMolding: true,
      hasMullions: false,
      doorAngleDegrees: 0,
      drawerExtensionRatio: 0,
      carcassMaterial: 'wood-dark',
      carcassColor: '#4e2e1b',
      frontMaterial: 'wood-dark',
      frontColor: '#5c3620',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#b58d3d',
      carcassRoughness: 0.44,
      hardwareMetalness: 0.9,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.05,
    },
  },
];

export function createDefaultCabinetRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<CabinetParameters> {
  const showcase = CABINET_PRESETS.find((p) => p.id === 'wardrobe-classic') ?? CABINET_PRESETS[0];
  const parameters: CabinetParameters = showcase
    ? ({ ...CABINET_DEFAULT_PARAMETERS, ...showcase.parameters } as CabinetParameters)
    : { ...CABINET_DEFAULT_PARAMETERS };

  return createCanonicalDefaultRecipe({
    generatorId: CABINET_GENERATOR_ID,
    generatorVersion: CABINET_GENERATOR_VERSION,
    seed,
    designStyle: showcase?.designStyle ?? 'neutral',
    artisticStyle: showcase?.artisticStyle ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'wardrobe-classic',
    parameters,
  });
}
