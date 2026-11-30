# L2 | Eletrodomésticos

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

18 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `appliances.refrigerator` | Geladeira | P0 | uma porta, duplex, side-by-side | carcaça, nichos, portas, prateleiras | altura, largura, freezer, abertura | divisão por variante | portas giram com folga |
| `appliances.stove` | Fogão | P1 | gás visual, elétrico, indução | carcaça, queimadores, grades, forno | bocas, largura, porta | distribuir pela área útil | queimadores contidos |
| `appliances.microwave` | Micro-ondas | P1 | compacto, embutido | carcaça, cavidade, prato, porta | dimensões, painel, abertura | proporções por capacidade | porta livre |
| `appliances.oven` | Forno | P2 | embutido, bancada | carcaça, grades, porta | níveis, largura, ângulo | espaçar níveis uniformemente | grades no interior |
| `appliances.dishwasher` | Lava-louças | P2 | compacta, padrão | carcaça, cestos, porta | altura, bandejas, abertura | cestos por interior útil | curso livre |
| `appliances.washing-machine` | Lavadora | P1 | frontal, superior | carcaça, tambor, porta | tipo, diâmetro, painel | tipo orienta tambor | porta e cavidade coerentes |
| `appliances.dryer` | Secadora | P2 | frontal, torre | carcaça, tambor, filtro | altura, porta, stack | compatibilidade de base | stack alinhado |
| `appliances.range-hood` | Coifa | P2 | parede, ilha | casco, filtros, duto | largura, altura, perfil | duto por tipo | âncora correta |
| `appliances.blender` | Liquidificador | P1 | vidro, plástico | base, jarra, tampa, alça | volume, perfil, botões | base acompanha jarra | jarra encaixada |
| `appliances.coffee-machine` | Cafeteira | P2 | filtro, espresso, cápsula | carcaça, reservatório, bico | tipo, altura, bandeja | bandeja por copo | bico sobre suporte |
| `appliances.kettle` | Chaleira | P1 | elétrica, fogão | corpo radial, bico, alça | volume, perfil, tampa | bico e alça proporcionais | alça conectada |
| `appliances.toaster` | Torradeira | P1 | dois, quatro slots | carcaça, slots, alavanca | largura, slots, acabamento | espaçar slots | slots não cruzam borda |
| `appliances.mixer` | Batedeira | P2 | manual, pedestal | corpo, tigela, braço | tipo, tamanho, ângulo | ângulo limitado pela tigela | batedor alinhado |
| `appliances.air-fryer` | Air fryer | P1 | gaveta, forno | casco, cesto, puxador | volume, forma, abertura | cesto compatível | curso livre |
| `appliances.vacuum` | Aspirador | P2 | vertical, robô, canister | casco, mangueira, rodas | tipo, comprimento, diâmetro | trajeto limitado | bocais conectados |
| `appliances.fan` | Ventilador | P2 | mesa, pedestal, teto | hélice, grade, motor, base | diâmetro, pás, inclinação | pás radiais | grade contém hélice |
| `appliances.air-conditioner` | Ar-condicionado | P2 | split, janela | carcaça, aletas, display | largura, aletas, tipo | repetição por largura | âncora correta |
| `appliances.water-dispenser` | Bebedouro | P2 | garrafão, coluna, parede | carcaça, bicos, bandeja | altura, garrafão, bicos | bicos por variante | reserva de copo livre |
