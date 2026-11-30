# L2 | Iluminação e decoração

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

18 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `lighting-decor.desk-lamp` | Abajur | P1 | cúpula, articulado | base, haste, cúpula, emissivo | altura, raio, articulação | perfil por estilo | lâmpada contida |
| `lighting-decor.floor-lamp` | Luminária de piso | P1 | arco, tripé, coluna | base, haste, cúpula | altura, alcance, forma | base proporcional ao alcance | apoio estável |
| `lighting-decor.pendant` | Pendente | P1 | industrial, globo, múltiplo | roseta, cabo, cúpula | queda, diâmetro, quantidade | espaçamento de pendentes | socket de teto |
| `lighting-decor.wall-sconce` | Arandela | P1 | clássica, moderna | placa, braço, difusor | profundidade, orientação, emissão | orientação por tipo | face traseira plana |
| `lighting-decor.chandelier` | Lustre | P2 | clássico, moderno | núcleo, braços, cúpulas | braços, raio, níveis | simetria radial | braços sem colisão |
| `lighting-decor.lantern` | Lanterna decorativa | P1 | medieval, camping | estrutura, vidro, alça | altura, seções, alça | vidros por quadro | alça encaixada |
| `lighting-decor.candle` | Vela | P1 | pilar, fina, pote | cera, pavio, chama visual | altura, raio, desgaste | topo seedado | base plana |
| `lighting-decor.rug` | Tapete | P1 | redondo, retangular | fabric, borda, franja | largura, comprimento, padrão | repetição inteira | sem clipping |
| `lighting-decor.curtain` | Cortina | P2 | dupla, simples | trilho, tecido, argolas | largura, comprimento, pregas | pregas pela largura | tecido preso ao trilho |
| `lighting-decor.picture-frame` | Quadro | P1 | pôster, moldura | moldura, painel, gancho | aspecto, borda, orientação | arte licenciada/padrão genérico | painel no rebaixo |
| `lighting-decor.mirror` | Espelho | P1 | redondo, corpo inteiro | moldura, painel, suporte | forma, dimensões, inclinação | borda por estilo | pivô correto |
| `lighting-decor.vase` | Vaso decorativo | P1 | cerâmica, vidro | perfil radial, cavidade | altura, perfil, boca | raios limitados | espessura positiva |
| `lighting-decor.pillow` | Almofada | P1 | quadrada, rolo | loft, costura | largura, altura, volume | assimetria leve | sem auto-interseção |
| `lighting-decor.blanket` | Manta | P2 | dobrada, pendente | fabric, costura, borda | largura, dobra, comprimento | dobras por âncoras | sem cruzar suporte |
| `lighting-decor.wall-clock` | Relógio de parede | P1 | analógico, digital | aro, mostrador, ponteiros | diâmetro, hora visual | hora na receita | ponteiros acima do painel |
| `lighting-decor.books` | Livro | P1 | fechado, aberto, pilha | capa, lombada, páginas | dimensões, abertura, contagem | pilhas apoiadas | páginas contidas |
| `lighting-decor.figurine` | Estatueta abstrata | P2 | geométrica, animal fictício | primitivas, pedestal | escala, perfil, estilo | arquétipo por preset | silhueta e apoio |
| `lighting-decor.plant-pot` | Vaso de planta | P1 | terracota, cimento, suspenso | recipiente, prato, gancho | raio, altura, drenagem visual | prato pelo fundo | socket FloraGen |
