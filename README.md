# PropCraft Studio

Estúdio web para gerar props 3D procedurais, modulares, determinísticos e exportáveis, complementando [PolyCraft](https://github.com/raillen/polycraft) (edifícios) e [FloraGen](https://github.com/raillen/flora-gen) (vegetação).

## Estado atual (P0 + Refatoração Arquitetural V2 + Ondas P1 concluídas até 38 famílias)

- **Implementado e validado**:
  - Fundação técnica: Vite 6 + TypeScript estrito (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) + Three.js + Tailwind CSS v4.
  - **Arquitetura Ortogonal V2 (`RECIPE_SCHEMA_VERSION = 2`)** com separação das **7 dimensões**: Família (38 implementadas em 6 categorias ativas), Arquétipo Estrutural, **Estilo de Design** (`neutral` + 34 estilos canônicos no catálogo: **3 implementados** — `neutral`, `atompunk` e `steampunk` — e 32 registrados como `planned`), Componentes Reutilizáveis (7 contratos agnósticos de material), Overrides de Material (precedência explícita do usuário), **Estado de Conservação** (`factory-new`, `used`, `worn`, `corroded` implementados + 6 planejados) e **Estilo Artístico / Representação** (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`, `retro-ps1` implementados + 3 planejados) + LOD.
  - Migração determinística V1→V2 (`retro-futurist` → `atompunk`, `steampunk` → `steampunk`, estilos puramente artísticos → `neutral`), composição dinâmica de schema efetivo (`composeEffectiveSchema` + ordenação topológica) e troca transacional de design (`recipe.switchDesign`) com memória de sessão.
  - Motores geométricos reutilizáveis: **Panel Engine**, **Bevel Engine**, **Revolution Engine**, **Sweep Engine**, **Loft Engine** e **Assembly Engine**.
  - **38 famílias completas** (**408 presets oficiais**, LOD0–2; Ondas 1 a 7 de revisão geométrica e modular concluídas integralmente em 32/32 famílias — `furniture.cabinet`, `street.park-bench`, `street.street-bin`, `street.street-light`, `appliances.refrigerator`, `appliances.stove`, `electronics.monitor`, `lighting-decor.desk-lamp`, `furniture.sofa`, `furniture.bed`, `furniture.desk`, `lighting-decor.floor-lamp`, `furniture.stool`, `furniture.armchair`, `furniture.nightstand`, `furniture.dresser`, `furniture.ottoman`, `furniture.counter`, `furniture.wardrobe-rack`, `electronics.television`, `electronics.laptop`, `electronics.desktop-computer`, `electronics.radio`, `electronics.speaker`, `electronics.keyboard`, `electronics.mouse`, `electronics.smartphone`, `electronics.tablet`, `electronics.router`, `electronics.game-console`, `electronics.remote-control` e `appliances.microwave`): `furniture.table`, `containers.barrel`, `furniture.chair`, `containers.crate`, `containers.bottle`, `furniture.shelf`, `furniture.cabinet`, `street.park-bench`, `street.street-bin`, `street.street-light`, `appliances.refrigerator`, `electronics.monitor`, `furniture.sofa`, `lighting-decor.desk-lamp`, `appliances.stove`, `furniture.bed`, `furniture.desk`, `lighting-decor.floor-lamp`, `furniture.stool`, `furniture.armchair`, `furniture.nightstand`, `furniture.dresser`, `furniture.ottoman`, `furniture.counter`, `furniture.wardrobe-rack`, `electronics.television`, `electronics.laptop`, `electronics.desktop-computer`, `electronics.radio`, `electronics.keyboard`, `electronics.mouse`, `electronics.speaker`, `electronics.smartphone`, `electronics.tablet`, `electronics.router`, `electronics.game-console`, `electronics.remote-control` e `appliances.microwave`.
  - Biblioteca procedural compartilhada de **20 materiais PBR** com atualização incremental in-place para edições somente-material, texturas `CanvasTexture` em memória, quantização PS1 RGB555 e descarte de GPU — desacoplada de condicionais de design.
  - Registro central de **39 comandos headless** (`src/core/agent-api.ts` + `src/agent/commands.ts`, incluindo `design.*`, `archetype.list`, `component.*`, `recipe.switchDesign`, `recipe.resolve`, `recipe.migrate` e `session.resetParameters` por escopo) e adaptador stdio fino (`scripts/mcp-bridge.ts`).
  - Exportação real validada: **GLB 2.0** (escritor binário headless + round-trip), **OBJ + MTL**, **JSON versionado V2** (receitas e presets salvos do usuário com suporte a migração V1) e **HTML autônomo** (WebGL interativo zero-CDN).
  - Workflow estático de GitHub Pages em `.github/workflows/ci-pages.yml` (`base: './'`).
- **Próximas etapas**:
  - Avançar para as próximas famílias P1 enfileiradas no catálogo (`appliances.washing-machine`, `appliances.toaster`, `appliances.blender`), estilos artísticos adicionais (`realistic-low-poly`, `hand-painted`, `toon-fantasy`) e estados de conservação planejados.
  - Implementar progressivamente os estilos de design priorizados (`P1` do catálogo de 34 designs, ex.: `cyberpunk`, `solarpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `art-deco`, `industrial`, `medieval`) sobre o contrato V2 de arquétipos e componentes reutilizáveis.

## Comandos

```bash
npm install          # Instala dependências
npm run dev          # Inicia servidor de desenvolvimento em http://localhost:3000
npm test             # Executa suíte automatizada (251 testes em 48 suítes)
npm run typecheck    # Valida TypeScript estrito (tsc --noEmit)
npm run build        # Compila bundle estático de produção em dist/
npm run preview      # Pré-visualiza dist/ localmente
npm run agent:bridge # Inicia bridge NDJSON via stdio conectado ao CommandRegistry
```

## Documentação

- [AGENTS.md](AGENTS.md): constituição de engenharia e fluxo de trabalho.
- [ROADMAP.md](ROADMAP.md): estado verificado e critérios de entrega.
- [CHANGELOG.md](CHANGELOG.md): histórico factual de mudanças entregues.
- [docs/](docs/README.md): três níveis de documentação, catálogo, arquitetura e clean code.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): fronteiras de camadas e direção de dependências.
