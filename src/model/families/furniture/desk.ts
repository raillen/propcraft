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

export const DESK_GENERATOR_ID = 'furniture.desk';
export const DESK_GENERATOR_VERSION = 1;

export type DeskStyle =
  | 'standard'
  | 'pedestal-right'
  | 'pedestal-left'
  | 'double-pedestal'
  | 'trestle'
  | 'l-shaped'
  | 'standing-sit-stand';

export interface DeskParameters extends ParameterRecord {
  readonly deskStyle: DeskStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly topThicknessMeters: number;
  readonly bevelMeters: number;
  readonly pedestalWidthMeters: number;
  readonly drawerCount: number;
  readonly drawerOpenRatio: number;
  readonly returnLengthMeters: number;
  readonly hasModestyPanel: boolean;
  readonly hasCableGrommet: boolean;
  readonly hasMonitorRiser: boolean;
  readonly hasHutch: boolean;
  readonly hasCableTray: boolean;
  readonly topMaterial: MaterialPresetId;
  readonly topColor: string;
  readonly frameMaterial: MaterialPresetId;
  readonly frameColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const TOP_MATERIAL_CHOICES = [
  { value: 'wood-light', label: 'Light Oak', weight: 3.2 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.8 },
  { value: 'wood-rustic', label: 'Rustic Timber', weight: 1.4 },
  { value: 'plastic-molded', label: 'Matte Laminate', weight: 2.2 },
  { value: 'metal-painted', label: 'Painted Steel', weight: 1.4 },
  { value: 'stone-marble', label: 'Polished Marble', weight: 1.0 },
  { value: 'glass-clear', label: 'Tempered Glass', weight: 1.0 },
] as const;

const FRAME_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Blackened Steel', weight: 3.0 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.4 },
  { value: 'metal-painted', label: 'Painted Metal', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.4 },
  { value: 'wood-light', label: 'Light Oak', weight: 2.2 },
  { value: 'wood-dark', label: 'Dark Walnut', weight: 2.0 },
  { value: 'plastic-molded', label: 'Molded Shell', weight: 1.0 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Brushed Steel', weight: 2.8 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 2.4 },
  { value: 'metal-iron', label: 'Matte Black', weight: 2.2 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 2.0 },
] as const;

const FINISH_CHOICES = [
  { value: 'satin', label: 'Satin', weight: 3.2 },
  { value: 'matte', label: 'Matte', weight: 2.4 },
  { value: 'gloss', label: 'Gloss', weight: 1.4 },
  { value: 'raw', label: 'Raw', weight: 0.8 },
] as const;

export function hasDeskPedestal(style: string): boolean {
  return style === 'pedestal-right' || style === 'pedestal-left' || style === 'double-pedestal';
}

export function computeDeskKneeClearanceWidth(
  deskStyle: string,
  widthMeters: number,
  pedestalWidthMeters: number,
): number {
  const legAllowance = 0.09;
  if (deskStyle === 'double-pedestal') {
    return widthMeters - pedestalWidthMeters * 2 - 0.04;
  }
  if (deskStyle === 'pedestal-right' || deskStyle === 'pedestal-left') {
    return widthMeters - pedestalWidthMeters - legAllowance;
  }
  return widthMeters - legAllowance * 2;
}

export const DESK_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'deskStyle',
    type: 'enum',
    label: 'Desk Architecture',
    description: 'Support structure: open four-leg, single/double drawer pedestal, architect trestle, L-shaped corner desk, or motorized sit-stand.',
    defaultValue: 'pedestal-right',
    choices: [
      { value: 'pedestal-right', label: 'Right Drawer Pedestal', weight: 2.8 },
      { value: 'standard', label: 'Open Four-Leg', weight: 2.4 },
      { value: 'pedestal-left', label: 'Left Drawer Pedestal', weight: 1.7 },
      { value: 'double-pedestal', label: 'Executive Double Pedestal', weight: 2.0 },
      { value: 'trestle', label: 'Architect Trestle', weight: 1.7 },
      { value: 'l-shaped', label: 'L-Shaped Corner Workstation', weight: 1.8 },
      { value: 'standing-sit-stand', label: 'Motorized Standing Desk', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Desk Width',
    description: 'Primary desktop span along X.',
    unit: 'm',
    min: 0.9,
    max: 2.2,
    step: 0.05,
    defaultValue: 1.4,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['deskStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Desk Depth',
    description: 'Front-to-back desktop depth along Z.',
    unit: 'm',
    min: 0.5,
    max: 0.95,
    step: 0.02,
    defaultValue: 0.68,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'topThicknessMeters',
    type: 'float',
    label: 'Desktop Thickness',
    description: 'Structural thickness of the work surface panel.',
    unit: 'm',
    min: 0.02,
    max: 0.06,
    step: 0.004,
    defaultValue: 0.032,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Desk Height',
    description: 'Work surface top elevation from the floor (0.72–0.76 m seated; up to 1.18 m sit-stand).',
    unit: 'm',
    min: 0.66,
    max: 1.18,
    step: 0.01,
    defaultValue: 0.75,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['deskStyle', 'topThicknessMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'bevelMeters',
    type: 'float',
    label: 'Edge Bevel',
    description: 'Chamfer radius along the desktop perimeter edge.',
    unit: 'm',
    min: 0.0,
    max: 0.016,
    step: 0.002,
    defaultValue: 0.004,
    group: 'geometry',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['topThicknessMeters'],
    subSeedComponent: 'geometry',
  },
  {
    key: 'pedestalWidthMeters',
    type: 'float',
    label: 'Drawer Pedestal Width',
    description: 'Width of each under-desk drawer cabinet pedestal.',
    unit: 'm',
    min: 0.3,
    max: 0.52,
    step: 0.02,
    defaultValue: 0.4,
    group: 'structure',
    visibleWhen: (p) => hasDeskPedestal(String(p['deskStyle'])),
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['deskStyle', 'widthMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'drawerCount',
    type: 'int',
    label: 'Drawers per Pedestal',
    description: 'Number of stacked sliding drawers inside each pedestal.',
    min: 2,
    max: 4,
    step: 1,
    defaultValue: 3,
    group: 'structure',
    visibleWhen: (p) => hasDeskPedestal(String(p['deskStyle'])),
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'structure',
  },
  {
    key: 'drawerOpenRatio',
    type: 'float',
    label: 'Top Drawer Extension',
    description: 'Articulated pull-out extension of the top pedestal drawer (0 = closed, 0.75 = open).',
    min: 0.0,
    max: 0.75,
    step: 0.05,
    defaultValue: 0.0,
    group: 'details',
    visibleWhen: (p) => hasDeskPedestal(String(p['deskStyle'])),
    affects: 'geometry',
    randomPolicy: 'fixed',
    subSeedComponent: 'pose',
  },
  {
    key: 'returnLengthMeters',
    type: 'float',
    label: 'L-Return Length',
    description: 'Forward wing depth along +Z on the right side of an L-shaped workstation.',
    unit: 'm',
    min: 0.95,
    max: 1.75,
    step: 0.05,
    defaultValue: 1.25,
    group: 'structure',
    visibleWhen: (p) => p['deskStyle'] === 'l-shaped',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['deskStyle', 'depthMeters'],
    subSeedComponent: 'structure',
  },
  {
    key: 'hasModestyPanel',
    type: 'bool',
    label: 'Rear Modesty Panel',
    description: 'Adds a recessed structural back privacy panel below the desktop.',
    defaultValue: true,
    trueWeight: 0.7,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasCableGrommet',
    type: 'bool',
    label: 'Cable Grommets',
    description: 'Adds recessed circular cable management pass-through caps near the rear edge.',
    defaultValue: true,
    trueWeight: 0.8,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasMonitorRiser',
    type: 'bool',
    label: 'Monitor Riser Shelf',
    description: 'Adds an elevated desktop organizer shelf along the rear edge for monitors.',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasHutch',
    type: 'bool',
    label: 'Overhead Bookcase Hutch',
    description: 'Adds a modular rear overhead bookshelf bridge with 3 upper cubby bays and clear monitor alcove.',
    defaultValue: false,
    trueWeight: 0.25,
    group: 'details',
    visibleWhen: (p) => p['deskStyle'] !== 'l-shaped' && p['deskStyle'] !== 'standing-sit-stand',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['deskStyle', 'widthMeters'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasCableTray',
    type: 'bool',
    label: 'Under-Desk Cable Tray',
    description: 'Adds a rear under-desk steel cable management trough anchored below the desktop.',
    defaultValue: false,
    trueWeight: 0.4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'topMaterial',
    type: 'material',
    label: 'Desktop Material',
    description: 'Surface material for the main worktop and monitor riser.',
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
    label: 'Desktop Color',
    description: 'Albedo tint for the worktop surface.',
    defaultValue: '#c69d6d',
    palette: ['#c69d6d', '#5c3c27', '#e6e3dc', '#2d333b', '#8d6a49', '#b8b2a6'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'frameMaterial',
    type: 'material',
    label: 'Frame & Pedestal Material',
    description: 'Material for legs, trestles, modesty panel, and drawer pedestals.',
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
    description: 'Albedo tint for legs, frame rails, and drawer cabinets.',
    defaultValue: '#2f353d',
    palette: ['#2f353d', '#5c3c27', '#c29969', '#d8dde3', '#49525e', '#3c4d45'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Hardware & Grommet Material',
    description: 'Material for drawer pulls, cable grommets, and structural fasteners.',
    defaultValue: 'metal-steel',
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
    description: 'Albedo tint for handles, cable caps, and glides.',
    defaultValue: '#9aa3ad',
    palette: ['#9aa3ad', '#c49844', '#262b32', '#cfd6de'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Micro-surface roughness calibrated for wood lacquer, matte laminate, or powder steel.',
    min: 0.16,
    max: 0.9,
    step: 0.02,
    defaultValue: 0.46,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Wood grain or brushed metal tiling density.',
    min: 0.6,
    max: 2.8,
    step: 0.1,
    defaultValue: 1.2,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'appearance',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Overall sheen profile for the worktop and structure.',
    defaultValue: 'satin',
    choices: FINISH_CHOICES,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'appearance',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Edge Wear',
    description: 'Controlled wear along the front desktop lip and drawer handles.',
    min: 0.0,
    max: 0.85,
    step: 0.05,
    defaultValue: 0.06,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Subtle natural tonal variance across wood planks.',
    min: 0.0,
    max: 0.3,
    step: 0.02,
    defaultValue: 0.04,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const DESK_DEFAULT_PARAMETERS: DeskParameters = {
  deskStyle: 'pedestal-right',
  widthMeters: 1.4,
  depthMeters: 0.68,
  heightMeters: 0.75,
  topThicknessMeters: 0.032,
  bevelMeters: 0.004,
  pedestalWidthMeters: 0.4,
  drawerCount: 3,
  drawerOpenRatio: 0.0,
  returnLengthMeters: 1.25,
  hasModestyPanel: true,
  hasCableGrommet: true,
  hasMonitorRiser: false,
  hasHutch: false,
  hasCableTray: false,
  topMaterial: 'wood-light',
  topColor: '#c69d6d',
  frameMaterial: 'metal-iron',
  frameColor: '#2f353d',
  hardwareMaterial: 'metal-steel',
  hardwareColor: '#9aa3ad',
  roughness: 0.46,
  textureScale: 1.2,
  finish: 'satin',
  wearRatio: 0.06,
  colorVariation: 0.04,
};

export interface DeskPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<DeskParameters>;
}

export const DESK_PRESETS: readonly DeskPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description: 'Escrivaninha reta neutra em cinza fosco com 4 pernas e tampo limpo pronta para customização.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-base-neutral',
    parameters: {
      deskStyle: 'standard',
      widthMeters: 1.35,
      depthMeters: 0.66,
      heightMeters: 0.75,
      topThicknessMeters: 0.03,
      bevelMeters: 0.004,
      hasModestyPanel: false,
      hasCableGrommet: true,
      hasMonitorRiser: false,
      topMaterial: 'plastic-molded',
      topColor: '#cfd5dc',
      frameMaterial: 'metal-painted',
      frameColor: '#7f8895',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#8d96a3',
      roughness: 0.58,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
      colorVariation: 0.0,
    },
  },
  {
    id: 'home-office-oak',
    name: 'Escrivaninha Home Office Carvalho',
    description: 'Tampo de carvalho claro com gaveteiro lateral direito de 3 gavetas, painel traseiro e passa-cabos.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-home-office-oak',
    parameters: {
      deskStyle: 'pedestal-right',
      widthMeters: 1.4,
      depthMeters: 0.68,
      heightMeters: 0.75,
      topThicknessMeters: 0.032,
      bevelMeters: 0.004,
      pedestalWidthMeters: 0.4,
      drawerCount: 3,
      drawerOpenRatio: 0.0,
      hasModestyPanel: true,
      hasCableGrommet: true,
      hasMonitorRiser: false,
      topMaterial: 'wood-light',
      topColor: '#c69d6d',
      frameMaterial: 'metal-iron',
      frameColor: '#2f353d',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#9aa3ad',
      roughness: 0.46,
      textureScale: 1.2,
      finish: 'satin',
      wearRatio: 0.06,
      colorVariation: 0.04,
    },
  },
  {
    id: 'executive-double-pedestal',
    name: 'Escrivaninha Executiva Dupla',
    description: 'Mesa diretoria em nogueira escura com dois gaveteiros simétricos, painel frontal e puxadores de latão.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-executive-double',
    parameters: {
      deskStyle: 'double-pedestal',
      widthMeters: 1.8,
      depthMeters: 0.82,
      heightMeters: 0.76,
      topThicknessMeters: 0.04,
      bevelMeters: 0.006,
      pedestalWidthMeters: 0.42,
      drawerCount: 3,
      drawerOpenRatio: 0.25,
      hasModestyPanel: true,
      hasCableGrommet: true,
      hasMonitorRiser: false,
      topMaterial: 'wood-dark',
      topColor: '#5c3c27',
      frameMaterial: 'wood-dark',
      frameColor: '#4e3220',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.42,
      textureScale: 1.3,
      finish: 'satin',
      wearRatio: 0.08,
      colorVariation: 0.05,
    },
  },
  {
    id: 'gamer-l-workstation',
    name: 'Estação em L Home Office / Gamer',
    description: 'Escrivaninha em L grafite fosco com ala lateral estendida, suporte elevado para monitores e passa-cabos.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-l-workstation',
    parameters: {
      deskStyle: 'l-shaped',
      widthMeters: 1.65,
      depthMeters: 0.7,
      heightMeters: 0.75,
      topThicknessMeters: 0.032,
      bevelMeters: 0.004,
      returnLengthMeters: 1.35,
      hasModestyPanel: false,
      hasCableGrommet: true,
      hasMonitorRiser: true,
      topMaterial: 'plastic-molded',
      topColor: '#282d35',
      frameMaterial: 'metal-iron',
      frameColor: '#1f2329',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#6d7785',
      roughness: 0.38,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.04,
      colorVariation: 0.02,
    },
  },
  {
    id: 'architect-trestle-desk',
    name: 'Mesa Cavalete de Arquiteto',
    description: 'Bancada ampla sobre cavaletes em A de madeira natural com prateleira inferior e suporte para monitor.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-architect-trestle',
    parameters: {
      deskStyle: 'trestle',
      widthMeters: 1.6,
      depthMeters: 0.76,
      heightMeters: 0.76,
      topThicknessMeters: 0.036,
      bevelMeters: 0.006,
      hasModestyPanel: false,
      hasCableGrommet: true,
      hasMonitorRiser: true,
      topMaterial: 'wood-light',
      topColor: '#d0ac7e',
      frameMaterial: 'wood-light',
      frameColor: '#bf9869',
      hardwareMaterial: 'metal-iron',
      hardwareColor: '#363b42',
      roughness: 0.54,
      textureScale: 1.4,
      finish: 'matte',
      wearRatio: 0.07,
      colorVariation: 0.06,
    },
  },
  {
    id: 'compact-student-desk',
    name: 'Escrivaninha Estudante Compacta',
    description: 'Mesa compacta branca e madeira clara com gaveteiro à esquerda ideal para quartos e estudos.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-compact-student',
    parameters: {
      deskStyle: 'pedestal-left',
      widthMeters: 1.15,
      depthMeters: 0.58,
      heightMeters: 0.74,
      topThicknessMeters: 0.028,
      bevelMeters: 0.004,
      pedestalWidthMeters: 0.34,
      drawerCount: 2,
      drawerOpenRatio: 0.0,
      hasModestyPanel: true,
      hasCableGrommet: true,
      hasMonitorRiser: false,
      topMaterial: 'plastic-molded',
      topColor: '#eceae4',
      frameMaterial: 'wood-light',
      frameColor: '#c9a476',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#98a1ac',
      roughness: 0.42,
      textureScale: 1.1,
      finish: 'satin',
      wearRatio: 0.03,
      colorVariation: 0.03,
    },
  },
  {
    id: 'atompunk-command-desk',
    name: 'Escrivaninha Orbital Atompunk',
    description: 'Console de trabalho Space-Age creme com tampo laranja queimado, moldura cromada e luzes âmbar integradas.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-atompunk-command',
    parameters: {
      deskStyle: 'pedestal-right',
      widthMeters: 1.5,
      depthMeters: 0.72,
      heightMeters: 0.75,
      topThicknessMeters: 0.036,
      bevelMeters: 0.008,
      pedestalWidthMeters: 0.42,
      drawerCount: 3,
      drawerOpenRatio: 0.0,
      hasModestyPanel: true,
      hasCableGrommet: true,
      hasMonitorRiser: true,
      topMaterial: 'plastic-molded',
      topColor: '#ca4b16',
      frameMaterial: 'plastic-molded',
      frameColor: '#e6dac4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      roughness: 0.24,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.02,
      colorVariation: 0.02,
    },
  },
  {
    id: 'steampunk-drafting-desk',
    name: 'Escrivaninha Oficina Steampunk',
    description: 'Escrivaninha de engenheiro em mogno e ferro fundido com duplo gaveteiro, engrenagens laterais e manômetro.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-steampunk-drafting',
    parameters: {
      deskStyle: 'double-pedestal',
      widthMeters: 1.65,
      depthMeters: 0.78,
      heightMeters: 0.76,
      topThicknessMeters: 0.04,
      bevelMeters: 0.006,
      pedestalWidthMeters: 0.4,
      drawerCount: 3,
      drawerOpenRatio: 0.15,
      hasModestyPanel: true,
      hasCableGrommet: true,
      hasMonitorRiser: false,
      topMaterial: 'wood-dark',
      topColor: '#522c19',
      frameMaterial: 'metal-iron',
      frameColor: '#322d2a',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.38,
      textureScale: 1.2,
      finish: 'satin',
      wearRatio: 0.16,
      colorVariation: 0.06,
    },
  },
  {
    id: 'standing-motorized-oak',
    name: 'Standing Desk Motorizada Carvalho',
    description: 'Estação elevatória com colunas telescópicas em T de aço preto, painel digital frontal, calha de cabos e tampo em carvalho.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-standing-motorized-oak',
    parameters: {
      deskStyle: 'standing-sit-stand',
      widthMeters: 1.5,
      depthMeters: 0.72,
      heightMeters: 1.06,
      topThicknessMeters: 0.032,
      bevelMeters: 0.004,
      hasModestyPanel: false,
      hasCableGrommet: true,
      hasMonitorRiser: true,
      hasHutch: false,
      hasCableTray: true,
      topMaterial: 'wood-light',
      topColor: '#c69d6d',
      frameMaterial: 'metal-iron',
      frameColor: '#1f2329',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#9aa3ad',
      roughness: 0.44,
      textureScale: 1.2,
      finish: 'satin',
      wearRatio: 0.04,
      colorVariation: 0.04,
    },
  },
  {
    id: 'credenza-hutch-library',
    name: 'Escrivaninha Biblioteca com Estante Superior',
    description: 'Mesa dupla em nogueira com estante superior de três nichos, gaveteiros simétricos, calha oculta de cabos e ferragens em latão.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'desk-credenza-hutch-library',
    parameters: {
      deskStyle: 'double-pedestal',
      widthMeters: 1.65,
      depthMeters: 0.72,
      heightMeters: 0.76,
      topThicknessMeters: 0.036,
      bevelMeters: 0.004,
      pedestalWidthMeters: 0.38,
      drawerCount: 3,
      drawerOpenRatio: 0.0,
      hasModestyPanel: true,
      hasCableGrommet: true,
      hasMonitorRiser: false,
      hasHutch: true,
      hasCableTray: true,
      topMaterial: 'wood-dark',
      topColor: '#5c3c27',
      frameMaterial: 'wood-dark',
      frameColor: '#4e3220',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.44,
      textureScale: 1.3,
      finish: 'satin',
      wearRatio: 0.06,
      colorVariation: 0.05,
    },
  },
] as const;

export function createDefaultDeskRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<DeskParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: DESK_GENERATOR_ID,
    generatorVersion: DESK_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    presetId: 'home-office-oak',
    parameters: { ...DESK_DEFAULT_PARAMETERS },
  });
}

export function validateDeskSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];

  const deskStyle = String(parameters['deskStyle']);
  const width = Number(parameters['widthMeters']);
  const depth = Number(parameters['depthMeters']);
  const height = Number(parameters['heightMeters']);
  const topT = Number(parameters['topThicknessMeters']);
  const bevel = Number(parameters['bevelMeters']);
  const pedW = Number(parameters['pedestalWidthMeters']);
  const returnLen = Number(parameters['returnLengthMeters']);
  const hasHutch = parameters['hasHutch'] === true;

  if (bevel > topT * 0.42) {
    diagnostics.push({
      code: 'DESK_BEVEL_EXCEEDS_THICKNESS',
      severity: 'error',
      path: 'parameters.bevelMeters',
      relatedPaths: ['parameters.topThicknessMeters'],
      message: `O chanfro do tampo (${(bevel * 1000).toFixed(0)} mm) excede 42% da espessura do tampo (${(topT * 1000).toFixed(0)} mm).`,
      hint: `Reduza o Chanfro para no máximo ${(topT * 0.42).toFixed(3)} m ou aumente a Espessura do Tampo.`,
    });
  }

  const kneeHeight = height - topT;
  if (kneeHeight < 0.58) {
    diagnostics.push({
      code: 'DESK_KNEE_HEIGHT_TOO_LOW',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.topThicknessMeters'],
      message: `A altura livre sob o tampo (${kneeHeight.toFixed(2)} m) ficou abaixo do mínimo ergonômico de 0,58 m para as pernas.`,
      hint: `Aumente a Altura da Escrivaninha para pelo menos ${(topT + 0.58).toFixed(2)} m ou reduza a Espessura do Tampo.`,
    });
  }

  if (deskStyle !== 'standing-sit-stand' && height > 0.86) {
    diagnostics.push({
      code: 'DESK_NON_STANDING_TOO_TALL',
      severity: 'error',
      path: 'parameters.heightMeters',
      relatedPaths: ['parameters.deskStyle'],
      message: `Mesas fixas com altura de ${height.toFixed(2)} m ultrapassam o limite ergonômico sentado (0,86 m).`,
      hint: 'Mude a Arquitetura da Escrivaninha para "Motorized Standing Desk" ou reduza a Altura para no máximo 0,85 m.',
    });
  }

  const kneeWidth = computeDeskKneeClearanceWidth(deskStyle, width, pedW);
  if (kneeWidth < 0.5) {
    const neededW =
      deskStyle === 'double-pedestal'
        ? pedW * 2 + 0.54
        : hasDeskPedestal(deskStyle)
          ? pedW + 0.59
          : 0.68;
    diagnostics.push({
      code: 'DESK_KNEE_WIDTH_TOO_NARROW',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.pedestalWidthMeters', 'parameters.deskStyle'],
      message: `O vão livre para as pernas (${kneeWidth.toFixed(2)} m) ficou abaixo do mínimo ergonômico de 0,50 m com a configuração atual de gaveteiro.`,
      hint: `Aumente a Largura da Escrivaninha para pelo menos ${neededW.toFixed(2)} m ou reduza a Largura do Gaveteiro.`,
    });
  }

  if (deskStyle === 'l-shaped' && returnLen < depth + 0.25) {
    diagnostics.push({
      code: 'DESK_RETURN_TOO_SHORT',
      severity: 'error',
      path: 'parameters.returnLengthMeters',
      relatedPaths: ['parameters.depthMeters'],
      message: `A ala lateral em L (${returnLen.toFixed(2)} m) precisa exceder a profundidade principal (${depth.toFixed(2)} m) em pelo menos 25 cm.`,
      hint: `Aumente o Comprimento da Ala em L para pelo menos ${(depth + 0.25).toFixed(2)} m ou reduza a Profundidade.`,
    });
  }

  if (hasHutch && (deskStyle === 'l-shaped' || deskStyle === 'standing-sit-stand')) {
    diagnostics.push({
      code: 'DESK_HUTCH_UNSUPPORTED_STYLE',
      severity: 'error',
      path: 'parameters.hasHutch',
      relatedPaths: ['parameters.deskStyle'],
      message: `A estante superior não é compatível com mesas ${deskStyle === 'l-shaped' ? 'em L' : 'elevatórias motorizadas'}.`,
      hint: 'Desative a Estante Superior ou selecione uma arquitetura fixa reta.',
    });
  }

  if (hasHutch && width < 1.0) {
    diagnostics.push({
      code: 'DESK_HUTCH_TOO_NARROW',
      severity: 'error',
      path: 'parameters.hasHutch',
      relatedPaths: ['parameters.widthMeters'],
      message: `Uma escrivaninha de ${width.toFixed(2)} m é estreita demais para comportar a estante superior com nichos (mínimo 1,00 m).`,
      hint: 'Aumente a Largura da Escrivaninha para pelo menos 1,00 m ou desative a Estante Superior.',
    });
  }

  return diagnostics;
}
