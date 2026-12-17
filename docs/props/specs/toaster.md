# L3 | Torradeira (`appliances.toaster`)

ID `appliances.toaster`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Torradeira elétrica de bancada com origem base-centro em `Y = 0` e face principal de controle voltada para `+Z`. Carcaça chanfrada ou abaulada elevada sobre 4 pés emborrachados, topo com 2 ou 4 fendas rebaixadas escurecidas contendo grades internas e resistências de aquecimento, alavanca lateral/frontal deslizante com curso real (`leverDepressedRatio`), fatias de pão tostado opcionais sobre o carro elevatório (`hasToastSlices`), grade superior de aquecimento de pães (`hasWarmingRack`), bandeja inferior de migalhas com aba frontal/lateral (`hasCrumbTray`) e mostrador/seletor de tostagem iluminado (`isPoweredLit`).

Suporta 5 arquiteturas:
- `two-slot-classic`: torradeira contemporânea de 2 fendas em inox escovado com ombros suavizados, seletor giratório frontal e botões iluminados de descongelar/cancelar.
- `four-slot-wide`: modelo familiar largo de 4 fendas em dois pares lado a lado com comandos duplos independentes.
- `long-slot-bagel`: torradeira alongada estreita com 2 fendas compridas para fatias artesanais e bagels.
- `retro-chrome-rounded`: torradeira retrô anos 1950 em cromo espelhado e esmalte pastel com corpo abaulado, frisos laterais e alavanca em baquelite.
- `smart-touchscreen`: modelo digital contemporâneo de perfil limpo com painel frontal plano em vidro escuro (`glass`) e barras LED táteis.

Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `toasterStyle` | enum | `two-slot-classic` | `two-slot-classic`, `four-slot-wide`, `long-slot-bagel`, `retro-chrome-rounded`, `smart-touchscreen` | Sempre | weighted |
| `slotCount` | int | `2` | `2`, `4`, passo `2` | `toasterStyle !== 'two-slot-classic' && toasterStyle !== 'long-slot-bagel'` | weighted |
| `widthMeters` | float | `0.20` | `m`, `0.16..0.38`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.28` | `m`, `0.24..0.42`, passo `0.02` | Sempre | triangular |
| `heightMeters` | float | `0.20` | `m`, `0.17..0.24`, passo `0.01` | Sempre | triangular |
| `leverDepressedRatio` | float | `0.2` | `0.0..1.0`, passo `0.1` | Sempre | triangular |
| `hasToastSlices` | bool | `true` | boolean | Sempre | weighted |
| `hasWarmingRack` | bool | `false` | boolean | Sempre | weighted |
| `hasCrumbTray` | bool | `true` | boolean | Sempre | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `metal-chrome` / `#d8dde5` | cromo, aço, esmalte pintado, polímero | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `plastic-molded` / `#1e232b` | polímero, cromo, metal escuro, latão | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.24` / `1.0` / `gloss` / `0.05` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `TOASTER_FOUR_SLOT_MIN_WIDTH`: torradeiras com 4 fendas (`slotCount = 4` ou `four-slot-wide`) exigem largura mínima de `0.26 m` para acomodar duas câmaras sem cruzar a borda.
- `TOASTER_LONG_SLOT_MIN_DEPTH`: arquitetura `long-slot-bagel` exige profundidade mínima de `0.32 m` para acomodar fatias compridas.
- `TOASTER_TWO_SLOT_MAX_SLOTS`: modelos `two-slot-classic` e `long-slot-bagel` operam exclusivamente com `slotCount = 2`.
- `TOASTER_WARMING_RACK_TOAST_CONFLICT`: a grade superior de aquecimento (`hasWarmingRack`) colide com fatias ejetadas no topo; mantenha `leverDepressedRatio >= 0.5` ou desative as fatias.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro — Inox Cromado 2 Fendas)
2. `classic-chrome-2slice` (Torradeira Clássica Aço Escovado)
3. `family-stainless-4slot` (Torradeira Familiar 4 Fendas Inox)
4. `long-bagel-matte-black` (Torradeira Long-Slot Bagel Preto Fosco)
5. `retro-mint-chrome-50s` (Torradeira Retrô Menta & Cromo 1955)
6. `smart-touch-graphite` (Torradeira Digital Touchscreen Grafite)
7. `morning-toast-up` (Torradeira Matinal com Fatias Ejetadas)
8. `warming-rack-cream` (Torradeira Creme com Grade Superior)
9. `atompunk-rocket-toaster` (Torradeira Atompunk Turquesa & Aletas)
10. `steampunk-copper-toasting-press` (Tostador de Cobre & Latão Steampunk)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Base inferior elevada sobre 4 pés emborrachados em `Y = 0` com bandeja deslizante inferior de migalhas (`hasCrumbTray`) e puxador frontal/traseiro discreto.
- Corpo oco superior composto por parede esquerda, direita, dianteira, traseira e divisórias entre fendas garantindo aberturas reais no topo (nenhum bloco sólido atravessando o vão das fatias).
- Fendas equipadas com guias metálicas aramadas e filamentos internos aquecedores (que recebem emissivo sutil quando `leverDepressedRatio >= 0.6 && isPoweredLit`).
- Alavanca frontal/lateral móvel posicionada dinamicamente conforme `leverDepressedRatio` (`y` desce suavemente pela fenda vertical), sincronizada com a altura das fatias `hasToastSlices` no interior.
- Grade superior aramada (`hasWarmingRack`) apoiada nas bordas da carcaça acima das fendas.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `pressure-gauge`, `steam-valve`, `steam-conduit` e `side-gears` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `hardware`, `interior`, `glass`, `led`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`heightMeters`).
- Connectors: `floor-mount` (`Y = 0`), `top-surface` (`heightMeters`).
- Sockets internos: `front-panel`, `side-flank-right`, `body-flank`.
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/toaster.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
