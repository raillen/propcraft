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

export const ROUTER_GENERATOR_ID = 'electronics.router';
export const ROUTER_GENERATOR_VERSION = 1;

export type RouterStyle =
  | 'consumer-desktop'
  | 'mesh-cylinder'
  | 'gaming-spider'
  | 'rackmount-1u'
  | 'retro-modem';

export const ROUTER_MIN_RACKMOUNT_WIDTH_METERS = 0.42;
export const ROUTER_MAX_RACKMOUNT_HEIGHT_METERS = 0.068;
export const ROUTER_MIN_MESH_HEIGHT_METERS = 0.12;
export const ROUTER_MAX_MESH_FOOTPRINT_DIFF_METERS = 0.03;
export const ROUTER_MIN_GAMING_ANTENNAS = 4;

export interface RouterParameters extends ParameterRecord {
  readonly routerStyle: RouterStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly antennaCount: number;
  readonly antennaAngleDegrees: number;
  readonly portCount: number;
  readonly hasDisplayScreen: boolean;
  readonly hasHeatSinkFins: boolean;
  readonly isPoweredLit: boolean;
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

const BODY_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Matte ABS Polymer', weight: 3.4 },
  { value: 'metal-iron', label: 'Powder-Coated Steel', weight: 2.2 },
  { value: 'metal-steel', label: 'Brushed Aluminum', weight: 1.6 },
  { value: 'metal-painted', label: 'Painted Metal', weight: 1.2 },
  { value: 'wood-dark', label: 'Walnut Veneer', weight: 0.5 },
] as const;

const ACCENT_MATERIAL_CHOICES = [
  { value: 'metal-iron', label: 'Matte Alloy / Trim', weight: 2.8 },
  { value: 'plastic-molded', label: 'Paddle Polymer', weight: 2.4 },
  { value: 'metal-steel', label: 'Brushed Steel Brackets', weight: 1.8 },
  { value: 'metal-painted', label: 'Anodized / Painted Trim', weight: 1.4 },
  { value: 'metal-chrome', label: 'Chrome Collars', weight: 1.2 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 0.9 },
] as const;

const FINISH_CHOICES = [
  { value: 'matte', label: 'Matte', weight: 3.0 },
  { value: 'satin', label: 'Satin', weight: 2.6 },
  { value: 'gloss', label: 'Gloss', weight: 1.0 },
  { value: 'raw', label: 'Raw', weight: 0.4 },
] as const;

export const ROUTER_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'routerStyle',
    type: 'enum',
    label: 'Router Architecture',
    description:
      'Enclosure format: wedge dual-band consumer desktop, cylindrical mesh node, faceted spider gaming router, 19-inch rackmount 1U switch, or classic vertical ADSL modem.',
    defaultValue: 'consumer-desktop',
    choices: [
      { value: 'consumer-desktop', label: 'Consumer Desktop', weight: 3.2 },
      { value: 'mesh-cylinder', label: 'Mesh Cylinder Node', weight: 2.2 },
      { value: 'gaming-spider', label: 'Gaming Spider', weight: 2.0 },
      { value: 'rackmount-1u', label: 'Rackmount 1U (19")', weight: 1.6 },
      { value: 'retro-modem', label: 'Retro Vertical Modem', weight: 1.6 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Enclosure Width',
    description: 'Chassis width in meters (0.06..0.48 m).',
    unit: 'm',
    min: 0.06,
    max: 0.48,
    step: 0.01,
    defaultValue: 0.24,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['routerStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Enclosure Depth',
    description: 'Front-to-back depth in meters.',
    unit: 'm',
    min: 0.1,
    max: 0.28,
    step: 0.01,
    defaultValue: 0.16,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['routerStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Enclosure Height',
    description: 'Main body height excluding upright antennas.',
    unit: 'm',
    min: 0.032,
    max: 0.26,
    step: 0.004,
    defaultValue: 0.044,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['routerStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'antennaCount',
    type: 'int',
    label: 'External Antennas',
    description: 'Number of articulated external whip/blade antennas (0 for internal mesh nodes).',
    min: 0,
    max: 6,
    step: 1,
    defaultValue: 4,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'uniform',
    visibleWhen: (p) => p['routerStyle'] !== 'mesh-cylinder',
    dependencies: ['routerStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'antennaAngleDegrees',
    type: 'int',
    label: 'Antenna Flare Angle',
    description: 'Outward tilt angle for side and outer antennas.',
    unit: 'deg',
    min: 0,
    max: 45,
    step: 5,
    defaultValue: 15,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'triangular',
    visibleWhen: (p) => (p['antennaCount'] as number | undefined) !== 0,
    dependencies: ['antennaCount'],
    subSeedComponent: 'details',
  },
  {
    key: 'portCount',
    type: 'int',
    label: 'Ethernet RJ45 Ports',
    description: 'Number of Ethernet / WAN sockets on rear or front rack panel.',
    min: 2,
    max: 12,
    step: 1,
    defaultValue: 5,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'uniform',
    subSeedComponent: 'details',
  },
  {
    key: 'hasDisplayScreen',
    type: 'bool',
    label: 'Front OLED Status Screen',
    description: 'Adds a framed front OLED telemetry display panel (not used on classic retro ADSL modems).',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['routerStyle'] !== 'retro-modem',
    dependencies: ['routerStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasHeatSinkFins',
    type: 'bool',
    label: 'Anodized Heatsink Fins',
    description: 'Replaces flat top cooling louvers with tall CNC extruded aluminum heatsink fins (desktop and gaming routers).',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) =>
      p['routerStyle'] !== 'mesh-cylinder' &&
      p['routerStyle'] !== 'rackmount-1u' &&
      p['routerStyle'] !== 'retro-modem',
    dependencies: ['routerStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredLit',
    type: 'bool',
    label: 'Active Status LEDs',
    description: 'Enables glowing telemetry strip and port link indicators.',
    defaultValue: true,
    trueWeight: 0.85,
    group: 'details',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'bodyMaterial',
    type: 'material',
    label: 'Chassis Material',
    description: 'Primary housing material.',
    defaultValue: 'plastic-molded',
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
    description: 'Base albedo tint for the router enclosure.',
    defaultValue: '#1f242c',
    palette: ['#1f242c', '#eaedf2', '#353d47', '#2b475c', '#522c19'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentMaterial',
    type: 'material',
    label: 'Antennas & Louver Material',
    description: 'Material for antennas, brackets, feet, and vent louvers.',
    defaultValue: 'metal-iron',
    choices: ACCENT_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'accentColor',
    type: 'color',
    label: 'Antennas & Trim Color',
    description: 'Base tint for antennas and hardware accents.',
    defaultValue: '#47505c',
    palette: ['#47505c', '#181c22', '#c83e2b', '#c49844', '#ccd3da'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global surface roughness.',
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
    description: 'Procedural surface grain scale.',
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
    description: 'Global surface sheen.',
    defaultValue: 'matte',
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
    description: 'Surface scuffing and patina.',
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
    description: 'Subtle surface tonal variation.',
    min: 0,
    max: 0.35,
    step: 0.02,
    defaultValue: 0.02,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
] as const;

export const ROUTER_DEFAULT_PARAMETERS: RouterParameters = {
  routerStyle: 'consumer-desktop',
  widthMeters: 0.24,
  depthMeters: 0.16,
  heightMeters: 0.044,
  antennaCount: 4,
  antennaAngleDegrees: 15,
  portCount: 5,
  hasDisplayScreen: false,
  hasHeatSinkFins: false,
  isPoweredLit: true,
  bodyMaterial: 'plastic-molded',
  bodyColor: '#1f242c',
  accentMaterial: 'metal-iron',
  accentColor: '#47505c',
  roughness: 0.36,
  textureScale: 1.0,
  finish: 'matte',
  wearRatio: 0.04,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateRouterSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<RouterParameters>;
  const routerStyle: RouterStyle = p.routerStyle ?? 'consumer-desktop';
  const widthMeters = readNumber(p.widthMeters, ROUTER_DEFAULT_PARAMETERS.widthMeters);
  const depthMeters = readNumber(p.depthMeters, ROUTER_DEFAULT_PARAMETERS.depthMeters);
  const heightMeters = readNumber(p.heightMeters, ROUTER_DEFAULT_PARAMETERS.heightMeters);
  const antennaCount = Math.round(readNumber(p.antennaCount, ROUTER_DEFAULT_PARAMETERS.antennaCount));

  if (routerStyle === 'mesh-cylinder' && antennaCount > 0) {
    diagnostics.push({
      code: 'ROUTER_MESH_NO_ANTENNAS',
      severity: 'error',
      path: 'parameters.antennaCount',
      relatedPaths: ['parameters.routerStyle'],
      message: `Nós Wi-Fi cilíndricos ("mesh-cylinder") utilizam matriz de antenas internas e exigem 0 antenas externas (atual ${antennaCount}).`,
      hint: 'Zere a contagem de antenas para 0 ou alterne para "Consumer Desktop" / "Gaming Spider".',
    });
  }

  if (routerStyle === 'gaming-spider' && antennaCount < ROUTER_MIN_GAMING_ANTENNAS) {
    diagnostics.push({
      code: 'ROUTER_GAMING_MIN_ANTENNAS',
      severity: 'error',
      path: 'parameters.antennaCount',
      relatedPaths: ['parameters.routerStyle'],
      message: `Roteadores "gaming-spider" exigem pelo menos ${ROUTER_MIN_GAMING_ANTENNAS} antenas externas (atual ${antennaCount}).`,
      hint: 'Aumente a quantidade de antenas para >= 4 ou selecione "Consumer Desktop".',
    });
  }

  if (
    routerStyle !== 'mesh-cylinder' &&
    antennaCount > 2 &&
    widthMeters < antennaCount * 0.032
  ) {
    diagnostics.push({
      code: 'ROUTER_ANTENNA_SPACING',
      severity: 'error',
      path: 'parameters.widthMeters',
      relatedPaths: ['parameters.antennaCount', 'parameters.routerStyle'],
      message: `A largura de ${widthMeters.toFixed(2)} m não comporta ${antennaCount} antenas externas com folga mínima de montagem (${(antennaCount * 0.032).toFixed(2)} m).`,
      hint: 'Aumente a largura do chassi ou reduza a quantidade de antenas externas.',
    });
  }

  if (
    routerStyle === 'rackmount-1u' &&
    (widthMeters < ROUTER_MIN_RACKMOUNT_WIDTH_METERS || heightMeters > ROUTER_MAX_RACKMOUNT_HEIGHT_METERS)
  ) {
    diagnostics.push({
      code: 'ROUTER_RACKMOUNT_DIMENSIONS',
      severity: 'error',
      path: widthMeters < ROUTER_MIN_RACKMOUNT_WIDTH_METERS ? 'parameters.widthMeters' : 'parameters.heightMeters',
      relatedPaths: ['parameters.routerStyle', 'parameters.widthMeters', 'parameters.heightMeters'],
      message: `Chassi rack 1U (19") exige largura mínima de ${ROUTER_MIN_RACKMOUNT_WIDTH_METERS.toFixed(2)} m e altura máxima de ${ROUTER_MAX_RACKMOUNT_HEIGHT_METERS.toFixed(3)} m (atual ${widthMeters.toFixed(2)} m × ${heightMeters.toFixed(3)} m).`,
      hint: 'Ajuste largura >= 0,42 m e altura <= 0,068 m ou alterne para "Consumer Desktop".',
    });
  }

  if (
    routerStyle === 'mesh-cylinder' &&
    (heightMeters < ROUTER_MIN_MESH_HEIGHT_METERS ||
      Math.abs(widthMeters - depthMeters) > ROUTER_MAX_MESH_FOOTPRINT_DIFF_METERS)
  ) {
    diagnostics.push({
      code: 'ROUTER_MESH_PROPORTIONS',
      severity: 'error',
      path: heightMeters < ROUTER_MIN_MESH_HEIGHT_METERS ? 'parameters.heightMeters' : 'parameters.widthMeters',
      relatedPaths: ['parameters.depthMeters', 'parameters.routerStyle'],
      message: `O nó "mesh-cylinder" exige altura mínima de ${ROUTER_MIN_MESH_HEIGHT_METERS.toFixed(2)} m e base circular (diferença entre largura e profundidade <= ${ROUTER_MAX_MESH_FOOTPRINT_DIFF_METERS.toFixed(2)} m).`,
      hint: 'Defina altura >= 0,12 m e mantenha largura e profundidade próximas.',
    });
  }

  if (routerStyle === 'retro-modem' && p.hasDisplayScreen === true) {
    diagnostics.push({
      code: 'ROUTER_RETRO_NO_DISPLAY',
      severity: 'error',
      path: 'parameters.hasDisplayScreen',
      relatedPaths: ['parameters.routerStyle'],
      message:
        'Modems ADSL verticais clássicos ("retro-modem") utilizam apenas LEDs discretos e não suportam visor OLED frontal.',
      hint: 'Desative "hasDisplayScreen" ou alterne para "Consumer Desktop", "Mesh Cylinder Node" ou "Gaming Spider".',
    });
  }

  if (
    (routerStyle === 'mesh-cylinder' ||
      routerStyle === 'rackmount-1u' ||
      routerStyle === 'retro-modem') &&
    p.hasHeatSinkFins === true
  ) {
    diagnostics.push({
      code: 'ROUTER_STYLE_NO_HEATSINK_FINS',
      severity: 'error',
      path: 'parameters.hasHeatSinkFins',
      relatedPaths: ['parameters.routerStyle'],
      message: `A arquitetura "${routerStyle}" possui perfil fechado/rack e não comporta aletas externas de dissipador no topo.`,
      hint: 'Desative "hasHeatSinkFins" ou escolha "Consumer Desktop" ou "Gaming Spider".',
    });
  }

  return diagnostics;
}

export interface RouterPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<RouterParameters>;
}

export const ROUTER_PRESETS: readonly RouterPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Roteador dual-band neutro em cunha fosca com 4 antenas articuladas, barra LED ativa e sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'router-base-neutral-01',
    parameters: {
      routerStyle: 'consumer-desktop',
      widthMeters: 0.24,
      depthMeters: 0.16,
      heightMeters: 0.044,
      antennaCount: 4,
      antennaAngleDegrees: 15,
      portCount: 5,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1f242c',
      accentMaterial: 'metal-iron',
      accentColor: '#47505c',
      roughness: 0.36,
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'dualband-home-ax',
    name: 'Roteador Dual-Band 4 Antenas',
    description:
      'Sleek matte-black Wi-Fi 6 consumer router with top cooling louvers, 4 flared paddle antennas, and cyan telemetry bar.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'router-dualband-02',
    parameters: {
      routerStyle: 'consumer-desktop',
      widthMeters: 0.25,
      depthMeters: 0.16,
      heightMeters: 0.044,
      antennaCount: 4,
      antennaAngleDegrees: 20,
      portCount: 5,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#181c23',
      accentMaterial: 'plastic-molded',
      accentColor: '#303742',
      roughness: 0.34,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'mesh-tower-white',
    name: 'Nó Wi-Fi Mesh Cilíndrico',
    description:
      'Clean matte-white vertical cylindrical mesh node with recessed top cooling ring and continuous LED status band.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'router-mesh-03',
    parameters: {
      routerStyle: 'mesh-cylinder',
      widthMeters: 0.12,
      depthMeters: 0.12,
      heightMeters: 0.21,
      antennaCount: 0,
      antennaAngleDegrees: 0,
      portCount: 3,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#eceff3',
      accentMaterial: 'metal-steel',
      accentColor: '#aeb6c2',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.0,
    },
  },
  {
    id: 'gaming-hex-router',
    name: 'Roteador Gamer Hex-Antena',
    description:
      'Angular spider-wing gaming router with 6 splayed high-gain paddle antennas, thermal gill vents, and red trim.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'router-gaming-hex-04',
    parameters: {
      routerStyle: 'gaming-spider',
      widthMeters: 0.28,
      depthMeters: 0.24,
      heightMeters: 0.06,
      antennaCount: 6,
      antennaAngleDegrees: 25,
      portCount: 8,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1a1e25',
      accentMaterial: 'metal-painted',
      accentColor: '#b83226',
      roughness: 0.42,
      finish: 'matte',
      wearRatio: 0.04,
    },
  },
  {
    id: 'rackmount-switch-1u',
    name: 'Roteador Rack 1U 19"',
    description:
      '19-inch rackmount enterprise router/switch chassis with left/right steel L-ears and 10 front RJ45/SFP bays.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'router-rackmount-1u-05',
    parameters: {
      routerStyle: 'rackmount-1u',
      widthMeters: 0.45,
      depthMeters: 0.22,
      heightMeters: 0.044,
      antennaCount: 2,
      antennaAngleDegrees: 0,
      portCount: 10,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#2c323b',
      accentMaterial: 'metal-steel',
      accentColor: '#98a1ad',
      roughness: 0.38,
      finish: 'matte',
      wearRatio: 0.08,
    },
  },
  {
    id: 'retro-adsl-vertical',
    name: 'Modem ADSL Vertical Clássico',
    description:
      'Classic 2000s upright slim tower modem on flared desk cradle with vertical LED dot matrix and rear whip antenna.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'router-retro-adsl-06',
    parameters: {
      routerStyle: 'retro-modem',
      widthMeters: 0.08,
      depthMeters: 0.16,
      heightMeters: 0.19,
      antennaCount: 1,
      antennaAngleDegrees: 5,
      portCount: 4,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#d4ccc0',
      accentMaterial: 'metal-iron',
      accentColor: '#3e4551',
      roughness: 0.46,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
  {
    id: 'atompunk-subspace-relay',
    name: 'Repetidor Subespacial Atompunk',
    description:
      'Estação repetidora Space-Age em esmalte creme com friso contínuo cromado, indicadores âmbar e antenas telescópicas.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'router-atompunk-07',
    parameters: {
      routerStyle: 'consumer-desktop',
      widthMeters: 0.25,
      depthMeters: 0.16,
      heightMeters: 0.052,
      antennaCount: 3,
      antennaAngleDegrees: 15,
      portCount: 4,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      accentMaterial: 'metal-chrome',
      accentColor: '#ccd3da',
      roughness: 0.24,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-aether-transceiver',
    name: 'Transceptor de Éter Steampunk',
    description:
      'Comutador de telégrafo vitoriano em mogno com hastes de cobre, cantoneiras rebitadas, engrenagem lateral e manômetro.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'router-steampunk-08',
    parameters: {
      routerStyle: 'consumer-desktop',
      widthMeters: 0.26,
      depthMeters: 0.17,
      heightMeters: 0.06,
      antennaCount: 4,
      antennaAngleDegrees: 10,
      portCount: 4,
      isPoweredLit: true,
      bodyMaterial: 'wood-dark',
      bodyColor: '#522c19',
      accentMaterial: 'fantasy-ornate',
      accentColor: '#c49844',
      roughness: 0.42,
      finish: 'satin',
      wearRatio: 0.18,
    },
  },
  {
    id: 'wifi7-oled-heatsink',
    name: 'Roteador Tri-Band Wi-Fi 7 OLED',
    description:
      'Flagship brushed-titanium Wi-Fi 7 studio router with anodized top heatsink fins, 6 flared antennas, brass SMA collars, and live front OLED diagnostics screen.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'router-wifi7-oled-09',
    parameters: {
      routerStyle: 'consumer-desktop',
      widthMeters: 0.28,
      depthMeters: 0.17,
      heightMeters: 0.052,
      antennaCount: 6,
      antennaAngleDegrees: 20,
      portCount: 6,
      hasDisplayScreen: true,
      hasHeatSinkFins: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#2c333d',
      accentMaterial: 'metal-painted',
      accentColor: '#c49844',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'mesh-tower-oled',
    name: 'Nó Mesh Cilíndrico com Visor',
    description:
      'Matte-charcoal cylindrical Wi-Fi mesh tower featuring a brushed steel top cooling cap, wraparound LED collar, and front OLED network readout.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'router-mesh-oled-10',
    parameters: {
      routerStyle: 'mesh-cylinder',
      widthMeters: 0.13,
      depthMeters: 0.13,
      heightMeters: 0.22,
      antennaCount: 0,
      antennaAngleDegrees: 0,
      portCount: 4,
      hasDisplayScreen: true,
      hasHeatSinkFins: false,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#222730',
      accentMaterial: 'metal-steel',
      accentColor: '#98a1ad',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
] as const;

export function createDefaultRouterRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<RouterParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: ROUTER_GENERATOR_ID,
    generatorVersion: ROUTER_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...ROUTER_DEFAULT_PARAMETERS },
  });
}
