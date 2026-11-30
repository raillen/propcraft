# Atlas de impacto

Use as rotas do [índice](README.md) para localizar a fonte e abra apenas a ficha ou contrato da sua tarefa. Este mapa liga mudanças aos testes futuros. Os módulos de código abaixo são alvos de arquitetura; o checkout atual contém a documentação.

| ID | Causa da mudança | Fonte canônica | Impacto e evidência |
|---|---|---|---|
| A1 | Novo parâmetro ou preset | [Schema](systems/PARAMETER_SCHEMA.md) | L3, validação, fixture legada, comando e inspetor |
| A2 | Novo encaixe ou pose | [Montagem](systems/MODULAR_SYSTEM.md) | Motor, bounds, reservas, comando e invariantes de LOD |
| A3 | Mudança de seed ou gerador | [Versionamento](systems/RECIPE_VERSIONING.md) | Fixtures, derivações, compatibilidade e export JSON |
| A4 | Novo perfil de material ou estilo | [Visual](visual/README.md) | Slots, UVs, artefatos, miniaturas e validação nos sete perfis |
| A5 | Novo fluxo da UI ou agente | [Comandos](systems/AGENT_API.md) | Registry, revisionamento, adaptadores, acesso por teclado e prova headless |
| A6 | Novo formato ou destino | [Exportação](quality/EXPORT.md) | Conversão de eixo, licenças, round-trip, performance e diagnóstico de perdas |
| A7 | Dependência nova entre módulos | [Arquitetura](ARCHITECTURE.md) | Gate de imports, ADR e caminho de reversão |

O ponto de partida para implementação é a [mesa](props/specs/table.md). Abra contrato comum, motor mínimo e gate antes de repetir regra. Mantenha roteiros de PR por dependência no [roadmap](../ROADMAP.md) e decisões duráveis em [ADRs](decisions/README.md).
