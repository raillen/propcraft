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
    {
      id: 'acorn',
      familyId: 'street.street-light',
      label: 'Globo Acorn clássico',
      description: 'Luminária ornamental em gota estriada com colar e ponteira.',
      parameterSync: { headStyle: 'acorn' },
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
    {
      id: 'canopy',
      familyId: 'furniture.bed',
      label: 'Dossel quatro colunas',
      description: 'Cama de quatro colunas elevadas integradas a cornija superior perimetral.',
      parameterSync: { bedLayout: 'canopy' },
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
    {
      id: 'standing-sit-stand',
      familyId: 'furniture.desk',
      label: 'Elevatória motorizada',
      description: 'Mesa sit-stand ergonômica com colunas telescópicas em T e painel digital.',
      parameterSync: { deskStyle: 'standing-sit-stand' },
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
    {
      id: 'pharmacy',
      familyId: 'lighting-decor.floor-lamp',
      label: 'Farmácia articulada',
      description: 'Luminária de leitura com coluna telescópica, pescoço articulado e refletor inclinado.',
      parameterSync: { lampStyle: 'pharmacy', shadeShape: 'cone' },
    },
    {
      id: 'tree-multi',
      familyId: 'lighting-decor.floor-lamp',
      label: 'Árvore 3 focos',
      description: 'Haste central com três braços radiais em arco e cúpulas orientáveis.',
      parameterSync: { lampStyle: 'tree-multi', shadeShape: 'dome' },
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
    {
      id: 'cantilever-sled',
      familyId: 'furniture.stool',
      label: 'Cantilever tubular',
      description: 'Estrutura contínua em tubo de aço curvado em C apoiada em patins inferiores.',
      parameterSync: { stoolStyle: 'cantilever-sled' },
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
    {
      id: 'egg-pod',
      familyId: 'furniture.armchair',
      label: 'Concha Egg envolvente',
      description: 'Casulo orgânico alto com abas acústicas e base giratória quatro pontas.',
      parameterSync: { armchairStyle: 'egg-pod' },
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
    {
      id: 'metal-frame',
      familyId: 'furniture.nightstand',
      label: 'Armação metálica aberta',
      description: 'Caixa suspensa dentro de gaiola tubular metálica com vão inferior aberto.',
      parameterSync: { nightstandStyle: 'metal-frame' },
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
    {
      id: 'triple-column',
      familyId: 'furniture.dresser',
      label: 'Credenza coluna tripla',
      description: 'Cômoda larga de três colunas simétricas ideal para quartos amplos.',
      parameterSync: { dresserStyle: 'triple-column' },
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
    {
      id: 'bench-long',
      familyId: 'furniture.ottoman',
      label: 'Banco estofado alongado',
      description: 'Banco de pé de cama ou hall alongado com travessa inferior e pés reforçados.',
      parameterSync: { ottomanStyle: 'bench-long' },
    },
  ],
  'furniture.counter': [
    {
      id: 'kitchen',
      familyId: 'furniture.counter',
      label: 'Ilha de cozinha',
      description: 'Balcão modular reto com tampo em balanço frontal e prateleiras traseiras abertas.',
      parameterSync: { counterStyle: 'kitchen' },
    },
    {
      id: 'bar',
      familyId: 'furniture.counter',
      label: 'Balcão de bar / café',
      description: 'Balcão alto de atendimento com apoio de pés tubular opcional.',
      parameterSync: { counterStyle: 'bar' },
    },
    {
      id: 'reception',
      familyId: 'furniture.counter',
      label: 'Balcão de recepção',
      description: 'Bancada de atendimento rebaixada protegida por guarda-corpo frontal elevado.',
      parameterSync: { counterStyle: 'reception' },
    },
    {
      id: 'l-corner',
      familyId: 'furniture.counter',
      label: 'Balcão em L',
      description: 'Balcão angular com ala lateral estendida para atendimento em canto.',
      parameterSync: { counterStyle: 'l-corner' },
    },
    {
      id: 'waterfall-island',
      familyId: 'furniture.counter',
      label: 'Ilha cascata em pedra',
      description: 'Ilha gourmet com tampo contínuo em meia-esquadria descendo até o piso dos dois lados.',
      parameterSync: { counterStyle: 'waterfall-island' },
    },
  ],
  'furniture.wardrobe-rack': [
    {
      id: 'single-rail',
      familyId: 'furniture.wardrobe-rack',
      label: 'Haste simples',
      description: 'Arara reta com dois montantes verticais e barra horizontal superior.',
      parameterSync: { rackStyle: 'single-rail' },
    },
    {
      id: 'double-rail',
      familyId: 'furniture.wardrobe-rack',
      label: 'Dupla escalonada',
      description: 'Dois trilhos paralelos escalonados em altura para maior capacidade.',
      parameterSync: { rackStyle: 'double-rail' },
    },
    {
      id: 'a-frame',
      familyId: 'furniture.wardrobe-rack',
      label: 'Cavalete em A',
      description: 'Montantes triangulares em A com prateleira inferior central.',
      parameterSync: { rackStyle: 'a-frame' },
    },
    {
      id: 'boutique-arch',
      familyId: 'furniture.wardrobe-rack',
      label: 'Arco contínuo',
      description: 'Estrutura tubular contínua em U invertido com cantos arredondados.',
      parameterSync: { rackStyle: 'boutique-arch' },
    },
    {
      id: 'side-ladder-shelf',
      familyId: 'furniture.wardrobe-rack',
      label: 'Arara + torre lateral',
      description: 'Cabideiro aberto combinado com torre lateral de 3 prateleiras.',
      parameterSync: { rackStyle: 'side-ladder-shelf' },
    },
  ],
  'electronics.television': [
    {
      id: 'flat-led',
      familyId: 'electronics.television',
      label: 'Smart TV plana 16:9',
      description: 'Painel fino contemporâneo com pés laterais, pedestal, cavalete tripé de galeria ou suporte VESA.',
      parameterSync: { tvType: 'flat-led' },
    },
    {
      id: 'crt-box',
      familyId: 'electronics.television',
      label: 'Tubo CRT clássico 4:3',
      description: 'Televisor CRT dos anos 90 com tubo convexo e botões frontais inferiores.',
      parameterSync: { tvType: 'crt-box' },
    },
    {
      id: 'vintage-console',
      familyId: 'electronics.television',
      label: 'Console madeira anos 60',
      description: 'Gabinete horizontal com alto-falante lateral, seletores rotativos e pés palito.',
      parameterSync: { tvType: 'vintage-console' },
    },
    {
      id: 'retro-space',
      familyId: 'electronics.television',
      label: 'Cápsula Space-Age anos 70',
      description: 'Televisor cápsula arredondado sobre pedestal giratório com visor CRT.',
      parameterSync: { tvType: 'retro-space' },
    },
  ],
  'electronics.laptop': [
    {
      id: 'ultrabook',
      familyId: 'electronics.laptop',
      label: 'Ultrabook fino 16:10',
      description: 'Notebook unibody afilado em alumínio com trackpad amplo e dobradiça dupla.',
      parameterSync: { laptopType: 'ultrabook' },
    },
    {
      id: 'gaming',
      familyId: 'electronics.laptop',
      label: 'Notebook gamer',
      description: 'Chassi robusto com saídas térmicas escalonadas, teclado WASD destacado e numpad opcional.',
      parameterSync: { laptopType: 'gaming' },
    },
    {
      id: 'retro-chunky',
      familyId: 'electronics.laptop',
      label: 'Clamshell retrô anos 90',
      description: 'Notebook espesso 4:3 com trava frontal, trackpoint e baia lateral.',
      parameterSync: { laptopType: 'retro-chunky' },
    },
    {
      id: 'rugged-field',
      familyId: 'electronics.laptop',
      label: 'Blindado de campo',
      description: 'Notebook tático com para-choques nos cantos, alça frontal integrada e tampa nervurada.',
      parameterSync: { laptopType: 'rugged-field' },
    },
    {
      id: 'convertible-2in1',
      familyId: 'electronics.laptop',
      label: 'Conversível 2-em-1 (180°)',
      description: 'Conversível fino de dobradiça 360°, abertura plana até 180° e caneta stylus acoplada.',
      parameterSync: { laptopType: 'convertible-2in1' },
    },
  ],
  'electronics.desktop-computer': [
    {
      id: 'mid-tower',
      familyId: 'electronics.desktop-computer',
      label: 'Torre Mid-Tower ATX',
      description: 'Gabinete vertical ATX com vidro temperado opcional e câmara interna detalhada.',
      parameterSync: { caseFormat: 'mid-tower' },
    },
    {
      id: 'mini-itx',
      familyId: 'electronics.desktop-computer',
      label: 'Mini-ITX compacto',
      description: 'Gabinete compacto SFF de bancada com até duas ventoinhas frontais.',
      parameterSync: { caseFormat: 'mini-itx' },
    },
    {
      id: 'retro-horizontal',
      familyId: 'electronics.desktop-computer',
      label: 'Desktop horizontal anos 90',
      description: 'Gabinete horizontal bege com baias ótica/disquete para apoio de monitor.',
      parameterSync: { caseFormat: 'retro-horizontal' },
    },
    {
      id: 'panoramic-cube',
      familyId: 'electronics.desktop-computer',
      label: 'Cubo panorâmico aquário',
      description: 'Gabinete dual-chamber sem coluna frontal com vidro em L contínuo e coluna lateral de fans.',
      parameterSync: { caseFormat: 'panoramic-cube' },
    },
    {
      id: 'workstation-pro',
      familyId: 'electronics.desktop-computer',
      label: 'Workstation Pro tubular',
      description: 'Torre profissional com alças superiores e trilhos inferiores em tubo contínuo.',
      parameterSync: { caseFormat: 'workstation-pro' },
    },
  ],
  'electronics.radio': [
    {
      id: 'vintage-cathedral',
      familyId: 'electronics.radio',
      label: 'Catedral madeira anos 30',
      description: 'Rádio de mesa arqueado em madeira com tela acústica central e mostrador iluminado.',
      parameterSync: { radioStyle: 'vintage-cathedral' },
    },
    {
      id: 'transistor-portable',
      familyId: 'electronics.radio',
      label: 'Transistor portátil anos 60',
      description: 'Rádio compacto portátil com faixa metálica, alça dobrável e antena telescópica.',
      parameterSync: { radioStyle: 'transistor-portable' },
    },
    {
      id: 'boombox',
      familyId: 'electronics.radio',
      label: 'Boombox estéreo anos 80',
      description: 'Rádio estéreo largo com dois woofers, visor fumê do cassete, equalizador opcional e alça tubular.',
      parameterSync: { radioStyle: 'boombox' },
    },
    {
      id: 'midcentury-tabletop',
      familyId: 'electronics.radio',
      label: 'Mesa Mid-Century anos 50',
      description: 'Rádio de madeira sobre 4 pés palito com mostrador panorâmico horizontal e ponteiras de latão.',
      parameterSync: { radioStyle: 'midcentury-tabletop' },
    },
    {
      id: 'shortwave-receiver',
      familyId: 'electronics.radio',
      label: 'Receptor ondas curtas rack',
      description: 'Transceptor metálico militar com alças protetoras frontais, flywheel pesado e chaves seletoras.',
      parameterSync: { radioStyle: 'shortwave-receiver' },
    },
  ],
  'electronics.keyboard': [
    {
      id: 'tkl',
      familyId: 'electronics.keyboard',
      label: 'TKL 80% Tenkeyless',
      description: 'Teclado mecânico compacto 80% sem bloco numérico com foco ergonômico no mouse.',
      parameterSync: { keyboardLayout: 'tkl' },
    },
    {
      id: 'full-size',
      familyId: 'electronics.keyboard',
      label: 'Full-Size 104 teclas',
      description: 'Teclado completo de estação com bloco numérico dedicado e LEDs de estado.',
      parameterSync: { keyboardLayout: 'full-size', widthMeters: 0.45 },
    },
    {
      id: 'compact-60',
      familyId: 'electronics.keyboard',
      label: 'Compacto 60%',
      description: 'Chassi minimalista de 5 fileiras sem setas ou fileira de funções dedicada.',
      parameterSync: { keyboardLayout: 'compact-60', widthMeters: 0.3, depthMeters: 0.12 },
    },
    {
      id: 'retro-ibm',
      familyId: 'electronics.keyboard',
      label: 'Terminal clássico anos 80',
      description: 'Teclado pesado em cunha escalonada com borda superior elevada para teclas de função.',
      parameterSync: { keyboardLayout: 'retro-ibm', widthMeters: 0.48, depthMeters: 0.2 },
    },
    {
      id: 'ergo-split',
      familyId: 'electronics.keyboard',
      label: 'Ergonômico Alice Split',
      description: 'Layout ergonômico bipartido em alas anguladas com barra de espaço dividida.',
      parameterSync: { keyboardLayout: 'ergo-split', widthMeters: 0.4, depthMeters: 0.16 },
    },
  ],
  'electronics.mouse': [
    {
      id: 'ergonomic',
      familyId: 'electronics.mouse',
      label: 'Ergonômico Contornado',
      description: 'Casco assimétrico para mão direita com aba de descanso para o polegar.',
      parameterSync: { mouseStyle: 'ergonomic', heightMeters: 0.044 },
    },
    {
      id: 'gaming-sculpted',
      familyId: 'electronics.mouse',
      label: 'Gamer Esports',
      description: 'Silhueta agressiva leve com gatilhos divididos e faixa traseira iluminada.',
      parameterSync: { mouseStyle: 'gaming-sculpted', heightMeters: 0.038 },
    },
    {
      id: 'ambidextrous',
      familyId: 'electronics.mouse',
      label: 'Ambidestro Minimalista',
      description: 'Casco simétrico ovalado de perfil baixo para uso ambidestro.',
      parameterSync: { mouseStyle: 'ambidextrous', heightMeters: 0.032 },
    },
    {
      id: 'retro-beige',
      familyId: 'electronics.mouse',
      label: 'Retrô Esfera Anos 90',
      description: 'Mouse clássico de 3 botões retangulares planos em polímero bege com fio.',
      parameterSync: { mouseStyle: 'retro-beige', heightMeters: 0.036, hasSideButtons: false, isLit: false },
    },
    {
      id: 'vertical-ergo',
      familyId: 'electronics.mouse',
      label: 'Vertical Ergonômico 58°',
      description: 'Empunhadura vertical em aperto de mão reduzindo a pronação do punho.',
      parameterSync: { mouseStyle: 'vertical-ergo', heightMeters: 0.074 },
    },
  ],
  'electronics.speaker': [
    {
      id: 'studio-monitor',
      familyId: 'electronics.speaker',
      label: 'Monitor de Estúdio',
      description: 'Monitor ativo nearfield com guia de ondas elíptico e base em espuma acústica.',
      parameterSync: { speakerStyle: 'studio-monitor', driverConfig: '2-way', heightMeters: 0.34 },
    },
    {
      id: 'bookshelf',
      familyId: 'electronics.speaker',
      label: 'Bookshelf Hi-Fi',
      description: 'Caixa acústica clássica de estante em madeira com tela opcional e bornes traseiros.',
      parameterSync: { speakerStyle: 'bookshelf', driverConfig: '2-way', heightMeters: 0.32 },
    },
    {
      id: 'floorstanding-tower',
      familyId: 'electronics.speaker',
      label: 'Torre de Piso',
      description: 'Torre audiófila esguia multivias com travessas estabilizadoras e pontas metálicas.',
      parameterSync: { speakerStyle: 'floorstanding-tower', driverConfig: '3-way', heightMeters: 0.98 },
    },
    {
      id: 'portable-cylinder',
      familyId: 'electronics.speaker',
      label: 'Cilindro Portátil Bluetooth',
      description: 'Caixa acústica cilíndrica envolta em malha de tecido com radiador passivo superior.',
      parameterSync: { speakerStyle: 'portable-cylinder', driverConfig: 'full-range', widthMeters: 0.11, heightMeters: 0.24 },
    },
    {
      id: 'vintage-hi-fi',
      familyId: 'electronics.speaker',
      label: 'Monitor Vintage Anos 70',
      description: 'Gabinete largo em nogueira ou carvalho com corneta acústica opcional, atenuadores e suporte inclinado.',
      parameterSync: { speakerStyle: 'vintage-hi-fi', driverConfig: '3-way', widthMeters: 0.36, heightMeters: 0.56 },
    },
  ],
  'electronics.smartphone': [
    {
      id: 'modern-slab',
      familyId: 'electronics.smartphone',
      label: 'Smartphone Contemporâneo',
      description: 'Bloco fino em liga metálica com ilha de câmeras traseiras e tela infinita.',
      parameterSync: { phoneStyle: 'modern-slab', standStyle: 'charging-dock', screenInches: 6.4, thicknessMeters: 0.009 },
    },
    {
      id: 'feature-phone',
      familyId: 'electronics.smartphone',
      label: 'Celular Clássico 2000s',
      description: 'Aparelho candybar com teclado numérico físico 3x4, D-pad e antena superior.',
      parameterSync: { phoneStyle: 'feature-phone', standStyle: 'flat', screenInches: 3.2, thicknessMeters: 0.019, cameraLayout: 'single-lens' },
    },
    {
      id: 'flip-foldable',
      familyId: 'electronics.smartphone',
      label: 'Dobrável Clamshell Flip',
      description: 'Aparelho dobrável com dobradiça central articulada e tela externa auxiliar.',
      parameterSync: { phoneStyle: 'flip-foldable', standStyle: 'flat', screenInches: 6.6, thicknessMeters: 0.009, foldAngleDegrees: 125 },
    },
    {
      id: 'rugged-armor',
      familyId: 'electronics.smartphone',
      label: 'Blindado de Campo',
      description: 'Chassi emborrachado com cantoneiras reforçadas contra impactos e proteção de lente.',
      parameterSync: { phoneStyle: 'rugged-armor', standStyle: 'kickstand', screenInches: 6.1, thicknessMeters: 0.017, hasProtectionCase: true },
    },
    {
      id: 'slider-retro',
      familyId: 'electronics.smartphone',
      label: 'Slider Comunicador Retrô',
      description: 'Mecanismo deslizante revelando teclado numérico inferior sob a tela.',
      parameterSync: { phoneStyle: 'slider-retro', standStyle: 'charging-dock', screenInches: 4.8, thicknessMeters: 0.016, cameraLayout: 'single-lens' },
    },
  ],
  'electronics.tablet': [
    {
      id: 'pro-slim',
      familyId: 'electronics.tablet',
      label: 'Tablet Pro Fino',
      description: 'Prancheta anodizada fina com módulo de câmera e caneta magnética.',
      parameterSync: { tabletStyle: 'pro-slim', standStyle: 'folio-easel', diagonalInches: 11, thicknessMeters: 0.007 },
    },
    {
      id: 'e-reader',
      familyId: 'electronics.tablet',
      label: 'Leitor Digital E-Ink',
      description: 'Leitor compacto de pegada assimétrica com botões táteis de virar página.',
      parameterSync: { tabletStyle: 'e-reader', standStyle: 'flat', orientation: 'portrait', diagonalInches: 7, thicknessMeters: 0.008 },
    },
    {
      id: 'drawing-display',
      familyId: 'electronics.tablet',
      label: 'Display Criativo com Caneta',
      description: 'Mesa digitalizadora portátil com teclas laterais de atalho e dial rotativo.',
      parameterSync: { tabletStyle: 'drawing-display', standStyle: 'desk-cradle', diagonalInches: 13, thicknessMeters: 0.014, hasStylus: true },
    },
    {
      id: 'rugged-field',
      familyId: 'electronics.tablet',
      label: 'Tablet Blindado de Campo',
      description: 'Prancheta industrial com cantoneiras reforçadas e apoio kickstand traseiro.',
      parameterSync: { tabletStyle: 'rugged-field', standStyle: 'kickstand', diagonalInches: 10, thicknessMeters: 0.019 },
    },
    {
      id: 'vintage-slate',
      familyId: 'electronics.tablet',
      label: 'Slate Clássico Anos 2000',
      description: 'Prancheta espessa clássica com botões direcionais frontais e base pesada.',
      parameterSync: { tabletStyle: 'vintage-slate', standStyle: 'desk-cradle', diagonalInches: 11, thicknessMeters: 0.018 },
    },
  ],
  'electronics.router': [
    {
      id: 'consumer-desktop',
      familyId: 'electronics.router',
      label: 'Roteador Desktop Dual-Band',
      description: 'Corpo em cunha fosca com aletas de ventilação, LEDs frontais e 4 antenas.',
      parameterSync: { routerStyle: 'consumer-desktop', widthMeters: 0.24, depthMeters: 0.16, heightMeters: 0.044, antennaCount: 4 },
    },
    {
      id: 'mesh-cylinder',
      familyId: 'electronics.router',
      label: 'Nó Wi-Fi Mesh Cilíndrico',
      description: 'Torre cilíndrica limpa com anel luminoso superior e antenas internas.',
      parameterSync: { routerStyle: 'mesh-cylinder', widthMeters: 0.12, depthMeters: 0.12, heightMeters: 0.21, antennaCount: 0 },
    },
    {
      id: 'gaming-spider',
      familyId: 'electronics.router',
      label: 'Roteador Gamer Multi-Antena',
      description: 'Chassi octogonal angular com antenas paddle inclinadas e faixa LED em V.',
      parameterSync: { routerStyle: 'gaming-spider', widthMeters: 0.28, depthMeters: 0.24, heightMeters: 0.06, antennaCount: 6 },
    },
    {
      id: 'rackmount-1u',
      familyId: 'electronics.router',
      label: 'Switch / Roteador Rack 1U',
      description: 'Chassi metálico 19" com abas de fixação L e fileira frontal de portas RJ45.',
      parameterSync: { routerStyle: 'rackmount-1u', widthMeters: 0.45, depthMeters: 0.22, heightMeters: 0.044, antennaCount: 2 },
    },
    {
      id: 'retro-modem',
      familyId: 'electronics.router',
      label: 'Modem Vertical Clássico',
      description: 'Torre vertical estreita sobre base larga com matriz vertical de LEDs.',
      parameterSync: { routerStyle: 'retro-modem', widthMeters: 0.08, depthMeters: 0.16, heightMeters: 0.19, antennaCount: 1 },
    },
  ],
  'electronics.game-console': [
    {
      id: 'modern-tower',
      familyId: 'electronics.game-console',
      label: 'Torre Moderna Aletada',
      description: 'Torre vertical ou horizontal com placas laterais chanfradas e barra de luz LED.',
      parameterSync: { consoleStyle: 'modern-tower', orientation: 'vertical', widthMeters: 0.11, depthMeters: 0.26, heightMeters: 0.36 },
    },
    {
      id: 'slim-horizontal',
      familyId: 'electronics.game-console',
      label: 'Deck Slim Horizontal',
      description: 'Console de sala horizontal escalonado com leitor frontal e faixa de status.',
      parameterSync: { consoleStyle: 'slim-horizontal', orientation: 'horizontal', widthMeters: 0.31, depthMeters: 0.23, heightMeters: 0.064 },
    },
    {
      id: 'retro-cartridge',
      familyId: 'electronics.game-console',
      label: 'Cartucho Clássico Anos 90',
      description: 'Console clássico horizontal com slot superior e cartucho encaixado.',
      parameterSync: { consoleStyle: 'retro-cartridge', orientation: 'horizontal', widthMeters: 0.26, depthMeters: 0.21, heightMeters: 0.068 },
    },
    {
      id: 'retro-box',
      familyId: 'electronics.game-console',
      label: 'Caixa Clássica Anos 2000',
      description: 'Gabinete robusto com tampo em relevo X, leitor ótico e anel frontal iluminado.',
      parameterSync: { consoleStyle: 'retro-box', orientation: 'horizontal', widthMeters: 0.32, depthMeters: 0.25, heightMeters: 0.096 },
    },
    {
      id: 'handheld-docked',
      familyId: 'electronics.game-console',
      label: 'Portátil em Dock de Mesa',
      description: 'Console portátil híbrido com tela e controles encaixado no dock de carga.',
      parameterSync: { consoleStyle: 'handheld-docked', orientation: 'horizontal', widthMeters: 0.25, depthMeters: 0.07, heightMeters: 0.132 },
    },
  ],
  'electronics.remote-control': [
    {
      id: 'streaming-minimal',
      familyId: 'electronics.remote-control',
      label: 'Controle Minimalista Streaming',
      description: 'Bastão ergonômico esguio com anel direcional circular e poucas teclas de atalho.',
      parameterSync: { remoteStyle: 'streaming-minimal', lengthMeters: 0.15, widthMeters: 0.042, buttonRows: 2, hasScreen: false },
    },
    {
      id: 'tv-standard',
      familyId: 'electronics.remote-control',
      label: 'Controle Padrão Smart TV',
      description: 'Controle alongado de TV com teclas numéricas 3x4, barras de volume e canal.',
      parameterSync: { remoteStyle: 'tv-standard', lengthMeters: 0.21, widthMeters: 0.048, buttonRows: 5, hasScreen: false },
    },
    {
      id: 'universal-pro',
      familyId: 'electronics.remote-control',
      label: 'Universal Pro com Visor',
      description: 'Controle avançado de home theater com tela OLED superior e base opcional.',
      parameterSync: { remoteStyle: 'universal-pro', lengthMeters: 0.225, widthMeters: 0.056, buttonRows: 5, hasScreen: true },
    },
    {
      id: 'ac-climate',
      familyId: 'electronics.remote-control',
      label: 'Controle de Climatização LCD',
      description: 'Controle largo com amplo visor LCD monocromático de temperatura.',
      parameterSync: { remoteStyle: 'ac-climate', lengthMeters: 0.165, widthMeters: 0.058, buttonRows: 3, hasScreen: true },
    },
    {
      id: 'retro-clicker',
      familyId: 'electronics.remote-control',
      label: 'Clicker Mecânico Anos 70',
      description: 'Controle retangular clássico em madeira e metal com alavancas táteis.',
      parameterSync: { remoteStyle: 'retro-clicker', lengthMeters: 0.155, widthMeters: 0.056, buttonRows: 1, hasScreen: false },
    },
  ],
  'appliances.microwave': [
    {
      id: 'countertop-handle',
      familyId: 'appliances.microwave',
      label: 'Bancada Puxador Vertical',
      description: 'Micro-ondas contemporâneo com puxador vertical em barra e visor fumê.',
      parameterSync: { microwaveStyle: 'countertop-handle', widthMeters: 0.5, depthMeters: 0.38, heightMeters: 0.3 },
    },
    {
      id: 'push-button-latch',
      familyId: 'appliances.microwave',
      label: 'Trava por Botão Mecânico',
      description: 'Modelo clássico com grande botão inferior de destravamento da porta.',
      parameterSync: { microwaveStyle: 'push-button-latch', widthMeters: 0.48, depthMeters: 0.36, heightMeters: 0.28 },
    },
    {
      id: 'retro-dial',
      familyId: 'appliances.microwave',
      label: 'Retrô Anos 50 Duplo Dial',
      description: 'Gabinete arredondado com moldura cromada na janela e dois seletores giratórios.',
      parameterSync: { microwaveStyle: 'retro-dial', widthMeters: 0.48, depthMeters: 0.36, heightMeters: 0.3 },
    },
    {
      id: 'built-in-trim',
      familyId: 'appliances.microwave',
      label: 'De Embutir com Moldura',
      description: 'Aparelho largo para torre de cozinha com moldura perimetral contínua.',
      parameterSync: { microwaveStyle: 'built-in-trim', widthMeters: 0.6, depthMeters: 0.42, heightMeters: 0.36 },
    },
    {
      id: 'compact-solo',
      familyId: 'appliances.microwave',
      label: 'Compacto Solo Analógico',
      description: 'Modelo compacto de bancada com acabamento suave e controles rotativos simples.',
      parameterSync: { microwaveStyle: 'compact-solo', widthMeters: 0.44, depthMeters: 0.34, heightMeters: 0.26 },
    },
  ],
  'appliances.washing-machine': [
    {
      id: 'front-load',
      familyId: 'appliances.washing-machine',
      label: 'Frontal com Escotilha',
      description: 'Lavadora frontal contemporânea com gaveta superior de sabão e visor circular.',
      parameterSync: { washerStyle: 'front-load', widthMeters: 0.6, depthMeters: 0.6, heightMeters: 0.86 },
    },
    {
      id: 'top-load',
      familyId: 'appliances.washing-machine',
      label: 'Vertical Top-Load',
      description: 'Lavadora vertical com console traseiro inclinado, tampa superior e agitador central.',
      parameterSync: { washerStyle: 'top-load', widthMeters: 0.64, depthMeters: 0.66, heightMeters: 0.98, drawerOpenRatio: 0, hasPedestal: false },
    },
    {
      id: 'washer-dryer-combo',
      familyId: 'appliances.washing-machine',
      label: 'Lava e Seca Integrada',
      description: 'Gabinete frontal europeu com faixa escura de comando contínua e aro alargado.',
      parameterSync: { washerStyle: 'washer-dryer-combo', widthMeters: 0.6, depthMeters: 0.56, heightMeters: 0.86 },
    },
    {
      id: 'stacked-laundry',
      familyId: 'appliances.washing-machine',
      label: 'Torre Empilhada Dupla',
      description: 'Centro vertical completo com lavadora inferior e secadora superior empilhadas.',
      parameterSync: { washerStyle: 'stacked-laundry', widthMeters: 0.64, depthMeters: 0.68, heightMeters: 1.72, hasPedestal: false },
    },
    {
      id: 'retro-wringer',
      familyId: 'appliances.washing-machine',
      label: 'Retrô Espremedor Anos 50',
      description: 'Lavadora retrô esmaltada arredondada com rolos espremedores superiores.',
      parameterSync: { washerStyle: 'retro-wringer', widthMeters: 0.56, depthMeters: 0.56, heightMeters: 0.96, drawerOpenRatio: 0, hasPedestal: false },
    },
    {
      id: 'commercial-laundromat',
      familyId: 'appliances.washing-machine',
      label: 'Industrial Lavanderia',
      description: 'Lavadora industrial inox com moedeiro superior, escotilha parafusada e plinto reforçado.',
      parameterSync: { washerStyle: 'commercial-laundromat', widthMeters: 0.68, depthMeters: 0.72, heightMeters: 1.06, doorRimStyle: 'riveted-industrial', hasPedestal: false },
    },
    {
      id: 'twin-tub',
      familyId: 'appliances.washing-machine',
      label: 'Cuba Dupla / Tanquinho',
      description: 'Semi-automática de cuba dupla com tanque de lavagem, centrífuga lateral e 3 seletores superiores.',
      parameterSync: { washerStyle: 'twin-tub', widthMeters: 0.76, depthMeters: 0.48, heightMeters: 0.88, drawerOpenRatio: 0, hasPedestal: false },
    },
  ],
  'appliances.toaster': [
    {
      id: 'two-slot-classic',
      familyId: 'appliances.toaster',
      label: 'Clássica 2 Fendas',
      description: 'Torradeira de bancada em aço inox com duas fendas e seletor rotativo.',
      parameterSync: { toasterStyle: 'two-slot-classic', slotCount: 2, widthMeters: 0.2, depthMeters: 0.28, heightMeters: 0.2 },
    },
    {
      id: 'four-slot-wide',
      familyId: 'appliances.toaster',
      label: 'Familiar 4 Fendas Larga',
      description: 'Corpo largo com duas câmaras duplas e comandos independentes.',
      parameterSync: { toasterStyle: 'four-slot-wide', slotCount: 4, widthMeters: 0.32, depthMeters: 0.3, heightMeters: 0.2 },
    },
    {
      id: 'long-slot-bagel',
      familyId: 'appliances.toaster',
      label: 'Alongada Long-Slot Bagel',
      description: 'Perfil estreito e comprido com duas fendas longas para pão artesanal.',
      parameterSync: { toasterStyle: 'long-slot-bagel', slotCount: 2, widthMeters: 0.18, depthMeters: 0.38, heightMeters: 0.2 },
    },
    {
      id: 'retro-chrome-rounded',
      familyId: 'appliances.toaster',
      label: 'Retrô Cromada Anos 50',
      description: 'Corpo abaulado com friso lateral cromado e base chanfrada.',
      parameterSync: { toasterStyle: 'retro-chrome-rounded', slotCount: 2, widthMeters: 0.22, depthMeters: 0.3, heightMeters: 0.2 },
    },
    {
      id: 'smart-touchscreen',
      familyId: 'appliances.toaster',
      label: 'Digital Touchscreen',
      description: 'Painel frontal em vidro escuro com barras LED táteis.',
      parameterSync: { toasterStyle: 'smart-touchscreen', slotCount: 2, widthMeters: 0.2, depthMeters: 0.28, heightMeters: 0.2 },
    },
  ],
  'appliances.blender': [
    {
      id: 'classic-tall',
      familyId: 'appliances.blender',
      label: 'Clássico Jarra Alta',
      description: 'Base cilíndrica afilada com jarra cônica de vidro, bico e alça ergonômica.',
      parameterSync: { blenderStyle: 'classic-tall', widthMeters: 0.18, depthMeters: 0.18, heightMeters: 0.4, hasTamperStick: false },
    },
    {
      id: 'high-power-pro',
      familyId: 'appliances.blender',
      label: 'Comercial Alta Potência',
      description: 'Base prismática pesada com chaves alavanca e suporte a bastão socador.',
      parameterSync: { blenderStyle: 'high-power-pro', widthMeters: 0.21, depthMeters: 0.22, heightMeters: 0.46 },
    },
    {
      id: 'retro-beehive',
      familyId: 'appliances.blender',
      label: 'Retrô Colmeia Cromado',
      description: 'Base escalonada estilo anos 1950 com chave seletora metálica.',
      parameterSync: { blenderStyle: 'retro-beehive', widthMeters: 0.18, depthMeters: 0.18, heightMeters: 0.4, hasTamperStick: false },
    },
    {
      id: 'personal-cup',
      familyId: 'appliances.blender',
      label: 'Individual Sport Bullet',
      description: 'Copo portátil compacto sem alça acoplado diretamente sobre motor compacto.',
      parameterSync: { blenderStyle: 'personal-cup', widthMeters: 0.14, depthMeters: 0.14, heightMeters: 0.32, hasTamperStick: false },
    },
    {
      id: 'vacuum-quiet-shield',
      familyId: 'appliances.blender',
      label: 'Estação Café Quiet-Shield',
      description: 'Conjunto profissional envolvido por cúpula acústica transparente.',
      parameterSync: { blenderStyle: 'vacuum-quiet-shield', widthMeters: 0.22, depthMeters: 0.24, heightMeters: 0.44, hasTamperStick: false },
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
    case 'furniture.counter': {
      const counterStyle = readStr('counterStyle') ?? 'kitchen';
      return findArchetypeDescriptor(familyId, counterStyle)?.id ?? 'kitchen';
    }
    case 'furniture.wardrobe-rack': {
      const rackStyle = readStr('rackStyle') ?? 'single-rail';
      return findArchetypeDescriptor(familyId, rackStyle)?.id ?? 'single-rail';
    }
    case 'electronics.television': {
      const tvType = readStr('tvType') ?? 'flat-led';
      return findArchetypeDescriptor(familyId, tvType)?.id ?? 'flat-led';
    }
    case 'electronics.laptop': {
      const laptopType = readStr('laptopType') ?? 'ultrabook';
      return findArchetypeDescriptor(familyId, laptopType)?.id ?? 'ultrabook';
    }
    case 'electronics.desktop-computer': {
      const caseFormat = readStr('caseFormat') ?? 'mid-tower';
      return findArchetypeDescriptor(familyId, caseFormat)?.id ?? 'mid-tower';
    }
    case 'electronics.radio': {
      const radioStyle = readStr('radioStyle') ?? 'vintage-cathedral';
      return findArchetypeDescriptor(familyId, radioStyle)?.id ?? 'vintage-cathedral';
    }
    case 'electronics.keyboard': {
      const keyboardLayout = readStr('keyboardLayout') ?? 'tkl';
      return findArchetypeDescriptor(familyId, keyboardLayout)?.id ?? 'tkl';
    }
    case 'electronics.mouse': {
      const mouseStyle = readStr('mouseStyle') ?? 'ergonomic';
      return findArchetypeDescriptor(familyId, mouseStyle)?.id ?? 'ergonomic';
    }
    case 'electronics.speaker': {
      const speakerStyle = readStr('speakerStyle') ?? 'studio-monitor';
      return findArchetypeDescriptor(familyId, speakerStyle)?.id ?? 'studio-monitor';
    }
    case 'electronics.smartphone': {
      const phoneStyle = readStr('phoneStyle') ?? 'modern-slab';
      return findArchetypeDescriptor(familyId, phoneStyle)?.id ?? 'modern-slab';
    }
    case 'electronics.tablet': {
      const tabletStyle = readStr('tabletStyle') ?? 'pro-slim';
      return findArchetypeDescriptor(familyId, tabletStyle)?.id ?? 'pro-slim';
    }
    case 'electronics.router': {
      const routerStyle = readStr('routerStyle') ?? 'consumer-desktop';
      return findArchetypeDescriptor(familyId, routerStyle)?.id ?? 'consumer-desktop';
    }
    case 'electronics.game-console': {
      const consoleStyle = readStr('consoleStyle') ?? 'modern-tower';
      return findArchetypeDescriptor(familyId, consoleStyle)?.id ?? 'modern-tower';
    }
    case 'electronics.remote-control': {
      const remoteStyle = readStr('remoteStyle') ?? 'streaming-minimal';
      return findArchetypeDescriptor(familyId, remoteStyle)?.id ?? 'streaming-minimal';
    }
    case 'appliances.microwave': {
      const microwaveStyle = readStr('microwaveStyle') ?? 'countertop-handle';
      return findArchetypeDescriptor(familyId, microwaveStyle)?.id ?? 'countertop-handle';
    }
    case 'appliances.washing-machine': {
      const washerStyle = readStr('washerStyle') ?? 'front-load';
      return findArchetypeDescriptor(familyId, washerStyle)?.id ?? 'front-load';
    }
    case 'appliances.toaster': {
      const toasterStyle = readStr('toasterStyle') ?? 'two-slot-classic';
      return findArchetypeDescriptor(familyId, toasterStyle)?.id ?? 'two-slot-classic';
    }
    case 'appliances.blender': {
      const blenderStyle = readStr('blenderStyle') ?? 'classic-tall';
      return findArchetypeDescriptor(familyId, blenderStyle)?.id ?? 'classic-tall';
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
