# L3 | Banqueta (`furniture.stool`)

ID `furniture.stool`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências
Banqueta paramétrica para bar, balcão de cozinha, lanchonete retrô e oficina apoiada em `Y = 0`, pivô base-centro, frente em `+Z` e fundo em `-Z`. Suporta 4 arquiteturas estruturais (`four-legs`, `three-legs`, `pedestal-swivel`, `drafting-screw` com fuso roscado central), 4 perfis de assento (`round`, `square`, `saddle` esculpido em sela côncava, `cushioned-drum` com friso metálico), anel ou travessas de apoio de pés ancoradas sem flutuação, e encosto lombar baixo opcional fixado por suportes sob o assento. Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema
| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `stoolStyle` | enum | `four-legs` | `four-legs`, `three-legs`, `pedestal-swivel`, `drafting-screw` | Sempre | weighted |
| `seatShape` | enum | `round` | `round`, `square`, `saddle`, `cushioned-drum` | `stoolStyle` | weighted |
| `seatHeightMeters` | float | `0.72` | `m`, `0.40..0.88`, passo `0.02` | `seatThicknessMeters`, `footrestHeightRatio` | triangular |
| `seatDiameterMeters` | float | `0.36` | `m`, `0.26..0.46`, passo `0.01` | `hasLowBack` | triangular |
| `seatThicknessMeters` | float | `0.04` | `m`, `0.024..0.12`, passo `0.004` | `seatHeightMeters` | triangular |
| `legSplayDegrees` | float | `7` | `°`, `0..15`, passo `1` | `stoolStyle !== 'pedestal-swivel'` | triangular |
| `hasFootrest` | bool | `true` | boolean | Sempre | weighted |
| `footrestHeightRatio` | float | `0.32` | `0.18..0.48`, passo `0.02` | `hasFootrest === true` | triangular |
| `hasLowBack` | bool | `false` | boolean | `seatDiameterMeters` | weighted |
| `seatMaterial` / `seatColor` | material/color | `wood-light` / `#c89e6d` | madeiras, couro, tecido, metal | Sempre | weighted/uniform |
| `frameMaterial` / `frameColor` | material/color | `metal-iron` / `#2f343c` | metais e madeiras | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `metal-steel` / `#a6aeb6` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.46` / `1.0` / `satin` / `0.08` / `0.06` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)
- `STOOL_SEAT_TOO_THICK`: `seatThicknessMeters > seatHeightMeters * 0.28`.
- `STOOL_SADDLE_ON_SCREW`: assento direcional `saddle` bloqueado sobre `drafting-screw` giratório.
- `STOOL_FOOTREST_TOO_LOW`: apoio de pés abaixo de `0.08 m` do piso.
- `STOOL_FOOTREST_TOO_CLOSE_TO_SEAT`: folga inferior a `0.16 m` entre o apoio de pés e a face inferior do assento.
- `STOOL_NARROW_FOR_BACKREST`: `hasLowBack === true` com `seatDiameterMeters < 0.30 m`.

### Presets oficiais (8)
1. `base-neutral` (Modelo Base Neutro)
2. `pub-barstool-oak` (Classic Pub Bar Stool)
3. `retro-chrome-diner` (Retro Chrome Diner Stool)
4. `industrial-drafting-screw` (Industrial Drafting Screw Stool)
5. `nordic-saddle-counter` (Nordic Oak Saddle Stool)
6. `cafe-tripod-low` (Minimalist Café Tripod Stool)
7. `atompunk-orbital-barstool` (Banqueta Orbital Atompunk)
8. `steampunk-workshop-screw` (Banqueta de Oficina Steampunk)

## Construção
Motores: `Revolution Engine`, `Panel Engine`, `Assembly Engine`.
- Assento com topo exato em `Y = seatHeightMeters`: disco torneado, quadrado arredondado, sela côncava (`buildSaddleSeatMesh`) ou tambor estofado com friso metálico inferior.
- Bases rigidamente ancoradas em `Y = 0`: 4 pernas com avental superior, tripé 120° com placa triangular, pedestal giratório com coluna hidráulica e anel de apoio com raios radiais ancorados, ou fuso roscado industrial com cubo fundido e 4 pés inclinados.
- Encosto lombar baixo opcional fixado por pares de suportes horizontais e hastes inclinadas sob o assento.
- Componentes V2: `pedestal-base`, `perimeter-trim` e `status-lights` em `atompunk`; `side-gears` e `steam-valve` ancorados por eixos em `steampunk`.

## Metadados, materiais e LOD
- Slots: `seat`, `frame`, `hardware`.
- Support surfaces: `bottom` (`Y = 0`), `seat-top` (`Y = seatHeightMeters`).
- Connectors: `floor-mount` (`Y = 0`), `seat-mount` (`Y = seatHeightMeters`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite
`tests/stool.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
