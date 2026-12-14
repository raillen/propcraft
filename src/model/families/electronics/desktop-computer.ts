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

export const DESKTOP_COMPUTER_GENERATOR_ID = 'electronics.desktop-computer';
export const DESKTOP_COMPUTER_GENERATOR_VERSION = 1;

export type DesktopCaseFormat =
  | 'mid-tower'
  | 'mini-itx'
  | 'retro-horizontal'
  | 'panoramic-cube'
  | 'workstation-pro';
export type DesktopFrontStyle = 'mesh' | 'slatted' | 'solid-vented';
export type DesktopCoolingSystem = 'air-tower' | 'liquid-aio';

export const DESKTOP_MAX_RETRO_HEIGHT_METERS = 0.22;
export const DESKTOP_MIN_TOWER_HEIGHT_METERS = 0.36;
export const DESKTOP_MAX_TOWER_WIDTH_METERS = 0.32;
export const DESKTOP_MAX_ITX_HEIGHT_METERS = 0.36;
export const DESKTOP_MAX_ITX_DEPTH_METERS = 0.4;
export const DESKTOP_MAX_ITX_FANS = 2;
export const DESKTOP_MIN_PANORAMIC_WIDTH_METERS = 0.25;
export const DESKTOP_MIN_PANORAMIC_HEIGHT_METERS = 0.32;
export const DESKTOP_MIN_WORKSTATION_HEIGHT_METERS = 0.38;
export const DESKTOP_MAX_WORKSTATION_WIDTH_METERS = 0.32;

export interface DesktopComputerParameters extends ParameterRecord {
  readonly caseFormat: DesktopCaseFormat;
  readonly frontStyle: DesktopFrontStyle;
  readonly coolingSystem: DesktopCoolingSystem;
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly depthMeters: number;
  readonly hasGlassPanel: boolean;
  readonly hasVerticalGpu: boolean;
  readonly fanCount: number;
  readonly hasOpticalBay: boolean;
  readonly isPoweredOn: boolean;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly accentMaterial: MaterialPresetId;
  readonly accentColor: string;
  readonly glassColor: string;
  readonly ledColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BODY_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Matte Powder-Coated Steel', weight: 3.2 },
  { value: 'metal-steel', label: 'Brushed Aluminum', weight: 2.6 },
  { value: 'plastic-molded', label: 'Molded ABS Polymer', weight: 2.2 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.6 },
  { value: 'wood-dark', label: 'Walnut Paneling', weight: 0.9 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.8 },
  { value: 'metal-iron', label: 'Dark Anodized Trim', weight: 2.6 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.6 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 1.4 },
  { value: 'wood-dark', label: 'Walnut Trim', weight: 0.7 },
  { value: 'plastic-molded', label: 'Molded Trim', weight: 1.4 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.4 },
  { value: 'gloss', label: 'Gloss', weight: 1.2 },
  { value: 'raw', label: 'Raw', weight: 0.6 },
] as const;

export const DESKTOP_COMPUTER_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'caseFormat',
    type: 'enum',
    label: 'Case Format',
    description:
      'Chassis architecture: vertical mid-tower, compact Mini-ITX cube, 90s horizontal desktop, dual-chamber panoramic glass cube, or pro workstation with tubular carry rails.',
    defaultValue: 'mid-tower',
    choices: [
      { value: 'mid-tower', label: 'Mid-Tower ATX', weight: 3.0 },
      { value: 'mini-itx', label: 'Mini-ITX Compact', weight: 2.0 },
      { value: 'retro-horizontal', label: 'Retro Horizontal 90s', weight: 1.5 },
      { value: 'panoramic-cube', label: 'Panoramic Glass Cube', weight: 2.0 },
      { value: 'workstation-pro', label: 'Workstation Pro Tower', weight: 1.8 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'frontStyle',
    type: 'enum',
    label: 'Front Fascia Style',
    description: 'Front airflow design: perforated mesh, vertical intake slats, or clean solid panel.',
    defaultValue: 'mesh',
    choices: [
      { value: 'mesh', label: 'Perforated Airflow Mesh', weight: 3.0 },
      { value: 'slatted', label: 'Vertical Intake Slats', weight: 2.4 },
      { value: 'solid-vented', label: 'Solid Chamfered Panel', weight: 2.0 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'coolingSystem',
    type: 'enum',
    label: 'CPU Cooling System',
    description: 'Internal CPU thermal assembly: multi-fin air tower cooler or liquid AIO pump with braided hoses and top radiator.',
    defaultValue: 'air-tower',
    choices: [
      { value: 'air-tower', label: 'Finned Air Tower Cooler', weight: 2.8 },
      { value: 'liquid-aio', label: 'Liquid AIO + Braided Hoses', weight: 2.2 },
    ],
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['caseFormat'] !== 'retro-horizontal',
    dependencies: ['caseFormat'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasVerticalGpu',
    type: 'bool',
    label: 'Vertical GPU Riser Mount',
    description: 'Rotates the dedicated graphics card onto a vertical PCIe riser bracket displaying dual axial fans through tempered glass.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['caseFormat'] !== 'retro-horizontal' && p['hasGlassPanel'] === true,
    dependencies: ['caseFormat', 'hasGlassPanel'],
    subSeedComponent: 'details',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Chassis Width',
    description: 'Side-to-side chassis width (wider for horizontal desktops and dual-chamber cubes).',
    unit: 'm',
    min: 0.15,
    max: 0.52,
    step: 0.01,
    defaultValue: 0.22,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['caseFormat'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Chassis Height',
    description: 'Total vertical height including case feet.',
    unit: 'm',
    min: 0.12,
    max: 0.58,
    step: 0.01,
    defaultValue: 0.47,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['caseFormat'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Chassis Depth',
    description: 'Front-to-back case depth.',
    unit: 'm',
    min: 0.24,
    max: 0.58,
    step: 0.01,
    defaultValue: 0.45,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['caseFormat'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'hasGlassPanel',
    type: 'bool',
    label: 'Tempered Glass Side',
    description: 'Opens left side chamber with a translucent tempered-glass panel showing motherboard, GPU, and cooler.',
    defaultValue: true,
    trueWeight: 0.65,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['caseFormat'] !== 'retro-horizontal',
    dependencies: ['caseFormat'],
    subSeedComponent: 'details',
  },
  {
    key: 'fanCount',
    type: 'int',
    label: 'Intake Fans',
    description: 'Number of visible intake cooling fans (0–3, up to 2 on Mini-ITX).',
    min: 0,
    max: 3,
    step: 1,
    defaultValue: 3,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'uniform',
    dependencies: ['caseFormat'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasOpticalBay',
    type: 'bool',
    label: 'Optical / Floppy Drive Bay',
    description: 'Adds a front 5.25" drive bay (plus 3.5" floppy slot on retro desktops).',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredOn',
    type: 'bool',
    label: 'Powered On (LEDs)',
    description: 'Enables glowing front power indicator and internal cooling fan light rings.',
    defaultValue: true,
    trueWeight: 0.8,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Chassis Material',
    description: 'Primary chassis shell material.',
    defaultValue: 'metal-iron',
    choices: BODY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Chassis Color',
    description: 'Primary case finish color.',
    defaultValue: '#20252d',
    palette: ['#20252d', '#d8d0c0', '#d4dbe3', '#2e3642', '#4a5565', '#522c19'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Trim & Mesh Material',
    description: 'Material for front grille, feet, thumbscrews, and rear I/O plate.',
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
    label: 'Trim & Mesh Color',
    description: 'Color for grilles, feet, and metallic accents.',
    defaultValue: '#8f9aa6',
    palette: ['#8f9aa6', '#282d36', '#c49844', '#ca4b16', '#d6dde4'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'glassColor',
    type: 'color',
    label: 'Glass Tint',
    description: 'Smoke tint of the tempered-glass side panel.',
    defaultValue: '#8ab2c4',
    palette: ['#8ab2c4', '#6b7c8a', '#9fc5d1', '#546470'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    visibleWhen: (p) => p['hasGlassPanel'] === true && p['caseFormat'] !== 'retro-horizontal',
    dependencies: ['hasGlassPanel', 'caseFormat'],
    subSeedComponent: 'materials',
  },
  {
    key: 'ledColor',
    type: 'color',
    label: 'LED Accent Color',
    description: 'Emissive hue for power button and fan rings.',
    defaultValue: '#38bdf8',
    palette: ['#38bdf8', '#22c55e', '#f59e0b', '#ec4899', '#ef4444'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    visibleWhen: (p) => p['isPoweredOn'] === true,
    dependencies: ['isPoweredOn'],
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Chassis surface roughness modulation.',
    min: 0.16,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.36,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'materials',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural steel, polymer, and wood grain scale.',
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
    description: 'Case exterior sheen.',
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
    description: 'Chassis corner scuffs and metallic wear.',
    min: 0,
    max: 0.85,
    step: 0.05,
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
    description: 'Subtle panel-to-panel tonal shift.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.03,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const DESKTOP_COMPUTER_DEFAULT_PARAMETERS: DesktopComputerParameters = {
  caseFormat: 'mid-tower',
  frontStyle: 'mesh',
  coolingSystem: 'air-tower',
  widthMeters: 0.22,
  heightMeters: 0.47,
  depthMeters: 0.45,
  hasGlassPanel: true,
  hasVerticalGpu: false,
  fanCount: 3,
  hasOpticalBay: false,
  isPoweredOn: true,
  bodyMaterial: 'metal-iron',
  bodyColor: '#20252d',
  accentMaterial: 'metal-steel',
  accentColor: '#8f9aa6',
  glassColor: '#8ab2c4',
  ledColor: '#38bdf8',
  roughness: 0.36,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.04,
  colorVariation: 0.03,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateDesktopComputerSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<DesktopComputerParameters>;
  const caseFormat: DesktopCaseFormat = p.caseFormat ?? 'mid-tower';
  const coolingSystem: DesktopCoolingSystem = p.coolingSystem ?? 'air-tower';
  const width = readNumber(p.widthMeters, DESKTOP_COMPUTER_DEFAULT_PARAMETERS.widthMeters);
  const height = readNumber(p.heightMeters, DESKTOP_COMPUTER_DEFAULT_PARAMETERS.heightMeters);
  const depth = readNumber(p.depthMeters, DESKTOP_COMPUTER_DEFAULT_PARAMETERS.depthMeters);
  const fanCount = readNumber(p.fanCount, DESKTOP_COMPUTER_DEFAULT_PARAMETERS.fanCount);

  if (caseFormat === 'retro-horizontal' && p.hasGlassPanel === true) {
    diagnostics.push({
      code: 'DESKTOP_RETRO_NO_GLASS',
      severity: 'error',
      path: 'parameters.hasGlassPanel',
      relatedPaths: ['parameters.caseFormat'],
      message: 'Gabinetes horizontais retrô ("retro-horizontal") usam carcaça fechada sem painel lateral de vidro.',
      hint: 'Desative "Tempered Glass Side" ou alterne para "Mid-Tower ATX" / "Panoramic Glass Cube".',
    });
  }

  if (caseFormat === 'retro-horizontal' && coolingSystem === 'liquid-aio') {
    diagnostics.push({
      code: 'DESKTOP_RETRO_NO_LIQUID_AIO',
      severity: 'error',
      path: 'parameters.coolingSystem',
      relatedPaths: ['parameters.caseFormat'],
      message: 'Gabinetes horizontais retrô ("retro-horizontal") não suportam radiador de watercooler AIO.',
      hint: 'Altere "CPU Cooling System" para "Finned Air Tower Cooler" ou selecione outro formato.',
    });
  }

  if (caseFormat === 'retro-horizontal' && height > DESKTOP_MAX_RETRO_HEIGHT_METERS) {
    diagnostics.push({
      code: 'DESKTOP_RETRO_TOO_TALL',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.caseFormat'],
      message: `O gabinete horizontal retrô tem altura máxima de ${DESKTOP_MAX_RETRO_HEIGHT_METERS.toFixed(2)} m (atual ${height.toFixed(2)} m).`,
      hint: 'Reduza a altura para <= 0,22 m para manter a proporção de mesa ou troque para "Mid-Tower ATX".',
    });
  }

  if (caseFormat === 'mid-tower' && (height < DESKTOP_MIN_TOWER_HEIGHT_METERS || width > DESKTOP_MAX_TOWER_WIDTH_METERS)) {
    diagnostics.push({
      code: 'DESKTOP_TOWER_PROPORTIONS',
      severity: 'error',
      path: height < DESKTOP_MIN_TOWER_HEIGHT_METERS ? 'parameters.heightMeters' : 'parameters.widthMeters',
      relatedPaths: ['parameters.caseFormat', 'parameters.widthMeters', 'parameters.heightMeters'],
      message: `Torres "mid-tower" exigem altura >= ${DESKTOP_MIN_TOWER_HEIGHT_METERS.toFixed(2)} m e largura <= ${DESKTOP_MAX_TOWER_WIDTH_METERS.toFixed(2)} m.`,
      hint: 'Ajuste para altura >= 0,36 m e largura <= 0,32 m, ou selecione outro formato de gabinete.',
    });
  }

  if (
    caseFormat === 'mini-itx' &&
    (height > DESKTOP_MAX_ITX_HEIGHT_METERS ||
      depth > DESKTOP_MAX_ITX_DEPTH_METERS ||
      fanCount > DESKTOP_MAX_ITX_FANS)
  ) {
    diagnostics.push({
      code: 'DESKTOP_MINI_ITX_OVERSIZED',
      severity: 'error',
      path: fanCount > DESKTOP_MAX_ITX_FANS ? 'parameters.fanCount' : 'parameters.heightMeters',
      relatedPaths: ['parameters.caseFormat', 'parameters.depthMeters', 'parameters.fanCount'],
      message: `Gabinetes "mini-itx" têm limite de altura <= ${DESKTOP_MAX_ITX_HEIGHT_METERS.toFixed(2)} m, profundidade <= ${DESKTOP_MAX_ITX_DEPTH_METERS.toFixed(2)} m e até ${DESKTOP_MAX_ITX_FANS} ventoinhas frontais.`,
      hint: 'Reduza as dimensões/ventoinhas para formato SFF ou troque para "Mid-Tower ATX".',
    });
  }

  if (
    caseFormat === 'panoramic-cube' &&
    (p.hasGlassPanel === false ||
      width < DESKTOP_MIN_PANORAMIC_WIDTH_METERS ||
      height < DESKTOP_MIN_PANORAMIC_HEIGHT_METERS)
  ) {
    diagnostics.push({
      code: 'DESKTOP_PANORAMIC_CONSTRAINTS',
      severity: 'error',
      path: p.hasGlassPanel === false ? 'parameters.hasGlassPanel' : 'parameters.widthMeters',
      relatedPaths: ['parameters.caseFormat', 'parameters.widthMeters', 'parameters.heightMeters'],
      message: `Gabinetes "panoramic-cube" exigem vidro temperado ativo, largura >= ${DESKTOP_MIN_PANORAMIC_WIDTH_METERS.toFixed(2)} m e altura >= ${DESKTOP_MIN_PANORAMIC_HEIGHT_METERS.toFixed(2)} m.`,
      hint: 'Ative "Tempered Glass Side" e ajuste largura >= 0,25 m e altura >= 0,32 m.',
    });
  }

  if (
    caseFormat === 'workstation-pro' &&
    (height < DESKTOP_MIN_WORKSTATION_HEIGHT_METERS || width > DESKTOP_MAX_WORKSTATION_WIDTH_METERS)
  ) {
    diagnostics.push({
      code: 'DESKTOP_WORKSTATION_PROPORTIONS',
      severity: 'error',
      path: height < DESKTOP_MIN_WORKSTATION_HEIGHT_METERS ? 'parameters.heightMeters' : 'parameters.widthMeters',
      relatedPaths: ['parameters.caseFormat', 'parameters.widthMeters', 'parameters.heightMeters'],
      message: `Workstations "workstation-pro" exigem altura >= ${DESKTOP_MIN_WORKSTATION_HEIGHT_METERS.toFixed(2)} m e largura <= ${DESKTOP_MAX_WORKSTATION_WIDTH_METERS.toFixed(2)} m para acomodar os trilhos tubulares.`,
      hint: 'Ajuste para altura >= 0,38 m e largura <= 0,32 m.',
    });
  }

  if (
    p.hasVerticalGpu === true &&
    (caseFormat === 'retro-horizontal' ||
      p.hasGlassPanel === false ||
      (caseFormat === 'mini-itx' && width < 0.21))
  ) {
    diagnostics.push({
      code: 'DESKTOP_VERTICAL_GPU_INCOMPATIBLE',
      severity: 'error',
      path: 'parameters.hasVerticalGpu',
      relatedPaths: ['parameters.caseFormat', 'parameters.hasGlassPanel', 'parameters.widthMeters'],
      message:
        'A montagem vertical de GPU (riser) exige painel de vidro temperado ativo, formato vertical (não retro-horizontal) e largura >= 0,21 m em Mini-ITX.',
      hint: 'Ative "Tempered Glass Side" e ajuste a largura (>= 0,21 m), ou desative "Vertical GPU Riser Mount".',
    });
  }

  return diagnostics;
}

export interface DesktopComputerPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<DesktopComputerParameters>;
}

export const DESKTOP_COMPUTER_PRESETS: readonly DesktopComputerPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Torre Mid-Tower ATX neutra com vidro temperado, frente mesh, 3 ventoinhas e zero desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'desktop-base-neutral-01',
    parameters: {
      caseFormat: 'mid-tower',
      frontStyle: 'mesh',
      coolingSystem: 'air-tower',
      widthMeters: 0.22,
      heightMeters: 0.47,
      depthMeters: 0.45,
      hasGlassPanel: true,
      hasVerticalGpu: false,
      fanCount: 3,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#242932',
      accentMaterial: 'metal-steel',
      accentColor: '#8f9aa6',
      ledColor: '#38bdf8',
      roughness: 0.36,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'workstation-airflow-tower',
    name: 'Torre Workstation Airflow',
    description: 'High-airflow matte graphite tower with optical bay, dark slats, and zero-RGB stealth interior.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'desktop-workstation-02',
    parameters: {
      caseFormat: 'mid-tower',
      frontStyle: 'slatted',
      coolingSystem: 'air-tower',
      widthMeters: 0.23,
      heightMeters: 0.5,
      depthMeters: 0.48,
      hasGlassPanel: false,
      fanCount: 3,
      hasOpticalBay: true,
      isPoweredOn: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#1b1f26',
      accentMaterial: 'metal-steel',
      accentColor: '#76818d',
      ledColor: '#e2e8f0',
      roughness: 0.42,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'gaming-rgb-showcase',
    name: 'PC Gamer Vidro Temperado',
    description: 'Showcase panoramic glass tower revealing dual-fan GPU, tall CPU cooler, and glowing fans.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'desktop-gaming-rgb-03',
    parameters: {
      caseFormat: 'mid-tower',
      frontStyle: 'mesh',
      coolingSystem: 'liquid-aio',
      widthMeters: 0.23,
      heightMeters: 0.48,
      depthMeters: 0.46,
      hasGlassPanel: true,
      hasVerticalGpu: true,
      fanCount: 3,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#181c23',
      accentMaterial: 'metal-steel',
      accentColor: '#a2acb7',
      glassColor: '#769cb0',
      ledColor: '#ec4899',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'mini-itx-sff-cube',
    name: 'Mini-ITX Compacto de Bancada',
    description: 'Compact brushed-silver SFF workstation cube with walnut slats and tempered glass side panel.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'desktop-mini-itx-04',
    parameters: {
      caseFormat: 'mini-itx',
      frontStyle: 'slatted',
      coolingSystem: 'air-tower',
      widthMeters: 0.19,
      heightMeters: 0.3,
      depthMeters: 0.34,
      hasGlassPanel: true,
      fanCount: 2,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#b9c2cc',
      accentMaterial: 'wood-dark',
      accentColor: '#5c3c28',
      ledColor: '#f59e0b',
      roughness: 0.32,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'retro-beige-90s-desktop',
    name: 'Desktop Bege Anos 90',
    description: 'Horizontal 90s beige PC case designed to hold a CRT monitor on top with 5.25" optical & floppy drives.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'desktop-retro-90s-05',
    parameters: {
      caseFormat: 'retro-horizontal',
      frontStyle: 'slatted',
      coolingSystem: 'air-tower',
      widthMeters: 0.44,
      heightMeters: 0.15,
      depthMeters: 0.42,
      hasGlassPanel: false,
      fanCount: 0,
      hasOpticalBay: true,
      isPoweredOn: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#dcd4c3',
      accentMaterial: 'metal-iron',
      accentColor: '#8d8679',
      ledColor: '#22c55e',
      roughness: 0.52,
      finish: 'matte',
      wearRatio: 0.16,
    },
  },
  {
    id: 'studio-minimal-aluminum',
    name: 'Torre Minimalista Alumínio',
    description: 'Clean anodized aluminum creator tower with solid chamfered front panel and rear exhaust.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'desktop-studio-alu-06',
    parameters: {
      caseFormat: 'mid-tower',
      frontStyle: 'solid-vented',
      coolingSystem: 'air-tower',
      widthMeters: 0.21,
      heightMeters: 0.44,
      depthMeters: 0.42,
      hasGlassPanel: false,
      fanCount: 2,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#cbd2da',
      accentMaterial: 'metal-steel',
      accentColor: '#8a94a0',
      ledColor: '#f8fafc',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.01,
    },
  },
  {
    id: 'atompunk-mainframe-tower',
    name: 'Terminal Mainframe Atompunk',
    description: 'Gabinete Space-Age em esmalte creme com visor aqua, friso cromado e luzes âmbar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'desktop-atompunk-07',
    parameters: {
      caseFormat: 'mid-tower',
      frontStyle: 'slatted',
      coolingSystem: 'air-tower',
      widthMeters: 0.24,
      heightMeters: 0.48,
      depthMeters: 0.44,
      hasGlassPanel: true,
      fanCount: 2,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      accentMaterial: 'metal-chrome',
      accentColor: '#ccd3da',
      glassColor: '#88c2bd',
      ledColor: '#ffb347',
      roughness: 0.24,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-analytical-tower',
    name: 'Torre Analítica Steampunk',
    description: 'Torre vitoriana em mogno e latão com engrenagens expostas, manômetro frontal e tubulação de cobre.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'desktop-steampunk-08',
    parameters: {
      caseFormat: 'mid-tower',
      frontStyle: 'slatted',
      coolingSystem: 'air-tower',
      widthMeters: 0.24,
      heightMeters: 0.48,
      depthMeters: 0.44,
      hasGlassPanel: true,
      fanCount: 2,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#522c19',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      glassColor: '#8db39a',
      ledColor: '#ffa23c',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.2,
    },
  },
  {
    id: 'panoramic-aio-showcase',
    name: 'Cubo Panorâmico Watercooler AIO',
    description: 'Dual-chamber pillarless fishtank showcase with wrap-around mitered front/side glass, angled intake fan column, and liquid AIO cooler.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'desktop-panoramic-aio-09',
    parameters: {
      caseFormat: 'panoramic-cube',
      frontStyle: 'mesh',
      coolingSystem: 'liquid-aio',
      widthMeters: 0.29,
      heightMeters: 0.44,
      depthMeters: 0.44,
      hasGlassPanel: true,
      hasVerticalGpu: true,
      fanCount: 3,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#191d24',
      accentMaterial: 'metal-steel',
      accentColor: '#98a3b0',
      glassColor: '#82adc2',
      ledColor: '#38bdf8',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'workstation-pro-rack',
    name: 'Workstation Pro Alças Tubulares',
    description: 'Heavy studio render workstation featuring twin forged tubular top carry handles, bottom skid rails, and machined ventilated fascia.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'desktop-workstation-pro-10',
    parameters: {
      caseFormat: 'workstation-pro',
      frontStyle: 'mesh',
      coolingSystem: 'air-tower',
      widthMeters: 0.22,
      heightMeters: 0.52,
      depthMeters: 0.46,
      hasGlassPanel: false,
      fanCount: 3,
      hasOpticalBay: false,
      isPoweredOn: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#c7cfd8',
      accentMaterial: 'metal-chrome',
      accentColor: '#dce2e8',
      ledColor: '#e2e8f0',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
] as const;

export function createDefaultDesktopComputerRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<DesktopComputerParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: DESKTOP_COMPUTER_GENERATOR_ID,
    generatorVersion: DESKTOP_COMPUTER_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS },
  });
}
