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

export const COUNTER_GENERATOR_ID = 'furniture.counter';
export const COUNTER_GENERATOR_VERSION = 1;

export type CounterStyle = 'kitchen' | 'bar' | 'reception' | 'l-corner' | 'waterfall-island';
export type CounterFrontStyle = 'paneled' | 'slatted' | 'fluted' | 'smooth';

export const COUNTER_MIN_SHELF_GAP_METERS = 0.16;
export const COUNTER_MIN_RECEPTION_HEIGHT_METERS = 0.94;
export const COUNTER_RECEPTION_DESK_HEIGHT_METERS = 0.74;
export const COUNTER_WALL_THICKNESS_METERS = 0.024;
export const COUNTER_DRAWER_BANK_HEIGHT_METERS = 0.14;

export interface CounterParameters extends ParameterRecord {
  readonly counterStyle: CounterStyle;
  readonly frontStyle: CounterFrontStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly returnLengthMeters: number;
  readonly topThicknessMeters: number;
  readonly topOverhangMeters: number;
  readonly toeKickHeightMeters: number;
  readonly shelfCount: number;
  readonly hasFootRail: boolean;
  readonly hasDrawerBank: boolean;
  readonly hasSneezeGuard: boolean;
  readonly topMaterial: MaterialPresetId;
  readonly topColor: string;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

export function computeCounterShelfGapMeters(
  counterStyle: CounterStyle,
  heightMeters: number,
  toeKickHeightMeters: number,
  topThicknessMeters: number,
  shelfCount: number,
  hasDrawerBank: boolean = false,
): number {
  const workTopY =
    counterStyle === 'reception' ? COUNTER_RECEPTION_DESK_HEIGHT_METERS : heightMeters;
  const drawerReserve = hasDrawerBank ? COUNTER_DRAWER_BANK_HEIGHT_METERS : 0;
  const cavityH =
    workTopY -
    toeKickHeightMeters -
    topThicknessMeters -
    COUNTER_WALL_THICKNESS_METERS -
    drawerReserve;
  const bays = Math.max(1, shelfCount + 1);
  return (cavityH - shelfCount * 0.02) / bays;
}

const TOP_MATERIAL_CHOICES = [
  { value: 'stone-marble', label: 'Polished Stone / Marble', weight: 3.0 },
  { value: 'wood-light', label: 'Light Butcher-Block Oak', weight: 2.8 },
  { value: 'wood-dark', label: 'Dark Walnut Top', weight: 2.4 },
  { value: 'metal-steel', label: 'Brushed Stainless Steel', weight: 1.8 },
  { value: 'plastic-molded', label: 'Solid Surface Lacquer', weight: 1.4 },
] as const;

const BODY_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.0 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.8 },
  { value: 'wood-painted', label: 'Painted Cabinetry', weight: 2.2 },
  { value: 'metal-iron', label: 'Powder-Coated Steel', weight: 1.6 },
  { value: 'plastic-molded', label: 'Matte Laminate', weight: 1.2 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.6 },
  { value: 'metal-iron', label: 'Matte Black Iron', weight: 2.2 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.4 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.8 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.2 },
  { value: 'gloss', label: 'Gloss', weight: 1.4 },
  { value: 'raw', label: 'Raw', weight: 0.7 },
] as const;

export const COUNTER_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'counterStyle',
    type: 'enum',
    label: 'Counter Architecture',
    description: 'Structural role: kitchen island, waterfall stone island, bar counter, reception desk, or L-corner.',
    defaultValue: 'kitchen',
    choices: [
      { value: 'kitchen', label: 'Kitchen Island', weight: 3.0 },
      { value: 'bar', label: 'Bar / Café Counter', weight: 2.6 },
      { value: 'reception', label: 'Reception Desk', weight: 2.0 },
      { value: 'l-corner', label: 'L-Corner Counter', weight: 1.8 },
      { value: 'waterfall-island', label: 'Waterfall Island', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'frontStyle',
    type: 'enum',
    label: 'Front Panel Style',
    description: 'Customer-facing front treatment.',
    defaultValue: 'paneled',
    choices: [
      { value: 'paneled', label: 'Shaker Paneled', weight: 3.0 },
      { value: 'slatted', label: 'Horizontal Slats', weight: 2.4 },
      { value: 'fluted', label: 'Vertical Fluted Ribs', weight: 2.2 },
      { value: 'smooth', label: 'Smooth Monolith', weight: 1.8 },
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
    description: 'Main counter span along X.',
    unit: 'm',
    min: 0.9,
    max: 2.6,
    step: 0.05,
    defaultValue: 1.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back countertop depth along Z.',
    unit: 'm',
    min: 0.45,
    max: 0.95,
    step: 0.05,
    defaultValue: 0.6,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Total height from the floor to the top surface.',
    unit: 'm',
    min: 0.8,
    max: 1.2,
    step: 0.02,
    defaultValue: 0.92,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['counterStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'returnLengthMeters',
    type: 'float',
    label: 'L-Return Length',
    description: 'Total front-to-back reach of the L-corner wing.',
    unit: 'm',
    min: 0.85,
    max: 1.8,
    step: 0.05,
    defaultValue: 1.2,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => p['counterStyle'] === 'l-corner',
    dependencies: ['counterStyle', 'depthMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'topThicknessMeters',
    type: 'float',
    label: 'Countertop Thickness',
    description: 'Vertical thickness of the main countertop slab.',
    unit: 'm',
    min: 0.025,
    max: 0.07,
    step: 0.005,
    defaultValue: 0.04,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'topOverhangMeters',
    type: 'float',
    label: 'Front Overhang',
    description: 'Countertop projection beyond the front panel.',
    unit: 'm',
    min: 0.02,
    max: 0.22,
    step: 0.01,
    defaultValue: 0.06,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['depthMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'toeKickHeightMeters',
    type: 'float',
    label: 'Toe-Kick Height',
    description: 'Recessed plinth height at the floor.',
    unit: 'm',
    min: 0.06,
    max: 0.15,
    step: 0.01,
    defaultValue: 0.1,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['heightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'shelfCount',
    type: 'int',
    label: 'Rear Shelves',
    description: 'Number of operator storage shelves inside the open back.',
    min: 1,
    max: 3,
    step: 1,
    defaultValue: 2,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['counterStyle', 'heightMeters', 'toeKickHeightMeters'],
    subSeedComponent: 'topology',
  },
  {
    key: 'hasFootRail',
    type: 'bool',
    label: 'Tubular Foot Rail',
    description: 'Adds a front metal footrest rail along the customer side.',
    defaultValue: false,
    trueWeight: 0.45,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['counterStyle'] !== 'reception',
    dependencies: ['counterStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasDrawerBank',
    type: 'bool',
    label: 'Rear Utility Drawer Bank',
    description: 'Adds an upper row of operator-side utensil and cash drawers above the rear storage shelves.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['counterStyle', 'shelfCount', 'heightMeters'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasSneezeGuard',
    type: 'bool',
    label: 'Tempered Glass Sneeze Guard',
    description: 'Adds metal posts and an angled glass display shield with pass-through shelf along the bar edge.',
    defaultValue: false,
    trueWeight: 0.25,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['counterStyle'] !== 'reception',
    dependencies: ['counterStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'topMaterial',
    type: 'material',
    label: 'Countertop Material',
    description: 'Primary surface material for the counter top.',
    defaultValue: 'stone-marble',
    choices: TOP_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'topColor',
    type: 'color',
    label: 'Countertop Color',
    description: 'Base albedo tint for the countertop slab.',
    defaultValue: '#e4dfd7',
    palette: ['#e4dfd7', '#c89f6e', '#583b27', '#2b3036', '#d8dee4'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Body Material',
    description: 'Carcass, front paneling, and rear shelf material.',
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
    label: 'Body Color',
    description: 'Base albedo color for the cabinet body.',
    defaultValue: '#c29869',
    palette: ['#c29869', '#563927', '#2f3d3c', '#272c34', '#d8d5ce', '#3b4f66'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Hardware Material',
    description: 'Material for foot rails, trims, gears, and gauges.',
    defaultValue: 'metal-steel',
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
    description: 'Base tint for metallic rails and hardware.',
    defaultValue: '#9ba3ac',
    palette: ['#9ba3ac', '#c59d4a', '#2b2f36', '#dce1e7'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global surface roughness modulation.',
    min: 0.14,
    max: 0.88,
    step: 0.02,
    defaultValue: 0.48,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural wood, stone, and metal texture scale.',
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
    description: 'Protective topcoat finish.',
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
    description: 'Edge patina and everyday counter wear.',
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
    description: 'Subtle tonal variation across cabinet slats and panels.',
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

export const COUNTER_DEFAULT_PARAMETERS: CounterParameters = {
  counterStyle: 'kitchen',
  frontStyle: 'paneled',
  widthMeters: 1.6,
  depthMeters: 0.6,
  heightMeters: 0.92,
  returnLengthMeters: 1.2,
  topThicknessMeters: 0.04,
  topOverhangMeters: 0.06,
  toeKickHeightMeters: 0.1,
  shelfCount: 2,
  hasFootRail: false,
  hasDrawerBank: false,
  hasSneezeGuard: false,
  topMaterial: 'stone-marble',
  topColor: '#e4dfd7',
  bodyMaterial: 'wood-light',
  bodyColor: '#c29869',
  accentMaterial: 'metal-steel',
  accentColor: '#9ba3ac',
  roughness: 0.48,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.05,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateCounterSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<CounterParameters>;
  const style: CounterStyle = p.counterStyle ?? 'kitchen';
  const depth = readNumber(p.depthMeters, COUNTER_DEFAULT_PARAMETERS.depthMeters);
  const height = readNumber(p.heightMeters, COUNTER_DEFAULT_PARAMETERS.heightMeters);
  const returnLen = readNumber(p.returnLengthMeters, COUNTER_DEFAULT_PARAMETERS.returnLengthMeters);
  const topT = readNumber(p.topThicknessMeters, COUNTER_DEFAULT_PARAMETERS.topThicknessMeters);
  const overhang = readNumber(p.topOverhangMeters, COUNTER_DEFAULT_PARAMETERS.topOverhangMeters);
  const toeKickH = readNumber(p.toeKickHeightMeters, COUNTER_DEFAULT_PARAMETERS.toeKickHeightMeters);
  const shelfCount = readNumber(p.shelfCount, COUNTER_DEFAULT_PARAMETERS.shelfCount);
  const hasDrawerBank = p.hasDrawerBank === true;

  if (overhang > depth * 0.45) {
    diagnostics.push({
      code: 'COUNTER_OVERHANG_TOO_DEEP',
      severity: 'error',
      path: 'parameters.topOverhangMeters',
      relatedPaths: ['parameters.depthMeters'],
      message: `O balanço frontal do tampo (${overhang.toFixed(2)} m) excede 45% da profundidade (${depth.toFixed(2)} m), deixando a carcaça estreita demais.`,
      hint: 'Reduza o balanço frontal (topOverhangMeters) ou aumente a profundidade do balcão.',
    });
  }

  if (style === 'reception' && height < COUNTER_MIN_RECEPTION_HEIGHT_METERS) {
    diagnostics.push({
      code: 'COUNTER_RECEPTION_TOO_LOW',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.counterStyle'],
      message: `O balcão de recepção precisa de altura mínima de ${COUNTER_MIN_RECEPTION_HEIGHT_METERS.toFixed(2)} m para acomodar a bancada interna (0,74 m) e a aba superior (atual ${height.toFixed(2)} m).`,
      hint: 'Aumente a altura total para pelo menos 0,94 m ou troque para "Kitchen Island" ou "Bar / Café Counter".',
    });
  }

  if (p.hasSneezeGuard === true && style === 'reception') {
    diagnostics.push({
      code: 'COUNTER_SNEEZE_GUARD_RECEPTION_CONFLICT',
      severity: 'error',
      path: 'parameters.hasSneezeGuard',
      relatedPaths: ['parameters.counterStyle'],
      message: 'A vitrine protetora de vidro (Sneeze Guard) não combina com o balcão de recepção que já possui aba elevada frontal.',
      hint: 'Desative o Sneeze Guard ou escolha "Bar / Café Counter" ou "Kitchen Island".',
    });
  }

  if (style === 'l-corner' && returnLen < depth + 0.3) {
    diagnostics.push({
      code: 'COUNTER_L_CORNER_RETURN_TOO_SHORT',
      severity: 'error',
      path: 'parameters.returnLengthMeters',
      relatedPaths: ['parameters.depthMeters', 'parameters.counterStyle'],
      message: `A ala em L (${returnLen.toFixed(2)} m) precisa ser pelo menos 0,30 m maior que a profundidade principal (${depth.toFixed(2)} m).`,
      hint: 'Aumente o comprimento da ala lateral (returnLengthMeters) ou reduza a profundidade.',
    });
  }

  const shelfGap = computeCounterShelfGapMeters(
    style,
    height,
    toeKickH,
    topT,
    shelfCount,
    hasDrawerBank,
  );
  if (shelfGap < COUNTER_MIN_SHELF_GAP_METERS) {
    diagnostics.push({
      code: 'COUNTER_SHELVES_TOO_CRAMPED',
      severity: 'error',
      path: 'parameters.shelfCount',
      relatedPaths: ['parameters.heightMeters', 'parameters.toeKickHeightMeters', 'parameters.topThicknessMeters', 'parameters.hasDrawerBank'],
      message: `O vão livre entre as prateleiras traseiras ficou em ${shelfGap.toFixed(2)} m (mínimo ${COUNTER_MIN_SHELF_GAP_METERS.toFixed(2)} m).`,
      hint: 'Reduza a quantidade de prateleiras, desative o gaveteiro superior ou aumente a altura útil do balcão.',
    });
  }

  return diagnostics;
}

export interface CounterPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<CounterParameters>;
}

export const COUNTER_PRESETS: readonly CounterPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Balcão neutro com tampo de madeira clara, painéis limpos e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'counter-base-neutral-01',
    parameters: {
      counterStyle: 'kitchen',
      frontStyle: 'smooth',
      widthMeters: 1.5,
      depthMeters: 0.6,
      heightMeters: 0.9,
      topThicknessMeters: 0.04,
      topOverhangMeters: 0.05,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: false,
      topMaterial: 'wood-light',
      topColor: '#c9a67a',
      bodyMaterial: 'wood-painted',
      bodyColor: '#d8d5ce',
      accentMaterial: 'metal-steel',
      accentColor: '#9ba3ac',
      roughness: 0.5,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'modern-kitchen-island',
    name: 'Kitchen Marble Island',
    description: 'Contemporary sage-green paneled island with white marble overhang and two rear shelves.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'counter-kitchen-marble-02',
    parameters: {
      counterStyle: 'kitchen',
      frontStyle: 'paneled',
      widthMeters: 1.85,
      depthMeters: 0.8,
      heightMeters: 0.92,
      topThicknessMeters: 0.045,
      topOverhangMeters: 0.16,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: false,
      topMaterial: 'stone-marble',
      topColor: '#ece9e2',
      bodyMaterial: 'wood-painted',
      bodyColor: '#4c665a',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c59d4a',
      roughness: 0.4,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'pub-oak-bar',
    name: 'Oak & Brass Bar Counter',
    description: 'Tall slatted oak pub counter with walnut top and a brushed brass tubular foot rail.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'counter-pub-oak-03',
    parameters: {
      counterStyle: 'bar',
      frontStyle: 'slatted',
      widthMeters: 2.0,
      depthMeters: 0.65,
      heightMeters: 1.06,
      topThicknessMeters: 0.05,
      topOverhangMeters: 0.18,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: true,
      topMaterial: 'wood-dark',
      topColor: '#583b27',
      bodyMaterial: 'wood-light',
      bodyColor: '#b58756',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c79f4c',
      roughness: 0.46,
      finish: 'satin',
      wearRatio: 0.12,
    },
  },
  {
    id: 'hotel-reception-desk',
    name: 'Hotel Reception Counter',
    description: 'Fluted walnut reception desk with white stone transaction ledge and lowered work deck.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'counter-reception-04',
    parameters: {
      counterStyle: 'reception',
      frontStyle: 'fluted',
      widthMeters: 2.2,
      depthMeters: 0.75,
      heightMeters: 1.1,
      topThicknessMeters: 0.04,
      topOverhangMeters: 0.05,
      toeKickHeightMeters: 0.08,
      shelfCount: 1,
      hasFootRail: false,
      topMaterial: 'stone-marble',
      topColor: '#e8e4dc',
      bodyMaterial: 'wood-dark',
      bodyColor: '#563927',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c59d4a',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'cafe-l-corner',
    name: 'Café L-Corner Counter',
    description: 'Cozy Scandinavian oak L-shaped café counter with slatted front and generous return wing.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'counter-l-corner-05',
    parameters: {
      counterStyle: 'l-corner',
      frontStyle: 'slatted',
      widthMeters: 2.1,
      depthMeters: 0.6,
      heightMeters: 0.96,
      returnLengthMeters: 1.45,
      topThicknessMeters: 0.04,
      topOverhangMeters: 0.1,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: true,
      topMaterial: 'wood-light',
      topColor: '#d2ac7c',
      bodyMaterial: 'wood-painted',
      bodyColor: '#3b4f66',
      accentMaterial: 'metal-steel',
      accentColor: '#9ba3ac',
      roughness: 0.5,
      finish: 'matte',
      wearRatio: 0.06,
    },
  },
  {
    id: 'industrial-steel-bar',
    name: 'Industrial Steel Counter',
    description: 'Matte charcoal iron bar counter with stainless steel top and dark tubular foot rail.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'counter-industrial-06',
    parameters: {
      counterStyle: 'bar',
      frontStyle: 'paneled',
      widthMeters: 1.8,
      depthMeters: 0.65,
      heightMeters: 1.04,
      topThicknessMeters: 0.04,
      topOverhangMeters: 0.14,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: true,
      topMaterial: 'metal-steel',
      topColor: '#b9c1c8',
      bodyMaterial: 'metal-iron',
      bodyColor: '#2a2e35',
      accentMaterial: 'metal-iron',
      accentColor: '#25282e',
      roughness: 0.42,
      finish: 'matte',
      wearRatio: 0.2,
    },
  },
  {
    id: 'atompunk-orbital-bar',
    name: 'Balcão Orbital Atompunk',
    description: 'Balcão Space-Age arredondado com friso cromado no tampo, apoia-pés tubular e indicadores âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'counter-atompunk-07',
    parameters: {
      counterStyle: 'bar',
      frontStyle: 'fluted',
      widthMeters: 1.8,
      depthMeters: 0.65,
      heightMeters: 1.04,
      topThicknessMeters: 0.045,
      topOverhangMeters: 0.15,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: true,
      topMaterial: 'plastic-molded',
      topColor: '#eae4d7',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#ca4b16',
      accentMaterial: 'metal-chrome',
      accentColor: '#dce3ea',
      roughness: 0.28,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-apothecary-counter',
    name: 'Balcão Boticário Steampunk',
    description: 'Balcão vitoriano em mogno com tampo de mármore escuro, manômetro frontal, engrenagem e tubulação.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'counter-steampunk-08',
    parameters: {
      counterStyle: 'kitchen',
      frontStyle: 'paneled',
      widthMeters: 1.75,
      depthMeters: 0.65,
      heightMeters: 0.94,
      topThicknessMeters: 0.045,
      topOverhangMeters: 0.08,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: true,
      topMaterial: 'stone-marble',
      topColor: '#312f33',
      bodyMaterial: 'wood-dark',
      bodyColor: '#4f2b18',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c59946',
      roughness: 0.44,
      finish: 'satin',
      wearRatio: 0.2,
    },
  },
  {
    id: 'waterfall-calacatta-island',
    name: 'Waterfall Calacatta Marble Island',
    description: 'Architectural waterfall marble kitchen island cascading seamlessly down both flanks over fluted light oak cabinetry with rear drawers.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'counter-waterfall-island-09',
    parameters: {
      counterStyle: 'waterfall-island',
      frontStyle: 'fluted',
      widthMeters: 2.1,
      depthMeters: 0.85,
      heightMeters: 0.92,
      topThicknessMeters: 0.05,
      topOverhangMeters: 0.18,
      toeKickHeightMeters: 0.1,
      shelfCount: 1,
      hasFootRail: false,
      hasDrawerBank: true,
      hasSneezeGuard: false,
      topMaterial: 'stone-marble',
      topColor: '#f0ece3',
      bodyMaterial: 'wood-light',
      bodyColor: '#cfa676',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c59d4a',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'espresso-bar-sneeze-guard',
    name: 'Espresso Bar with Glass Sneeze Guard',
    description: 'Artisanal café espresso counter with slatted walnut fascia, brass foot rail, rear utensil drawers, and tempered glass pastry shield.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'counter-espresso-sneeze-10',
    parameters: {
      counterStyle: 'bar',
      frontStyle: 'slatted',
      widthMeters: 1.9,
      depthMeters: 0.65,
      heightMeters: 1.02,
      topThicknessMeters: 0.04,
      topOverhangMeters: 0.12,
      toeKickHeightMeters: 0.1,
      shelfCount: 2,
      hasFootRail: true,
      hasDrawerBank: true,
      hasSneezeGuard: true,
      topMaterial: 'stone-marble',
      topColor: '#e4dfd7',
      bodyMaterial: 'wood-dark',
      bodyColor: '#573a27',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c79f4c',
      roughness: 0.38,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
] as const;

export function createDefaultCounterRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<CounterParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: COUNTER_GENERATOR_ID,
    generatorVersion: COUNTER_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...COUNTER_DEFAULT_PARAMETERS },
  });
}
