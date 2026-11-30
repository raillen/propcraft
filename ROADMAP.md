# Roadmap | PropCraft

Estado inicial: planejamento documental. Nenhum gerador, UI, API ou exportador está entregue. Prioridades propostas por reuso, utilidade e complexidade, não por pesquisa de mercado. Sem datas prometidas. Catálogo e especificações: [docs/props](docs/props/README.md).

## F0 — Fundação (bloqueia as demais ondas)

- [x] Definir escopo, catálogo, contratos, arquitetura e regras de engenharia em documentação.
- [ ] Instalar scaffold Vite + TS estrito + Three.js; fixar versões compatíveis, lockfile, scripts e CI.
- [ ] Contratos versionados, validação externa, PRNG com sub-seeds, schema de opções, registry e diagnósticos; testes de arquitetura.
- [ ] Primitivas panel/bevel, revolution, sweep, assembly, suportes e sockets; montar apenas o necessário ao primeiro corte.
- [ ] Workspace responsivo, preview WebGL, câmera, iluminação, catálogo, inspetor, undo/redo e última receita válida.
- [ ] Comandos headless para listar, gerar, alterar, randomizar, inspecionar e exportar; GLB/OBJ/JSON/HTML com round-trip conforme formato.
- [ ] Baseline de tempo, memória, triângulos/draw calls; fixtures de referência e auditoria de licenças; publicar somente dist após testes.
- Saída: mesa padrão reproduzível de ponta a ponta, sem clique obrigatório, sem caminho paralelo de UI e API, receitas inválidas rejeitadas sem destruir cena.

## P0 — Biblioteca essencial (vertical slices)

- [ ] Mesa, cadeira, caixa, barril, garrafa, banco de praça, estante, armário, lixeira urbana, poste de iluminação, monitor, geladeira. Fichas em [L3](docs/props/specs/README.md).
- [ ] Validar módulo por módulo: default + min/max + combinações inválidas + cinco seeds + travas + LOD + exportação + inspeção headless.
- [ ] Aceite: cada família oferece pelo menos três presets coerentes, parâmetros operáveis, miniatura real e comparação de silhueta em quatro vistas; sem geometria inválida e sem interpenetração não declarada.

## P1 — Expansão universal

- [ ] Demais móveis, utensílios, eletrônicos, luminárias, recipientes, sinalização, armazenamento e ferramentas P1 do catálogo.
- [ ] Paletas e materiais compartilhados, peças articuladas, encaixes empilháveis e de parede; randomização por grupos.
- Saída: kits coerentes de interior, escritório e rua; nenhum controle sem comando; reuso comprovado por pelo menos duas famílias.

## P2 — Especialização

- [ ] Cozinha e banheiro detalhados, comércio, oficina, logística, indústria, esporte, lazer, rural e temáticos P2.
- [ ] Geometria de tecido, detalhes repetidos com instancing quando útil, LODs, UVs e material variants; sockets de manutenção e acessórios.
- Saída: exportação validada para motores externos e presets por tema; medir orçamento de cada família.

## P3 — Complexidade e composição

- [ ] Props P3: mecanismos, módulos de playground, quiosques, infraestrutura, máquinas complexas e kits com dependências.
- [ ] Encaixe por transformação, reservas de movimento, colisão ampla/precisa, arranjos seedados, interoperabilidade PolyCraft/FloraGen.
- [ ] Adaptadores MCP/bridge, batch export, migrações de receitas e documentação de integração.
- Saída: conjunto modular de rua e interior com conexões e limites verificáveis, sem transformar PropCraft em gerador de cidades, edifícios ou vegetação.

## P4 — Estabilização e publicação

- [ ] Testes de regressão visual controlada e performance, verificação de dispositivos e acessibilidade, documentação de uso e exemplos reais.
- [ ] Releases semânticos, migrações e catálogo público com estados derivados do registry. Definir critérios de suporte e política de depreciação.
- Saída: release somente com gates verdes, limitações publicadas e aprovação artística.

## Ordem de trabalho

Uma fatia vertical por PR. Não implementar todos os motores antecipadamente. Escrever ficha L3 antes da implementação de cada família que entrar na fila. Atualizar caixas acima somente com evidências (teste, commit, benchmark ou aprovação). Documentar bloqueios aqui, não em cópias do catálogo.
