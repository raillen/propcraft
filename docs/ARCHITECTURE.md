# Arquitetura de pastas e dependências

**Proposta de scaffold.** A árvore abaixo representa o código futuro. Consulte a [auditoria](research/PROJECT_AUDIT.md), o [atlas](ATLAS.md) e as [decisões](decisions/README.md).

```text
propcraft/
  AGENTS.md
  README.md
  ROADMAP.md
  CHANGELOG.md
  docs/
    README.md
    ARCHITECTURE.md
    CLEAN_CODE.md
    props/
      README.md
      FOUNDATION.md
      categories/
      specs/
  .agents/skills/           # instalar somente skills pertinentes
  .github/workflows/        # CI + Pages
  public/
  scripts/                  # bridge, MCP, benchmarks, round-trip
  src/
    adapters/               # conversão compartilhada de buffers, sem viewport
    main.ts                 # composition root, wiring e bootstrap
    app-version.ts
    styles.css
    model/
      assets/
        contract.ts         # Recipe, Metadata, Connector, LOD
        seed.ts
        validation.ts
        compatibility.ts
      families/
        furniture/
          table.ts          # tipos, schema, defaults, constraints
        electronics/
      catalog.ts            # metadados declarativos
      presets.ts
      settings.ts
      studio.ts
    core/
      geometry/             # vetores, curvas, mesh, perfis puros
      random/               # helpers de amostragem sem dependências
      agent-api.ts          # contratos/registry injetável, sem UI ou geradores
      diagnostics.ts
    generators/
      shared/
        panel.ts
        revolution.ts
        sweep.ts
        assembly.ts
      furniture/
        table/
          generate.ts
          supports.ts       # extrair quando responsabilidade exigir
      electronics/
      registry.ts           # composição explícita de famílias
    rendering/
      materials/
      viewport/
      resources/            # ownership de objetos e recursos GPU
    export/
      asset-glb.ts
      asset-obj.ts
      serialize.ts
      asset-presentation.ts
      download.ts
    ui/
      components/
      studio/
      catalog/
      inspectors/
    agent/
      protocol.ts
      commands.ts           # handlers compostos com registry e exportação
    assets/presets/
  tests/                    # padrão *.test.ts na raiz inicialmente
  index.html
  package.json
  package-lock.json
  tsconfig.json
  vite.config.ts
```

Não crie diretórios vazios por antecipação. Use arquivos por responsabilidade; uma pasta por família quando houver mais de um módulo. Categorias de docs e código compartilham identificadores. Nenhum switch global gigante: registro explícito com descritores tipados, schema e função de geração. Carregar módulo sob demanda se houver benefício mensurado.

## Fronteiras

| Camada | Pode importar | Proibido |
|---|---|---|
| model | model | core, Three.js, DOM e demais camadas |
| core | core, model | Three.js, geradores, browser, UI |
| generators | model, core, shared | UI, rendering, export, DOM, GPU |
| adapters | model, core e biblioteca de conversão quando necessária | UI, viewport, export, agent e geradores |
| rendering | model, core, adapters, Three.js | UI, agentes e implementação de geradores |
| export | model, core, adapters e codecs | UI, viewport, agent e implementação de geradores |
| agent | model, core, generators pelo registry, export | UI, DOM e WebGL |
| ui | model, core e portas de comandos/apresentação injetadas | handlers, geradores e exportadores concretos |
| main | todas para composição | lógica de domínio |

O `core/agent-api` possui interfaces, schemas de comando e registro injetável. Composição instancia os handlers de agent e registra no core. Um registry de famílias conhece descritores do model e builders dos generators. Nenhum descritor importa o registry executável. Exportação e renderização recebem MeshData e metadados do model. Quando necessário, os dois usam o mesmo adaptador de buffers sem importar um ao outro.

A UI aciona comandos por interface injetada. A viewport observa snapshot e entrega interações pela interface de apresentação. O ponto de composição injeta implementações de sessão, adaptadores e apresentação. Eventos carregam revisão e recebem dados imutáveis. O dispatcher coordena cancelamento e commit. Descarte o candidato superado e retenha recursos antigos até instalar o snapshot novo. [Diagramas](diagrams/README.md) · [Comandos](systems/AGENT_API.md)

Antes de separar arquivos, liste imports e efeitos de I/O. O gate deverá reprovar ciclos e imports invertidos de registry, export, handlers e render. Inclua imports estáticos, aliases, dinâmicos e reexports. Transportes HTTP/SSE e MCP são bordas da composição e não pertencem a model/core.

## Stack e publicação

Os irmãos usam Node 20.19+ ou 22.12+, TypeScript, Vite, Three.js r128, tsx/node:test e Tailwind. Usar esse baseline como referência, não copiar versões cegamente: verificar compatibilidade e fixar lockfile. npm test, npm run typecheck, npm run build e npm run preview; CI exige test/build, publica dist via Pages com base relativa. Sem CDN obrigatório. Interface inspirada no workspace: canvas dominante, catálogo visual, inspetor lateral/drawer, toolbar de câmera, ações seed/export; teclado e toque. Sem copiar código sem licença.

## Gates propostos

tests/core-architecture.test.ts verifica imports proibidos, inclusive aliases, imports dinâmicos e ciclos; tests/catalog.test.ts valida IDs únicos e schema/defaults; testes por família, contrato, PRNG, round-trip GLB/OBJ/JSON/HTML, comandos e browser. Benchmarks isolam geração de render e export. Não declarar scaffold implementado até existir.
