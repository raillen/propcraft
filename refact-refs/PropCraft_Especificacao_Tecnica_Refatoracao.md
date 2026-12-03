# PropCraft Studio — Especificação técnica de refatoração procedural

> **Documento de implementação para Gemini Neon / code agents** · Revisão 1.0 · 02/12/2026
>
> Repositório: https://github.com/raillen/propcraft · Aplicação: https://raillen.com/propcraft/
>
> Natureza: especificação normativa proposta, derivada de auditoria estática da branch `main` (árvore consultada `343077c42552afc33a333d5c8e7efc5fd467d0a6`). Não representa funcionalidades já implementadas. Confirmar o HEAD e as instruções do repositório antes de editar. Nenhum teste de execução foi realizado durante a auditoria.

## Sumário

1. [Missão do agente e escopo](#1-missão-do-agente-e-escopo)
2. [Diagnóstico verificado](#2-diagnóstico-verificado)
3. [Princípios e regras de código](#3-princípios-e-regras-de-código)
4. [Arquitetura alvo](#4-arquitetura-alvo)
5. [Contratos, receitas e versões](#5-contratos-receitas-e-versões)
6. [Composição de parâmetros](#6-composição-de-parâmetros)
7. [Transições, presets e randomização](#7-transições-presets-e-randomização)
8. [Arquétipos e plano de montagem](#8-arquétipos-e-plano-de-montagem)
9. [Biblioteca de componentes e técnicas](#9-biblioteca-de-componentes-e-técnicas)
10. [Encaixes, geometria e validação](#10-encaixes-geometria-e-validação)
11. [Materiais, texturas e estilos artísticos](#11-materiais-texturas-e-estilos-artísticos)
12. [Especificação das 12 famílias](#12-especificação-das-12-famílias)
13. [Catálogo dos 34 designs](#13-catálogo-dos-34-designs)
14. [Pilotos e perfis iniciais](#14-pilotos-e-perfis-iniciais)
15. [Interface e experiência de edição](#15-interface-e-experiência-de-edição)
16. [API, presets persistentes e exportação](#16-api-presets-persistentes-e-exportação)
17. [Desempenho e gestão de recursos](#17-desempenho-e-gestão-de-recursos)
18. [Plano de testes e gates](#18-plano-de-testes-e-gates)
19. [Roadmap de execução](#19-roadmap-de-execução)
20. [Critérios de aceite e relatório](#20-critérios-de-aceite-e-relatório)
21. [Fontes e referências](#21-fontes-e-referências)

## 1. Missão do agente e escopo

Refatorar o PropCraft de um conjunto de geradores procedurais por família para uma arquitetura modular orientada por **família, arquétipo estrutural, estilo de design, componentes, materiais, condição física e representação artística**. Manter as capacidades existentes e preparar o sistema para centenas de props e 34 identidades de design, sem multiplicar geradores monolíticos, duplicar schemas ou limitar os estilos a alterações de cor.

### 1.1. Resultado esperado

- Uma cadeira Steampunk e uma cadeira Atompunk compartilham medidas funcionalmente equivalentes, mas podem ter silhuetas, estruturas, materiais e componentes próprios.
- A mesma cadeira Atompunk pode ser representada em Realistic PBR, Retro PS1, Cartoon Cozy ou Stylized HQ, sem perder seu design nem apagar a configuração autoral.
- A troca de estilo preserva valores comuns válidos, recupera valores anteriores do estilo de destino durante a sessão e altera os controles disponíveis imediatamente.
- O motor monta componentes parametrizados em encaixes verificáveis, com geometria determinística, materiais editáveis, diagnóstico de incompatibilidades e exportação consistente.
- UI e agentes utilizam os mesmos contratos, regras e comandos. Nenhuma função de edição deve existir somente como comportamento de clique.
- O código permanece legível, testável em Node, independente de DOM/GPU no gerador e compatível com o GitHub Pages.

### 1.2. Limites de escopo

**Obrigatório:** executar R0–R13 (ver roadmap) em etapas incrementais, preservando as 12 famílias e consolidando Atompunk como design separado. Implementar pilotos representativos e migrar toda a fundação antes de expandir o catálogo. R14–R18 descrevem a evolução seguinte, não autorizam afirmar que os 34 estilos estão prontos sem implementações e testes reais.

**Não fazer:** reescrever toda a aplicação, substituir Three.js/TypeScript/Vite, introduzir framework de UI, dependência de servidor para geração, importar meshes prontas como substituto da proceduralidade, criar 408 geradores (12 × 34), adicionar estilos vazios, disponibilizar controles inoperantes ou refatorar projetos irmãos. Não mudar o formato de receitas sem migração e aceite explícito conforme `AGENTS.md`. Não fazer deploy automaticamente apenas por concluir esta especificação.

### 1.3. Ordem inicial de trabalho

1. Ler `AGENTS.md`, `README.md`, `ROADMAP.md`, `CHANGELOG.md`, `docs/ARCHITECTURE.md`, `docs/CLEAN_CODE.md`, `docs/props/FOUNDATION.md` e as fichas das famílias em `docs/props/specs/`.
2. Inspecionar `git status`, HEAD, scripts disponíveis, dependências e workflows. Preservar alterações do mantenedor e evitar alterações fora do escopo.
3. Executar os gates atuais; registrar baseline, falhas anteriores e métricas. Não alegar que o baseline está verde sem executar.
4. Mapear todos os usos de `retro-futurist`, `ArtisticStyleId`, `AssetRecipe`, `family.schema`, `defaultParameters`, `recipe.patch`, `family.describe`, `lockedParameters`, `PartMaterialSpec`, `createRetroFuturistMaterial`, `harmonizeRetroFuturistMaterial`.
5. Implementar fatias verticais completas; cada fase deve deixar a aplicação utilizável e os contratos coerentes. Antes de mudanças incompatíveis, apresentar plano de migração e obter aceite do mantenedor quando exigido por `AGENTS.md`.

## 2. Diagnóstico verificado

### 2.1. Estado da arquitetura

Na revisão auditada, a aplicação usa TypeScript estrito, Vite, Three.js, Tailwind e Lucide. O `package.json` declara Three.js `^0.170.0`, TypeScript `^5.7.3`, Vite `^6.2.0` e testes `tsx --test tests/*.test.ts`. Não atualizar versões por conveniência.

- 12 famílias implementadas; 20 presets de material.
- 8 entradas em `ARTISTIC_STYLES`: 5 implementadas (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`, `retro-ps1`, `retro-futurist`) e 3 planejadas (`realistic-low-poly`, `hand-painted`, `toon-fantasy`). Depois da separação, devem existir quatro representações artísticas implementadas e Atompunk como design, mantendo a compatibilidade legada.
- `AssetRecipe` atual usa `schemaVersion: 1`, `generatorId`, `generatorVersion`, `seed`, `style`, `lod`, `presetId?`, `lockedParameters` e `parameters` plano.
- `ParameterDefinition` já possui tipo, chave, grupo, descrição, unidade, default, limites/choices/paleta, dependências, `visibleWhen`, `editableWhen`, `affects`, `randomPolicy` e `subSeedComponent`.
- `FamilyGeneratorDescriptor` retorna schema/defaults estáticos e funções de criação, validação, reparação, randomização e geração.
- `AssetPart`, `MeshData`, `AssetMetadata`, `AssetConnector`, `SupportSurface`, bounds, colisores, pivôs e métricas já constituem boa fronteira headless.
- `family.describe` retorna `family.schema` e `family.defaultParameters`; a UI usa essas definições, visibilidade e `recipe.patch`.
- `recipe.patch` mescla parâmetros e realiza commit transacional. Há regra específica de mesa redonda/quadrada dentro do comando; deve migrar para a regra de domínio da família.
- O randomizador usa sub-seeds e até 16 tentativas; percorre o schema, pula parâmetros invisíveis/travados e repara candidatos. Precisa passar a considerar dependências e editabilidade explicitamente.
- `validateRecipeEnvelope` valida um schema fixo, normaliza defaults e ignora chaves desconhecidas com aviso; essa abordagem exige cuidado para não perder dados novos em imports.
- `tests/retro-futurist-style.test.ts` cobre as 12 famílias, três LODs, determinismo, presets, exportação e aspectos de vidro/emissão. A existência desses testes foi verificada; não foram executados durante a auditoria.

### 2.2. Inventário técnico e evidências

| Família | Linhas de `generate.ts` | Linhas do modelo | Ação recomendada |
|---|---:|---:|---|
| Caixa | 1.193 | 843 | Separar carcaça, tampa, reforços e módulos |
| Garrafa | 984 | 927 | Separar corpo, gargalo, tampa, líquido e rótulo |
| Geladeira | 944 | 776 | Separar gabinete, interior, portas e módulos |
| Lixeira urbana | 916 | 782 | Separar corpo, abertura, tampa e compartimentos |
| Poste | 843 | 675 | Separar base, coluna, braço, cabeçote e iluminação |
| Barril | 732 | 850 | Separar topologia de aduelas/carcaça e fechamento |
| Banco | 714 | 705 | Separar assento, suportes, encosto e opcionais |
| Armário | 675 | 759 | Separar carcaça, portas, gavetas e ferragens |
| Monitor | 653 | 1.896 | Separar display, carcaça, suporte e módulos |
| Estante | 633 | 743 | Separar estrutura, painéis, prateleiras e módulos |
| Cadeira | 475 | 1.199 | Separar estrutura, assento, encosto e braços |
| Mesa | 419 | 1.474 | Separar tampo, suporte, travessas e acabamentos |

Total dos 12 `generate.ts`: 9.181 linhas, incluindo comentários/imports. O número não é por si só um defeito; o problema é a concentração de decisões heterogêneas. O registro central possui 1.561 linhas; `agent/commands.ts`, 1.178; o inspetor, 998; `shared/retro-futurist.ts`, 626.

| Evidência | Problema | Tratamento |
|---|---|---|
| `model/assets/contract.ts` | `retro-futurist` é um `ArtisticStyleId` | Separar as duas dimensões |
| `generators/registry.ts` | Schema estático, reparadores e montagem de registros concentrados | Registrar descritores locais e resolver contexto |
| `shared/retro-futurist.ts` | Harmonização cria materiais novos com cores, roughness, metalness, wear e finish fixos | Resolver defaults e overrides sem sobrescrever edição |
| `containers/barrel/generate.ts`, aprox. linhas 230–260 | A escolha artística muda aduelas para carcaça lisa | Escolher construção pelo arquétipo |
| `furniture/chair/generate.ts`, aprox. linhas 243–264 | Friso cromado inserido por `style` e LOD | Módulo de moldura parametrizado |
| `electronics/monitor/generate.ts` e `model/families/electronics/monitor.ts` | `displayType: 'retro-futurist'` e `recipe.style` coexistem, além de presets | Migrar as duas decisões de forma independente |
| `rendering/materials/material-library.ts`, aprox. linhas 139–160 | Clearcoat inclui caso de estilo retrofuturista | Especificação explícita de material físico |
| `agent/commands.ts`, aprox. linhas 199–229 e 369–420 | Schema fixo e patches sem contexto de design | Resolver schema efetivo e transações |
| `model/assets/validation.ts`, aprox. linhas 247–311 | Validação sem schema dinâmico e normalização pode descartar chaves | Validação por contexto e migração segura |
| `model/saved-presets.ts` | Leitura de parâmetros planos e resumo específico de monitor | Adaptar persistência, migração e projeção do resumo |
| `generators/shared/assembly.ts` | Bounds locais calculados ao adicionar partes; verificar agregação de transforms e hierarquia | Testes de bounds globais e sockets após transformações |

Todos os 12 geradores possuem lógica ou chamadas específicas do retrofuturismo. Não repetir esse padrão para cada novo design.

### 2.3. Preservar versus alterar

Preservar matemática de malhas, PRNG, extrusão, sweep, loft, revolução, bevel, montagem, contrato de malha, exportadores, CI e fluxo transacional. Evoluir schemas, receitas, registros, materiais, validação, presets e API. Refatorar geradores por extração incremental de responsabilidades. Não substituir implementações comprovadas por abstrações especulativas.

## 3. Princípios e regras de código

As regras abaixo complementam `AGENTS.md` e `docs/CLEAN_CODE.md`; esses documentos são normativos. Qualquer divergência deve ser registrada e submetida ao mantenedor.

### 3.1. Regras obrigatórias

- TypeScript estrito; `noUncheckedIndexedAccess`, `strictNullChecks`, `exactOptionalPropertyTypes`, `noImplicitReturns`. Confirmar configuração real; não relaxar flags para passar build.
- Não usar `any`, `@ts-ignore`, non-null assertion ou casts para esconder erros. Entradas externas são `unknown` e estreitadas na fronteira.
- Identificadores descritivos em inglês, **sem abreviações novas**: `parameterDefinition`, `structuralArchetype`, `componentPlacement`, `candidateParameters`, `radiusMeters`, `vertexIndex`. Usar convenções técnicas consagradas e IDs públicos já existentes sem quebrar compatibilidade (LOD, UV, GLB, OBJ, PBR).
- Funções e métodos com uma responsabilidade e nível de abstração; ações começam com verbos; booleanos começam com `is`, `has`, `can`, `should` quando adequado. Arquivos kebab-case; tipos PascalCase.
- Separar dados declarativos de comportamento, configuração de sessão de receita, geometria de renderização, material autoral de adaptação visual. Preferir composição a herança profunda.
- Função com mais de 40 linhas úteis, complexidade ciclomática acima de 10, arquivo acima de 350 linhas, mais de quatro argumentos posicionais ou três níveis de aninhamento exigem revisão de responsabilidade. São gatilhos de revisão, não motivo para fragmentar algoritmos coesos artificialmente. Registrar exceções.
- Evitar números mágicos; constantes com unidade, finalidade e limites. Objetos de opções tipados e imutáveis. Comentários apenas para razões, invariantes matemáticas, contratos, unidades ou trade-offs; não narrar código óbvio.
- Não duplicar matemática, schema, labels, regras de negócio, randomização, reparação ou lógica de encaixe. Não criar wrappers sem responsabilidade real.
- Geração headless e determinística: sem DOM, WebGL, `Math.random`, relógio como fonte de decisão ou dependência de ordem global. Métricas temporais devem ficar fora do conteúdo determinístico e de hashes.
- Diagnósticos estruturados; erros ao usuário em português, com `code`, `severity`, `path`, `message`, `hint`, `relatedPaths` quando pertinentes. Sem fallback silencioso.
- Validar recursos importados, limite de 1 MiB de receita atualmente existente, valores finitos, chaves desconhecidas, tamanhos de arrays e limites de geometria. Sem execução de código importado, sem eval, sem HTML não sanitizado, sem exposição de comandos de shell pelo bridge.
- Não adicionar dependências sem justificar benefício, peso, licença, alternativa e teste. Preservar lockfile salvo mudança necessária. Não copiar código/arte de terceiros sem licença.
- Acessibilidade: teclado, toque, foco, labels, contraste, erros associados aos campos e respeito a reduced motion.

### 3.2. Direção das dependências

| Camada | Pode importar | Não pode importar |
|---|---|---|
| model | model | core, generators, rendering, DOM, Three.js |
| core | core, model | generators, UI, browser, GPU, Three.js |
| generators | model, core, generators/shared | rendering, export, UI, DOM, GPU |
| rendering | model, core, saídas dos geradores, Three.js | UI, agentes |
| export | model, core, saídas e adaptadores puros | UI, viewport, estado global |
| agent | model, core, generators, export | UI, DOM |
| ui | model, core, agent, rendering | contornar registro chamando geração/exportação diretamente |
| main | todas para wiring | lógica de domínio |

Se o resolvedor precisar de dependências entre camadas, separar contratos declarativos (model) de algoritmo (core ou generators/pipeline); não criar ciclos para encaixar a árvore proposta.

## 4. Arquitetura alvo

### 4.1. Sete dimensões independentes

| Dimensão | Decide | Não decide |
|---|---|---|
| Família | Função e invariantes do objeto | Estética final |
| Arquétipo estrutural | Topologia, partes essenciais e forma de montagem | Shader e paleta |
| Estilo de design | Linguagem formal, arquétipos permitidos, módulos, defaults | Técnica de renderização |
| Componentes | Subconjuntos reutilizáveis, encaixes e parâmetros locais | Identidade de todas as famílias |
| Material autoral | Propriedades físicas, cores, padrões e slots | Geometria estrutural |
| Condição | Desgaste, dano, reparo ou vegetação quando implementados | Design base |
| Estilo artístico + LOD | Tesselação, representação de detalhes, iluminação, textura | Função e identidade do objeto |

O LOD é uma dimensão de qualidade independente; pode ser agrupado na interface com estilo artístico, mas não deve pertencer ao mesmo enum. Uma redução de polígonos pode substituir detalhes por textura ou representação aproximada, não transformar barril de madeira em tambor metálico ou remover suportes essenciais.

### 4.2. Pipeline de execução

```mermaid
flowchart TD
    Input[Receita externa ou patch] --> Migration[Parse e migração versionada]
    Migration --> Context[Resolver família, design, arquétipo e capacidades]
    Context --> Schema[Compor schema efetivo]
    Schema --> Resolve[Resolver parâmetros, defaults e overrides]
    Resolve --> Validate[Validar invariantes e compatibilidade]
    Validate --> Plan[Construir plano semântico de partes e encaixes]
    Plan --> Quality[Resolver política artística e LOD]
    Quality --> Mesh[Gerar estruturas e componentes MeshData]
    Mesh --> Placement[Montar e verificar encaixes]
    Placement --> Material[Resolver materiais e condição]
    Material --> Final[Inspeção final e metadados]
    Final --> Commit[Commit transacional do asset]
    Commit --> View[Adaptador Three.js]
    Commit --> Export[GLB / OBJ / JSON / HTML]
```

Falha em qualquer estágio não substitui a última receita/asset válidos. O esquema efetivo e o plano semântico devem ser consultáveis sem viewport. A qualidade artística é conhecida antes da tesselação. Componentes que alteram estrutura ou condição precisam entrar no plano antes da malha; efeitos de superfície podem ser resolvidos após a montagem. Não implementar o diagrama como sequência rígida caso existam dependências legítimas, mas manter as responsabilidades.

### 4.3. Organização de arquivos sugerida

```text
src/
  model/
    assets/
      contract.ts
      parameter-schema.ts
      parameter-context.ts
      compatibility.ts
      validation.ts
      recipe-migrations.ts
    artistic-styles/
    design-styles/
      contract.ts
      registry.ts
      atompunk.ts
      steampunk.ts
    conditions/
    families/
      furniture/
        chair/                    # mover só quando a divisão justificar
          contract.ts
          schema.ts
          defaults.ts
          presets.ts
          constraints.ts
          archetypes.ts
    catalog.ts
    presets.ts
    saved-presets.ts
  core/
    geometry/
    random/
    placement/
    collision/
    parameters/
      compose-schema.ts
      resolve-parameters.ts
      dependencies.ts
    diagnostics.ts
    agent-api.ts
  generators/
    registry.ts                   # agregador explícito e enxuto
    pipeline/
      resolve-context.ts
      build-plan.ts
      generate-asset.ts
      inspect-assembly.ts
    shared/                       # preservar primitivas atuais
    components/
      frames/
      gears/
      pipes/
      fasteners/
      lighting/
      weaving/
      ornaments/
    furniture/
      chair/
        generate.ts
        register.ts
        assembly.ts
        archetypes/
          four-leg.ts
          pedestal.ts
          capsule.ts
        design-adapters/           # somente onde houver comportamento específico
  rendering/
    materials/
    adapters/
    viewport/
  export/
  agent/
  ui/
  main.ts
```

A árvore é alvo indicativo, não uma ordem para criar diretórios vazios. Modelos existentes podem continuar em arquivos até terem responsabilidade clara para extração. Cada arquivo novo deve resolver um problema real. Evitar um adaptador para todo par família × design; usar defaults declarativos e componentes comuns sempre que bastarem.

## 5. Contratos, receitas e versões

### 5.1. Identificadores e descritores

IDs públicos são estáveis, em kebab-case, e não dependem de labels traduzidas. Manter `generatorId` atuais (por exemplo, `furniture.chair`). Criar IDs separados para designs, arquétipos, condições, tipos de componentes e instâncias. Usar `neutral` como design padrão para receitas que não expressam identidade específica; não inferir design apenas pela cor.

Contratos abaixo são esboços de implementação, não código pronto a colar sem verificar tipos atuais.

```ts
export interface GenerationContext {
  readonly familyId: string;
  readonly generatorVersion: number;
  readonly designStyle: DesignStyleId;
  readonly designStyleVersion: number;
  readonly artisticStyle: ArtisticStyleId;
  readonly structuralArchetype: string;
  readonly condition: AssetConditionId;
  readonly lod: AssetLod;
  readonly seed: string;
}

export interface DesignStyleDescriptor {
  readonly id: DesignStyleId;
  readonly version: number;
  readonly label: string;
  readonly description: string;
  readonly availability: DesignAvailability;
  readonly defaultPalette: readonly string[];
  readonly compatibleFamilyIds: readonly string[];
  readonly familyProfiles: readonly DesignFamilyProfile[];
}

export type DesignAvailability = 'planned' | 'experimental' | 'implemented';

export interface DesignFamilyProfile {
  readonly familyId: string;
  readonly supportedArchetypes: readonly string[];
  readonly defaultArchetype: string;
  readonly parameterDefaults: Readonly<Record<string, ParameterValue>>;
  readonly optionalComponentTypes: readonly string[];
  readonly requiredComponentTypes: readonly string[];
}
```

Não registrar callbacks executáveis dentro de receita JSON. Comportamentos e constraints referenciam IDs de registros locais. Compatibilidade deve ser resolvida por família + arquétipo + design + recursos artísticos, com estado `implemented`, `experimental`, `planned`, `unsupported` e motivo. `planned` não é gerável. Manter catálogo separado das capacidades verificadas.

### 5.2. Receita V2 proposta

```json
{
  "schemaVersion": 2,
  "generatorId": "furniture.chair",
  "generatorVersion": 2,
  "designStyle": "atompunk",
  "designStyleVersion": 1,
  "artisticStyle": "realistic-pbr",
  "structuralArchetype": "capsule",
  "condition": "factory-new",
  "lod": 0,
  "seed": "space-age-chair-001",
  "parameters": {
    "shared": {
      "seatWidthMeters": 0.65,
      "seatHeightMeters": 0.45,
      "seatDepthMeters": 0.55,
      "hasArms": true
    },
    "archetype": {
      "shellThicknessMeters": 0.025,
      "shellOpeningRatio": 0.72
    },
    "design": {
      "ornamentDensityRatio": 0.3
    },
    "components": {
      "pedestal": { "radiusMeters": 0.25 },
      "seat-perimeter-trim": { "thicknessMeters": 0.008 },
      "upholstery": { "cushionThicknessMeters": 0.08, "seamCount": 4 }
    }
  },
  "componentInstances": [
    { "id": "pedestal", "type": "pedestal-support", "version": 1, "attachmentId": "seat-bottom", "enabled": true },
    { "id": "seat-perimeter-trim", "type": "perimeter-trim", "version": 1, "attachmentId": "seat-perimeter", "enabled": true },
    { "id": "upholstery", "type": "seat-upholstery", "version": 1, "attachmentId": "seat-top", "enabled": true }
  ],
  "materialOverrides": {
    "seat": { "baseColor": "#e6dac4" },
    "hardware": { "baseColor": "#ccd3da", "roughness": 0.16 }
  },
  "lockedParameters": ["shared.seatWidthMeters", "shared.seatHeightMeters"]
}
```

Valores e versões acima são ilustrativos; confirmar limites, IDs e arquétipos no código e registrar decisões. Blocos podem ser esparsos para overrides autorais, desde que exista uma projeção normalizada completa e versionada que permita exportação reproduzível. Distinguir `AuthoredRecipe` (entrada editável), `ResolvedRecipe` (valores efetivos, origem e plano) e `AssetResult` (resultado). Não manter duas fontes de verdade editáveis. Presets são patches declarativos e/ou receitas resolvidas com versão, não código arbitrário.

Durante a transição, utilizar uma projeção plana tipada que alimente os geradores legados. O adaptador traduz parâmetros e contexto, não altera silenciosamente medidas. O parâmetro `style` legado só existe no caminho de compatibilidade; novas receitas não devem conter dois campos concorrentes de estilo artístico.

### 5.3. Versionamento e migração

- Versionar separadamente schema de receita, gerador de família, perfil de design e componente quando mudanças alterarem resultados persistidos. Versionar política artística quando sua alteração afetar reprodução. Registrar algoritmo de PRNG se alterado.
- Criar migrações sequenciais puras e determinísticas `v1 -> v2`, com parse/validação antes e depois, sem mutar entrada. Não usar versão atual do gerador como substituta de toda versão histórica sem prova.
- Receitas v1 com estilo artístico comum migram para `designStyle: neutral` e mantêm `artisticStyle`, arquétipo inferido a partir dos campos estruturais conhecidos, valores, locks, seed e preset.
- Receitas v1 com `style: retro-futurist` migram para `designStyle: atompunk`, mantendo a aparência anterior por perfil de compatibilidade explícito (incluindo a antiga política de chanfros, segmentos e material). Realistic PBR como representação padrão só é aceitável se preservar a aparência ou se o usuário optar pela atualização visual. Não mapear cegamente para PBR puro e prometer paridade.
- `displayType: retro-futurist` no monitor é uma decisão geométrica distinta do estilo artístico legado: mapear para o arquétipo de display/carcaça equivalente, mesmo quando o antigo `style` era outro. Testar ambas as combinações.
- Quando o estilo legado ignorava overrides de cor/desgaste, conservar os valores originais e a aparência efetiva separadamente no processo de migração; documentar se o preset será convertido para o comportamento corrigido mediante opção explícita. Não descartar personalização histórica.
- Preservar IDs de presets, partes funcionais e locks quando semântica equivalente; mapear chaves antigas com tabela explícita por família. Chave incompatível deve gerar diagnóstico e manter backup, não reinterpretar unidade.
- Suportar import de receitas v1 e coleção de presets antiga. Não confundir `SAVED_PRESET_SCHEMA_VERSION` com `RECIPE_SCHEMA_VERSION`. Atualizar `extractMonitorSetupSummary` para consumir parâmetros resolvidos.
- Versão futura/desconhecida ou gerador não suportado: erro estruturado, nenhuma alteração na sessão. Rejeitar com instrução, nunca descartar dados em silêncio.
- Para presets persistentes, migração em memória, validação e gravação somente após sucesso; manter backup da representação anterior antes da primeira alteração persistente. Validar limite de tamanho.
- Preferir golden fixtures e comparação de métricas, partes, materiais, bounds, export e hashes de malha. Se paridade exata não for possível, manter caminho legado até aprovação ou fornecer conversão explícita com diferenças documentadas.

## 6. Composição de parâmetros

### 6.1. Escopos

| Escopo | Exemplo | Responsabilidade |
|---|---|---|
| Universal | seed, LOD, design, artisticStyle | Contexto de receita; não duplicar no bloco da família |
| Família | seatWidthMeters, heightMeters | Medidas e invariantes funcionais |
| Arquétipo | shellOpeningRatio, pedestalRadiusMeters | Topologia e estrutura escolhidas |
| Design | ornamentDensityRatio, perfil decorativo | Preferência estética transversal realmente própria do design |
| Componente | gearToothCount, tubeRadiusMeters | Parâmetros do módulo ativo; reutilizáveis em outros designs |
| Material | baseColor, roughness, metalness | Propriedades autorais por slot |
| Condição | wearRatio, corrosionRatio | Conservação e danos parametrizados |

**Regra:** se a característica é de um componente, pertence ao schema do componente, não a todos os designs que o usam. Engrenagens, frisos, luzes e trançados não são exclusivos de um estilo. Os designs apenas escolhem defaults, compatibilidade e composição.

Parâmetros universais e familiares devem compartilhar definições somente quando significado, unidade e impacto forem realmente equivalentes. Não usar a mesma chave `heightMeters` para altura total e altura do assento. Não criar automaticamente uma lista gigante de parâmetros globais.

### 6.2. Identidade e metadados

Preservar os campos existentes de `ParameterDefinition` e adicionar o necessário: `semanticId` estável, `path` canônico, escopo, origem, capabilities exigidas e política de invalidação. Exemplos: `shared.seatWidthMeters`, `components.seat-perimeter-trim.thicknessMeters`, `materialOverrides.seat.baseColor`. IDs de instâncias de componente são estáveis, não índices de array.

Cada definição exige: chave, tipo, label e descrição, unidade, default, faixa/step ou escolhas, visibilidade, editabilidade, dependências, impacto, política de randomização, sub-seed e validação semântica. Cores HEX validadas; enums e materiais devem pertencer ao catálogo; números finitos; limites absolutos e dependentes de outras medidas; razões de 0 a 1 quando normalizadas. Não apresentar metros como centímetros sem conversão na borda.

```ts
export interface ParameterEvaluationContext {
  readonly generation: GenerationContext;
  readonly parameters: ParameterRecord;
  readonly activeComponentIds: readonly string[];
}

export interface ParameterSchemaProvider {
  getParameterDefinitions(
    context: GenerationContext
  ): readonly ParameterDefinition[];
}
```

As condições atuais recebem apenas `ParameterRecord`. Evoluir para contexto completo de forma compatível durante a migração. Condições e regras não devem ler UI, horário ou estado global.

### 6.3. Algoritmo de resolução

1. Validar envelope e identificar família, versões, design, arquétipo, LOD e estilo artístico.
2. Verificar compatibilidade e resolver arquétipo default apenas quando não escolhido explicitamente.
3. Carregar definições comuns + família + arquétipo + perfil de design + componentes ativos + materiais/condição suportados.
4. Compor por identidade semântica; rejeitar duplicação de chaves incompatíveis. Um perfil pode especializar defaults/choices/limites, mas não mudar unidade ou significado do parâmetro existente.
5. Construir grafo de dependências, validar referências, ordenar topologicamente e rejeitar ciclos. Exemplo: tamanho do assento → raio do friso → posição do friso. Ativação de componentes deve depender de seletores resolvidos primeiro, não de seu próprio valor.
6. Resolver defaults e overrides na ordem documentada. Validar tipo, intervalo, escolhas, locks e dependências. Regras dinâmicas devem ter ordem estável; se necessário usar duas fases (seletores estruturais, depois schema detalhado), sem loop de ponto fixo ilimitado.
7. Produzir schema efetivo com valores, limites, flags `visible`, `editable`, `active`, origem (`family-default`, `archetype-default`, `design-default`, `preset`, `user-override`, `derived`) e diagnósticos. Não confundir oculto com inativo: um valor oculto pode continuar válido e necessário, mas um módulo inativo não gera geometria.
8. Validar invariantes da família, arquétipo, design e componentes; gerar plano e executar.

### 6.4. Precedência, conflitos e dependências

Precedência de valores: definição base → default do arquétipo → perfil de design → preset → override explícito → valor derivado somente para campos declarados derivados. O override do usuário prevalece dentro dos limites permitidos. Quando uma combinação não for válida, informar campos envolvidos e correção; não truncar silenciosamente. Reparação automática só para ações explicitamente definidas (randomização ou ajuste assistido), respeitando locks e registrando mudanças.

A interface deve apresentar limites efetivos (interseção das restrições); se interseção vazia, combinação inválida. Alterações de estilo não podem converter automaticamente um `metalness` em outro significado ou reiniciar dimensões válidas. `editableWhen` deve ser aplicado tanto à UI quanto ao comando; campos derivados não podem ser alterados diretamente.

### 6.5. Exemplos de parâmetros de cadeira

Faixas abaixo são propostas iniciais para os pilotos, não substituem limites atuais sem revisão ergonômica e testes. Usar limites atuais quando compatíveis.

| Chave | Tipo / unidade | Faixa ilustrativa | Default ilustrativo | Dependência |
|---|---|---|---|---|
| seatWidthMeters | float / m | 0,35–1,10 | 0,52 | largura útil |
| seatDepthMeters | float / m | 0,30–1,00 | 0,48 | profundidade útil |
| seatHeightMeters | float / m | 0,20–0,85 | 0,45 | suporte e grounding |
| seatThicknessMeters | float / m | 0,015–0,18 | 0,05 | altura suficiente |
| backHeightMeters | float / m | conforme arquétipo | 0,45 | encosto ativo |
| backTiltDegrees | float / graus | conforme arquétipo | 10 | encosto ativo |
| hasArms | bool | false/true | false | arquétipo compatível |
| armHeightMeters | float / m | conforme assento/encosto | 0,20 (relativa ao assento, se adotado) | hasArms |
| shellThicknessMeters | float / m | 0,008–0,08 | 0,025 | cápsula |
| shellOpeningRatio | float / razão | 0,35–0,95 | 0,72 | cápsula |
| tubeRadiusMeters | float / m | 0,008–0,05 | 0,02 | tubo estrutural |
| thicknessMeters (friso) | float / m | 0,002–0,02 | 0,008 | raio e espessura do suporte |
| toothCount (engrenagem) | int | 8–64 | 24 | módulo ativo e raio |
| weaveSpacingMeters | float / m | 0,003–0,04 | 0,012 | maior que espessura da fibra |
| ornamentDepthMeters | float / m | 0,001–0,03 | 0,005 | espessura e curvatura do suporte |

Verificar semanticamente se `armHeightMeters` atual é absoluto ou relativo; preservar a definição existente ou migrar explicitamente. Para cada parâmetro adicionado, fornecer teste que demonstre mudança observável na saída quando aplicável. Sem sliders decorativos que não alterem a malha/material/plano.

## 7. Transições, presets e randomização

### 7.1. Troca de design e arquétipo

Implementar uma operação de transição explícita (por exemplo, `recipe.switchDesign`), compartilhada por UI, presets e agentes, não um simples patch de string. Fluxo:

1. Capturar snapshot da receita e do último asset válido.
2. Guardar overrides específicos do contexto anterior no estado de sessão, por família + design + arquétipo + instância de componente. Não confundir esse histórico com a receita exportável ativa.
3. Resolver contexto de destino e compatibilidade, mantendo arquétipo atual se compatível; caso contrário, propor o default do destino e informar a mudança.
4. Transferir somente parâmetros com mesma identidade semântica e unidade. Preservar overrides e locks compatíveis. Recuperar os overrides específicos anteriormente usados no destino; aplicar defaults aos parâmetros novos.
5. Identificar valores/locks incompatíveis, não apagá-los nem alterá-los silenciosamente. Expor conflito e proposta de correção. Módulos inativos ficam na memória da sessão, não no plano ativo. Locks inativos não podem afetar randomização de campos diferentes.
6. Compor schema, validar, gerar candidato e inspecionar. Commit atômico somente se válido. Caso contrário, manter snapshot anterior e apresentar diagnósticos com caminhos dos campos.

| Operação | Comportamento obrigatório |
|---|---|
| Atompunk → Steampunk | Preservar medidas comuns válidas; carregar módulos/defaults Steampunk |
| Steampunk → Atompunk | Recuperar overrides Atompunk anteriormente utilizados na sessão |
| PBR → PS1 → PBR | Preservar receita autoral, estrutura e materiais; alterar representação |
| Trocar arquétipo | Reavaliar partes, encaixes e disponibilidade dos parâmetros |
| Desabilitar componente | Remover sua geometria e controles ativos; manter histórico de overrides durante sessão |
| Restaurar grupo | Restaurar somente defaults efetivos dos campos destravados no grupo |
| Restaurar design | Restaurar overrides específicos do design/componentes, preservar medidas compartilhadas |
| Restaurar tudo | Aplicar defaults válidos respeitando locks; reset incluindo locks exige ação explícita |
| Escolher preset | Aplicar transação com política explícita de substituição ou preservação de medidas/locks |
| Importar receita | Validar versões e migrar, sem substituir última receita válida se falhar |

Cores escolhidas explicitamente devem ser preservadas ao trocar de representação artística. Ao trocar de design, preservar overrides semânticos de materiais se compatíveis com os slots de destino; para mudanças incompatíveis, explicar e permitir restauração do material recomendado. Defaults herdados podem mudar; escolhas autorais não devem ser confundidas com defaults.

### 7.2. Presets

- Separar presets de identidade visual (perfil de design), presets de modelo (configuração de família/arquétipo) e presets salvos pelo usuário (receita autoral versionada).
- Presets oficiais podem sugerir design, arquétipo, material, módulos, seed e representação artística; não devem se tornar geradores individuais.
- Identificar origens de valores para permitir alteração de defaults sem destruir overrides; receita normalizada exportada precisa ser autossuficiente para a versão declarada.
- Filtrar catálogo por família, design e status de implementação. Mostrar preview apenas quando existir geração real. Referências de conceito devem ser identificadas como tais.
- Validar presets oficiais por família e LOD, incluindo todos os atuais. Preservar IDs públicos e migração de dados salvos.

### 7.3. Randomização determinística

Manter `createComponentRng`, política por parâmetro e limite atual de tentativas como baseline. Resolver primeiro os seletores estruturais; depois, percorrer parâmetros em ordem topológica estável. Randomizar somente valores ativos, visíveis quando previsto pela política, editáveis e destravados. `fixed` não muda. Randomização geral não deve trocar família/design/arquétipo a menos que o comando explicitamente autorize.

Usar sub-seeds por identidade estável (seed da receita, ID e versão da família, ID estável da instância, chave semântica, tentativa). Incluir versão/design quando a mudança deve deliberadamente alterar aquele componente; não adicionar o design a todos os sub-seeds comuns indiscriminadamente. Incluir parâmetro em hash de cache, não usar posição de loop como identidade. Preservar derivação legada para fixtures de paridade.

Reparadores correlacionados ficam junto da família/componente, operam somente nos valores destravados e emitem diagnósticos quando não há solução. Se todas as tentativas falharem, retornar estado anterior. Testar independência: adicionar um módulo opcional não altera os números sorteados do assento ou de outro componente não relacionado; remover e reativar módulo recupera sua identidade.

## 8. Arquétipos e plano de montagem

### 8.1. Conceito e granularidade

Um arquétipo representa uma topologia ou estratégia de construção, não um estilo. Exemplos de cadeira: `four-leg`, `pedestal`, `capsule`, `tubular-cantilever`, `monolithic`, `throne`, `organic-branching`, `folding`, `swivel`. Alguns são compatíveis como subarquétipos: cápsula pode ter suporte de pedestal. Evitar enum cartesiano: decompor estrutura em papéis (suporte, assento, encosto, carcaça) quando necessário.

| Arquétipo de cadeira | Designs possíveis |
|---|---|
| Quatro pés | Medieval, Rústico, Escandinavo, Mid-Century, Modernismo brasileiro |
| Pedestal | Atompunk, Y2K, Clean Futurism, Art Déco |
| Cápsula | Atompunk, Y2K, Biopunk |
| Tubular | Bauhaus, Industrial, Cyberpunk |
| Monolítico | Brutalismo, Dwarven, Mitológico |
| Trono | Gótico, Barroco, High Fantasy, Dark Fantasy |
| Orgânico | Élfico, Solarpunk, Art Nouveau, Fairy Fantasy, Atlante |
| Dobrável | Industrial, Medieval, Scrap Punk |
| Giratório | Cyberpunk, Dieselpunk, Cassette Futurism |

As combinações são propostas; só habilitar as validadas. O design define regras formais, defaults e escolhas compatíveis. Se o design exige topologia nova, implementar arquétipo ou estratégia de parte realmente distinta. Não montar todos os designs sobre uma cadeira genérica com acessórios decorativos.

### 8.2. Plano semântico de geração

Antes de tesselação, resolver uma lista de partes e instâncias com papéis funcionais, dimensões, transformações, materiais, dependências e requisitos de montagem. Exemplo: `seat`, `back`, `support`, `arm-left`, `arm-right`, `seat-perimeter-trim`. Um componente pode gerar várias partes, com IDs derivados da instância. O plano deve ser imutável e consultável por agentes.

```ts
export interface ComponentInstanceDescriptor {
  readonly id: string;
  readonly type: string;
  readonly version: number;
  readonly attachmentId: string;
  readonly enabled: boolean;
}

export interface PlannedPart {
  readonly id: string;
  readonly parentId: string | null;
  readonly componentInstanceId: string;
  readonly role: string;
  readonly materialSlot: string;
  readonly isRequired: boolean;
  readonly dependencyIds: readonly string[];
}
```

A execução recebe contexto, parâmetros tipados, política de qualidade, informações de encaixe e serviços puros. Não depender de variáveis globais. Cada parte reporta `MeshData`, bounds, transform, pivô, encaixes, volumes ocupados e metadados relevantes. Um componente não deve decidir a família inteira. A estrutura principal define o envelope de montagem; regras de design podem escolher os componentes e seus parâmetros, não criar geometria arbitrariamente a partir de dados JSON.

### 8.3. Granularidade de adaptação

1. Usar perfil declarativo se mudança for apenas default, limites, material ou seleção de módulo.
2. Usar componente compartilhado se mudança produzir geometria reutilizável.
3. Usar arquétipo se mudança alterar topologia principal.
4. Usar adaptador família/design somente quando interação específica não puder ser expressa de forma clara pelos anteriores.

Evitar uma regra genérica que percorra e deforme todos os vértices de uma família sem conhecer sua função. Separar elementos estruturais de ornamentais. Componentes visuais não podem comprometer suportes, área útil, abertura de portas ou movimentos.

## 9. Biblioteca de componentes e técnicas

### 9.1. Inventário prioritário

Cada componente abaixo deve ter schema próprio, contrato de encaixe, gerador puro, material slots, política de LOD, limites, testes unitários e ao menos duas utilizações reais quando possível. Não desenvolver todos antecipadamente: extrair sob demanda com os pilotos.

| Componente | Parâmetros típicos | Técnica / restrições | Designs |
|---|---|---|---|
| Friso/moldura contínua | perfil, largura, profundidade, raio, percurso, material | sweep fechado; junções sem frestas, UV contínuo | Atompunk, Art Déco, Gótico |
| Painel/carcaça | largura, altura, profundidade, perfil, espessura, raio, chanfro | extrusão/loft; aberturas coerentes | Atompunk, Y2K, Cyberpunk |
| Pedestal | raio de base/topo, altura, curvatura, espessura | revolução; superfície de apoio | Atompunk, Clean Futurism |
| Engrenagem | dentes, raio, furo, espessura, perfil de dente | extrusão radial; não sugerir mecanismo funcional sem modelar engrenamento | Steampunk, Clockpunk |
| Tubulação | raio externo, espessura, trajetória, curvatura, juntas | sweep com frames estáveis; sem autointerseção | Steampunk, Industrial, Biopunk |
| Válvula | corpo, diâmetro, volante, portas | revolução + montagem | Steampunk, Dieselpunk |
| Cabos/conectores | raio, terminais, folga, curvatura, comprimento | curva entre sockets, evitar ocupação; LOD reduz segmentos | Cyberpunk, Industrial Sci-Fi |
| Rebites/parafusos | diâmetro, altura, padrão, espaçamento | instâncias alinhadas a normal; sem protrusão indevida | Industrial, Medieval, Dieselpunk |
| Painel de controle | dimensões, display, botões, indicadores | painel e encaixes; UI simulada em textura quando adequado | Cassette Futurism, Cyberpunk |
| Grade/ventilação | abertura, slots, espaçamento, profundidade | perfil repetido, máscara/textura em LOD baixo | Atompunk, Industrial Sci-Fi |
| Faixa luminosa | percurso, largura, lente, cor, emissão | sweep/painel, material emissivo; sem luz dinâmica obrigatória | Cyberpunk, Clean Futurism |
| Painel solar | dimensões, células, moldura, inclinação, suporte | painel segmentado/textura; inclinação e encaixe | Solarpunk |
| Trançado | diâmetro de fibra, espaçamento, padrão, tensão | curvas cruzadas; testar espessura e sobreposição | Solarpunk, Japandi, Modernismo brasileiro |
| Estofamento | espessura, perfil, divisões, tensão, costura | loft/deformação controlada; manter assento útil | Cadeiras, bancos e mobiliário |
| Ferragens | perfil, escala, eixo, fixação, folga | extrusão/revolução; eixo e posição coerentes | Quase todos |
| Ornamento | motivo, escala, profundidade, repetição, simetria | sweep/extrusão/relief; aderência à superfície | Barroco, Gótico, Art Nouveau |
| Cristal | raio, altura, facetas, cor, emissão, agrupamento | malha facetada finita; montagem | High Fantasy, Magipunk |
| Ramificação | nós, raio, decaimento, ângulos, curva | grafo/curvas, junções controladas | Élfico, Fairy Fantasy, Atlante |
| Membrana | espessura, curvatura, tensão, opacidade | loft/superfície paramétrica, fechamento conforme uso | Biopunk, Atlante |
| Remendo/dano | região, espessura, deslocamento, desgaste | encaixe, deformação limitada, overlay | Scrap Punk, Dark Fantasy |
| Vegetação integrada | volume, densidade, espécie abstrata, suporte | instâncias e módulos opcionais; integração FloraGen futura | Solarpunk, Fairy Fantasy |

### 9.2. Extração imediata do retrofuturismo

Inspecionar `generators/shared/retro-futurist.ts` e separar:

- `buildPillPanelMesh`: preservar como primitiva de painel com perfil arredondado, não exclusiva de design.
- `buildChromePerimeterBezelMesh`: transformar em gerador de moldura contínua independente de material; o cromo pertence ao material slot, não à geometria. Preservar compatibilidade de winding, orientação XY/XZ, tolerâncias e UV.
- `buildAmberLightClusterMesh`: separar cavidade, lentes, moldura e parâmetros de cor/emissão; não fixar cor âmbar. Reaproveitar o gerador de grades/painéis quando houver equivalência.
- `createRetroFuturistMaterial` / `harmonizeRetroFuturistMaterial`: migrar para defaults de papéis de materiais do perfil Atompunk; manter caminho legado isolado para paridade.
- Extrair perfis de bases, painéis, suportes e acabamentos restantes após revisar todas as funções do módulo. Preservar wrappers legados temporários somente quando necessários à migração.

### 9.3. Técnicas geométricas

| Técnica | Aplicação | Implementação sugerida |
|---|---|---|
| Extrusão e chanfros | chapas, painéis, carcaças, perfis | reutilizar `panel.ts`, `bevel.ts`; perfis válidos, caps, UV |
| Sweep de perfis | tubos, molduras, cabos, ornamentos | reutilizar `sweep.ts`; frames por transporte paralelo quando necessário, fechamento sem torção |
| Loft | cápsulas, carcaças, estofamento | reutilizar `loft.ts`; seções com correspondência estável, evitar inversões |
| Revolução | garrafas, barris, pedestais, vasos | reutilizar `revolution.ts`; tratar polos e normais |
| CSG seletivo | recortes e aberturas | preferir construção analítica; booleanas somente quando justificadas e testadas |
| Trançado | fibras, palhinha, cestas | curvas entrelaçadas com amplitude, espessura e UV; usar normal/albedo em LOD distante |
| Ramificação | raízes, galhos, corais | grafo paramétrico determinístico com budgets de profundidade/ramificações |
| Ornamentação | motivos florais, radiais, frisos | perfis e padrões repetidos com projeção sobre suporte; reduzir relevo em LOD |
| SDF / superfícies implícitas | junções orgânicas, Biopunk e Atlante | fase futura; extração de malha headless, resolução limitada, validar topologia e custo |
| Deformação controlada | desgaste, madeira artesanal | deslocamento limitado por espessura, proteger encaixes e apoios |

Não incorporar CSG/SDF de forma obrigatória à fundação. Validar solução simples primeiro, medir custo e documentar licenças/dependências. O gerador continua retornando `MeshData`; Three.js não é usado como estado de cena dentro de core/generators.

## 10. Encaixes, geometria e validação

### 10.1. Contrato de montagem

Evoluir `AssetConnector`, `SupportSurface`, `AssetPart` e metadados atuais sem quebrar consumidores. Distinguir sockets internos para montagem de conectores públicos para composição de assets. Um encaixe interno pode ter:

- ID e parte proprietária estáveis; posição, rotação, normal e tangente locais; transformação para espaço do asset.
- Tipo (ponto, superfície, borda, caminho, linear, socket) e tags de compatibilidade.
- Extensão útil, espessura, raio, volume livre, tolerância, prioridade, capacidade de ocupação e regras de interseção permitida.
- Dependências paramétricas e indicação de encaixe obrigatório/opcional.

Componente deve declarar quais encaixes consome e produz. Calcular transformação relativa usando frame local, não offsets arbitrários dispersos. Verificar sockets e bounds em coordenadas consistentes, incluindo cadeia de pais, rotação e escala. Não confundir `mesh` local com transform global. Testar partes em portas articuladas, gavetas, múltiplos monitores e suportes rotacionados.

### 10.2. Prevenção de sobreposição

1. Gerar estrutura primária e volumes proibidos/ocupados: área útil, espessura, movimento de porta, pés, planos de apoio.
2. Selecionar encaixes compatíveis; encaixar por transformação e dimensão.
3. Broad phase com bounds transformados (AABB); narrow phase com volumes orientados, distância, raycast ou interseção de triângulos quando necessário. AABB sobreposto isoladamente não prova colisão indevida.
4. Classificar contato intencional (parafuso dentro da madeira, união de tubo, estofamento), interseção permitida com tolerância ou conflito real. Definir pares/regiões permitidos, não desativar teste globalmente.
5. Adaptar tamanho, rota ou posição somente em graus de liberdade autorizados, respeitando locks, proporções mínimas e máximo de tentativas. Percursos de cabo podem usar pontos intermediários e curva limitada, sem atravessar partes proibidas.
6. Se falhar, omitir módulo opcional somente com aviso explícito e registro no plano resolvido; componente obrigatório gera erro e cancela transação. Não esconder bug com deslocamento arbitrário.
7. Validar montagem final, grounding, conectores, apoios, colisores, pivôs, bounds e parte-pai.

Preservar `GEOMETRY_EPSILON` e `CONTACT_TOLERANCE_METERS` como ponto de partida; se necessário, derivar tolerâncias por escala com limites documentados. Não alegar resistência estrutural real: este é um motor de assets, não cálculo de engenharia.

### 10.3. Invariantes de geometria

- Arrays de posição/normal/UV compatíveis; índices inteiros válidos; números finitos; ausência de triângulos degenerados além de tolerância; winding e normais coerentes; UV finitos e adequados ao material.
- Superfícies fechadas somente quando o componente requer volume fechado; superfícies abertas legítimas (folhas, tecido, vidro sem volume simulado) devem ser declaradas e testadas.
- Pivôs funcionais para portas, gavetas, peças móveis e braços. Verificar posições extremas, colisão durante movimento quando aplicável e exportação de hierarquia.
- Ground contacts no plano previsto, sem flutuar. Props suspensos ou de parede têm regras de apoio distintas.
- LODs compartilham envelope funcional, pivô, identidade, slots essenciais e conectores. Contagem de triângulos não aumenta ao reduzir LOD, salvo exceção técnica documentada.
- Limites máximos por família/componente para triângulos, partes, texturas e repetição; abortar antes de alocar buffers excessivos.
- Validar mapeamento e estabilidade de IDs de parte; se um componente é removido pelo LOD, a representação funcional deve permanecer ou existir justificativa de detalhe puramente cosmético.

## 11. Materiais, texturas e estilos artísticos

### 11.1. Problema existente e solução

`harmonizeRetroFuturistMaterial` pode descartar valores de cor, roughness, metalness, desgaste, ferrugem e acabamento, retornando constantes fixas. O renderer também tem caso especial para clearcoat retrofuturista. Substituir essa lógica por resolução explícita de materiais.

Ordem de resolução:

1. Preset físico base (propriedades e padrões).
2. Papéis semânticos de material no componente (estrutura, carcaça, friso, lente, estofamento, fixadores).
3. Defaults do design e do preset do modelo.
4. Overrides explícitos por slot/instância do usuário.
5. Efeitos da condição física, preservando dados autorais e evitando aplicar wear duas vezes.
6. Adaptação artística e LOD (shader, resolução, quantização, representação de detalhes).

O material resolvido deve ser distinguível do material autoral. A adaptação PS1 pode quantizar cores e simplificar brilho, mas não deve gravar esses valores por cima do preset PBR. Clearcoat, opacidade, emissão, transmissão quando suportada e padrões físicos devem ser propriedades, não `if designStyle === ...` no renderer. Não prometer transmissão física no export se não suportada; representar aproximações com diagnóstico.

### 11.2. Catálogo de materiais a expandir

| Material/padrão | Propriedades relevantes | Designs |
|---|---|---|
| Latão | cor metálica, roughness, patina | Steampunk, Clockpunk, Art Déco |
| Cobre | oxidação/patina, escovado | Steampunk, Industrial |
| Bronze | patina, metalness, relevo | Mitológico, Dwarven, Magipunk |
| Concreto | porosidade, roughness, juntas | Brutalismo, Industrial |
| Bambu | nós, fibras longitudinais | Solarpunk, Japandi |
| Palhinha/vime | trama, cor, escala e transparência | Modernismo brasileiro, Rústico |
| Acrílico translúcido | cor, opacidade, gloss | Y2K, Atompunk |
| Esmalte industrial | camada pintada, brilho, lascas | Atompunk, Dieselpunk |
| Veludo | tecido, aparência dependente da luz quando suportada | Barroco, Gótico, Art Déco |
| Madeira entalhada | veios, relevo e escala | Medieval, Barroco, Élfico |
| Pedra bruta | rugosidade, fissuras | Dwarven, Medieval |
| Madrepérola | variação cromática, brilho | Atlante, Fairy Fantasy |
| Coral | poros e estrutura | Atlante |
| Tecido orgânico fictício | membranas, veios, opacidade | Biopunk |
| Cristal emissivo | facetas, emissão, translucidez | Magipunk, High Fantasy |
| Vidro colorido | cor, opacidade e moldura | Art Nouveau, Gótico |
| Laminado decorativo | padrão, rugosidade, escala | Memphis, Mid-Century |

Adicionar recursos somente quando utilizados por componentes reais. Não inventar preset distinto para cada cor/design. PBR representa metais e dielétricos coerentemente; cor e textura permanecem editáveis. Padrões de material devem respeitar UV, escala real e direção de veios. Evitar sombras baked nas texturas autorais; AO/curvatura opcionais não devem substituir geometria nem iluminação.

### 11.3. Representação artística

| Representação | Política |
|---|---|
| Realistic PBR | Proporções e superfícies físicas; detalhes geométricos coerentes com orçamento |
| Stylized HQ | Chanfros e formas expressivos, textura e paleta adaptadas; preservar identidade |
| Cartoon Cozy | Formas suavizadas e leitura amigável; sem substituir arquétipo estrutural |
| Retro PS1 | Tesselação baixa, texturas pixeladas RGB555/dither conforme pipeline existente, snapping/UV affine quando suportados; preservar identidade e forma básica |
| Realistic Low Poly | Planejado; orçamento reduzido e aparência física |
| Hand Painted | Planejado; texturas pintadas e detalhes por superfície |
| Toon Fantasy | Planejado; cel shading e simplificação gráfica |

Manter status real de implementação. Não criar estilos gráficos novos como parte desta refatoração. Separar parâmetros artísticos de forma dos parâmetros de design: o primeiro informa resolução, estilização controlada e representação; o segundo determina estrutura e linguagem formal. Testar design Atompunk + PS1, Atompunk + PBR e neutro + PS1.

### 11.4. Condição de conservação

Criar contrato separado, inicialmente com `factory-new` e/ou os parâmetros de desgaste já existentes migrados sem regressão. Os demais são roadmap, não habilitar como implementados até que produzam efeitos reais.

| ID | Efeito esperado |
|---|---|
| factory-new | superfície nova, desgaste mínimo padrão |
| used | riscos e marcas leves |
| worn | desgaste em áreas de contato |
| abandoned | poeira e sujeira, possível abandono |
| damaged | amassados, rachaduras, módulos quebrados |
| ruined | perdas estruturais declaradas e metadados atualizados |
| overgrown | musgo, raízes ou vegetação integrada |
| repaired | remendos, peças substituídas |
| corroded | oxidação e corrosão coerentes com material |
| ancient | erosão e envelhecimento prolongado |

Condição não deve ser aplicada como filtro global indiscriminado. Dano estrutural precisa atualizar plano, colisores, apoios e exportação. Quando `wearRatio` for override explícito, resolver sua precedência com o perfil de condição; não resetar silenciosamente nem duplicar efeito.

## 12. Especificação das 12 famílias

A tabela indica pontos de partida reais e arquétipos propostos. Os identificadores exatos dos arquétipos novos devem ser normalizados contra enums e presets existentes. Preservar medidas e funcionalidades atuais mesmo quando não listadas abaixo. Cada família deve migrar schema, defaults, presets, restrições, randomizador, gerador, API, UI e exportação na mesma fatia.

### 12.1. Cadeira — `furniture.chair`

- **Atuais:** `baseStyle`, `upholstery`, `backStyle`, `seatWidthMeters`, `seatDepthMeters`, `seatHeightMeters`, `seatThicknessMeters`, `backHeightMeters`, `backTiltDegrees`, `hasArms`, `armHeightMeters`, `legWidthMeters`, `legTiltDegrees`, `hasStretcher`, `hasHardware` e materiais.
- **Compartilhados:** dimensões funcionais do assento, encosto quando ativo, braços quando compatíveis, material slots e condição.
- **Arquétipos:** quatro pés, pedestal, cápsula, tubular, monolítico, trono, orgânico, dobrável e giratório; aproveitar `bases.ts` e `back-and-arms.ts`.
- **Específicos:** espessura e abertura da cápsula; raio de tubo; perfil do pedestal; entalhes; trançado; engrenagens e módulos luminosos opcionais.
- **Encaixes:** seat-top, seat-bottom, seat-perimeter, back-anchor, arm-left/right, ground contacts. Preservar área útil e evitar braço/encosto flutuante.
- **Aceite:** dimensões mantidas na troca de designs compatíveis; todos os presets atuais reproduzíveis; suporte válido e materiais editáveis; mudança artística não troca arquétipo.

### 12.2. Mesa — `furniture.table`

- **Atuais:** `topShape`, `baseStyle`, `widthMeters`, `depthMeters`, `heightMeters`, `topThicknessMeters`, `cornerRadiusMeters`, `bevelMeters`, `legProfile`, `legWidthMeters`, `legInsetMeters`, `legTiltDegrees`, `legTaperRatio`, `pedestalRadiusRatio`, `hasApron`, `hasCrossbar`, `hasHardware` e materiais.
- **Compartilhados:** dimensões úteis, espessura do tampo, superfície de apoio.
- **Arquétipos:** quatro pés, pedestal, cavalete, tubular, monolítico, orgânico, tampo com estrutura modular. Reusar `supports.ts`.
- **Específicos:** friso perimetral, perfil de pés, entalhe, encaixes, módulos de iluminação ou painel solar somente em modelos adequados.
- **Encaixes:** tampo inferior, bordas, travessas, áreas de apoio dos pés, superfície superior. Altura livre para pernas; pedestal não excede área útil indevidamente.
- **Aceite:** regra atual de tampo quadrado/redondo migrada de `recipe.patch` para domínio, com locks e diagnóstico; sem colisão de travessas; tampo sempre apoiado.

### 12.3. Estante — `furniture.shelf`

- **Atuais:** `frameStyle`, largura/profundidade/altura, `panelThicknessMeters`, `shelfCount`, `columnCount`, `hasBackPanel`, `baseClearanceMeters` e materiais.
- **Compartilhados:** envelope, quantidade de prateleiras/colunas, espessura e áreas úteis.
- **Arquétipos:** painel, tubular, modular, suspensa, ramificada.
- **Específicos:** módulos retro com frisos/luz, perfis tubulares, trançados, ornamentação lateral, ramificações.
- **Encaixes:** suportes de prateleira, quadro, fundo, pés, parede em suspensos; volumes livres de cada nicho.
- **Aceite:** prateleiras não atravessam a moldura; quantidade e espaçamento válidos; apoios recalculados após dimensões; lógica suspensa sem grounding obrigatório.

### 12.4. Armário — `furniture.cabinet`

- **Atuais:** dimensões, `panelThicknessMeters`, `doorCount`, `drawerCount`, `shelfCount`, `gapMeters`, `doorAngleDegrees`, `drawerExtensionRatio` e materiais.
- **Compartilhados:** envelope, interior, módulos de armazenamento e movimento.
- **Arquétipos:** painéis, carcaça moldada, modular, entalhado; portas e gavetas como subcomponentes.
- **Específicos:** frisos, dobradiças, puxadores, entalhes, relevos, ventilação, iluminação.
- **Encaixes:** eixos de dobradiça, trilhos de gaveta, prateleiras, frontal, base. Reservar volumes de abertura e extensão.
- **Aceite:** sem atravessamento indevido em estados fechado/aberto; pivôs preservados; frisos não bloqueiam puxadores; migração de presets completa.

### 12.5. Monitor — `electronics.monitor`

- **Atuais:** `displayType`, `diagonalInches`, `aspectRatio`, `bezelMeters`, `bodyDepthMeters`, `curvatureRadiusMeters`, `standStyle`, `armModel`, `monitorCount`, orientação e offsets/yaw/gap de telas 1–3, `standHeightMeters`, `tiltDegrees`, `hasHood`, `screenState`, `screenColor` e materiais.
- **Compartilhados:** tamanho da área de exibição, proporção, configuração de suporte, inclinação e orientação quando aplicáveis.
- **Arquétipos:** CRT, painel plano, cápsula, terminal industrial; projeção/holograma e monitor arcano somente se implementados como novas estratégias de exibição. Reusar `screen-geometry.ts` e `stand-geometry.ts`.
- **Específicos:** curvatura CRT, espessura da carcaça, friso, antena, grade, painel de botões, cabos e iluminação. Não aplicar todos os módulos a todos os monitores.
- **Encaixes:** screen-opening, rear-mount, stand-top, arm-head, cable-port. Validar múltiplos monitores e rotação retrato/paisagem.
- **Aceite:** preservar ergonomia de braços, distância entre telas, resumo de presets salvos, emissão/transparência e exportação. Testar `displayType: retro-futurist` com e sem antigo `style: retro-futurist`.

### 12.6. Geladeira — `appliances.refrigerator`

- **Atuais:** `layout`, dimensões, `wallThicknessMeters`, `freezerRatio`, `shelfCount`, `handleStyle`, `hasDispenser`, `doorAngleDegrees` e materiais de esmalte/interior/vedação/metal.
- **Compartilhados:** envelope, espessura, compartimentos e abertura.
- **Arquétipos:** gabinete, cápsula, industrial modular, câmara fantástica (futuro).
- **Específicos:** curvas de carcaça, frisos, válvulas, tubulações, ventilação, mostradores e sistemas fictícios de conservação.
- **Encaixes:** dobradiças, puxadores, prateleiras internas, vedação e módulos externos.
- **Aceite:** portas mantêm folga, interior não desaparece sem regra de LOD, dobradiças e puxadores se movem juntos; compatibilidade histórica/ficcional explícita.

### 12.7. Barril — `containers.barrel`

- **Atuais:** `variant`, `profileCurve`, `heightMeters`, `endRadiusMeters`, `bulgeRatio`, `wallThicknessMeters`, `staveCount`, `staveGapMeters`, `bandCount`, largura/espessura de bandas, `topStyle` e materiais.
- **Compartilhados:** envelope radial, espessura, fechamento e capacidade geométrica indicativa.
- **Arquétipos:** aduelas de madeira, tambor metálico, cápsula, reservatório técnico.
- **Específicos:** aduelas e aros para cooperagem; reforços e válvulas para tambor; frisos, indicadores e material da cápsula.
- **Encaixes:** topo, base, bandas ao longo do perfil, porta de válvula. Testar tampa, parede e continuidade da superfície.
- **Aceite:** decisão aduelas/carcaça pertence ao arquétipo. PS1 pode representar aduelas com textura e malha simples sem perder a identidade de madeira. Nenhum parâmetro de aduelas deve ser editável em cápsula se não produzir efeito.

### 12.8. Garrafa — `containers.bottle`

- **Atuais:** altura, raio do corpo/gargalo, `neckHeightRatio`, `wallThicknessMeters`, `profile`, `material`, `capStyle`, `fillRatio`, `hasLabel`, `labelStyle`, `glassOpacity`, `liquidColor`, `liquidGlow`, cores e aparência.
- **Compartilhados:** envelope, gargalo e fechamento, volume útil quando aplicável.
- **Arquétipos:** revolução, angular, orgânico, recipiente técnico. Tampa, rótulo e líquido independentes.
- **Específicos:** moldura cromada, membrana, reforços, runas, material translúcido.
- **Encaixes:** gargalo/tampa, superfície do rótulo, volume de líquido. Líquido não pode atravessar paredes; controlar transparência/ordem de render.
- **Aceite:** nível de líquido, rótulo, tampa e opacidade coerentes; GLB preserva alpha mode BLEND quando apropriado; OBJ documenta limitações de material.

### 12.9. Caixa — `containers.crate`

- **Atuais:** `variant`, dimensões, `wallThicknessMeters`, `slatCount`, `slatGapMeters`, `lidStyle`, `lidAngleDegrees`, `hasReinforcements` e materiais.
- **Compartilhados:** envelope, volume interno, tampa e fechamento.
- **Arquétipos:** tábuas, chapa metálica, carcaça moldada, baú, caixa modular.
- **Específicos:** ripas, travessas, frisos, ferragens, travas, painéis, relevos, remendos.
- **Encaixes:** bordas, dobradiças, alças, base, região de empilhamento; reservar abertura da tampa.
- **Aceite:** caixa aberta preserva espaço interno, reforços não obstruem tampa, empilhamento e grounding válidos; sem escolhas de ripas em carcaça lisa sem significado.

### 12.10. Banco de praça — `street.park-bench`

- **Atuais:** `frameStyle`, largura, profundidade/altura do assento, altura/inclinação do encosto, `seatSlatCount`, `backSlatCount`, `slatGapMeters`, `hasArms` e materiais.
- **Compartilhados:** área de assento, altura, encosto e suporte.
- **Arquétipos:** ripado, monolítico, tubular, modular, orgânico.
- **Específicos:** jardineira integrada, frisos, iluminação, braços esculpidos, estrutura ramificada.
- **Encaixes:** apoios laterais, assento, encosto, braços, módulos opcionais.
- **Aceite:** assento livre, ripas com espaçamento válido e apoiadas, jardineira fora da região de uso; dimensões comuns preservadas.

### 12.11. Lixeira urbana — `street.street-bin`

- **Atuais:** `variant`, dimensões, espessura, `slotCount`, `mountHeightMeters`, `lidStyle`, `lidAngleDegrees`, `hasLiner`, materiais e cores.
- **Compartilhados:** envelope, volume interno, acesso e tampa.
- **Arquétipos:** cilíndrica, gabinete, pedestal, cápsula, compartimentos modulares.
- **Específicos:** sensores, módulos de coleta, frisos, sinalização, abertura de descarte, compactação fictícia.
- **Encaixes:** base, tampa, dobradiça, liners, aberturas, fixação suspensa/parede.
- **Aceite:** aberturas funcionais, revestimento dentro da carcaça, tampa sem atravessamento, instalação de chão/parede coerente; não permitir sensor decorativo bloqueando abertura.

### 12.12. Poste de iluminação — `street.street-light`

- **Atuais:** `headStyle`, `mountStyle`, `heightMeters`, `baseRadiusMeters`, `poleRadiusMeters`, `taperRatio`, `armCount`, `armReachMeters`, `headWidthMeters`, `emissionStrength` e materiais.
- **Compartilhados:** altura, base, suporte, quantidade/alcance de braços quando ativo, cabeçote e emissão.
- **Arquétipos:** coluna, braço curvo, arco, pedestal, ramificado; cabeçote com luminária, lanterna, painel ou cristal como componente.
- **Específicos:** cabeçote cápsula, frisos, lanternas com ferro/latão, tubulações, módulos de sinalização, painel solar e suporte, ramificações, cristais.
- **Encaixes:** ground/base, pole-top, arm-root, arm-tip, head-mount, solar-mount, cable-path.
- **Aceite:** braços conectados, cabeçote orientado, painel solar com suporte próprio e sem atravessar a luminária, emissão por material; sem iluminação dinâmica cara por padrão.

## 13. Catálogo dos 34 designs

Usar os 34 PNGs de `PropCraft_34_Estilos_Referencias.zip` como pranchas de brainstorm. São referências geradas, não assets 3D existentes nem reconstituições históricas rigorosas. Cada perfil precisa de silhueta, materiais e lógica de construção reconhecíveis mesmo sem cor. Não reproduzir exageros de adereços em todas as variantes; privilegiar proporções funcionais, clareza e materiais plausíveis. As pranchas são distribuídas separadamente; não incorporar 90 MB ao bundle WebGL por padrão. Se incluídas em docs, usar previews otimizadas e manter PNGs originais como material externo.

| # | ID canônico proposto | Linguagem formal / materiais | Componentes e técnicas | Referência PNG |
|---:|---|---|---|---|
| 01 | atompunk | cápsulas, pedestais, esmalte, cromo, vidro aqua, formas Space Age | loft, revolução, moldura contínua, indicadores, grades | 01_atompunk_space_age.png |
| 02 | steampunk | madeira, latão, cobre, couro, mecanismos vitorianos | tubos, válvulas, engrenagens, rebites, perfis torneados | 02_steampunk.png |
| 03 | cyberpunk | painéis angulares, carcaças modulares, tecnologia urbana | cabos, conectores, módulos luminosos, painéis/grades | 03_cyberpunk.png |
| 04 | solarpunk | formas naturais, madeira, bambu, fibras, energia sustentável | trançados, painéis solares, suporte de plantas, sweep | 04_solarpunk.png |
| 05 | dieselpunk | aço, volumes robustos, motores, instrumentos 1920–1940 | rebites, chapas, válvulas, mostradores, revolução | 05_dieselpunk.png |
| 06 | cassette-futurism | CRT, teclas físicas, carcaças analógicas 1970–1980 | painéis rebaixados, grades, botões, display e cabos | 06_cassette_futurism.png |
| 07 | biopunk | membranas, tecidos fictícios, formas biomecânicas | loft, ramificação, membranas, SDF futuro | 07_biopunk.png |
| 08 | clockpunk | mecanismos renascentistas, madeira, bronze | engrenagens, molas, contrapesos, revolução | 08_clockpunk.png |
| 09 | clean-futurism | superfície contínua, vidro, carcaça limpa | loft, frisos discretos, módulos embutidos | 09_clean_futurism.png |
| 10 | industrial-sci-fi | equipamento utilitário espacial, juntas e travas | chapas modulares, alças, dutos, sinalização | 10_industrial_scifi_used_future.png |
| 11 | y2k-futurism | volumes fluidos, plástico translúcido, prata e cores | loft, carcaças, botões e lentes | 11_y2k_futurism.png |
| 12 | scrap-punk | peças reaproveitadas, assimetria, reparos | módulos remendados, ferragens, deformação controlada | 12_scrap_punk_post_apocalyptic.png |
| 13 | art-deco | simetria, formas escalonadas, mármore, metais | frisos, extrusão, motivos radiais, padrão geométrico | 13_art_deco.png |
| 14 | art-nouveau | linhas sinuosas, flora, vitrais, madeira | curvas, ornamentos foliares, sweep e loft | 14_art_nouveau.png |
| 15 | brutalism | volumes maciços, concreto, geometria austera | painéis espessos, recortes, CSG seletivo | 15_brutalism.png |
| 16 | bauhaus | tubos metálicos, geometria funcional, cores primárias | primitivas, sweep tubular, painéis simples | 16_bauhaus.png |
| 17 | mid-century-modern | pés inclinados, madeira, formas elegantes | loft, painéis, perfis de pés e laminados | 17_mid_century_modern.png |
| 18 | memphis-design | assimetria, padrões e cores vibrantes | primitivas, extrusão, padrões gráficos | 18_memphis_design.png |
| 19 | scandinavian | madeira clara, tecidos e funcionalidade | painéis, perfis, revolução e estofamento | 19_scandinavian.png |
| 20 | japandi | formas baixas, madeira/bambu, simplicidade | encaixes, trançado, painéis e perfis | 20_japandi.png |
| 21 | baroque-rococo | curvas, entalhes, conchas, dourado e tecidos | ornamentação, pés curvos, relevo, sweep | 21_baroque_rococo.png |
| 22 | gothic | arcos ogivais, madeira escura, ferro e vitrais | arcos, tracery, entalhes e molduras | 22_gothic.png |
| 23 | industrial | aço, tubos, madeira bruta, oficina | chapas, ferragens, perfis, válvulas | 23_industrial.png |
| 24 | rustic-farmhouse | madeira, fibras, artesanato e cerâmica | painéis, trançados, deformações leves | 24_rustic_farmhouse.png |
| 25 | brazilian-modernism | madeira tropical, couro, palhinha, curvas | loft, perfis curvos, estofamento e trançado | 25_modernismo_brasileiro.png |
| 26 | medieval | tábuas, aduelas, ferro, couro e cordas | ferragens, encaixes, painéis e revolução | 26_medieval.png |
| 27 | high-fantasy | artefatos ornamentados, magia, cristais | runas, cristais, molduras e metais | 27_high_fantasy.png |
| 28 | elven | curvas naturais, linhas delicadas, folhas | ramificação, loft, sweep e relevo foliar | 28_elfico.png |
| 29 | dwarven | pedra e metal robustos, entalhes angulares | extrusão, chanfros, motivos geométricos | 29_anao_dwarven.png |
| 30 | dark-fantasy | formas sombrias, decadência, ferro e pedra | ornamentos, desgaste, deformações, cristais | 30_dark_fantasy.png |
| 31 | fairy-fantasy | cogumelos, flores, folhas, raízes | ramificação, loft, superfícies implícitas futuras | 31_fairy_fantasy.png |
| 32 | ancient-mythological | pedra, cerâmica, bronze e motivos de culturas antigas | revolução, colunas, padrões e baixos-relevos | 32_mitologico_civilizacoes_antigas.png |
| 33 | magipunk | mecanismos arcanos, cristais energéticos, runas | painéis, cristais, tubos, módulos emissivos | 33_magipunk_arcanepunk.png |
| 34 | aquatic-atlantean | conchas, coral, madrepérola e formas marinhas | ramificação, loft, revolução, SDF futuro | 34_aquatico_atlante.png |

### 13.1. Prioridade de expansão

Após a fundação: P1 = Atompunk, Steampunk, Cyberpunk, Solarpunk, Medieval, Industrial, Cassette Futurism, Clean Futurism, Art Déco, Industrial Sci-Fi. P2 = Scrap Punk, Dieselpunk, High Fantasy, Mid-Century, Brutalismo, Bauhaus, Escandinavo, Rústico, Magipunk, Y2K, Memphis, Modernismo brasileiro. P3 = Gótico, Art Nouveau, Barroco/Rococó, Élfico, Dwarven, Dark Fantasy, Japandi, Clockpunk, Fairy Fantasy, Mitológico, Biopunk, Atlante. Ordem proposta por reuso/complexidade, não popularidade; revisar após pilotos.

### 13.2. Matriz de compatibilidade inicial (proposta)

`C` = conceitualmente compatível; `A` = adaptação significativa; `N` = não recomendado. Nenhuma célula equivale a implementação concluída. Converter em registro de capacidades verificadas à medida que houver suporte real.

| Família | Atompunk | Steampunk | Cyberpunk | Solarpunk | Medieval | Brutalismo | Élfico | Biopunk |
|---|---|---|---|---|---|---|---|---|
| Cadeira | C | C | C | C | C | C | C | A |
| Mesa | C | C | C | C | C | C | C | A |
| Estante | C | C | C | C | C | C | C | A |
| Armário | C | C | C | C | C | C | C | A |
| Monitor | C | A | C | C | N | A | A | C |
| Geladeira | C | A | C | C | A | A | A | C |
| Barril | C | C | C | C | C | A | A | C |
| Garrafa | C | C | C | C | C | A | C | C |
| Caixa | C | C | C | C | C | C | C | C |
| Banco | C | C | C | C | C | C | C | A |
| Lixeira | C | C | C | C | A | C | A | A |
| Poste | C | C | C | C | C | C | C | C |

Um monitor medieval não precisa ser implementado. Se houver demanda, uma alternativa mágica pertence a um perfil ficcional explicitamente descrito, não a uma falsa reconstituição histórica. A mesma lógica vale para geladeira, sensores e iluminação elétrica. Para todos os outros designs, registrar `planned` até existir perfil por família, arquétipo, componente e teste.

## 14. Pilotos e perfis iniciais

Executar primeiro uma fatia vertical de cadeira, depois monitor e poste; não iniciar 34 designs simultaneamente. O Atompunk existente é o caso de migração; uma segunda identidade valida a extensibilidade antes de migrar as outras nove famílias. Os designs seguintes podem entrar como pilotos experimentais internos, sem anunciar suporte integral.

### 14.1. Cadeira

| Perfil | Construção | Parâmetros específicos ativos | Regras |
|---|---|---|---|
| Atompunk | cápsula ou pedestal, carcaça arredondada, estofamento e friso | abertura/espessura de carcaça, raio de pedestal, curvatura de perfil, largura de moldura, costuras | preservar assento e área livre; cromo configurável |
| Steampunk | madeira/tubos, estofamento, ferragens mecânicas | raio de tubo, quantidade/diâmetro de rebites, engrenagens opcionais, couro e ornamentação | engrenagens justificadas por mecanismo ou ornamento explícito; não invadir área de uso |
| Cyberpunk | estrutura angular, módulos eletrônicos opcionais | angularidade de painel, cabos, faixa emissiva, montagem modular | não tornar a cadeira apenas uma cadeira normal com neon; preservar ergonomia |
| Solarpunk | estrutura de bambu ou madeira, assento trançado | raio de fibra, espaçamento, padrão, curvatura de suporte | fibra não atravessa assento; plantas opcionais fora da área útil |
| Barroco (futuro) | pés curvos, entalhe e estofamento | motivo, profundidade, densidade, perfil, costura | ornamento aderente e orçamento geométrico |

### 14.2. Monitor

- Atompunk: cápsula CRT, bezel contínuo, controles analógicos, lente e suporte pedestal; permitir variações históricas e futuristas existentes, sem perder setups multi-tela.
- Steampunk: terminal com carcaça de madeira/latão e instrumentos analógicos fictícios, se suportado; evitar adicionar tubulação em área de tela.
- Cyberpunk: carcaça modular, telas e painéis, cabo com conexão real a sockets, suportes independentes.
- Solarpunk: carcaça reparável de madeira/bioplástico, baixo consumo como identidade visual; não presumir painel solar em todo monitor.
- Teste-chave: manter diagonal, orientação e parâmetros de tela ao trocar design compatível; alternar PBR/PS1 sem perder módulos autorais.

### 14.3. Poste

- Atompunk: coluna arredondada, cabeçote cápsula, friso e lente âmbar configuráveis.
- Steampunk: coluna e lanterna de ferro/latão, tubos/ornamentos e mecanismos aparentes coerentes.
- Cyberpunk: coluna angular, cabeçote modular, cabos e sinalização emisiva opcional.
- Solarpunk: coluna natural ou reciclável, braço curvo, módulo solar com suporte inclinado; vegetação opcional e sem bloquear iluminação.
- Teste-chave: alterar altura/alcance/quantidade de braços, recalcular sockets e módulos; nenhuma peça flutuante ou atravessamento indevido; reduzir LOD preservando silhueta.

### 14.4. Critério visual

Gerar pranchas de comparação para os pilotos com mesma câmera, fundo neutro, escala comparável e PBR. Capturar também PS1, wireframe, LOD0/1/2 e detalhes de encaixes. Revisar se silhueta é reconhecível em monocromático, materiais são distintos, objetos são funcionais e cada parâmetro específico gera efeito. Screenshots são evidência complementar, não substituem testes geométricos.

## 15. Interface e experiência de edição

Manter viewport dominante e padrão atual de catálogo + inspetor lateral. Não redesenhar toda a aplicação. Adaptar `ui/inspectors/parameter-inspector.ts`, `ui/catalog/catalog-panel.ts`, `ui/studio/studio-shell.ts` e diálogos necessários ao contrato efetivo.

```text
Personalização
  Família: Cadeira
  Modelo / preset: Space Age Pod
  Design: Atompunk
  Representação: Realistic PBR
  Arquétipo: Cápsula
  Conservação: Novo
  LOD: 0 / 1 / 2

  Modelos | Geometria | Estrutura | Aparência
    Dimensões compartilhadas
      Largura do assento [lock] [valor / slider]
      Profundidade        [lock] [valor / slider]
      Altura              [lock] [valor / slider]
    Arquétipo: Cápsula
      Abertura, espessura, curvatura
    Módulos
      Pedestal [obrigatório]
      Moldura [ativo/inativo]
      Estofamento [ativo/inativo]
    Materiais
      Carcaça, friso, assento, ferragens
    Condição
      Desgaste e parâmetros implementados
```

Requisitos:

- Seletores separados de família, design, arquétipo e estilo artístico; status de suporte e incompatibilidades visíveis, sem opções aparentemente funcionais quando planejadas.
- Controles produzidos exclusivamente do schema efetivo. Não replicar enum ou limites em DOM. Usar unidade, descrição, valores, condições e diagnósticos do contrato.
- Agrupar parâmetros compartilhados, arquétipo, módulos ativos, materiais e condição nas abas existentes. Mostrar avançados sob acordeão; manter leitura clara e evitar poluição.
- Atualização em tempo real, sem botão obrigatório de aplicar. Coalescer alterações rápidas; exibir preview simplificado se necessário. Preservar foco e posição do scroll durante mudanças.
- Locks por campo/grupo com paths canônicos. Reset por campo, grupo e design. Exibir origem do valor (preset/default/override) quando útil.
- Troca de estilo recupera valores específicos anteriores; informar se arquétipo precisou mudar ou se um lock impede transição. A UI deve mostrar o candidato inválido como erro sem destruir a última malha válida.
- Desabilitar campos derivados ou sem efeito, ocultar controles de componentes inativos. Acessibilidade, teclado, toque, foco visível, contraste e feedback em português.
- Não usar imagens do brainstorm como preview do gerador; identificá-las como referência. Não adicionar dependência de rede para UI funcionar.

## 16. API, presets persistentes e exportação

### 16.1. API de agentes

Adaptar o registro central (`core/agent-api.ts`, handlers em `agent/commands.ts`) por módulos de comandos, preservando a fronteira headless. Verificar se nomes já existem antes de introduzir novos. Manter aliases/contratos compatíveis quando possível.

| Comando (proposta) | Entrada essencial | Saída/efeito |
|---|---|---|
| design.list | família/status opcionais | designs e disponibilidade |
| design.describe | designId, familyId? | perfil, versões, parâmetros e recursos |
| design.compatibility | contexto parcial/completo | combinações, motivos e alternativas |
| archetype.list | familyId, designId? | estruturas compatíveis |
| family.describe | familyId + contexto opcional | schema efetivo, defaults, presets; chamada antiga compatível |
| component.list | contexto | módulos disponíveis |
| component.describe | type, context | schema, encaixes, limites |
| component.attach | instanceId, type, attachmentId, parameters | transação de montagem |
| component.remove | instanceId | remoção ou erro para obrigatório |
| recipe.resolve | receita/patch | resultado normalizado, schema, plano, diagnósticos sem alterar sessão |
| recipe.switchDesign | designId, política de transição | candidato validado e commit |
| recipe.patch | campos V2 e overrides por path | atualização transacional |
| recipe.migrate | receita histórica | receita migrada, relatório de diferenças |
| session.resetParameters | escopo, política de locks | restauração de defaults efetivos |
| asset.inspect | filtros de partes/metadata | bounds, sockets, apoios, métricas, colisões |
| asset.validate | receita/asset ativo | diagnósticos estruturados |

Schemas de comandos devem ser serializáveis: condições executáveis internas são traduzidas em metadados de visibilidade/editabilidade atuais e dependências declaradas, não funções JavaScript vazando para JSON. Cada comando tem teste headless de sucesso e erro. Nenhuma dependência de WebGL, screenshot ou clique. Bridge HTTP/SSE e MCP (quando existentes) são adaptadores finos; não reimplementar regras de negócio. Toda alteração de contrato deve atualizar protocolo e documentação.

### 16.2. Diagnósticos exemplares

```json
{
  "code": "COMPONENT_ATTACHMENT_CONFLICT",
  "severity": "error",
  "path": "parameters.components.seat-perimeter-trim.thicknessMeters",
  "relatedPaths": ["parameters.shared.seatWidthMeters", "parameters.archetype.shellThicknessMeters"],
  "message": "O friso não cabe na borda do assento com a espessura escolhida.",
  "hint": "Reduza a espessura do friso ou aumente a borda disponível. A cadeira anterior foi preservada."
}
```

Adicionar códigos consistentes para versão incompatível, design não implementado, arquétipo incompatível, chave duplicada, ciclo de dependência, lock conflitante, material incompatível, encaixe ausente, colisão, orçamento excedido e exportação limitada. Não usar o exemplo literalmente se o caminho canônico real for diferente.

### 16.3. Exportação e persistência

- JSON: receita V2 versionada, configurações autorais e/ou snapshot resolvido, IDs estáveis, seed, parâmetros e versões. Validar round-trip real. Preservar dados desconhecidos quando migração exigir backup; não executar conteúdo importado.
- GLB: geometria, normais, UV, hierarquia, transformações, materiais, alpha mode e emissão suportados. Validar partes móveis/pivôs e metadados relevantes via extras quando compatível.
- OBJ/MTL: geometria e materiais suportados; documentar limites de emissividade, transparência, hierarquia e animação. Não afirmar equivalência visual perfeita com shader PS1/PBR.
- HTML: preservar apresentação exportável existente, sem HTML não sanitizado; receita pode ser incluída com segurança e sem dependência externa obrigatória.
- Presets do usuário: migrar coleção e receitas de forma transacional; manter IDs, nomes, descrição, resumo de monitor e locks. Backup antes de sobrescrever armazenamento local. Importar lote com relatório por entrada; definir atomicidade (preferir validação prévia e commit integral, ou opção explícita de import parcial).
- Exportação deve usar o mesmo resultado efetivo do gerador; não aplicar regras de design escondidas somente no renderer. Se um efeito é específico da viewport, declarar a diferença.

## 17. Desempenho e gestão de recursos

### 17.1. Invalidação incremental

A propriedade `affects` atual (`geometry`, `material`, `both`) é a base. Complementar com dependências de parte/componente e flags de textura, transform, montagem, metadata/validação. Começar com caminho simples de atualização de materiais; só introduzir cache/DAG mais complexo após medição.

| Mudança | Recalcular |
|---|---|
| Cor, roughness, metalness, emissão | material/texture keys pertinentes; não regerar malha |
| Padrão de textura | texturas dependentes, material; UV se contrato exigir |
| Dimensão de assento | assento, apoios, braços, friso, bounds e validação |
| Raio de engrenagem | engrenagem, encaixe e colisão local |
| Densidade de rebites | conjunto de rebites e métricas |
| Altura do poste | coluna, posições de braços/cabeçote, sockets e bounds |
| Design/arquétipo | contexto, schema, plano e partes afetadas |
| Estilo artístico/LOD | política de tesselação e materiais; manter receita autoral |

```mermaid
flowchart LR
    SeatWidth[seatWidthMeters] --> Seat[seat geometry]
    SeatWidth --> Legs[leg placement]
    SeatWidth --> Arms[arm placement]
    SeatWidth --> Trim[perimeter trim]
    Seat --> Supports[support surfaces]
    Legs --> Contacts[ground contacts]
    Arms --> Validation[assembly validation]
    Trim --> Validation
    SeatColor[seat color] --> Material[seat material]
```

### 17.2. Cache, concorrência e descarte

- Chaves de cache incluem entradas efetivas pertinentes, versão de algoritmo, ID de componente, seed, LOD e política artística. Serialização estável, não depender de ordem arbitrária de objetos. Separar cache de malha e material/textura.
- Não mutar buffers compartilhados em cache; ownership explícito e descarte quando o último consumidor liberar. Limites de memória e política de evicção; medir hits/misses.
- Coalescer eventos de slider e cancelar trabalho obsoleto por revisão. Resposta atrasada não pode sobrescrever edição mais recente. Commit transacional após validação.
- Web Workers para tarefas pesadas somente após provar necessidade; transferir buffers quando possível sem invalidar cache compartilhado. Código headless facilita worker, mas não exige introduzi-lo no primeiro PR.
- Durante arraste, preview de menor detalhe quando necessário; ao soltar, reconstruir LOD solicitado. Nunca exportar preview temporário sem sinalização.
- Three.js: descartar geometrias, materiais e texturas substituídos após troca bem-sucedida, respeitando recursos compartilhados; não recriar cena/câmera inteira. Testar sessão longa com mudanças repetidas.
- Evitar centenas de draw calls por ornamentos repetidos; mesclar malhas ou usar instancing na camada apropriada quando não comprometer exportação, IDs e edição. Baked normal map/textura em LOD baixo para microdetalhes quando suportado.

### 17.3. Metas preliminares, não benchmarks observados

| Operação | Meta candidata |
|---|---:|
| Alteração simples de cor | até 16 ms de processamento principal, sem incluir GPU/latência não medida |
| Atualização de componente simples | até 50 ms |
| Regeneração de prop simples | até 100 ms |
| Prop intermediário | até 250 ms |
| Preview complexo | até 500 ms |
| Manipulação de viewport | 30–60 FPS quando hardware permitir |

Medir geração headless separadamente de upload GPU, renderização e exportação. Registrar máquina, navegador, resolução, seed, família, LOD, triângulos, partes, materiais, draw calls, tempo p50/p95 e memória. Comparar baseline e pós-refatoração sob condições idênticas. Não transformar metas em afirmações de desempenho; ajustar budgets após dados reais e aprovação. Priorizar máquinas modestas e estabilidade, não apenas FPS em máquina potente.

## 18. Plano de testes e gates

### 18.1. Baseline e regressão

Antes de modificar contratos, gerar fixtures para cada uma das 12 famílias, todos os presets oficiais existentes, seeds representativas e LOD0/1/2. Não alterar fixtures apenas para aceitar regressões. Separar hashes de geometria de métricas temporais e do estado de viewport. Para receitas históricas, comparar parâmetros normalizados, estrutura, material, IDs, hierarquia, sockets, bounds, grounding e export. Se a migração não reproduzir o resultado esperado, preservar caminho legado ou documentar e obter aceite da diferença.

| Categoria | Casos mínimos |
|---|---|
| Contratos | tipos corretos, paths, unidades, versões, IDs únicos, imports inválidos, NaN/Infinity e limites |
| Composição | schemas por design/arquétipo; duplicatas, conflitos de limites, dependências faltantes/cíclicas |
| Transições | ida e volta entre designs; PBR → PS1 → PBR; preservar shared, locks, overrides e último asset válido |
| Parâmetros | cada controle ativo altera saída relevante; inativos não geram efeito; derivados não editáveis |
| Presets | todos os oficiais existentes; aplicação, edição, save/load, import v1/v2 e coleções |
| Randomização | seeds iguais, estabilidade de sub-seeds, locks, grupos, visibilidade, editabilidade, falha bounded |
| Arquétipos | silhueta e partes essenciais preservadas entre representações e LOD |
| Componentes | unidade, bounds, UV, encaixes, LOD, desmontagem e ativação |
| Colisão | contato intencional versus proibido, AABB falso positivo, pivôs rotacionados, portas/gavetas |
| Geometria | arrays finitos, índices, degeneração, winding, normais, UV, partes, bounds globais |
| Materiais | cor/roughness/wear respeitados; defaults de design; clearcoat; transparência/emissão |
| Export | GLB, OBJ/MTL, JSON e HTML; round-trip, hierarquia, transform e metadados |
| API | contratos serializáveis, comandos positivos/negativos, transações, erros em português |
| UI | schema dinâmico, teclado, foco, reset, locks, controles ativos, preview em tempo real |
| Performance | mudança só de material não recria malha, cancelamento de revisão antiga, descarte, cache bounded |
| Segurança | imports hostis, tamanhos excessivos, chaves inesperadas, HTML sanitizado e limites de recursos |
| Arquitetura | direção de imports, ausência de ciclos, sem Three.js/DOM em geração, gates existentes |

### 18.2. Estratégia de amostragem

A combinação bruta de 12 famílias × 34 designs × 4 representações × 3 LODs × 5 seeds resulta em 24.480 casos teóricos antes de condições/arquétipos. Não executar indiscriminadamente combinações planejadas ou incompatíveis. Em CI rápida: todos os contratos e presets suportados, regressões históricas, matriz pequena de pilotos e seeds de borda. Suíte ampliada: matriz de suporte real, seeds adicionais, valores extremos, combinações pairwise e testes de export. Testes visuais em sessão WebGL real, uma por vez conforme `AGENTS.md`; snapshots com câmera e luz fixas. Não substituir testes determinísticos por inspeção visual.

### 18.3. Casos de aceite explícitos

- T01: receita v1 de cadeira neutra carrega sem perda de valores, material, seed e locks.
- T02: todos os presets retrofuturistas das 12 famílias carregam em modo compatível; fixtures mostram paridade ou diferenças aprovadas.
- T03: monitor com `displayType: retro-futurist` e estilo artístico não retro mantém carcaça e representação após migração.
- T04: cadeira Atompunk → segundo design implementado → Atompunk mantém seat width e recupera espessura de friso; locks válidos permanecem.
- T05: mudar PBR para PS1 não troca design, arquétipo ou valores autorais; LOD simplifica representação sem apagar suporte.
- T06: editar cor/desgaste de carcaça Atompunk tem efeito real; friso e lente podem ser ajustados em seus slots.
- T07: parâmetros de engrenagem só aparecem e geram geometria quando módulo ativo; diâmetro inválido produz diagnóstico; remoção não altera seed de partes independentes.
- T08: impossibilidade de encaixe de módulo obrigatório cancela operação e preserva último asset válido; módulo opcional omitido gera aviso.
- T09: valores de espessura/folga incompatíveis são rejeitados com paths relacionados; lock não é ignorado.
- T10: dois monitores rotacionados ou porta aberta têm bounds globais e sockets coerentes; export mantém transformações.
- T11: cor atualiza material sem mudar hash de malha; slider rápido não aplica revisões antigas.
- T12: import inválido, versão futura e arquivo acima do limite não corrompem sessão/presets salvos.
- T13: `family.describe` apresenta schema efetivo para contexto suportado; UI e API aceitam/rejeitam exatamente os mesmos valores.
- T14: todos os 12 geradores preservam funcionalidade existente; testes de export e LOD continuam passando.
- T15: nenhum perfil `planned` aparece como disponível para geração; nenhum controle visível é inoperante.

### 18.4. Comandos de verificação

Executar conforme scripts existentes e ambiente real:

```bash
git status --short
git rev-parse HEAD
npm ci
npm test
npm run typecheck
npm run lint
npm run build
npm run preview
```

`lint` no package auditado é typecheck, não um linter estilístico independente. Executar o preview para smoke test quando navegador disponível, depois encerrar processo. Registrar resultados por comando, testes falhos, status de build, ambiente e limitações. Não publicar automaticamente; verificar base do Vite, assets relativos e workflow `.github/workflows/ci-pages.yml`. Não declarar aprovação WebGL se navegador indisponível.

## 19. Roadmap de execução

Prioridade P0 = pré-requisito arquitetural; P1 = migração e primeiros designs; P2 = expansão. Fazer commits/revisões pequenos e verificáveis, sem alterações destrutivas. R1–R8 podem ser organizadas em fatias para manter build/UI operantes; não terminar uma fase isolada com aplicação quebrada. A migração V2 pública só deve ser ativada quando os consumidores relevantes estiverem preparados.

| Fase | Prioridade | Entregáveis | Gate de aceite |
|---|---|---|---|
| R0 | P0 | baseline, fixtures, inventário de contratos, matriz de capacidades e plano de migração | estado atual registrado; regressões distinguíveis |
| R1 | P0 | separar design e artistic style, neutral, caminho legado | contextos distintos; receitas antigas não quebram |
| R2 | P0 | registro declarativo de design/arquétipo/capacidades | IDs estáveis; combinações não suportadas rejeitadas |
| R3 | P0 | resolvedor de schemas, defaults, paths, dependências e constraints | testes de composição/visibilidade/editabilidade e ciclos |
| R4 | P0 | contratos V2, migração, locks, snapshots e persistência compatível | import/export/round-trip e fixtures legadas |
| R5 | P0 | modularizar registro e reparadores por família | registry agregador; gates de imports e testes atuais |
| R6 | P0 | resolução de materiais por papel, defaults e overrides | cor e desgaste editáveis; renderer sem decisões de design novas |
| R7 | P0 | extrair molduras, painéis, iluminação e perfis comuns do retrofuturismo | paridade legada; componentes testados e parametrizáveis |
| R8 | P1 | sockets internos, plano de montagem, verificação de encaixes | testes de contato, transform, colisão e falha transacional |
| R9 | P1 | cadeira, monitor e poste como pilotos; segunda identidade experimental quando viável | fatias reais com parâmetros compartilhados/específicos, testes visuais e headless |
| R10 | P1 | migrar outras nove famílias em lotes | todos os presets e recursos existentes preservados |
| R11 | P1 | concluir UI dinâmica, API, catálogo, presets e export; atualizar consumidores em cada fase anterior | nenhum fluxo legado quebrado; UI/API equivalentes |
| R12 | P1 | atualização de materiais sem remalhar; cache/invalidação, concorrência e descarte medidos | benchmarks comparativos e sessão longa sem vazamentos evidentes |
| R13 | P1 | consolidar Atompunk independente em todas as famílias suportadas | design × artistic style, 12 famílias, três LODs, migração e export |
| R14 | P1 | Steampunk e componentes mecânicos | perfis realmente distintos, parâmetros ativos e documentação |
| R15 | P1 | Cyberpunk e componentes eletrônicos | carcaças, cabos, módulos e iluminação coerentes |
| R16 | P1 | Solarpunk e componentes sustentáveis | trançados/painéis solares onde pertinentes, encaixes válidos |
| R17 | P2 | técnicas orgânicas e ornamentais quando necessárias | budgets, robustez e testes de componentes |
| R18 | P2 | demais designs/props, condição ampliada e interoperabilidade CraftSuite | habilitar somente combinações verificadas |

### 19.1. Sequência prática de implementação

- **Marco A — Fundação compatível:** R0–R4 com contrato legado preservado, pelo menos um caso end-to-end e schema resolvido disponível. Sem alterações irreversíveis em dados.
- **Marco B — Componentização:** R5–R8, extração de componentes reais e resolução de materiais. Não criar catálogo de placeholders.
- **Marco C — Pilotos:** R9, começar por cadeira; testar um segundo perfil para demonstrar que o sistema não está acoplado ao Atompunk. Depois monitor e poste. Adaptar inspetor e comandos junto da fatia.
- **Marco D — Migração completa:** R10–R13, demais famílias em ordem de reuso: mesa/banco; estante/armário; barril/garrafa/caixa; lixeira/geladeira. Reavaliar sequência se dependências reais sugerirem outra ordem.
- **Marco E — Expansão:** R14–R18, somente após fundação consolidada e conforme escopo autorizado.

Cada marco deve conter código, testes, documentação e evidências. Caso não seja possível avançar por falta de decisão incompatível, entregar o trabalho seguro e indicar o bloqueio preciso, alternativas e impacto; não substituir funcionalidades por stubs.

### 19.2. Integração futura com CraftSuite

Após estabilizar o PropCraft, criar especificação compartilhada de IDs de design, paletas, materiais, unidades, sockets e metadados para PolyCraft, FloraGen e CharsCraft. Não compartilhar diretamente geradores internos de objetos com edifícios ou personagens por mera conveniência. Reutilizar conceitos e componentes puros comprovados, sem acoplar ciclos de release. Exemplo Solarpunk: arquitetura sustentável no PolyCraft, vegetação no FloraGen, props modulares no PropCraft e roupas/acessórios coerentes no CharsCraft. CraftSuite Docs pode centralizar especificação visual e técnica. Não alterar esses repositórios no escopo atual.

## 20. Critérios de aceite e relatório

### 20.1. Definition of Done da fundação

- [ ] As 12 famílias existentes funcionam, com presets, LOD, exportação e edição preservados.
- [ ] Design e representação artística são dimensões independentes; `retro-futurist` legado tem caminho explícito de compatibilidade.
- [ ] Schema efetivo composto por família, arquétipo, design e componentes, usado de forma única por UI/API/validação/randomização.
- [ ] Parâmetros comuns válidos e locks permanecem ao trocar estilo; parâmetros específicos são recuperáveis durante sessão.
- [ ] Receitas antigas e presets salvos não são perdidos; migração e backup testados.
- [ ] Atompunk usa componentes reais, não somente condicionais globais de estilo; materiais autorais são respeitados.
- [ ] Todos os controles ativos têm efeito verificável; módulos inativos não poluem a edição.
- [ ] Componentes encaixados, geometria finita, partes funcionais, grounding e bounds corretos; conflitos com diagnósticos.
- [ ] Renderizador e exportação consomem resultado efetivo, com diferenças de representação documentadas.
- [ ] Comandos headless para todas as operações de edição, com schemas e testes positivos/negativos.
- [ ] Atualização em tempo real; alterações apenas de material não exigem regeneração de malha; descarte/cancelamento verificados.
- [ ] Typecheck, testes, build e gates de arquitetura executados, resultados documentados.
- [ ] Smoke test WebGL e revisão visual executados quando possível; limitações explicitadas.
- [ ] `README.md`, `ROADMAP.md`, `CHANGELOG.md`, arquitetura, fundação e fichas afetadas atualizados segundo seus papéis.
- [ ] Sem novos arquivos vazios, geradores monolíticos por design, dependências desnecessárias, imports cíclicos ou promessas de estilos não entregues.

### 20.2. Relatório de cada fase (modelo a preencher pelo agente)

```markdown
## Fase Rn — Nome
- Estado: concluída / parcial / bloqueada
- Commit ou diff revisado:
- Objetivo e escopo efetivamente entregue:
- Arquivos criados, alterados e removidos, com responsabilidade:
- Contratos afetados e decisões arquiteturais:
- Compatibilidade e migrações verificadas:
- Testes executados e resultados reais:
- Métricas antes/depois e ambiente:
- Evidência visual (quando aplicável):
- Bugs conhecidos, riscos, exceções e bloqueios:
- Documentação atualizada:
- Critérios de aceite cumpridos e pendentes:
- Próxima fase e dependências:
```

O relatório não deve marcar uma fase concluída por existir interface, screenshot ou enum. A implementação é considerada concluída quando o comportamento está disponível, conectado ao contrato, validado e documentado. Apresentar diferenças e limitações de forma verificável.

### 20.3. Instrução final para o Gemini Neon

Use este documento como contexto técnico e plano de execução, não como autorização para abandonar as regras do repositório. Comece por R0 e implemente a arquitetura incrementalmente. Prefira refatorações locais e reutilização de algoritmos. Se o código real divergir do diagnóstico, priorize a evidência atual, documente a divergência e adapte o plano sem enfraquecer os invariantes. Não reescreva todos os geradores ao mesmo tempo; entregue a primeira fatia funcional antes de escalar. Preserve a experiência atual e a capacidade de exportar os assets. O objetivo não é aumentar a quantidade de arquivos, mas reduzir acoplamento e tornar cada design verdadeiramente procedural e personalizável.

## 21. Fontes e referências

### 21.1. Código e documentação do projeto

A auditoria consultou os seguintes caminhos da branch `main`. Links são pontos de partida; conferir a revisão atual antes da implementação.

- [Repositório](https://github.com/raillen/propcraft) · [Aplicação publicada](https://raillen.com/propcraft/)
- [AGENTS.md](https://github.com/raillen/propcraft/blob/main/AGENTS.md) · [Clean Code](https://github.com/raillen/propcraft/blob/main/docs/CLEAN_CODE.md) · [Arquitetura](https://github.com/raillen/propcraft/blob/main/docs/ARCHITECTURE.md)
- [README](https://github.com/raillen/propcraft/blob/main/README.md) · [Roadmap](https://github.com/raillen/propcraft/blob/main/ROADMAP.md) · [Changelog](https://github.com/raillen/propcraft/blob/main/CHANGELOG.md) · [Fundação](https://github.com/raillen/propcraft/blob/main/docs/props/FOUNDATION.md)
- [Contrato](https://github.com/raillen/propcraft/blob/main/src/model/assets/contract.ts) · [Schema](https://github.com/raillen/propcraft/blob/main/src/model/assets/parameter-schema.ts) · [Validação](https://github.com/raillen/propcraft/blob/main/src/model/assets/validation.ts) · [Compatibilidade](https://github.com/raillen/propcraft/blob/main/src/model/assets/compatibility.ts)
- [Registro de geradores](https://github.com/raillen/propcraft/blob/main/src/generators/registry.ts) · [Geradores](https://github.com/raillen/propcraft/tree/main/src/generators) · [Modelos das famílias](https://github.com/raillen/propcraft/tree/main/src/model/families)
- [Componentes retrofuturistas](https://github.com/raillen/propcraft/blob/main/src/generators/shared/retro-futurist.ts) · [Assembly](https://github.com/raillen/propcraft/blob/main/src/generators/shared/assembly.ts) · [Randomização](https://github.com/raillen/propcraft/blob/main/src/generators/shared/randomizer.ts)
- [Materiais](https://github.com/raillen/propcraft/blob/main/src/rendering/materials/material-library.ts) · [Texturas](https://github.com/raillen/propcraft/blob/main/src/rendering/materials/procedural-textures.ts)
- [Comandos](https://github.com/raillen/propcraft/blob/main/src/agent/commands.ts) · [API central](https://github.com/raillen/propcraft/blob/main/src/core/agent-api.ts) · [Inspetor](https://github.com/raillen/propcraft/blob/main/src/ui/inspectors/parameter-inspector.ts)
- [Presets oficiais](https://github.com/raillen/propcraft/blob/main/src/model/presets.ts) · [Presets salvos](https://github.com/raillen/propcraft/blob/main/src/model/saved-presets.ts) · [Exportadores](https://github.com/raillen/propcraft/tree/main/src/export)
- [Testes](https://github.com/raillen/propcraft/tree/main/tests) · [Teste de retrofuturismo](https://github.com/raillen/propcraft/blob/main/tests/retro-futurist-style.test.ts) · [Package](https://github.com/raillen/propcraft/blob/main/package.json)

### 21.2. Referências técnicas complementares

Referências para consulta durante implementação; conferir compatibilidade com a versão instalada. Não pressupõem adoção de bibliotecas adicionais.

- Three.js: [BufferGeometry](https://threejs.org/docs/#api/en/core/BufferGeometry), [ExtrudeGeometry](https://threejs.org/docs/#api/en/geometries/ExtrudeGeometry), [LatheGeometry](https://threejs.org/docs/#api/en/geometries/LatheGeometry), [TubeGeometry](https://threejs.org/docs/#api/en/geometries/TubeGeometry), [MeshPhysicalMaterial](https://threejs.org/docs/#api/en/materials/MeshPhysicalMaterial), [descarte de recursos](https://threejs.org/manual/en/how-to-dispose-of-objects.html).
- [glTF 2.0 — especificação Khronos](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html): materiais, malhas, hierarquia e exportação.
- [JSON Schema — composição](https://json-schema.org/understanding-json-schema/reference/combining) e [condicionais](https://json-schema.org/understanding-json-schema/reference/conditionals): inspiração para contratos de agentes serializáveis; não confundir com o resolvedor de domínio.
- [TypeScript — TSConfig](https://www.typescriptlang.org/tsconfig/): flags estritas e fronteiras de tipos.
- [MDN — Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API): paralelismo opcional após medição.

### 21.3. Material visual externo

`PropCraft_34_Estilos_Referencias.zip` — 34 pranchas PNG individuais, numeradas e nomeadas, utilizadas como referência visual para o catálogo da seção 13. Fornecer este ZIP junto ao Markdown para que o agente possa consultar os estilos. O presente documento não inclui os binários nem depende deles para compilar ou executar a aplicação.

**Limitações da especificação:** fundamentada em auditoria estática do código, sem execução WebGL ou benchmarks reais. Contratos, faixas novas, nomes de arquivos, metas de desempenho, IDs de design e roadmap são propostas técnicas; validar no repositório e registrar ajustes. Nenhum arquivo do repositório foi modificado durante a elaboração deste documento.
