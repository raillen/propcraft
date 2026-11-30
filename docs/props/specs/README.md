# L3 | Especificações individuais

[Catálogo](../README.md) · [Fundação](../FOUNDATION.md) · [Template](TEMPLATE.md)

Fichas iniciais para as 12 famílias P0. Nenhuma é implementação; ranges e presets são hipóteses de projeto a validar. Consulte a [fundação](../FOUNDATION.md), o [schema](../../systems/PARAMETER_SCHEMA.md), a [randomização](../../systems/RANDOMIZATION.md) e o [gate](../../quality/DEFINITION_OF_DONE.md). Passos indicados nas tabelas são de UI. O motor ativo depende da variante. Antes de iniciar nova família P1–P3, usar template e consultar ficha L2. IDs não mudam ao promover nível.

| Família | ID | Motores | Classe |
|---|---|---|---|
| [Mesa](table.md) | `furniture.table` | Panel + Bevel + Assembly; Revolution no pedestal | simples |
| [Cadeira](chair.md) | `furniture.chair` | Panel + Sweep + Loft + Assembly; Revolution no pedestal | médio |
| [Estante](shelf.md) | `furniture.shelf` | Panel + Tiling + Assembly | médio |
| [Armário](cabinet.md) | `furniture.cabinet` | Panel + Assembly + Motion | complexo |
| [Monitor](monitor.md) | `electronics.monitor` | Panel + Bevel + Assembly; Revolution, Loft, Motion e Decal nas variantes | médio |
| [Geladeira](refrigerator.md) | `appliances.refrigerator` | Panel + Bevel + Assembly + Motion | complexo |
| [Caixa](crate.md) | `containers.crate` | Panel + Bevel + Assembly; Tiling em ripas e Motion na tampa articulada | simples |
| [Barril](barrel.md) | `containers.barrel` | Revolution + Panel + Assembly; Tiling em aros e aduelas | simples |
| [Garrafa](bottle.md) | `containers.bottle` | Revolution + Assembly; Decal no rótulo | simples |
| [Banco de praça](park-bench.md) | `street.park-bench` | Panel + Sweep + Tiling + Assembly | médio |
| [Lixeira urbana](street-bin.md) | `street.street-bin` | Revolution + Panel + Assembly; Loft no saco e Motion na tampa | médio |
| [Poste de iluminação](street-light.md) | `street.street-light` | Revolution + Sweep + Assembly; Panel em cabeçotes planos | médio |

Manter detalhes e limites aqui, não duplicar nas tabelas L2. Status pertence ao roadmap e registry. Revisar schema, compatibilidade e testes quando modificar contrato.
