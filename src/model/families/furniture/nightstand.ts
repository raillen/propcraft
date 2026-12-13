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

export const NIGHTSTAND_GENERATOR_ID = 'furniture.nightstand';
export const NIGHTSTAND_GENERATOR_VERSION = 1;

export type NightstandStyle =
  | 'drawers-legs'
  | 'cubby-drawer'
  | 'plinth-modern'
  | 'wall-floating'
  | 'metal-frame';
export type NightstandHandleStyle = 'bar' | 'knob' | 'recessed' | 'cup-pull';
export type NightstandFrontStyle = 'smooth' | 'shaker-framed' | 'fluted';

export interface NightstandParameters extends ParameterRecord {
  readonly nightstandStyle: NightstandStyle;
  readonly frontStyle: NightstandFrontStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly legHeightMeters: number;
  readonly drawerCount: number;
  readonly drawerOpenRatio: number;
  readonly handleStyle: NightstandHandleStyle;
  readonly hasBacksplashLip: boolean;
  readonly hasLowerShelf: boolean;
  readonly hasPowerHub: boolean;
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
  { value: 'stone-marble', label: 'Carrara Marble', weight: 1.8 },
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

export const NIGHTSTAND_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'nightstandStyle',
    type: 'enum',
    label: 'Nightstand Architecture',
    description: 'Structure: drawers on tapered legs, open cubby + drawer, modern recessed plinth, wall-mounted floating cabinet, or open industrial metal frame.',
    defaultValue: 'cubby-drawer',
    choices: [
      { value: 'cubby-drawer', label: 'Open Cubby + Drawer', weight: 3.0 },
      { value: 'drawers-legs', label: 'Full Drawers on Legs', weight: 2.8 },
      { value: 'plinth-modern', label: 'Modern Plinth Block', weight: 2.2 },
      { value: 'wall-floating', label: 'Floating Wall Nightstand', weight: 1.8 },
      { value: 'metal-frame', label: 'Open Metal Frame', weight: 2.2 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'frontStyle',
    type: 'enum',
    label: 'Drawer Front Style',
    description: 'Front surface treatment of drawer faces: clean flat slab, mitered Shaker frame, or vertical fluted reeds.',
    defaultValue: 'smooth',
    choices: [
      { value: 'smooth', label: 'Smooth Slab', weight: 3.0 },
      { value: 'shaker-framed', label: 'Shaker Framed', weight: 2.2 },
      { value: 'fluted', label: 'Fluted Vertical Reeds', weight: 2.0 },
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
    min: 0.36,
    max: 0.74,
    step: 0.02,
    defaultValue: 0.5,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Front-to-back bedside depth along Z.',
    unit: 'm',
    min: 0.32,
    max: 0.54,
    step: 0.02,
    defaultValue: 0.42,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Total Height',
    description: 'Overall vertical height from floor (or cabinet height for floating mount).',
    unit: 'm',
    min: 0.22,
    max: 0.72,
    step: 0.02,
    defaultValue: 0.56,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['nightstandStyle', 'legHeightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'legHeightMeters',
    type: 'float',
    label: 'Leg / Plinth Height',
    description: 'Clearance under the cabinet carcass for legged or plinth models.',
    unit: 'm',
    min: 0.04,
    max: 0.26,
    step: 0.01,
    defaultValue: 0.16,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) =>
      p['nightstandStyle'] === 'drawers-legs' ||
      p['nightstandStyle'] === 'cubby-drawer' ||
      p['nightstandStyle'] === 'plinth-modern' ||
      p['nightstandStyle'] === 'metal-frame',
    dependencies: ['nightstandStyle', 'heightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'drawerCount',
    type: 'int',
    label: 'Drawer Count',
    description: 'Number of stacked sliding drawers.',
    min: 1,
    max: 3,
    step: 1,
    defaultValue: 1,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['nightstandStyle', 'heightMeters', 'legHeightMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'drawerOpenRatio',
    type: 'float',
    label: 'Top Drawer Extension',
    description: 'Slides the top drawer open (0 = closed, 0.7 = open revealing inner drawer box).',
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
    defaultValue: 'knob',
    choices: [
      { value: 'knob', label: 'Turned Round Knob', weight: 2.8 },
      { value: 'bar', label: 'Linear Bar Pull', weight: 2.6 },
      { value: 'recessed', label: 'Minimalist Recessed Finger Pull', weight: 2.0 },
      { value: 'cup-pull', label: 'Half-Moon Cup Pull', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasBacksplashLip',
    type: 'bool',
    label: 'Rear Tabletop Lip',
    description: 'Adds a low raised timber gallery lip along the rear edge of the top.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasLowerShelf',
    type: 'bool',
    label: 'Lower Open Shelf',
    description: 'Adds a lower open book and slipper shelf spanning between the legs or metal frame.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['nightstandStyle'] === 'drawers-legs' ||
      p['nightstandStyle'] === 'cubby-drawer' ||
      p['nightstandStyle'] === 'metal-frame',
    dependencies: ['nightstandStyle', 'legHeightMeters'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasPowerHub',
    type: 'bool',
    label: 'Bedside Charging Grommet',
    description: 'Adds a recessed metal USB/AC charging dock inset along the rear tabletop corner.',
    defaultValue: false,
    trueWeight: 0.3,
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
    description: 'Base albedo color for cabinet body and legs.',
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
    description: 'Surface material for the top slab.',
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
    description: 'Material for knobs, pulls, and mounting brackets.',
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
    subSeedComponent: 'materials',
  },
] as const;

export const NIGHTSTAND_DEFAULT_PARAMETERS: NightstandParameters = {
  nightstandStyle: 'cubby-drawer',
  frontStyle: 'smooth',
  widthMeters: 0.5,
  depthMeters: 0.42,
  heightMeters: 0.56,
  legHeightMeters: 0.16,
  drawerCount: 1,
  drawerOpenRatio: 0,
  handleStyle: 'knob',
  hasBacksplashLip: false,
  hasLowerShelf: false,
  hasPowerHub: false,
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

export function validateNightstandSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<NightstandParameters>;
  const style = p.nightstandStyle ?? 'cubby-drawer';
  const height = typeof p.heightMeters === 'number' ? p.heightMeters : 0.56;
  const legH = style === 'wall-floating' ? 0 : typeof p.legHeightMeters === 'number' ? p.legHeightMeters : 0.16;
  const drawers = typeof p.drawerCount === 'number' ? Math.round(p.drawerCount) : 1;
  const hasLowerShelf = p.hasLowerShelf === true;

  if (style === 'wall-floating' && height > 0.42) {
    diagnostics.push({
      code: 'NIGHTSTAND_FLOATING_TOO_TALL',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.nightstandStyle'],
      message: `Criados-mudos suspensos na parede devem ter altura compacta de caixa (máximo 0.42 m; atual ${height.toFixed(2)} m).`,
      hint: 'Reduza a altura total para 0.22–0.38 m ou escolha um modelo apoiado no piso.',
    });
  }

  if (style !== 'wall-floating' && height < 0.36) {
    diagnostics.push({
      code: 'NIGHTSTAND_FLOOR_TOO_LOW',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.nightstandStyle'],
      message: `Modelos apoiados no piso precisam de pelo menos 0.36 m de altura (atual ${height.toFixed(2)} m).`,
      hint: 'Aumente a altura total para pelo menos 0.40 m ou mude para "Floating Wall Nightstand".',
    });
  }

  if (style === 'plinth-modern' && legH > 0.12) {
    diagnostics.push({
      code: 'NIGHTSTAND_PLINTH_TOO_TALL',
      severity: 'error',
      path: 'parameters.legHeightMeters',
      relatedPaths: ['parameters.nightstandStyle'],
      message: `O rodapé recuado (plinth) deve ter no máximo 0.12 m de altura (atual ${legH.toFixed(2)} m).`,
      hint: 'Reduza a altura da base para 0.05–0.10 m ou selecione o modelo com pernas.',
    });
  }

  if (style === 'metal-frame' && drawers > 2) {
    diagnostics.push({
      code: 'NIGHTSTAND_METAL_FRAME_TOO_MANY_DRAWERS',
      severity: 'error',
      path: 'parameters.drawerCount',
      relatedPaths: ['parameters.nightstandStyle'],
      message: `A estrutura aberta metálica (Open Metal Frame) suspende no máximo 2 gavetas acima do vão aberto (atual ${drawers}).`,
      hint: 'Reduza para 1 ou 2 gavetas, ou mude para "Full Drawers on Legs".',
    });
  }

  if ((style === 'wall-floating' || style === 'plinth-modern') && hasLowerShelf) {
    diagnostics.push({
      code: 'NIGHTSTAND_LOWER_SHELF_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.hasLowerShelf',
      relatedPaths: ['parameters.nightstandStyle'],
      message: 'A prateleira inferior aberta exige pés ou estrutura metálica elevada e não é compatível com o modelo suspenso ou rodapé contínuo.',
      hint: 'Desative a prateleira inferior ou selecione uma arquitetura com pernas/estrutura metálica.',
    });
  } else if (hasLowerShelf && legH < 0.12) {
    diagnostics.push({
      code: 'NIGHTSTAND_LOWER_SHELF_TOO_LOW',
      severity: 'error',
      path: 'parameters.legHeightMeters',
      relatedPaths: ['parameters.hasLowerShelf'],
      message: `A prateleira inferior entre os pés exige pelo menos 0.12 m de altura livre sob a caixa (atual ${legH.toFixed(2)} m).`,
      hint: 'Aumente a altura das pernas para 0.14–0.24 m ou desative a prateleira inferior.',
    });
  }

  const carcassH = height - legH - 0.04;
  const cubbyReserve = style === 'cubby-drawer' ? 0.14 : 0;
  const availDrawerH = carcassH - cubbyReserve;
  const perDrawerH = availDrawerH / Math.max(1, drawers);

  if (perDrawerH < 0.095) {
    diagnostics.push({
      code: 'NIGHTSTAND_DRAWERS_TOO_CRAMPED',
      severity: 'error',
      path: 'parameters.drawerCount',
      relatedPaths: ['parameters.heightMeters', 'parameters.legHeightMeters', 'parameters.nightstandStyle'],
      message: `${drawers} gaveta(s) não cabem confortavelmente na altura útil disponível (${(perDrawerH * 100).toFixed(1)} cm por gaveta; mínimo 9.5 cm).`,
      hint: 'Reduza o número de gavetas, diminua a altura das pernas ou aumente a altura total do criado-mudo.',
    });
  }

  return diagnostics;
}

export interface NightstandPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<NightstandParameters>;
}

export const NIGHTSTAND_PRESETS: readonly NightstandPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Criado-mudo neutro de 2 gavetas sobre pernas retas sem detalhes extras para personalizar do zero.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'nightstand-base-neutral-01',
    parameters: {
      nightstandStyle: 'drawers-legs',
      widthMeters: 0.48,
      depthMeters: 0.4,
      heightMeters: 0.54,
      legHeightMeters: 0.14,
      drawerCount: 2,
      drawerOpenRatio: 0,
      handleStyle: 'knob',
      hasBacksplashLip: false,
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
    id: 'midcentury-oak-cubby',
    name: 'Mid-Century Oak Cubby Nightstand',
    description: 'Warm oak bedside table with an open book niche above a brass-knobbed drawer and splayed tapered legs.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'nightstand-midcentury-oak-02',
    parameters: {
      nightstandStyle: 'cubby-drawer',
      widthMeters: 0.52,
      depthMeters: 0.42,
      heightMeters: 0.58,
      legHeightMeters: 0.18,
      drawerCount: 1,
      drawerOpenRatio: 0.25,
      handleStyle: 'knob',
      hasBacksplashLip: true,
      bodyMaterial: 'wood-light',
      bodyColor: '#cc9f68',
      topMaterial: 'wood-light',
      topColor: '#d4aa75',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c9a252',
      roughness: 0.44,
      wearRatio: 0.05,
    },
  },
  {
    id: 'classic-walnut-marble',
    name: 'Walnut & Carrara Marble Bedside',
    description: 'Two-drawer dark walnut nightstand crowned with a polished Carrara marble slab and brushed brass bar pulls.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'nightstand-walnut-marble-03',
    parameters: {
      nightstandStyle: 'drawers-legs',
      widthMeters: 0.56,
      depthMeters: 0.44,
      heightMeters: 0.58,
      legHeightMeters: 0.14,
      drawerCount: 2,
      drawerOpenRatio: 0,
      handleStyle: 'bar',
      hasBacksplashLip: false,
      bodyMaterial: 'wood-dark',
      bodyColor: '#583925',
      topMaterial: 'stone-marble',
      topColor: '#efeee9',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#caa353',
      roughness: 0.36,
      finish: 'satin',
      wearRatio: 0.06,
    },
  },
  {
    id: 'japandi-low-plinth',
    name: 'Japandi Low Plinth Nightstand',
    description: 'Minimalist low-profile ash bedside block over a recessed shadow plinth with recessed finger-pull drawers.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'nightstand-japandi-plinth-04',
    parameters: {
      nightstandStyle: 'plinth-modern',
      widthMeters: 0.54,
      depthMeters: 0.42,
      heightMeters: 0.44,
      legHeightMeters: 0.06,
      drawerCount: 2,
      drawerOpenRatio: 0,
      handleStyle: 'recessed',
      hasBacksplashLip: true,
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
    id: 'minimal-floating-bedside',
    name: 'Minimalist Floating Wall Nightstand',
    description: 'Space-saving wall-mounted matte white drawer console with an oak top slab and hidden rear mounting cleat.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'nightstand-floating-05',
    parameters: {
      nightstandStyle: 'wall-floating',
      widthMeters: 0.48,
      depthMeters: 0.36,
      heightMeters: 0.24,
      legHeightMeters: 0.04,
      drawerCount: 1,
      drawerOpenRatio: 0.2,
      handleStyle: 'recessed',
      hasBacksplashLip: false,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#eeece7',
      topMaterial: 'wood-light',
      topColor: '#c9a06c',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#a2aab2',
      roughness: 0.44,
      finish: 'matte',
      wearRatio: 0.02,
    },
  },
  {
    id: 'industrial-three-drawer',
    name: 'Industrial Steel Three-Drawer',
    description: 'Compact three-drawer loft bedside chest pairing blackened steel framing with rustic timber top and bar pulls.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'nightstand-industrial-06',
    parameters: {
      nightstandStyle: 'drawers-legs',
      widthMeters: 0.52,
      depthMeters: 0.42,
      heightMeters: 0.64,
      legHeightMeters: 0.12,
      drawerCount: 3,
      drawerOpenRatio: 0,
      handleStyle: 'bar',
      hasBacksplashLip: false,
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
    id: 'atompunk-orbital-nightstand',
    name: 'Criado-Mudo Orbital Atompunk',
    description: 'Console de cabeceira Space-Age com nicho aberto, moldura cromada superior e faixa indicadora âmbar frontal.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'nightstand-atompunk-07',
    parameters: {
      nightstandStyle: 'cubby-drawer',
      widthMeters: 0.54,
      depthMeters: 0.42,
      heightMeters: 0.56,
      legHeightMeters: 0.16,
      drawerCount: 1,
      drawerOpenRatio: 0,
      handleStyle: 'bar',
      hasBacksplashLip: true,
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
    id: 'steampunk-chronometer-nightstand',
    name: 'Criado-Mudo Cronômetro Steampunk',
    description: 'Baú de cabeceira vitoriano em mogno escuro com puxadores de latão, engrenagem lateral e mostrador analógico frontal.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'nightstand-steampunk-08',
    parameters: {
      nightstandStyle: 'drawers-legs',
      widthMeters: 0.54,
      depthMeters: 0.44,
      heightMeters: 0.6,
      legHeightMeters: 0.12,
      drawerCount: 2,
      drawerOpenRatio: 0.15,
      handleStyle: 'knob',
      hasBacksplashLip: true,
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
    id: 'industrial-metal-frame-oak',
    name: 'Industrial Metal-Frame Bedside',
    description: 'Tubular blackened steel side ladder frame suspending a rustic oak drawer box over an open magazine shelf with charging grommet.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'nightstand-metal-frame-09',
    parameters: {
      nightstandStyle: 'metal-frame',
      frontStyle: 'smooth',
      widthMeters: 0.52,
      depthMeters: 0.42,
      heightMeters: 0.58,
      legHeightMeters: 0.24,
      drawerCount: 1,
      drawerOpenRatio: 0.15,
      handleStyle: 'cup-pull',
      hasBacksplashLip: false,
      hasLowerShelf: true,
      hasPowerHub: true,
      bodyMaterial: 'wood-rustic',
      bodyColor: '#8d6542',
      topMaterial: 'wood-rustic',
      topColor: '#986d48',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#262b32',
      roughness: 0.5,
      finish: 'matte',
      wearRatio: 0.12,
    },
  },
  {
    id: 'fluted-walnut-brass-bedside',
    name: 'Fluted Walnut & Marble Nightstand',
    description: 'Mid-century dark walnut nightstand with vertically fluted drawer fronts, lower book shelf, marble top, and bedside charging hub.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'nightstand-fluted-walnut-10',
    parameters: {
      nightstandStyle: 'drawers-legs',
      frontStyle: 'fluted',
      widthMeters: 0.56,
      depthMeters: 0.44,
      heightMeters: 0.6,
      legHeightMeters: 0.18,
      drawerCount: 2,
      drawerOpenRatio: 0,
      handleStyle: 'knob',
      hasBacksplashLip: false,
      hasLowerShelf: true,
      hasPowerHub: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#563724',
      topMaterial: 'stone-marble',
      topColor: '#efede7',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#caa353',
      roughness: 0.36,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
] as const;

export function createDefaultNightstandRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<NightstandParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: NIGHTSTAND_GENERATOR_ID,
    generatorVersion: NIGHTSTAND_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...NIGHTSTAND_DEFAULT_PARAMETERS },
  });
}
