# L3 | Geladeira (`appliances.refrigerator`)

- **ID**: `appliances.refrigerator`
- **Prioridade**: P0 · **generatorVersion**: `1` · **Classe de orçamento**: `complex` (alvo LOD0 <= 18.000 tris; LOD1 <= 7.000 tris; LOD2 <= 2.000 tris)
- **Links**: [Categoria Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md)

## Características e referências

Geladeira apoiada no piso (`Y = 0`), pivô base-centro, frente em `+Z`, cobrindo cinco configurações de portas e freezer (`single`, `duplex`, `side-by-side`, `bottom-freezer` e `french-door`), dois perfis de silhueta frontal (`modern` chanfrado contemporâneo e `retro-rounded` anos 50 arredondado), compartimento interno refrigerado com prateleiras de vidro temperado e gaveta inferior, dobradiças e portas articuladas (`0°–110°`), compartimentos internos de porta (`hasDoorBins`), dispenser frontal opcional de água/gelo em `side-by-side` e `french-door` (`hasDispenser`), além de três estilos de puxador (`bar`, `recessed`, `integrated`).

## Schema

| Chave | Tipo | Default | Domínio / unidade | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `layout` | enum | `duplex` | `single`, `duplex`, `side-by-side`, `bottom-freezer`, `french-door` | sempre visível | `weighted` |
| `cornerStyle` | enum | `modern` | `modern`, `retro-rounded` | sempre visível | `weighted` |
| `widthMeters` | float | `0.70` | `0.45..1.10 m` (0.01) | `french-door` exige `>= 0.72` | `triangular` |
| `heightMeters` | float | `1.75` | `0.80..2.15 m` (0.01) | sempre visível | `triangular` |
| `depthMeters` | float | `0.68` | `0.45..0.85 m` (0.01) | sempre visível | `triangular` |
| `wallThicknessMeters` | float | `0.04` | `0.025..0.08 m` (0.005) | sempre visível | `triangular` |
| `freezerRatio` | float | `0.28` | `0.18..0.45` (0.01) | oculto quando `layout === 'single'` | `triangular` |
| `shelfCount` | int | `3` | `1..6` | vão livre mínimo `>= 0.10 m` | `triangular` |
| `handleStyle` | enum | `bar` | `bar`, `recessed`, `integrated` | sempre visível | `weighted` |
| `hasDispenser` | bool | `false` | `true/false` | visível em `side-by-side` e `french-door` | `weighted` |
| `hasDoorBins` | bool | `true` | `true/false` | sempre visível (bandejas internas de porta) | `weighted` |
| `doorAngleDegrees` | float | `0` | `0..110 °` (1) | sempre visível | `fixed` |
| `enamelMaterial` / `enamelColor` | enum/color | `metal-steel` / `#bcc4cc` | inox, esmalte, ferro, porcelana, cromo | sempre visível | `weighted` |
| `interiorColor` / `sealColor` | color | `#eef4f8` / `#464d56` | cuba interna e gaxetas | sempre visível | `weighted` |
| `metalMaterial` / `metalColor` | enum/color | `metal-chrome` / `#d6dce2` | metais / moldados | sempre visível | `weighted` |

### Validação semântica
- `FRIDGE_WALL_TOO_THICK`: `wallThicknessMeters * 2 < min(widthMeters, depthMeters) * 0.45`.
- `FRIDGE_FRENCH_DOOR_TOO_NARROW`: `layout === 'french-door'` exige `widthMeters >= 0.72 m`.
- `FRIDGE_DISPENSER_UNSUPPORTED`: `hasDispenser` exige `layout === 'side-by-side'` ou `'french-door'`.
- `FRIDGE_DISPENSER_DOOR_TOO_NARROW`: folha do freezer >= `0.30 m` (`side-by-side`) ou cada folha superior >= `0.34 m` (`french-door`).
- `FRIDGE_FREEZER_TOO_SMALL`: altura/largura útil do freezer `>= 0.16 m` (`duplex` / `side-by-side`) ou `>= 0.18 m` (`bottom-freezer` / `french-door`).
- `FRIDGE_SHELF_GAP_TOO_SMALL`: vão livre entre prateleiras `>= 0.10 m`.

## Construção

Carcaça térmica isolada de 5 painéis, divisória horizontal/vertical conforme o layout, gaveta inferior e bandejas de porta (`hasDoorBins`), portas chanfradas (`modern`) ou curvas (`retro-rounded`) com vedação magnética, dobradiças laterais e abertura coordenada (portas pivotadas ou gavetão deslizante em `bottom-freezer` e `french-door`), dispenser rebaixado na folha esquerda e componentes V2 (`perimeter-trim`, `pedestal-base` + `status-lights` em `atompunk`, `side-gears`, `pressure-gauge`, `steam-valve` + `steam-conduit` em `steampunk`).

## Metadados, materiais e LOD

- Slots: `enamel`, `seal`, `interior`, `metal`, `glass`.
- Support surfaces: `shelf-N`, `top`.
- Connectors: `floor-anchor`, `wall-back`.
- 10 presets oficiais (incluindo `base-neutral`, `french-door-inox`, `retro-smeg-cream`, `retrofuturist-cosmos` e `steampunk-icebox`).

## Aceite

Suíte `tests/refrigerator.test.ts` (todos os 5 layouts, perfis `modern` e `retro-rounded`, `hasDoorBins`, `hasDispenser`, 10 presets dentro do orçamento `complex`, validação semântica didática, 4 representações × 3 designs, LOD monotônico, 5 seeds fixas, 100 seeds property-based, locks e GLB 2.0 round-trip) + verificação visual WebGL.
