# L3 | Rádio / Boombox (`electronics.radio`)

ID `electronics.radio`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Rádio de mesa ou portátil com origem base-centro em `Y = 0` e frente voltada para `+Z`. Suporta 5 estilos históricos (`vintage-cathedral` de madeira em arco ogival contínuo anos 30–40 com ponteiro e janela de sintonia iluminada, `transistor-portable` compacto anos 60 com grade frontal e alça cromada, `boombox` estéreo anos 80 com dois woofers profundos, deck de fita K7 com visor de vidro fumê, carretéis/VU meter e teclas de piano, `midcentury-tabletop` anos 50/60 sobre 4 pernas torneadas inclinadas com ponteiras de latão e moldura assimétrica, `shortwave-receiver` receptor tático/radioamador com alças frontais de rack em U, volante de sintonia ponderado, medidores duplos e chaves seletoras), 1 ou 2 alto-falantes (`speakerCount`) com cone acústico cônico e domo de poeira, 4 padrões de grade (`cloth-frame`, `slatted`, `perforated`, `sunburst` radial Art Déco), banco equalizador gráfico de 5 bandas opcional (`hasEqualizer` em `boombox` e `shortwave-receiver`), alça superior articulada opcional (`hasHandle` em portáteis/boomboxes), antena telescópica cromada com articulação giratória inclinável (`hasAntenna`, `antennaLengthMeters`), tampa de pilhas e entrada AC traseiras e mostrador iluminado (`isDialLit`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `radioStyle` | enum | `vintage-cathedral` | `vintage-cathedral`, `transistor-portable`, `boombox`, `midcentury-tabletop`, `shortwave-receiver` | Sempre | weighted |
| `speakerCount` | int | `1` | `1..2`, passo `1` | `radioStyle` | uniform |
| `widthMeters` | float | `0.34` | `m`, `0.18..0.68`, passo `0.02` | `radioStyle` | triangular |
| `heightMeters` | float | `0.28` | `m`, `0.14..0.44`, passo `0.02` | `radioStyle` | triangular |
| `depthMeters` | float | `0.16` | `m`, `0.07..0.26`, passo `0.01` | `radioStyle` | triangular |
| `hasHandle` | bool | `false` | boolean | `radioStyle === 'transistor-portable' \|\| radioStyle === 'boombox'` | weighted |
| `hasAntenna` | bool | `false` | boolean | Sempre | weighted |
| `antennaLengthMeters` | float | `0.28` | `m`, `0.12..0.48`, passo `0.02` | `hasAntenna === true` | triangular |
| `grilleStyle` | enum | `cloth-frame` | `cloth-frame`, `slatted`, `perforated`, `sunburst` | Sempre | weighted |
| `hasEqualizer` | bool | `false` | boolean | `radioStyle === 'boombox' \|\| radioStyle === 'shortwave-receiver'` | weighted |
| `isDialLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `wood-dark` / `#5a3822` | madeiras, polímero, metais | Sempre | weighted/uniform |
| `grilleMaterial` / `grilleColor` | material/color | `fabric-woven` / `#bfa67a` | tecido, metal, polímero | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-chrome` / `#c8d0d8` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.44` / `1.0` / `satin` / `0.06` / `0.04` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `RADIO_BOOMBOX_REQUIRES_STEREO`: o formato `boombox` estéreo exige `speakerCount = 2` e largura mínima de `0,42 m`.
- `RADIO_CATHEDRAL_CONSTRAINTS`: o rádio de mesa `vintage-cathedral` possui falante central único (`speakerCount = 1`) e não aceita alça de transporte (`hasHandle`).
- `RADIO_PORTABLE_TOO_LARGE`: rádios portáteis transistorizados (`transistor-portable`) têm largura máxima de `0,36 m` e profundidade máxima de `0,14 m`.
- `RADIO_MIDCENTURY_CONSTRAINTS`: o rádio `midcentury-tabletop` exige largura mínima de `0,34 m` e não utiliza alça superior (`hasHandle`).
- `RADIO_SHORTWAVE_CONSTRAINTS`: o receptor `shortwave-receiver` exige `speakerCount = 1`, profundidade mínima de `0,14 m` e não utiliza alça superior (`hasHandle`).
- `RADIO_EQUALIZER_INCOMPATIBLE`: rádios catedral dos anos 1930 (`vintage-cathedral`) não possuem equalizador gráfico deslizante (`hasEqualizer`).

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `cathedral-tube-1938` (Rádio Catedral Madeira 1938)
3. `retro-transistor-60s` (Transistor Portátil Anos 60)
4. `street-boombox-80s` (Boombox Estéreo Anos 80)
5. `kitchen-wooden-fm` (Rádio FM Madeira Bancada)
6. `field-shortwave-scanner` (Receptor Ondas Curtas)
7. `atompunk-transistor-sonic` (Transistor Sônico Atompunk)
8. `steampunk-aether-receiver` (Receptor Etérico Steampunk)
9. `midcentury-walnut-stereo` (Rádio Mid-Century Nogueira Anos 60)
10. `shortwave-field-transceiver` (Transceptor Militar Ondas Curtas)

## Construção

Motores: `Panel Engine`, `Revolution Engine`, `Sweep Engine`, `Assembly Engine`.

- Pés de borracha/latão em `Y = 0` elevando a caixa principal (ou 4 pernas torneadas inclinadas com ponteiras de latão em `midcentury-tabletop`).
- `vintage-cathedral`: arco ogival contínuo extrudado com rodapé em degrau, cone acústico revolucionado com grade radial `sunburst` ou `cloth-frame`, mostrador iluminado com ponteiro e botões torneados inferiores.
- `transistor-portable`: carcaça portátil arredondada com faixa metálica perimetral, grade perfurada ou ripada e dial horizontal de frequência.
- `boombox`: corpo largo estéreo com dois aros de alto-falante, cones côncavos (`buildRevolutionSurfaceMesh`) e domo central, deck central de cassete com janela em vidro fumê translúcido (`radio-cassette-glass`, `alphaMode: 'BLEND'`), carretéis raiados, medidor VU iluminado, 5 teclas mecânicas escalonadas de transporte, alça tubular dobrável em manilhas (`buildFilletedPolyline` + `buildSweepTubeMesh`), equalizador gráfico de 5 bandas opcional (`hasEqualizer`) e antena telescópica com articulação giratória inclinada.
- `midcentury-tabletop`: gabinete sobre pernas cônicas inclinadas, friso frontal projetado, mostrador deslizante horizontal com ponteiro e seletores concêntricos.
- `shortwave-receiver`: chassi tático com duas alças frontais em U (`buildSweepTubeMesh`), dois mostradores circulares iluminados (frequência + S-meter), volante pesado de sintonia + ajuste fino, 4 chaves alavanca (`buildStrutMesh`) e banco equalizador opcional (`hasEqualizer`); todos os estilos contam com compartimento traseiro de pilhas/tampa de serviço e entrada AC em `LOD0`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `side-gears`, `pressure-gauge`, `steam-conduit` e válvula de Edison em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `grille`, `accent`, `dial`, `glass` (visor fumê translúcido do deck K7 em `boombox`).
- Support surfaces: `bottom` (`Y = 0`), `top-housing` (quando sem alça central elevada).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel` (tags `perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (tags `gear`, `tube`, `valve`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/radio.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
