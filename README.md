# PropCraft Studio

Estúdio web para gerar props 3D procedurais, modulares, determinísticos e exportáveis, complementando [PolyCraft](https://github.com/raillen/polycraft) (edifícios) e [FloraGen](https://github.com/raillen/flora-gen) (vegetação).

## Estado atual (P0 concluída)

- **Implementado e validado**:
  - Fundação técnica: Vite 6 + TypeScript estrito (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) + Three.js + Tailwind CSS v4.
  - Motores geométricos reutilizáveis: **Panel Engine**, **Bevel Engine**, **Revolution Engine**, **Sweep Engine**, **Loft Engine** e **Assembly Engine**.
  - **12 famílias P0 completas** (**132 presets oficiais**, LOD0–2): `furniture.table`, `containers.barrel`, `furniture.chair`, `containers.crate`, `containers.bottle`, `furniture.shelf`, `furniture.cabinet`, `street.park-bench`, `street.street-bin`, `street.street-light`, `appliances.refrigerator` e `electronics.monitor`.
  - Estilos artísticos oficiais: **6 implementados** (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`, `retro-ps1`, `retro-futurist` e `steampunk` — estilo vitoriano em latão, cobre, mogno, ferro fundido, engrenagens, manômetros e válvulas Edison nas 12 famílias P0, com 1 modelo pronto retrofuturista e 1 modelo pronto steampunk por categoria) e 3 estilos adicionais planejados.
  - Biblioteca procedural compartilhada de **20 materiais PBR** com geração de texturas `CanvasTexture` em memória, quantização PS1 RGB555 e descarte de GPU.
  - Registro central de **29 comandos headless** (`src/core/agent-api.ts` + `src/agent/commands.ts`) e adaptador stdio fino (`scripts/mcp-bridge.ts`).
  - Exportação real validada: **GLB 2.0** (escritor binário headless + round-trip), **OBJ + MTL**, **JSON versionado** (receitas e presets salvos do usuário) e **HTML autônomo** (WebGL interativo zero-CDN).
  - Workflow estático de GitHub Pages em `.github/workflows/ci-pages.yml` (`base: './'`).
- **Próximas etapas (antes da P1)**:
  - **Novos estilos artísticos universais**: dar sequência aos demais estilos planejados para todas as 12 famílias P0 existentes (estendendo cada estilo aprovado — incluindo `retro-futurist` e `steampunk` — como requisito base para todas as novas famílias P1–P3).
  - Após a consolidação dos novos estilos, avançar para as famílias P1–P3 do catálogo (`furniture.sofa`, `lighting-decor.desk-lamp`, `appliances.stove` e demais categorias).

## Comandos

```bash
npm install          # Instala dependências
npm run dev          # Inicia servidor de desenvolvimento em http://localhost:3000
npm test             # Executa suíte automatizada (102 testes em 21 suítes)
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
