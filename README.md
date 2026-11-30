# PropCraft Studio

Estúdio web para gerar props 3D procedurais, modulares, determinísticos e exportáveis, complementando [PolyCraft](https://github.com/raillen/polycraft) (edifícios) e [FloraGen](https://github.com/raillen/flora-gen) (vegetação).

## Estado atual (Fase 01)

- **Implementado e validado**:
  - Fundação técnica: Vite 6 + TypeScript estrito (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) + Three.js + Tailwind CSS v4.
  - Quatro motores geométricos reutilizáveis: **Panel Engine**, **Bevel Engine**, **Revolution Engine** e **Assembly Engine**.
  - Duas famílias procedurais completas: **`furniture.table`** (5 formatos de tampo, 3 estruturas de base, 6 presets, LOD0–2) e **`containers.barrel`** (3 variantes, 3 curvas de perfil, aduelas 3D, aros contornados, cavidade interna real, 6 presets, LOD0–2).
  - Estilos artísticos oficiais: 3 implementados (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`) e 4 declarados como planejados (`realistic-low-poly`, `hand-painted`, `toon-fantasy`, `retro-ps1`).
  - Biblioteca procedural compartilhada de 10 materiais PBR com geração de texturas CanvasTexture em memória e descarte de GPU.
  - Registro central de 23 comandos headless (`src/core/agent-api.ts` + `src/agent/commands.ts`) e adaptador stdio fino (`scripts/mcp-bridge.ts`).
  - Exportação real validada: **GLB 2.0** (escritor binário headless + round-trip), **OBJ + MTL**, **JSON versionado** (com importação transacional) e **HTML autônomo** (WebGL interativo zero-CDN).
  - Workflow estático de GitHub Pages em `.github/workflows/ci-pages.yml` (`base: './'`).
- **Planejado (próximas fatias)**:
  - Famílias adicionais do catálogo (Chair, Crate, Bottle, Monitor e demais categorias P0–P3).
  - Estilos planejados (`realistic-low-poly`, `hand-painted`, `toon-fantasy`, `retro-ps1`).

## Comandos

```bash
npm install          # Instala dependências
npm run dev          # Inicia servidor de desenvolvimento em http://localhost:3000
npm test             # Executa suíte automatizada (arquitetura, fundação, mesa, barril, exportação e bridge)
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
