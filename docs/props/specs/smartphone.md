# L3 | Smartphone (`electronics.smartphone`)

ID `electronics.smartphone`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Aparelho telefônico portátil com origem base-centro em `Y = 0` e frente voltada para `+Z`. Suporta 5 arquiteturas (`modern-slab` smartphone contemporâneo com ilha de câmera traseira — incluindo platô fotográfico `circular-island` — e recortes/cápsula superior; `feature-phone` aparelho clássico dos anos 2000 com tela compacta, D-pad, teclado numérico físico 3×4 e antena stubby opcional; `flip-foldable` dobrável articulado por dobradiça com `foldAngleDegrees`, mini-tela externa e câmeras traseiras; `rugged-armor` blindado com cantoneiras emborrachadas reforçadas e anel octogonal de proteção de câmera; `slider-retro` deslizante revelando teclado físico inferior), caneta stylus integrada no trilho (`hasStylus`), anel magnético traseiro Qi2/MagSafe (`hasMagRing`) e 3 modos de apoio (`charging-dock` suporte de carregamento inclinado a ~74°, `kickstand` haste traseira articulada e `flat` apoiado horizontalmente sem flutuar nem enterrar o módulo de câmera). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `phoneStyle` | enum | `modern-slab` | `modern-slab`, `feature-phone`, `flip-foldable`, `rugged-armor`, `slider-retro` | Sempre | weighted |
| `standStyle` | enum | `charging-dock` | `charging-dock`, `kickstand`, `flat` | Sempre (`phoneStyle`) | weighted |
| `screenInches` | float | `6.4` | `in`, `3.0..7.2`, passo `0.1` | `phoneStyle` | triangular |
| `thicknessMeters` | float | `0.009` | `m`, `0.007..0.024`, passo `0.001` | `phoneStyle` | triangular |
| `foldAngleDegrees` | int | `125` | `deg`, `45..180`, passo `5` | `phoneStyle === 'flip-foldable'` | triangular |
| `cameraLayout` | enum | `triple-matrix` | `single-lens`, `dual-vertical`, `triple-matrix`, `visor-bar`, `circular-island` | `phoneStyle` | weighted |
| `hasSideButtons` | bool | `true` | boolean | Sempre | weighted |
| `hasProtectionCase` | bool | `false` | boolean | Sempre | weighted |
| `hasStylus` | bool | `false` | boolean | `phoneStyle === 'modern-slab' \|\| phoneStyle === 'rugged-armor'` | weighted |
| `hasMagRing` | bool | `false` | boolean | `phoneStyle === 'modern-slab'` | weighted |
| `screenState` | enum | `generic-ui` | `off`, `generic-ui`, `broadcast-bars`, `phosphor-amber`, `solid-color` | Sempre | weighted |
| `screenColor` | color | `#1b293b` | hex | `screenState` (`off`/`solid-color`) | uniform |
| `bodyMaterial` / `bodyColor` | material/color | `metal-iron` / `#2c323d` | metais, polímero, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-steel` / `#8f99a6` | metais, polímero | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.24` / `1.0` / `satin` / `0.04` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `SMARTPHONE_FLIP_NO_DOCK`: aparelhos dobráveis (`flip-foldable`) não utilizam base vertical `charging-dock` (usar `flat` ou `kickstand`).
- `SMARTPHONE_SLIM_TOO_THICK`: o modelo `modern-slab` exige espessura de corpo máxima de `0,012 m`.
- `SMARTPHONE_RETRO_MIN_THICKNESS`: os modelos `feature-phone`, `rugged-armor` e `slider-retro` exigem espessura mínima de `0,012 m`.
- `SMARTPHONE_CAMERA_LAYOUT_FEATURE`: o modelo `feature-phone` aceita apenas `single-lens` ou `dual-vertical`.
- `SMARTPHONE_SCREEN_DIAGONAL_RANGE`: `feature-phone` limita a tela a `<= 4,2"` enquanto `modern-slab`/`flip-foldable` exigem `>= 5,4"`.
- `SMARTPHONE_STYLUS_UNSUPPORTED`: compartimento de caneta stylus integrada (`hasStylus`) aplica-se apenas a `modern-slab` e `rugged-armor`.
- `SMARTPHONE_MAGRING_SLAB_ONLY`: anel magnético Qi2/MagSafe (`hasMagRing`) é exclusivo de `modern-slab`.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `flagship-slab-pro` (Smartphone Pro Alumínio)
3. `retro-feature-2004` (Celular Clássico 2004)
4. `clamshell-fold-5g` (Dobrável Clamshell Articulado)
5. `rugged-tactical-field` (Smartphone Blindado de Campo)
6. `slider-communicator` (Slider Comunicador Retrô)
7. `atompunk-pocket-comm` (Comunicador de Bolso Atompunk)
8. `steampunk-brass-telegraph` (Telégrafo de Bolso Steampunk)
9. `ultra-note-stylus-pro` (Ultra Note Titânio com Stylus)
10. `minimal-flat-midnight` (Minimalista Plano Meia-Noite)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Chassi arredondado com módulo traseiro de lentes e aros metálicos salientes (`cameraLayout`, incluindo platô cilíndrico centralizado `circular-island` com 3 lentes + flash), anel magnético Qi2 traseiro (`hasMagRing`), caneta stylus metálica semi-encaixada no trilho lateral com realocação inteligente de botões laterais (`hasStylus` + `hasSideButtons`) e capa protetora envolvente opcional (`hasProtectionCase`).
- No `flip-foldable`, corpo inferior apoiado com precisão e dobradiça cilíndrica traseira articulando o conjunto de tela superior por `foldAngleDegrees`, além de visor secundário externo.
- No `charging-dock`, base chanfrada e almofada inclinada ancoram em `Y = 0` sustentando o aparelho sem penetração.
- Tela plana frontal em slot dedicado posicionada à frente da placa de fundo e recuada sob o anel do bisel, evitando z-fighting.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; cantoneiras rebitadas, `side-gears` e `pressure-gauge` na base/chassi em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `accent`, `bezel`, `screen`.
- Support surfaces: `bottom` (`Y = 0`).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel` (`perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (`gear`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/smartphone.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
