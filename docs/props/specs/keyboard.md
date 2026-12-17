# L3 | Teclado (`electronics.keyboard`)

ID `electronics.keyboard`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Teclado de mesa com origem base-centro em `Y = 0` e frente voltada para `+Z` (borda frontal mais baixa inclinada ergonomicamente em direção ao usuário). Suporta 5 layouts/arquiteturas (`full-size` 100% com bloco numérico e LEDs indicadores, `tkl` 80% sem numérico, `compact-60` 60% minimalista de moldura alta, `retro-ibm` terminal vintage anos 80 com cunha escalonada alta, degrau superior para teclas de função e brasão frontal, e `ergo-split` ergonômico bipartido estilo Alice com duas alas anguladas em `±10°` e barra de espaço dividida), teclas individuais esculpidas em tronco piramidal sem sobreposição no LOD0, agrupamento limpo por fileiras no LOD1, placa emissiva opcional sob as teclas (`isBacklit`), knob rotativo CNC recartilhado com colarinho usinado (`hasRotaryEncoder`), barra traseira chanfrada de peso acústico com friso lateral (`hasWeightBar`), apoio de punhos ergonômico opcional com alas bipartidas em `ergo-split` (`hasWristRest`), pezinhos traseiros retráteis (`hasInclineFeet`) e cabo trançado/espiralado com conector aviador opcional (`hasCable`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `keyboardLayout` | enum | `tkl` | `full-size`, `tkl`, `compact-60`, `retro-ibm`, `ergo-split` | Sempre | weighted |
| `widthMeters` | float | `0.36` | `m`, `0.28..0.52`, passo `0.01` | `keyboardLayout` | triangular |
| `depthMeters` | float | `0.14` | `m`, `0.10..0.22`, passo `0.01` | `keyboardLayout` | triangular |
| `heightMeters` | float | `0.032` | `m`, `0.022..0.056`, passo `0.002` | `keyboardLayout` | triangular |
| `hasWristRest` | bool | `false` | boolean | Sempre | weighted |
| `hasInclineFeet` | bool | `true` | boolean | Sempre | weighted |
| `hasCable` | bool | `true` | boolean | Sempre | weighted |
| `isBacklit` | bool | `true` | boolean | Sempre | weighted |
| `hasRotaryEncoder` | bool | `false` | boolean | `keyboardLayout !== 'retro-ibm'` | weighted |
| `hasWeightBar` | bool | `false` | boolean | Sempre | weighted |
| `caseMaterial` / `caseColor` | material/color | `metal-iron` / `#262b33` | metais, polímero, madeiras | Sempre | weighted/uniform |
| `keycapMaterial` / `keycapColor` | material/color | `plastic-molded` / `#d8dce2` | polímeros | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `plastic-molded` / `#1d7a6c` | polímero, metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.38` / `1.0` / `satin` / `0.04` / `0.03` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `KEYBOARD_FULLSIZE_TOO_NARROW`: layouts `full-size` e `retro-ibm` exigem largura mínima de `0,40 m` para acomodar o bloco numérico sem sobrepor teclas.
- `KEYBOARD_COMPACT_TOO_WIDE`: o layout `compact-60` deve respeitar largura máxima de `0,36 m` e profundidade máxima de `0,14 m`.
- `KEYBOARD_ERGO_NEEDS_ENVELOPE`: o layout bipartido `ergo-split` exige largura mínima de `0,36 m` e profundidade mínima de `0,15 m`.
- `KEYBOARD_RETRO_NO_ENCODER`: o layout clássico `retro-ibm` não comporta knob rotativo (`hasRotaryEncoder`) em seu chassi escalonado.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `custom-mechanical-tkl` (Mecânico TKL Custom Cabo Espiral)
3. `fullsize-workstation-100` (Teclado Completo 104 Teclas)
4. `compact-60-minimal` (Compacto 60% Minimalista)
5. `retro-terminal-1984` (Terminal Clássico 1984)
6. `ergo-alice-walnut` (Ergonômico Alice Nogueira)
7. `atompunk-console-deck` (Console Orbital Atompunk)
8. `steampunk-typewriter-deck` (Teclado Máquina Steampunk)
9. `custom-75-knob-olive` (Custom CNC Oliva com Knob Rotativo)
10. `wireless-slim-aluminum` (Compacto Alumínio Sem Fio)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Sweep Engine`, `Assembly Engine`.

- Pés frontais de borracha e pés traseiros inclinados/retráteis (`hasInclineFeet`) ancoram em `Y = 0`, inclinando o chassi em cunha limpa (~6°–8°).
- Chassi principal com moldura rebaixada formando poço real para o switch plate, suporte opcional a barra chanfrada de peso acústico traseira + frisos laterais (`hasWeightBar`), e knob rotativo de volume com colarinho usinado no quadrante superior direito (`hasRotaryEncoder`, exceto `retro-ibm`).
- Apoio de punhos (`hasWristRest`) acompanha o ângulo ergonômico em duas alas bipartidas (`±0,13 rad`) quando `keyboardLayout === 'ergo-split'`.
- No LOD0: teclas individuais em tronco piramidal leve (`10` triângulos por tecla, separadas por folga constante) divididas entre teclas alfanuméricas (`keycaps`) e teclas modificadoras/especiais (`accent`: Esc, Enter, barra de espaço e setas/controle).
- No LOD1: agrupamento limpo em tiras por fileira. No LOD2: chassi simplificado + bloco único de teclas.
- Cabo traseiro com alívio de tensão, conector aviador cilíndrico e curva espiralada/ondulada em `buildSweepTubeMesh` apoiada sobre a superfície `Y = 0`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk` (reposicionados para evitar o knob quando ativo); moldura de latão, `pressure-gauge` lateral, `side-gears` e placas laterais rebitadas em `steampunk`.

## Metadados, materiais e LOD

- Slots: `case`, `keycaps`, `accent`, `backlight`.
- Support surfaces: `bottom` (`Y = 0`).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel` (tags `perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (tags `gear`, `tube`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/keyboard.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
