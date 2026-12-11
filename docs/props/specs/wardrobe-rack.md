# L3 | Arara (`furniture.wardrobe-rack`)

ID `furniture.wardrobe-rack`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Arara de roupas paramétrica apoiada em `Y = 0`, pivô base-centro, frente em `+Z`. Suporta 4 arquiteturas estruturais (`single-rail` vertical simples, `double-rail` com dois trilhos escalonados, `a-frame` em cavalete inclinado com prateleira inferior, `boutique-arch` com arco tubular contínuo), 3 bases (`casters` com rodízios em `Y = 0`, `glides` com sapatas, `shelf-plinth` com base sólida), prateleira inferior opcional (`hasBottomShelf`) e cabides geométricos opcionais (`hangerCount: 0..8`) ancorados no trilho superior com variação determinística por sub-seed. Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `rackStyle` | enum | `single-rail` | `single-rail`, `double-rail`, `a-frame`, `boutique-arch` | Sempre | weighted |
| `baseStyle` | enum | `casters` | `casters`, `glides`, `shelf-plinth` | Sempre | weighted |
| `widthMeters` | float | `1.10` | `m`, `0.70..1.80`, passo `0.05` | Sempre | triangular |
| `depthMeters` | float | `0.48` | `m`, `0.38..0.65`, passo `0.02` | `rackStyle` | triangular |
| `heightMeters` | float | `1.58` | `m`, `1.35..1.85`, passo `0.05` | Sempre | triangular |
| `tubeRadiusMeters` | float | `0.015` | `m`, `0.010..0.022`, passo `0.002` | Sempre | triangular |
| `hasBottomShelf` | bool | `true` | boolean | Sempre | weighted |
| `hangerCount` | int | `3` | `0..8`, passo `1` | `widthMeters` | weighted |
| `frameMaterial` / `frameColor` | material/color | `metal-iron` / `#2d323a` | metais, madeiras | Sempre | weighted/uniform |
| `shelfMaterial` / `shelfColor` | material/color | `wood-light` / `#c79e6f` | madeiras, metal, polímero | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-chrome` / `#cfd6dd` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.38` / `1.0` / `satin` / `0.06` / `0.04` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `WARDROBE_RACK_TOO_NARROW_FOR_HANGERS`: com `hangerCount > 0`, o vão útil `(widthMeters - 0.14) / hangerCount` exige no mínimo `0.09 m` por cabide.
- `WARDROBE_RACK_DOUBLE_RAIL_TOO_SHALLOW`: `double-rail` exige `depthMeters >= 0.44 m` para separar os dois trilhos paralelos.
- `WARDROBE_RACK_LOW_FOR_COATS`: `double-rail` com prateleira inferior exige `heightMeters >= 1.40 m` para manter vão útil para peças penduradas.

### Presets oficiais (8)

1. `base-neutral` (Modelo Base Neutro)
2. `minimalist-black-single` (Minimalist Black Rail)
3. `retail-double-chrome` (Boutique Double Chrome Rack)
4. `scandi-a-frame-oak` (Scandinavian Oak A-Frame)
5. `boutique-arch-brass` (Boutique Arch Brass Rack)
6. `industrial-pipe-casters` (Industrial Pipe Rolling Rack)
7. `atompunk-orbital-rack` (Arara Orbital Atompunk)
8. `steampunk-tailor-rack` (Arara de Alfaiate Steampunk)

## Construção

Motores: `Sweep Engine`, `Panel Engine`, `Revolution Engine`, `Assembly Engine`.

- Base ancorada em `Y = 0`: rodízios com garfo e roda cilíndrica (`casters`), sapatas de apoio (`glides`) ou rodapé contínuo (`shelf-plinth`).
- Estrutura de montantes e trilho(s) construída com `buildFilletedPolyline` + `buildSweepTubeMesh` e colares/batentes revolucionados nos extremos do varão para impedir que os cabides escorreguem.
- Prateleira inferior chanfrada (`hasBottomShelf`) apoiada sobre travessas horizontais inferiores.
- Cabides (`hangerCount`, omitidos em `LOD2`) pendurados coaxialmente no trilho superior principal com gancho metálico e corpo triangular em madeira/metal.
- Componentes V2: `perimeter-trim` e `status-lights` na base em `atompunk`; `side-gears`, `pressure-gauge` e `steam-valve` na lateral do montante em `steampunk`.

## Metadados, materiais e LOD

- Slots: `frame`, `shelf`, `accent`.
- Support surfaces: `bottom` (`Y = 0`), `bottom-shelf` (quando ativa), `rail-line`.
- Connectors: `floor-mount`, `hanger-rail` (linear no varão superior).
- Sockets internos: `base-front` (tags `perimeter-trim`, `light-strip`), `upright-flank` (tags `gear`, `analog-dial`, `valve`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/wardrobe-rack.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
