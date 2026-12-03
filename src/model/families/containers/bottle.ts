import { createCanonicalDefaultRecipe } from '../../assets/recipe-factory';
import type { DesignStyleId } from '../../design-styles/contract';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  Diagnostic,
  ParameterRecord,
  SurfaceFinish,
} from '../../assets/contract';
import type { ParameterChoice, ParameterDefinition } from '../../assets/parameter-schema';

export const BOTTLE_GENERATOR_ID = 'containers.bottle';
export const BOTTLE_GENERATOR_VERSION = 1;
const DEFAULT_BOTTLE_SEED = 'propcraft-alpha-01';

export type BottleProfile = 'cylindrical' | 'rounded' | 'flask' | 'wine' | 'jug';
export type BottleMaterialKind = 'glass' | 'plastic' | 'ceramic';
export type BottleCapStyle = 'none' | 'screw' | 'cork' | 'crown' | 'stopper';
export type BottleLabelStyle =
  | 'classic-vintage'
  | 'minimal-modern'
  | 'apothecary-potion'
  | 'craft-band';

export interface BottleParameters extends ParameterRecord {
  readonly heightMeters: number;
  readonly bodyRadiusMeters: number;
  readonly neckRadiusMeters: number;
  readonly neckHeightRatio: number;
  readonly wallThicknessMeters: number;
  readonly profile: BottleProfile;
  readonly material: BottleMaterialKind;
  readonly capStyle: BottleCapStyle;
  readonly fillRatio: number;
  readonly hasLabel: boolean;
  readonly labelStyle: BottleLabelStyle;
  readonly bodyColor: string;
  readonly glassOpacity: number;
  readonly liquidColor: string;
  readonly liquidGlow: number;
  readonly capColor: string;
  readonly labelColor: string;
  readonly bodyRoughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
}

const PROFILE_CHOICES: readonly ParameterChoice[] = [
  { value: 'cylindrical', label: 'Cylindrical (Standard)', weight: 3 },
  { value: 'rounded', label: 'Rounded (Organic / PET)', weight: 2 },
  { value: 'flask', label: 'Flask (Alchemy / Potion)', weight: 2 },
  { value: 'wine', label: 'Wine (Bordeaux)', weight: 2 },
  { value: 'jug', label: 'Jug (Amphora / Handle)', weight: 1 },
];

const MATERIAL_CHOICES: readonly ParameterChoice[] = [
  { value: 'glass', label: 'Glass (Translucent)', weight: 4 },
  { value: 'plastic', label: 'Plastic (Molded PET)', weight: 2 },
  { value: 'ceramic', label: 'Ceramic (Stoneware / Porcelain)', weight: 2 },
];

const CAP_STYLE_CHOICES: readonly ParameterChoice[] = [
  { value: 'none', label: 'None (Open Mouth)', weight: 1 },
  { value: 'screw', label: 'Screw Cap', weight: 3 },
  { value: 'cork', label: 'Natural Cork', weight: 3 },
  { value: 'crown', label: 'Crown Metal Cap', weight: 2 },
  { value: 'stopper', label: 'Crystal Stopper', weight: 1 },
];

const LABEL_STYLE_CHOICES: readonly ParameterChoice[] = [
  { value: 'classic-vintage', label: 'Classic Vintage Crest', weight: 3 },
  { value: 'minimal-modern', label: 'Minimalist Modern', weight: 3 },
  { value: 'apothecary-potion', label: 'Apothecary Potion Seal', weight: 2 },
  { value: 'craft-band', label: 'Craft Brewery Band', weight: 2 },
];

const FINISH_CHOICES: readonly ParameterChoice[] = [
  { value: 'matte', label: 'Matte', weight: 1 },
  { value: 'satin', label: 'Satin', weight: 2 },
  { value: 'gloss', label: 'Glossy', weight: 4 },
  { value: 'raw', label: 'Raw', weight: 1 },
];

const BOTTLE_BODY_PALETTE: readonly string[] = [
  '#d7e6e2',
  '#4b8a6b',
  '#234a31',
  '#8d4816',
  '#d4e8f4',
  '#e7f2f8',
  '#b9784c',
  '#eae6de',
  '#3e5c78',
];

const BOTTLE_LIQUID_PALETTE: readonly string[] = [
  '#e02446',
  '#2288ff',
  '#5c0e21',
  '#d99622',
  '#b55e18',
  '#2db870',
  '#8c3be0',
  '#c89b3c',
];

const BOTTLE_CAP_PALETTE: readonly string[] = [
  '#b9935a',
  '#b98956',
  '#1e6ec4',
  '#cfa144',
  '#dcecf5',
  '#373e47',
  '#8d342d',
];

const BOTTLE_LABEL_PALETTE: readonly string[] = [
  '#f1e7d2',
  '#eef6fc',
  '#ecd9b2',
  '#f4ecdc',
  '#e6d6b5',
  '#f7f4ee',
];

export const BOTTLE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Total Height',
    description: 'Overall vertical bottle height including cap when fitted.',
    group: 'dimensions',
    min: 0.08,
    max: 0.55,
    step: 0.005,
    unit: 'm',
    defaultValue: 0.28,
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.dimensions',
  },
  {
    key: 'bodyRadiusMeters',
    type: 'float',
    label: 'Body Radius',
    description: 'Maximum outer radius of the bottle body.',
    group: 'dimensions',
    min: 0.015,
    max: 0.12,
    step: 0.001,
    unit: 'm',
    defaultValue: 0.045,
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.dimensions',
  },
  {
    key: 'neckRadiusMeters',
    type: 'float',
    label: 'Neck Radius',
    description: 'Outer radius of the bottle neck and mouth opening.',
    group: 'dimensions',
    min: 0.005,
    max: 0.04,
    step: 0.001,
    unit: 'm',
    defaultValue: 0.012,
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.dimensions',
  },
  {
    key: 'neckHeightRatio',
    type: 'float',
    label: 'Neck Height Ratio',
    description: 'Fraction of vessel height occupied by the neck above the shoulder.',
    group: 'dimensions',
    min: 0.1,
    max: 0.35,
    step: 0.01,
    unit: 'ratio',
    defaultValue: 0.2,
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.dimensions',
  },
  {
    key: 'wallThicknessMeters',
    type: 'float',
    label: 'Wall Thickness',
    description: 'Physical thickness between outer wall and real hollow interior.',
    group: 'dimensions',
    min: 0.001,
    max: 0.008,
    step: 0.0005,
    unit: 'm',
    defaultValue: 0.0025,
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.dimensions',
  },
  {
    key: 'profile',
    type: 'enum',
    label: 'Silhouette Profile',
    description: 'Body and shoulder curve profile of the bottle.',
    group: 'geometry',
    choices: PROFILE_CHOICES,
    defaultValue: 'cylindrical',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'bottle.profile',
  },
  {
    key: 'material',
    type: 'enum',
    label: 'Vessel Material',
    description: 'Primary material class controlling optical translucency and finish.',
    group: 'structure',
    choices: MATERIAL_CHOICES,
    defaultValue: 'glass',
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'bottle.material',
  },
  {
    key: 'capStyle',
    type: 'enum',
    label: 'Cap / Closure',
    description: 'Top closure style seated on or inside the bottle mouth.',
    group: 'structure',
    choices: CAP_STYLE_CHOICES,
    defaultValue: 'screw',
    affects: 'both',
    randomPolicy: 'weighted',
    subSeedComponent: 'bottle.cap',
  },
  {
    key: 'fillRatio',
    type: 'float',
    label: 'Liquid Fill',
    description: 'Internal liquid fill level (omitted when opaque and capped, preserved in recipe).',
    group: 'modules',
    min: 0,
    max: 0.9,
    step: 0.05,
    unit: 'ratio',
    defaultValue: 0,
    affects: 'geometry',
    randomPolicy: 'uniform',
    subSeedComponent: 'bottle.fill',
  },
  {
    key: 'hasLabel',
    type: 'bool',
    label: 'Wrap-Around Label',
    description: 'Adds a generic brand-free wrap-around label band onto the bottle body.',
    group: 'details',
    defaultValue: true,
    trueWeight: 0.65,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'bottle.label',
  },
  {
    key: 'labelStyle',
    type: 'enum',
    label: 'Label Design',
    description: 'Procedural graphic motif printed on the wrap-around label.',
    group: 'details',
    choices: LABEL_STYLE_CHOICES,
    defaultValue: 'classic-vintage',
    visibleWhen: (params) => params['hasLabel'] === true,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bottle.label',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Vessel Tint / Color',
    description: 'Base color or optical tint of the bottle body.',
    group: 'materials',
    palette: BOTTLE_BODY_PALETTE,
    defaultValue: '#4f8a6e',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'bottle.bodyColor',
  },
  {
    key: 'glassOpacity',
    type: 'float',
    label: 'Glass Opacity',
    description: 'Translucency level for glass vessels (lower is clearer crystal).',
    group: 'materials',
    min: 0.22,
    max: 0.78,
    step: 0.02,
    unit: 'ratio',
    defaultValue: 0.42,
    visibleWhen: (params) => params['material'] === 'glass',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.bodyColor',
  },
  {
    key: 'liquidColor',
    type: 'color',
    label: 'Liquid Color',
    description: 'Color of the internal liquid volume.',
    group: 'materials',
    palette: BOTTLE_LIQUID_PALETTE,
    defaultValue: '#c62f3b',
    visibleWhen: (params) => Number(params['fillRatio'] ?? 0) > 0.005,
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'bottle.fillColor',
  },
  {
    key: 'liquidGlow',
    type: 'float',
    label: 'Liquid Luminance',
    description: 'Self-illumination glow for alchemy potions and elixirs.',
    group: 'appearance',
    min: 0,
    max: 0.85,
    step: 0.05,
    unit: 'ratio',
    defaultValue: 0,
    visibleWhen: (params) => Number(params['fillRatio'] ?? 0) > 0.005,
    affects: 'material',
    randomPolicy: 'fixed',
    subSeedComponent: 'bottle.fillColor',
  },
  {
    key: 'capColor',
    type: 'color',
    label: 'Cap Color',
    description: 'Color or finish tint of the cap, cork, crown, or stopper.',
    group: 'materials',
    palette: BOTTLE_CAP_PALETTE,
    defaultValue: '#c69a63',
    visibleWhen: (params) => params['capStyle'] !== 'none',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'bottle.capColor',
  },
  {
    key: 'labelColor',
    type: 'color',
    label: 'Label Paper Color',
    description: 'Paper or band background color of the wrap-around label.',
    group: 'materials',
    palette: BOTTLE_LABEL_PALETTE,
    defaultValue: '#efe6d4',
    visibleWhen: (params) => params['hasLabel'] === true,
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'bottle.labelColor',
  },
  {
    key: 'bodyRoughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Micro-roughness of the bottle shell (low for smooth glass, higher for stoneware).',
    group: 'appearance',
    min: 0.04,
    max: 0.92,
    step: 0.02,
    unit: 'ratio',
    defaultValue: 0.1,
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.appearance',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural surface grain scale for ceramic, cork, and plastic.',
    group: 'appearance',
    min: 0.5,
    max: 3,
    step: 0.1,
    unit: 'ratio',
    defaultValue: 1.1,
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.appearance',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Global clearcoat / sheen bias for the vessel.',
    group: 'appearance',
    choices: FINISH_CHOICES,
    defaultValue: 'gloss',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'bottle.appearance',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Surface Wear',
    description: 'Subtle scuffs and patina on ceramic, plastic, and metal closures.',
    group: 'wear',
    min: 0,
    max: 0.65,
    step: 0.05,
    unit: 'ratio',
    defaultValue: 0.04,
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'bottle.wear',
  },
];

export const BOTTLE_DEFAULT_PARAMETERS: BottleParameters = {
  heightMeters: 0.28,
  bodyRadiusMeters: 0.045,
  neckRadiusMeters: 0.012,
  neckHeightRatio: 0.2,
  wallThicknessMeters: 0.0025,
  profile: 'cylindrical',
  material: 'glass',
  capStyle: 'screw',
  fillRatio: 0,
  hasLabel: true,
  labelStyle: 'classic-vintage',
  bodyColor: '#4f8a6e',
  glassOpacity: 0.42,
  liquidColor: '#c62f3b',
  liquidGlow: 0,
  capColor: '#c69a63',
  labelColor: '#efe6d4',
  bodyRoughness: 0.1,
  textureScale: 1.1,
  finish: 'gloss',
  wearRatio: 0.04,
};

export function mergeBottleParameters(
  overrides: Partial<BottleParameters>,
): BottleParameters {
  return {
    heightMeters: overrides.heightMeters ?? BOTTLE_DEFAULT_PARAMETERS.heightMeters,
    bodyRadiusMeters: overrides.bodyRadiusMeters ?? BOTTLE_DEFAULT_PARAMETERS.bodyRadiusMeters,
    neckRadiusMeters: overrides.neckRadiusMeters ?? BOTTLE_DEFAULT_PARAMETERS.neckRadiusMeters,
    neckHeightRatio: overrides.neckHeightRatio ?? BOTTLE_DEFAULT_PARAMETERS.neckHeightRatio,
    wallThicknessMeters:
      overrides.wallThicknessMeters ?? BOTTLE_DEFAULT_PARAMETERS.wallThicknessMeters,
    profile: overrides.profile ?? BOTTLE_DEFAULT_PARAMETERS.profile,
    material: overrides.material ?? BOTTLE_DEFAULT_PARAMETERS.material,
    capStyle: overrides.capStyle ?? BOTTLE_DEFAULT_PARAMETERS.capStyle,
    fillRatio: overrides.fillRatio ?? BOTTLE_DEFAULT_PARAMETERS.fillRatio,
    hasLabel: overrides.hasLabel ?? BOTTLE_DEFAULT_PARAMETERS.hasLabel,
    labelStyle: overrides.labelStyle ?? BOTTLE_DEFAULT_PARAMETERS.labelStyle,
    bodyColor: overrides.bodyColor ?? BOTTLE_DEFAULT_PARAMETERS.bodyColor,
    glassOpacity: overrides.glassOpacity ?? BOTTLE_DEFAULT_PARAMETERS.glassOpacity,
    liquidColor: overrides.liquidColor ?? BOTTLE_DEFAULT_PARAMETERS.liquidColor,
    liquidGlow: overrides.liquidGlow ?? BOTTLE_DEFAULT_PARAMETERS.liquidGlow,
    capColor: overrides.capColor ?? BOTTLE_DEFAULT_PARAMETERS.capColor,
    labelColor: overrides.labelColor ?? BOTTLE_DEFAULT_PARAMETERS.labelColor,
    bodyRoughness: overrides.bodyRoughness ?? BOTTLE_DEFAULT_PARAMETERS.bodyRoughness,
    textureScale: overrides.textureScale ?? BOTTLE_DEFAULT_PARAMETERS.textureScale,
    finish: overrides.finish ?? BOTTLE_DEFAULT_PARAMETERS.finish,
    wearRatio: overrides.wearRatio ?? BOTTLE_DEFAULT_PARAMETERS.wearRatio,
  };
}

export function computeBottleCapProtrusionMeters(
  heightMeters: number,
  capStyle: BottleCapStyle,
): number {
  if (capStyle === 'none') return 0;
  if (capStyle === 'crown') {
    return Math.max(0.005, Math.min(0.011, heightMeters * 0.032));
  }
  if (capStyle === 'screw') {
    return Math.max(0.008, Math.min(0.022, heightMeters * 0.055));
  }
  if (capStyle === 'cork') {
    return Math.max(0.011, Math.min(0.03, heightMeters * 0.075));
  }
  // Crystal stopper finial
  return Math.max(0.016, Math.min(0.048, heightMeters * 0.13));
}

export function isBottleFillVisible(
  material: BottleMaterialKind,
  capStyle: BottleCapStyle,
  fillRatio: number,
): boolean {
  if (fillRatio <= 0.005) return false;
  return material === 'glass' || capStyle === 'none';
}

export function validateBottleSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  const heightMeters = Number(parameters['heightMeters'] ?? BOTTLE_DEFAULT_PARAMETERS.heightMeters);
  const bodyRadiusMeters = Number(
    parameters['bodyRadiusMeters'] ?? BOTTLE_DEFAULT_PARAMETERS.bodyRadiusMeters,
  );
  const neckRadiusMeters = Number(
    parameters['neckRadiusMeters'] ?? BOTTLE_DEFAULT_PARAMETERS.neckRadiusMeters,
  );
  const wallThicknessMeters = Number(
    parameters['wallThicknessMeters'] ?? BOTTLE_DEFAULT_PARAMETERS.wallThicknessMeters,
  );
  const material = String(
    parameters['material'] ?? BOTTLE_DEFAULT_PARAMETERS.material,
  ) as BottleMaterialKind;
  const capStyle = String(
    parameters['capStyle'] ?? BOTTLE_DEFAULT_PARAMETERS.capStyle,
  ) as BottleCapStyle;
  const fillRatio = Number(parameters['fillRatio'] ?? BOTTLE_DEFAULT_PARAMETERS.fillRatio);

  if (neckRadiusMeters >= bodyRadiusMeters * 0.75) {
    diagnostics.push({
      severity: 'error',
      code: 'BOTTLE_NECK_TOO_WIDE',
      path: 'parameters.neckRadiusMeters',
      relatedPaths: ['parameters.bodyRadiusMeters'],
      message: `O gargalo (${(neckRadiusMeters * 1000).toFixed(1)} mm) ficou largo demais em relação ao corpo da garrafa (máximo: ${(bodyRadiusMeters * 750).toFixed(1)} mm).`,
      hint: 'Diminua o Raio do Gargalo (Neck Radius) ou aumente o Raio do Corpo (Body Radius).',
    });
  }

  if (wallThicknessMeters >= neckRadiusMeters * 0.5) {
    diagnostics.push({
      severity: 'error',
      code: 'BOTTLE_WALL_TOO_THICK',
      path: 'parameters.wallThicknessMeters',
      relatedPaths: ['parameters.neckRadiusMeters'],
      message: `A espessura da parede (${(wallThicknessMeters * 1000).toFixed(1)} mm) fechou completamente a passagem interna do gargalo (máximo: ${(neckRadiusMeters * 500).toFixed(1)} mm).`,
      hint: 'Reduza a Espessura da Parede (Wall Thickness) ou alargue o Gargalo (Neck Radius).',
    });
  }

  if (bodyRadiusMeters >= heightMeters * 0.48) {
    diagnostics.push({
      severity: 'error',
      code: 'BOTTLE_TOO_WIDE_FOR_HEIGHT',
      path: 'parameters.bodyRadiusMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: `O corpo da garrafa (${(bodyRadiusMeters * 100).toFixed(1)} cm de raio) está largo demais para a altura total (${(heightMeters * 100).toFixed(1)} cm).`,
      hint: 'Aumente a Altura da Garrafa (Height) ou diminua o Raio do Corpo (Body Radius).',
    });
  }

  const capProtrusion = computeBottleCapProtrusionMeters(heightMeters, capStyle);
  const vesselHeight = heightMeters - capProtrusion;
  if (vesselHeight < 0.055) {
    diagnostics.push({
      severity: 'error',
      code: 'BOTTLE_VESSEL_TOO_SHORT',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.capStyle'],
      message: `Com a tampa atual, o corpo útil da garrafa ficou curto demais (${(vesselHeight * 100).toFixed(1)} cm) para formar ombro e gargalo.`,
      hint: 'Aumente a Altura Total (Height) ou escolha uma tampa menor/sem tampa.',
    });
  }

  if (fillRatio > 0.005 && material !== 'glass' && capStyle !== 'none') {
    diagnostics.push({
      severity: 'info',
      code: 'BOTTLE_FILL_HIDDEN_BY_OPAQUE_CAP',
      path: 'parameters.fillRatio',
      relatedPaths: ['parameters.material', 'parameters.capStyle'],
      message:
        'O líquido interno foi ocultado automaticamente porque a garrafa é opaca e está tampada (economizando triângulos sem perder o valor de preenchimento).',
    });
  }

  return diagnostics;
}

export interface BottlePresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<BottleParameters>;
}

export const BOTTLE_PRESETS: readonly BottlePresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Garrafa cilíndrica neutra de vidro transparente sem tampa, líquido ou rótulo — ponto de partida limpo para personalização.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-base-neutral',
    parameters: {
      heightMeters: 0.28,
      bodyRadiusMeters: 0.044,
      neckRadiusMeters: 0.013,
      neckHeightRatio: 0.2,
      wallThicknessMeters: 0.0025,
      profile: 'cylindrical',
      material: 'glass',
      capStyle: 'none',
      fillRatio: 0,
      hasLabel: false,
      bodyColor: '#8baeb2',
      glassOpacity: 0.46,
      bodyRoughness: 0.08,
      finish: 'gloss',
      wearRatio: 0,
    },
  },
  {
    id: 'classic-glass-bottle',
    name: 'Vidro Clássico',
    description:
      'Garrafa padrão de 28 cm em vidro verde-esmeralda translúcido, tampa rosqueada metálica e rótulo vintage.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-glass-01',
    parameters: {
      heightMeters: 0.28,
      bodyRadiusMeters: 0.045,
      neckRadiusMeters: 0.012,
      neckHeightRatio: 0.2,
      wallThicknessMeters: 0.0025,
      profile: 'cylindrical',
      material: 'glass',
      capStyle: 'screw',
      fillRatio: 0.65,
      hasLabel: true,
      labelStyle: 'classic-vintage',
      bodyColor: '#4b8a6b',
      glassOpacity: 0.44,
      liquidColor: '#c89b3c',
      liquidGlow: 0,
      capColor: '#b9935a',
      labelColor: '#f1e7d2',
      bodyRoughness: 0.08,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'mineral-water-pet',
    name: 'Plástico PET',
    description:
      'Garrafa de água mineral de 22 cm em plástico moldado de perfil arredondado com tampa rosqueada azul.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-pet-02',
    parameters: {
      heightMeters: 0.22,
      bodyRadiusMeters: 0.036,
      neckRadiusMeters: 0.013,
      neckHeightRatio: 0.16,
      wallThicknessMeters: 0.0015,
      profile: 'rounded',
      material: 'plastic',
      capStyle: 'screw',
      fillRatio: 0.75,
      hasLabel: true,
      labelStyle: 'minimal-modern',
      bodyColor: '#d4e8f4',
      capColor: '#1e6ec4',
      labelColor: '#eef6fc',
      bodyRoughness: 0.2,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'health-potion-flask',
    name: 'Poção de Vida',
    description:
      'Frasco alquímico bojudinho de 16 cm em vidro cristalino, rolha de cortiça, rótulo apotecário e elixir rubi luminoso.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'bottle-potion-03',
    parameters: {
      heightMeters: 0.16,
      bodyRadiusMeters: 0.044,
      neckRadiusMeters: 0.011,
      neckHeightRatio: 0.24,
      wallThicknessMeters: 0.0025,
      profile: 'flask',
      material: 'glass',
      capStyle: 'cork',
      fillRatio: 0.7,
      hasLabel: true,
      labelStyle: 'apothecary-potion',
      bodyColor: '#b7d4dc',
      glassOpacity: 0.28,
      liquidColor: '#b80d28',
      liquidGlow: 0.24,
      capColor: '#b98956',
      labelColor: '#ecd9b2',
      bodyRoughness: 0.07,
      finish: 'gloss',
      wearRatio: 0.08,
    },
  },
  {
    id: 'mana-elixir-flask',
    name: 'Elixir de Mana',
    description:
      'Frasco de alquimia arcano com líquido safira fosforescente, rolha selada e selo alquímico estilizado.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'bottle-mana-04',
    parameters: {
      heightMeters: 0.18,
      bodyRadiusMeters: 0.046,
      neckRadiusMeters: 0.012,
      neckHeightRatio: 0.26,
      wallThicknessMeters: 0.0025,
      profile: 'flask',
      material: 'glass',
      capStyle: 'cork',
      fillRatio: 0.75,
      hasLabel: true,
      labelStyle: 'apothecary-potion',
      bodyColor: '#b5d2e8',
      glassOpacity: 0.28,
      liquidColor: '#1258e0',
      liquidGlow: 0.28,
      capColor: '#a47544',
      labelColor: '#e6d8be',
      bodyRoughness: 0.07,
      finish: 'gloss',
      wearRatio: 0.06,
    },
  },
  {
    id: 'bordeaux-red-wine',
    name: 'Vinho Bordeaux',
    description:
      'Garrafa de vinho tinto de 32 cm em vidro verde-oliva escuro, ombros altos, rolha de cortiça e rótulo de vinícola.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-wine-05',
    parameters: {
      heightMeters: 0.32,
      bodyRadiusMeters: 0.04,
      neckRadiusMeters: 0.013,
      neckHeightRatio: 0.28,
      wallThicknessMeters: 0.003,
      profile: 'wine',
      material: 'glass',
      capStyle: 'cork',
      fillRatio: 0.75,
      hasLabel: true,
      labelStyle: 'classic-vintage',
      bodyColor: '#234a31',
      glassOpacity: 0.54,
      liquidColor: '#5c0e21',
      liquidGlow: 0,
      capColor: '#c89e68',
      labelColor: '#f4ecdc',
      bodyRoughness: 0.07,
      finish: 'gloss',
      wearRatio: 0.03,
    },
  },
  {
    id: 'amber-craft-beer',
    name: 'Cerveja Artesanal',
    description:
      'Garrafa long-neck de 24 cm em vidro âmbar, tampinha metálica coroa dourada, cerveja dourada e faixa artesanal.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-beer-06',
    parameters: {
      heightMeters: 0.24,
      bodyRadiusMeters: 0.033,
      neckRadiusMeters: 0.012,
      neckHeightRatio: 0.26,
      wallThicknessMeters: 0.0025,
      profile: 'cylindrical',
      material: 'glass',
      capStyle: 'crown',
      fillRatio: 0.8,
      hasLabel: true,
      labelStyle: 'craft-band',
      bodyColor: '#8d4816',
      glassOpacity: 0.56,
      liquidColor: '#d99622',
      liquidGlow: 0,
      capColor: '#cfa144',
      labelColor: '#e6d6b5',
      bodyRoughness: 0.08,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'crystal-perfume-decanter',
    name: 'Decanter de Cristal',
    description:
      'Decanter de cristal transparente de 21 cm com tampa esférica lapidada, conteúdo âmbar conhaque e rótulo minimalista.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-decanter-07',
    parameters: {
      heightMeters: 0.21,
      bodyRadiusMeters: 0.05,
      neckRadiusMeters: 0.014,
      neckHeightRatio: 0.17,
      wallThicknessMeters: 0.004,
      profile: 'rounded',
      material: 'glass',
      capStyle: 'stopper',
      fillRatio: 0.55,
      hasLabel: true,
      labelStyle: 'minimal-modern',
      bodyColor: '#b2ccd8',
      glassOpacity: 0.34,
      liquidColor: '#9c460e',
      liquidGlow: 0.04,
      capColor: '#a8c6d4',
      labelColor: '#f6f2e8',
      bodyRoughness: 0.05,
      finish: 'gloss',
      wearRatio: 0,
    },
  },
  {
    id: 'artisan-ceramic-jug',
    name: 'Garrafa Cerâmica',
    description:
      'Garrafa artesanal de grés/cerâmica esmaltada de 29 cm com alça lateral modelada e rolha de cortiça natural.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-jug-08',
    parameters: {
      heightMeters: 0.29,
      bodyRadiusMeters: 0.056,
      neckRadiusMeters: 0.016,
      neckHeightRatio: 0.22,
      wallThicknessMeters: 0.0045,
      profile: 'jug',
      material: 'ceramic',
      capStyle: 'cork',
      fillRatio: 0,
      hasLabel: false,
      bodyColor: '#b9784c',
      capColor: '#b88855',
      bodyRoughness: 0.34,
      textureScale: 1.4,
      finish: 'satin',
      wearRatio: 0.14,
    },
  },
  {
    id: 'minimal-porcelain-flask',
    name: 'Porcelana Minimal',
    description:
      'Garrafa de porcelana fosca escandinava de 26 cm, tampa rosqueada grafite e rótulo tipográfico minimalista.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-porcelain-09',
    parameters: {
      heightMeters: 0.26,
      bodyRadiusMeters: 0.04,
      neckRadiusMeters: 0.013,
      neckHeightRatio: 0.18,
      wallThicknessMeters: 0.0035,
      profile: 'cylindrical',
      material: 'ceramic',
      capStyle: 'screw',
      fillRatio: 0,
      hasLabel: true,
      labelStyle: 'minimal-modern',
      bodyColor: '#eae6de',
      capColor: '#373e47',
      labelColor: '#f7f4ee',
      bodyRoughness: 0.28,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'retrofuturist-elixir',
    name: 'Frasco Orbital Retrofuturista',
    description: 'Frasco Space-Age em vidro água translúcido de 23 cm com tampa esférica, rótulo geométrico minimalista e líquido âmbar luminoso.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-retrofuturist-elixir',
    parameters: {
      heightMeters: 0.23,
      bodyRadiusMeters: 0.048,
      neckRadiusMeters: 0.013,
      neckHeightRatio: 0.22,
      wallThicknessMeters: 0.003,
      profile: 'flask',
      material: 'glass',
      capStyle: 'stopper',
      fillRatio: 0.65,
      hasLabel: true,
      labelStyle: 'minimal-modern',
      bodyColor: '#88c2bd',
      glassOpacity: 0.36,
      liquidColor: '#ca4b16',
      liquidGlow: 0.25,
      capColor: '#ccd3da',
      labelColor: '#e6dac4',
      bodyRoughness: 0.08,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0,
    },
  },
  {
    id: 'steampunk-alembic',
    name: 'Frasco Alquímico Steampunk',
    description: 'Frasco alquímico de 24 cm em vidro âmbar translúcido com elixir luminoso, colares de latão, tubo condensador lateral de cobre e rótulo boticário.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'bottle-steampunk-alembic',
    parameters: {
      heightMeters: 0.24,
      bodyRadiusMeters: 0.052,
      neckRadiusMeters: 0.014,
      neckHeightRatio: 0.22,
      wallThicknessMeters: 0.003,
      profile: 'flask',
      material: 'glass',
      capStyle: 'stopper',
      fillRatio: 0.65,
      hasLabel: true,
      labelStyle: 'apothecary-potion',
      bodyColor: '#9c7848',
      glassOpacity: 0.42,
      liquidColor: '#d96b1f',
      liquidGlow: 0.32,
      capColor: '#b58d3d',
      labelColor: '#d9ccb2',
      bodyRoughness: 0.1,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.08,
    },
  },
];

export function createDefaultBottleRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_BOTTLE_SEED,
): AssetRecipe<BottleParameters> {
  const firstPreset = BOTTLE_PRESETS[0];
  return createCanonicalDefaultRecipe({
    generatorId: BOTTLE_GENERATOR_ID,
    generatorVersion: BOTTLE_GENERATOR_VERSION,
    seed,
    designStyle: firstPreset?.designStyle ?? 'neutral',
    artisticStyle: firstPreset?.artisticStyle ?? 'realistic-pbr',
    lod,
    presetId: firstPreset?.id ?? 'base-neutral',
    parameters: mergeBottleParameters(firstPreset?.parameters ?? {}),
  });
}
