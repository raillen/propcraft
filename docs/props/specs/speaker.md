# L3 | Caixa de Som (`electronics.speaker`)

ID `electronics.speaker`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Caixa acústica com origem base-centro em `Y = 0` e painel dos transdutores voltado para `+Z`. Suporta 5 arquiteturas (`studio-monitor` com frente chanfrada e guia de ondas acústico para tweeter, `bookshelf` de estante 2 vias em gabinete clássico, `floorstanding-tower` torre esguia de piso 3 vias com plinto e pontas de isolamento em latão/aço, `portable-cylinder` cilindro portátil Bluetooth com revestimento em tecido, radiadores passivos laterais/extremidades e botões superiores, e `vintage-hi-fi` monitor clássico dos anos 70 em moldura de madeira grossa, painel recuado e atenuadores rotativos frontais), 3 configurações de vias (`full-range`, `2-way`, `3-way`), 3 guias de onda para tweeter (`waveguideStyle`: `flush`, `elliptical-waveguide` e `vintage-horn` em garganta setorial com plugue de fase e aletas de difração), 3 opções de tela frontal (`open` mostrando cones côncavos, calotas centrais e buchas de encaixe da tela, `cloth-frame` em tecido acústico com moldura e `metal-mesh` em grade perfurada/ripada), duto de grave sintonizado opcional (`hasBassPort` com boca revolucionada e palheta de fluxo), base de isolamento acústico opcional (`hasIsolationStand`) e LED de energia/volume (`isPoweredLit`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `speakerStyle` | enum | `studio-monitor` | `studio-monitor`, `bookshelf`, `floorstanding-tower`, `portable-cylinder`, `vintage-hi-fi` | Sempre | weighted |
| `driverConfig` | enum | `2-way` | `full-range`, `2-way`, `3-way` | `speakerStyle` | weighted |
| `widthMeters` | float | `0.21` | `m`, `0.09..0.44`, passo `0.01` | `speakerStyle` | triangular |
| `heightMeters` | float | `0.34` | `m`, `0.18..1.16`, passo `0.02` | `speakerStyle` | triangular |
| `depthMeters` | float | `0.24` | `m`, `0.09..0.42`, passo `0.01` | `speakerStyle` | triangular |
| `grilleStyle` | enum | `open` | `open`, `cloth-frame`, `metal-mesh` | `speakerStyle !== 'portable-cylinder'` | weighted |
| `waveguideStyle` | enum | `flush` | `flush`, `elliptical-waveguide`, `vintage-horn` | `driverConfig !== 'full-range' && speakerStyle !== 'portable-cylinder'` | weighted |
| `hasBassPort` | bool | `true` | boolean | Sempre | weighted |
| `hasIsolationStand` | bool | `true` | boolean | Sempre | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `cabinetMaterial` / `cabinetColor` | material/color | `wood-dark` / `#242830` | madeiras, metais, polímero | Sempre | weighted/uniform |
| `baffleMaterial` / `baffleColor` | material/color | `fabric-woven` / `#1b1f26` | polímero, tecido, metais | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-steel` / `#b4beca` | metais, polímero | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.42` / `1.0` / `satin` / `0.04` / `0.03` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `SPEAKER_TOWER_CONSTRAINTS`: a arquitetura `floorstanding-tower` exige altura mínima de `0,72 m` e configuração multivias (`2-way` ou `3-way`).
- `SPEAKER_COMPACT_TOO_TALL`: caixas de estante, monitores de estúdio e modelos portáteis têm altura máxima de `0,56 m`.
- `SPEAKER_PORTABLE_CONSTRAINTS`: a caixa cilíndrica `portable-cylinder` exige `driverConfig = 'full-range'` e largura/diâmetro máximo de `0,24 m`.
- `SPEAKER_THREE_WAY_MIN_HEIGHT`: a configuração `3-way` (woofer + médio + tweeter) exige altura mínima de `0,36 m` para evitar sobreposição dos transdutores na face frontal.
- `SPEAKER_WAVEGUIDE_INCOMPATIBLE`: guias de onda elípticos e cornetas acústicas (`waveguideStyle !== 'flush'`) exigem configuração multivias (`2-way` ou `3-way`) fora do formato cilíndrico portátil.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `studio-nearfield-white` (Monitor de Estúdio Branco & Preto)
3. `bookshelf-walnut-hifi` (Bookshelf Nogueira Hi-Fi)
4. `tower-audiophile-3way` (Torre Audiófila 3 Vias)
5. `portable-outdoor-cyl` (Caixa Bluetooth Portátil)
6. `vintage-studio-1975` (Monitor Vintage Madeira 1975)
7. `atompunk-sonic-monolith` (Caixa Sônica Atompunk)
8. `steampunk-gramophone-cab` (Caixa Acústica Steampunk)
9. `vintage-horn-oak-monitor` (Monitor Corneta Acústica Vintage)
10. `nordic-birch-bookshelf` (Bookshelf Nórdico Bétula & Linho)

## Construção

Motores: `Panel Engine`, `Revolution Engine`, `Bevel Engine`, `Assembly Engine`.

- Base isolante em `Y = 0`: espuma acústica em cunha para `studio-monitor`, sapatas de borracha para `bookshelf`, travessas estabilizadoras com pontas cônicas metálicas para `floorstanding-tower`, pés emborrachados em arco para `portable-cylinder`, e suporte metálico inclinado baixo para `vintage-hi-fi`.
- Transdutores revolucionados (`buildRevolutionSurfaceMesh`) com aro de montagem aparafusado, suspensão convexa, cone côncavo, calota central e buchas frontais de fixação da tela alinhados exatamente ao plano frontal sem ultrapassar as bordas do painel.
- Guia de ondas em três perfis (`buildTweeterWaveguideMesh`): anel plano (`flush`), prato elíptico (`elliptical-waveguide`) ou corneta acústica setorial (`vintage-horn`) com plugue de fase em bala e aletas de difração (`LOD0`), além de duto bass-reflex frontal com palheta de fluxo ou duto traseiro revolucionado em boca de sino e placa traseira (aletamento de dissipador em `studio-monitor` ativo ou 4 bornes bi-wire em `bookshelf`/`floorstanding-tower`).
- Componentes V2: `perimeter-trim` frontal e `status-lights` em `atompunk`; `side-gears`, `pressure-gauge`, válvula de Edison e `steam-conduit` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `cabinet`, `baffle`, `accent`, `led`.
- Support surfaces: `bottom` (`Y = 0`), `top-cabinet` (exceto cilindro portátil).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel` (tags `perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (tags `gear`, `tube`, `valve`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/speaker.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
