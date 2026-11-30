# L2 | Comércio e escritório

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

16 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `commerce.shopping-cart` | Carrinho de compras | P2 | mercado, compacto | cesto, chassi, rodas, alça | volume, grade, rodas | grade pela área útil | rodas no chão |
| `commerce.checkout` | Caixa de loja | P2 | balcão, esteira | balcão, terminal, scanner | largura, tipo, orientação | reserva de operação | partes sem colisão |
| `commerce.cash-register` | Registradora | P1 | digital, antiga | base, gaveta, teclas | layout, altura, abertura | teclas por grupo | gaveta livre |
| `commerce.vending-machine` | Máquina de venda | P2 | bebidas, snacks | carcaça, vitrine, canais | linhas, colunas, tipo | produto em células | slots livres |
| `commerce.atm` | Terminal bancário fictício | P2 | parede, pedestal | carcaça, tela, teclas | altura, forma, suporte | layout genérico | controles contidos |
| `commerce.display-rack` | Expositor | P1 | gôndola, ilha | montantes, prateleiras, ganchos | níveis, vãos, largura | espaçamento por uso | suportes registrados |
| `commerce.clothing-rack` | Expositor de roupas | P1 | circular, dupla barra | base, coluna, barras | diâmetro, altura, cabides | espaçar cabides | barra sustentada |
| `commerce.mannequin` | Manequim | P2 | busto, corpo simplificado | loft, juntas, base | altura, pose, proporções | pose limitada | base estável |
| `commerce.shop-sign` | Letreiro | P1 | placa, neon visual | painel, texto, fixadores | largura, fonte, emissão | texto na área útil | legível; âncora |
| `commerce.queue-stanchion` | Organizador de fila | P1 | fita, corda | postes, base, faixa | altura, vão, material | vão limitado | snap linear |
| `commerce.whiteboard` | Quadro branco | P1 | parede, móvel | painel, moldura, bandeja | largura, altura, suporte | bandeja pela largura | painel plano |
| `commerce.filing-cabinet` | Arquivo | P1 | gavetas, fichário | carcaça, gavetas, guias | níveis, largura, curso | dividir frente | gavetas livres |
| `commerce.office-partition` | Divisória | P2 | tecido, vidro | painéis, pés, conectores | altura, largura, material | compor segmentos | snap linear/canto |
| `commerce.podium` | Púlpito | P1 | aula, evento | base, coluna, tampo | altura, largura, inclinação | perfil por tema | tampo apoiado |
| `commerce.projector` | Projetor | P2 | mesa, teto | casco, lente, grelhas | largura, lente, suporte | lente no painel | socket correto |
| `commerce.water-cooler` | Filtro de escritório | P2 | mesa, pedestal | carcaça, bicos, recipiente | altura, bicos, reservatório | bicos por tipo | bicos sobre bandeja |
