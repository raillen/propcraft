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

export const REFRIGERATOR_GENERATOR_ID = 'appliances.refrigerator';
export const REFRIGERATOR_GENERATOR_VERSION = 1;

export type RefrigeratorLayout =
  | 'single'
  | 'duplex'
  | 'side-by-side'
  | 'bottom-freezer'
  | 'french-door';
export type RefrigeratorHandleStyle = 'bar' | 'recessed' | 'integrated';
export type RefrigeratorCornerStyle = 'modern' | 'retro-rounded';

export interface RefrigeratorParameters extends ParameterRecord {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly depthMeters: number;
  readonly layout: RefrigeratorLayout;
  readonly cornerStyle: RefrigeratorCornerStyle;
  readonly wallThicknessMeters: number;
  readonly freezerRatio: number;
  readonly shelfCount: number;
  readonly doorAngleDegrees: number;
  readonly handleStyle: RefrigeratorHandleStyle;
  readonly hasDispenser: boolean;
  readonly hasDoorBins: boolean;
  readonly enamelMaterial: MaterialPresetId;
  readonly enamelColor: string;
  readonly interiorColor: string;
  readonly sealColor: string;
  readonly metalMaterial: MaterialPresetId;
  readonly metalColor: string;
  readonly enamelRoughness: number;
  readonly enamelMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const ENAMEL_MATERIALS = [
  { value: 'metal-steel', label: 'Brushed Stainless', weight: 3.4 },
  { value: 'metal-painted', label: 'Glossy Enamel', weight: 3.0 },
  { value: 'metal-iron', label: 'Matte Black Steel', weight: 2.2 },
  { value: 'ceramic-glazed', label: 'Retro Porcelain Enamel', weight: 1.6 },
  { value: 'metal-chrome', label: 'Mirror Steel', weight: 1.0 },
] as const;

const METAL_TRIM_MATERIALS = [
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 3.0 },
  { value: 'metal-steel', label: 'Brushed Stainless', weight: 3.0 },
  { value: 'metal-iron', label: 'Matte Black Trim', weight: 2.0 },
  { value: 'plastic-molded', label: 'Molded Trim', weight: 1.4 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.0 },
  { value: 'gloss', label: 'Gloss', weight: 2.8 },
  { value: 'matte', label: 'Matte', weight: 2.0 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const REFRIGERATOR_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'layout',
    type: 'enum',
    label: 'Compartment Layout',
    description:
      'Door and freezer arrangement: single compact door, top-freezer duplex, side-by-side, bottom-freezer drawer, or twin upper French door.',
    defaultValue: 'duplex',
    group: 'structure',
    choices: [
      { value: 'single', label: 'Single Door', weight: 2.0 },
      { value: 'duplex', label: 'Duplex (Top Freezer)', weight: 3.0 },
      { value: 'side-by-side', label: 'Side-by-Side', weight: 2.4 },
      { value: 'bottom-freezer', label: 'Bottom Freezer', weight: 2.5 },
      { value: 'french-door', label: 'French Door', weight: 2.3 },
    ],
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.layout',
  },
  {
    key: 'cornerStyle',
    type: 'enum',
    label: 'Cabinet Corner Profile',
    description: 'Door and front edge silhouette: crisp contemporary bevel or rounded 1950s retro curve.',
    defaultValue: 'modern',
    group: 'details',
    choices: [
      { value: 'modern', label: 'Modern Beveled', weight: 3.2 },
      { value: 'retro-rounded', label: 'Retro Rounded', weight: 1.4 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.corners',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Width',
    description: 'Exterior cabinet width along X axis.',
    unit: 'm',
    min: 0.45,
    max: 1.1,
    step: 0.01,
    defaultValue: 0.7,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Height',
    description: 'Total height from floor (Y=0) to top crown.',
    unit: 'm',
    min: 0.8,
    max: 2.15,
    step: 0.01,
    defaultValue: 1.75,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Depth',
    description: 'Total depth along Z axis including insulated doors.',
    unit: 'm',
    min: 0.45,
    max: 0.85,
    step: 0.01,
    defaultValue: 0.68,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.dimensions',
  },
  {
    key: 'wallThicknessMeters',
    type: 'float',
    label: 'Insulated Wall Thickness',
    description: 'Thickness of the hollow insulated thermal shell and compartment divider.',
    unit: 'm',
    min: 0.025,
    max: 0.08,
    step: 0.005,
    defaultValue: 0.04,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['widthMeters', 'depthMeters'],
    subSeedComponent: 'fridge.wall',
  },
  {
    key: 'freezerRatio',
    type: 'float',
    label: 'Freezer Proportion',
    description: 'Fraction of total height (duplex) or width (side-by-side) allocated to the freezer compartment.',
    min: 0.18,
    max: 0.45,
    step: 0.01,
    defaultValue: 0.28,
    group: 'structure',
    visibleWhen: (p) => p['layout'] !== 'single',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['layout', 'widthMeters', 'heightMeters'],
    subSeedComponent: 'fridge.freezer',
  },
  {
    key: 'shelfCount',
    type: 'int',
    label: 'Refrigerator Shelves',
    description: 'Number of internal tempered-glass shelves inside the main refrigerator compartment.',
    min: 1,
    max: 6,
    step: 1,
    defaultValue: 3,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['layout', 'heightMeters', 'freezerRatio'],
    subSeedComponent: 'fridge.shelves',
  },
  {
    key: 'handleStyle',
    type: 'enum',
    label: 'Handle Style',
    description: 'Door pull design: external stainless bar, recessed pocket bezel, or integrated edge lip.',
    defaultValue: 'bar',
    group: 'details',
    choices: [
      { value: 'bar', label: 'Tubular Bar Pull', weight: 3.0 },
      { value: 'recessed', label: 'Recessed Pocket', weight: 2.4 },
      { value: 'integrated', label: 'Integrated Edge', weight: 2.2 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.handles',
  },
  {
    key: 'hasDispenser',
    type: 'bool',
    label: 'Water & Ice Dispenser',
    description:
      'Adds a recessed front water/ice alcove on the freezer leaf (side-by-side >= 30 cm leaf or french-door >= 34 cm leaf).',
    defaultValue: false,
    trueWeight: 0.42,
    group: 'modules',
    visibleWhen: (p) => p['layout'] === 'side-by-side' || p['layout'] === 'french-door',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['layout', 'widthMeters', 'freezerRatio'],
    subSeedComponent: 'fridge.dispenser',
  },
  {
    key: 'hasDoorBins',
    type: 'bool',
    label: 'Interior Door Bottle Bins',
    description: 'Molded interior door racks and bottle retainers visible when refrigerator doors open.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'modules',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['layout', 'wallThicknessMeters'],
    subSeedComponent: 'fridge.doorBins',
  },
  {
    key: 'doorAngleDegrees',
    type: 'float',
    label: 'Door Open Angle',
    description: 'Articulated swing angle of refrigerator and freezer doors around their vertical side hinges.',
    unit: '°',
    min: 0,
    max: 110,
    step: 1,
    defaultValue: 0,
    group: 'modules',
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'fridge.pose',
  },
  {
    key: 'enamelMaterial',
    type: 'enum',
    label: 'Exterior Finish Material',
    description: 'Primary surface material for the outer cabinet and doors.',
    defaultValue: 'metal-steel',
    group: 'materials',
    choices: ENAMEL_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.materials',
  },
  {
    key: 'enamelColor',
    type: 'color',
    label: 'Exterior Color',
    description: 'Base albedo tint for the refrigerator shell and doors.',
    defaultValue: '#bcc4cc',
    group: 'appearance',
    palette: ['#bcc4cc', '#f0f3f6', '#252930', '#96cfc0', '#d85a4a', '#d7d1c3'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.colors',
  },
  {
    key: 'interiorColor',
    type: 'color',
    label: 'Interior Liner Color',
    description: 'Sanitary inner cavity liner color visible when doors are opened.',
    defaultValue: '#eef4f8',
    group: 'appearance',
    palette: ['#eef4f8', '#f5f7f9', '#e3edf4'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.colors',
  },
  {
    key: 'sealColor',
    type: 'color',
    label: 'Gasket Seal Color',
    description: 'Color of the magnetic rubber perimeter door gaskets.',
    defaultValue: '#464d56',
    group: 'appearance',
    palette: ['#464d56', '#d6dce2', '#282c32'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.colors',
  },
  {
    key: 'metalMaterial',
    type: 'enum',
    label: 'Handle & Trim Material',
    description: 'Material for door handles, hinges, and front trim accents.',
    defaultValue: 'metal-chrome',
    group: 'materials',
    choices: METAL_TRIM_MATERIALS,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.materials',
  },
  {
    key: 'metalColor',
    type: 'color',
    label: 'Handle & Trim Color',
    description: 'Color tint for pulls and hinge plates.',
    defaultValue: '#d6dce2',
    group: 'appearance',
    palette: ['#d6dce2', '#a8b1ba', '#2a2e34', '#c9a359'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'fridge.colors',
  },
  {
    key: 'enamelRoughness',
    type: 'float',
    label: 'Exterior Roughness',
    description: 'Micro-surface roughness of the stainless steel or painted enamel.',
    min: 0.1,
    max: 0.85,
    step: 0.01,
    defaultValue: 0.24,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.finish',
  },
  {
    key: 'enamelMetalness',
    type: 'float',
    label: 'Exterior Metalness',
    description: 'Metallic reflectance (high for brushed inox, lower for painted enamel).',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.84,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Tiling scale for brushed metal grain.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.finish',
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
    subSeedComponent: 'fridge.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Surface Wear',
    description: 'Subtle kitchen usage scuffs.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.06,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Panel Tonal Variation',
    description: 'Subtle deterministic variance across panels.',
    min: 0,
    max: 0.2,
    step: 0.01,
    defaultValue: 0.03,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'fridge.wear',
  },
];

export const REFRIGERATOR_DEFAULT_PARAMETERS: RefrigeratorParameters = {
  widthMeters: 0.7,
  heightMeters: 1.75,
  depthMeters: 0.68,
  layout: 'duplex',
  cornerStyle: 'modern',
  wallThicknessMeters: 0.04,
  freezerRatio: 0.28,
  shelfCount: 3,
  doorAngleDegrees: 0,
  handleStyle: 'bar',
  hasDispenser: false,
  hasDoorBins: true,
  enamelMaterial: 'metal-steel',
  enamelColor: '#bcc4cc',
  interiorColor: '#eef4f8',
  sealColor: '#464d56',
  metalMaterial: 'metal-chrome',
  metalColor: '#d6dce2',
  enamelRoughness: 0.24,
  enamelMetalness: 0.84,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.03,
};

export interface RefrigeratorLayoutMetrics {
  readonly baseFootHeightMeters: number;
  readonly doorThicknessMeters: number;
  readonly bodyDepthMeters: number;
  readonly innerWidthMeters: number;
  readonly innerHeightMeters: number;
  readonly innerDepthMeters: number;
  readonly freezerLeafWidthMeters: number;
  readonly frenchDoorLeafWidthMeters: number;
  readonly fridgeCompartmentHeightMeters: number;
  readonly shelfGapMeters: number;
}

export function computeRefrigeratorLayoutMetrics(
  p: RefrigeratorParameters,
): RefrigeratorLayoutMetrics {
  const baseFootHeightMeters = 0.035;
  const doorThicknessMeters = Math.max(0.035, Math.min(0.065, p.wallThicknessMeters * 1.15));
  const bodyDepthMeters = p.depthMeters - doorThicknessMeters;
  const innerWidthMeters = p.widthMeters - p.wallThicknessMeters * 2;
  const innerHeightMeters = p.heightMeters - baseFootHeightMeters - p.wallThicknessMeters * 2;
  const innerDepthMeters = bodyDepthMeters - p.wallThicknessMeters;

  const doorGap = 0.006;
  const freezerLeafWidthMeters =
    p.layout === 'side-by-side'
      ? (p.widthMeters - doorGap) * p.freezerRatio
      : p.widthMeters;
  const frenchDoorLeafWidthMeters = (p.widthMeters - doorGap) * 0.5;

  const fridgeCompartmentHeightMeters =
    p.layout === 'duplex' || p.layout === 'bottom-freezer' || p.layout === 'french-door'
      ? innerHeightMeters * (1 - p.freezerRatio) - p.wallThicknessMeters * 0.5
      : innerHeightMeters;

  const shelfThick = 0.012;
  const shelfGapMeters =
    (fridgeCompartmentHeightMeters - p.shelfCount * shelfThick) / Math.max(1, p.shelfCount + 1);

  return {
    baseFootHeightMeters,
    doorThicknessMeters,
    bodyDepthMeters,
    innerWidthMeters,
    innerHeightMeters,
    innerDepthMeters,
    freezerLeafWidthMeters,
    frenchDoorLeafWidthMeters,
    fridgeCompartmentHeightMeters,
    shelfGapMeters,
  };
}

export function validateRefrigeratorSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as RefrigeratorParameters;
  const diagnostics: Diagnostic[] = [];
  const layout = computeRefrigeratorLayoutMetrics(p);

  if (p.wallThicknessMeters * 2 >= Math.min(p.widthMeters, p.depthMeters) * 0.45) {
    diagnostics.push({
      code: 'FRIDGE_WALL_TOO_THICK',
      severity: 'error',
      path: 'parameters.wallThicknessMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.depthMeters'],
      message: `A espessura da parede isolante (${(p.wallThicknessMeters * 100).toFixed(1)} cm) é grande demais para as dimensões da geladeira e comprimiu o interior.`,
      hint: 'Reduza a Espessura da Parede (Insulated Wall Thickness) ou aumente a Largura/Profundidade.',
    });
  }

  if (p.layout === 'french-door' && p.widthMeters < 0.72) {
    diagnostics.push({
      code: 'FRIDGE_FRENCH_DOOR_TOO_NARROW',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.layout'],
      message: `O layout French Door com duas portas superiores requer pelo menos 0.72 m de largura total (atual: ${p.widthMeters.toFixed(2)} m).`,
      hint: 'Aumente a Largura Total para pelo menos 0.72 m ou escolha o layout Bottom Freezer.',
    });
  }

  if (p.hasDispenser && p.layout !== 'side-by-side' && p.layout !== 'french-door') {
    diagnostics.push({
      code: 'FRIDGE_DISPENSER_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.hasDispenser',
      relatedPaths: ['parameters.layout'],
      message: 'O dispenser frontal de água/gelo só está disponível nos layouts Side-by-Side ou French Door.',
      hint: 'Desative o Dispenser ou troque o Layout para Side-by-Side ou French Door.',
    });
  }

  if (p.hasDispenser && p.layout === 'side-by-side' && layout.freezerLeafWidthMeters < 0.3) {
    diagnostics.push({
      code: 'FRIDGE_DISPENSER_DOOR_TOO_NARROW',
      severity: 'error',
      path: 'parameters.hasDispenser',
      relatedPaths: ['parameters.widthMeters', 'parameters.freezerRatio'],
      message: `A porta do freezer ficou com apenas ${(layout.freezerLeafWidthMeters * 100).toFixed(1)} cm de largura, insuficiente para o dispenser (mínimo: 30 cm).`,
      hint: 'Aumente a Largura da geladeira, aumente a Proporção do Freezer (Freezer Proportion) ou desative o Dispenser.',
    });
  }

  if (p.hasDispenser && p.layout === 'french-door' && layout.frenchDoorLeafWidthMeters < 0.34) {
    diagnostics.push({
      code: 'FRIDGE_DISPENSER_DOOR_TOO_NARROW',
      severity: 'error',
      path: 'parameters.hasDispenser',
      relatedPaths: ['parameters.widthMeters'],
      message: `Cada folha superior da geladeira French Door ficou com ${(layout.frenchDoorLeafWidthMeters * 100).toFixed(1)} cm, insuficiente para o dispenser (mínimo: 34 cm).`,
      hint: 'Aumente a Largura da geladeira para pelo menos 0.69 m ou desative o Dispenser.',
    });
  }

  if (p.layout === 'duplex' && layout.innerHeightMeters * p.freezerRatio < 0.16) {
    diagnostics.push({
      code: 'FRIDGE_FREEZER_TOO_SMALL',
      severity: 'error',
      path: 'parameters.freezerRatio',
      relatedPaths: ['parameters.heightMeters'],
      message: `O compartimento superior do freezer ficou com apenas ${(layout.innerHeightMeters * p.freezerRatio * 100).toFixed(1)} cm de altura interna (mínimo: 16 cm).`,
      hint: 'Aumente a Proporção do Freezer ou a Altura Total da geladeira.',
    });
  }

  if (
    (p.layout === 'bottom-freezer' || p.layout === 'french-door') &&
    layout.innerHeightMeters * p.freezerRatio < 0.18
  ) {
    diagnostics.push({
      code: 'FRIDGE_FREEZER_TOO_SMALL',
      severity: 'error',
      path: 'parameters.freezerRatio',
      relatedPaths: ['parameters.heightMeters', 'parameters.layout'],
      message: `A gaveta inferior do freezer ficou com apenas ${(layout.innerHeightMeters * p.freezerRatio * 100).toFixed(1)} cm de altura interna (mínimo: 18 cm).`,
      hint: 'Aumente a Proporção do Freezer ou a Altura Total da geladeira.',
    });
  }

  if (p.layout === 'side-by-side' && layout.innerWidthMeters * p.freezerRatio < 0.16) {
    diagnostics.push({
      code: 'FRIDGE_FREEZER_TOO_SMALL',
      severity: 'error',
      path: 'parameters.freezerRatio',
      relatedPaths: ['parameters.widthMeters'],
      message: `O compartimento lateral do freezer ficou com apenas ${(layout.innerWidthMeters * p.freezerRatio * 100).toFixed(1)} cm de largura interna (mínimo: 16 cm).`,
      hint: 'Aumente a Largura Total da geladeira ou a Proporção do Freezer.',
    });
  }

  if (layout.shelfGapMeters < 0.1) {
    diagnostics.push({
      code: 'FRIDGE_SHELF_GAP_TOO_SMALL',
      severity: 'error',
      path: 'parameters.shelfCount',
      relatedPaths: ['parameters.heightMeters', 'parameters.freezerRatio'],
      message: `Com ${p.shelfCount} prateleiras nessa altura útil, o vão entre prateleiras caiu para ${(Math.max(0, layout.shelfGapMeters) * 100).toFixed(1)} cm (mínimo: 10 cm).`,
      hint: 'Diminua o número de Prateleiras (Refrigerator Shelves), reduza o Freezer ou aumente a Altura da geladeira.',
    });
  }

  return diagnostics;
}

export interface RefrigeratorPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<RefrigeratorParameters>;
}

export const REFRIGERATOR_PRESETS: readonly RefrigeratorPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Geladeira duplex neutra fechada em acabamento fosco sem desgaste ou dispenser, pronta para personalizar.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-base-neutral',
    parameters: {
      widthMeters: 0.68,
      heightMeters: 1.65,
      depthMeters: 0.66,
      layout: 'duplex',
      wallThicknessMeters: 0.04,
      freezerRatio: 0.28,
      shelfCount: 3,
      doorAngleDegrees: 0,
      handleStyle: 'recessed',
      hasDispenser: false,
      enamelMaterial: 'metal-painted',
      enamelColor: '#aeb5bf',
      interiorColor: '#edf1f5',
      sealColor: '#69727d',
      metalMaterial: 'metal-steel',
      metalColor: '#8d96a1',
      enamelRoughness: 0.72,
      enamelMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'duplex-stainless',
    name: 'Geladeira Duplex Inox',
    description: 'Geladeira duplex contemporânea 0.70 × 0.68 × 1.75 m em aço escovado com freezer superior e puxadores tubulares.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-duplex-stainless',
    parameters: {
      widthMeters: 0.7,
      heightMeters: 1.75,
      depthMeters: 0.68,
      layout: 'duplex',
      wallThicknessMeters: 0.04,
      freezerRatio: 0.28,
      shelfCount: 3,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: false,
      enamelMaterial: 'metal-steel',
      enamelColor: '#bec6ce',
      interiorColor: '#eef4f8',
      sealColor: '#485059',
      metalMaterial: 'metal-chrome',
      metalColor: '#d9dfe6',
      enamelRoughness: 0.24,
      enamelMetalness: 0.85,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.05,
      colorVariation: 0.02,
    },
  },
  {
    id: 'compact-retro-single',
    name: 'Geladeira Compacta (1 Porta)',
    description: 'Frigobar / compacta 0.55 × 0.60 × 1.05 m esmaltada creme-branco com 1 porta e puxador cromado.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-compact-single',
    parameters: {
      widthMeters: 0.55,
      heightMeters: 1.05,
      depthMeters: 0.6,
      layout: 'single',
      wallThicknessMeters: 0.035,
      freezerRatio: 0.28,
      shelfCount: 2,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: false,
      enamelMaterial: 'metal-painted',
      enamelColor: '#f1f3f5',
      interiorColor: '#f3f7fa',
      sealColor: '#98a1ab',
      metalMaterial: 'metal-chrome',
      metalColor: '#dbe1e8',
      enamelRoughness: 0.22,
      enamelMetalness: 0.12,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'side-by-side-dispenser',
    name: 'Side-by-Side com Dispenser',
    description: 'Geladeira larga 0.90 × 0.75 × 1.85 m com portas duplas side-by-side, dispenser frontal de água/gelo e 4 prateleiras.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-side-by-side',
    parameters: {
      widthMeters: 0.9,
      heightMeters: 1.85,
      depthMeters: 0.75,
      layout: 'side-by-side',
      wallThicknessMeters: 0.045,
      freezerRatio: 0.38,
      shelfCount: 4,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: true,
      enamelMaterial: 'metal-steel',
      enamelColor: '#aeb6bf',
      interiorColor: '#edf4f9',
      sealColor: '#3a414a',
      metalMaterial: 'metal-chrome',
      metalColor: '#d5dce3',
      enamelRoughness: 0.22,
      enamelMetalness: 0.88,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'matte-black-open',
    name: 'Duplex Preto Fosco (Aberta)',
    description: 'Geladeira duplex preto fosco com puxadores integrados e portas abertas a 68° revelando prateleiras de vidro e gavetão.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-matte-black-open',
    parameters: {
      widthMeters: 0.74,
      heightMeters: 1.82,
      depthMeters: 0.7,
      layout: 'duplex',
      wallThicknessMeters: 0.04,
      freezerRatio: 0.27,
      shelfCount: 4,
      doorAngleDegrees: 68,
      handleStyle: 'integrated',
      hasDispenser: false,
      enamelMaterial: 'metal-iron',
      enamelColor: '#272c33',
      interiorColor: '#eef5fa',
      sealColor: '#31363d',
      metalMaterial: 'metal-steel',
      metalColor: '#78818c',
      enamelRoughness: 0.42,
      enamelMetalness: 0.65,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.06,
      colorVariation: 0.02,
    },
  },
  {
    id: 'vintage-mint-classic',
    name: 'Geladeira Retrô Menta',
    description: 'Geladeira esmaltada verde-menta estilo anos 50 com bordas suaves estilizadas e barra cromada.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'fridge-vintage-mint',
    parameters: {
      widthMeters: 0.68,
      heightMeters: 1.62,
      depthMeters: 0.66,
      layout: 'single',
      wallThicknessMeters: 0.045,
      freezerRatio: 0.28,
      shelfCount: 3,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: false,
      enamelMaterial: 'ceramic-glazed',
      enamelColor: '#8ec9ba',
      interiorColor: '#f3f7f8',
      sealColor: '#d0d7de',
      metalMaterial: 'metal-chrome',
      metalColor: '#e2e7ed',
      enamelRoughness: 0.18,
      enamelMetalness: 0.05,
      textureScale: 0.9,
      finish: 'gloss',
      wearRatio: 0.08,
      colorVariation: 0.03,
    },
  },
  {
    id: 'retrofuturist-cosmos',
    name: 'Geladeira Cosmos Retrofuturista',
    description: 'Geladeira duplex Space-Age de 1.76 m em esmalte creme arredondado, pés tulipa cromados, visor orbital de Saturno e aletas âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-retrofuturist-cosmos',
    parameters: {
      widthMeters: 0.72,
      heightMeters: 1.76,
      depthMeters: 0.68,
      layout: 'duplex',
      wallThicknessMeters: 0.04,
      freezerRatio: 0.28,
      shelfCount: 3,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: false,
      enamelMaterial: 'ceramic-glazed',
      enamelColor: '#e6dac4',
      interiorColor: '#eef4f8',
      sealColor: '#ca4b16',
      metalMaterial: 'metal-chrome',
      metalColor: '#ccd3da',
      enamelRoughness: 0.18,
      enamelMetalness: 0.08,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-icebox',
    name: 'Geladeira Caldeira Steampunk',
    description: 'Geladeira vitoriana duplex de 1.74 m em cobre polido com cantoneiras rebitadas de latão, manômetro na porta, condensador lateral com válvula rubi e engrenagens.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-steampunk-icebox',
    parameters: {
      widthMeters: 0.72,
      heightMeters: 1.74,
      depthMeters: 0.68,
      layout: 'duplex',
      wallThicknessMeters: 0.04,
      freezerRatio: 0.28,
      shelfCount: 3,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: false,
      enamelMaterial: 'metal-painted',
      enamelColor: '#9c522d',
      interiorColor: '#d9ccb2',
      sealColor: '#2c2724',
      metalMaterial: 'metal-steel',
      metalColor: '#b58d3d',
      enamelRoughness: 0.34,
      enamelMetalness: 0.85,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.05,
    },
  },
  {
    id: 'french-door-inox',
    name: 'French Door Inox com Dispenser',
    description: 'Geladeira French Door premium 0.90 × 0.74 × 1.88 m com duas portas superiores, dispenser na folha esquerda, gavetão inferior de freezer e prateleiras nas portas.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-french-door-inox',
    parameters: {
      widthMeters: 0.9,
      heightMeters: 1.88,
      depthMeters: 0.74,
      layout: 'french-door',
      cornerStyle: 'modern',
      wallThicknessMeters: 0.045,
      freezerRatio: 0.3,
      shelfCount: 4,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: true,
      hasDoorBins: true,
      enamelMaterial: 'metal-steel',
      enamelColor: '#bcc5ce',
      interiorColor: '#eef4f8',
      sealColor: '#3e454e',
      metalMaterial: 'metal-chrome',
      metalColor: '#d9dfe6',
      enamelRoughness: 0.22,
      enamelMetalness: 0.88,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'retro-smeg-cream',
    name: 'Bottom Freezer Retrô Creme',
    description: 'Geladeira estilo anos 50 (0.68 × 0.68 × 1.78 m) com cantos arredondados em porcelana creme, freezer gavetão inferior e puxadores cromados curvados.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'fridge-retro-smeg-cream',
    parameters: {
      widthMeters: 0.68,
      heightMeters: 1.78,
      depthMeters: 0.68,
      layout: 'bottom-freezer',
      cornerStyle: 'retro-rounded',
      wallThicknessMeters: 0.042,
      freezerRatio: 0.29,
      shelfCount: 3,
      doorAngleDegrees: 0,
      handleStyle: 'bar',
      hasDispenser: false,
      hasDoorBins: true,
      enamelMaterial: 'ceramic-glazed',
      enamelColor: '#ede4ce',
      interiorColor: '#f4f7f9',
      sealColor: '#c8d0d8',
      metalMaterial: 'metal-chrome',
      metalColor: '#e4e9ef',
      enamelRoughness: 0.16,
      enamelMetalness: 0.06,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.03,
      colorVariation: 0.02,
    },
  },
];

export function createDefaultRefrigeratorRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<RefrigeratorParameters> {
  const showcase =
    REFRIGERATOR_PRESETS.find((p) => p.id === 'duplex-stainless') ?? REFRIGERATOR_PRESETS[0];
  const parameters: RefrigeratorParameters = showcase
    ? ({ ...REFRIGERATOR_DEFAULT_PARAMETERS, ...showcase.parameters } as RefrigeratorParameters)
    : { ...REFRIGERATOR_DEFAULT_PARAMETERS };

  return createCanonicalDefaultRecipe({
    generatorId: REFRIGERATOR_GENERATOR_ID,
    generatorVersion: REFRIGERATOR_GENERATOR_VERSION,
    seed,
    designStyle: showcase?.designStyle ?? 'neutral',
    artisticStyle: showcase?.artisticStyle ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'duplex-stainless',
    parameters,
  });
}
