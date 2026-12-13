# L3 | Criado-Mudo (`furniture.nightstand`)

ID `furniture.nightstand`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências
Criado-mudo / mesa de cabeceira paramétrica apoiada em `Y = 0` (ou fixada à parede em `wall-floating`), pivô base-centro, frente das gavetas em `+Z` e fundo em `-Z`. Suporta 5 arquiteturas (`classic-legs`, `cubby-drawer` com nicho aberto superior, `plinth-modern` com rodapé recuado, `wall-floating` com trilho traseiro French-cleat, `metal-frame` com estrutura tubular em escada contínua), 3 acabamentos frontais (`smooth`, `shaker-framed`, `fluted`), 1–3 gavetas deslizantes com articulação real da gaveta superior (`drawerOpenRatio: 0..0.70`) revelando caixa interna oca, 4 puxadores (`knob`, `bar`, `cup-pull`, `recessed`), prateleira inferior ripada opcional (`hasLowerShelf`), ponto de recarga USB-C/tomada no tampo (`hasPowerHub`) e guarda-objetos traseiro elevado (`hasBacksplashLip`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema
| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `nightstandStyle` | enum | `classic-legs` | `classic-legs`, `cubby-drawer`, `plinth-modern`, `wall-floating`, `metal-frame` | Sempre | weighted |
| `frontStyle` | enum | `smooth` | `smooth`, `shaker-framed`, `fluted` | Sempre | weighted |
| `widthMeters` | float | `0.50` | `m`, `0.36..0.72`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.42` | `m`, `0.32..0.58`, passo `0.02` | Sempre | triangular |
| `heightMeters` | float | `0.56` | `m`, `0.24..0.74`, passo `0.02` | `nightstandStyle`, `legHeightMeters`, `drawerCount` | triangular |
| `legHeightMeters` | float | `0.14` | `m`, `0.04..0.28`, passo `0.02` | `nightstandStyle !== 'wall-floating'` | triangular |
| `drawerCount` | int | `2` | `1..3`, passo `1` | `nightstandStyle`, `heightMeters` | weighted |
| `drawerOpenRatio` | float | `0.0` | `0.0..0.70`, passo `0.05` | Sempre | fixed |
| `handleStyle` | enum | `knob` | `knob`, `bar`, `cup-pull`, `recessed` | Sempre | weighted |
| `hasBacksplashLip` | bool | `false` | boolean | Sempre | weighted |
| `hasLowerShelf` | bool | `false` | boolean | `nightstandStyle !== 'wall-floating' && nightstandStyle !== 'plinth-modern'` | weighted |
| `hasPowerHub` | bool | `false` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `wood-light` / `#c89f72` | madeiras, metal, polímero | Sempre | weighted/uniform |
| `topMaterial` / `topColor` | material/color | `wood-light` / `#c89f72` | madeiras, mármore, concreto, polímero | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `fantasy-ornate` / `#c89f52` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.48` / `1.0` / `satin` / `0.06` / `0.05` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)
- `NIGHTSTAND_FLOATING_TOO_TALL`: `wall-floating` com `heightMeters > 0.44 m`.
- `NIGHTSTAND_FLOOR_TOO_LOW`: altura útil da carcaça (`heightMeters - baseH - 0.024`) inferior a `0.16 m`.
- `NIGHTSTAND_PLINTH_TOO_TALL`: `plinth-modern` com `legHeightMeters > 0.12 m`.
- `NIGHTSTAND_METAL_FRAME_TOO_MANY_DRAWERS`: `metal-frame` suporta no máximo `2` gavetas suspensas sobre a estrutura aberta.
- `NIGHTSTAND_LOWER_SHELF_INCOMPATIBLE`: `hasLowerShelf` requer pés/estrutura aberta (incompatível com `wall-floating` e `plinth-modern`).
- `NIGHTSTAND_LOWER_SHELF_TOO_LOW`: prateleira inferior exige `legHeightMeters >= 0.12 m`.
- `NIGHTSTAND_DRAWERS_TOO_CRAMPED`: cada gaveta ficaria abaixo de `0.085 m` considerando o nicho superior em `cubby-drawer`.

### Presets oficiais (10)
1. `base-neutral` (Modelo Base Neutro)
2. `midcentury-oak-cubby` (Mid-Century Oak Cubby Nightstand)
3. `classic-walnut-marble` (Walnut & Carrara Marble Nightstand)
4. `japandi-low-plinth` (Japandi Low Plinth Nightstand)
5. `minimal-floating-bedside` (Minimalist Floating Wall Nightstand)
6. `industrial-three-drawer` (Industrial Steel Three-Drawer)
7. `atompunk-orbital-nightstand` (Criado-Mudo Orbital Atompunk)
8. `steampunk-chronometer-nightstand` (Criado-Mudo Cronômetro Steampunk)
9. `industrial-metal-frame-oak` (Industrial Metal-Frame Oak Nightstand)
10. `fluted-walnut-brass-bedside` (Fluted Walnut & Marble Nightstand)

## Construção
Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.
- Base/pernas ancoradas em `Y = 0`: 4 pernas cônicas com avental estrutural, rodapé recuado em `plinth-modern`, caixa tubular contínua de aço em `metal-frame` ou corpo rente ao piso com trilho traseiro metálico em `wall-floating`.
- Prateleira inferior ripada opcional (`hasLowerShelf`) entre pernas/montantes e hub de tomadas no canto posterior do tampo (`hasPowerHub`).
- Carcaça oca real (base, laterais, fundo e prateleira divisória em `cubby-drawer`) sob tampo com balanço e guarda-objetos traseiro opcional.
- Gavetas com folga perimetral de `4 mm`, frentes opcionais `shaker-framed` ou `fluted`, puxadores metálicos (`knob`, `bar`, `cup-pull`, `recessed`) e caixa interna oca real quando a gaveta superior desliza em `+Z`.
- Componentes V2: `perimeter-trim`, `status-lights` e pés cônicos cromados em `atompunk`; cantoneiras rebitadas, `side-gears` e `pressure-gauge` (cronômetro vitoriano sobre o tampo) em `steampunk`.

## Metadados, materiais e LOD
- Slots: `body`, `top`, `hardware`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`Y = heightMeters`), `cubby-shelf` (quando `cubby-drawer`), `lower-shelf` (quando `hasLowerShelf`).
- Connectors: `floor-mount` (ou `wall-mount` em `wall-floating`), `tabletop-mount` (`Y = heightMeters`, compatível com `desk-lamp`, `alarm-clock`, `book`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite
`tests/nightstand.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
