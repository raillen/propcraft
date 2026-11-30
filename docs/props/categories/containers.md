# L2 | Recipientes e logística

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

18 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `containers.crate` | Caixa | P0 | madeira, papelão, plástico | painéis, fundo, reforços, abas | dimensões, espessura, abertura | reforços por material | cavidade real; stack |
| `containers.barrel` | Barril | P0 | madeira, metal, fantasia | perfil radial, aros, tampas | altura, raio, bojo, aros | aros acompanham perfil | base plana |
| `containers.bottle` | Garrafa | P0 | vidro, plástico, poção | perfil, gargalo, tampa, rótulo | altura, raio, ombro, gargalo | gargalo menor que corpo | tampa encaixa; polos válidos |
| `containers.jar` | Pote e frasco | P1 | conserva, tempero, cosmético | corpo, lábio, tampa | altura, raio, espessura | dimensões correlatas | boca e tampa compatíveis |
| `containers.bucket` | Balde | P1 | metal, plástico | recipiente, alça, fixadores | altura, raio, conicidade | alça pela boca | parede interna |
| `containers.basket` | Cesto | P1 | vime, plástico, tecido | perfil, trama, alças | forma, altura, trama | densidade por LOD | draw calls limitadas |
| `containers.chest` | Baú | P1 | tesouro, madeira | caixa, tampa, ferragens | dimensões, perfil, abertura | ferragens por estilo | pivô de tampa livre |
| `containers.sack` | Saco | P1 | grãos, areia | loft, pregas, amarra | volume, enchimento, tecido | deformação leve seedada | sem auto-interseção |
| `containers.pallet` | Palete | P1 | madeira, plástico | tábuas, travessas, pés | largura, comprimento, folga | espaçamento por área útil | garfos cabem; stack |
| `containers.shipping-container` | Contêiner | P2 | curto, longo, refrigerado | corrugados, postes, portas | comprimento, altura, pose | corrugas por extensão | cantos e portas válidos |
| `containers.toolbox` | Caixa de ferramentas | P1 | portátil, gaveteiro | carcaça, bandeja, alça | tamanho, níveis, tampa | divisão por volume | alça conectada |
| `containers.suitcase` | Mala | P1 | rígida, tecido, rodas | casco, zíper, rodas, alça | altura, profundidade, extensão | rodas simétricas | curso da alça livre |
| `containers.backpack` | Mochila | P2 | escolar, trekking | loft, bolsos, alças | volume, bolsos, tecido | bolsos por zona | alças fixadas |
| `containers.shopping-bag` | Sacola | P1 | papel, plástico, pano | superfície, dobras, alças | altura, abertura, enchimento | pregas limitadas | alças conectadas |
| `containers.tanker-can` | Galão | P1 | água, óleo visual | carcaça, alça, bico | volume, forma, tampa | alça proporcional | cavidade e tampa |
| `containers.cooler-box` | Caixa térmica | P2 | portátil, grande | casco, tampa, alça | dimensões, espessura, abertura | parede por capacidade | tampa livre |
| `containers.storage-bin` | Organizador | P1 | gaveta, empilhável | casco, nervuras, alça | altura, conicidade, tampa | conicidade por encaixe | stack ou nesting |
| `containers.cargo-net` | Rede de carga | P2 | quadrada, elástica visual | cordas, nós, ganchos | malha, folga, largura | jitter limitado por âncoras | nós coincidentes |
