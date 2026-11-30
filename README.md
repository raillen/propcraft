# PropCraft Studio

Estúdio web planejado para gerar props 3D procedurais, modulares e reproduzíveis: mobiliário, eletrônicos, utilidades, objetos urbanos, indústria e kits temáticos. Complementa [PolyCraft](https://github.com/raillen/polycraft) (edifícios) e [FloraGen](https://github.com/raillen/flora-gen) (vegetação). Não há aplicação implementada nesta etapa.

## Documentação

- [AGENTS.md](AGENTS.md): constituição de engenharia e fluxo de trabalho.
- [ROADMAP.md](ROADMAP.md): estado e critérios de entrega.
- [CHANGELOG.md](CHANGELOG.md): histórico de mudanças entregues.
- [docs/](docs/README.md): três níveis de documentação, catálogo, arquitetura e clean code.

## Stack planejada

TypeScript estrito, Vite, Three.js, Node e WebGL, alinhados aos projetos irmãos. A versão das dependências será fixada após a prova de compatibilidade. Comandos previstos (ainda indisponíveis): `npm ci`, `npm run dev`, `npm test`, `npm run build`, `npm run preview`. Exportação prevista: GLB, OBJ, receita JSON e apresentação HTML.

A estrutura proposta e a direção das dependências estão em [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). Não copiar geradores de edifícios ou de vegetação para iniciar o produto; compartilhar contratos e extrair somente primitivas comprovadamente úteis, respeitando a licença de origem.
