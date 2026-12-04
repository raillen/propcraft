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

export const TABLE_GENERATOR_ID = 'furniture.table';
export const TABLE_GENERATOR_VERSION = 1;

export type TableTopShape =
  | 'rectangle'
  | 'square'
  | 'round'
  | 'oval'
  | 'rounded-rectangle';

export type TableBaseStyle =
  | 'four-legs'
  | 'pedestal'
  | 'trestle'
  | 'monoblock-plastic'
  | 'folding-x'
  | 'bistro-claw'
  | 'hairpin';

export type TableLegProfile = 'square' | 'round' | 'tapered';

export interface TableParameters extends ParameterRecord {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly topThicknessMeters: number;
  readonly topShape: TableTopShape;
  readonly cornerRadiusMeters: number;
  readonly bevelMeters: number;
  readonly baseStyle: TableBaseStyle;
  readonly legProfile: TableLegProfile;
  readonly legWidthMeters: number;
  readonly legInsetMeters: number;
  readonly legTiltDegrees: number;
  readonly legTaperRatio: number;
  readonly pedestalRadiusRatio: number;
  readonly hasApron: boolean;
  readonly hasCrossbar: boolean;
  readonly hasHardware: boolean;
  readonly topMaterial: MaterialPresetId;
  readonly topColor: string;
  readonly structureMaterial: MaterialPresetId;
  readonly structureColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly topRoughness: number;
  readonly structureRoughness: number;
  readonly structureMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const TOP_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 2.8 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.5 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.8 },
  { value: 'wood-painted', label: 'Painted Wood', weight: 1.2 },
  { value: 'plastic-molded', label: 'Molded Plastic', weight: 2.4 },
  { value: 'stone-marble', label: 'Polished Marble', weight: 1.5 },
  { value: 'metal-iron', label: 'Forged Iron', weight: 1.6 },
  { value: 'metal-painted', label: 'Painted Metal', weight: 1.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.0 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 0.6 },
  { value: 'metal-oxidized', label: 'Oxidized Metal', weight: 0.6 },
  { value: 'stylized-craft', label: 'Stylized Craft', weight: 0.9 },
] as const;

const STRUCTURE_MATERIAL_CHOICES = [
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.2 },
  { value: 'wood-light', label: 'Light Oak', weight: 2.2 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.6 },
  { value: 'wood-painted', label: 'Painted Wood', weight: 1 },
  { value: 'plastic-molded', label: 'Molded Plastic', weight: 2.2 },
  { value: 'metal-iron', label: 'Forged Iron', weight: 2.8 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.8 },
  { value: 'metal-painted', label: 'Painted Metal', weight: 2.0 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.2 },
  { value: 'metal-oxidized', label: 'Oxidized Metal', weight: 1 },
  { value: 'stylized-craft', label: 'Stylized Craft', weight: 0.8 },
  { value: 'fantasy-ornate', label: 'Fantasy Ornate', weight: 0.5 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Forged Iron', weight: 3 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.5 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.8 },
  { value: 'metal-oxidized', label: 'Oxidized Metal', weight: 1.2 },
  { value: 'plastic-molded', label: 'Molded Plastic', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Fantasy Ornate', weight: 1 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2 },
  { value: 'satin', label: 'Satin', weight: 3 },
  { value: 'gloss', label: 'Gloss', weight: 1 },
  { value: 'raw', label: 'Raw', weight: 2 },
] as const;

export const TABLE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'topShape',
    type: 'enum',
    label: 'Tabletop Shape',
    description: 'Planar silhouette of the tabletop panel.',
    defaultValue: 'rectangle',
    group: 'geometry',
    choices: [
      { value: 'rectangle', label: 'Rectangle', weight: 3 },
      { value: 'rounded-rectangle', label: 'Rounded Rectangle', weight: 2.5 },
      { value: 'square', label: 'Square', weight: 1.5 },
      { value: 'round', label: 'Round', weight: 2 },
      { value: 'oval', label: 'Oval', weight: 1.8 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'top.topology',
  },
  {
    key: 'baseStyle',
    type: 'enum',
    label: 'Base Structure',
    description: 'Mutually exclusive structural support system.',
    defaultValue: 'four-legs',
    group: 'structure',
    choices: [
      { value: 'four-legs', label: 'Four Legs', weight: 2.6 },
      { value: 'monoblock-plastic', label: 'Monoblock Plastic (Bar)', weight: 2.4 },
      { value: 'folding-x', label: 'Folding X-Frame (Bar)', weight: 2.4 },
      { value: 'bistro-claw', label: 'Bistro Cast-Iron Claw', weight: 2.2 },
      { value: 'pedestal', label: 'Central Pedestal', weight: 1.8 },
      { value: 'trestle', label: 'Trestle Frame', weight: 1.6 },
      { value: 'hairpin', label: 'Hairpin Steel Rods', weight: 1.8 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'base.topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Overall usable tabletop width along X.',
    unit: 'm',
    min: 0.4,
    max: 2.8,
    step: 0.01,
    defaultValue: 1.5,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['topShape', 'baseStyle'],
    subSeedComponent: 'top.dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Overall usable tabletop depth along Z. Linked to width for round and square tops.',
    unit: 'm',
    min: 0.35,
    max: 1.6,
    step: 0.01,
    defaultValue: 0.85,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['topShape', 'widthMeters'],
    subSeedComponent: 'top.dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Total vertical height from floor (Y=0) to top surface.',
    unit: 'm',
    min: 0.35,
    max: 1.15,
    step: 0.01,
    defaultValue: 0.75,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle'],
    subSeedComponent: 'top.dimensions',
  },
  {
    key: 'topThicknessMeters',
    type: 'float',
    label: 'Top Thickness',
    description: 'Solid vertical thickness of the tabletop panel.',
    unit: 'm',
    min: 0.012,
    max: 0.1,
    step: 0.001,
    defaultValue: 0.036,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters'],
    subSeedComponent: 'top.dimensions',
  },
  {
    key: 'cornerRadiusMeters',
    type: 'float',
    label: 'Corner Radius',
    description: 'Planar corner rounding radius for rounded-rectangle tabletops.',
    unit: 'm',
    min: 0.01,
    max: 0.25,
    step: 0.005,
    defaultValue: 0.07,
    group: 'geometry',
    visibleWhen: (p) => p['topShape'] === 'rounded-rectangle',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['topShape', 'widthMeters', 'depthMeters'],
    subSeedComponent: 'top.profile',
  },
  {
    key: 'bevelMeters',
    type: 'float',
    label: 'Edge Bevel',
    description: 'Chamfer size on the tabletop rim and structural edges.',
    unit: 'm',
    min: 0.0,
    max: 0.02,
    step: 0.001,
    defaultValue: 0.006,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['topThicknessMeters'],
    subSeedComponent: 'top.profile',
  },
  {
    key: 'legProfile',
    type: 'enum',
    label: 'Leg Profile',
    description: 'Cross-sectional shape of structural legs.',
    defaultValue: 'square',
    group: 'structure',
    visibleWhen: (p) =>
      p['baseStyle'] === 'four-legs' ||
      p['baseStyle'] === 'trestle' ||
      p['baseStyle'] === 'folding-x',
    choices: [
      { value: 'square', label: 'Square / Flat Bar', weight: 2.5 },
      { value: 'round', label: 'Cylindrical / Tubular', weight: 2.4 },
      { value: 'tapered', label: 'Tapered', weight: 2.2 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['baseStyle'],
    subSeedComponent: 'base.profile',
  },
  {
    key: 'legWidthMeters',
    type: 'float',
    label: 'Leg Width',
    description: 'Section width or tube diameter of the legs.',
    unit: 'm',
    min: 0.016,
    max: 0.14,
    step: 0.002,
    defaultValue: 0.06,
    group: 'structure',
    visibleWhen: (p) => p['baseStyle'] !== 'pedestal' && p['baseStyle'] !== 'bistro-claw',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle', 'widthMeters', 'depthMeters'],
    subSeedComponent: 'base.dimensions',
  },
  {
    key: 'legInsetMeters',
    type: 'float',
    label: 'Leg Inset',
    description: 'Distance from tabletop outer edge to leg or frame center.',
    unit: 'm',
    min: 0.025,
    max: 0.25,
    step: 0.005,
    defaultValue: 0.09,
    group: 'structure',
    visibleWhen: (p) => p['baseStyle'] !== 'pedestal' && p['baseStyle'] !== 'bistro-claw',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle', 'topShape', 'legWidthMeters', 'bevelMeters'],
    subSeedComponent: 'base.dimensions',
  },
  {
    key: 'legTiltDegrees',
    type: 'float',
    label: 'Leg Splay',
    description: 'Outward leg tilt angle in degrees (converted to radians internally).',
    unit: '°',
    min: 0,
    max: 12,
    step: 0.5,
    defaultValue: 0,
    group: 'structure',
    visibleWhen: (p) =>
      p['baseStyle'] === 'four-legs' ||
      p['baseStyle'] === 'monoblock-plastic' ||
      p['baseStyle'] === 'hairpin',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle'],
    subSeedComponent: 'base.profile',
  },
  {
    key: 'legTaperRatio',
    type: 'float',
    label: 'Leg Taper Ratio',
    description: 'Foot-to-top width ratio for tapered or monoblock legs.',
    min: 0.55,
    max: 1.0,
    step: 0.01,
    defaultValue: 0.72,
    group: 'structure',
    visibleWhen: (p) =>
      p['baseStyle'] === 'monoblock-plastic' ||
      ((p['baseStyle'] === 'four-legs' || p['baseStyle'] === 'trestle') && p['legProfile'] === 'tapered'),
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle', 'legProfile'],
    subSeedComponent: 'base.profile',
  },
  {
    key: 'pedestalRadiusRatio',
    type: 'float',
    label: 'Base Spread Ratio',
    description: 'Pedestal plate or cast-iron claw spread relative to tabletop half-span.',
    min: 0.35,
    max: 0.72,
    step: 0.02,
    defaultValue: 0.52,
    group: 'structure',
    visibleWhen: (p) => p['baseStyle'] === 'pedestal' || p['baseStyle'] === 'bistro-claw',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['baseStyle'],
    subSeedComponent: 'base.dimensions',
  },
  {
    key: 'hasApron',
    type: 'bool',
    label: 'Apron / Molded Skirt',
    description: 'Under-top apron rails, molded plastic perimeter skirt, or angle frame.',
    defaultValue: true,
    group: 'modules',
    visibleWhen: (p) =>
      p['baseStyle'] === 'four-legs' ||
      p['baseStyle'] === 'monoblock-plastic' ||
      p['baseStyle'] === 'hairpin',
    affects: 'geometry',
    randomPolicy: 'weighted',
    trueWeight: 0.72,
    dependencies: ['baseStyle'],
    subSeedComponent: 'modules.apron',
  },
  {
    key: 'hasCrossbar',
    type: 'bool',
    label: 'Lower Stretcher / Footrest',
    description: 'Lower tie-bar / H-stretcher on legged frames, or circular bar footrest ring on pedestals.',
    defaultValue: false,
    group: 'modules',
    affects: 'geometry',
    randomPolicy: 'weighted',
    trueWeight: 0.48,
    dependencies: ['baseStyle'],
    subSeedComponent: 'modules.crossbar',
  },
  {
    key: 'hasHardware',
    type: 'bool',
    label: 'Hardware & Caps',
    description: 'Brackets, folding pivots, umbrella cap, trim, and floor glides (LOD0/LOD1).',
    defaultValue: true,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    trueWeight: 0.85,
    subSeedComponent: 'details.hardware',
  },
  {
    key: 'topMaterial',
    type: 'material',
    label: 'Top Material',
    description: 'Shared material library preset for the tabletop.',
    defaultValue: 'wood-light',
    group: 'materials',
    choices: TOP_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.top',
  },
  {
    key: 'topColor',
    type: 'color',
    label: 'Top Color',
    description: 'Base albedo tint for the tabletop surface.',
    defaultValue: '#c9a273',
    group: 'materials',
    palette: ['#c9a273', '#a67b51', '#6e4930', '#eef2f5', '#c82b2e', '#235789', '#ebe7df', '#2d343b', '#254036'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.top',
  },
  {
    key: 'structureMaterial',
    type: 'material',
    label: 'Structure Material',
    description: 'Shared material preset for legs, pedestal, or trestle.',
    defaultValue: 'wood-dark',
    group: 'materials',
    choices: STRUCTURE_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.structure',
  },
  {
    key: 'structureColor',
    type: 'color',
    label: 'Structure Color',
    description: 'Base albedo tint for the table frame and supports.',
    defaultValue: '#523726',
    group: 'materials',
    palette: ['#523726', '#2a2e34', '#9ea8b2', '#eef2f5', '#c82b2e', '#254036', '#c39a6b', '#d7dde4'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.structure',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Hardware Material',
    description: 'Material preset for brackets, fasteners, and floor glides.',
    defaultValue: 'metal-iron',
    group: 'materials',
    choices: HARDWARE_MATERIAL_CHOICES,
    visibleWhen: (p) => p['hasHardware'] === true,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.hardware',
  },
  {
    key: 'hardwareColor',
    type: 'color',
    label: 'Hardware Color',
    description: 'Base metallic color for hardware accents.',
    defaultValue: '#3d4147',
    group: 'materials',
    palette: ['#3d4147', '#9ca5ae', '#b9934c', '#5e4334'],
    visibleWhen: (p) => p['hasHardware'] === true,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.hardware',
  },
  {
    key: 'topRoughness',
    type: 'float',
    label: 'Top Roughness',
    description: 'Microsurface roughness of the tabletop material.',
    min: 0.1,
    max: 0.95,
    step: 0.02,
    defaultValue: 0.54,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.top',
  },
  {
    key: 'structureRoughness',
    type: 'float',
    label: 'Structure Roughness',
    description: 'Microsurface roughness of the base structure.',
    min: 0.1,
    max: 0.95,
    step: 0.02,
    defaultValue: 0.5,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.structure',
  },
  {
    key: 'structureMetalness',
    type: 'float',
    label: 'Structure Metalness',
    description: 'Metallic reflectance factor for the base structure.',
    min: 0.0,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'fixed',
    subSeedComponent: 'materials.structure',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural grain and detail tiling scale.',
    min: 0.5,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials.top',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Coating response modulating sheen and specular clarity.',
    defaultValue: 'satin',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials.top',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Edge Wear',
    description: 'Controlled edge wear and surface scuffing intensity.',
    min: 0.0,
    max: 1.0,
    step: 0.05,
    defaultValue: 0.12,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear.surface',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Tonal Variation',
    description: 'Subtle color variation across planks and structural parts.',
    min: 0.0,
    max: 0.5,
    step: 0.02,
    defaultValue: 0.08,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear.surface',
  },
] as const;

export const TABLE_DEFAULT_PARAMETERS: TableParameters = {
  widthMeters: 1.5,
  depthMeters: 0.85,
  heightMeters: 0.75,
  topThicknessMeters: 0.036,
  topShape: 'rectangle',
  cornerRadiusMeters: 0.07,
  bevelMeters: 0.006,
  baseStyle: 'four-legs',
  legProfile: 'square',
  legWidthMeters: 0.06,
  legInsetMeters: 0.09,
  legTiltDegrees: 0,
  legTaperRatio: 0.72,
  pedestalRadiusRatio: 0.52,
  hasApron: true,
  hasCrossbar: false,
  hasHardware: true,
  topMaterial: 'wood-light',
  topColor: '#c9a273',
  structureMaterial: 'wood-dark',
  structureColor: '#523726',
  hardwareMaterial: 'metal-iron',
  hardwareColor: '#3d4147',
  topRoughness: 0.54,
  structureRoughness: 0.5,
  structureMetalness: 0.0,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.12,
  colorVariation: 0.08,
};

function isPointInsideTableContour(
  x: number,
  z: number,
  widthMeters: number,
  depthMeters: number,
  topShape: TableTopShape,
  cornerRadiusMeters: number,
): boolean {
  const halfW = widthMeters / 2;
  const halfD = depthMeters / 2;
  const eps = 1e-4;

  if (Math.abs(x) > halfW + eps || Math.abs(z) > halfD + eps) {
    return false;
  }

  if (topShape === 'round' || topShape === 'oval') {
    const nx = x / halfW;
    const nz = z / halfD;
    return nx * nx + nz * nz <= 1 + 1e-3;
  }

  if (topShape === 'rounded-rectangle') {
    const r = Math.min(cornerRadiusMeters, halfW, halfD);
    const innerW = Math.max(0, halfW - r);
    const innerD = Math.max(0, halfD - r);
    const dx = Math.max(0, Math.abs(x) - innerW);
    const dz = Math.max(0, Math.abs(z) - innerD);
    return dx * dx + dz * dz <= r * r + 1e-4;
  }

  return true;
}

export function computeTableLegCenters(params: TableParameters): readonly (readonly [number, number])[] {
  const halfW = params.widthMeters / 2;
  const halfD = params.depthMeters / 2;

  if (params.topShape === 'round' || params.topShape === 'oval') {
    // Place four legs along the 45-degree ellipse radial inset so they sit naturally inside curved tops.
    const rx = Math.max(0.05, halfW - params.legInsetMeters);
    const rz = Math.max(0.05, halfD - params.legInsetMeters);
    const diag = Math.SQRT1_2;
    return [
      [-rx * diag, rz * diag],
      [rx * diag, rz * diag],
      [-rx * diag, -rz * diag],
      [rx * diag, -rz * diag],
    ];
  }

  const cx = halfW - params.legInsetMeters;
  const cz = halfD - params.legInsetMeters;
  return [
    [-cx, cz],
    [cx, cz],
    [-cx, -cz],
    [cx, -cz],
  ];
}

export function validateTableSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as TableParameters;
  const diagnostics: Diagnostic[] = [];

  if (p.heightMeters - p.topThicknessMeters < 0.15) {
    diagnostics.push({
      code: 'TABLE_LEG_HEIGHT_TOO_SMALL',
      severity: 'error',
      path: 'parameters.topThicknessMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: 'A espessura do tampo está ocupando espaço demais e deixa menos de 15 cm livres para a base da mesa.',
      hint: 'Diminua a Espessura do Tampo (Top Thickness) ou aumente a Altura Total (Height).',
    });
  }

  if ((p.topShape === 'round' || p.topShape === 'square') && Math.abs(p.widthMeters - p.depthMeters) > 0.001) {
    diagnostics.push({
      code: 'TABLE_SYMMETRIC_TOP_REQUIRED',
      severity: 'error',
      path: 'parameters.depthMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.topShape'],
      message: `Tampos ${p.topShape === 'round' ? 'redondos' : 'quadrados'} precisam ter a mesma largura (${p.widthMeters.toFixed(2)} m) e profundidade (${p.depthMeters.toFixed(2)} m).`,
      hint: `Iguale Depth e Width (ex.: ambos em ${p.widthMeters.toFixed(2)} m) ou mude o formato do tampo para Retangular/Oval.`,
    });
  }

  const maxAllowedBevel = p.topThicknessMeters * 0.48;
  if (p.bevelMeters > maxAllowedBevel + 1e-6) {
    diagnostics.push({
      code: 'TABLE_BEVEL_EXCEEDS_THICKNESS',
      severity: 'error',
      path: 'parameters.bevelMeters',
      relatedPaths: ['parameters.topThicknessMeters'],
      message: `O chanfro da borda (${(p.bevelMeters * 1000).toFixed(1)} mm) é grande demais para a espessura atual do tampo (máximo: ${(maxAllowedBevel * 1000).toFixed(1)} mm).`,
      hint: 'Reduza o Chanfro (Edge Bevel) ou aumente a Espessura do Tampo (Top Thickness).',
    });
  }

  if (p.topShape === 'rounded-rectangle') {
    const maxCornerRadius = Math.min(p.widthMeters, p.depthMeters) * 0.48;
    if (p.cornerRadiusMeters > maxCornerRadius + 1e-6) {
      diagnostics.push({
        code: 'TABLE_CORNER_RADIUS_TOO_LARGE',
        severity: 'error',
        path: 'parameters.cornerRadiusMeters',
        relatedPaths: ['parameters.widthMeters', 'parameters.depthMeters'],
        message: `O raio dos cantos (${p.cornerRadiusMeters.toFixed(3)} m) ultrapassa o limite para a largura e profundidade atuais (máximo: ${maxCornerRadius.toFixed(3)} m).`,
        hint: 'Diminua o Raio de Canto (Corner Radius) ou aumente a largura/profundidade do tampo.',
      });
    }
  }

  if (p.baseStyle === 'four-legs' || p.baseStyle === 'monoblock-plastic' || p.baseStyle === 'hairpin') {
    const minInset = p.legWidthMeters * 0.5 + p.bevelMeters;
    if (p.legInsetMeters < minInset - 1e-6) {
      diagnostics.push({
        code: 'TABLE_LEG_INSET_TOO_SMALL',
        severity: 'error',
        path: 'parameters.legInsetMeters',
        relatedPaths: ['parameters.legWidthMeters', 'parameters.bevelMeters'],
        message: `O recuo das pernas (${p.legInsetMeters.toFixed(3)} m) está próximo demais da borda e faria a perna vazar para fora do tampo (mínimo: ${minInset.toFixed(3)} m).`,
        hint: `Aumente o Recuo das Pernas (Leg Inset) para pelo menos ${minInset.toFixed(3)} m ou afine a espessura das pernas.`,
      });
    }

    const centers = computeTableLegCenters(p);
    const halfLeg = p.legWidthMeters * 0.5;
    const [c0, c1, c2] = centers;
    const minSpanX = c0 && c1 ? Math.abs(c1[0] - c0[0]) : 0;
    const minSpanZ = c0 && c2 ? Math.abs(c0[1] - c2[1]) : 0;
    if (minSpanX <= p.legWidthMeters * 1.15 || minSpanZ <= p.legWidthMeters * 1.15) {
      diagnostics.push({
        code: 'TABLE_LEGS_OVERLAP',
        severity: 'error',
        path: 'parameters.legInsetMeters',
        relatedPaths: ['parameters.legWidthMeters', 'parameters.widthMeters', 'parameters.depthMeters'],
        message: 'O recuo das pernas está alto demais para o tamanho do tampo, fazendo as pernas encostarem umas nas outras no centro.',
        hint: 'Reduza o Recuo das Pernas (Leg Inset), afine as pernas ou aumente o tamanho da mesa.',
      });
    }

    const effectiveWidth = p.widthMeters - p.bevelMeters * 2;
    const effectiveDepth = p.depthMeters - p.bevelMeters * 2;
    const effectiveCorner = Math.max(0, p.cornerRadiusMeters - p.bevelMeters);
    let hasOutsideCorner = false;

    for (const [cx, cz] of centers) {
      const footprintCorners: readonly (readonly [number, number])[] = [
        [cx - halfLeg, cz - halfLeg],
        [cx + halfLeg, cz - halfLeg],
        [cx - halfLeg, cz + halfLeg],
        [cx + halfLeg, cz + halfLeg],
      ];
      for (const [fx, fz] of footprintCorners) {
        if (!isPointInsideTableContour(fx, fz, effectiveWidth, effectiveDepth, p.topShape, effectiveCorner)) {
          hasOutsideCorner = true;
          break;
        }
      }
      if (hasOutsideCorner) break;
    }

    if (hasOutsideCorner) {
      diagnostics.push({
        code: 'TABLE_LEG_OUTSIDE_CONTOUR',
        severity: 'error',
        path: 'parameters.legInsetMeters',
        relatedPaths: ['parameters.legWidthMeters', 'parameters.topShape', 'parameters.cornerRadiusMeters'],
        message: 'Uma ou mais pernas ficaram para fora do contorno arredondado do tampo.',
        hint: 'Aumente o Recuo das Pernas (Leg Inset), afine a largura das pernas ou reduza o arredondamento dos cantos.',
      });
    }
  }

  if (p.baseStyle === 'trestle' || p.baseStyle === 'folding-x') {
    const minInset = p.legWidthMeters * 0.5 + p.bevelMeters;
    if (p.legInsetMeters < minInset - 1e-6) {
      diagnostics.push({
        code: 'TABLE_TRESTLE_INSET_TOO_SMALL',
        severity: 'error',
        path: 'parameters.legInsetMeters',
        relatedPaths: ['parameters.legWidthMeters', 'parameters.bevelMeters'],
        message: `O recuo dos cavaletes (${p.legInsetMeters.toFixed(3)} m) está abaixo do mínimo de ${minInset.toFixed(3)} m e ultrapassa a borda do tampo.`,
        hint: `Aumente o Recuo (Leg Inset) para pelo menos ${minInset.toFixed(3)} m.`,
      });
    }

    const frameX = p.widthMeters * 0.5 - p.legInsetMeters;
    if (frameX <= p.legWidthMeters * 0.8) {
      diagnostics.push({
        code: 'TABLE_TRESTLE_FRAMES_COLLIDE',
        severity: 'error',
        path: 'parameters.legInsetMeters',
        relatedPaths: ['parameters.widthMeters', 'parameters.legWidthMeters'],
        message: 'Os dois cavaletes laterais ficaram próximos demais e colidiriam no centro da mesa.',
        hint: 'Diminua o Recuo das Pernas (Leg Inset) ou aumente a Largura (Width) da mesa.',
      });
    }

    const halfFootDepth = (p.depthMeters - p.legInsetMeters * 2) * 0.5;
    if (halfFootDepth <= p.legWidthMeters * 0.65) {
      diagnostics.push({
        code: 'TABLE_TRESTLE_DEPTH_TOO_SMALL',
        severity: 'error',
        path: 'parameters.depthMeters',
        relatedPaths: ['parameters.legInsetMeters', 'parameters.legWidthMeters'],
        message: 'A profundidade da mesa ficou estreita demais para comportar os pés do cavalete com o recuo atual.',
        hint: 'Aumente a Profundidade (Depth) da mesa ou reduza o Recuo das Pernas (Leg Inset).',
      });
    }

    const effectiveWidth = p.widthMeters - p.bevelMeters * 2;
    const effectiveDepth = p.depthMeters - p.bevelMeters * 2;
    const effectiveCorner = Math.max(0, p.cornerRadiusMeters - p.bevelMeters);
    const halfLeg = p.legWidthMeters * 0.5;
    const checkPoints: readonly (readonly [number, number])[] = [
      [frameX + halfLeg, halfFootDepth],
      [frameX + halfLeg, -halfFootDepth],
      [-frameX - halfLeg, halfFootDepth],
      [-frameX - halfLeg, -halfFootDepth],
    ];
    for (const [px, pz] of checkPoints) {
      if (!isPointInsideTableContour(px, pz, effectiveWidth, effectiveDepth, p.topShape, effectiveCorner)) {
        diagnostics.push({
          code: 'TABLE_TRESTLE_OUTSIDE_CONTOUR',
          severity: 'error',
          path: 'parameters.legInsetMeters',
          relatedPaths: ['parameters.topShape', 'parameters.baseStyle'],
          message: 'A estrutura de cavalete ultrapassa o contorno curvo do tampo.',
          hint: 'Aumente o Recuo das Pernas (Leg Inset) ou troque o estilo da base (ex.: Pedestal).',
        });
        break;
      }
    }
  }

  return diagnostics;
}

export interface TablePresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<TableParameters>;
}

export const TABLE_PRESETS: readonly TablePresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Mesa neutra mínima (tampo reto + 4 pernas retas, sem saia, travessa, ferragens ou desgaste) para personalizar do zero.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-base-neutral',
    parameters: {
      widthMeters: 1.4,
      depthMeters: 0.8,
      heightMeters: 0.75,
      topThicknessMeters: 0.035,
      topShape: 'rectangle',
      cornerRadiusMeters: 0.04,
      bevelMeters: 0.0,
      baseStyle: 'four-legs',
      legProfile: 'square',
      legWidthMeters: 0.05,
      legInsetMeters: 0.08,
      legTiltDegrees: 0,
      legTaperRatio: 1.0,
      hasApron: false,
      hasCrossbar: false,
      hasHardware: false,
      topMaterial: 'wood-painted',
      topColor: '#a6adb7',
      structureMaterial: 'wood-painted',
      structureColor: '#8d95a1',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#7c8591',
      topRoughness: 0.72,
      structureRoughness: 0.72,
      structureMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'modern-dining',
    name: 'Modern Dining Table',
    description: 'Clean rounded-rectangle oak top over tapered dark walnut legs.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-modern-dining',
    parameters: {
      widthMeters: 1.65,
      depthMeters: 0.9,
      heightMeters: 0.75,
      topThicknessMeters: 0.034,
      topShape: 'rounded-rectangle',
      cornerRadiusMeters: 0.08,
      bevelMeters: 0.007,
      baseStyle: 'four-legs',
      legProfile: 'tapered',
      legWidthMeters: 0.058,
      legInsetMeters: 0.11,
      legTiltDegrees: 5,
      legTaperRatio: 0.68,
      hasApron: true,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'wood-light',
      topColor: '#c9a273',
      structureMaterial: 'wood-dark',
      structureColor: '#523726',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#3d4147',
      topRoughness: 0.48,
      structureRoughness: 0.46,
      structureMetalness: 0.0,
      finish: 'satin',
      wearRatio: 0.08,
      colorVariation: 0.08,
    },
  },
  {
    id: 'rustic-dining',
    name: 'Rustic Farmhouse Table',
    description: 'Thick weathered timber slab with heavy square legs, apron, and lower stretcher.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-rustic-farmhouse',
    parameters: {
      widthMeters: 2.0,
      depthMeters: 0.96,
      heightMeters: 0.76,
      topThicknessMeters: 0.054,
      topShape: 'rectangle',
      bevelMeters: 0.008,
      baseStyle: 'four-legs',
      legProfile: 'square',
      legWidthMeters: 0.09,
      legInsetMeters: 0.1,
      legTiltDegrees: 0,
      hasApron: true,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'wood-rustic',
      topColor: '#825c3c',
      structureMaterial: 'wood-rustic',
      structureColor: '#69492f',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#36393f',
      topRoughness: 0.76,
      structureRoughness: 0.78,
      structureMetalness: 0.0,
      textureScale: 1.2,
      finish: 'raw',
      wearRatio: 0.36,
      colorVariation: 0.16,
    },
  },
  {
    id: 'office-desk',
    name: 'Studio Office Desk',
    description: 'Minimalist laminated desktop resting on an architectural steel trestle frame.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-studio-desk',
    parameters: {
      widthMeters: 1.6,
      depthMeters: 0.75,
      heightMeters: 0.74,
      topThicknessMeters: 0.028,
      topShape: 'rectangle',
      bevelMeters: 0.004,
      baseStyle: 'trestle',
      legProfile: 'square',
      legWidthMeters: 0.048,
      legInsetMeters: 0.12,
      hasApron: false,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'wood-painted',
      topColor: '#d9dfe5',
      structureMaterial: 'metal-steel',
      structureColor: '#8f99a3',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#aeb6bf',
      topRoughness: 0.42,
      structureRoughness: 0.3,
      structureMetalness: 0.85,
      finish: 'matte',
      wearRatio: 0.05,
      colorVariation: 0.04,
    },
  },
  {
    id: 'coffee-table',
    name: 'Mid-Century Coffee Table',
    description: 'Low oval walnut lounge table with splayed tapered legs.',
    designStyle: 'neutral',
    artisticStyle: 'cartoon-cozy',
    seed: 'table-cozy-coffee',
    parameters: {
      widthMeters: 1.15,
      depthMeters: 0.64,
      heightMeters: 0.44,
      topThicknessMeters: 0.032,
      topShape: 'oval',
      bevelMeters: 0.009,
      baseStyle: 'four-legs',
      legProfile: 'tapered',
      legWidthMeters: 0.046,
      legInsetMeters: 0.12,
      legTiltDegrees: 8,
      legTaperRatio: 0.65,
      hasApron: false,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'wood-dark',
      topColor: '#6d4730',
      structureMaterial: 'wood-dark',
      structureColor: '#593926',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c39a50',
      topRoughness: 0.44,
      structureRoughness: 0.48,
      structureMetalness: 0.0,
      finish: 'satin',
      wearRatio: 0.1,
      colorVariation: 0.08,
    },
  },
  {
    id: 'cafe-round',
    name: 'Bistro Café Table',
    description: 'Circular warm oak tabletop balanced on a cast-iron central pedestal.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'table-bistro-cafe',
    parameters: {
      widthMeters: 0.82,
      depthMeters: 0.82,
      heightMeters: 0.74,
      topThicknessMeters: 0.034,
      topShape: 'round',
      bevelMeters: 0.007,
      baseStyle: 'pedestal',
      pedestalRadiusRatio: 0.54,
      hasApron: false,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'wood-light',
      topColor: '#c49662',
      structureMaterial: 'metal-iron',
      structureColor: '#34383e',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#2c2f34',
      topRoughness: 0.5,
      structureRoughness: 0.44,
      structureMetalness: 0.82,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.09,
    },
  },
  {
    id: 'industrial-metal',
    name: 'Industrial Metal Workbench',
    description: 'Heavy dark timber worktop bolted to a forged-iron trestle structure.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-industrial-metal',
    parameters: {
      widthMeters: 1.8,
      depthMeters: 0.84,
      heightMeters: 0.78,
      topThicknessMeters: 0.048,
      topShape: 'rectangle',
      bevelMeters: 0.005,
      baseStyle: 'trestle',
      legProfile: 'square',
      legWidthMeters: 0.068,
      legInsetMeters: 0.13,
      hasApron: false,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'wood-dark',
      topColor: '#5d412d',
      structureMaterial: 'metal-oxidized',
      structureColor: '#484546',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#8d969f',
      topRoughness: 0.68,
      structureRoughness: 0.52,
      structureMetalness: 0.78,
      textureScale: 1.3,
      finish: 'raw',
      wearRatio: 0.4,
      colorVariation: 0.14,
    },
  },
  {
    id: 'plastic-bar-square',
    name: 'Plastic Bar Table (Square)',
    description: 'Classic white monoblock polypropylene bar table with molded perimeter skirt, splayed legs, and umbrella cap.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-plastic-bar-square',
    parameters: {
      widthMeters: 0.72,
      depthMeters: 0.72,
      heightMeters: 0.72,
      topThicknessMeters: 0.022,
      topShape: 'rounded-rectangle',
      cornerRadiusMeters: 0.055,
      bevelMeters: 0.005,
      baseStyle: 'monoblock-plastic',
      legProfile: 'tapered',
      legWidthMeters: 0.052,
      legInsetMeters: 0.075,
      legTiltDegrees: 5.5,
      legTaperRatio: 0.64,
      hasApron: true,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'plastic-molded',
      topColor: '#e2e8ee',
      structureMaterial: 'plastic-molded',
      structureColor: '#dce3ea',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#c8d1db',
      topRoughness: 0.34,
      structureRoughness: 0.36,
      structureMetalness: 0.0,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.08,
      colorVariation: 0.03,
    },
  },
  {
    id: 'plastic-bar-round',
    name: 'Plastic Patio Bar Table (Round)',
    description: 'Crimson molded plastic outdoor bar and terrace table with rounded skirt, splayed legs, and central umbrella grommet.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-plastic-bar-round',
    parameters: {
      widthMeters: 0.9,
      depthMeters: 0.9,
      heightMeters: 0.72,
      topThicknessMeters: 0.024,
      topShape: 'round',
      bevelMeters: 0.006,
      baseStyle: 'monoblock-plastic',
      legProfile: 'tapered',
      legWidthMeters: 0.054,
      legInsetMeters: 0.095,
      legTiltDegrees: 6.5,
      legTaperRatio: 0.62,
      hasApron: true,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'plastic-molded',
      topColor: '#c92d31',
      structureMaterial: 'plastic-molded',
      structureColor: '#bd262a',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#e8edf2',
      topRoughness: 0.28,
      structureRoughness: 0.3,
      structureMetalness: 0.0,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.1,
      colorVariation: 0.03,
    },
  },
  {
    id: 'iron-bar-folding',
    name: 'Folding Iron Bar Table',
    description: 'Classic sidewalk boteco folding steel table with stamped metal lip, crossing tubular X-legs, pivot bolts, and rubber foot caps.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-iron-bar-folding',
    parameters: {
      widthMeters: 0.7,
      depthMeters: 0.7,
      heightMeters: 0.74,
      topThicknessMeters: 0.016,
      topShape: 'rounded-rectangle',
      cornerRadiusMeters: 0.035,
      bevelMeters: 0.003,
      baseStyle: 'folding-x',
      legProfile: 'round',
      legWidthMeters: 0.024,
      legInsetMeters: 0.085,
      hasApron: false,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'metal-painted',
      topColor: '#2d353e',
      structureMaterial: 'metal-iron',
      structureColor: '#252a31',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#aeb6bf',
      topRoughness: 0.38,
      structureRoughness: 0.44,
      structureMetalness: 0.78,
      textureScale: 1.1,
      finish: 'satin',
      wearRatio: 0.22,
      colorVariation: 0.06,
    },
  },
  {
    id: 'iron-bistro-high',
    name: 'High-Top Iron Pub Table',
    description: 'Tall stand-up iron bar table with forged steel top, 4-prong cast-iron claw base, and circular brass footrest ring.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-iron-bistro-high',
    parameters: {
      widthMeters: 0.68,
      depthMeters: 0.68,
      heightMeters: 1.05,
      topThicknessMeters: 0.028,
      topShape: 'round',
      bevelMeters: 0.005,
      baseStyle: 'bistro-claw',
      pedestalRadiusRatio: 0.64,
      hasApron: false,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'metal-iron',
      topColor: '#31363d',
      structureMaterial: 'metal-iron',
      structureColor: '#24282e',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49b4e',
      topRoughness: 0.44,
      structureRoughness: 0.48,
      structureMetalness: 0.85,
      textureScale: 1.2,
      finish: 'satin',
      wearRatio: 0.24,
      colorVariation: 0.08,
    },
  },
  {
    id: 'iron-patio-wrought',
    name: 'Wrought-Iron Patio Table',
    description: 'Sculpted dark-green painted wrought-iron café and garden bar table with 4-claw cast-iron base.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'table-iron-patio-wrought',
    parameters: {
      widthMeters: 0.8,
      depthMeters: 0.8,
      heightMeters: 0.74,
      topThicknessMeters: 0.02,
      topShape: 'round',
      bevelMeters: 0.005,
      baseStyle: 'bistro-claw',
      pedestalRadiusRatio: 0.58,
      hasApron: false,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'metal-painted',
      topColor: '#25443a',
      structureMaterial: 'metal-painted',
      structureColor: '#1f3930',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#262b2f',
      topRoughness: 0.36,
      structureRoughness: 0.4,
      structureMetalness: 0.65,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.07,
    },
  },
  {
    id: 'wood-bar-folding',
    name: 'Folding Wooden Boteco Table',
    description: 'Traditional varnished hardwood folding bar table with flat-bar crossed scissor legs and steel pivot pins.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-wood-bar-folding',
    parameters: {
      widthMeters: 0.72,
      depthMeters: 0.72,
      heightMeters: 0.75,
      topThicknessMeters: 0.024,
      topShape: 'square',
      bevelMeters: 0.004,
      baseStyle: 'folding-x',
      legProfile: 'square',
      legWidthMeters: 0.032,
      legInsetMeters: 0.09,
      hasApron: false,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'wood-light',
      topColor: '#b7824b',
      structureMaterial: 'wood-dark',
      structureColor: '#7d522f',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#373b41',
      topRoughness: 0.42,
      structureRoughness: 0.48,
      structureMetalness: 0.0,
      textureScale: 1.1,
      finish: 'satin',
      wearRatio: 0.18,
      colorVariation: 0.12,
    },
  },
  {
    id: 'marble-bistro-paris',
    name: 'Parisian Marble Bistro Table',
    description: 'Veined Carrara marble circular café tabletop paired with an ornate black cast-iron claw pedestal and brass trim.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-marble-bistro-paris',
    parameters: {
      widthMeters: 0.76,
      depthMeters: 0.76,
      heightMeters: 0.74,
      topThicknessMeters: 0.028,
      topShape: 'round',
      bevelMeters: 0.005,
      baseStyle: 'bistro-claw',
      pedestalRadiusRatio: 0.56,
      hasApron: false,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'stone-marble',
      topColor: '#edeae2',
      structureMaterial: 'metal-iron',
      structureColor: '#23272c',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c9a050',
      topRoughness: 0.2,
      structureRoughness: 0.44,
      structureMetalness: 0.84,
      textureScale: 1.1,
      finish: 'gloss',
      wearRatio: 0.06,
      colorVariation: 0.06,
    },
  },
  {
    id: 'loft-hairpin-bar',
    name: 'Loft Hairpin Counter Table',
    description: 'Warm dark walnut plank tabletop lifted on slender matte-black bent steel hairpin legs.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'table-loft-hairpin-bar',
    parameters: {
      widthMeters: 1.35,
      depthMeters: 0.72,
      heightMeters: 0.76,
      topThicknessMeters: 0.038,
      topShape: 'rounded-rectangle',
      cornerRadiusMeters: 0.045,
      bevelMeters: 0.006,
      baseStyle: 'hairpin',
      legWidthMeters: 0.022,
      legInsetMeters: 0.1,
      legTiltDegrees: 6.0,
      hasApron: false,
      hasCrossbar: false,
      hasHardware: true,
      topMaterial: 'wood-dark',
      topColor: '#69452e',
      structureMaterial: 'metal-iron',
      structureColor: '#262a30',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#202429',
      topRoughness: 0.52,
      structureRoughness: 0.4,
      structureMetalness: 0.84,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.12,
      colorVariation: 0.1,
    },
  },
  {
    id: 'retro-chrome-diner',
    name: 'Retro Chrome Diner Table',
    description: 'Mid-century glossy cream Formica-style diner booth table on a polished chrome pedestal with footrest ring.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'table-retro-chrome-diner',
    parameters: {
      widthMeters: 1.18,
      depthMeters: 0.76,
      heightMeters: 0.75,
      topThicknessMeters: 0.034,
      topShape: 'rounded-rectangle',
      cornerRadiusMeters: 0.08,
      bevelMeters: 0.006,
      baseStyle: 'pedestal',
      pedestalRadiusRatio: 0.62,
      hasApron: false,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'plastic-molded',
      topColor: '#f0e7d6',
      structureMaterial: 'metal-chrome',
      structureColor: '#dce2e8',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#e4e9ef',
      topRoughness: 0.22,
      structureRoughness: 0.14,
      structureMetalness: 0.95,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.05,
      colorVariation: 0.03,
    },
  },
  {
    id: 'retrofuturist-orbital',
    name: 'Mesa Orbital Retrofuturista',
    description: 'Mesa oval Space-Age de 1.35 m com tampo em vidro água translúcido, base tulipa cromada e anel de apoio inferior.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'table-retrofuturist-orbital',
    parameters: {
      widthMeters: 1.35,
      depthMeters: 0.84,
      heightMeters: 0.75,
      topThicknessMeters: 0.028,
      topShape: 'oval',
      bevelMeters: 0.008,
      baseStyle: 'pedestal',
      pedestalRadiusRatio: 0.56,
      hasApron: false,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'plastic-molded',
      topColor: '#88c2bd',
      structureMaterial: 'metal-chrome',
      structureColor: '#ccd3da',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#e6dac4',
      topRoughness: 0.16,
      structureRoughness: 0.14,
      structureMetalness: 0.95,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-chronometer',
    name: 'Mesa Oficina Steampunk',
    description: 'Mesa vitoriana de oficina de 1.40 m em mogno escuro com cantoneiras rebitadas de latão, engrenagens no avental, tubo de cobre e manômetro lateral.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'table-steampunk-chronometer',
    parameters: {
      widthMeters: 1.4,
      depthMeters: 0.78,
      heightMeters: 0.76,
      topThicknessMeters: 0.036,
      topShape: 'rectangle',
      bevelMeters: 0.006,
      baseStyle: 'four-legs',
      legWidthMeters: 0.056,
      legTaperRatio: 0.78,
      hasApron: true,
      hasCrossbar: true,
      hasHardware: true,
      topMaterial: 'wood-dark',
      topColor: '#4e2e1b',
      structureMaterial: 'wood-dark',
      structureColor: '#462817',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#b58d3d',
      topRoughness: 0.44,
      structureRoughness: 0.46,
      structureMetalness: 0.0,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.14,
      colorVariation: 0.06,
    },
  },
] as const;

export function createDefaultTableRecipe(
  lod: AssetLod = 0,
  seed = DEFAULT_SEED,
): AssetRecipe<TableParameters> {
  const firstPreset = TABLE_PRESETS.find((preset) => preset.id === 'modern-dining') ?? TABLE_PRESETS[0];
  const mergedParams: TableParameters = firstPreset
    ? ({ ...TABLE_DEFAULT_PARAMETERS, ...firstPreset.parameters } as TableParameters)
    : { ...TABLE_DEFAULT_PARAMETERS };
  return createCanonicalDefaultRecipe({
    generatorId: TABLE_GENERATOR_ID,
    generatorVersion: TABLE_GENERATOR_VERSION,
    seed,
    designStyle: firstPreset ? firstPreset.designStyle : 'neutral',
    artisticStyle: firstPreset ? firstPreset.artisticStyle : 'realistic-pbr',
    lod,
    ...(firstPreset ? { presetId: firstPreset.id } : {}),
    parameters: mergedParams,
  });
}
