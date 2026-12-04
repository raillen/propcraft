# L3 | Cama (`furniture.bed`)

ID `furniture.bed`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `complex` (`LOD0 <= 18.000`, `LOD1 <= 7.000`, `LOD2 <= 2.000` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências
Cama modular paramétrica apoiada no chão (`Y = 0`), pivô base-centro, frente em `+Z` (peseira) e cabeceira em `-Z`. Suporta 4 layouts estruturais (`single`, `double`, `bunk` com dois níveis + grade de proteção + escada lateral ancorada no piso, e `platform` baixa com abas estendidas) e 5 estilos de cabeceira (`panel`, `slatted`, `upholstered`, `iron-bars`, `none`), além de peseira opcional, colchão loftado, edredom/manta dobrada sem z-fighting e 1–4 travesseiros loftados. Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema
| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `bedLayout` | enum | `double` | `single`, `double`, `bunk`, `platform` | Sempre | weighted |
| `headboardStyle` | enum | `panel` | `panel`, `slatted`, `upholstered`, `iron-bars`, `none` | Sempre | weighted |
| `widthMeters` | float | `1.60` | `m`, `0.85..2.20`, passo `0.05` | `bedLayout`, `pillowCount` | triangular |
| `lengthMeters` | float | `2.05` | `m`, `1.80..2.30`, passo `0.05` | Sempre | triangular |
| `bedHeightMeters` | float | `0.36` | `m`, `0.18..0.60`, passo `0.02` | `legHeightMeters`, `bunkHeightMeters` | triangular |
| `legHeightMeters` | float | `0.16` | `m`, `0.04..0.38`, passo `0.02` | `bedLayout !== 'platform'` | triangular |
| `mattressThicknessMeters` | float | `0.22` | `m`, `0.12..0.34`, passo `0.02` | `headboardHeightMeters`, `bunkHeightMeters` | triangular |
| `headboardHeightMeters` | float | `1.08` | `m`, `0.65..1.55`, passo `0.02` | `headboardStyle !== 'none'` | triangular |
| `bunkHeightMeters` | float | `1.38` | `m`, `1.15..1.65`, passo `0.02` | `bedLayout === 'bunk'` | triangular |
| `hasFootboard` | bool | `false` | boolean | `bedLayout !== 'platform'` | weighted |
| `pillowCount` | int | `2` | `1..4`, passo `1` | `widthMeters` | weighted |
| `hasBlanket` | bool | `true` | boolean | Sempre | weighted |
| `frameMaterial` / `frameColor` | material/color | `wood-light` / `#b68d60` | 9 presets de madeira/metal/polímero | Sempre | weighted/uniform |
| `mattressMaterial` / `mattressColor` | material/color | `fabric-woven` / `#ece8df` | tecido/couro | Sempre | weighted/uniform |
| `beddingMaterial` / `beddingColor` | material/color | `fabric-woven` / `#556b7a` | tecido/couro | `hasBlanket` ou travesseiros | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `metal-steel` / `#9aa3ad` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.58` / `1.2` / `satin` / `0.06` / `0.05` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)
- `BED_FRAME_HEIGHT_TOO_LOW`: `bedHeightMeters < legHeightMeters + 0.08` (exceto `platform`).
- `BED_HEADBOARD_TOO_LOW`: com `headboardStyle !== 'none'`, `headboardHeightMeters < bedHeightMeters + mattressThicknessMeters + 0.14`.
- `BED_BUNK_CLEARANCE_TOO_LOW`: em `bunk`, `bunkHeightMeters < bedHeightMeters + mattressThicknessMeters + 0.62`.
- `BED_TOO_NARROW_FOR_PILLOWS`: `widthMeters / pillowCount < 0.36`.

### Presets oficiais (8)
1. `base-neutral` (Modelo Base Neutro)
2. `modern-queen-oak` (Cama Queen Carvalho Moderno)
3. `cozy-upholstered-king` (Cama King Estofada Conforto)
4. `single-dorm-bunk` (Beliche Compacto com Escada)
5. `japanese-low-platform` (Cama Plataforma Japandi Baixa)
6. `wrought-iron-classic` (Cama Ferro Forjado Clássica)
7. `atompunk-orbital-sleeper` (Cama Orbital Atompunk)
8. `steampunk-brass-berth` (Cama Vitoriana Steampunk)

## Construção
Motores: `Panel Engine`, `Loft Engine` (`buildCushionLoftMesh`), `Revolution Engine`, `Assembly Engine`.
- Base/pernas ancoradas exatamente em `Y = 0` (`leg-fl`, `leg-fr`, `leg-bl`, `leg-br`, ou rodapé/plataforma contínua).
- Longarinas e estrado suportam o colchão loftado em `y = bedHeightMeters`.
- Edredom/manta envolve a porção frontal (`+Z`) do colchão com folga externa positiva (`+0.008 m`) para eliminar qualquer z-fighting.
- Travesseiros loftados inclinados apoiados sobre `y = bedHeightMeters + mattressThicknessMeters` encostados à frente da cabeceira (`-Z`).
- Em `bunk`, 4 pilares contínuos sobem até o nível superior (`bunkHeightMeters`), com segundo estrado, segundo colchão, grades de proteção perimetrais (com abertura frontal de acesso) e escada lateral ancorada em `Y = 0`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `side-gears` e `steam-conduit` em `steampunk`.

## Metadados, materiais e LOD
- Slots: `frame`, `mattress`, `bedding`, `hardware`, `trim`/`glow` quando aplicável.
- Support surfaces: `mattress-top` (e `upper-mattress-top` em `bunk`).
- Connectors: `floor-anchor` (`Y = 0`), `wall-back` (`Z = -length/2`).
- Orçamento: `LOD0 <= 18.000`, `LOD1 <= 7.000`, `LOD2 <= 2.000` triângulos.

## Aceite
`tests/bed.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
