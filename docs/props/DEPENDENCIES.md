# Matriz de dependências do catálogo

As linhas L2 continuam proprietárias de prioridade, opções, composição e aceite. Esta projeção audita os 222 IDs e sugere uma estratégia de implementação. Gerador possui lógica própria. Especialização reaproveita base e introduz contrato ou topologia. Preset reaproveita o gerador com dados. Módulo publica interfaces para outro asset. Kit monta resultados existentes. IDs de catálogo continuam endereçáveis, inclusive quando não virarem `generatorId`.

Materiais e estilos abaixo são prioridades de validação, não catálogo de combinações já suportadas. As colunas de componentes e verificações retomam rótulos curtos do L2 para que o leitor consiga seguir uma linha de ponta a ponta. Na ficha L2 ficam os detalhes e relações de parâmetros. O gate transversal está na [definição de pronto](../quality/DEFINITION_OF_DONE.md).

**Estilos:** R = Realistic PBR, L = Realistic Low Poly, S = Stylized HQ, C = Cartoon Cozy, H = Hand Painted, T = Toon Fantasy, P = Retro PS1. A [direção artística](../visual/ART_DIRECTION.md) define compatibilidade e critérios por perfil.

**Motores:** A = [Assembly](../engines/assembly.md), P = [Panel](../engines/panel.md), B = [Bevel](../engines/bevel.md), R = [Revolution](../engines/revolution.md), S = [Sweep](../engines/sweep.md), L = [Loft](../engines/loft.md), F = [Fabric](../engines/fabric.md), T = [Tiling](../engines/tiling.md), M = [Motion](../engines/motion.md), E = [Deformation](../engines/deformation.md), D = [Decal](../engines/decal.md), Y = [Layout](../engines/layout.md).


## appliances

[Fichas e prioridades](categories/appliances.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `appliances.refrigerator` | gerador | P B A M | carcaça, nichos, portas, prateleiras | metal pintado, plástico, borracha | R/L/P | portas giram com folga |
| `appliances.stove` | gerador | P A M | carcaça, queimadores, grades, forno | metal pintado, plástico | R/L/P | queimadores contidos |
| `appliances.microwave` | gerador | P B R A M D | carcaça, cavidade, prato, porta | metal pintado, plástico | R/L/P | porta livre |
| `appliances.oven` | especialização → `appliances.stove` | P B A M | carcaça, grades, porta | metal pintado, plástico | R/L/P | grades no interior |
| `appliances.dishwasher` | gerador | P B A M | carcaça, cestos, porta | metal pintado, plástico | R/L/P | curso livre |
| `appliances.washing-machine` | gerador | P R A M | carcaça, tambor, porta | metal pintado, plástico | R/L/P | porta e cavidade coerentes |
| `appliances.dryer` | especialização → `appliances.washing-machine` | P R A M | carcaça, tambor, filtro | metal pintado, plástico | R/L/P | stack alinhado |
| `appliances.range-hood` | gerador | P B A | casco, filtros, duto | metal pintado, plástico | R/L/P | âncora correta |
| `appliances.blender` | gerador | P R A M | base, jarra, tampa, alça | metal pintado, plástico | R/L/P | jarra encaixada |
| `appliances.coffee-machine` | gerador | P R A S | carcaça, reservatório, bico | metal pintado, plástico | R/L/P | bico sobre suporte |
| `appliances.kettle` | gerador | P R A S | corpo radial, bico, alça | metal pintado, plástico | R/L/P | alça conectada |
| `appliances.toaster` | gerador | P B A M | carcaça, slots, alavanca | metal pintado, plástico | R/L/P | slots não cruzam borda |
| `appliances.mixer` | gerador | R A M | corpo, tigela, braço | metal pintado, plástico | R/L/P | batedor alinhado |
| `appliances.air-fryer` | especialização → `appliances.oven` | P R A M | casco, cesto, puxador | metal pintado, plástico | R/L/P | curso livre |
| `appliances.vacuum` | gerador | S R A | casco, mangueira, rodas | metal pintado, plástico | R/L/P | bocais conectados |
| `appliances.fan` | gerador | R A T M | hélice, grade, motor, base | metal pintado, plástico | R/L/P | grade contém hélice |
| `appliances.air-conditioner` | gerador | R P A | carcaça, aletas, display | metal pintado, plástico | R/L/P | âncora correta |
| `appliances.water-dispenser` | gerador | P R A | carcaça, bicos, bandeja | metal pintado, plástico | R/L/P | reserva de copo livre |

## commerce

[Fichas e prioridades](categories/commerce.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `commerce.shopping-cart` | gerador | S A T M | cesto, chassi, rodas, alça | metal pintado, laminado | R/L/S | rodas no chão |
| `commerce.checkout` | gerador | P B A | balcão, terminal, scanner | metal pintado, laminado | R/L/S | partes sem colisão |
| `commerce.cash-register` | gerador | P D A | base, gaveta, teclas | metal pintado, laminado | R/L/S | gaveta livre |
| `commerce.vending-machine` | gerador | P B A M D | carcaça, vitrine, canais | metal pintado, laminado | R/L/S | slots livres |
| `commerce.atm` | especialização → `commerce.vending-machine` | P B D | carcaça, tela, teclas | metal pintado, laminado | R/L/S | controles contidos |
| `commerce.display-rack` | especialização → `furniture.shelf` | P A | montantes, prateleiras, ganchos | metal pintado, laminado | R/L/S | suportes registrados |
| `commerce.clothing-rack` | especialização → `furniture.wardrobe-rack` | S T A | base, coluna, barras | metal pintado, laminado | R/L/S | barra sustentada |
| `commerce.mannequin` | gerador | L A | loft, juntas, base | plástico, madeira | R/L/S | base estável |
| `commerce.shop-sign` | gerador | P D | painel, texto, fixadores | metal pintado, laminado | R/L/S | legível; âncora |
| `commerce.queue-stanchion` | gerador | S R A | postes, base, faixa | metal pintado, laminado | R/L/S | snap linear |
| `commerce.whiteboard` | gerador | P D A | painel, moldura, bandeja | laminado, alumínio | R/L/S | painel plano |
| `commerce.filing-cabinet` | especialização → `furniture.cabinet` | P B A M | carcaça, gavetas, guias | metal pintado, laminado | R/L/S | gavetas livres |
| `commerce.office-partition` | gerador | P F A | painéis, pés, conectores | metal pintado, laminado | R/L/S | snap linear/canto |
| `commerce.podium` | gerador | P B A | base, coluna, tampo | metal pintado, laminado | R/L/S | tampo apoiado |
| `commerce.projector` | gerador | P B R A | casco, lente, grelhas | metal pintado, laminado | R/L/S | socket correto |
| `commerce.water-cooler` | especialização → `appliances.water-dispenser` | P R A | carcaça, bicos, recipiente | plástico, metal pintado | R/L/S | bicos sobre bandeja |

## containers

[Fichas e prioridades](categories/containers.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `containers.crate` | gerador | P B A T M | painéis, fundo, reforços, abas | madeira, papelão, plástico | R/L/H | cavidade real; stack |
| `containers.barrel` | gerador | R P A T | perfil radial, aros, tampas | madeira, aço | R/L/H | base plana |
| `containers.bottle` | gerador | R A D | perfil, gargalo, tampa, rótulo | vidro, plástico, cerâmica | R/L/H | tampa encaixa; polos válidos |
| `containers.jar` | especialização → `containers.bottle` | R A | corpo, lábio, tampa | vidro, cerâmica | R/L/H | boca e tampa compatíveis |
| `containers.bucket` | gerador | R S A | recipiente, alça, fixadores | madeira, plástico | R/L/H | parede interna |
| `containers.basket` | gerador | S T A | perfil, trama, alças | vime, plástico | R/L/H | draw calls limitadas |
| `containers.chest` | gerador | P A M | caixa, tampa, ferragens | madeira, plástico | R/L/H | pivô de tampa livre |
| `containers.sack` | gerador | L F A | loft, pregas, amarra | tecido | R/L/H | sem auto-interseção |
| `containers.pallet` | gerador | P T A | tábuas, travessas, pés | madeira, plástico | R/L/H | garfos cabem; stack |
| `containers.shipping-container` | gerador | P T A M | corrugados, postes, portas | madeira, plástico | R/L/H | cantos e portas válidos |
| `containers.toolbox` | especialização → `containers.crate` | P B A M | carcaça, bandeja, alça | madeira, plástico | R/L/H | alça conectada |
| `containers.suitcase` | gerador | P L A M | casco, zíper, rodas, alça | madeira, plástico | R/L/H | curso da alça livre |
| `containers.backpack` | gerador | L F A | loft, bolsos, alças | madeira, plástico | R/L/H | alças fixadas |
| `containers.shopping-bag` | gerador | P F A | superfície, dobras, alças | madeira, plástico | R/L/H | alças conectadas |
| `containers.tanker-can` | gerador | R P A | carcaça, alça, bico | metal pintado, plástico | R/L/H | cavidade e tampa |
| `containers.cooler-box` | especialização → `containers.crate` | P B A M | casco, tampa, alça | madeira, plástico | R/L/H | tampa livre |
| `containers.storage-bin` | especialização → `containers.crate` | P B A | casco, nervuras, alça | madeira, plástico | R/L/H | stack ou nesting |
| `containers.cargo-net` | módulo → `containers.pallet` | F S T A | cordas, nós, ganchos | madeira, plástico | R/L/H | nós coincidentes |

## electronics

[Fichas e prioridades](categories/electronics.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `electronics.monitor` | gerador | P B R L A M D | carcaça, moldura, tela, pedestal | plástico, vidro, emissivo | R/L/P | tela encaixada |
| `electronics.television` | especialização → `electronics.monitor` | P B L A M D | carcaça, tela, suporte | plástico, metal pintado | R/L/P | pés ou socket de parede |
| `electronics.desktop-computer` | gerador | P B A D | chassi, painéis, fans, portas | plástico, metal pintado | R/L/P | componentes contidos |
| `electronics.laptop` | gerador | P B A M D | base, teclado, tela, dobradiça | plástico, metal pintado | R/L/P | tela gira sem clipping |
| `electronics.keyboard` | gerador | P T A D | base, teclas, cabo | plástico, metal pintado | R/L/P | teclas sem sobreposição |
| `electronics.mouse` | gerador | L B A D | casco loft, botões, roda | plástico, metal pintado | R/L/P | base plana |
| `electronics.smartphone` | gerador | P B D | corpo, tela, câmeras, botões | plástico, metal pintado | R/L/P | tela sem z-fighting |
| `electronics.tablet` | especialização → `electronics.smartphone` | P B D | corpo, tela, câmera | plástico, metal pintado | R/L/P | tela contida |
| `electronics.speaker` | gerador | R P A | gabinete, cones, grade | plástico, metal pintado | R/L/P | cones não cruzam bordas |
| `electronics.headphones` | gerador | S F L A | arco sweep, conchas, almofadas | plástico, metal pintado | R/L/P | conchas conectadas |
| `electronics.router` | gerador | P B D | carcaça, antenas, portas | plástico, metal pintado | R/L/P | antenas encaixadas |
| `electronics.printer` | gerador | P T A M | carcaça, bandejas, scanner | plástico, metal pintado | R/L/P | bandejas livres |
| `electronics.camera` | gerador | R P A | corpo, lente radial, visor | plástico, metal pintado | R/L/P | lente coaxial |
| `electronics.tripod` | módulo → `electronics.camera` | S T M | cabeça, pernas, juntas | plástico, metal pintado | R/L/P | três pés em contato |
| `electronics.game-console` | gerador | P B A D | carcaça, botões, fendas | plástico, metal pintado | R/L/P | fendas contidas |
| `electronics.game-controller` | gerador | L B A D | casco, sticks, botões | plástico, metal pintado | R/L/P | botões na superfície |
| `electronics.remote-control` | gerador | P T A D | carcaça, teclas, emissor | plástico, metal pintado | R/L/P | teclas contidas |
| `electronics.radio` | gerador | P B A D | caixa, dial, grade, antena | plástico, metal pintado | R/L/P | face frontal coerente |
| `electronics.server-rack` | gerador | P T A | montantes, bandejas, módulos | plástico, metal pintado | R/L/P | módulos encaixados |
| `electronics.security-camera` | especialização → `electronics.camera` | P B R A M | casco, lente, base, junta | plástico, metal pintado | R/L/P | socket de parede/teto |

## furniture

[Fichas e prioridades](categories/furniture.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `furniture.table` | gerador | P B R A | tampo, pés, travessas | madeira, laminado, aço | R/L/S/C/H/T/P | tampo nivelado e pés no chão |
| `furniture.chair` | gerador | P S L A R | assento, encosto, base, braços | madeira, tecido, aço | R/L/S/C/H/T/P | assento apoiado; encosto conectado |
| `furniture.shelf` | gerador | P T A | montantes, prateleiras, fundo | madeira, metal | R/L/S/C/H/T/P | nichos livres e suportes |
| `furniture.cabinet` | gerador | P B A M | carcaça, divisórias, portas, gavetas | madeira, metal | R/L/S/C/H/T/P | portas e gavetas sem clipping |
| `furniture.stool` | gerador | P R A | assento, pés ou pedestal, apoio | madeira, laminado | R/L/S/C/H/T/P | estabilidade e contato |
| `furniture.sofa` | gerador | L F A | base, almofadas loft, braços, canto | madeira, laminado | R/L/S/C/H/T/P | junções sem frestas |
| `furniture.armchair` | gerador | L P A | casco, almofada, base | madeira, laminado | R/L/S/C/H/T/P | encosto conectado |
| `furniture.bed` | gerador | P L A T | armação, colchão, cabeceira, escada | madeira, laminado | R/L/S/C/H/T/P | colchão apoiado; acesso ao beliche |
| `furniture.dresser` | especialização → `furniture.cabinet` | P T A M | carcaça, gavetas, guias, pés | madeira, laminado | R/L/S/C/H/T/P | gavetas sem clipping |
| `furniture.nightstand` | especialização → `furniture.cabinet` | P A M | painéis, gaveta, pés | madeira, laminado | R/L/S/C/H/T/P | apoio ou socket de parede |
| `furniture.desk` | especialização → `furniture.table` | P B A M | tampo, pernas, calha, gaveteiro | madeira, laminado | R/L/S/C/H/T/P | espaço inferior livre |
| `furniture.counter` | gerador | P T A | bases, tampo, canto | madeira, laminado | R/L/S/C/H/T/P | tampo contínuo; snap lateral |
| `furniture.wardrobe-rack` | gerador | S T A | haste, montantes, base, rodas | madeira, laminado | R/L/S/C/H/T/P | haste sustentada |
| `furniture.folding-screen` | gerador | P F A M | quadros, tecido, dobradiças | madeira, laminado | R/L/S/C/H/T/P | pivôs comuns |
| `furniture.ottoman` | gerador | L R F A | loft, costura, base | madeira, laminado | R/L/S/C/H/T/P | base plana |
| `furniture.display-case` | especialização → `furniture.cabinet` | P B A M | base, vidro, prateleiras | madeira, laminado | R/L/S/C/H/T/P | vidro não cruza portas |
| `furniture.locker` | especialização → `furniture.cabinet` | P T A M | células, portas, venezianas | madeira, laminado | R/L/S/C/H/T/P | volumes independentes |
| `furniture.recliner` | especialização → `furniture.armchair` | L P S A M | assento, encosto, apoio, juntas | madeira, laminado | R/L/S/C/H/T/P | reservas de movimento |

## household

[Fichas e prioridades](categories/household.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `household.cup` | gerador | R S A | corpo radial, alça | cerâmica, plástico | R/L/C/H | cavidade e alça |
| `household.glass` | especialização → `household.cup` | R | perfil, pé, borda | cerâmica, plástico | R/L/C/H | boca e base |
| `household.plate` | especialização → `household.bowl` | R | perfil radial ou oval | cerâmica, vidro | R/L/C/H | suporte e stack |
| `household.bowl` | gerador | R | perfil oco, base | cerâmica, plástico | R/L/C/H | cavidade válida |
| `household.cutlery` | gerador | P S A | cabo, cabeça, dentes | aço, madeira | R/L/C/H | dentes conectados |
| `household.pan` | gerador | R S A | corpo, alças, tampa | aço, plástico | R/L/C/H | tampa assenta |
| `household.cutting-board` | gerador | P B | painel, chanfro, furo | madeira, plástico | R/L/C/H | base plana |
| `household.tray` | gerador | P B A | base, aro, alças | cerâmica, plástico | R/L/C/H | superfície livre |
| `household.soap-dispenser` | gerador | R P A | frasco, bico, suporte | cerâmica, plástico | R/L/C/H | bico encaixado |
| `household.sink` | gerador | L P A | cuba, bancada, ralo | cerâmica, plástico | R/L/C/H | cavidades válidas |
| `household.faucet` | gerador | R S A | sweep, registros, base | cerâmica, plástico | R/L/C/H | socket bancada/parede |
| `household.toilet` | gerador | R L A | bacia, tanque, assento | cerâmica, plástico | R/L/C/H | tampa sem clipping |
| `household.bathtub` | gerador | L P A | loft oco, borda, pés | cerâmica, plástico | R/L/C/H | parede positiva |
| `household.shower` | especialização → `household.faucet` | R S A | tubo, cabeça, mangueira | cerâmica, plástico | R/L/C/H | socket conectado |
| `household.towel-rack` | gerador | S A | suportes, tubos, tecido | cerâmica, plástico | R/L/C/H | reserva de tecido |
| `household.laundry-basket` | gerador | F S T A | casco, nervuras, alças | cerâmica, plástico | R/L/C/H | volume interno |
| `household.broom` | gerador | R S T A | cabo, cabeça, cerdas | cerâmica, plástico | R/L/C/H | cerdas conectadas |
| `household.mop` | especialização → `household.broom` | R F T A | cabo, junta, tecido | plástico, tecido | R/L/C/H | junta conectada |
| `household.ironing-board` | gerador | P S A M | tampo, pernas, tecido | cerâmica, plástico | R/L/C/H | pés apoiados |
| `household.hanger` | gerador | P S A | arco, gancho, barra | cerâmica, plástico | R/L/C/H | gancho contínuo |

## industrial

[Fichas e prioridades](categories/industrial.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `industrial.hammer` | gerador | R P A | cabo, cabeça, cunha | metal, borracha | R/L/S | cabo inserido |
| `industrial.screwdriver` | gerador | R P A | cabo radial, haste, ponta | metal, borracha | R/L/S | haste coaxial |
| `industrial.wrench` | gerador | P B A | cabo, cabeças, abertura | metal, borracha | R/L/S | abertura real |
| `industrial.pliers` | gerador | P A M | braços, junta, mordentes | metal, borracha | R/L/S | pivô comum |
| `industrial.hand-saw` | gerador | P T A D | lâmina, dentes, cabo | metal, borracha | R/L/S | lâmina conectada |
| `industrial.drill` | gerador | R P A | carcaça, grip, mandril | metal, borracha | R/L/S | mandril coaxial |
| `industrial.workbench` | gerador | P T A | tampo, pés, gavetas | metal, borracha | R/L/S | pés alinhados |
| `industrial.vise` | gerador | R P A M | base, mordentes, fuso visual | metal, borracha | R/L/S | mordentes livres |
| `industrial.ladder` | gerador | S T A | montantes, degraus, juntas | metal, borracha | R/L/S | degraus conectados |
| `industrial.wheelbarrow` | gerador | S L A M | caçamba, pernas, roda | metal, borracha | R/L/S | apoios coerentes |
| `industrial.hand-truck` | especialização → `industrial.wheelbarrow` | S R A M | tubos, base, rodas | metal, borracha | R/L/S | chassi apoiado |
| `industrial.conveyor` | gerador | P S T A M | estrutura, roletes, correia | metal, borracha | R/L/S | snap contínuo |
| `industrial.industrial-pump` | gerador | R S A | carcaça, motor, flanges | metal, borracha | R/L/S | sockets coaxiais |
| `industrial.pipe-module` | módulo → `industrial.industrial-pump` | S A | sweep, flanges, suportes | metal, borracha | R/L/S | extremidades compatíveis |
| `industrial.valve` | módulo → `industrial.pipe-module` | R A M | corpo, flanges, manopla | metal, borracha | R/L/S | flanges alinhadas |
| `industrial.tank` | gerador | R P A | perfil, tampas, pés, bocais | metal, borracha | R/L/S | apoios e bocais |
| `industrial.air-compressor` | gerador | R P A | tanque, motor, rodas | metal, borracha | R/L/S | apoios |
| `industrial.generator` | gerador | P B R A | carcaça, estrutura, painel | metal, borracha | R/L/S | peças contidas |
| `industrial.machine-cabinet` | gerador | P B A M | carcaça, portas, mesa | metal, borracha | R/L/S | reservas visuais |
| `industrial.warehouse-rack` | especialização → `furniture.shelf` | P T A | montantes, vigas, travessas | metal, borracha | R/L/S | stack e apoio |

## leisure

[Fichas e prioridades](categories/leisure.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `leisure.soccer-goal` | gerador | S T A | tubos, rede, fixadores | metal pintado, plástico | L/S/C | rede conectada |
| `leisure.basketball-hoop` | gerador | S T A | tabela, aro, rede | metal pintado, plástico | L/S/C | aro alinhado |
| `leisure.sports-ball` | gerador | R | esfera, costuras, decal | metal pintado, plástico | L/S/C | UV e apoio |
| `leisure.dumbbell` | gerador | R A | barra, pesos, anéis | metal pintado, plástico | L/S/C | base estável |
| `leisure.barbell` | especialização → `leisure.dumbbell` | R A | barra, discos, trava | metal pintado, plástico | L/S/C | discos coaxiais |
| `leisure.gym-bench` | gerador | L P A | estrutura, almofadas, juntas | metal pintado, plástico | L/S/C | apoio estável |
| `leisure.exercise-bike` | gerador | S R A M | quadro, assento, pedais | metal pintado, plástico | L/S/C | partes conectadas |
| `leisure.treadmill` | gerador | P T A M | base, correia, corrimão | metal pintado, plástico | L/S/C | juntas coerentes |
| `leisure.playground-slide` | gerador | S L A M | plataforma, escada, canal | metal pintado, plástico | L/S/C | snap e apoios |
| `leisure.playground-swing` | gerador | S T A M | estrutura, cabos, assentos | metal pintado, plástico | L/S/C | cabos conectados |
| `leisure.seesaw` | gerador | R P A M | base, eixo, barra, assentos | metal pintado, plástico | L/S/C | pivô comum |
| `leisure.ping-pong-table` | gerador | P T A M | tampos, pernas, rede | metal pintado, plástico | L/S/C | rede alinhada |
| `leisure.arcade` | gerador | P B A D | gabinete, tela, botões | metal pintado, plástico | L/S/C | controles contidos |
| `leisure.board-game` | gerador | P D L A Y | tabuleiro, peças, células | metal pintado, plástico | L/S/C | peças nas células |
| `leisure.musical-instrument` | gerador | P S R A | corpo, cordas/teclas/membrana | metal pintado, plástico | L/S/C | silhueta; sem áudio |
| `leisure.school-desk` | especialização → `furniture.desk` | P S T A | tampo, assento, tubos | metal pintado, plástico | L/S/C | reserva de pernas |

## lighting-decor

[Fichas e prioridades](categories/lighting-decor.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `lighting-decor.desk-lamp` | gerador | R S A M | base, haste, cúpula, emissivo | metal pintado, vidro | R/S/C/T | lâmpada contida |
| `lighting-decor.floor-lamp` | especialização → `lighting-decor.desk-lamp` | R S A | base, haste, cúpula | metal pintado, vidro | R/S/C/T | apoio estável |
| `lighting-decor.pendant` | gerador | R S A | roseta, cabo, cúpula | metal pintado, vidro | R/S/C/T | socket de teto |
| `lighting-decor.wall-sconce` | especialização → `lighting-decor.pendant` | P S A | placa, braço, difusor | metal pintado, vidro | R/S/C/T | face traseira plana |
| `lighting-decor.chandelier` | gerador | R S T A | núcleo, braços, cúpulas | metal pintado, vidro | R/S/C/T | braços sem colisão |
| `lighting-decor.lantern` | gerador | R P A | estrutura, vidro, alça | metal pintado, vidro | R/S/C/T | alça encaixada |
| `lighting-decor.candle` | gerador | R E | cera, pavio, chama visual | cera, emissivo | R/S/C/T | base plana |
| `lighting-decor.rug` | gerador | F T | fabric, borda, franja | metal pintado, vidro | R/S/C/T | sem clipping |
| `lighting-decor.curtain` | gerador | F A | trilho, tecido, argolas | metal pintado, vidro | R/S/C/T | tecido preso ao trilho |
| `lighting-decor.picture-frame` | gerador | P B A | moldura, painel, gancho | metal pintado, vidro | R/S/C/T | painel no rebaixo |
| `lighting-decor.mirror` | especialização → `lighting-decor.picture-frame` | P B A | moldura, painel, suporte | metal pintado, vidro | R/S/C/T | pivô correto |
| `lighting-decor.vase` | gerador | R | perfil radial, cavidade | cerâmica, vidro | R/S/C/T | espessura positiva |
| `lighting-decor.pillow` | gerador | L F A | loft, costura | metal pintado, vidro | R/S/C/T | sem auto-interseção |
| `lighting-decor.blanket` | especialização → `lighting-decor.rug` | F A | fabric, costura, borda | metal pintado, vidro | R/S/C/T | sem cruzar suporte |
| `lighting-decor.wall-clock` | gerador | R P A M | aro, mostrador, ponteiros | metal pintado, vidro | R/S/C/T | ponteiros acima do painel |
| `lighting-decor.books` | gerador | P D A | capa, lombada, páginas | metal pintado, vidro | R/S/C/T | páginas contidas |
| `lighting-decor.figurine` | gerador | L E | primitivas, pedestal | metal pintado, vidro | R/S/C/T | silhueta e apoio |
| `lighting-decor.plant-pot` | especialização → `lighting-decor.vase` | R A | recipiente, prato, gancho | cerâmica, concreto | R/S/C/T | socket FloraGen |

## outdoor

[Fichas e prioridades](categories/outdoor.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `outdoor.fence` | gerador | P T A | postes, ripas, travessas | madeira, metal pintado | R/L/C | snap linear/canto |
| `outdoor.gate` | módulo → `outdoor.fence` | P S A M | quadro, folhas, pivôs | madeira, metal pintado | R/L/C | snap e movimento |
| `outdoor.garden-hose` | gerador | S A | sweep, bico, enrolador | madeira, metal pintado | R/L/C | sem auto-interseção |
| `outdoor.watering-can` | gerador | R S A | corpo, bico, alça | madeira, metal pintado | R/L/C | alça conectada |
| `outdoor.garden-tool` | gerador | P S A | cabo, cabeça, dentes | madeira, metal pintado | R/L/C | cabeça conectada |
| `outdoor.garden-cart` | especialização → `industrial.wheelbarrow` | S L A M | chassi, caçamba, rodas | madeira, metal pintado | R/L/C | rodas e juntas |
| `outdoor.beehive-box` | gerador | P T A | caixas, tampa, base | madeira, metal pintado | R/L/C | stack |
| `outdoor.birdhouse` | gerador | P A | painéis, teto, entrada | madeira, metal pintado | R/L/C | socket de poste |
| `outdoor.picnic-table` | especialização → `furniture.table` | P T A | tampo, bancos, pernas | madeira, metal pintado | R/L/C | assentos apoiados |
| `outdoor.grill` | gerador | P R A M | bacia, grelha, tampa | madeira, metal pintado | R/L/C | sem simulação térmica |
| `outdoor.camping-tent` | gerador | F S A | varetas, tecido, estacas | madeira, metal pintado | R/L/C | tecido não cruza estrutura |
| `outdoor.sleeping-bag` | gerador | L F A | loft, tecido, zíper | madeira, metal pintado | R/L/C | apoio e costura |
| `outdoor.camp-stove` | gerador | P R A | base, grelha, controle | madeira, metal pintado | R/L/C | grelha sustentada |
| `outdoor.camp-chair` | gerador | F S A M | tubos, tecido, pivôs | madeira, metal pintado | R/L/C | tecido fixo |
| `outdoor.umbrella` | gerador | F S T A | haste, varetas, tecido | madeira, metal pintado | R/L/C | tecido na estrutura |
| `outdoor.awning` | gerador | F S A M | suportes, barras, tecido | madeira, metal pintado | R/L/C | âncoras e folga |
| `outdoor.well` | gerador | R P A | bacia, borda, postes | madeira, metal pintado | R/L/C | balde e bacia |
| `outdoor.farm-trough` | gerador | L P A | recipiente, pernas, divisórias | madeira, metal pintado | R/L/C | cavidade e apoios |
| `outdoor.scarecrow` | gerador | P F L A | poste, braços, roupas | madeira, metal pintado | R/L/C | partes presas |
| `outdoor.solar-panel` | gerador | P D A | moldura, células, suporte | vidro, alumínio | R/L/C | células alinhadas |

## street

[Fichas e prioridades](categories/street.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `street.park-bench` | gerador | P S T A | pés, travessas, assento, encosto | madeira, aço, concreto | R/L/S/P | apoios no chão |
| `street.street-bin` | gerador | P R L A M | corpo, tampa, saco, suporte | metal pintado, plástico | R/L/S/P | cavidade e tampa livres |
| `street.street-light` | gerador | R S A P | base, haste, braço, cabeçote | metal pintado, vidro, emissivo | R/L/S/P | base plana; cabeçote conectado |
| `street.traffic-sign` | gerador | P D A | contorno, painel, poste, decal | metal pintado, concreto | R/L/S/P | face legível; fixação |
| `street.traffic-light` | gerador | P R A D | poste, braço, carcaça, lentes | metal pintado, concreto | R/L/S/P | lentes orientadas |
| `street.bollard` | gerador | R | base, corpo, faixa | metal pintado, concreto | R/L/S/P | base plana |
| `street.hydrant` | gerador | R P A | perfil radial, bocais, tampa | metal pintado, concreto | R/L/S/P | bocais conectados |
| `street.mailbox` | gerador | P B A M | casco, fenda, porta | metal pintado, concreto | R/L/S/P | fenda e pivô válidos |
| `street.bike-rack` | gerador | S A | tubos, bases, módulos | metal pintado, concreto | R/L/S/P | reserva para bicicleta |
| `street.bus-stop` | gerador | P S T A | pilares, teto, banco | metal pintado, concreto | R/L/S/P | sem pilar no assento |
| `street.road-barrier` | gerador | P T A R | perfil, pés, conectores | metal pintado, concreto | R/L/S/P | snap sem degrau |
| `street.traffic-cone` | gerador | R | base, cone oco, faixas | metal pintado, concreto | R/L/S/P | base plana |
| `street.street-bollard-chain` | kit → `street.bollard` | S T A | postes, elos, cabo | metal pintado, concreto | R/L/S/P | extremidades conectadas |
| `street.parking-meter` | gerador | R P A D | poste, gabinete, painel | metal pintado, concreto | R/L/S/P | base e face coerentes |
| `street.street-planter` | especialização → `lighting-decor.plant-pot` | P B A | recipiente, borda, suporte | metal pintado, concreto | R/L/S/P | socket FloraGen |
| `street.fountain` | gerador | R P A | bacias, coluna, água estática | metal pintado, concreto | R/L/S/P | água contida |
| `street.public-clock` | gerador | R P A M | mostrador, aro, ponteiros | metal pintado, concreto | R/L/S/P | face visível |
| `street.street-kiosk` | gerador | P F T A | painéis, balcão, cobertura | metal pintado, concreto | R/L/S/P | objeto autônomo |
| `street.manhole` | gerador | R P T | aro, tampa, relevo | metal pintado, concreto | R/L/S/P | sem z-fighting |
| `street.street-cabinet` | especialização → `furniture.cabinet` | P B A M | carcaça, porta, grelha | metal pintado, concreto | R/L/S/P | porta livre |

## themed

[Fichas e prioridades](categories/themed.md)

| ID | Implementação e reuso | Motores | Componentes | Materiais candidatos | Estilos | Verificação específica L2 |
|---|---|---|---|---|---|---|
| `themed.treasure-pile` | gerador | R P L A Y | discos, sólidos, arranjo | latão, materiais fantásticos | T/H/P | sem flutuação |
| `themed.potion-vial` | preset → `containers.bottle` | R A D | perfil, tampa, líquido | vidro, emissivo | T/H/P | líquido contido |
| `themed.magic-crystal` | gerador | L | poliedros, base, emissivo | materiais fantásticos | T/H/P | pontas apoiadas |
| `themed.spellbook` | especialização → `lighting-decor.books` | R E P D | capas, páginas, ferragens | madeira, metal | T/H/P | páginas coerentes |
| `themed.alchemy-table` | kit → `furniture.table`, `themed.potion-vial` | P D A Y | mesa, frascos, utensílios | madeira, metal | T/H/P | conteúdo apoiado |
| `themed.medieval-lantern` | preset → `lighting-decor.lantern` | R P A | armação, painéis, alça | madeira, metal | T/H/P | painéis encaixados |
| `themed.market-stall` | kit → `furniture.counter`, `outdoor.awning` | P F T L A Y | postes, balcão, toldo | madeira, metal | T/H/P | acesso livre |
| `themed.anvil` | gerador | P B L | loft, bico, base | ferro | T/H/P | base plana |
| `themed.forge-prop` | gerador | R P A D | bacia, pedestal, emissivo | madeira, metal | T/H/P | visual apenas |
| `themed.banner` | gerador | F A | tecido, haste, fixadores | madeira, metal | T/H/P | tecido preso |
| `themed.sci-fi-crate` | especialização → `containers.crate` | P B A T M | painéis, reforços, emissivos | metal pintado, plástico | T/H/P | reutilizar crate; stack |
| `themed.sci-fi-terminal` | especialização → `electronics.monitor` | P B A D | pedestal, tela, controles | madeira, metal | T/H/P | tela apoiada |
| `themed.sci-fi-door-prop` | gerador | P B A M | moldura, folhas, trilhos | madeira, metal | T/H/P | sem gerar edifício |
| `themed.energy-core` | gerador | R P A | carcaça, núcleo, anéis | madeira, metal | T/H/P | núcleo contido |
| `themed.robot-dock` | especialização → `themed.artifact-pedestal` | R P A M | plataforma, suporte, painel | madeira, metal | T/H/P | encaixe definido |
| `themed.space-cargo-pod` | gerador | R P L A M | casco, portas, fixadores | madeira, metal | T/H/P | pivôs e sockets |
| `themed.artifact-pedestal` | gerador | R P B A | base, coluna, superfície | madeira, metal | T/H/P | superfície de suporte |
| `themed.dungeon-prop-kit` | kit → `themed.medieval-lantern`, `containers.chest` | R P A Y | baús, lanternas, grades, pedestal | madeira, metal | T/H/P | sem gerar arquitetura |

## Sobreposições e riscos

- Os presets de frasco alquímico e lanterna medieval precisam resolver mapeamento para o gerador e validar estilo, medidas e módulos. A lanterna pode virar especialização apenas se a silhueta exigir topologia ausente. Caixa sci-fi começa como especialização pelo painel e reservas de fechamento. Nenhum desses vínculos remove a entrada de catálogo.
- Cômoda, criado-mudo, escaninho, arquivo e caixa técnica usam painéis, poses e encaixes do armário. Modele diferenças de cavidade e suporte antes de criar outro módulo de dobradiça.
- P0 L3 prevalece no motor e ordem de implementação. Mesa retangular precede o pedestal radial. Controle de LED, painéis de monitor e tampa articulada são extensões condicionais. Um motor na matriz indica possibilidade e não pré-requisito do default.
- Famílias definidas por finalidade ampla, como instrumento musical, manequim e equipamento industrial, precisam de um arquétipo de referência antes de L3. Dimensões e unidades devem ser explicitadas. Testes L2 com termos como estável ou coerente precisam de medição, fixture e limiar antes de implementar.
- Dependências de componente são de consumo. Para `industrial.pipe-module`, bomba é primeiro consumidor sugerido. Para `outdoor.gate`, cerca é conjunto compatível. Módulos podem ser testados antes da família integradora. Kits exigem fixtures de montagem e ausência de interseção.
- Não acrescente famílias até validar necessidade distinta em uso real ou referência. Totais e prioridades permanecem nos índices do [catálogo](README.md).
