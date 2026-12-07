# L3 | Especificações individuais

[Catálogo](../README.md) · [Fundação](../FOUNDATION.md) · [Template](TEMPLATE.md)

Fichas iniciais para as 12 famílias P0. Nenhuma é implementação; ranges e presets são hipóteses de projeto a validar. A regra geral permanece em FOUNDATION.md. Antes de iniciar nova família P1–P3, usar template e consultar ficha L2. IDs não mudam ao promover nível.

| Família | ID | Motores | Classe |
|---|---|---|---|
| [Mesa](table.md) | `furniture.table` | Panel + Bevel + Assembly | simples |
| [Cadeira](chair.md) | `furniture.chair` | Panel + Sweep + Loft + Assembly | médio |
| [Estante](shelf.md) | `furniture.shelf` | Panel + Tiling + Assembly | médio |
| [Armário](cabinet.md) | `furniture.cabinet` | Panel + Assembly + Motion | complexo |
| [Monitor](monitor.md) | `electronics.monitor` | Panel + Bevel + Revolution + Assembly | médio |
| [Geladeira](refrigerator.md) | `appliances.refrigerator` | Panel + Bevel + Assembly + Motion | complexo |
| [Caixa](crate.md) | `containers.crate` | Panel + Bevel + Assembly | simples |
| [Barril](barrel.md) | `containers.barrel` | Revolution + Panel + Assembly | simples |
| [Garrafa](bottle.md) | `containers.bottle` | Revolution + Assembly | simples |
| [Banco de praça](park-bench.md) | `street.park-bench` | Panel + Sweep + Assembly | médio |
| [Lixeira urbana](street-bin.md) | `street.street-bin` | Revolution + Panel + Assembly | médio |
| [Poste de iluminação](street-light.md) | `street.street-light` | Revolution + Sweep + Assembly | médio |
| [Sofá](sofa.md) | `furniture.sofa` | Panel + Loft + Revolution + Assembly | complexo |
| [Luminária de mesa](desk-lamp.md) | `lighting-decor.desk-lamp` | Revolution + Panel + Sweep + Assembly | simples |
| [Fogão](stove.md) | `appliances.stove` | Panel + Bevel + Revolution + Assembly + Motion | médio |
| [Cama](bed.md) | `furniture.bed` | Panel + Loft + Revolution + Assembly | complexo |
| [Escrivaninha](desk.md) | `furniture.desk` | Panel + Bevel + Revolution + Assembly + Motion | médio |
| [Luminária de piso](floor-lamp.md) | `lighting-decor.floor-lamp` | Revolution + Sweep + Panel + Assembly | simples |
| [Banqueta](stool.md) | `furniture.stool` | Revolution + Panel + Assembly | simples |
| [Poltrona](armchair.md) | `furniture.armchair` | Panel + Loft + Revolution + Assembly | médio |
| [Criado-mudo](nightstand.md) | `furniture.nightstand` | Panel + Bevel + Revolution + Assembly + Motion | simples |
| [Cômoda](dresser.md) | `furniture.dresser` | Panel + Bevel + Revolution + Assembly + Motion | médio |
| [Pufe](ottoman.md) | `furniture.ottoman` | Loft + Revolution + Panel + Assembly + Motion | simples |

Manter detalhes e limites aqui, não duplicar nas tabelas L2. Status pertence ao roadmap e registry. Revisar schema, compatibilidade e testes quando modificar contrato.
