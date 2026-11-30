# Arquitetura de pastas e dependências

**Proposta de scaffold**, baseada na separação model/core/generators/rendering/ui/export do FloraGen e no registro de comandos do PolyCraft. Não confundir árvore alvo com arquivos existentes.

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
      adapters/             # conversão MeshData para Three.js, recursos GPU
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
| rendering | model, core, saídas generators, Three.js | UI e agentes |
| export | model, core, saídas generators; adaptadores de conversão compartilhados quando necessários | UI, estado de sessão global |
| agent | model, core, generators, export | UI e DOM; comandos não dependem de WebGL |
| ui | model, core, agent, rendering | chamar geração/exportação diretamente para contornar comandos |
| main | todas para composição | lógica de domínio |

Core agent-api contém somente interfaces e registro injetável; handlers em agent evitam dependência circular. MeshData serializável é a fronteira preferencial. FloraGen permite Three.js em geradores para buffers; PropCraft começa mais restritivo: adaptador na borda, exceção documentada para uso headless puro de Three.js somente se necessária e testada. Nenhum gerador pode acessar scene ou renderer global. Rendering e export podem consumir o mesmo adaptador puro sem importar viewport; caso surja essa necessidade extrair uma pasta adapters/ neutra e atualizar gate.

## Fluxo

```mermaid
flowchart TD
  UI[UI] --> CMD[Registro de comandos]
  MCP[MCP / Bridge] --> CMD
  CMD --> VAL[Validar receita]
  VAL --> GEN[Gerador da família]
  GEN --> CORE[Primitivas e assembly]
  GEN --> ASSET[MeshData + Metadata + diagnósticos]
  ASSET --> VIEW[Adaptador Three.js / viewport]
  ASSET --> EXP[Exportadores]
```

Estado de sessão e histórico ficam no composition root/serviço injetado; comandos transacionais validam receita, geram candidato, inspecionam e só então trocam cena. Descartar recursos antigos após substituição bem-sucedida. Erros não substituem o último asset válido. UI atualiza a partir de resultado estruturado. Cancelar reconstruções obsoletas por token de revisão.

## Stack e publicação

Os irmãos usam Node 20.19+ ou 22.12+, TypeScript, Vite, Three.js r128, tsx/node:test e Tailwind. Usar esse baseline como referência, não copiar versões cegamente: verificar compatibilidade e fixar lockfile. npm test, npm run typecheck, npm run build e npm run preview; CI exige test/build, publica dist via Pages com base relativa. Sem CDN obrigatório. Interface inspirada no workspace: canvas dominante, catálogo visual, inspetor lateral/drawer, toolbar de câmera, ações seed/export; teclado e toque. Sem copiar código sem licença.

## Gates propostos

tests/core-architecture.test.ts verifica imports proibidos, inclusive aliases, imports dinâmicos e ciclos; tests/catalog.test.ts valida IDs únicos e schema/defaults; testes por família, contrato, PRNG, round-trip GLB/OBJ/JSON/HTML, comandos e browser. Benchmarks isolam geração de render e export. Não declarar scaffold implementado até existir.
