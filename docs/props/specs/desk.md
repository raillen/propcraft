# L3 | Escrivaninha (`furniture.desk`)

ID `furniture.desk`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências
Escrivaninha paramétrica para home office, estúdio e escritório apoiada em `Y = 0`, pivô base-centro, frente do usuário em `+Z` e fundo/parede em `-Z`. Suporta 7 arquiteturas estruturais (`standard`, `pedestal-right`, `pedestal-left`, `double-pedestal`, `trestle`, `l-shaped`, `standing-sit-stand` elevatória motorizada em colunas T), gaveteiros com 2–4 gavetas deslizantes reais (`drawerOpenRatio` `0..0.75`), estante superior modular com 3 nichos (`hasHutch`), painel de modéstia traseiro, passa-cabos circulares, calha traseira inferior de cabos (`hasCableTray`) e suporte elevado de monitor opcional. Garante reserva ergonômica de espaço para pernas. Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema
| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `deskStyle` | enum | `pedestal-right` | `standard`, `pedestal-right`, `pedestal-left`, `double-pedestal`, `trestle`, `l-shaped`, `standing-sit-stand` | Sempre | weighted |
| `widthMeters` | float | `1.40` | `m`, `0.90..2.20`, passo `0.05` | `pedestalWidthMeters`, `deskStyle` | triangular |
| `depthMeters` | float | `0.68` | `m`, `0.50..0.95`, passo `0.02` | `returnLengthMeters` | triangular |
| `heightMeters` | float | `0.75` | `m`, `0.66..1.18`, passo `0.01` | `deskStyle`, `topThicknessMeters` | triangular |
| `topThicknessMeters` | float | `0.032` | `m`, `0.02..0.06`, passo `0.004` | `bevelMeters`, `heightMeters` | triangular |
| `bevelMeters` | float | `0.004` | `m`, `0.0..0.016`, passo `0.002` | `topThicknessMeters` | triangular |
| `pedestalWidthMeters` | float | `0.40` | `m`, `0.30..0.52`, passo `0.02` | `pedestal-right` / `pedestal-left` / `double-pedestal` | triangular |
| `drawerCount` | int | `3` | `2..4`, passo `1` | com gaveteiro | weighted |
| `drawerOpenRatio` | float | `0.0` | `0.0..0.75`, passo `0.05` | com gaveteiro | fixed |
| `returnLengthMeters` | float | `1.25` | `m`, `0.95..1.75`, passo `0.05` | `deskStyle === 'l-shaped'` | triangular |
| `hasModestyPanel` | bool | `true` | boolean | Sempre | weighted |
| `hasCableGrommet` | bool | `true` | boolean | Sempre | weighted |
| `hasMonitorRiser` | bool | `false` | boolean | Sempre | weighted |
| `hasHutch` | bool | `false` | boolean | `deskStyle !== 'l-shaped' && deskStyle !== 'standing-sit-stand'` | weighted |
| `hasCableTray` | bool | `false` | boolean | Sempre | weighted |
| `topMaterial` / `topColor` | material/color | `wood-light` / `#c69d6d` | 7 presets | Sempre | weighted/uniform |
| `frameMaterial` / `frameColor` | material/color | `metal-iron` / `#2f353d` | 7 presets | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `metal-steel` / `#9aa3ad` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.46` / `1.2` / `satin` / `0.06` / `0.04` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)
- `DESK_BEVEL_EXCEEDS_THICKNESS`: `bevelMeters > topThicknessMeters * 0.42`.
- `DESK_KNEE_WIDTH_TOO_NARROW`: largura livre para pernas abaixo de `0.50 m` (considerando 1 ou 2 gaveteiros).
- `DESK_KNEE_HEIGHT_TOO_LOW`: altura livre sob o tampo (`heightMeters - topThicknessMeters`) menor que `0.58 m`.
- `DESK_NON_STANDING_TOO_TALL`: `deskStyle !== 'standing-sit-stand'` e `heightMeters > 0.86 m`.
- `DESK_RETURN_TOO_SHORT`: em `l-shaped`, `returnLengthMeters < depthMeters + 0.25`.
- `DESK_HUTCH_UNSUPPORTED_STYLE`: `hasHutch === true` em `l-shaped` ou `standing-sit-stand`.
- `DESK_HUTCH_TOO_NARROW`: `hasHutch === true` com `widthMeters < 1.00 m`.

### Presets oficiais (10)
1. `base-neutral` (Modelo Base Neutro)
2. `home-office-oak` (Escrivaninha Home Office Carvalho)
3. `executive-double-pedestal` (Escrivaninha Executiva Dupla)
4. `gamer-l-workstation` (Estação em L Home Office / Gamer)
5. `architect-trestle-desk` (Mesa Cavalete de Arquiteto)
6. `compact-student-desk` (Escrivaninha Estudante Compacta)
7. `atompunk-command-desk` (Escrivaninha Orbital Atompunk)
8. `steampunk-drafting-desk` (Escrivaninha Oficina Steampunk)
9. `standing-motorized-oak` (Standing Desk Motorizada Carvalho)
10. `credenza-hutch-library` (Escrivaninha Biblioteca com Estante Superior)

## Construção
Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.
- Tampo principal chanfrado (e ala de retorno em L nivelada sem faces coplanares em `l-shaped`) com topo exato em `Y = heightMeters`.
- Pernas/cavaletes/gaveteiros ou colunas telescópicas em T com sapatas e controle frontal (`standing-sit-stand`) ancorados em `Y = 0` sem invadir o vão livre central.
- Gaveteiros com caixa estrutural, frente de gavetas com frestas limpas (`3 mm`), gavetas deslizantes para `+Z` com caixas internas reais quando `drawerOpenRatio > 0` e puxadores metálicos.
- Estante superior (`hasHutch`) montada na porção traseira com vão livre central para monitor e 3 nichos superiores com cornija opcional em `LOD0–1`.
- Passa-cabos cilíndricos rebaixados próximos à borda traseira (`-Z`), painel de modéstia recuado e calha inferior metálica de cabos (`hasCableTray`).
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `side-gears` e `pressure-gauge` em `steampunk`.

## Metadados, materiais e LOD
- Slots: `top`, `frame`, `hardware`, `trim`/`glow` quando aplicável.
- Support surfaces: `desktop` (topo principal), `hutch-top` (quando `hasHutch`), `riser-top` (quando `hasMonitorRiser`).
- Connectors: `floor-anchor` (`Y = 0`), `wall-back` (`Z = -depth/2`), `cable-pass` (passa-cabos superior).
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite
`tests/desk.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
