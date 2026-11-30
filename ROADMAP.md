# Roadmap | PropCraft

A fundação é documental. Aplicação, builders, CI e testes de execução ficam nas etapas pendentes. Os checkboxes de código exigem evidência. [Atlas](docs/ATLAS.md) · [Catálogo](docs/props/README.md) · [Decisões](docs/decisions/README.md) · [Gate](docs/quality/DEFINITION_OF_DONE.md)

## F0 — Fundação e primeira fatia

- [x] Estabelecer catálogo, escopo, arquitetura, contratos, auditoria, revisão P0, estilos, orçamento, exportação e skills na documentação.
- [ ] F0.1 · Scaffold com Vite, TypeScript estrito e Three.js. Provar versões compatíveis, lockfile e CI. Entrada: decisões do domínio e seleção de runtime. Saída: build com typecheck, teste real de fronteira e smoke do ambiente.
- [ ] F0.2 · Implementar contrato, diagnósticos, schema, PRNG e registro suficientes para a mesa. Entrada: F0.1. Saída: receita default e inválida, vetores do PRNG, validação de versão e comandos headless com testes.
- [ ] F0.3 · Gerar mesa retangular com [Panel](docs/engines/panel.md), [Bevel](docs/engines/bevel.md) simples e [Assembly](docs/engines/assembly.md). Completar caminho registro → viewport → inspetor → undo/redo → GLB e JSON. Entrada: F0.2. Saída: geração e inspeção headless, edição pelo mesmo comando, último resultado válido preservado e reimportação verificada.
- [ ] F0.4 · Completar mesa P0 com os três presets, LODs, OBJ/HTML conforme capacidade, miniaturas e baseline. Entrada: F0.3. Saída: aceite da [ficha](docs/props/specs/table.md), WebGL, teclado/toque, slots e desempenho medido. Publicação só após gates.

Riscos de F0: escolher triangulador sem fixtures e usar Three.js no gerador para contornar conversão. Bloqueios: ausência de lockfile, import circular ou round-trip que altera escala/contato. Evidência: logs de CI, recipe fixture, artefatos e quatro vistas.

## P0 — Geradores essenciais

Entrada: mesa concluída e gate repetível. Ordem técnica:

1. Caixa, estante → painéis com cavidade, repetição, fechos e apoios.
2. Barril, garrafa → perfis radiais, interior, tampas e UV.
3. Banco de praça, cadeira, poste de iluminação → ripas, sweep, assento e cabeçotes.
4. Monitor → perfil, suportes, aparência e telas.
5. Armário, geladeira, lixeira urbana → poses, cavidades, reservas e inspeção de movimento.

- [ ] Entregar as 12 famílias incluindo mesa, com três presets válidos por família, validação estrutural e artística e exportação. As variantes incompatíveis retornam diagnóstico.
- [ ] Verificar, por família, vistas, seals/aberturas, cinco seeds, locks, três LODs, comandos e round-trip. Distinguir suporte de visualização e possibilidade de encaixe.

Riscos: construir todos os motores antes de ter fixtures e duplicar pose ou socket. Bloqueio: módulo, encaixe ou suporte sem contrato. Saída: [12 fichas](docs/props/specs/README.md) com evidências e implementação verificável. A ordem pode ser ajustada quando uma dependência for provada pela matriz.

## P1 — Expansão universal

- [ ] Coleções de mobiliário, utilidades, eletrônicos, luminárias, recipientes e rua com materiais e presets reutilizados.
- Entrada: P0, matriz auditada e pelo menos um caso de reúso por motor em expansão. Entrega: fatias compatíveis de interior, escritório e rua com catálogo, miniaturas e comandos.
- Risco: criar gerador por variante de perfil. Bloqueio: falta de L3 com unidade, fixture e limite. Saída: kits de demonstração verificáveis e pelo menos duas famílias usando cada primitiva compartilhada adicionada.

## P2 — Especialização

- [ ] Categoria de equipamentos, indústria, comércio, uso rural e temáticos com detalhes de materiais, deformação, tecido e UV conforme requisitos.
- Entrada: P1 com baseline e política de perdas. Entrega: instancing ou bake quando medidos, variantes de material e fixtures de importação por consumidor.
- Risco: custo de textura e contagem. Bloqueio: formato ou motor não provado no destino. Saída: propriedades de encaixe e export verificadas com revisão artística e orçamento.

## P3 — Composição e mecanismos

- [ ] Kits, reservas de movimento, layouts limitados, interoperabilidade e adaptadores bridge/MCP.
- Entrada: contratos de troca, sessão e pose verificáveis em P0–P2. Entrega: smoke dos adaptadores, composição entre estúdios, lote limitado e migrações.
- Risco: acoplamento de runtimes e crescimento para cidade ou ecossistema. Bloqueio: ausência de controle de sessão, eixo, compatibilidade ou cancelamento. Saída: fixtures de composição e paridade dos adaptadores, com diagnósticos consistentes.

## P4 — Consolidação

- [ ] Performance e regressão visual, acessibilidade, estabilidade, documentação de uso e preparação de releases.
- Entrada: compatibilidade e orçamentos mensurados. Entrega: matriz de aparelhos/consumidores, releases semânticas e política de depreciação e migração.
- Risco: aprovar apenas visualmente ou prometer suporte sem teste. Bloqueio: regressões reprodutíveis, contrato instável ou gate incompleto. Saída: CI aprovado, limitações publicadas e aceite artístico rastreável.

Separe uma fatia por PR durante a implementação. Para cada próximo corte registre objetivo, dependências, fixture de falha, evidência prevista e rollback. Identificadores públicos e contratos publicados só mudam com declaração e migração.
