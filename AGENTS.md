# PropCraft Studio

## Antes de implementar

1. Leia [README](README.md), [atlas](docs/ATLAS.md), [ROADMAP](ROADMAP.md) e as entradas pertinentes de [CHANGELOG](CHANGELOG.md).
2. Leia [arquitetura](docs/ARCHITECTURE.md), [clean code obrigatório](docs/CLEAN_CODE.md), [fundação](docs/props/FOUNDATION.md) e a ficha da família no [catálogo](docs/props/README.md).
3. Consulte skills pertinentes em .agents/skills/ quando instaladas. Confira código e testes antes de alterar contratos. Não invente capacidades entregues.

Decisões locais e reversíveis podem prosseguir; consulte o mantenedor para mudanças incompatíveis, risco de dados ou escopo estrutural. Preserve receitas válidas e registre divergências.

## Normas obrigatórias

- TypeScript estrito, noUncheckedIndexedAccess, strictNullChecks; entradas externas como unknown com estreitamento e validação na borda. Sem any, @ts-ignore ou coerção para ocultar erro.
- Nomes completos e descritivos em inglês, ações com verbos, arquivos kebab-case. Uma responsabilidade por função, retornos antecipados, mesma escala de abstração. Comente razões e invariantes, não o óbvio.
- Dados declarativos e tipados para parâmetros, presets e catálogos; estado e efeitos nas bordas. Reutilize core antes de duplicar matemática, perfis, painéis, conectores e PRNG.
- Geração determinística e headless: sem DOM, relógio, Math.random, GPU ou dependência da UI no gerador; sub-seeds estáveis por componente. Não dependa da ordem de sorteio de componentes opcionais.
- Preserve a direção das dependências. Não copie módulos de edifícios ou vegetação sem necessidade. Não instale dependências sem justificar custo/licença. Leia os termos de licença dos projetos de origem antes de transportar código.
- Toda opção deve ter limites, unidade, default, visibilidade, política de randomização e validação semântica. Toda família deve ter pivô, bounds, materiais, conectores/apoios aplicáveis, diagnósticos e teste de exportação.
- Não considere uma prop pronta por screenshot: valide silhueta, encaixes, geometria, acessibilidade dos controles, determinismo, performance e round-trip.
- Consulte [CLEAN_CODE](docs/CLEAN_CODE.md) para regras verificáveis e critérios de exceção.

## API para LLMs (obrigatório desde P0)

Cada opção, função, funcionalidade e menu deve nascer como comando tipado no registro central de src/core/agent-api.ts (ou registro de família composto pelo central). Schemas de entrada, resultados e diagnósticos estruturados são obrigatórios. UI é cliente do registro, sem controle exclusivo de clique. Inspeção de bounds, apoios, sockets, colisões, raycast e métricas deve funcionar sem screenshot; cada comando exige teste headless de sucesso e erro. Bridge HTTP/SSE local e MCP stdio serão adaptadores finos, sem reimplementar lógica. Não exponha comandos de shell arbitrários ou acesso irrestrito ao filesystem.

## Skills e governança

Consulte as skills locais conforme a tarefa.

| Tarefa | Skills |
|---|---|
| Contratos, revisão e refatoração | [clean-code](.agents/skills/clean-code/SKILL.md), [architecture-quality](.agents/skills/architecture-quality/SKILL.md), [lang-typescript](.agents/skills/lang-typescript/SKILL.md), [refactoring](.agents/skills/refactoring/SKILL.md) |
| Geometria, módulos e seed | [procedural-geometry](.agents/skills/procedural-geometry/SKILL.md), [modular-assembly](.agents/skills/modular-assembly/SKILL.md), [deterministic-randomization](.agents/skills/deterministic-randomization/SKILL.md) |
| Interface | [lang-css](.agents/skills/lang-css/SKILL.md), [accessibility](.agents/skills/accessibility/SKILL.md), [redesign-ui](.agents/skills/redesign-ui/SKILL.md) |
| Material, exportação e aceite | [material-authoring](.agents/skills/material-authoring/SKILL.md), [asset-export](.agents/skills/asset-export/SKILL.md), [asset-quality](.agents/skills/asset-quality/SKILL.md), [testing-quality](.agents/skills/testing-quality/SKILL.md) |
| Documentação e instruções | [docs-governance](.agents/skills/docs-governance/SKILL.md), [living-docs-governance](.agents/skills/living-docs-governance/SKILL.md), [generate-agents-md](.agents/skills/generate-agents-md/SKILL.md), [nd-explain](.agents/skills/nd-explain/SKILL.md) |

README = mapa e comandos; ROADMAP = estado e aceite; CHANGELOG = histórico factual; AGENTS = constituição; docs = especificações. Não replique status em fichas. Atualize documentos afetados no mesmo trabalho, confira links e registre evidências. Use linguagem direta, instruções acionáveis e unidades explícitas.

## Verificação

Na etapa documental, valide links, IDs, unidades, total do catálogo, tipos propostos e Mermaid. Quando o scaffold existir, execute npm test e npm run build; para motor 3D e UI, também teste fluxo em navegador WebGL, uma sessão gráfica por vez. Execute gates de arquitetura, catálogo, contratos e orçamento. Registre comandos, resultados e limitações; nunca declare testes não executados como aprovados.

## Referências de origem

- [PolyCraft AGENTS](https://github.com/raillen/polycraft/blob/main/AGENTS.md): comandos para LLMs, TypeScript e verificação.
- [FloraGen AGENTS](https://github.com/raillen/flora-gen/blob/main/AGENTS.md): governança, reuso de core e fronteiras.
