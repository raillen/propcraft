# L2 | Eletrônicos e informática

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

20 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `electronics.monitor` | Monitor | P0 | CRT, LCD, ultrawide | carcaça, moldura, tela, pedestal | diagonal, proporção, curvatura, base | aspecto define dimensões; bezel limitado | tela encaixada |
| `electronics.television` | Televisor | P1 | CRT, plana, parede | carcaça, tela, suporte | diagonal, moldura, espessura | tipo condiciona profundidade | pés ou socket de parede |
| `electronics.desktop-computer` | Gabinete PC | P1 | torre, mini, retrô | chassi, painéis, fans, portas | formato, altura, ventilação, vidro | fans em zonas válidas | componentes contidos |
| `electronics.laptop` | Notebook | P1 | compacto, gamer, retrô | base, teclado, tela, dobradiça | diagonal, ângulo, layout | ângulo limitado | tela gira sem clipping |
| `electronics.keyboard` | Teclado | P1 | compacto, completo, mecânico | base, teclas, cabo | layout, espaçamento, altura | paleta por grupo de teclas | teclas sem sobreposição |
| `electronics.mouse` | Mouse | P1 | ergonômico, retrô | casco loft, botões, roda | largura, curvatura, botões | simetria conforme mão | base plana |
| `electronics.smartphone` | Celular | P1 | moderno, antigo, dobrável | corpo, tela, câmeras, botões | aspecto, cantos, câmeras | câmeras restritas ao módulo | tela sem z-fighting |
| `electronics.tablet` | Tablet | P1 | compacto, grande | corpo, tela, câmera | diagonal, bezel, espessura | proporções coerentes | tela contida |
| `electronics.speaker` | Caixa de som | P1 | portátil, torre, estante | gabinete, cones, grade | altura, drivers, grade | drivers limitados pela frente | cones não cruzam bordas |
| `electronics.headphones` | Fone | P2 | over-ear, headset | arco sweep, conchas, almofadas | raio, abertura, microfone | espelhamento controlado | conchas conectadas |
| `electronics.router` | Roteador | P1 | doméstico, rack, mesh | carcaça, antenas, portas | antenas, orientação, tamanho | espaço entre antenas | antenas encaixadas |
| `electronics.printer` | Impressora | P2 | laser, jato, multifunção | carcaça, bandejas, scanner | largura, bandejas, pose | largura vinculada ao papel | bandejas livres |
| `electronics.camera` | Câmera | P2 | compacta, DSLR, analógica | corpo, lente radial, visor | lente, grip, botões | lente por tipo de corpo | lente coaxial |
| `electronics.tripod` | Tripé | P2 | mesa, foto, vídeo | cabeça, pernas, juntas | altura, abertura, seções | pernas simétricas | três pés em contato |
| `electronics.game-console` | Console | P1 | portátil, mesa, retrô | carcaça, botões, fendas | formato, ventilação, mídia | variação de era fictícia | fendas contidas |
| `electronics.game-controller` | Controle | P2 | gamepad, arcade | casco, sticks, botões | layout, grip, cabo | posições por layout | botões na superfície |
| `electronics.remote-control` | Controle remoto | P1 | TV, ar, mídia | carcaça, teclas, emissor | linhas, largura, cor | teclas por zona | teclas contidas |
| `electronics.radio` | Rádio | P1 | portátil, vintage | caixa, dial, grade, antena | alto-falante, dial, alça | era e acabamento correlatos | face frontal coerente |
| `electronics.server-rack` | Rack servidor | P3 | aberto, gabinete | montantes, bandejas, módulos | unidades, ocupação, profundidade | ocupação sem sobreposição | módulos encaixados |
| `electronics.security-camera` | Câmera de segurança | P2 | bullet, dome, PTZ | casco, lente, base, junta | tipo, rotação, inclinação | pose limitada | socket de parede/teto |
