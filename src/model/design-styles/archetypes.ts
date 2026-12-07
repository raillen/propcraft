import type { ParameterRecord, ParameterValue } from '../assets/contract';
import type { DesignStyleId, StructuralArchetypeDescriptor } from './contract';

export const FAMILY_ARCHETYPES: Readonly<Record<string, readonly StructuralArchetypeDescriptor[]>> = {
  'furniture.chair': [
    {
      id: 'four-legs',
      familyId: 'furniture.chair',
      label: 'Quatro pés',
      description: 'Estrutura clássica com quatro pernas independentes e travessas opcionais.',
      parameterSync: { baseStyle: 'four-legs' },
    },
    {
      id: 'pedestal',
      familyId: 'furniture.chair',
      label: 'Pedestal / Tulipa',
      description: 'Base central em pedestal ou trompete giratório com suporte radial.',
      parameterSync: { baseStyle: 'pedestal' },
    },
    {
      id: 'capsule',
      familyId: 'furniture.chair',
      label: 'Cápsula envolvente',
      description: 'Concha curva contínua sobre base pedestal/trompete Space-Age.',
      parameterSync: { baseStyle: 'pedestal', backStyle: 'curved-shell' },
      supportedDesigns: ['neutral', 'atompunk'],
    },
    {
      id: 'sled',
      familyId: 'furniture.chair',
      label: 'Tubular / Trenó',
      description: 'Estrutura contínua em barra metálica tubular tipo trenó.',
      parameterSync: { baseStyle: 'sled' },
    },
    {
      id: 'monoblock-plastic',
      familyId: 'furniture.chair',
      label: 'Monobloco moldado',
      description: 'Carcaça estrutural contínua em peça única moldada.',
      parameterSync: { baseStyle: 'monoblock-plastic' },
    },
    {
      id: 'folding-x',
      familyId: 'furniture.chair',
      label: 'Dobrável em X',
      description: 'Pés cruzados articulados com travamento leve.',
      parameterSync: { baseStyle: 'folding-x' },
    },
    {
      id: 'rocking',
      familyId: 'furniture.chair',
      label: 'Balanço',
      description: 'Arcos inferiores curvos para balanço contínuo.',
      parameterSync: { baseStyle: 'rocking' },
    },
    {
      id: 'beach-folding',
      familyId: 'furniture.chair',
      label: 'Praia dobrável',
      description: 'Quadro tubular leve de alumínio com lona tencionada.',
      parameterSync: { baseStyle: 'beach-folding' },
    },
  ],
  'furniture.table': [
    {
      id: 'four-legs',
      familyId: 'furniture.table',
      label: 'Quatro pés',
      description: 'Tampo apoiado por quatro pernas nos cantos com avental opcional.',
      parameterSync: { baseStyle: 'four-legs' },
    },
    {
      id: 'pedestal',
      familyId: 'furniture.table',
      label: 'Pedestal central',
      description: 'Coluna central única com base circular ou trompete.',
      parameterSync: { baseStyle: 'pedestal' },
    },
    {
      id: 'trestle',
      familyId: 'furniture.table',
      label: 'Cavalete',
      description: 'Suportes laterais unidos por travessa longitudinal.',
      parameterSync: { baseStyle: 'trestle' },
    },
    {
      id: 'bistro-claw',
      familyId: 'furniture.table',
      label: 'Bistrô / Garras',
      description: 'Coluna central torneada com sapatas radiais em garras.',
      parameterSync: { baseStyle: 'bistro-claw' },
    },
    {
      id: 'hairpin',
      familyId: 'furniture.table',
      label: 'Grampo metálico',
      description: 'Hastes duplas finas em aço dobrado.',
      parameterSync: { baseStyle: 'hairpin' },
    },
    {
      id: 'folding-x',
      familyId: 'furniture.table',
      label: 'Dobrável em X',
      description: 'Suportes laterais cruzados portáteis.',
      parameterSync: { baseStyle: 'folding-x' },
    },
    {
      id: 'monoblock-plastic',
      familyId: 'furniture.table',
      label: 'Monobloco moldado',
      description: 'Estrutura integrada de tampo e pés moldados.',
      parameterSync: { baseStyle: 'monoblock-plastic' },
    },
  ],
  'furniture.shelf': [
    {
      id: 'panel',
      familyId: 'furniture.shelf',
      label: 'Chapas / Nichos',
      description: 'Laterais maciças com nichos modulares e fundo opcional.',
      parameterSync: { frameStyle: 'panel' },
    },
    {
      id: 'industrial',
      familyId: 'furniture.shelf',
      label: 'Estrutura metálica / Tubos',
      description: 'Montantes metálicos aparentes com travamento em X.',
      parameterSync: { frameStyle: 'industrial' },
    },
  ],
  'furniture.cabinet': [
    {
      id: 'paneled-case',
      familyId: 'furniture.cabinet',
      label: 'Gabinete em painéis',
      description: 'Carcaça modular com portas articuladas e gavetas deslizantes.',
    },
    {
      id: 'molded-console',
      familyId: 'furniture.cabinet',
      label: 'Console moldado',
      description: 'Carcaça arredondada com molduras contínuas e puxadores integrados.',
      supportedDesigns: ['neutral', 'atompunk'],
    },
    {
      id: 'victorian-case',
      familyId: 'furniture.cabinet',
      label: 'Gabinete relojoeiro',
      description: 'Carcaça em madeira nobre com ferragens de latão e engrenagens.',
      supportedDesigns: ['neutral', 'steampunk'],
    },
  ],
  'electronics.monitor': [
    {
      id: 'lcd',
      familyId: 'electronics.monitor',
      label: 'Painel plano LCD',
      description: 'Monitor plano contemporâneo de perfil fino.',
      parameterSync: { displayType: 'lcd' },
    },
    {
      id: 'ultra-thin',
      familyId: 'electronics.monitor',
      label: 'OLED ultrafino',
      description: 'Chassi ultradelgado com moldura mínima.',
      parameterSync: { displayType: 'ultra-thin' },
    },
    {
      id: 'curved',
      familyId: 'electronics.monitor',
      label: 'Painel curvo',
      description: 'Superfície cilíndrica panorâmica.',
      parameterSync: { displayType: 'curved' },
    },
    {
      id: 'crt',
      familyId: 'electronics.monitor',
      label: 'Tubo CRT clássico',
      description: 'Carcaça profunda com tubo convexo e grade traseira.',
      parameterSync: { displayType: 'crt' },
    },
    {
      id: 'retro-terminal',
      familyId: 'electronics.monitor',
      label: 'Terminal fosforescente',
      description: 'Terminal industrial de fósforo com console dedicado.',
      parameterSync: { displayType: 'retro-terminal' },
    },
    {
      id: 'retro-futurist',
      familyId: 'electronics.monitor',
      label: 'Cápsula CRT Space-Age',
      description: 'Carcaça encapsulada estilo Space-Age/Atompunk com lente convexa.',
      parameterSync: { displayType: 'retro-futurist' },
    },
    {
      id: 'broadcast-pvm',
      familyId: 'electronics.monitor',
      label: 'Monitor de estúdio PVM',
      description: 'Chassi técnico com alças frontais e mostradores de calibração.',
      parameterSync: { displayType: 'broadcast-pvm' },
    },
  ],
  'appliances.refrigerator': [
    {
      id: 'single',
      familyId: 'appliances.refrigerator',
      label: 'Porta única',
      description: 'Gabinete compacto ou clássico de porta única.',
      parameterSync: { layout: 'single' },
    },
    {
      id: 'duplex',
      familyId: 'appliances.refrigerator',
      label: 'Duplex (2 portas)',
      description: 'Compartimento refrigerado inferior e freezer superior.',
      parameterSync: { layout: 'duplex' },
    },
    {
      id: 'side-by-side',
      familyId: 'appliances.refrigerator',
      label: 'Side-by-Side',
      description: 'Duas portas verticais paralelas com dispenser frontal opcional.',
      parameterSync: { layout: 'side-by-side' },
    },
  ],
  'containers.barrel': [
    {
      id: 'coopered-staves',
      familyId: 'containers.barrel',
      label: 'Aduelas de madeira',
      description: 'Tonel cooperado em aduelas 3D individuais e aros metálicos.',
      parameterSync: { variant: 'wood' },
    },
    {
      id: 'metal-drum',
      familyId: 'containers.barrel',
      label: 'Tambor metálico',
      description: 'Cilindro metálico contínuo com nervuras estruturais.',
      parameterSync: { variant: 'metal' },
    },
    {
      id: 'fantasy-cask',
      familyId: 'containers.barrel',
      label: 'Barril reforçado',
      description: 'Aduelas reforçadas com rebites ornamentais.',
      parameterSync: { variant: 'fantasy' },
    },
    {
      id: 'capsule',
      familyId: 'containers.barrel',
      label: 'Cápsula / Caldeira lisa',
      description: 'Casco contínuo revolucionado para reservatórios pressurizados ou Space-Age.',
      supportedDesigns: ['neutral', 'atompunk', 'steampunk'],
    },
  ],
  'containers.bottle': [
    {
      id: 'cylindrical',
      familyId: 'containers.bottle',
      label: 'Cilíndrica',
      description: 'Corpo cilíndrico reto com ombro suave.',
      parameterSync: { profile: 'cylindrical' },
    },
    {
      id: 'rounded',
      familyId: 'containers.bottle',
      label: 'Arredondada',
      description: 'Silhueta bulbosa orgânica.',
      parameterSync: { profile: 'rounded' },
    },
    {
      id: 'flask',
      familyId: 'containers.bottle',
      label: 'Frasco alquímico',
      description: 'Base larga afunilando para gargalo esbelto.',
      parameterSync: { profile: 'flask' },
    },
    {
      id: 'wine',
      familyId: 'containers.bottle',
      label: 'Garrafa clássica (Bordeaux)',
      description: 'Corpo alongado com ombros marcados e gargalo estreito.',
      parameterSync: { profile: 'wine' },
    },
    {
      id: 'jug',
      familyId: 'containers.bottle',
      label: 'Jarro com alça',
      description: 'Recipiente com alça lateral curva varrida.',
      parameterSync: { profile: 'jug' },
    },
  ],
  'containers.crate': [
    {
      id: 'wood',
      familyId: 'containers.crate',
      label: 'Ripas de madeira',
      description: 'Caixa estruturada em tábuas, postes internos e cantoneiras.',
      parameterSync: { variant: 'wood' },
    },
    {
      id: 'cardboard',
      familyId: 'containers.crate',
      label: 'Papelão ondulado',
      description: 'Embalagem leve com abas dobráveis e fita.',
      parameterSync: { variant: 'cardboard' },
    },
    {
      id: 'plastic',
      familyId: 'containers.crate',
      label: 'Caixa moldada / Euro',
      description: 'Contêiner moldado com colar de empilhamento e alças vazadas.',
      parameterSync: { variant: 'plastic' },
    },
  ],
  'street.park-bench': [
    {
      id: 'metal',
      familyId: 'street.park-bench',
      label: 'Laterais metálicas',
      description: 'Pés fundidos ou tubulares metálicos com ripas de assento.',
      parameterSync: { frameStyle: 'metal' },
    },
    {
      id: 'wood',
      familyId: 'street.park-bench',
      label: 'Estrutura em madeira',
      description: 'Apoios e travessas integralmente em madeira maciça.',
      parameterSync: { frameStyle: 'wood' },
    },
    {
      id: 'concrete',
      familyId: 'street.park-bench',
      label: 'Blocos de concreto',
      description: 'Suportes monolíticos em concreto com assento ripado.',
      parameterSync: { frameStyle: 'concrete' },
    },
  ],
  'street.street-bin': [
    {
      id: 'cylindrical',
      familyId: 'street.street-bin',
      label: 'Cilíndrica / Cápsula',
      description: 'Corpo circular com abertura superior ou lateral.',
      parameterSync: { variant: 'cylindrical' },
    },
    {
      id: 'rectangular',
      familyId: 'street.street-bin',
      label: 'Gabinete seletivo',
      description: 'Módulo retangular para 1 a 3 bocas seletivas.',
      parameterSync: { variant: 'rectangular' },
    },
    {
      id: 'mounted',
      familyId: 'street.street-bin',
      label: 'Suspensa em poste',
      description: 'Recipiente elevado fixado em coluna vertical.',
      parameterSync: { variant: 'mounted' },
    },
  ],
  'street.street-light': [
    {
      id: 'led',
      familyId: 'street.street-light',
      label: 'Cabeçote aerodinâmico / LED',
      description: 'Luminária moderna ou cápsula com aletas de dissipação.',
      parameterSync: { headStyle: 'led' },
    },
    {
      id: 'lantern',
      familyId: 'street.street-light',
      label: 'Lanterna clássica',
      description: 'Lanterna hexagonal envidraçada com coroa superior.',
      parameterSync: { headStyle: 'lantern' },
    },
    {
      id: 'globe',
      familyId: 'street.street-light',
      label: 'Globo opalino',
      description: 'Difusor esférico contínuo sobre suporte radial.',
      parameterSync: { headStyle: 'globe' },
    },
  ],
  'furniture.sofa': [
    {
      id: 'standard',
      familyId: 'furniture.sofa',
      label: 'Estofado reto',
      description: 'Sofá linear estofado de 2 a 4 lugares com assento simétrico.',
      parameterSync: { frameStyle: 'upholstered', layout: 'standard' },
    },
    {
      id: 'chaise-left',
      familyId: 'furniture.sofa',
      label: 'Chaise esquerda',
      description: 'Extensão alongada de descanso no módulo esquerdo.',
      parameterSync: { frameStyle: 'upholstered', layout: 'chaise-left' },
    },
    {
      id: 'chaise-right',
      familyId: 'furniture.sofa',
      label: 'Chaise direita',
      description: 'Extensão alongada de descanso no módulo direito.',
      parameterSync: { frameStyle: 'upholstered', layout: 'chaise-right' },
    },
    {
      id: 'sectional-l',
      familyId: 'furniture.sofa',
      label: 'Seccional em L',
      description: 'Módulo de canto em L com encosto envolvente lateral.',
      parameterSync: { frameStyle: 'upholstered', layout: 'sectional-l' },
    },
    {
      id: 'chesterfield',
      familyId: 'furniture.sofa',
      label: 'Clássico Chesterfield',
      description: 'Braços e encosto enrolados na mesma altura com capitonê e tachas.',
      parameterSync: { frameStyle: 'chesterfield', layout: 'standard', armStyle: 'rolled', backStyle: 'tight-tufted' },
    },
    {
      id: 'wood-frame',
      familyId: 'furniture.sofa',
      label: 'Madeira torneada',
      description: 'Estrutura de madeira aparente com pés/montantes torneados e braços vazados.',
      parameterSync: { frameStyle: 'wood-frame', layout: 'standard' },
    },
    {
      id: 'wood-slatted',
      familyId: 'furniture.sofa',
      label: 'Futon madeira ripada',
      description: 'Saia e laterais curvas em ripas verticais de madeira com futon capitonado.',
      parameterSync: { frameStyle: 'wood-slatted', layout: 'standard' },
    },
    {
      id: 'bamboo',
      familyId: 'furniture.sofa',
      label: 'Bambu natural',
      description: 'Estrutura tubular de bambu com nós aparentes, balaustres e amarrações.',
      parameterSync: { frameStyle: 'bamboo', layout: 'standard' },
    },
  ],
  'lighting-decor.desk-lamp': [
    {
      id: 'articulated-architect',
      familyId: 'lighting-decor.desk-lamp',
      label: 'Arquiteto articulada',
      description: 'Braço duplo articulado com articulação de cotovelo e cabeça inclinável.',
      parameterSync: { lampStyle: 'articulated-architect', shadeShape: 'cone' },
    },
    {
      id: 'classic-shade',
      familyId: 'lighting-decor.desk-lamp',
      label: 'Abajur clássico',
      description: 'Base torneada ou cerâmica com cúpula central tradicional.',
      parameterSync: { lampStyle: 'classic-shade', shadeShape: 'cone' },
    },
    {
      id: 'mushroom-dome',
      familyId: 'lighting-decor.desk-lamp',
      label: 'Cogumelo / Domo',
      description: 'Haste escultural afunilada sob cúpula hemisférica contínua.',
      parameterSync: { lampStyle: 'mushroom-dome', shadeShape: 'dome' },
    },
    {
      id: 'banker',
      familyId: 'lighting-decor.desk-lamp',
      label: 'Banqueiro / Biblioteca',
      description: 'Calha horizontal basculante sobre suporte de mesa clássico.',
      parameterSync: { lampStyle: 'banker', shadeShape: 'banker-trough' },
    },
  ],
  'appliances.stove': [
    {
      id: 'gas',
      familyId: 'appliances.stove',
      label: 'Queimadores a gás',
      description: 'Mesa rebaixada com queimadores e trempes de ferro fundido.',
      parameterSync: { cooktopType: 'gas' },
    },
    {
      id: 'electric-coil',
      familyId: 'appliances.stove',
      label: 'Espirais elétricas',
      description: 'Bocas com resistências helicoidais concêntricas.',
      parameterSync: { cooktopType: 'electric-coil' },
    },
    {
      id: 'induction',
      familyId: 'appliances.stove',
      label: 'Indução vitrocerâmica',
      description: 'Tampo plano liso de vidro cerâmico com zonas marcadas.',
      parameterSync: { cooktopType: 'induction' },
    },
  ],
  'furniture.bed': [
    {
      id: 'double',
      familyId: 'furniture.bed',
      label: 'Casal / Queen',
      description: 'Estrutura de cama ampla apoiada em 4 pés com estrado ripado e cabeceira.',
      parameterSync: { bedLayout: 'double' },
    },
    {
      id: 'single',
      familyId: 'furniture.bed',
      label: 'Solteiro',
      description: 'Cama individual compacta com estrado elevado e cabeceira configurável.',
      parameterSync: { bedLayout: 'single' },
    },
    {
      id: 'platform',
      familyId: 'furniture.bed',
      label: 'Plataforma baixa',
      description: 'Base plataforma rente ao piso com moldura perimetral e zócalo recuado.',
      parameterSync: { bedLayout: 'platform' },
    },
    {
      id: 'bunk',
      familyId: 'furniture.bed',
      label: 'Beliche dois andares',
      description: 'Estrutura vertical dupla com grades de proteção superiores e escada lateral.',
      parameterSync: { bedLayout: 'bunk' },
    },
  ],
  'furniture.desk': [
    {
      id: 'pedestal-right',
      familyId: 'furniture.desk',
      label: 'Gaveteiro à direita',
      description: 'Bancada de trabalho com gaveteiro integrado à direita e pernas à esquerda.',
      parameterSync: { deskStyle: 'pedestal-right' },
    },
    {
      id: 'standard',
      familyId: 'furniture.desk',
      label: 'Aberta quatro pés',
      description: 'Escrivaninha reta minimalista apoiada em quatro pernas e travessa traseira.',
      parameterSync: { deskStyle: 'standard' },
    },
    {
      id: 'pedestal-left',
      familyId: 'furniture.desk',
      label: 'Gaveteiro à esquerda',
      description: 'Bancada com gaveteiro modular posicionado no lado esquerdo.',
      parameterSync: { deskStyle: 'pedestal-left' },
    },
    {
      id: 'double-pedestal',
      familyId: 'furniture.desk',
      label: 'Executiva dupla',
      description: 'Mesa diretoria robusta apoiada sobre dois gaveteiros simétricos.',
      parameterSync: { deskStyle: 'double-pedestal' },
    },
    {
      id: 'trestle',
      familyId: 'furniture.desk',
      label: 'Cavalete de arquiteto',
      description: 'Tampo apoiado sobre cavaletes laterais em A com prateleiras integradas.',
      parameterSync: { deskStyle: 'trestle' },
    },
    {
      id: 'l-shaped',
      familyId: 'furniture.desk',
      label: 'Estação em L',
      description: 'Bancada de canto com ala lateral estendida para múltiplos equipamentos.',
      parameterSync: { deskStyle: 'l-shaped' },
    },
  ],
  'lighting-decor.floor-lamp': [
    {
      id: 'arc',
      familyId: 'lighting-decor.floor-lamp',
      label: 'Arco suspenso',
      description: 'Haste curva em arco longo equilibrada por contrapeso cilíndrico de piso.',
      parameterSync: { lampStyle: 'arc', shadeShape: 'dome' },
    },
    {
      id: 'column',
      familyId: 'lighting-decor.floor-lamp',
      label: 'Coluna clássica',
      description: 'Haste vertical reta sobre base disco pesada e cúpula tradicional.',
      parameterSync: { lampStyle: 'column', shadeShape: 'drum' },
    },
    {
      id: 'tripod',
      familyId: 'lighting-decor.floor-lamp',
      label: 'Tripé escultural',
      description: 'Três pernas abertas convergindo em colar central sob cúpula tambor.',
      parameterSync: { lampStyle: 'tripod', shadeShape: 'drum' },
    },
    {
      id: 'torchiere',
      familyId: 'lighting-decor.floor-lamp',
      label: 'Torchiere uplight',
      description: 'Coluna alta com taça invertida direcionando luz difusa para o teto.',
      parameterSync: { lampStyle: 'torchiere', shadeShape: 'uplight-bowl' },
    },
  ],
  'furniture.stool': [
    {
      id: 'four-legs',
      familyId: 'furniture.stool',
      label: 'Quatro pés com apoio',
      description: 'Banqueta clássica de quatro pernas inclinadas com travessas perimetrais.',
      parameterSync: { stoolStyle: 'four-legs' },
    },
    {
      id: 'three-legs',
      familyId: 'furniture.stool',
      label: 'Tripé três pernas',
      description: 'Banqueta escultural de três pernas a 120° com triângulo estrutural.',
      parameterSync: { stoolStyle: 'three-legs' },
    },
    {
      id: 'pedestal-swivel',
      familyId: 'furniture.stool',
      label: 'Pedestal giratório',
      description: 'Coluna central cromada sobre disco pesado com aro apoia-pés raiado.',
      parameterSync: { stoolStyle: 'pedestal-swivel' },
    },
    {
      id: 'drafting-screw',
      familyId: 'furniture.stool',
      label: 'Fuso regulável oficina',
      description: 'Base industrial de quatro pernas convergindo em cubo com fuso roscado central.',
      parameterSync: { stoolStyle: 'drafting-screw' },
    },
  ],
  'furniture.armchair': [
    {
      id: 'club',
      familyId: 'furniture.armchair',
      label: 'Poltrona Club',
      description: 'Poltrona profunda de leitura com braços encorpados e almofada estofada.',
      parameterSync: { armchairStyle: 'club' },
    },
    {
      id: 'wingback',
      familyId: 'furniture.armchair',
      label: 'Wingback com abas',
      description: 'Encosto alto com abas laterais envolventes integradas aos braços.',
      parameterSync: { armchairStyle: 'wingback' },
    },
    {
      id: 'midcentury-shell',
      familyId: 'furniture.armchair',
      label: 'Concha Mid-Century',
      description: 'Casco externo moldado em madeira/fibra abraçando almofadas estofadas.',
      parameterSync: { armchairStyle: 'midcentury-shell' },
    },
    {
      id: 'modern-tub',
      familyId: 'furniture.armchair',
      label: 'Poltrona Tub curva',
      description: 'Parede semicircular contínua unindo encosto e braços em uma só curva.',
      parameterSync: { armchairStyle: 'modern-tub' },
    },
  ],
  'furniture.nightstand': [
    {
      id: 'cubby-drawer',
      familyId: 'furniture.nightstand',
      label: 'Nicho aberto + gaveta',
      description: 'Criado-mudo com nicho superior aberto e gaveta deslizante sobre pés cônicos.',
      parameterSync: { nightstandStyle: 'cubby-drawer' },
    },
    {
      id: 'drawers-legs',
      familyId: 'furniture.nightstand',
      label: 'Gaveteiro sobre pés',
      description: 'Carcaça clássica com 1 a 3 gavetas deslizantes sobre quatro pés.',
      parameterSync: { nightstandStyle: 'drawers-legs' },
    },
    {
      id: 'plinth-modern',
      familyId: 'furniture.nightstand',
      label: 'Bloco rodapé recuado',
      description: 'Criado-mudo contemporâneo apoiado em rodapé recuado contínuo.',
      parameterSync: { nightstandStyle: 'plinth-modern' },
    },
    {
      id: 'wall-floating',
      familyId: 'furniture.nightstand',
      label: 'Suspenso de parede',
      description: 'Console compacto com régua traseira de fixação em parede.',
      parameterSync: { nightstandStyle: 'wall-floating' },
    },
  ],
  'furniture.dresser': [
    {
      id: 'single-column',
      familyId: 'furniture.dresser',
      label: 'Coluna única de gavetas',
      description: 'Cômoda clássica com gavetas de largura total empilhadas sobre pés cônicos ou rodapé recuado.',
      parameterSync: { dresserStyle: 'single-column' },
    },
    {
      id: 'double-column',
      familyId: 'furniture.dresser',
      label: 'Coluna dupla',
      description: 'Cômoda larga com duas colunas de gavetas separadas por divisória central.',
      parameterSync: { dresserStyle: 'double-column' },
    },
    {
      id: 'split-top',
      familyId: 'furniture.dresser',
      label: 'Fileira superior bipartida',
      description: 'Gavetas inteiras abaixo de uma fileira superior dividida em duas gavetas menores.',
      parameterSync: { dresserStyle: 'split-top' },
    },
  ],
  'furniture.ottoman': [
    {
      id: 'cube',
      familyId: 'furniture.ottoman',
      label: 'Pufe quadrado',
      description: 'Pufe cúbico estofado com almofada loftada sobre base sólida.',
      parameterSync: { ottomanStyle: 'cube' },
    },
    {
      id: 'round',
      familyId: 'furniture.ottoman',
      label: 'Pufe redondo',
      description: 'Tambor redondo estofado com almofada circular e pés ou rodapé recuado.',
      parameterSync: { ottomanStyle: 'round' },
    },
    {
      id: 'storage-chest',
      familyId: 'furniture.ottoman',
      label: 'Baú com tampa articulada',
      description: 'Baú oco com tampa estofada articulada na dobradiça traseira.',
      parameterSync: { ottomanStyle: 'storage-chest' },
    },
  ],
};

export function listArchetypesForFamily(
  familyId: string,
  designStyle?: DesignStyleId,
): readonly StructuralArchetypeDescriptor[] {
  const all = FAMILY_ARCHETYPES[familyId] ?? [];
  if (!designStyle) {
    return all;
  }
  return all.filter(
    (entry) => !entry.supportedDesigns || entry.supportedDesigns.includes(designStyle),
  );
}

export function findArchetypeDescriptor(
  familyId: string,
  archetypeId: string,
): StructuralArchetypeDescriptor | undefined {
  return (FAMILY_ARCHETYPES[familyId] ?? []).find((entry) => entry.id === archetypeId);
}

export function inferStructuralArchetype(
  familyId: string,
  parameters: ParameterRecord,
  designStyle: DesignStyleId,
): string {
  const readStr = (key: string): string | undefined => {
    const val = parameters[key];
    return typeof val === 'string' ? val : undefined;
  };

  switch (familyId) {
    case 'furniture.chair': {
      const baseStyle = readStr('baseStyle') ?? 'four-legs';
      const backStyle = readStr('backStyle');
      if (designStyle === 'atompunk' && baseStyle === 'pedestal' && backStyle === 'curved-shell') {
        return 'capsule';
      }
      return findArchetypeDescriptor(familyId, baseStyle)?.id ?? 'four-legs';
    }
    case 'furniture.table': {
      const baseStyle = readStr('baseStyle') ?? 'four-legs';
      return findArchetypeDescriptor(familyId, baseStyle)?.id ?? 'four-legs';
    }
    case 'furniture.shelf': {
      const frameStyle = readStr('frameStyle') ?? 'panel';
      return findArchetypeDescriptor(familyId, frameStyle)?.id ?? 'panel';
    }
    case 'furniture.cabinet': {
      if (designStyle === 'atompunk') return 'molded-console';
      if (designStyle === 'steampunk') return 'victorian-case';
      return 'paneled-case';
    }
    case 'electronics.monitor': {
      const displayType = readStr('displayType') ?? 'lcd';
      return findArchetypeDescriptor(familyId, displayType)?.id ?? 'lcd';
    }
    case 'appliances.refrigerator': {
      const layout = readStr('layout') ?? 'duplex';
      return findArchetypeDescriptor(familyId, layout)?.id ?? 'duplex';
    }
    case 'containers.barrel': {
      if (designStyle === 'atompunk' || designStyle === 'steampunk') {
        return 'capsule';
      }
      const variant = readStr('variant') ?? 'wood';
      if (variant === 'metal') return 'metal-drum';
      if (variant === 'fantasy') return 'fantasy-cask';
      return 'coopered-staves';
    }
    case 'containers.bottle': {
      const profile = readStr('profile') ?? 'wine';
      return findArchetypeDescriptor(familyId, profile)?.id ?? 'wine';
    }
    case 'containers.crate': {
      const variant = readStr('variant') ?? 'wood';
      return findArchetypeDescriptor(familyId, variant)?.id ?? 'wood';
    }
    case 'street.park-bench': {
      const frameStyle = readStr('frameStyle') ?? 'metal';
      return findArchetypeDescriptor(familyId, frameStyle)?.id ?? 'metal';
    }
    case 'street.street-bin': {
      const variant = readStr('variant') ?? 'cylindrical';
      return findArchetypeDescriptor(familyId, variant)?.id ?? 'cylindrical';
    }
    case 'street.street-light': {
      const headStyle = readStr('headStyle') ?? 'led';
      return findArchetypeDescriptor(familyId, headStyle)?.id ?? 'led';
    }
    case 'furniture.sofa': {
      const frameStyle = readStr('frameStyle') ?? 'upholstered';
      if (frameStyle !== 'upholstered') {
        return findArchetypeDescriptor(familyId, frameStyle)?.id ?? 'standard';
      }
      const layout = readStr('layout') ?? 'standard';
      return findArchetypeDescriptor(familyId, layout)?.id ?? 'standard';
    }
    case 'lighting-decor.desk-lamp': {
      const lampStyle = readStr('lampStyle') ?? 'articulated-architect';
      return findArchetypeDescriptor(familyId, lampStyle)?.id ?? 'articulated-architect';
    }
    case 'appliances.stove': {
      const cooktopType = readStr('cooktopType') ?? 'gas';
      return findArchetypeDescriptor(familyId, cooktopType)?.id ?? 'gas';
    }
    case 'furniture.bed': {
      const bedLayout = readStr('bedLayout') ?? 'double';
      return findArchetypeDescriptor(familyId, bedLayout)?.id ?? 'double';
    }
    case 'furniture.desk': {
      const deskStyle = readStr('deskStyle') ?? 'pedestal-right';
      return findArchetypeDescriptor(familyId, deskStyle)?.id ?? 'pedestal-right';
    }
    case 'lighting-decor.floor-lamp': {
      const lampStyle = readStr('lampStyle') ?? 'arc';
      return findArchetypeDescriptor(familyId, lampStyle)?.id ?? 'arc';
    }
    case 'furniture.stool': {
      const stoolStyle = readStr('stoolStyle') ?? 'four-legs';
      return findArchetypeDescriptor(familyId, stoolStyle)?.id ?? 'four-legs';
    }
    case 'furniture.armchair': {
      const armchairStyle = readStr('armchairStyle') ?? 'club';
      return findArchetypeDescriptor(familyId, armchairStyle)?.id ?? 'club';
    }
    case 'furniture.nightstand': {
      const nightstandStyle = readStr('nightstandStyle') ?? 'cubby-drawer';
      return findArchetypeDescriptor(familyId, nightstandStyle)?.id ?? 'cubby-drawer';
    }
    case 'furniture.dresser': {
      const dresserStyle = readStr('dresserStyle') ?? 'single-column';
      return findArchetypeDescriptor(familyId, dresserStyle)?.id ?? 'single-column';
    }
    case 'furniture.ottoman': {
      const ottomanStyle = readStr('ottomanStyle') ?? 'cube';
      return findArchetypeDescriptor(familyId, ottomanStyle)?.id ?? 'cube';
    }
    default:
      return FAMILY_ARCHETYPES[familyId]?.[0]?.id ?? 'default';
  }
}

export function applyArchetypeSyncToParameters(
  familyId: string,
  archetypeId: string,
  parameters: ParameterRecord,
  lockedSet: ReadonlySet<string> = new Set(),
): ParameterRecord {
  const descriptor = findArchetypeDescriptor(familyId, archetypeId);
  if (!descriptor?.parameterSync) {
    return parameters;
  }
  const next: Record<string, ParameterValue> = { ...parameters };
  for (const [key, value] of Object.entries(descriptor.parameterSync)) {
    if (!lockedSet.has(key)) {
      next[key] = value;
    }
  }
  return next;
}
