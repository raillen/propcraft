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

export const BLENDER_GENERATOR_ID = 'appliances.blender';
export const BLENDER_GENERATOR_VERSION = 1;

export type BlenderStyle =
  | 'classic-tall'
  | 'high-power-pro'
  | 'retro-beehive'
  | 'personal-cup'
  | 'vacuum-quiet-shield';

export type BlenderJarMaterial = 'glass' | 'plastic';

export const BLENDER_PERSONAL_MAX_HEIGHT_METERS = 0.38;
export const BLENDER_PERSONAL_MAX_WIDTH_METERS = 0.18;
export const BLENDER_PRO_MIN_HEIGHT_METERS = 0.38;
export const BLENDER_PRO_MIN_WIDTH_METERS = 0.16;
export const BLENDER_MIN_FOOTPRINT_RATIO = 0.32;

export interface BlenderParameters extends ParameterRecord {
  readonly blenderStyle: BlenderStyle;
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly jarMaterial: BlenderJarMaterial;
  readonly fillRatio: number;
  readonly fillColor: string;
  readonly hasLidCap: boolean;
  readonly hasTamperStick: boolean;
  readonly isPoweredLit: boolean;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly hardwareMaterial: MaterialPresetId;
  readonly hardwareColor: string;
  readonly roughness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
  readonly colorVariation: number;
}

const BODY_MATERIAL_CHOICES = [
  { value: 'metal-steel', label: 'Brushed Stainless Steel', weight: 3.2 },
  { value: 'metal-chrome', label: 'Polished Die-Cast Chrome', weight: 2.4 },
  { value: 'metal-painted', label: 'Painted Enamel', weight: 2.2 },
  { value: 'plastic-molded', label: 'Matte Appliance Polymer', weight: 2.6 },
  { value: 'metal-iron', label: 'Dark Anodized Metal', weight: 1.4 },
] as const;

const HARDWARE_MATERIAL_CHOICES = [
  { value: 'plastic-molded', label: 'Black Polymer Collar & Lid', weight: 3.2 },
  { value: 'metal-chrome', label: 'Chrome Dial & Switches', weight: 2.2 },
  { value: 'metal-iron', label: 'Dark Alloy Trim', weight: 1.6 },
  { value: 'metal-steel', label: 'Brushed Steel', weight: 1.4 },
  { value: 'fantasy-ornate', label: 'Aged Brass', weight: 0.6 },
] as const;

const FINISH_CHOICES = [
  { value: 'gloss', label: 'Gloss', weight: 3.0 },
  { value: 'satin', label: 'Satin', weight: 2.8 },
  { value: 'matte', label: 'Matte', weight: 1.6 },
  { value: 'raw', label: 'Raw', weight: 0.3 },
] as const;

export const BLENDER_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'blenderStyle',
    type: 'enum',
    label: 'Blender Architecture',
    description:
      'Countertop blender style: classic glass pitcher, commercial high-power pro, 1950s chrome beehive, compact personal bullet cup, or quiet-shield café enclosure.',
    defaultValue: 'classic-tall',
    choices: [
      { value: 'classic-tall', label: 'Classic Tall Pitcher', weight: 3.2 },
      { value: 'high-power-pro', label: 'High-Power Pro Station', weight: 2.4 },
      { value: 'retro-beehive', label: 'Retro 1950s Beehive', weight: 1.8 },
      { value: 'personal-cup', label: 'Personal Sport Bullet', weight: 1.8 },
      { value: 'vacuum-quiet-shield', label: 'Café Quiet-Shield Dome', weight: 1.4 },
    ],
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'topology',
  },
  {
    key: 'widthMeters',
    type: 'float',
    label: 'Base Width',
    description: 'Motor base width in meters.',
    unit: 'm',
    min: 0.12,
    max: 0.26,
    step: 0.01,
    defaultValue: 0.18,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['blenderStyle', 'heightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'depthMeters',
    type: 'float',
    label: 'Base Depth',
    description: 'Motor base front-to-back depth in meters.',
    unit: 'm',
    min: 0.12,
    max: 0.26,
    step: 0.01,
    defaultValue: 0.18,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['blenderStyle', 'heightMeters'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'heightMeters',
    type: 'float',
    label: 'Total Height',
    description: 'Overall assembled blender height from base feet to top cap in meters.',
    unit: 'm',
    min: 0.28,
    max: 0.52,
    step: 0.02,
    defaultValue: 0.4,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['blenderStyle'],
    subSeedComponent: 'dimensions',
  },
  {
    key: 'jarMaterial',
    type: 'enum',
    label: 'Pitcher Vessel Material',
    description: 'Translucent borosilicate glass or shatterproof Tritan polymer jar.',
    defaultValue: 'glass',
    choices: [
      { value: 'glass', label: 'Borosilicate Glass', weight: 3.0 },
      { value: 'plastic', label: 'Clear Tritan Polymer', weight: 2.0 },
    ],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'fillRatio',
    type: 'float',
    label: 'Smoothie Fill Level',
    description: 'Liquid contents inside the pitcher (0.0 empty to 0.85 filled).',
    min: 0,
    max: 0.85,
    step: 0.05,
    defaultValue: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'details',
  },
  {
    key: 'fillColor',
    type: 'color',
    label: 'Liquid / Smoothie Color',
    description: 'Color of the smoothie or blended contents inside the pitcher.',
    defaultValue: '#e05a47',
    palette: ['#e05a47', '#f59e0b', '#65a30d', '#9333ea', '#78350f'],
    group: 'details',
    affects: 'material',
    randomPolicy: 'uniform',
    visibleWhen: (p) => Number(p['fillRatio'] ?? 0) > 0,
    dependencies: ['fillRatio'],
    subSeedComponent: 'details',
  },
  {
    key: 'hasLidCap',
    type: 'bool',
    label: 'Fitted Lid & Filler Cap',
    description: 'Places the sealed lid and center measuring plug atop the pitcher.',
    defaultValue: true,
    trueWeight: 0.94,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'details',
  },
  {
    key: 'hasTamperStick',
    type: 'bool',
    label: 'Pro Tamper Wand',
    description: 'Inserts a commercial smoothie tamper rod through the center lid opening (high-power-pro only).',
    defaultValue: false,
    trueWeight: 0.35,
    group: 'details',
    affects: 'geometry',
    randomPolicy: 'weighted',
    visibleWhen: (p) => p['blenderStyle'] === 'high-power-pro',
    dependencies: ['blenderStyle'],
    subSeedComponent: 'details',
  },
  {
    key: 'isPoweredLit',
    type: 'bool',
    label: 'LED Speed Halo & Status',
    description: 'Illuminates the rotary dial halo or power status LED on the motor base.',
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
    label: 'Motor Base Material',
    description: 'Exterior motor base housing material.',
    defaultValue: 'metal-steel',
    choices: BODY_MATERIAL_CHOICES,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Motor Base Color',
    description: 'Motor base housing tint.',
    defaultValue: '#cfd4dc',
    palette: ['#cfd4dc', '#1f242c', '#9eb1a5', '#e6dac4', '#b83c2c'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'hardwareMaterial',
    type: 'material',
    label: 'Lid, Collar & Dial Material',
    description: 'Material for coupling collar, lid, handle grip, and speed dial.',
    defaultValue: 'plastic-molded',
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
    description: 'Tint for lid, coupling ring, handle grip, and knobs.',
    defaultValue: '#1d222a',
    palette: ['#1d222a', '#ccd3da', '#3c434f', '#c49844', '#eaecef'],
    group: 'materials',
    affects: 'material',
    randomPolicy: 'uniform',
    subSeedComponent: 'materials',
  },
  {
    key: 'roughness',
    type: 'float',
    label: 'Surface Roughness',
    description: 'Global motor housing surface roughness.',
    min: 0.14,
    max: 0.85,
    step: 0.02,
    defaultValue: 0.28,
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
    description: 'Global motor housing finish.',
    defaultValue: 'gloss',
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
    description: 'Kitchen prep wear and minor base scuffing.',
    min: 0,
    max: 0.85,
    step: 0.05,
    defaultValue: 0.05,
    group: 'materials',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'wear',
  },
  {
    key: 'colorVariation',
    type: 'float',
    label: 'Color Variation',
    description: 'Subtle tonal variation on the motor housing.',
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

export const BLENDER_DEFAULT_PARAMETERS: BlenderParameters = {
  blenderStyle: 'classic-tall',
  widthMeters: 0.18,
  depthMeters: 0.18,
  heightMeters: 0.4,
  jarMaterial: 'glass',
  fillRatio: 0.35,
  fillColor: '#e05a47',
  hasLidCap: true,
  hasTamperStick: false,
  isPoweredLit: true,
  bodyMaterial: 'metal-steel',
  bodyColor: '#cfd4dc',
  hardwareMaterial: 'plastic-molded',
  hardwareColor: '#1d222a',
  roughness: 0.28,
  textureScale: 1.0,
  finish: 'gloss',
  wearRatio: 0.05,
  colorVariation: 0.02,
};

function readNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function validateBlenderSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const p = parameters as Partial<BlenderParameters>;
  const blenderStyle: BlenderStyle = p.blenderStyle ?? 'classic-tall';
  const widthMeters = readNumber(p.widthMeters, BLENDER_DEFAULT_PARAMETERS.widthMeters);
  const depthMeters = readNumber(p.depthMeters, BLENDER_DEFAULT_PARAMETERS.depthMeters);
  const heightMeters = readNumber(p.heightMeters, BLENDER_DEFAULT_PARAMETERS.heightMeters);

  if (
    blenderStyle === 'personal-cup' &&
    (heightMeters > BLENDER_PERSONAL_MAX_HEIGHT_METERS ||
      widthMeters > BLENDER_PERSONAL_MAX_WIDTH_METERS)
  ) {
    diagnostics.push({
      code: 'BLENDER_PERSONAL_MAX_DIMENSIONS',
      severity: 'error',
      path:
        heightMeters > BLENDER_PERSONAL_MAX_HEIGHT_METERS
          ? 'parameters.heightMeters'
          : 'parameters.widthMeters',
      relatedPaths: ['parameters.blenderStyle'],
      message: `O mini liquidificador individual ("personal-cup") tem copo compacto limitado a ${BLENDER_PERSONAL_MAX_HEIGHT_METERS.toFixed(2)} m de altura e ${BLENDER_PERSONAL_MAX_WIDTH_METERS.toFixed(2)} m de largura.`,
      hint: 'Reduza "heightMeters <= 0,38 m" e "widthMeters <= 0,18 m" ou escolha "classic-tall".',
    });
  }

  if (
    (blenderStyle === 'high-power-pro' || blenderStyle === 'vacuum-quiet-shield') &&
    (heightMeters < BLENDER_PRO_MIN_HEIGHT_METERS ||
      widthMeters < BLENDER_PRO_MIN_WIDTH_METERS)
  ) {
    diagnostics.push({
      code: 'BLENDER_PRO_MIN_DIMENSIONS',
      severity: 'error',
      path:
        heightMeters < BLENDER_PRO_MIN_HEIGHT_METERS
          ? 'parameters.heightMeters'
          : 'parameters.widthMeters',
      relatedPaths: ['parameters.blenderStyle'],
      message: `A arquitetura "${blenderStyle}" exige pelo menos ${BLENDER_PRO_MIN_HEIGHT_METERS.toFixed(2)} m de altura e ${BLENDER_PRO_MIN_WIDTH_METERS.toFixed(2)} m de largura para motor e jarra/cúpula.`,
      hint: 'Aumente "heightMeters >= 0,38 m" e "widthMeters >= 0,16 m".',
    });
  }

  if (p.hasTamperStick === true && blenderStyle !== 'high-power-pro') {
    diagnostics.push({
      code: 'BLENDER_TAMPER_CONFLICT',
      severity: 'error',
      path: 'parameters.hasTamperStick',
      relatedPaths: ['parameters.blenderStyle'],
      message:
        'O bastão socador superior ("hasTamperStick") é compatível apenas com a arquitetura "high-power-pro".',
      hint: 'Desative "hasTamperStick" ou alterne para "high-power-pro".',
    });
  }

  const minFoot = heightMeters * BLENDER_MIN_FOOTPRINT_RATIO;
  if (widthMeters < minFoot || depthMeters < minFoot) {
    diagnostics.push({
      code: 'BLENDER_BASE_STABILITY_RATIO',
      severity: 'error',
      path: widthMeters < minFoot ? 'parameters.widthMeters' : 'parameters.depthMeters',
      relatedPaths: ['parameters.heightMeters'],
      message: `Para estabilidade da base motora em relação à altura (${heightMeters.toFixed(2)} m), largura e profundidade precisam medir ao menos ${minFoot.toFixed(2)} m.`,
      hint: 'Alargue a base ou reduza levemente a altura total.',
    });
  }

  return diagnostics;
}

export interface BlenderPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly artisticStyle: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly seed: string;
  readonly parameters: Partial<BlenderParameters>;
}

export const BLENDER_PRESETS: readonly BlenderPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Liquidificador clássico neutro em aço escovado com jarra de vidro graduada, conteúdo de frutas vermelhas e tampa dosadora sem desgaste.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'blender-base-neutral-01',
    parameters: {
      blenderStyle: 'classic-tall',
      widthMeters: 0.18,
      depthMeters: 0.18,
      heightMeters: 0.4,
      jarMaterial: 'glass',
      fillRatio: 0.35,
      fillColor: '#e05a47',
      hasLidCap: true,
      hasTamperStick: false,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#cfd4dc',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#1d222a',
      roughness: 0.28,
      finish: 'gloss',
      wearRatio: 0.0,
      colorVariation: 0.02,
    },
  },
  {
    id: 'classic-glass-pitcher',
    name: 'Liquidificador Clássico Inox & Vidro',
    description:
      'Brushed stainless countertop blender with thick clear glass pitcher, D-handle, four-blade stainless rotor, and clean emerald smoothie.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'blender-classic-glass-02',
    parameters: {
      blenderStyle: 'classic-tall',
      widthMeters: 0.18,
      depthMeters: 0.18,
      heightMeters: 0.42,
      jarMaterial: 'glass',
      fillRatio: 0.45,
      fillColor: '#65a30d',
      hasLidCap: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-steel',
      bodyColor: '#c6cdd7',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#202630',
      roughness: 0.26,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'pro-commercial-smoothie',
    name: 'Liquidificador Pro Alta Potência com Socador',
    description:
      'Commercial high-torque kitchen blender with chamfered obsidian motor plinth, paddle toggle switches, and tamper wand in lid.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'blender-pro-smoothie-03',
    parameters: {
      blenderStyle: 'high-power-pro',
      widthMeters: 0.21,
      depthMeters: 0.22,
      heightMeters: 0.46,
      jarMaterial: 'plastic',
      fillRatio: 0.55,
      fillColor: '#f59e0b',
      hasLidCap: true,
      hasTamperStick: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#242932',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#161a20',
      roughness: 0.3,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
  {
    id: 'retro-chrome-beehive-50s',
    name: 'Liquidificador Retrô Colmeia Cromado 1956',
    description:
      '1950s stepped die-cast chrome beehive motor base with toggle lever switch and flared borosilicate glass carafe.',
    artisticStyle: 'stylized-hq',
    designStyle: 'neutral',
    seed: 'blender-retro-beehive-04',
    parameters: {
      blenderStyle: 'retro-beehive',
      widthMeters: 0.18,
      depthMeters: 0.18,
      heightMeters: 0.4,
      jarMaterial: 'glass',
      fillRatio: 0.25,
      fillColor: '#e05a47',
      hasLidCap: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-chrome',
      bodyColor: '#d8dfe8',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#d0d7e0',
      roughness: 0.18,
      finish: 'gloss',
      wearRatio: 0.08,
    },
  },
  {
    id: 'personal-sport-bullet',
    name: 'Mini Liquidificador Individual Sport',
    description:
      'Compact single-serve personal smoothie bullet with cylindrical clear bottle and illuminated ring push-button.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'blender-personal-bullet-05',
    parameters: {
      blenderStyle: 'personal-cup',
      widthMeters: 0.14,
      depthMeters: 0.14,
      heightMeters: 0.32,
      jarMaterial: 'plastic',
      fillRatio: 0.6,
      fillColor: '#9333ea',
      hasLidCap: true,
      isPoweredLit: true,
      bodyMaterial: 'plastic-molded',
      bodyColor: '#252b34',
      hardwareMaterial: 'metal-steel',
      hardwareColor: '#a8b2be',
      roughness: 0.32,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'quiet-shield-cafe',
    name: 'Estação Café com Cúpula Antirruído',
    description:
      'Barista-grade espresso bar blender surrounded by a sculpted clear polycarbonate acoustic sound-dampening enclosure hood.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'blender-quiet-shield-06',
    parameters: {
      blenderStyle: 'vacuum-quiet-shield',
      widthMeters: 0.22,
      depthMeters: 0.24,
      heightMeters: 0.44,
      jarMaterial: 'plastic',
      fillRatio: 0.5,
      fillColor: '#78350f',
      hasLidCap: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#1f242c',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#171b22',
      roughness: 0.28,
      finish: 'satin',
      wearRatio: 0.03,
    },
  },
  {
    id: 'berry-smoothie-filled',
    name: 'Vitamina de Frutas Vermelhas Cheio',
    description:
      'Generous crimson berry smoothie filled to 80% inside a thick crystal pitcher atop a warm cream enameled base.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'blender-berry-filled-07',
    parameters: {
      blenderStyle: 'classic-tall',
      widthMeters: 0.19,
      depthMeters: 0.19,
      heightMeters: 0.42,
      jarMaterial: 'glass',
      fillRatio: 0.8,
      fillColor: '#c92a42',
      hasLidCap: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#e6dac4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3dc',
      roughness: 0.22,
      finish: 'gloss',
      wearRatio: 0.02,
    },
  },
  {
    id: 'matte-sage-nordic',
    name: 'Liquidificador Escandinavo Sálvia Fosco',
    description:
      'Muted Nordic sage-green enameled countertop blender paired with frosted matte hardware and clean empty glass carafe.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'neutral',
    seed: 'blender-sage-nordic-08',
    parameters: {
      blenderStyle: 'classic-tall',
      widthMeters: 0.18,
      depthMeters: 0.18,
      heightMeters: 0.4,
      jarMaterial: 'glass',
      fillRatio: 0.0,
      fillColor: '#e05a47',
      hasLidCap: true,
      isPoweredLit: false,
      bodyMaterial: 'metal-painted',
      bodyColor: '#9eb1a5',
      hardwareMaterial: 'plastic-molded',
      hardwareColor: '#363e45',
      roughness: 0.44,
      finish: 'matte',
      wearRatio: 0.03,
    },
  },
  {
    id: 'atompunk-atomic-mixer',
    name: 'Misturador Atômico Atompunk Creme & Laranja',
    description:
      'Space-Age beehive atomic mixer in satin cream enamel with chrome perimeter ring, aqua glass jar, and amber telemetry lights.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'atompunk',
    seed: 'blender-atompunk-09',
    parameters: {
      blenderStyle: 'retro-beehive',
      widthMeters: 0.19,
      depthMeters: 0.19,
      heightMeters: 0.42,
      jarMaterial: 'glass',
      fillRatio: 0.35,
      fillColor: '#ca4b16',
      hasLidCap: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-painted',
      bodyColor: '#e6dac4',
      hardwareMaterial: 'metal-chrome',
      hardwareColor: '#ccd3da',
      roughness: 0.22,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-alchemical-extractor',
    name: 'Extrator Alquímico Steampunk Latão & Cobre',
    description:
      'Victorian alchemical extraction blender in aged brass and cast iron with pressure gauge, gear drive, steam valve, and emerald tonic.',
    artisticStyle: 'realistic-pbr',
    designStyle: 'steampunk',
    seed: 'blender-steampunk-10',
    parameters: {
      blenderStyle: 'retro-beehive',
      widthMeters: 0.19,
      depthMeters: 0.19,
      heightMeters: 0.42,
      jarMaterial: 'glass',
      fillRatio: 0.45,
      fillColor: '#10b981',
      hasLidCap: true,
      isPoweredLit: true,
      bodyMaterial: 'metal-iron',
      bodyColor: '#352f2b',
      hardwareMaterial: 'fantasy-ornate',
      hardwareColor: '#c49844',
      roughness: 0.4,
      finish: 'satin',
      wearRatio: 0.16,
    },
  },
] as const;

export function createDefaultBlenderRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_SEED,
): AssetRecipe<BlenderParameters> {
  return createCanonicalDefaultRecipe({
    generatorId: BLENDER_GENERATOR_ID,
    generatorVersion: BLENDER_GENERATOR_VERSION,
    seed,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    lod,
    parameters: { ...BLENDER_DEFAULT_PARAMETERS },
  });
}
