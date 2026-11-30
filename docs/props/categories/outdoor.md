# L2 | Jardim, rural e camping

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

20 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `outdoor.fence` | Cerca modular | P1 | madeira, metal, ranch | postes, ripas, travessas | altura, vãos, perfil | espaçamento pela extensão | snap linear/canto |
| `outdoor.gate` | Portão independente | P2 | pedestre, duplo, correr | quadro, folhas, pivôs | largura, altura, pose | curso por variante | snap e movimento |
| `outdoor.garden-hose` | Mangueira | P2 | carretel, espiral | sweep, bico, enrolador | comprimento visual, raio, voltas | raio limitado | sem auto-interseção |
| `outdoor.watering-can` | Regador | P1 | metal, plástico | corpo, bico, alça | volume, alcance, perfil | bico proporcional | alça conectada |
| `outdoor.garden-tool` | Ferramenta de jardim | P1 | pá, rastelo, enxada | cabo, cabeça, dentes | comprimento, largura, dentes | topologia por tipo | cabeça conectada |
| `outdoor.garden-cart` | Carrinho de jardim | P2 | quatro rodas, basculante | chassi, caçamba, rodas | volume, pose, largura | caçamba pelo chassi | rodas e juntas |
| `outdoor.beehive-box` | Caixa de colmeia vazia | P2 | módulos, tradicional | caixas, tampa, base | níveis, largura, altura | empilhar módulos | stack |
| `outdoor.birdhouse` | Casinha de pássaro | P1 | ninho, comedouro | painéis, teto, entrada | tamanho, abertura, suporte | abertura menor que painel | socket de poste |
| `outdoor.picnic-table` | Mesa de piquenique | P2 | madeira, metal | tampo, bancos, pernas | comprimento, altura, assentos | bancos simétricos | assentos apoiados |
| `outdoor.grill` | Churrasqueira visual | P2 | portátil, carrinho | bacia, grelha, tampa | diâmetro, altura, pose | grelha pela bacia | sem simulação térmica |
| `outdoor.camping-tent` | Barraca de camping | P3 | cúpula, A-frame | varetas, tecido, estacas | largura, altura, abertura | tensão por âncoras | tecido não cruza estrutura |
| `outdoor.sleeping-bag` | Saco de dormir | P2 | enrolado, estendido | loft, tecido, zíper | comprimento, largura, pose | dobras limitadas | apoio e costura |
| `outdoor.camp-stove` | Fogareiro visual | P2 | mesa, portátil | base, grelha, controle | largura, bocas, suporte | peças por tipo | grelha sustentada |
| `outdoor.camp-chair` | Cadeira de camping | P2 | dobrável, diretor | tubos, tecido, pivôs | altura, largura, pose | ângulos limitados | tecido fixo |
| `outdoor.umbrella` | Guarda-sol | P2 | praia, jardim | haste, varetas, tecido | raio, altura, abertura | varetas radiais | tecido na estrutura |
| `outdoor.awning` | Toldo independente | P3 | reto, curvo, retrátil | suportes, barras, tecido | largura, projeção, pose | curso restrito | âncoras e folga |
| `outdoor.well` | Poço decorativo | P2 | pedra, madeira | bacia, borda, postes | raio, altura, cobertura | módulos por perímetro | balde e bacia |
| `outdoor.farm-trough` | Cocho | P2 | madeira, metal | recipiente, pernas, divisórias | largura, profundidade, níveis | perfil por tipo | cavidade e apoios |
| `outdoor.scarecrow` | Espantalho | P2 | palha visual, tecido | poste, braços, roupas | altura, pose, volume | deformação suave | partes presas |
| `outdoor.solar-panel` | Painel solar visual | P2 | solo, parede | moldura, células, suporte | largura, células, inclinação | grade na área útil | células alinhadas |
