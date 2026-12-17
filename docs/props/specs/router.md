# L3 | Roteador Wi-Fi (`electronics.router`)

ID `electronics.router`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Equipamento de rede com origem base-centro em `Y = 0` e painel indicador voltado para `+Z`. Suporta 5 arquiteturas (`consumer-desktop` roteador horizontal em cunha chanfrada com aletas superiores de ventilação, barra LED frontal e portas RJ45 traseiras; `mesh-cylinder` nó mesh cilíndrico vertical em revolução limpa com anel luminoso superior sem antenas externas; `gaming-spider` chassi angular facetado com entradas térmicas laterais, faixa LED em V e antenas paddle anguladas; `rackmount-1u` switch/roteador metálico de 19" com orelhas laterais L para rack e fileira frontal de portas RJ45/SFP; `retro-modem` modem vertical clássico apoiado em pedestal largo com LEDs discretos frontais), além de visor OLED frontal opcional (`hasDisplayScreen`), aletas de dissipador anodizadas CNC (`hasHeatSinkFins`) e antenas articuladas (`antennaCount` `0..6`, inclinação `antennaAngleDegrees`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `routerStyle` | enum | `consumer-desktop` | `consumer-desktop`, `mesh-cylinder`, `gaming-spider`, `rackmount-1u`, `retro-modem` | Sempre | weighted |
| `widthMeters` | float | `0.24` | `m`, `0.06..0.48`, passo `0.01` | `routerStyle` | triangular |
| `depthMeters` | float | `0.16` | `m`, `0.10..0.28`, passo `0.01` | `routerStyle` | triangular |
| `heightMeters` | float | `0.044` | `m`, `0.032..0.26`, passo `0.004` | `routerStyle` | triangular |
| `antennaCount` | int | `4` | `0..6`, passo `1` | `routerStyle !== 'mesh-cylinder'` | uniform |
| `antennaAngleDegrees` | int | `15` | `deg`, `0..45`, passo `5` | `antennaCount > 0` | triangular |
| `portCount` | int | `5` | `2..12`, passo `1` | Sempre | uniform |
| `hasDisplayScreen` | bool | `false` | boolean | `routerStyle !== 'retro-modem'` | weighted |
| `hasHeatSinkFins` | bool | `false` | boolean | `routerStyle === 'consumer-desktop' \|\| routerStyle === 'gaming-spider'` | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `plastic-molded` / `#1f242c` | polímero, metais, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-iron` / `#47505c` | polímero, metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.36` / `1.0` / `matte` / `0.04` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `ROUTER_MESH_NO_ANTENNAS`: nós `mesh-cylinder` utilizam antenas internas e exigem `antennaCount = 0`.
- `ROUTER_GAMING_MIN_ANTENNAS`: roteadores `gaming-spider` exigem pelo menos 4 antenas externas.
- `ROUTER_ANTENNA_SPACING`: largura e profundidade precisam comportar a quantidade de antenas externas sem sobreposição (`>= 0,032 m` por haste acima de 2 antenas).
- `ROUTER_RACKMOUNT_DIMENSIONS`: roteadores `rackmount-1u` exigem largura mínima de `0,42 m` (padrão 19") e altura máxima de `0,068 m`.
- `ROUTER_MESH_PROPORTIONS`: nós `mesh-cylinder` exigem altura mínima de `0,12 m` e pegada aproximadamente circular (`|largura - profundidade| <= 0,03 m`).
- `ROUTER_RETRO_NO_DISPLAY`: modems clássicos `retro-modem` usam apenas LEDs discretos e rejeitam `hasDisplayScreen = true`.
- `ROUTER_STYLE_NO_HEATSINK_FINS`: arquiteturas `mesh-cylinder`, `rackmount-1u` e `retro-modem` rejeitam `hasHeatSinkFins = true`.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `dualband-home-ax` (Roteador Dual-Band 4 Antenas)
3. `mesh-tower-white` (Nó Wi-Fi Mesh Cilíndrico)
4. `gaming-hex-router` (Roteador Gamer Hex-Antena)
5. `rackmount-switch-1u` (Roteador Rack 1U 19")
6. `retro-adsl-vertical` (Modem ADSL Vertical Clássico)
7. `atompunk-subspace-relay` (Repetidor Subespacial Atompunk)
8. `steampunk-aether-transceiver` (Transceptor de Éter Steampunk)
9. `wifi7-oled-heatsink` (Roteador Tri-Band Wi-Fi 7 OLED)
10. `mesh-tower-oled` (Nó Mesh Cilíndrico com Visor)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Pés de borracha ancorados em `Y = 0`, bloco principal adaptado à arquitetura selecionada, aletas superiores de resfriamento ou dissipador CNC extrudado (`hasHeatSinkFins`) em LOD0/1, cavidades RJ45 metálicas (`portCount`) e tomada cilíndrica DC traseira em LOD0.
- Antenas em duas partes (colar giratório articulado + haste cônica/paddle inclinada por `antennaAngleDegrees`) distribuídas simetricamente nas laterais e traseira.
- Visor OLED frontal emoldurado (`router-oled-screen` com `generic-ui`) quando `hasDisplayScreen = true` e faixa/LEDs de telemetria em material emissivo dedicado quando `isPoweredLit = true`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; cantoneiras rebitadas, `side-gears` e `pressure-gauge` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `accent`, `led`, `screen` (quando `hasDisplayScreen = true`).
- Support surfaces: `bottom` (`Y = 0`).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel` (`perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (`gear`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/router.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
