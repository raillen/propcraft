# Auditoria dos três estúdios

Consulta em 30/11/2026. Análise de checkouts Git somente para leitura. As demonstrações publicadas em raillen.com retornaram 403 no túnel de rede deste ambiente. As observações da interface vêm de código, markup e documentação dos projetos. Nenhum teste dos irmãos foi executado.

| Repositório | Revisão consultada | Escopo observado |
|---|---|---|
| PolyCraft | [739163a](https://github.com/raillen/polycraft/tree/739163ad0b2c7c84680de2ea03d9a0bc04f50884) | Arquitetura de edifícios e adaptadores locais de comandos |
| FloraGen | [d3fbaed](https://github.com/raillen/flora-gen/tree/d3fbaed9d783c56a48e49c01baf1c0f5cd658b54) | Laboratórios de árvores e arbustos, exportação e receitas legadas |
| PropCraft | [5dc6e21](https://github.com/raillen/propcraft/tree/5dc6e215acb2a45ff48d53b0b4d9b6aba232879f) | 35 Markdown, 12 categorias, 222 entradas e 12 fichas P0 |

## Evidências e implicações

| Tema | PolyCraft | FloraGen | Implicação no PropCraft |
|---|---|---|---|
| Governança | README e AGENTS orientam workflow. Roadmap separa imóveis de props. Changelog alpha.12 registra bridge/MCP | README distingue produto botânico do diretório histórico de edifícios. Roadmap separa estabilização de experimentos | Preservar três níveis e estado no roadmap. Código histórico dos irmãos serve de referência |
| Fronteiras | `docs/arquitetura-camadas.md`, `src/building/generate.ts`, `src/families/`, `tests/architecture.test.ts` | `src/core/geometry/`, `src/generators/vegetation/`, `tests/core-architecture.test.ts`. O helper `sweep.ts` de vegetação usa tipos Three.js | Compor famílias em torno de buffers próprios. Adaptar Three.js na borda e testar imports |
| Receitas, controles e presets | `src/model/recipe-document.ts` distingue receita e projeto. `src/model/{presets,randomize}.ts` e `src/ui/parameter-availability.ts` separam preocupações | `src/model/assets/{contract,compatibility}.ts`, `tests/legacy-recipe-matrix.test.ts` e controles de estilo por versão | Validar antes de trocar cena. Fixar versões de schema, gerador e PRNG separadamente |
| Seed | `src/core/seed.ts`, `src/model/seed-history.ts`, `tests/seed.test.ts` | `src/model/assets/seed.ts` usa FNV-1a UTF-16 e Mulberry32. Derivação JSON de par seed/componente | Adotar equivalência do fluxo base com vetores. Namespaces PropCraft têm contrato próprio |
| Montagem e medidas | `src/building/{piece-motion,diagnostics}.ts` e testes de shutters, apoios e diagnóstico | `src/core/geometry/mesh.ts` separa buffers e construção. Métricas e LOD variam por versão botânica | Sockets, apoios e poses em dados puros. Métricas derivadas separadas da malha e da viewport |
| Estilo, shaders e viewport | `src/rendering/{realistic-material,triplanar-material}.ts`, `docs/shaders.md` e `src/ui/diagnostic-inspector.ts` | `src/rendering/vegetation/vegetation-style-material.ts`, `src/rendering/stage.ts`, `src/ui/vegetation/{tree-lab,shrub-lab}.ts`. Changelog descreve drawer, controles numéricos e recuperação WebGL | Projetar HUD compacto e drawer por adaptação. Separar material lógico, texturas exportáveis e efeitos de viewport |
| Exportação | `src/export/{studio-export,compact-geometry,glb}.ts` e `scripts/verify-glb-roundtrip.ts` | `src/export/{asset-glb,asset-obj,presentation-document}.ts` e `tests/asset-glb.test.ts`. Changelog relata conversão de textura para GLTFExporter r128 | Testar round-trip com ferramenta independente e round-trip de receita separado da malha |
| Comandos | `src/core/agent-api.ts`, `src/agent/protocol.ts`, `scripts/agent-{bridge,mcp}.ts` e testes correspondentes | `package.json` e árvore consultada centram os laboratórios e testes de contrato. Sem adaptadores equivalentes identificados | Compartilhar handlers. Os adaptadores são inspiração, inclusive para identificar lacunas de schema executável, limites de corpo e bind explícito |
| Performance e CI | `docs/performance-baseline.md`, `scripts/measure-performance.ts`, `.github/workflows/pages.yml` | `tests/core-architecture.test.ts`, `.github/workflows/pages.yml`, testes GLB/legado | Medir no aparelho-alvo. Ambos usam npm ci, testes e build. Números e versões dos irmãos são referências de investigação |

## PropCraft antes da revisão

- A fundação misturava interfaces, decisões artísticas, orçamento, motor e teste. Cada assunto ganhou proprietário e a fundação virou a rota de consulta.
- As 12 fichas repetiam regras de seed, unidades, gate e transação. Os critérios específicos permanecem em L3. A regra comum passou à definição de pronto.
- A proposta artística mantinha estilos fora da seleção de sete e chamava o estilo realista de PBR Studio. O registro artístico resolve a nomenclatura.
- Cavidade, pose, UV e montagem apareciam como instruções sem contrato comum. Os casos de garrafa, lixeira, gaveta e apoio de mesa passam a apontar para motores, tolerância e diagnósticos.
- IDs foram mantidos. Entradas afins, como frasco alquímico/garrafa, caixa sci-fi/caixa e arquivo/armário, são tratadas como relações de implementação. Vide [matriz](../props/DEPENDENCIES.md).
- Opções L2 como altura, passo e curso são rótulos de catálogo. O schema obriga unidade e significado antes de publicar L3. Os valores L3 existentes são propostas. A ficha de estante identifica a regra do último nível na altura útil e a mesa define o comprimento útil de travessa.
- O diagrama anterior passava por agentes e renderização sem explicitar o ponto de composição. O novo [mapa](../ARCHITECTURE.md) resolve a dependência de handlers e exportadores e propõe teste de arestas inversas.
- `src/`, `tests/`, workflow e package manifest citados na etapa inicial eram caminhos alvo. O [roadmap](../../ROADMAP.md) identifica esses itens como pendentes.

Esta auditoria é técnica e amostral nos arquivos de código dos irmãos. As 12 categorias e 12 fichas do PropCraft foram cruzadas com a distribuição de IDs. Consultas, licenças e referências externas têm registros próprios em [pesquisa](README.md).
