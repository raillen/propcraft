import type { ParameterRecord, ParameterValue } from '../assets/contract';
import { listArchetypesForFamily } from './archetypes';
import { findSharedComponentDescriptor } from './components-catalog';
import type {
  ComponentInstanceDescriptor,
  ConceptualCompatibilityCode,
  DesignAvailability,
  DesignCompatibilityReport,
  DesignComponentBinding,
  DesignFamilyProfile,
  DesignPriorityTier,
  DesignStyleDescriptor,
  DesignStyleId,
} from './contract';

export const ALL_IMPLEMENTED_FAMILY_IDS: readonly string[] = [
  'furniture.table',
  'containers.barrel',
  'furniture.chair',
  'containers.crate',
  'containers.bottle',
  'furniture.shelf',
  'furniture.cabinet',
  'street.park-bench',
  'street.street-bin',
  'street.street-light',
  'appliances.refrigerator',
  'electronics.monitor',
  'furniture.sofa',
  'lighting-decor.desk-lamp',
  'appliances.stove',
  'furniture.bed',
  'furniture.desk',
  'lighting-decor.floor-lamp',
  'furniture.stool',
  'furniture.armchair',
  'furniture.nightstand',
  'furniture.dresser',
  'furniture.ottoman',
  'furniture.counter',
  'furniture.wardrobe-rack',
  'electronics.television',
  'electronics.laptop',
  'electronics.desktop-computer',
  'electronics.radio',
  'electronics.keyboard',
  'electronics.mouse',
  'electronics.speaker',
  'electronics.smartphone',
  'electronics.tablet',
  'electronics.router',
  'electronics.game-console',
  'electronics.remote-control',
  'appliances.microwave',
  'appliances.washing-machine',
  'appliances.toaster',
  'appliances.blender',
] as const;

function buildUniformMatrix(code: ConceptualCompatibilityCode): Readonly<Record<string, ConceptualCompatibilityCode>> {
  const result: Record<string, ConceptualCompatibilityCode> = {};
  for (const familyId of ALL_IMPLEMENTED_FAMILY_IDS) {
    result[familyId] = code;
  }
  return result;
}

function buildMatrixFromTuple(
  // Order: chair, table, shelf, cabinet, monitor, refrigerator, barrel, bottle, crate, park-bench, street-bin, street-light
  codes: readonly [
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
    ConceptualCompatibilityCode,
  ],
): Readonly<Record<string, ConceptualCompatibilityCode>> {
  return {
    'furniture.chair': codes[0],
    'furniture.table': codes[1],
    'furniture.shelf': codes[2],
    'furniture.cabinet': codes[3],
    'electronics.monitor': codes[4],
    'appliances.refrigerator': codes[5],
    'containers.barrel': codes[6],
    'containers.bottle': codes[7],
    'containers.crate': codes[8],
    'street.park-bench': codes[9],
    'street.street-bin': codes[10],
    'street.street-light': codes[11],
    'furniture.sofa': codes[0],
    'lighting-decor.desk-lamp': codes[11],
    'appliances.stove': codes[5],
    'furniture.bed': codes[0],
    'furniture.desk': codes[1],
    'lighting-decor.floor-lamp': codes[11],
    'furniture.stool': codes[0],
    'furniture.armchair': codes[0],
    'furniture.nightstand': codes[3],
    'furniture.dresser': codes[3],
    'furniture.ottoman': codes[0],
    'furniture.counter': codes[3],
    'furniture.wardrobe-rack': codes[2],
    'electronics.television': codes[4],
    'electronics.laptop': codes[4],
    'electronics.desktop-computer': codes[4],
    'electronics.radio': codes[4],
    'electronics.keyboard': codes[4],
    'electronics.mouse': codes[4],
    'electronics.speaker': codes[4],
    'electronics.smartphone': codes[4],
    'electronics.tablet': codes[4],
    'electronics.router': codes[4],
    'electronics.game-console': codes[4],
    'electronics.remote-control': codes[4],
    'appliances.microwave': codes[5],
    'appliances.washing-machine': codes[5],
    'appliances.toaster': codes[5],
    'appliances.blender': codes[5],
  };
}

function buildNeutralFamilyProfiles(): readonly DesignFamilyProfile[] {
  return ALL_IMPLEMENTED_FAMILY_IDS.map((familyId) => {
    const archetypes = listArchetypesForFamily(familyId, 'neutral');
    const supported = archetypes.map((entry) => entry.id);
    const defaultArchetype = supported[0] ?? 'default';
    return {
      familyId,
      availability: 'implemented',
      conceptualCompatibility: 'C',
      supportedArchetypes: supported,
      defaultArchetype,
      parameterDefaults: {},
      optionalComponentTypes: [],
      requiredComponentTypes: [],
      componentBindings: [],
    };
  });
}

function buildAtompunkBindingsForFamily(familyId: string): readonly DesignComponentBinding[] {
  switch (familyId) {
    case 'furniture.chair':
      return [
        {
          instanceId: 'seat-perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso perimetral do assento',
          attachmentId: 'seat-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.012, depthMeters: 0.008, profile: 'rounded' },
        },
        {
          instanceId: 'pedestal',
          componentType: 'pedestal-support',
          version: 1,
          label: 'Base trompete Space-Age',
          attachmentId: 'seat-bottom',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { flareRatio: 0.85 },
        },
      ];
    case 'electronics.monitor':
      return [
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar frontais',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
        {
          instanceId: 'bezel-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura cromada da carcaça',
          attachmentId: 'screen-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.014, depthMeters: 0.008, profile: 'rounded' },
        },
      ];
    case 'street.street-light':
      return [
        {
          instanceId: 'head-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Anel orbital do cabeçote',
          attachmentId: 'head-rim',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.016, depthMeters: 0.01, profile: 'rounded' },
        },
        {
          instanceId: 'beacon-strip',
          componentType: 'light-strip',
          version: 1,
          label: 'Aletas emissivas do poste',
          attachmentId: 'pole-collar',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.table':
    case 'furniture.cabinet':
    case 'furniture.shelf':
    case 'street.park-bench':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso perimetral contínuo',
          attachmentId: 'body-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.012, depthMeters: 0.008, profile: 'rounded' },
        },
      ];
    case 'furniture.sofa':
      return [
        {
          instanceId: 'base-perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso perimetral da base',
          attachmentId: 'base-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.014, depthMeters: 0.01, profile: 'rounded' },
        },
      ];
    case 'lighting-decor.desk-lamp':
      return [
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicador luminoso da base',
          attachmentId: 'base-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'appliances.stove':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura frontal cromada',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.014, depthMeters: 0.01, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores térmicos âmbar',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.bed':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso perimetral da plataforma',
          attachmentId: 'frame-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.014, depthMeters: 0.012, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar da cabeceira',
          attachmentId: 'headboard-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 4, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.desk':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura cromada do tampo',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.012, depthMeters: 0.01, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores frontais do console',
          attachmentId: 'front-apron',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'lighting-decor.floor-lamp':
      return [
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicador luminoso da base',
          attachmentId: 'base-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.stool':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do assento',
          attachmentId: 'seat-rim',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.01, depthMeters: 0.008, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicador frontal do assento',
          attachmentId: 'seat-rim',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.armchair':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do rodapé',
          attachmentId: 'plinth-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.011, depthMeters: 0.01, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores frontais da base',
          attachmentId: 'plinth-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.nightstand':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura cromada do tampo',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.01, depthMeters: 0.009, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de cabeceira',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.dresser':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura cromada do tampo',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.011, depthMeters: 0.01, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar da cômoda',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.ottoman':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado da base',
          attachmentId: 'seam-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.011, depthMeters: 0.01, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar do pufe',
          attachmentId: 'seam-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.counter':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura cromada do tampo',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.011, depthMeters: 0.012, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores frontais do balcão',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'furniture.wardrobe-rack':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado da base',
          attachmentId: 'base-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.01, depthMeters: 0.012, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar da arara',
          attachmentId: 'base-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.television':
      return [
        {
          instanceId: 'pedestal-base',
          componentType: 'pedestal-support',
          version: 1,
          label: 'Pedestal trompete cromado',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { flareRatio: 0.85 },
        },
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura cromada da tela',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.009, depthMeters: 0.012, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de sintonia',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.laptop':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do chassi',
          attachmentId: 'hinge-deck',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.007, depthMeters: 0.008, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar frontais',
          attachmentId: 'hinge-deck',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.desktop-computer':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura frontal cromada',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.009, depthMeters: 0.01, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar do painel',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.radio':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do rádio',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.008, depthMeters: 0.008, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de frequência',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.keyboard':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do teclado',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.007, depthMeters: 0.006, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de telemetria',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.mouse':
      return [
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de DPI',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.speaker':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado acústico',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.008, depthMeters: 0.008, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de ganho',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.smartphone':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do dock',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.006, depthMeters: 0.005, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de carga',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.tablet':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado da prancheta',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.007, depthMeters: 0.006, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar orbitais',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.router':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do transmissor',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.007, depthMeters: 0.006, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar subespaciais',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.game-console':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do console',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.008, depthMeters: 0.008, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de energia',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'electronics.remote-control':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do comando',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.006, depthMeters: 0.005, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de sinal',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'appliances.microwave':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Moldura cromada do visor',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.011, depthMeters: 0.009, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar Radarange',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'appliances.washing-machine':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Friso cromado do gabinete',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.011, depthMeters: 0.012, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de ciclo',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'appliances.toaster':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Cinturão cromado periférico',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.008, depthMeters: 0.012, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de aquecimento',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'appliances.blender':
      return [
        {
          instanceId: 'perimeter-trim',
          componentType: 'perimeter-trim',
          version: 1,
          label: 'Anel cromado da base motora',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { widthMeters: 0.007, depthMeters: 0.008, profile: 'rounded' },
        },
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicadores âmbar de rotação',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    case 'containers.bottle':
      return [
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicador luminoso âmbar',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: false,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
    default:
      return [
        {
          instanceId: 'status-lights',
          componentType: 'light-strip',
          version: 1,
          label: 'Indicador luminoso âmbar',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { segmentCount: 3, emissionStrength: 1.45, glowColor: '#ffb347' },
        },
      ];
  }
}

function buildAtompunkFamilyProfiles(): readonly DesignFamilyProfile[] {
  const defaultArchetypeMap: Readonly<Record<string, string>> = {
    'furniture.chair': 'capsule',
    'furniture.table': 'pedestal',
    'furniture.shelf': 'panel',
    'furniture.cabinet': 'molded-console',
    'electronics.monitor': 'retro-futurist',
    'appliances.refrigerator': 'duplex',
    'containers.barrel': 'capsule',
    'containers.bottle': 'rounded',
    'containers.crate': 'plastic',
    'street.park-bench': 'metal',
    'street.street-bin': 'cylindrical',
    'street.street-light': 'globe',
    'furniture.sofa': 'standard',
    'lighting-decor.desk-lamp': 'mushroom-dome',
    'appliances.stove': 'induction',
    'furniture.bed': 'platform',
    'furniture.desk': 'pedestal-right',
    'lighting-decor.floor-lamp': 'arc',
    'furniture.stool': 'pedestal-swivel',
    'furniture.armchair': 'midcentury-shell',
    'furniture.nightstand': 'cubby-drawer',
    'furniture.dresser': 'double-column',
    'furniture.ottoman': 'round',
    'furniture.counter': 'bar',
    'furniture.wardrobe-rack': 'boutique-arch',
    'electronics.television': 'retro-space',
    'electronics.laptop': 'retro-chunky',
    'electronics.desktop-computer': 'mid-tower',
    'electronics.radio': 'transistor-portable',
    'electronics.keyboard': 'tkl',
    'electronics.mouse': 'ergonomic',
    'electronics.speaker': 'bookshelf',
    'electronics.smartphone': 'modern-slab',
    'electronics.tablet': 'vintage-slate',
    'electronics.router': 'consumer-desktop',
    'electronics.game-console': 'retro-cartridge',
    'electronics.remote-control': 'universal-pro',
    'appliances.microwave': 'retro-dial',
    'appliances.washing-machine': 'front-load',
    'appliances.toaster': 'retro-chrome-rounded',
    'appliances.blender': 'retro-beehive',
  };

  return ALL_IMPLEMENTED_FAMILY_IDS.map((familyId) => {
    const archetypes = listArchetypesForFamily(familyId, 'atompunk');
    const supported = archetypes.map((entry) => entry.id);
    const bindings = buildAtompunkBindingsForFamily(familyId);
    return {
      familyId,
      availability: 'implemented',
      conceptualCompatibility: 'C',
      supportedArchetypes: supported,
      defaultArchetype: defaultArchetypeMap[familyId] ?? supported[0] ?? 'default',
      parameterDefaults: {},
      optionalComponentTypes: bindings.filter((b) => !b.isRequired).map((b) => b.componentType),
      requiredComponentTypes: bindings.filter((b) => b.isRequired).map((b) => b.componentType),
      componentBindings: bindings,
    };
  });
}

function buildSteampunkBindingsForFamily(familyId: string): readonly DesignComponentBinding[] {
  switch (familyId) {
    case 'furniture.chair':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagens laterais de latão',
          attachmentId: 'seat-flanks',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 14, pitchRadiusMeters: 0.065, thicknessMeters: 0.016 },
        },
      ];
    case 'electronics.monitor':
      return [
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de calibração',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.036 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação traseira de cobre',
          attachmentId: 'rear-housing',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.012 },
        },
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagens do mecanismo diferencial',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 14, pitchRadiusMeters: 0.055, thicknessMeters: 0.014 },
        },
      ];
    case 'street.street-light':
      return [
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação de gás / vapor',
          attachmentId: 'pole-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.016 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de coluna',
          attachmentId: 'pole-collar',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.048 },
        },
      ];
    case 'containers.barrel':
    case 'appliances.refrigerator':
      return [
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de pressão',
          attachmentId: 'front-body',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.046 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Válvula de alívio rubi',
          attachmentId: 'side-port',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { wheelRadiusMeters: 0.06, spokeCount: 5 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação externa de cobre',
          attachmentId: 'body-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.014 },
        },
      ];
    case 'furniture.sofa':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagens laterais de latão',
          attachmentId: 'side-flanks',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 14, pitchRadiusMeters: 0.08, thicknessMeters: 0.018 },
        },
      ];
    case 'lighting-decor.desk-lamp':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem articulada do cotovelo',
          attachmentId: 'arm-elbow',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.032, thicknessMeters: 0.008 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro compacto da base',
          attachmentId: 'base-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.022 },
        },
      ];
    case 'appliances.stove':
      return [
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de pressão da fornalha',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.036 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Volante de controle de vapor',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { wheelRadiusMeters: 0.052, spokeCount: 4 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação lateral de cobre',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.014 },
        },
      ];
    case 'furniture.bed':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagens laterais de latão',
          attachmentId: 'frame-flanks',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 12, pitchRadiusMeters: 0.072, thicknessMeters: 0.016 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação lateral de cobre',
          attachmentId: 'frame-flanks',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.014 },
        },
      ];
    case 'furniture.desk':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagens laterais do gabinete',
          attachmentId: 'side-flanks',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 12, pitchRadiusMeters: 0.068, thicknessMeters: 0.015 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de bancada',
          attachmentId: 'front-apron',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.036 },
        },
      ];
    case 'lighting-decor.floor-lamp':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem do colar da haste',
          attachmentId: 'stem-collar',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.038, thicknessMeters: 0.009 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro da base',
          attachmentId: 'base-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.026 },
        },
      ];
    case 'furniture.stool':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral do fuso',
          attachmentId: 'frame-hub',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 8, pitchRadiusMeters: 0.046, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Volante de regulagem em latão',
          attachmentId: 'frame-hub',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.045 },
        },
      ];
    case 'furniture.armchair':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral do braço',
          attachmentId: 'side-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.072, thicknessMeters: 0.012 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro do rodapé',
          attachmentId: 'plinth-front',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.028 },
        },
      ];
    case 'furniture.nightstand':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral da carcaça',
          attachmentId: 'side-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 8, pitchRadiusMeters: 0.052, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Cronômetro analógico de cabeceira',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.026 },
        },
      ];
    case 'furniture.dresser':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral da cômoda',
          attachmentId: 'side-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 8, pitchRadiusMeters: 0.058, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro sobre o tampo',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.028 },
        },
      ];
    case 'furniture.ottoman':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral do pufe',
          attachmentId: 'side-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 8, pitchRadiusMeters: 0.044, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro frontal da base',
          attachmentId: 'seam-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.024 },
        },
      ];
    case 'furniture.counter':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral do balcão',
          attachmentId: 'side-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, radiusMeters: 0.062, thicknessMeters: 0.014 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro frontal de serviço',
          attachmentId: 'top-perimeter',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.032 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação lateral de cobre',
          attachmentId: 'side-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.011 },
        },
      ];
    case 'furniture.wardrobe-rack':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem do montante',
          attachmentId: 'upright-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 8, radiusMeters: 0.044, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro do montante',
          attachmentId: 'upright-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.025 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Volante de regulagem em latão',
          attachmentId: 'upright-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { wheelRadiusMeters: 0.038, spokeCount: 4 },
        },
      ];
    case 'electronics.television':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral de sintonia',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, radiusMeters: 0.044, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro frontal de válvula',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.022 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação lateral de cobre',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.008 },
        },
      ];
    case 'electronics.laptop':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem da dobradiça',
          attachmentId: 'chassis-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, radiusMeters: 0.022, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Micro-manômetro do deck',
          attachmentId: 'hinge-deck',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
      ];
    case 'electronics.desktop-computer':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral da torre',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 12, radiusMeters: 0.044, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro frontal de pressão',
          attachmentId: 'front-bezel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.025 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação lateral de cobre',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.008 },
        },
      ];
    case 'electronics.radio':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem de sintonia lateral',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, radiusMeters: 0.03, thicknessMeters: 0.007 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de frequência',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação de cobre externa',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.006 },
        },
      ];
    case 'electronics.keyboard':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral de ajuste',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.025, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de tensão mecânica',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
      ];
    case 'electronics.mouse':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Micro-engrenagem lateral',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 8, pitchRadiusMeters: 0.025, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Micro-manômetro óptico',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Micro-tubo de cobre lateral',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.006 },
        },
      ];
    case 'electronics.speaker':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem acústica lateral',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.028, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de pressão sonora',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação acústica de cobre',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.006 },
        },
      ];
    case 'electronics.smartphone':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Micro-engrenagem de relógio',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.025, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Micro-manômetro de bolso',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
      ];
    case 'electronics.tablet':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem de cartografia',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.025, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de cartografia',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
      ];
    case 'electronics.router':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem de sintonia do comutador',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.025, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de pressão de éter',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
      ];
    case 'electronics.game-console':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem diferencial lateral',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.028, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de processamento',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
      ];
    case 'electronics.remote-control':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Micro-engrenagem lateral de latão',
          attachmentId: 'housing-side',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.025, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Micro-manômetro de frequência',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.018 },
        },
      ];
    case 'appliances.microwave':
      return [
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro térmico da câmara',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.028 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Volante lateral de pressão',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { wheelRadiusMeters: 0.042, spokeCount: 4 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação lateral de cobre',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.009 },
        },
      ];
    case 'appliances.washing-machine':
      return [
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de pressão da caldeira',
          attachmentId: 'front-face',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.032 },
        },
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem de transmissão do tambor',
          attachmentId: 'body-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 12, pitchRadiusMeters: 0.068, thicknessMeters: 0.016 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Volante lateral de admissão',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { wheelRadiusMeters: 0.048, spokeCount: 4 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Duto lateral de vapor em cobre',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.011 },
        },
      ];
    case 'appliances.toaster':
      return [
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Termômetro lateral de câmara',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.022 },
        },
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem do carro elevatório',
          attachmentId: 'body-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.032, thicknessMeters: 0.01 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Válvula lateral de tostagem',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { wheelRadiusMeters: 0.026, spokeCount: 4 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Tubulação traseira de vapor',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.006 },
        },
      ];
    case 'appliances.blender':
      return [
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Manômetro de extração alquímica',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.02 },
        },
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagem lateral do eixo',
          attachmentId: 'body-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.026, thicknessMeters: 0.009 },
        },
        {
          instanceId: 'steam-valve',
          componentType: 'valve',
          version: 1,
          label: 'Registro de pressão lateral',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { wheelRadiusMeters: 0.026, spokeCount: 4 },
        },
        {
          instanceId: 'steam-conduit',
          componentType: 'tube',
          version: 1,
          label: 'Serpentina traseira de cobre',
          attachmentId: 'side-flank-right',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { outerRadiusMeters: 0.0065 },
        },
      ];
    case 'containers.bottle':
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagens de latão',
          attachmentId: 'body-flank',
          isRequired: false,
          defaultEnabled: false,
          defaultParameters: { toothCount: 10, pitchRadiusMeters: 0.028, thicknessMeters: 0.006 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Micro-manômetro alquímico',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: false,
          defaultParameters: { radiusMeters: 0.02 },
        },
      ];
    default:
      return [
        {
          instanceId: 'side-gears',
          componentType: 'gear',
          version: 1,
          label: 'Engrenagens de latão',
          attachmentId: 'body-flank',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { toothCount: 14, pitchRadiusMeters: 0.06, thicknessMeters: 0.014 },
        },
        {
          instanceId: 'pressure-gauge',
          componentType: 'analog-dial',
          version: 1,
          label: 'Mostrador analógico',
          attachmentId: 'front-panel',
          isRequired: false,
          defaultEnabled: true,
          defaultParameters: { radiusMeters: 0.04 },
        },
      ];
  }
}

function buildSteampunkFamilyProfiles(): readonly DesignFamilyProfile[] {
  const defaultArchetypeMap: Readonly<Record<string, string>> = {
    'furniture.chair': 'four-legs',
    'furniture.table': 'trestle',
    'furniture.shelf': 'industrial',
    'furniture.cabinet': 'victorian-case',
    'electronics.monitor': 'crt',
    'appliances.refrigerator': 'duplex',
    'containers.barrel': 'capsule',
    'containers.bottle': 'flask',
    'containers.crate': 'wood',
    'street.park-bench': 'metal',
    'street.street-bin': 'cylindrical',
    'street.street-light': 'lantern',
    'furniture.sofa': 'standard',
    'lighting-decor.desk-lamp': 'articulated-architect',
    'appliances.stove': 'gas',
    'furniture.bed': 'double',
    'furniture.desk': 'double-pedestal',
    'lighting-decor.floor-lamp': 'column',
    'furniture.stool': 'drafting-screw',
    'furniture.armchair': 'wingback',
    'furniture.nightstand': 'drawers-legs',
    'furniture.dresser': 'single-column',
    'furniture.ottoman': 'cube',
    'furniture.counter': 'kitchen',
    'furniture.wardrobe-rack': 'a-frame',
    'electronics.television': 'vintage-console',
    'electronics.laptop': 'retro-chunky',
    'electronics.desktop-computer': 'mid-tower',
    'electronics.radio': 'vintage-cathedral',
    'electronics.keyboard': 'retro-ibm',
    'electronics.mouse': 'ergonomic',
    'electronics.speaker': 'vintage-hi-fi',
    'electronics.smartphone': 'rugged-armor',
    'electronics.tablet': 'drawing-display',
    'electronics.router': 'consumer-desktop',
    'electronics.game-console': 'retro-box',
    'electronics.remote-control': 'universal-pro',
    'appliances.microwave': 'retro-dial',
    'appliances.washing-machine': 'front-load',
    'appliances.toaster': 'retro-chrome-rounded',
    'appliances.blender': 'retro-beehive',
  };

  const matrix = buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'C']);

  return ALL_IMPLEMENTED_FAMILY_IDS.map((familyId) => {
    const archetypes = listArchetypesForFamily(familyId, 'steampunk');
    const supported = archetypes.map((entry) => entry.id);
    const bindings = buildSteampunkBindingsForFamily(familyId);
    return {
      familyId,
      availability: 'implemented',
      conceptualCompatibility: matrix[familyId] ?? 'C',
      supportedArchetypes: supported,
      defaultArchetype: defaultArchetypeMap[familyId] ?? supported[0] ?? 'default',
      parameterDefaults: {},
      optionalComponentTypes: bindings.filter((b) => !b.isRequired).map((b) => b.componentType),
      requiredComponentTypes: bindings.filter((b) => b.isRequired).map((b) => b.componentType),
      componentBindings: bindings,
    };
  });
}

function buildPlannedDesign(
  catalogNumber: number,
  id: DesignStyleId,
  label: string,
  description: string,
  priority: DesignPriorityTier,
  referenceSheet: string,
  defaultPalette: readonly [string, string, string, string],
  conceptualMatrix: Readonly<Record<string, ConceptualCompatibilityCode>>,
): DesignStyleDescriptor {
  const compatibleFamilyIds = ALL_IMPLEMENTED_FAMILY_IDS.filter(
    (familyId) => conceptualMatrix[familyId] !== 'N',
  );
  const familyProfiles: DesignFamilyProfile[] = ALL_IMPLEMENTED_FAMILY_IDS.map((familyId) => {
    const code = conceptualMatrix[familyId] ?? 'C';
    return {
      familyId,
      availability: code === 'N' ? 'unsupported' : 'planned',
      conceptualCompatibility: code,
      supportedArchetypes: [],
      defaultArchetype: listArchetypesForFamily(familyId)[0]?.id ?? 'default',
      parameterDefaults: {},
      optionalComponentTypes: [],
      requiredComponentTypes: [],
      componentBindings: [],
      notes:
        code === 'N'
          ? 'Combinação não recomendada pelo contrato conceitual do estilo.'
          : 'Perfil planejado no roadmap de expansão; ainda sem gerador verificado.',
    };
  });

  return {
    id,
    version: 1,
    catalogNumber,
    label,
    description,
    priority,
    availability: 'planned',
    referenceSheet,
    defaultPalette,
    compatibleFamilyIds,
    conceptualMatrix,
    familyProfiles,
  };
}

export const DESIGN_STYLES: readonly DesignStyleDescriptor[] = [
  {
    id: 'neutral',
    version: 1,
    catalogNumber: 0,
    label: 'Neutro (Base)',
    description:
      'Identidade estrutural neutra e versátil, controlada diretamente pelos parâmetros da família sem linguagem temática imposta.',
    priority: 'P0',
    availability: 'implemented',
    defaultPalette: ['#c9a273', '#475569', '#94a3b8', '#0f6858'],
    compatibleFamilyIds: ALL_IMPLEMENTED_FAMILY_IDS,
    conceptualMatrix: buildUniformMatrix('C'),
    familyProfiles: buildNeutralFamilyProfiles(),
  },
  {
    id: 'atompunk',
    version: 1,
    catalogNumber: 1,
    label: 'Atompunk / Space Age',
    description:
      'Cápsulas ovais, pés trompete, esmalte creme acetinado, acentos laranja queimado, friso contínuo cromado, vidro aqua e aletas âmbar.',
    priority: 'P1',
    availability: 'implemented',
    referenceSheet: '01_atompunk_space_age.png',
    defaultPalette: ['#e6dac4', '#ccd3da', '#ca4b16', '#88c2bd'],
    compositionSelector: {
      key: 'streamlineProfile',
      label: 'Perfil aerodinâmico',
      description: 'Define a proporção de curvatura e afunilamento da silhueta Space-Age.',
      defaultValue: 'soft-capsule',
      choices: [
        {
          value: 'soft-capsule',
          label: 'Cápsula suave',
          description: 'Corpo arredondado contínuo equilibrado.',
        },
        {
          value: 'teardrop',
          label: 'Gota (Teardrop)',
          description: 'Silhueta afilada com base trompete pronunciada.',
        },
        {
          value: 'flattened-oval',
          label: 'Oval achatado',
          description: 'Perfil elíptico horizontal de perfil mais baixo.',
        },
      ],
    },
    compatibleFamilyIds: ALL_IMPLEMENTED_FAMILY_IDS,
    conceptualMatrix: buildUniformMatrix('C'),
    familyProfiles: buildAtompunkFamilyProfiles(),
  },
  {
    id: 'steampunk',
    version: 1,
    catalogNumber: 2,
    label: 'Steampunk',
    description:
      'Volumes vitorianos em mogno, latão envelhecido, cobre patinado, couro conhaque, engrenagens dentadas, manômetros, válvulas e tubos de vapor.',
    priority: 'P1',
    availability: 'implemented',
    referenceSheet: '02_steampunk.png',
    defaultPalette: ['#522c19', '#c49844', '#9e4d27', '#ffa23c'],
    compositionSelector: {
      key: 'mechanismTheme',
      label: 'Tema mecânico',
      description: 'Escolhe o equilíbrio entre tubulações de vapor, oficina de ferro e salão vitoriano.',
      defaultValue: 'steam',
      choices: [
        {
          value: 'steam',
          label: 'Vapor e caldeira',
          description: 'Tubulações de cobre, válvulas rubi e manômetros aparentes.',
        },
        {
          value: 'workshop',
          label: 'Oficina mecânica',
          description: 'Ênfase em engrenagens de latão e ferragens de ferro fundido.',
        },
        {
          value: 'salon',
          label: 'Salão vitoriano',
          description: 'Mogno torneado, couro e detalhes de latão mais discretos.',
        },
      ],
    },
    compatibleFamilyIds: ALL_IMPLEMENTED_FAMILY_IDS,
    conceptualMatrix: buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'C']),
    familyProfiles: buildSteampunkFamilyProfiles(),
  },
  // Remaining 32 canonical designs from PropCraft_Contratos_34_Estilos_de_Design.md (honestly marked planned)
  buildPlannedDesign(3, 'cyberpunk', 'Cyberpunk', 'Painéis angulares modulares, cabos conectados, grades técnicas e indicadores emissivos.', 'P1', '03_cyberpunk.png', ['#1e242d', '#334155', '#06b6d4', '#f43f5e'], buildUniformMatrix('C')),
  buildPlannedDesign(4, 'solarpunk', 'Solarpunk', 'Formas orgânicas funcionais, madeira, bambu, fibras trançadas e módulos solares integrados.', 'P1', '04_solarpunk.png', ['#d8c39e', '#4d7c59', '#b87a4b', '#38bdf8'], buildUniformMatrix('C')),
  buildPlannedDesign(5, 'dieselpunk', 'Dieselpunk', 'Aço pesado, volumes industriais 1920–1940, rebites, chapas chanfradas e válvulas.', 'P2', '05_dieselpunk.png', ['#4b5563', '#27272a', '#b45309', '#d97706'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'C', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(6, 'cassette-futurism', 'Cassette Futurism', 'Carcaças analógicas 1970–1980, painéis rebaixados, teclas físicas, CRT e cabos.', 'P1', '06_cassette_futurism.png', ['#d6cec0', '#3f3f46', '#ea580c', '#22c55e'], buildUniformMatrix('C')),
  buildPlannedDesign(7, 'biopunk', 'Biopunk', 'Membranas orgânicas fictícias, estruturas biomecânicas ramificadas e vasos translúcidos.', 'P3', '07_biopunk.png', ['#3b4d3f', '#6b4c4c', '#84cc16', '#f59e0b'], buildMatrixFromTuple(['A', 'A', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'A', 'A', 'C'])),
  buildPlannedDesign(8, 'clockpunk', 'Clockpunk', 'Mecanismos renascentistas em madeira e bronze, engrenagens de precisão, eixos e molas.', 'P3', '08_clockpunk.png', ['#6b4423', '#b8860b', '#8b5a2b', '#e5c158'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'N', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(9, 'clean-futurism', 'Clean Futurism', 'Superfícies contínuas imaculadas, vidro curvo, alumínio escovado e faixas de luz discretas.', 'P1', '09_clean_futurism.png', ['#f1f5f9', '#cbd5e1', '#94a3b8', '#fde68a'], buildUniformMatrix('C')),
  buildPlannedDesign(10, 'industrial-sci-fi', 'Industrial Sci-Fi / Used Future', 'Equipamento utilitário espacial, chapas segmentadas, travas, alças e sinalização técnica.', 'P1', '10_industrial_scifi_used_future.png', ['#9ca3af', '#374151', '#d97706', '#eab308'], buildUniformMatrix('C')),
  buildPlannedDesign(11, 'y2k-futurism', 'Y2K Futurism', 'Volumes fluidos prateados, acrílico translúcido colorido, botões ergonômicos e lentes.', 'P2', '11_y2k_futurism.png', ['#d4d8e2', '#9ca3af', '#38bdf8', '#c084fc'], buildUniformMatrix('C')),
  buildPlannedDesign(12, 'scrap-punk', 'Scrap Punk / Pós-apocalíptico', 'Peças reaproveitadas, chapas remendadas, assimetria funcional e amarrações.', 'P2', '12_scrap_punk_post_apocalyptic.png', ['#7c5a44', '#4b5563', '#b45309', '#9ca3af'], buildUniformMatrix('C')),
  buildPlannedDesign(13, 'art-deco', 'Art Déco', 'Simetria rigorosa, perfis escalonados, mármore, latão dourado e motivos radiais.', 'P1', '13_art_deco.png', ['#1f2937', '#d4af37', '#ebe7df', '#0f766e'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'C', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(14, 'art-nouveau', 'Art Nouveau', 'Curvas sinuosas orgânicas, motivos florais, madeira esculpida e vitrais coloridos.', 'P3', '14_art_nouveau.png', ['#5c4033', '#3f6212', '#c08444', '#67b7a4'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(15, 'brutalism', 'Brutalismo', 'Volumes monolíticos em concreto aparente, recortes geométricos austeros e painéis espessos.', 'P2', '15_brutalism.png', ['#8c8f94', '#52565c', '#2e3136', '#c26d3a'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'A', 'A', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(16, 'bauhaus', 'Bauhaus', 'Tubos metálicos dobrados, geometria funcional pura e acentos em cores primárias.', 'P2', '16_bauhaus.png', ['#e5e7eb', '#d1d5db', '#dc2626', '#2563eb'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(17, 'mid-century-modern', 'Mid-Century Modern', 'Pés palito inclinados, madeira nogueira quente, linhas limpas e estofamento sóbrio.', 'P2', '17_mid_century_modern.png', ['#8a5a38', '#4a3525', '#c87f32', '#3d7068'], buildUniformMatrix('C')),
  buildPlannedDesign(18, 'memphis-design', 'Memphis Design', 'Assimetria lúdica, geometrias empilhadas, laminados gráficos e cores vibrantes.', 'P2', '18_memphis_design.png', ['#facc15', '#ec4899', '#06b6d4', '#1f2937'], buildUniformMatrix('C')),
  buildPlannedDesign(19, 'scandinavian', 'Escandinavo', 'Madeira clara natural, linhas acolhedoras, tecidos neutros e ergonomia funcional.', 'P2', '19_scandinavian.png', ['#d6b892', '#e7e5e4', '#9ca3af', '#57737a'], buildUniformMatrix('C')),
  buildPlannedDesign(20, 'japandi', 'Japandi', 'Proporções baixas serenas, ripas de carvalho/bambu, linho natural e encaixes aparentes.', 'P3', '20_japandi.png', ['#c8a87e', '#e5dfd3', '#78716c', '#3f3f46'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'C', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(21, 'baroque-rococo', 'Barroco / Rococó', 'Entalhes dourados exuberantes, pés cabriolé curvos, conchas e veludo capitonê.', 'P3', '21_baroque_rococo.png', ['#d4af37', '#7f1d1d', '#f5efe6', '#5b3a29'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'A', 'C', 'C', 'C', 'A', 'C'])),
  buildPlannedDesign(22, 'gothic', 'Gótico', 'Arcos ogivais, madeira escura entalhada, ferro forjado pontiagudo e vitrais profundos.', 'P3', '22_gothic.png', ['#2e2522', '#3f3f46', '#7f1d1d', '#a16207'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'N', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(23, 'industrial', 'Industrial', 'Aço estrutural, chapas rebitadas, tubos galvanizados e madeira bruta de oficina.', 'P1', '23_industrial.png', ['#4b5563', '#6b4f3a', '#374151', '#b45309'], buildUniformMatrix('C')),
  buildPlannedDesign(24, 'rustic-farmhouse', 'Rústico / Farmhouse', 'Madeira maciça artesanal, fibras trançadas, ferro escurecido e cerâmica fosca.', 'P2', '24_rustic_farmhouse.png', ['#9c7550', '#e5dfd5', '#44403c', '#84654d'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'C', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(25, 'brazilian-modernism', 'Modernismo Brasileiro', 'Madeira tropical escura (jacarandá), palhinha trançada, couro caramelo e curvas esculturais.', 'P2', '25_modernismo_brasileiro.png', ['#6b361e', '#a85f32', '#d4a66a', '#c9b79c'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(26, 'medieval', 'Medieval', 'Tábuas pesadas, aduelas, ferro forjado batido, couro espesso e ferragens utilitárias.', 'P1', '26_medieval.png', ['#6f4e37', '#3f3f46', '#7c3f23', '#a89f91'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'N', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(27, 'high-fantasy', 'High Fantasy', 'Artefatos ornamentados em ouro e madeira nobre, engastes de cristais e relevos rúnicos.', 'P2', '27_high_fantasy.png', ['#c8a24b', '#4c3222', '#2563eb', '#38bdf8'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'A', 'C'])),
  buildPlannedDesign(28, 'elven', 'Élfico', 'Linhas fluidas assimétricas, madeira clara encurvada, motivos foliares e prata acetinada.', 'P3', '28_elfico.png', ['#d8ccb8', '#cbd5e1', '#4d7c59', '#e5c158'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'A', 'C', 'C', 'C', 'A', 'C'])),
  buildPlannedDesign(29, 'dwarven', 'Anão / Dwarven', 'Pedra talhada maciça, bronze pesado, chanfros geométricos angulares e entalhes profundos.', 'P3', '29_anao_dwarven.png', ['#6b7280', '#a1743a', '#4b5563', '#f59e0b'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(30, 'dark-fantasy', 'Dark Fantasy', 'Silhuetas austeras e pontiagudas, ferro escurecido, pedra gasta e acentos sombrios.', 'P3', '30_dark_fantasy.png', ['#27272a', '#44403c', '#7f1d1d', '#a855f7'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'A', 'C'])),
  buildPlannedDesign(31, 'fairy-fantasy', 'Fairy Fantasy', 'Formas botânicas lúdicas, raízes retorcidas, cogumelos, pétalas e fibras naturais.', 'P3', '31_fairy_fantasy.png', ['#7c5840', '#4d7c59', '#f472b6', '#fde047'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'N', 'A', 'C', 'C', 'C', 'C', 'A', 'C'])),
  buildPlannedDesign(32, 'ancient-mythological', 'Mitológico / Civilizações Antigas', 'Pedra talhada, colunas caneladas, cerâmica terracota, bronze patinado e baixos-relevos.', 'P3', '32_mitologico_civilizacoes_antigas.png', ['#d6c7ae', '#a97142', '#9a4f38', '#4f7a6c'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'N', 'A', 'C', 'C', 'C', 'C', 'A', 'C'])),
  buildPlannedDesign(33, 'magipunk', 'Magipunk / Arcanepunk', 'Engenharia arcana híbrida com latão, condutores de energia, runas e cristais energéticos.', 'P2', '33_magipunk_arcanepunk.png', ['#334155', '#c49844', '#38bdf8', '#a855f7'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'C', 'C'])),
  buildPlannedDesign(34, 'aquatic-atlantean', 'Aquático / Atlante', 'Conchas, madrepérola, coral ramificado, bronze marinho oxidado e vidro azul-turquesa.', 'P3', '34_aquatico_atlante.png', ['#3d7a80', '#d6d2c4', '#4d8b7f', '#22d3ee'], buildMatrixFromTuple(['C', 'C', 'C', 'C', 'A', 'A', 'C', 'C', 'C', 'C', 'A', 'C'])),
] as const;

export function isValidDesignStyleId(value: unknown): value is DesignStyleId {
  return typeof value === 'string' && DESIGN_STYLES.some((entry) => entry.id === value);
}

export function getDesignStyleDescriptor(designId: DesignStyleId): DesignStyleDescriptor {
  const found = DESIGN_STYLES.find((entry) => entry.id === designId);
  if (!found) {
    throw new Error(`Unknown design style: ${designId}`);
  }
  return found;
}

export function getDesignFamilyProfile(
  designId: DesignStyleId,
  familyId: string,
): DesignFamilyProfile | undefined {
  const descriptor = getDesignStyleDescriptor(designId);
  return descriptor.familyProfiles.find((profile) => profile.familyId === familyId);
}

export function listImplementedDesignStyles(): readonly DesignStyleDescriptor[] {
  return DESIGN_STYLES.filter((entry) => entry.availability === 'implemented');
}

export function evaluateDesignCompatibility(
  familyId: string,
  designId: DesignStyleId,
): DesignCompatibilityReport {
  const descriptor = getDesignStyleDescriptor(designId);
  const profile = descriptor.familyProfiles.find((entry) => entry.familyId === familyId);
  const conceptual = descriptor.conceptualMatrix[familyId] ?? 'C';
  const availability: DesignAvailability = profile?.availability ?? descriptor.availability;
  const isGeneratable = availability === 'implemented' || availability === 'experimental';
  const suggested = listImplementedDesignStyles()
    .map((entry) => entry.id)
    .filter((id) => id !== designId);

  let reason: string;
  if (isGeneratable) {
    reason =
      conceptual === 'A'
        ? `Implementado com adaptação estrutural dedicada para "${familyId}".`
        : `Design "${descriptor.label}" totalmente implementado para "${familyId}".`;
  } else if (availability === 'unsupported' || conceptual === 'N') {
    reason = `O design "${descriptor.label}" não é recomendado para "${familyId}" no contrato conceitual.`;
  } else {
    reason = `O design "${descriptor.label}" ainda está planejado no catálogo e não possui gerador ativo para "${familyId}".`;
  }

  return {
    familyId,
    designStyle: designId,
    availability,
    conceptualCompatibility: conceptual,
    isGeneratable,
    supportedArchetypes: profile?.supportedArchetypes ?? [],
    defaultArchetype: profile?.defaultArchetype ?? 'default',
    reason,
    suggestedAlternativeDesigns: suggested,
  };
}

export function resolveDefaultDesignParameters(designId: DesignStyleId): ParameterRecord {
  const descriptor = getDesignStyleDescriptor(designId);
  if (!descriptor.compositionSelector) {
    return {};
  }
  return {
    [descriptor.compositionSelector.key]: descriptor.compositionSelector.defaultValue,
  };
}

export function resolveDefaultComponentInstances(
  designId: DesignStyleId,
  familyId: string,
): readonly ComponentInstanceDescriptor[] {
  const profile = getDesignFamilyProfile(designId, familyId);
  if (!profile) return [];
  return profile.componentBindings.map((binding) => ({
    id: binding.instanceId,
    type: binding.componentType,
    version: binding.version,
    attachmentId: binding.attachmentId,
    enabled: binding.defaultEnabled,
    isRequired: binding.isRequired,
  }));
}

export function resolveDefaultComponentParameters(
  designId: DesignStyleId,
  familyId: string,
): Readonly<Record<string, ParameterRecord>> {
  const profile = getDesignFamilyProfile(designId, familyId);
  if (!profile) return {};
  const map: Record<string, ParameterRecord> = {};
  for (const binding of profile.componentBindings) {
    const schemaDef = findSharedComponentDescriptor(binding.componentType);
    const merged: Record<string, ParameterValue> = {};
    if (schemaDef) {
      for (const def of schemaDef.schema) {
        merged[def.key] = def.defaultValue;
      }
    }
    if (binding.defaultParameters) {
      for (const [k, v] of Object.entries(binding.defaultParameters)) {
        merged[k] = v;
      }
    }
    map[binding.instanceId] = merged;
  }
  return map;
}
