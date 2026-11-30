# L2 | Utilidades domésticas e banheiro

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

20 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `household.cup` | Xícara | P1 | café, chá, caneca | corpo radial, alça | raio, altura, espessura | alça proporcional | cavidade e alça |
| `household.glass` | Copo | P1 | baixo, alto, taça | perfil, pé, borda | altura, raio, haste | perfil por tipo | boca e base |
| `household.plate` | Prato | P1 | raso, fundo, travessa | perfil radial ou oval | diâmetro, borda, profundidade | perfil por uso | suporte e stack |
| `household.bowl` | Tigela | P1 | salada, sopa | perfil oco, base | raio, altura, espessura | curvatura por capacidade | cavidade válida |
| `household.cutlery` | Talher | P1 | garfo, colher, faca de mesa | cabo, cabeça, dentes | comprimento, dentes, cabo | topologia por tipo | dentes conectados |
| `household.pan` | Panela | P1 | caçarola, frigideira | corpo, alças, tampa | raio, altura, tampa | perfil por variante | tampa assenta |
| `household.cutting-board` | Tábua de corte | P1 | retangular, redonda | painel, chanfro, furo | largura, espessura, borda | veios orientados | base plana |
| `household.tray` | Bandeja | P1 | serviço, cafeteria | base, aro, alças | dimensões, borda, alças | alças opostas | superfície livre |
| `household.soap-dispenser` | Saboneteira | P1 | pump, barra, parede | frasco, bico, suporte | perfil, altura, bomba | tipo define montagem | bico encaixado |
| `household.sink` | Pia | P2 | cozinha, banheiro | cuba, bancada, ralo | largura, profundidade, cubas | dividir área útil | cavidades válidas |
| `household.faucet` | Torneira | P2 | bica alta, parede | sweep, registros, base | altura, alcance, ângulo | bica dentro da reserva | socket bancada/parede |
| `household.toilet` | Vaso sanitário | P2 | caixa acoplada, suspenso | bacia, tanque, assento | altura, perfil, pose | suporte por variante | tampa sem clipping |
| `household.bathtub` | Banheira | P2 | independente, embutida | loft oco, borda, pés | comprimento, largura, espessura | perfil por modelo | parede positiva |
| `household.shower` | Chuveiro | P2 | parede, teto, ducha | tubo, cabeça, mangueira | queda, raio, alcance | trajeto limitado | socket conectado |
| `household.towel-rack` | Toalheiro | P1 | barra, argola, escada | suportes, tubos, tecido | largura, níveis, toalha | tecido ligado à barra | reserva de tecido |
| `household.laundry-basket` | Cesto de roupa | P1 | tecido, perfurado | casco, nervuras, alças | altura, perfurações, tampa | perfurações por LOD | volume interno |
| `household.broom` | Vassoura | P1 | doméstica, externa | cabo, cabeça, cerdas | comprimento, largura, densidade | cerdas sub-seed | cerdas conectadas |
| `household.mop` | Esfregão | P1 | cordão, plano | cabo, junta, tecido | comprimento, cabeça, pose | cordões agrupados | junta conectada |
| `household.ironing-board` | Tábua de passar | P2 | dobrável, mesa | tampo, pernas, tecido | altura, comprimento, pose | juntas limitadas | pés apoiados |
| `household.hanger` | Cabide | P1 | madeira, arame | arco, gancho, barra | largura, perfil, espessura | perfil por material | gancho contínuo |
