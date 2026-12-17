# L3 | Controle Remoto (`electronics.remote-control`)

ID `electronics.remote-control`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Controle remoto de mão com origem base-centro em `Y = 0`, parte frontal/emissor IR voltada para `-Z` (ou topo elevado quando inclinado no suporte `cradle`), e matriz de botões voltada para `+Y`. Suporta 5 arquiteturas:
- `streaming-minimal`: bastão enxuto arredondado com anel direcional D-pad em relevo, botão de voz, retorno/home e 4 botões de atalho.
- `tv-standard`: controle tradicional longo de TV com botão de energia destacado, aro direcional, dois botões basculantes de volume/canal, matriz numérica 3×4 (`buttonRows`) e teclas coloridas de mídia.
- `universal-pro`: controle universal robusto com janela de visor LCD superior (`hasScreen = true`), zonas separadas de transporte e numérica, e base carregadora inclinada opcional (`cradle`).
- `ac-climate`: controle largo de ar-condicionado com visor amplo monocromático rebaixado na metade superior e botões grandes de modo/temperatura abaixo.
- `retro-clicker`: controle clássico dos anos 1970 em caixa retangular com acabamento madeira/metal escovado e fileira única de 4 teclas mecânicas prateadas.

Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `remoteStyle` | enum | `streaming-minimal` | `streaming-minimal`, `tv-standard`, `universal-pro`, `ac-climate`, `retro-clicker` | Sempre | weighted |
| `standStyle` | enum | `flat` | `flat`, `cradle` | Sempre | weighted |
| `lengthMeters` | float | `0.15` | `m`, `0.12..0.24`, passo `0.005` | `remoteStyle` | triangular |
| `widthMeters` | float | `0.042` | `m`, `0.036..0.068`, passo `0.002` | `remoteStyle` | triangular |
| `thicknessMeters` | float | `0.016` | `m`, `0.012..0.030`, passo `0.002` | `remoteStyle` | triangular |
| `buttonRows` | int | `2` | `1..7`, passo `1` | `remoteStyle !== 'retro-clicker'` | uniform |
| `hasScreen` | bool | `false` | boolean | `remoteStyle !== 'retro-clicker'` | weighted |
| `hasShuttleWheel` | bool | `false` | boolean | `remoteStyle !== 'retro-clicker' && remoteStyle !== 'ac-climate'` | weighted |
| `hasSolarStrip` | bool | `false` | boolean | `remoteStyle !== 'retro-clicker'` | weighted |
| `isLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `plastic-molded` / `#1d222a` | polímero, metais, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-iron` / `#49525e` | polímero, metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.38` / `1.0` / `matte` / `0.04` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `REMOTE_STREAMING_BUTTON_LIMIT`: controles `streaming-minimal` não usam teclado numérico extenso e limitam `buttonRows <= 3`.
- `REMOTE_AC_REQUIRES_SCREEN`: controles `ac-climate` exigem tela de telemetria ativa (`hasScreen = true`) para exibir temperatura e modo.
- `REMOTE_RETRO_NO_SCREEN`: o modelo clássico `retro-clicker` não possui display digital (`hasScreen = false`) e limita `buttonRows <= 2`.
- `REMOTE_SHUTTLE_INCOMPATIBLE`: `retro-clicker` e `ac-climate` não comportam seletor rotativo jog-shuttle (`hasShuttleWheel = false`).
- `REMOTE_SOLAR_RETRO_INCOMPATIBLE`: `retro-clicker` é puramente mecânico e rejeita painel solar fotovoltaico (`hasSolarStrip = false`).
- `REMOTE_DIMENSIONS_RATIO`: o comprimento do controle precisa ser pelo menos `2,2 × largura` e comportar tela, fileiras de botões e eventual faixa solar inferior sem ultrapassar o casco.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro — Streaming Stick)
2. `smart-tv-standard` (Controle Smart TV Padrão)
3. `universal-cradle-pro` (Controle Universal Pro com Base)
4. `ac-climate-lcd` (Controle Ar-Condicionado LCD)
5. `retro-woodgrain-clicker` (Clicker Clássico Madeira 1978)
6. `slim-cinema-wand` (Controle Minimalista Cinema)
7. `atompunk-raygun-clicker` (Comando Orbital Atompunk)
8. `steampunk-brass-telegraph` (Comando Telegráfico Steampunk)
9. `eco-solar-streaming` (Controle Eco Solar Streaming)
10. `studio-jog-av-controller` (Controlador AV Estúdio com Jog-Wheel)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Casco principal ergonômico com dorso chanfrado ou curvado, domo emissor IR frontal em `-Z` (`LOD0`) e compartimento opcional de suporte `cradle` inclinado em `Y = 0`.
- Aro direcional D-pad em anel (ou dial rotativo jog-shuttle serrilhado quando `hasShuttleWheel = true`), rockers duplos dedicados de volume/canal, botão de microfone, teclas numéricas 3×N (`buttonRows`) e botões coloridos assentados sobre o topo do casco sem flutuar.
- Tela LCD opcional embutida com moldura elevada e brilho emissivo suave quando `isLit = true`, além de faixa fotovoltaica inferior (`remote-solar-panel`) com divisórias de células em LOD0 quando `hasSolarStrip = true`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `side-gears` e `pressure-gauge` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `accent`, `led`, `screen` (quando `hasScreen = true`), `solar` (quando `hasSolarStrip = true`).
- Support surfaces: `bottom` (`Y = 0`).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel`, `housing-side`.
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/remote-control.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
