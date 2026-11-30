# Biblioteca técnica | PropCraft

PropCraft é o estúdio de objetos: coisas que ocupam, equipam e decoram o espaço criado pelo PolyCraft e FloraGen. A unidade de produto é uma família procedural reutilizável, não um mesh estático isolado. Documentação inicial, não descrição de recursos já disponíveis.

## Três níveis

| Nível | Documento | Uso |
|---|---|---|
| 1 | [Catálogo mestre](props/README.md) e [fundação](props/FOUNDATION.md) | Visão, escopo, taxonomia, contratos e prioridades |
| 2 | Arquivos de [categorias](props/README.md#categorias) | Ficha compacta de cada família: silhueta, módulos, opções, randomização e aceitação |
| 3 | [Specs individuais](props/specs/README.md) | Contratos detalhados por gerador ativo ou complexo, plano de geometria, presets e testes |

Estratégia híbrida: um arquivo gigante é difícil de revisar; um arquivo por cada família futura cria centenas de fichas prematuras e divergentes. Agrupar o backlog por categoria (nível 2); promover a uma ficha individual (nível 3) na entrada do desenvolvimento, ou antes se houver risco geométrico. L3 refina L2 sem alterar o ID; mudanças de contrato atualizam ambos. Regras comuns vivem na fundação. O estado de implementação pertence ao [roadmap](../ROADMAP.md).

## Engenharia

- [Arquitetura de pastas](ARCHITECTURE.md)
- [Clean code obrigatório](CLEAN_CODE.md)
- [AGENTS](../AGENTS.md)
- [Roadmap](../ROADMAP.md)
- [Changelog](../CHANGELOG.md)

## Referências e limites

- [PolyCraft README](https://github.com/raillen/polycraft/blob/main/README.md), [catálogo](https://github.com/raillen/polycraft/blob/main/docs/props/README.md), [fundação](https://github.com/raillen/polycraft/blob/main/docs/props/FUNDACAO_TECNICA.md).
- [FloraGen README](https://github.com/raillen/flora-gen/blob/main/README.md), [contratos](https://github.com/raillen/flora-gen/blob/main/src/model/assets/contract.ts), [seed](https://github.com/raillen/flora-gen/blob/main/src/model/assets/seed.ts).
- Demos indicadas pelo mantenedor: https://raillen.com/polycraft e https://raillen.com/flora-gen. A leitura direta não estava disponível nesta elaboração; decisões se baseiam nos arquivos dos repositórios, não em inspeção visual das demos.
