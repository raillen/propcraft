# L1 | Catálogo mestre de props

[Documentação](../README.md) · [Fundação técnica](FOUNDATION.md) · [Roadmap](../../ROADMAP.md) · [Specs L3](specs/README.md) · [Matriz de dependências](DEPENDENCIES.md)

**222 famílias e composições planejadas**, em 12 categorias. Não são assets entregues nem quantidade de presets. PropCraft gera objetos independentes, móveis, eletrônicos, equipamentos, mobiliário urbano e kits. PolyCraft mantém edifícios e infraestrutura arquitetônica; FloraGen mantém vegetação. Terrenos, animais, personagens, veículos completos e cidades ficam fora da primeira versão. Props temáticos podem reutilizar famílias-base como presets e ser consolidados sem perder IDs; kits não duplicam geradores.

## Categorias

| Categoria | Famílias | Fichas |
|---|---:|---|
| Mobiliário | 18 | [furniture](categories/furniture.md) |
| Eletrônicos e informática | 20 | [electronics](categories/electronics.md) |
| Eletrodomésticos | 18 | [appliances](categories/appliances.md) |
| Recipientes e logística | 18 | [containers](categories/containers.md) |
| Rua e mobiliário urbano | 20 | [street](categories/street.md) |
| Iluminação e decoração | 18 | [lighting-decor](categories/lighting-decor.md) |
| Utilidades domésticas e banheiro | 20 | [household](categories/household.md) |
| Comércio e escritório | 16 | [commerce](categories/commerce.md) |
| Ferramentas e indústria | 20 | [industrial](categories/industrial.md) |
| Esporte, lazer e educação | 16 | [leisure](categories/leisure.md) |
| Jardim, rural e camping | 20 | [outdoor](categories/outdoor.md) |
| Temáticos, fantasia e sci-fi | 18 | [themed](categories/themed.md) |
| Total | 222 | |

## Prioridades

| Prioridade | Quantidade | Objetivo |
|---|---:|---|
| P0 | 12 | Provar painel, perfil radial, assembly, articulação e exportação |
| P1 | 107 | Ampliar biblioteca por reuso |
| P2 | 87 | Especializar e validar novos motores |
| P3 | 16 | Mecanismos, kits e encaixes complexos |

P0: [Mesa](specs/table.md), [Cadeira](specs/chair.md), [Estante](specs/shelf.md), [Armário](specs/cabinet.md), [Monitor](specs/monitor.md), [Geladeira](specs/refrigerator.md), [Caixa](specs/crate.md), [Barril](specs/barrel.md), [Garrafa](specs/bottle.md), [Banco de praça](specs/park-bench.md), [Lixeira urbana](specs/street-bin.md), [Poste de iluminação](specs/street-light.md).

Ordem técnica proposta: mesa → caixa → estante → barril → garrafa → banco → cadeira → poste → monitor → armário → geladeira → lixeira. Começar pela mesa de ponta a ponta. Implementar motores sob demanda.

## Política documental

L1 = índice e fundação; L2 = um arquivo por categoria com características, módulos, opções, aleatoriedade e aceite; L3 = um arquivo por família ativa/complexa. Cada família tem ID estável category.family. Para implementar variante como módulo ou preset, preserve o ID de catálogo e aponte para o contrato compatível. Antes de implementar uma família P1–P3, promover ficha L2 a L3 usando [template](specs/TEMPLATE.md). L2 permanece resumo, não duplicar limites detalhados; L3 refina contrato. O estado real está no roadmap e futuro registry.
