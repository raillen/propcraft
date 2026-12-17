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

export const MOUSE_GENERATOR_ID = 'electronics.mouse';
export const MOUSE_GENERATOR_VERSION = 1;

export type MouseStyle =
  | 'ergonomic'
  | 'gaming-sculpted'
  | 'ambidextrous'
  | 'retro-beige'
  | 'vertical-ergo';
export type MouseConnectionMode = 'wireless' | 'wired';

export const MOUSE_MIN_VERTICAL_HEIGHT_METERS = 0.062;
export const MOUSE_MAX_HORIZONTAL_HEIGHT_METERS = 0.054;
export const MOUSE_MIN_LENGTH_TO_WIDTH_RATIO = 1.15;

export interface MouseParameters extends ParameterRecord {
  readonly mouseStyle: MouseStyle;
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly lengthMeters: number;
  readonly connectionMode: MouseConnectionMode;
  readonly hasScrollWheel: boolean;
  readonly hasSideButtons: boolean;
  readonly isLit: boolean;
  readonly hasChargingDock: boolean;
  readonly hasHoneycombShell: boolean;
  readonly shellMaterial: MaterialPresetId;
  readonly shellColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly wheelMaterial: MaterialPresetId;
  readonly wheelColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const SHELL_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Matte Soft-Touch ABS', weight: 3.4 },
  { value: 'metal-iron', label: 'Magnesium / Dark Alloy', weight: 1.8 },
  { value: 'metal-painted', label: 'Glossy Enamel Shell', weight: 1.6 },
  { value: 'wood-dark', label: 'Sculpted Walnut Veneer', weight: 0.6 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Textured Rubberized Grip', weight: 3.0 },
  { value: 'metal-iron', label: 'Anodized Trim / Plates', weight: 2.0 },
  { value: 'metal-chrome', label: 'Chrome Accent Plates', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass Hardware', weight: 1.2 },
] as const;

const WHEEL_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Machined Steel Wheel', weight: 2.8 },
  { value: 'metal-chrome', label: 'Polished Chrome Wheel', weight: 1.8 },
  { value: 'plastic-molded', label: 'Rubberized Tactile Wheel', weight: 2.4 },
  { value: 'fantasy-ornate', label: 'Knurled Brass Wheel', weight: 1.2 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 2.8 },
  { value: 'satin', label: 'Satin', weight: 2.8 },
  { value: 'gloss', label: 'Gloss', weight: 1.4 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const MOUSE_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'mouseStyle',
    type: 'enum',
    label: 'Mouse Architecture',
    description:
      'Shell silhouette: contoured right-handed ergonomic wing, sculpted gaming trigger hull, symmetrical ambidextrous pebble, chunky 90s 3-button ball mouse, or upright 58° vertical grip.',
    defaultValue: 'ergonomic',
    choices: [
      { value: 'ergonomic', label: 'Ergonomic Contoured', weight: 2.8 },
      { value: 'gaming-sculpted', label: 'Gaming Sculpted', weight: 2.6 },
      { value: 'ambidextrous', label: 'Minimalist Ambidextrous', weight: 2.2 },
      { value: 'retro-beige', label: 'Retro 90s Ball Mouse', weight: 1.6 },
      { value: 'vertical-ergo', label: 'Vertical Ergonomic (58°)', weight: 1.5 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Body Width',
    description: 'Left-to-right width including ergonomic thumb skirt when present.',
    unit: 'm',
    min: 0.054,
    max: 0.095,
    step: 0.002,
    defaultValue: 0.068,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['mouseStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Crown Height',
    description: 'Apex height from PTFE desk skates (Y = 0) to highest palm crest.',
    unit: 'm',
    min: 0.028,
    max: 0.088,
    step: 0.002,
    defaultValue: 0.04,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['mouseStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'lengthMeters',
    type: 'float',
    label: 'Body Length',
    description: 'Heel-to-front-button length along Z.',
    unit: 'm',
    min: 0.095,
    max: 0.145,
    step: 0.002,
    defaultValue: 0.118,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['mouseStyle', 'widthMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'connectionMode',
    type: 'enum',
    label: 'Connection Mode',
    description: 'Wireless with rear USB-C / receiver slot or wired with front strain relief and braided cable.',
    defaultValue: 'wireless',
    choices: [
      { value: 'wireless', label: 'Wireless', weight: 2.6 },
      { value: 'wired', label: 'Wired Braided Cord', weight: 2.2 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasScrollWheel',
    type: 'bool',
    label: 'Knurled Scroll Wheel',
    description: 'Adds a grooved scroll wheel recessed between primary click buttons.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasSideButtons',
    type: 'bool',
    label: 'Side Thumb Buttons',
    description: 'Adds forward/back thumb navigation buttons on the left flank.',
    defaultValue: true,
    trueWeight: 0.72,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['mouseStyle'] !== 'retro-beige',
    dependencies: ['mouseStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isLit',
    type: 'bool',
    label: 'DPI / Accent Lighting',
    description: 'Illuminates the DPI status LED, wheel rim, or heel underglow bar.',
    defaultValue: true,
    trueWeight: 0.72,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['mouseStyle'] !== 'retro-beige',
    dependencies: ['mouseStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasChargingDock',
    type: 'bool',
    label: 'Magnetic Charging Dock',
    description: 'Mounts the wireless mouse atop an angled magnetic pogo-pin desktop charging dock grounded at Y = 0.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['connectionMode'] === 'wireless' && p['mouseStyle'] !== 'retro-beige',
    dependencies: ['connectionMode', 'mouseStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasHoneycombShell',
    type: 'bool',
    label: 'Ultralight Honeycomb Cage',
    description: 'Replaces the solid rear palm cover with perforated ultralight magnesium exoskeleton ribs over an inner core.',
    defaultValue: false,
    trueWeight: 0.3,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['mouseStyle'] !== 'retro-beige',
    dependencies: ['mouseStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'shellMaterial',
    type: 'material',
    label: 'Upper Shell Material',
    description: 'Primary material for the top palm shell and click paddles.',
    defaultValue: 'plastic-molded',
    choices: SHELL_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'shellColor',
    type: 'color',
    label: 'Upper Shell Color',
    description: 'Primary upper body color.',
    defaultValue: '#262b33',
    palette: ['#262b33', '#e8ebef', '#d8ceb8', '#1a2029', '#b93f27', '#2c665c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Grip & Skirt Material',
    description: 'Material for thumb grip wings, side buttons, and lower skirt.',
    defaultValue: 'plastic-molded',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Grip & Skirt Color',
    description: 'Secondary color for grips, lower plinth, and side buttons.',
    defaultValue: '#16191e',
    palette: ['#16191e', '#4b5563', '#8c8371', '#1c7c6c', '#c59842', '#b93f27'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'wheelMaterial',
    type: 'material',
    label: 'Scroll Wheel & Trim Material',
    description: 'Material for the scroll wheel hub and metallic highlights.',
    defaultValue: 'metal-steel',
    choices: WHEEL_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'wheelColor',
    type: 'color',
    label: 'Wheel & Trim Color',
    description: 'Finish color for scroll wheel and trim collar.',
    defaultValue: '#b8c0ca',
    palette: ['#b8c0ca', '#242932', '#c89b44', '#dce2e8', '#1d7a6c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'appearance',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Shell tactile roughness.',
    unit: 'ratio',
    min: 0.14,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.36,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural surface grain scale.',
    unit: 'x',
    min: 0.5,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Specular coat finish.',
    defaultValue: 'satin',
    choices: FINISH_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Wear & Polish',
    description: 'Wear polish on click paddles and side grips.',
    unit: 'ratio',
    min: 0.0,
    max: 1.0,
    step: 0.02,
    defaultValue: 0.04,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Deterministic micro-tint variation.',
    unit: 'ratio',
    min: 0.0,
    max: 0.3,
    step: 0.01,
    defaultValue: 0.03,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
];

export const MOUSE_DEFAULT_PARAMETERS: MouseParameters = {
  mouseStyle: 'ergonomic',
  widthMeters: 0.068,
  heightMeters: 0.04,
  lengthMeters: 0.118,
  connectionMode: 'wireless',
  hasScrollWheel: true,
  hasSideButtons: true,
  isLit: true,
  hasChargingDock: false,
  hasHoneycombShell: false,
  shellMaterial: 'plastic-molded',
  shellColor: '#262b33',
  accentMaterial: 'plastic-molded',
  accentColor: '#16191e',
  wheelMaterial: 'metal-steel',
  wheelColor: '#b8c0ca',
  roughness: 0.36,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.03,
};

export function validateMouseSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const params = {
    ...MOUSE_DEFAULT_PARAMETERS,
    ...(parameters as Partial<MouseParameters>),
  };
  const diagnostics: Diagnostic[] = [];

  if (
    params.mouseStyle === 'vertical-ergo' &&
    params.heightMeters < MOUSE_MIN_VERTICAL_HEIGHT_METERS - 1e-4
  ) {
    diagnostics.push({
      code: 'MOUSE_VERTICAL_NEEDS_HEIGHT',
      severity: 'error',
      message: `O mouse vertical ergonômico exige altura mínima de ${MOUSE_MIN_VERTICAL_HEIGHT_METERS.toFixed(3)} m para acomodar a empunhadura em pé (atual: ${params.heightMeters.toFixed(3)} m).`,
      hint: 'Aumente a altura para pelo menos 0,062 m ou escolha um estilo horizontal.',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.mouseStyle', 'parameters.heightMeters'],
    });
  }

  if (
    params.mouseStyle !== 'vertical-ergo' &&
    params.heightMeters > MOUSE_MAX_HORIZONTAL_HEIGHT_METERS + 1e-4
  ) {
    diagnostics.push({
      code: 'MOUSE_STANDARD_TOO_TALL',
      severity: 'error',
      message: `Mouses horizontais ("${params.mouseStyle}") não devem ultrapassar ${MOUSE_MAX_HORIZONTAL_HEIGHT_METERS.toFixed(3)} m de altura (atual: ${params.heightMeters.toFixed(3)} m).`,
      hint: 'Reduza a altura para no máximo 0,054 m ou troque para o estilo Vertical Ergonomic.',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.mouseStyle', 'parameters.heightMeters'],
    });
  }

  if (params.lengthMeters < params.widthMeters * MOUSE_MIN_LENGTH_TO_WIDTH_RATIO - 1e-4) {
    diagnostics.push({
      code: 'MOUSE_PROPORTIONS_INVALID',
      severity: 'error',
      message: `O comprimento do mouse (${params.lengthMeters.toFixed(3)} m) deve superar a largura (${params.widthMeters.toFixed(3)} m) em pelo menos 15% para manter a silhueta alongada.`,
      hint: 'Aumente o comprimento ou reduza a largura.',
      path: 'parameters.lengthMeters',
      relatedPaths: ['parameters.widthMeters', 'parameters.lengthMeters'],
    });
  }

  if (params.mouseStyle === 'retro-beige' && (params.hasSideButtons || params.isLit || params.hasHoneycombShell)) {
    diagnostics.push({
      code: 'MOUSE_RETRO_CONSTRAINTS',
      severity: 'error',
      message: 'O mouse retrô bege clássico de 3 botões não possui botões laterais, iluminação LED nem carcaça perfurada ultralight.',
      hint: 'Desative botões laterais, LED e carcaça honeycomb ou escolha o estilo Ergonômico / Gamer.',
      path: 'parameters.mouseStyle',
      relatedPaths: ['parameters.mouseStyle', 'parameters.hasSideButtons', 'parameters.isLit', 'parameters.hasHoneycombShell'],
    });
  }

  if (params.hasChargingDock && (params.connectionMode === 'wired' || params.mouseStyle === 'retro-beige')) {
    diagnostics.push({
      code: 'MOUSE_WIRED_NO_DOCK',
      severity: 'error',
      message: 'O dock magnético de carregamento requer modo sem fio ("wireless") e não é compatível com cabo fixo ou mouse retrô.',
      hint: 'Altere a conexão para "Wireless" (e evite "Retro 90s Ball Mouse") ou desative o dock magnético.',
      path: 'parameters.hasChargingDock',
      relatedPaths: ['parameters.hasChargingDock', 'parameters.connectionMode', 'parameters.mouseStyle'],
    });
  }

  return diagnostics;
}

export interface MousePresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<MouseParameters>;
}

export const MOUSE_PRESETS: readonly MousePresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Mouse ergonômico sem fio neutro em cinza grafite fosco com roda de aço recartilhada e sem desgaste.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-base-neutral-01',
    parameters: {
      mouseStyle: 'ergonomic',
      widthMeters: 0.068,
      heightMeters: 0.04,
      lengthMeters: 0.118,
      connectionMode: 'wireless',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      shellMaterial: 'plastic-molded',
      shellColor: '#262b33',
      accentMaterial: 'plastic-molded',
      accentColor: '#16191e',
      wheelMaterial: 'metal-steel',
      wheelColor: '#b8c0ca',
      roughness: 0.36,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'ergo-productivity-pro',
    name: 'Ergonômico Produtividade Sem Fio',
    description: 'Sculpted wireless productivity mouse with sculpted thumb flange, machined steel flywheel scroll, and matte graphite shell.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-ergo-pro-02',
    parameters: {
      mouseStyle: 'ergonomic',
      widthMeters: 0.082,
      heightMeters: 0.048,
      lengthMeters: 0.124,
      connectionMode: 'wireless',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      shellMaterial: 'plastic-molded',
      shellColor: '#2e343e',
      accentMaterial: 'plastic-molded',
      accentColor: '#171a20',
      wheelMaterial: 'metal-steel',
      wheelColor: '#c4ccd6',
      roughness: 0.42,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'esports-wired-gaming',
    name: 'Gamer Esports Com Fio',
    description: 'Low-profile sculpted gaming mouse with split click paddles, paracord braided cable, side buttons, and teal underglow strip.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-gaming-03',
    parameters: {
      mouseStyle: 'gaming-sculpted',
      widthMeters: 0.064,
      heightMeters: 0.038,
      lengthMeters: 0.122,
      connectionMode: 'wired',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      shellMaterial: 'plastic-molded',
      shellColor: '#1b2028',
      accentMaterial: 'metal-iron',
      accentColor: '#11151b',
      wheelMaterial: 'metal-steel',
      wheelColor: '#2dd4bf',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'minimal-ambidextrous',
    name: 'Minimalista Ambidestro',
    description: 'Symmetrical pebble wireless office mouse in clean matte pearl white with satin aluminum wheel.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'mouse-ambidextrous-04',
    parameters: {
      mouseStyle: 'ambidextrous',
      widthMeters: 0.06,
      heightMeters: 0.032,
      lengthMeters: 0.112,
      connectionMode: 'wireless',
      hasScrollWheel: true,
      hasSideButtons: false,
      isLit: false,
      shellMaterial: 'plastic-molded',
      shellColor: '#e7eaef',
      accentMaterial: 'plastic-molded',
      accentColor: '#cfd5de',
      wheelMaterial: 'metal-chrome',
      wheelColor: '#d4dce4',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.01,
    },
  },
  {
    id: 'retro-ball-1994',
    name: 'Mouse Esfera Bege 1994',
    description: 'Classic 1990s rectangular-rounded beige desktop ball mouse with three wide click keys and thick molded cord.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-retro-1994-05',
    parameters: {
      mouseStyle: 'retro-beige',
      widthMeters: 0.064,
      heightMeters: 0.036,
      lengthMeters: 0.112,
      connectionMode: 'wired',
      hasScrollWheel: false,
      hasSideButtons: false,
      isLit: false,
      shellMaterial: 'plastic-molded',
      shellColor: '#dcd2bd',
      accentMaterial: 'plastic-molded',
      accentColor: '#b8ae99',
      wheelMaterial: 'plastic-molded',
      wheelColor: '#8d8472',
      roughness: 0.48,
      finish: 'matte',
      wearRatio: 0.12,
    },
  },
  {
    id: 'vertical-handshake-ergo',
    name: 'Vertical Ergonômico 58°',
    description: 'Upright 58° handshake posture wireless mouse relieving wrist pronation with angled side triggers and thumb groove.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-vertical-ergo-06',
    parameters: {
      mouseStyle: 'vertical-ergo',
      widthMeters: 0.074,
      heightMeters: 0.074,
      lengthMeters: 0.118,
      connectionMode: 'wireless',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      shellMaterial: 'plastic-molded',
      shellColor: '#2d333d',
      accentMaterial: 'plastic-molded',
      accentColor: '#1a1e25',
      wheelMaterial: 'metal-steel',
      wheelColor: '#b6c0cc',
      roughness: 0.4,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'atompunk-pod-mouse',
    name: 'Mouse Cápsula Atompunk',
    description: 'Mouse orbital aerodinâmico em creme brilhante com detalhes cromados, faixa coral e indicadores âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-atompunk-07',
    parameters: {
      mouseStyle: 'ergonomic',
      widthMeters: 0.072,
      heightMeters: 0.042,
      lengthMeters: 0.122,
      connectionMode: 'wireless',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      shellMaterial: 'plastic-molded',
      shellColor: '#e6dac4',
      accentMaterial: 'metal-chrome',
      accentColor: '#ca4b16',
      wheelMaterial: 'metal-chrome',
      wheelColor: '#d9dfe6',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'steampunk-brass-tracker',
    name: 'Mouse Latão Steampunk',
    description: 'Rastreador vitoriano revestido em mogno e placas de latão com micro-engrenagem lateral e cabo trançado.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-steampunk-08',
    parameters: {
      mouseStyle: 'ergonomic',
      widthMeters: 0.074,
      heightMeters: 0.044,
      lengthMeters: 0.124,
      connectionMode: 'wired',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      shellMaterial: 'wood-dark',
      shellColor: '#56311d',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      wheelMaterial: 'fantasy-ornate',
      wheelColor: '#d0a452',
      roughness: 0.4,
      finish: 'satin',
      wearRatio: 0.15,
    },
  },
  {
    id: 'ultralight-magnesium-docked',
    name: 'Gamer Magnésio Ultralight + Dock',
    description: 'Ultralight perforated magnesium esports mouse perched atop an illuminated magnetic pogo-pin charging cradle.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'mouse-ultralight-dock-09',
    parameters: {
      mouseStyle: 'gaming-sculpted',
      widthMeters: 0.064,
      heightMeters: 0.038,
      lengthMeters: 0.122,
      connectionMode: 'wireless',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      hasChargingDock: true,
      hasHoneycombShell: true,
      shellMaterial: 'metal-iron',
      shellColor: '#222832',
      accentMaterial: 'metal-iron',
      accentColor: '#11161d',
      wheelMaterial: 'metal-steel',
      wheelColor: '#2dd4bf',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'studio-flywheel-dock',
    name: 'Estúdio Sem Fio com Base Magnética',
    description: 'Precision sculpted wireless workstation mouse docked cleanly on a weighted satin aluminum magnetic desk stand.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'mouse-studio-dock-10',
    parameters: {
      mouseStyle: 'ergonomic',
      widthMeters: 0.078,
      heightMeters: 0.046,
      lengthMeters: 0.124,
      connectionMode: 'wireless',
      hasScrollWheel: true,
      hasSideButtons: true,
      isLit: true,
      hasChargingDock: true,
      hasHoneycombShell: false,
      shellMaterial: 'plastic-molded',
      shellColor: '#d9dee5',
      accentMaterial: 'metal-iron',
      accentColor: '#697482',
      wheelMaterial: 'metal-chrome',
      wheelColor: '#cfd7e0',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.01,
    },
  },
] as const;

export function createDefaultMouseRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<MouseParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: MOUSE_GENERATOR_ID,
    generatorVersion: MOUSE_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...MOUSE_DEFAULT_PARAMETERS },
  });
}
