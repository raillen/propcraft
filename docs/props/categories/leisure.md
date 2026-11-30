# L2 | Esporte, lazer e educação

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

16 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `leisure.soccer-goal` | Trave esportiva | P2 | futsal, futebol, mini | tubos, rede, fixadores | largura, altura, profundidade | rede pelo vão | rede conectada |
| `leisure.basketball-hoop` | Cesta de basquete | P2 | poste, parede | tabela, aro, rede | altura, raio, suporte | ancoragem por tipo | aro alinhado |
| `leisure.sports-ball` | Bola esportiva | P1 | futebol, basquete, tênis | esfera, costuras, decal | raio, padrão, material | padrão por esporte | UV e apoio |
| `leisure.dumbbell` | Halter | P1 | hexagonal, redondo | barra, pesos, anéis | comprimento, raio, quantidade | pesos espelhados | base estável |
| `leisure.barbell` | Barra de pesos | P2 | reta, curva | barra, discos, trava | comprimento, discos, raio | pesos simétricos | discos coaxiais |
| `leisure.gym-bench` | Banco de academia | P2 | reto, inclinado | estrutura, almofadas, juntas | ângulo, altura, largura | ângulo limitado | apoio estável |
| `leisure.exercise-bike` | Bicicleta ergométrica visual | P3 | vertical, spinning | quadro, assento, pedais | altura, pose, roda | ajuste limitado | partes conectadas |
| `leisure.treadmill` | Esteira ergométrica visual | P3 | compacta, dobrável | base, correia, corrimão | largura, comprimento, inclinação | inclinação limitada | juntas coerentes |
| `leisure.playground-slide` | Escorregador | P3 | reto, curvo | plataforma, escada, canal | altura, curva, comprimento | curva pela plataforma | snap e apoios |
| `leisure.playground-swing` | Balanço | P3 | um, dois assentos | estrutura, cabos, assentos | altura, vãos, pose | ângulos limitados | cabos conectados |
| `leisure.seesaw` | Gangorra | P2 | dupla, mola visual | base, eixo, barra, assentos | comprimento, ângulo, altura | ângulo limitado pelo chão | pivô comum |
| `leisure.ping-pong-table` | Mesa de pingue-pongue | P2 | dobrável, fixa | tampos, pernas, rede | largura, altura, pose | pose limitada | rede alinhada |
| `leisure.arcade` | Fliperama | P2 | upright, mesa | gabinete, tela, botões | altura, largura, layout | tema fictício | controles contidos |
| `leisure.board-game` | Jogo de tabuleiro | P1 | xadrez, damas, dados | tabuleiro, peças, células | células, escala, arranjo | posições únicas | peças nas células |
| `leisure.musical-instrument` | Instrumento musical | P2 | violão, teclado, tambor | corpo, cordas/teclas/membrana | tamanho, perfil, tipo | topologia por tipo | silhueta; sem áudio |
| `leisure.school-desk` | Carteira escolar | P1 | individual, dupla | tampo, assento, tubos | largura, altura, cadeira | relação assento/tampo | reserva de pernas |
