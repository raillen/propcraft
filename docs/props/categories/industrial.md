# L2 | Ferramentas e indústria

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

20 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `industrial.hammer` | Martelo | P1 | carpinteiro, borracha | cabo, cabeça, cunha | comprimento, perfil, material | cabeça por uso visual | cabo inserido |
| `industrial.screwdriver` | Chave de fenda | P1 | reta, cruzada | cabo radial, haste, ponta | comprimento, diâmetro, ponta | perfil por tipo | haste coaxial |
| `industrial.wrench` | Chave mecânica | P1 | boca, estrela | cabo, cabeças, abertura | comprimento, abertura, perfil | largura pela cabeça | abertura real |
| `industrial.pliers` | Alicate | P2 | universal, bico | braços, junta, mordentes | comprimento, abertura, cabo | pose restrita | pivô comum |
| `industrial.hand-saw` | Serrote | P1 | madeira, arco | lâmina, dentes, cabo | comprimento, dentes, perfil | dentes pela aresta | lâmina conectada |
| `industrial.drill` | Furadeira visual | P2 | manual, bancada | carcaça, grip, mandril | tipo, tamanho, acessórios | acessório por socket | mandril coaxial |
| `industrial.workbench` | Bancada | P1 | madeira, metal | tampo, pés, gavetas | largura, altura, reforços | base pelo tampo | pés alinhados |
| `industrial.vise` | Morsa | P2 | bancada, giratória | base, mordentes, fuso visual | abertura, largura, ângulo | curso limitado | mordentes livres |
| `industrial.ladder` | Escada portátil | P1 | reta, A, extensível | montantes, degraus, juntas | altura, degraus, abertura | espaçamento limitado | degraus conectados |
| `industrial.wheelbarrow` | Carrinho de mão | P2 | jardim, construção | caçamba, pernas, roda | volume, raio, comprimento | roda pelo chassi | apoios coerentes |
| `industrial.hand-truck` | Carrinho de carga | P2 | duas rodas, plataforma | tubos, base, rodas | altura, plataforma, raio | rodas simétricas | chassi apoiado |
| `industrial.conveyor` | Esteira industrial | P3 | reta, curva, roletes | estrutura, roletes, correia | comprimento, largura, curva | espaçar roletes | snap contínuo |
| `industrial.industrial-pump` | Bomba industrial visual | P2 | centrífuga, vertical | carcaça, motor, flanges | diâmetro, altura, orientação | flanges por perfil | sockets coaxiais |
| `industrial.pipe-module` | Tubo modular | P2 | reto, curva, T | sweep, flanges, suportes | diâmetro, comprimento, ângulo | raio mínimo de curva | extremidades compatíveis |
| `industrial.valve` | Válvula visual | P2 | registro, esfera | corpo, flanges, manopla | diâmetro, pose, volante | pose limitada | flanges alinhadas |
| `industrial.tank` | Tanque industrial | P2 | vertical, horizontal | perfil, tampas, pés, bocais | raio, comprimento, bocais | bocais por zonas | apoios e bocais |
| `industrial.air-compressor` | Compressor visual | P2 | portátil, oficina | tanque, motor, rodas | volume, tamanho, rodas | motor pela plataforma | apoios |
| `industrial.generator` | Gerador de energia visual | P2 | portátil, industrial | carcaça, estrutura, painel | dimensões, base, painel | ventilação por face | peças contidas |
| `industrial.machine-cabinet` | Máquina industrial fictícia | P3 | CNC visual, prensa visual | carcaça, portas, mesa | vão, curso, tipo | módulos simbólicos | reservas visuais |
| `industrial.warehouse-rack` | Rack de armazém | P2 | paletes, carga leve | montantes, vigas, travessas | vãos, níveis, profundidade | níveis por carga visual | stack e apoio |
