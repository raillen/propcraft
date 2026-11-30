# L1 | Fundação procedural

Este mapa orienta a implementação das [famílias](README.md). Os contratos abaixo são documentação de projeto e as etapas funcionais estão no [roadmap](../../ROADMAP.md).

| Para definir | Consulte |
|---|---|
| Escala em metros, eixos, pivô, buffers e metadados | [Contrato de asset](../systems/ASSET_CONTRACT.md) |
| Partes, conectores, apoios, colisões, pose e IDs | [Montagem modular](../systems/MODULAR_SYSTEM.md) |
| Parâmetros efetivos, limites, valores iniciais e controle derivado | [Schema](../systems/PARAMETER_SCHEMA.md), [presets](../systems/PRESETS.md) |
| Repetição, travas, seed e compatibilidade | [Randomização](../systems/RANDOMIZATION.md), [versionamento](../systems/RECIPE_VERSIONING.md) |
| Primitivas e ordem incremental de construção | [Motores](../engines/README.md), [matriz](DEPENDENCIES.md) |
| Estilo, acabamento e textura | [Visual](../visual/README.md) |
| Geração headless e inspeção | [Comandos](../systems/AGENT_API.md), [diagnósticos](../systems/DIAGNOSTICS.md) |
| Validação, orçamento, LOD e perdas em formatos | [Qualidade](../quality/README.md), [troca entre estúdios](../systems/INTEROPERABILITY.md) |

Para iniciar uma família, fixe silhueta, dimensões úteis e IDs a partir de L2 e da sua referência. Escreva ficha L3 para representar construção, restrições, contatos, módulo substituível, regras de randomização e aceite. A mesma proposta de receita deve passar pelo schema e pelos comandos, seja editada em interface ou em modo headless. Comece com o menor conjunto de motores que prova a fatia vertical. Inclua novos motores quando uma variante ou próxima família exigir.

A [mesa](specs/table.md) é a fatia de referência. A plataforma assume controle artístico e consistência do asset. A validação de geometria trata encaixes e representação, sem certificar segurança, resistência ou conformidade física do objeto.
