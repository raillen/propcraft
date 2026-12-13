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

export const WARDROBE_RACK_GENERATOR_ID = 'furniture.wardrobe-rack';
export const WARDROBE_RACK_GENERATOR_VERSION = 1;

export type WardrobeRackStyle =
  | 'single-rail'
  | 'double-rail'
  | 'a-frame'
  | 'boutique-arch'
  | 'side-ladder-shelf';
export type WardrobeRackBaseStyle = 'casters' | 'glides' | 'shelf-plinth';

export const WARDROBE_RACK_MIN_HANGER_PITCH_METERS = 0.09;
export const WARDROBE_RACK_MIN_DOUBLE_RAIL_DEPTH_METERS = 0.44;
export const WARDROBE_RACK_MIN_DOUBLE_RAIL_HEIGHT_METERS = 1.4;
export const WARDROBE_RACK_MIN_LADDER_WIDTH_METERS = 0.95;

export interface WardrobeRackParameters extends ParameterRecord {
  readonly rackStyle: WardrobeRackStyle;
  readonly baseStyle: WardrobeRackBaseStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly tubeRadiusMeters: number;
  readonly hasBottomShelf: boolean;
  readonly hasTopShelf: boolean;
  readonly hasSideHooks: boolean;
  readonly hangerCount: number;
  readonly frameMaterial: MaterialPresetId;
  readonly frameColor: string;
  readonly shelfMaterial: MaterialPresetId;
  readonly shelfColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const FRAME_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Powder-Coated Iron', weight: 3.0 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.6 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.2 },
  { value: 'wood-light', label: 'Natural Oak', weight: 2.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 1.6 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 1.8 },
] as const;

const SHELF_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.2 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.6 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.5 },
  { value: 'metal-steel', label: 'Perforated Steel', weight: 1.6 },
  { value: 'plastic-molded', label: 'Matte Laminate', weight: 1.2 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.6 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.2 },
  { value: 'metal-iron', label: 'Matte Black Iron', weight: 2.0 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.4 },
  { value: 'raw', label: 'Raw', weight: 0.7 },
] as const;

export const WARDROBE_RACK_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'rackStyle',
    type: 'enum',
    label: 'Rack Architecture',
    description: 'Structural frame: single rail, double rail, A-frame trestle, curved arch, or garment rail with side 3-tier ladder shelf tower.',
    defaultValue: 'single-rail',
    choices: [
      { value: 'single-rail', label: 'Single Rail', weight: 3.0 },
      { value: 'double-rail', label: 'Double Staggered Rail', weight: 2.4 },
      { value: 'a-frame', label: 'A-Frame Trestle', weight: 2.4 },
      { value: 'boutique-arch', label: 'Boutique Curved Arch', weight: 2.2 },
      { value: 'side-ladder-shelf', label: 'Rail + Side Ladder Shelf', weight: 2.2 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'baseStyle',
    type: 'enum',
    label: 'Base Support',
    description: 'Floor support: rolling casters, leveling glides, or solid shelf plinth.',
    defaultValue: 'casters',
    choices: [
      { value: 'casters', label: 'Rolling Casters', weight: 2.8 },
      { value: 'glides', label: 'Fixed Glides', weight: 2.4 },
      { value: 'shelf-plinth', label: 'Solid Plinth Base', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Overall rack width along X.',
    unit: 'm',
    min: 0.7,
    max: 1.8,
    step: 0.05,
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
    description: 'Base footprint depth along Z.',
    unit: 'm',
    min: 0.38,
    max: 0.65,
    step: 0.02,
    defaultValue: 0.48,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['rackStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Total vertical height to the top garment rail.',
    unit: 'm',
    min: 1.35,
    max: 1.85,
    step: 0.05,
    defaultValue: 1.58,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'tubeRadiusMeters',
    type: 'float',
    label: 'Tube / Post Radius',
    description: 'Radius of the structural rails and uprights.',
    unit: 'm',
    min: 0.01,
    max: 0.022,
    step: 0.002,
    defaultValue: 0.015,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'structure',
  },
  {
    key: 'hasBottomShelf',
    type: 'bool',
    label: 'Bottom Shoe Shelf',
    description: 'Adds a lower slatted/solid shelf for shoes and boxes.',
    defaultValue: true,
    trueWeight: 0.72,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasTopShelf',
    type: 'bool',
    label: 'Upper Hat & Luggage Shelf',
    description: 'Mounts an overhead shelf tray above the garment rail for hats, folded knitwear, and bags.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['rackStyle'] !== 'a-frame' && p['rackStyle'] !== 'boutique-arch',
    dependencies: ['rackStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasSideHooks',
    type: 'bool',
    label: 'Side Bag & Hat Pegs',
    description: 'Adds turned peg hooks protruding from the outer upright columns for totes, scarves, and hats.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hangerCount',
    type: 'int',
    label: 'Coat Hangers',
    description: 'Number of coat hangers distributed along the primary rail.',
    min: 0,
    max: 8,
    step: 1,
    defaultValue: 3,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['widthMeters', 'rackStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'frameMaterial',
    type: 'material',
    label: 'Frame Material',
    description: 'Primary material for uprights and hanging rails.',
    defaultValue: 'metal-iron',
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
    description: 'Base albedo tint for the structural frame.',
    defaultValue: '#2d323a',
    palette: ['#2d323a', '#cfd6dd', '#c49844', '#c79e6f', '#573926', '#eceae4'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'shelfMaterial',
    type: 'material',
    label: 'Shelf & Hanger Material',
    description: 'Material for the bottom shelf and wooden hanger shoulders.',
    defaultValue: 'wood-light',
    choices: SHELF_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'shelfColor',
    type: 'color',
    label: 'Shelf & Hanger Color',
    description: 'Base albedo color for the bottom shelf and hangers.',
    defaultValue: '#c79e6f',
    palette: ['#c79e6f', '#583925', '#8b6848', '#a5adb5', '#2c3138'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Hardware Material',
    description: 'Material for stoppers, caster forks, hanger hooks, and trims.',
    defaultValue: 'metal-chrome',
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
    description: 'Base tint for metallic fittings and finials.',
    defaultValue: '#cfd6dd',
    palette: ['#cfd6dd', '#c49844', '#2b2f36', '#9ba3ac'],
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
    max: 0.88,
    step: 0.02,
    defaultValue: 0.38,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural wood and metal grain scale.',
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
    description: 'Subtle edge patina and wear.',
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
    description: 'Subtle tonal variation across shelf planks and hangers.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.04,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const WARDROBE_RACK_DEFAULT_PARAMETERS: WardrobeRackParameters = {
  rackStyle: 'single-rail',
  baseStyle: 'casters',
  widthMeters: 1.1,
  depthMeters: 0.48,
  heightMeters: 1.58,
  tubeRadiusMeters: 0.015,
  hasBottomShelf: true,
  hasTopShelf: false,
  hasSideHooks: false,
  hangerCount: 3,
  frameMaterial: 'metal-iron',
  frameColor: '#2d323a',
  shelfMaterial: 'wood-light',
  shelfColor: '#c79e6f',
  accentMaterial: 'metal-chrome',
  accentColor: '#cfd6dd',
  roughness: 0.38,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.04,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateWardrobeRackSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<WardrobeRackParameters>;
  const style: WardrobeRackStyle = p.rackStyle ?? 'single-rail';
  const width = readNumber(p.widthMeters, WARDROBE_RACK_DEFAULT_PARAMETERS.widthMeters);
  const depth = readNumber(p.depthMeters, WARDROBE_RACK_DEFAULT_PARAMETERS.depthMeters);
  const height = readNumber(p.heightMeters, WARDROBE_RACK_DEFAULT_PARAMETERS.heightMeters);
  const hangers = Math.round(readNumber(p.hangerCount, WARDROBE_RACK_DEFAULT_PARAMETERS.hangerCount));
  const hasShelf = p.hasBottomShelf ?? WARDROBE_RACK_DEFAULT_PARAMETERS.hasBottomShelf;

  if (style === 'side-ladder-shelf' && width < WARDROBE_RACK_MIN_LADDER_WIDTH_METERS) {
    diagnostics.push({
      code: 'WARDROBE_RACK_LADDER_TOO_NARROW',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.rackStyle'],
      message: `A arara com torre lateral de prateleiras precisa de largura mínima de ${WARDROBE_RACK_MIN_LADDER_WIDTH_METERS.toFixed(2)} m para acomodar cabides e prateleiras (atual ${width.toFixed(2)} m).`,
      hint: 'Aumente a largura para pelo menos 0,95 m ou troque para "Single Rail".',
    });
  }

  if (p.hasTopShelf === true && (style === 'a-frame' || style === 'boutique-arch')) {
    diagnostics.push({
      code: 'WARDROBE_RACK_TOP_SHELF_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.hasTopShelf',
      relatedPaths: ['parameters.rackStyle'],
      message: 'A prateleira superior horizontal exige montantes verticais retos e não pode ser montada no arco contínuo ou cavalete em A.',
      hint: 'Desative a prateleira superior ou escolha "Single Rail", "Double Staggered Rail" ou "Rail + Side Ladder Shelf".',
    });
  }

  if (hangers > 0) {
    const railSpanW = style === 'side-ladder-shelf' ? Math.max(0.24, width * 0.62 - 0.1) : Math.max(0.2, width - 0.14);
    const pitch = railSpanW / hangers;
    if (pitch < WARDROBE_RACK_MIN_HANGER_PITCH_METERS) {
      diagnostics.push({
        code: 'WARDROBE_RACK_TOO_NARROW_FOR_HANGERS',
        severity: 'error',
        path: 'parameters.hangerCount',
        relatedPaths: ['parameters.widthMeters', 'parameters.rackStyle'],
        message: `Com ${hangers} cabides na haste útil (${railSpanW.toFixed(2)} m), sobram apenas ${pitch.toFixed(2)} m por cabide (mínimo ${WARDROBE_RACK_MIN_HANGER_PITCH_METERS.toFixed(2)} m).`,
        hint: 'Reduza a quantidade de cabides ou aumente a largura da arara.',
      });
    }
  }

  if (style === 'double-rail' && depth < WARDROBE_RACK_MIN_DOUBLE_RAIL_DEPTH_METERS) {
    diagnostics.push({
      code: 'WARDROBE_RACK_DOUBLE_RAIL_TOO_SHALLOW',
      severity: 'error',
      path: 'parameters.depthMeters',
      relatedPaths: ['parameters.rackStyle'],
      message: `A arara dupla exige profundidade mínima de ${WARDROBE_RACK_MIN_DOUBLE_RAIL_DEPTH_METERS.toFixed(2)} m para separar os dois trilhos paralelos (atual ${depth.toFixed(2)} m).`,
      hint: 'Aumente a profundidade para pelo menos 0,44 m ou troque para "Single Rail".',
    });
  }

  if (style === 'double-rail' && hasShelf && height < WARDROBE_RACK_MIN_DOUBLE_RAIL_HEIGHT_METERS) {
    diagnostics.push({
      code: 'WARDROBE_RACK_LOW_FOR_COATS',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.rackStyle', 'parameters.hasBottomShelf'],
      message: `A arara dupla com prateleira inferior exige altura mínima de ${WARDROBE_RACK_MIN_DOUBLE_RAIL_HEIGHT_METERS.toFixed(2)} m para acomodar o trilho frontal rebaixado (atual ${height.toFixed(2)} m).`,
      hint: 'Aumente a altura para pelo menos 1,40 m ou desative a prateleira inferior.',
    });
  }

  return diagnostics;
}

export interface WardrobeRackPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<WardrobeRackParameters>;
}

export const WARDROBE_RACK_PRESETS: readonly WardrobeRackPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Arara simples neutra sobre rodízios com prateleira inferior clara e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-base-neutral-01',
    parameters: {
      rackStyle: 'single-rail',
      baseStyle: 'casters',
      widthMeters: 1.1,
      depthMeters: 0.48,
      heightMeters: 1.58,
      tubeRadiusMeters: 0.015,
      hasBottomShelf: true,
      hangerCount: 3,
      frameMaterial: 'metal-steel',
      frameColor: '#8d96a0',
      shelfMaterial: 'wood-light',
      shelfColor: '#c7a47c',
      accentMaterial: 'metal-chrome',
      accentColor: '#cfd6dd',
      roughness: 0.4,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'minimalist-black-single',
    name: 'Minimalist Black Rail',
    description: 'Sleek matte-black steel single rail rack on fixed glides with five walnut hangers.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-black-02',
    parameters: {
      rackStyle: 'single-rail',
      baseStyle: 'glides',
      widthMeters: 1.2,
      depthMeters: 0.44,
      heightMeters: 1.55,
      tubeRadiusMeters: 0.014,
      hasBottomShelf: false,
      hangerCount: 5,
      frameMaterial: 'metal-iron',
      frameColor: '#22262c',
      shelfMaterial: 'wood-dark',
      shelfColor: '#583925',
      accentMaterial: 'metal-iron',
      accentColor: '#2d323a',
      roughness: 0.48,
      finish: 'matte',
      wearRatio: 0.04,
    },
  },
  {
    id: 'retail-double-chrome',
    name: 'Boutique Double Chrome Rack',
    description: 'Commercial double-tier chrome garment rack on rolling casters with perforated steel shelf.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-double-03',
    parameters: {
      rackStyle: 'double-rail',
      baseStyle: 'casters',
      widthMeters: 1.4,
      depthMeters: 0.54,
      heightMeters: 1.65,
      tubeRadiusMeters: 0.014,
      hasBottomShelf: true,
      hangerCount: 6,
      frameMaterial: 'metal-chrome',
      frameColor: '#dce3ea',
      shelfMaterial: 'metal-steel',
      shelfColor: '#98a1ab',
      accentMaterial: 'metal-chrome',
      accentColor: '#e4e9ee',
      roughness: 0.18,
      finish: 'gloss',
      wearRatio: 0.05,
    },
  },
  {
    id: 'scandi-a-frame-oak',
    name: 'Scandinavian Oak A-Frame',
    description: 'Warm Nordic A-frame timber rack with integrated oak shoe shelf and matte white hangers.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-aframe-04',
    parameters: {
      rackStyle: 'a-frame',
      baseStyle: 'glides',
      widthMeters: 1.05,
      depthMeters: 0.48,
      heightMeters: 1.54,
      tubeRadiusMeters: 0.016,
      hasBottomShelf: true,
      hangerCount: 4,
      frameMaterial: 'wood-light',
      frameColor: '#cfa87a',
      shelfMaterial: 'wood-light',
      shelfColor: '#dfc198',
      accentMaterial: 'metal-steel',
      accentColor: '#a2aab3',
      roughness: 0.56,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'boutique-arch-brass',
    name: 'Boutique Arch Brass Rack',
    description: 'Sweeping arched garment stand in brushed brass over a dark walnut plinth base.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-arch-05',
    parameters: {
      rackStyle: 'boutique-arch',
      baseStyle: 'shelf-plinth',
      widthMeters: 1.15,
      depthMeters: 0.46,
      heightMeters: 1.68,
      tubeRadiusMeters: 0.016,
      hasBottomShelf: true,
      hangerCount: 4,
      frameMaterial: 'fantasy-ornate',
      frameColor: '#c69e4d',
      shelfMaterial: 'wood-dark',
      shelfColor: '#543624',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#d0aa5a',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
  {
    id: 'industrial-pipe-casters',
    name: 'Industrial Pipe Rolling Rack',
    description: 'Heavy dark-iron pipe rolling garment rack with rustic plank lower shelf.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-industrial-06',
    parameters: {
      rackStyle: 'single-rail',
      baseStyle: 'casters',
      widthMeters: 1.3,
      depthMeters: 0.5,
      heightMeters: 1.62,
      tubeRadiusMeters: 0.018,
      hasBottomShelf: true,
      hangerCount: 5,
      frameMaterial: 'metal-iron',
      frameColor: '#2d3036',
      shelfMaterial: 'wood-rustic',
      shelfColor: '#8b6848',
      accentMaterial: 'metal-steel',
      accentColor: '#8d949c',
      roughness: 0.52,
      finish: 'raw',
      wearRatio: 0.22,
    },
  },
  {
    id: 'atompunk-orbital-rack',
    name: 'Arara Orbital Atompunk',
    description: 'Arara em arco Space-Age cromada sobre base moldada creme com friso cromado e luzes âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'wardrobe-rack-atompunk-07',
    parameters: {
      rackStyle: 'boutique-arch',
      baseStyle: 'shelf-plinth',
      widthMeters: 1.2,
      depthMeters: 0.48,
      heightMeters: 1.66,
      tubeRadiusMeters: 0.016,
      hasBottomShelf: true,
      hangerCount: 4,
      frameMaterial: 'metal-chrome',
      frameColor: '#dce3ea',
      shelfMaterial: 'plastic-molded',
      shelfColor: '#eae3d5',
      accentMaterial: 'metal-chrome',
      accentColor: '#e4e9ee',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-tailor-rack',
    name: 'Arara de Alfaiate Steampunk',
    description: 'Arara cavalete em ferro e mogno com engrenagem de latão, manômetro e volante lateral.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'wardrobe-rack-steampunk-08',
    parameters: {
      rackStyle: 'a-frame',
      baseStyle: 'casters',
      widthMeters: 1.2,
      depthMeters: 0.5,
      heightMeters: 1.64,
      tubeRadiusMeters: 0.016,
      hasBottomShelf: true,
      hangerCount: 4,
      frameMaterial: 'metal-iron',
      frameColor: '#352f2c',
      shelfMaterial: 'wood-dark',
      shelfColor: '#522c19',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c69a47',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.2,
    },
  },
  {
    id: 'boutique-ladder-oak-shelf',
    name: 'Boutique Ladder-Shelf Garment Rack',
    description: 'Asymmetric garment rack pairing a hanging rail and matte-black steel uprights with a 3-tier lateral oak shelf tower and side bag pegs.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-ladder-09',
    parameters: {
      rackStyle: 'side-ladder-shelf',
      baseStyle: 'glides',
      widthMeters: 1.4,
      depthMeters: 0.46,
      heightMeters: 1.66,
      tubeRadiusMeters: 0.015,
      hasBottomShelf: true,
      hasTopShelf: false,
      hasSideHooks: true,
      hangerCount: 4,
      frameMaterial: 'metal-iron',
      frameColor: '#252930',
      shelfMaterial: 'wood-light',
      shelfColor: '#cba273',
      accentMaterial: 'metal-steel',
      accentColor: '#a2aab2',
      roughness: 0.42,
      finish: 'matte',
      wearRatio: 0.04,
    },
  },
  {
    id: 'atelier-top-shelf-brass',
    name: 'Atelier Brass Rack with Overhead Shelf',
    description: 'Brushed brass boutique rack over a dark walnut plinth with an upper hat shelf, turned side pegs, and wooden hangers.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'wardrobe-rack-atelier-10',
    parameters: {
      rackStyle: 'single-rail',
      baseStyle: 'shelf-plinth',
      widthMeters: 1.25,
      depthMeters: 0.48,
      heightMeters: 1.72,
      tubeRadiusMeters: 0.015,
      hasBottomShelf: true,
      hasTopShelf: true,
      hasSideHooks: true,
      hangerCount: 5,
      frameMaterial: 'fantasy-ornate',
      frameColor: '#c49b4a',
      shelfMaterial: 'wood-dark',
      shelfColor: '#543624',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#d0aa5a',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
] as const;

export function createDefaultWardrobeRackRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<WardrobeRackParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: WARDROBE_RACK_GENERATOR_ID,
    generatorVersion: WARDROBE_RACK_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...WARDROBE_RACK_DEFAULT_PARAMETERS },
  });
}
