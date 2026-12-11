# L3 | Televisor (`electronics.television`)

ID `electronics.television`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Televisor paramétrico com origem base-centro em `Y = 0` e frente voltada para `+Z`. Suporta 4 arquiteturas históricas/contemporâneas (`flat-led` fino 16:9, `crt-box` de tubo convexo 4:3 com funil traseiro, `vintage-console` de gabinete em madeira com grade lateral e dials rotativos, `retro-space` com visor cápsula Space-Age), 4 montagens (`feet` em pés laterais, `pedestal` central, `console-legs` palito cônicas, `wall-mount` com suporte VESA traseiro), antena telescópica em V opcional (`hasAntenna`), soundbar integrada opcional (`hasSoundbar`) e 5 estados de tela emissivos (`off`, `broadcast-bars`, `generic-ui`, `phosphor-amber`, `solid-color`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `tvType` | enum | `flat-led` | `flat-led`, `crt-box`, `vintage-console`, `retro-space` | Sempre | weighted |
| `mountStyle` | enum | `feet` | `feet`, `pedestal`, `console-legs`, `wall-mount` | `tvType` | weighted |
| `diagonalInches` | int | `50` | `in`, `19..75`, passo `1` | `tvType` | triangular |
| `bezelMeters` | float | `0.014` | `m`, `0.006..0.055`, passo `0.002` | Sempre | triangular |
| `bodyDepthMeters` | float | `0.05` | `m`, `0.03..0.46`, passo `0.01` | `tvType` | triangular |
| `hasAntenna` | bool | `false` | boolean | `tvType !== 'flat-led'` | weighted |
| `hasSoundbar` | bool | `false` | boolean | `tvType === 'flat-led'` | weighted |
| `screenState` | enum | `broadcast-bars` | `off`, `broadcast-bars`, `generic-ui`, `phosphor-amber`, `solid-color` | Sempre | weighted |
| `screenColor` | color | `#16202c` | hex | `screenState === 'off' \|\| screenState === 'solid-color'` | uniform |
| `bodyMaterial` / `bodyColor` | material/color | `plastic-molded` / `#1e232b` | polímero, madeiras, metal | Sempre | weighted/uniform |
| `bezelMaterial` / `bezelColor` | material/color | `metal-iron` / `#15181e` | polímero, metais, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-steel` / `#9ba4ae` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.34` / `1.0` / `satin` / `0.04` / `0.03` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `TELEVISION_WALL_MOUNT_INCOMPATIBLE`: `wall-mount` é permitido apenas em televisores planos (`flat-led`), nunca em CRTs profundos.
- `TELEVISION_CRT_TOO_LARGE`: televisores CRT (`crt-box`, `vintage-console`, `retro-space`) têm limite de `36"` na diagonal.
- `TELEVISION_CRT_TOO_SHALLOW`: televisores CRT exigem `bodyDepthMeters >= 0.24 m` para o tubo de imagem traseiro.
- `TELEVISION_FLAT_TOO_THICK`: `flat-led` exige `bodyDepthMeters <= 0.10 m`.
- `TELEVISION_FLAT_TOO_SMALL`: `flat-led` exige `diagonalInches >= 24"`.

### Presets oficiais (8)

1. `base-neutral` (Modelo Base Neutro)
2. `smart-oled-55-feet` (Smart TV 55" Ultra-Fina)
3. `wall-cinema-65` (TV 65" Montada na Parede)
4. `retro-crt-90s-27` (TV CRT Clássica 27")
5. `vintage-wood-console-60s` (TV Console Madeira Anos 60)
6. `space-age-capsule-tv` (TV Cápsula Anos 70)
7. `atompunk-orbital-telly` (Televisor Orbital Atompunk)
8. `steampunk-aetheric-viewer` (Televisor Etérico Steampunk)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Sweep Engine`, `Assembly Engine`.

- Moldura frontal real em 4 trilhos (`buildBezelFrameRails`) recuando a tela para eliminar Z-fighting; telas planas (16:9) para `flat-led` e domo CRT convexo 4:3 para modelos de tubo.
- Carcaça traseira escalonada (`flat-led`), funil cônico traseiro (`crt-box`), gabinete com alto-falante ripado e dois dials giratórios (`vintage-console`) ou carcaça cápsula sobre pedestal giratório (`retro-space`).
- Montagem em `Y = 0`: pés em V, pedestal central, 4 pés cônicos inclinados (`console-legs`) ou suporte traseiro VESA (`wall-mount` com base alinhada a `Y = 0` e conector traseiro `wall-mount`).
- Antena em V telescópica (`buildSweepTubeMesh`) e soundbar inferior com grade.
- Componentes V2: `perimeter-trim`, `status-lights` e `pedestal-base` em `atompunk`; `side-gears`, `pressure-gauge` e `steam-conduit` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `bezel`, `screen`, `accent`.
- Support surfaces: `bottom` (`Y = 0`), `top-housing` (quando plano superior disponível).
- Connectors: `floor-mount` (ou `wall-mount` na traseira quando `mountStyle === 'wall-mount'`).
- Sockets internos: `front-bezel` (tags `perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (tags `gear`, `tube`).
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite

`tests/television.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
