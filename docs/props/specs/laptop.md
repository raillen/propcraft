# L3 | Notebook / Laptop (`electronics.laptop`)

ID `electronics.laptop`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Computador portátil dobrável (clamshell / 2-em-1) com origem base-centro em `Y = 0` e frente do apoio de pulso voltada para `+Z`. Suporta 5 arquiteturas (`ultrabook` em alumínio fino afilado com chanfro frontal de abertura, `gaming` com saídas de ar traseiras escalonadas e teclas WASD destacadas, `retro-chunky` anos 90 espesso com trava frontal, baia ótica, TrackPoint e botões de mouse, `rugged-field` blindado com amortecedores de canto, nervuras na tampa, alça frontal de transporte e tampas laterais estanques, `convertible-2in1` conversível 360° com dobradiça dupla de embreagem), ângulo articulado da tampa (`lidAngleDegrees` entre `0°` fechado, `145°` em clamshell e até `180°` plano em `convertible-2in1`), teclado compacto ou estendido com bloco numérico (`keyboardLayout`), retroiluminação da bandeja do teclado (`hasKeyboardBacklight`), obturador físico de privacidade da webcam com microfones (`hasPrivacyShutter`), leitor biométrico no apoio de pulso, touchpad opcional, grades de alto-falante estéreo (`hasSpeakerGrilles`), caneta ativa acoplada opcional (`hasStylus`), portas laterais USB/HDMI/áudio, dobradiça traseira cilíndrica e 5 estados de tela emissivos (`off`, `broadcast-bars`, `generic-ui`, `phosphor-amber`, `solid-color`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `laptopType` | enum | `ultrabook` | `ultrabook`, `gaming`, `retro-chunky`, `rugged-field`, `convertible-2in1` | Sempre | weighted |
| `diagonalInches` | int | `15` | `in`, `11..18`, passo `1` | `laptopType` | triangular |
| `lidAngleDegrees` | int | `108` | `deg`, `0..180`, passo `5` | `laptopType` | triangular |
| `keyboardLayout` | enum | `compact` | `compact`, `full-numpad` | `diagonalInches` | weighted |
| `hasTouchpad` | bool | `true` | boolean | Sempre | weighted |
| `hasSpeakerGrilles` | bool | `true` | boolean | Sempre | weighted |
| `hasStylus` | bool | `false` | boolean | `laptopType !== 'retro-chunky'` | weighted |
| `hasPrivacyShutter` | bool | `true` | boolean | `laptopType !== 'retro-chunky'` | weighted |
| `hasKeyboardBacklight` | bool | `false` | boolean | `laptopType !== 'retro-chunky'` | weighted |
| `baseThicknessMeters` | float | `0.016` | `m`, `0.011..0.044`, passo `0.002` | `laptopType` | triangular |
| `screenState` | enum | `generic-ui` | `off`, `broadcast-bars`, `generic-ui`, `phosphor-amber`, `solid-color` | Sempre | weighted |
| `screenColor` | color | `#18222e` | hex | `screenState === 'off' \|\| screenState === 'solid-color'` | uniform |
| `bodyMaterial` / `bodyColor` | material/color | `metal-steel` / `#c8cfd8` | metais, polímero, madeira | Sempre | weighted/uniform |
| `keycapMaterial` / `keycapColor` | material/color | `plastic-molded` / `#1e232b` | polímero, metal, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-iron` / `#4f5864` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.28` / `1.0` / `satin` / `0.04` / `0.03` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `LAPTOP_ULTRABOOK_TOO_THICK`: modelos `ultrabook` e `convertible-2in1` exigem espessura máxima da base de `0,022 m`.
- `LAPTOP_RETRO_TOO_THIN`: modelos `retro-chunky` dos anos 90 exigem espessura mínima da base de `0,026 m`.
- `LAPTOP_RUGGED_TOO_THIN`: modelos blindados `rugged-field` exigem espessura mínima da base de `0,024 m` para acomodar amortecedores e alça frontal.
- `LAPTOP_NUMPAD_TOO_NARROW`: o layout com teclado numérico (`full-numpad`) exige chassi de pelo menos `15"`.
- `LAPTOP_GAMING_TOO_SMALL`: modelos `gaming` exigem tela mínima de `14"` para acomodar o sistema térmico.
- `LAPTOP_OVER_EXTENDED_HINGE`: apenas modelos `convertible-2in1` podem abrir além de `145°` (até `180°`).
- `LAPTOP_RETRO_NO_STYLUS`: notebooks `retro-chunky` anos 90 não suportam dock magnético de caneta `hasStylus`.
- `LAPTOP_RETRO_NO_BACKLIGHT`: notebooks `retro-chunky` anos 90 não possuem retroiluminação de teclado (`hasKeyboardBacklight`).

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `ultrabook-pro-14` (Ultrabook Alumínio 14")
3. `gaming-rig-17` (Notebook Gamer 17")
4. `closed-commuter-13` (Portátil 13" Fechado)
5. `retro-90s-chunky` (Notebook Vintage Anos 90)
6. `developer-workstation-16` (Estação Móvel 16" Numpad)
7. `atompunk-orbital-book` (Terminal Portátil Atompunk)
8. `steampunk-brass-ledger` (Cronógrafo Portátil Steampunk)
9. `rugged-field-expedition` (Notebook Blindado de Campo)
10. `convertible-studio-2in1` (Conversível 2-em-1 com Caneta)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Base inferior sobre 4 pés de borracha em `Y = 0` com perfil afilado em `ultrabook` / `convertible-2in1` e recorte frontal de abertura; deck superior com cavidade de teclado, bandeja emissiva opcional `laptop-keyboard-backlight` (`0,6 mm` via `buildExtrudedPanelMesh` abaixo das teclas elevadas), fileiras discretas de teclas (em `LOD0`, com destaque WASD em `gaming`) ou barras agrupadas (`LOD1/LOD2`), touchpad rebaixado (ou TrackPoint + botões físicos em `retro-chunky` / `rugged-field`), leitor de digital, grades estéreo (`hasSpeakerGrilles`), botão power no deck, caneta stylus acoplada opcional (`hasStylus`) e portas I/O laterais em `LOD0`.
- Dobradiça cilíndrica traseira contínua (`buildRevolutionSurfaceMesh`) com mancais usinados nas pontas (e colares duplos de embreagem em `convertible-2in1`) articulando a tampa exatamente em torno do eixo conforme `lidAngleDegrees`, obturador físico de privacidade e microfones duplos na moldura superior (`hasPrivacyShutter` em `LOD0`) e emblema traseiro usinado na tampa.
- Saídas traseiras escalonadas em `gaming`; nervuras laterais, baia ótica e trava frontal em `retro-chunky`; amortecedores de canto, alça tubular frontal, tampas de porta vedadas e nervuras blindadas na tampa em `rugged-field`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `side-gears`, `pressure-gauge` e cantoneiras de latão em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `keycap`, `screen`, `accent`, `backlight` (bandeja emissiva do teclado quando `hasKeyboardBacklight` ativo).
- Support surfaces: `bottom` (`Y = 0`), `palm-rest` (superfície superior do chassi quando aberto; `top-lid` quando fechado).
- Connectors: `floor-mount` (mesa/bancada em `Y = 0`).
- Sockets internos: `hinge-deck` (tags `light-strip`, `analog-dial`, `perimeter-trim`), `chassis-side` (tags `gear`, `tube`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/laptop.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
