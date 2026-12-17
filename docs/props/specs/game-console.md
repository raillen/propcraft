# L3 | Console de Videogame (`electronics.game-console`)

ID `electronics.game-console`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Aparelho de entretenimento doméstico ou portátil ancorado na superfície em `Y = 0`, com painel frontal e controles voltados para `+Z`. Suporta 5 arquiteturas estruturais:
- `modern-tower`: torre vertical estilizada com núcleo central contrastante, placas laterais chanfradas/curvas em cunha, fenda frontal de disco óptico, portas USB frontais, barra LED vertical em V e base circular de apoio.
- `slim-horizontal`: console doméstico moderno horizontal em degraus, faixa brilhante frontal, leitor frontal de mídia, botão de ejeção/energia e pés de borracha.
- `retro-cartridge`: deck clássico horizontal dos anos 1990 com tampa de cartucho superior chanfrada, cartucho de jogo encaixado acima do slot (`>= 0,045 m`), 2 a 4 portas frontais para controles e chave deslizante de energia/reset.
- `retro-box`: console caixa anos 2000 robusto em dois volumes com emblema em X / aro luminoso frontal, bandeja de disco óptico rebaixada, grade de ventilação superior/lateral e 4 portas para controles.
- `handheld-docked`: console portátil com tela central emissiva, D-pad, dois joysticks analógicos e 4 botões frontais encaixado em dock de mesa com saída frontal.

Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `consoleStyle` | enum | `modern-tower` | `modern-tower`, `slim-horizontal`, `retro-cartridge`, `retro-box`, `handheld-docked` | Sempre | weighted |
| `widthMeters` | float | `0.11` | `m`, `0.09..0.38`, passo `0.01` | `consoleStyle` | triangular |
| `depthMeters` | float | `0.26` | `m`, `0.06..0.30`, passo `0.01` | `consoleStyle` | triangular |
| `heightMeters` | float | `0.36` | `m`, `0.044..0.42`, passo `0.004` | `consoleStyle` | triangular |
| `orientation` | enum | `vertical` | `vertical`, `horizontal` | `consoleStyle === 'modern-tower' || consoleStyle === 'slim-horizontal'` | weighted |
| `portCount` | int | `2` | `2..4`, passo `1` | Sempre | uniform |
| `hasStand` | bool | `true` | boolean | `consoleStyle !== 'handheld-docked'` | weighted |
| `isDigitalEdition` | bool | `false` | boolean | `consoleStyle === 'modern-tower' \|\| consoleStyle === 'slim-horizontal'` | weighted |
| `hasGamepad` | bool | `false` | boolean | Sempre | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `plastic-molded` / `#eceff3` | polímero, metais, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-iron` / `#1d222b` | polímero, metais, madeira | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.34` / `1.0` / `satin` / `0.04` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `CONSOLE_RETRO_HORIZONTAL_ONLY`: consoles `retro-cartridge` e `retro-box` não operam em orientação vertical.
- `CONSOLE_TOWER_VERTICAL_DIMENSIONS`: arquitetura `modern-tower` na vertical exige altura `>= 0,26 m` e largura máxima de `0,18 m`.
- `CONSOLE_HORIZONTAL_HEIGHT`: consoles horizontais (`slim-horizontal`, `retro-cartridge`, `retro-box`) exigem altura máxima de `0,14 m` e largura mínima de `0,22 m`.
- `CONSOLE_HANDHELD_PROPORTIONS`: `handheld-docked` exige altura entre `0,10 m` e `0,18 m`, largura `>= 0,20 m` e profundidade `<= 0,14 m`.
- `CONSOLE_DIGITAL_EDITION_INCOMPATIBLE`: apenas arquiteturas modernas (`modern-tower` e `slim-horizontal`) suportam a variação `isDigitalEdition = true` sem leitor físico.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro — Torre Vertical)
2. `modern-slim-horizontal` (Console Slim Horizontal)
3. `retro-cartridge-90s` (Console Cartucho Anos 90)
4. `retro-xbox-classic` (Console Caixa Clássico 2000s)
5. `handheld-oled-docked` (Portátil Encaixado em Dock)
6. `compact-digital-tower` (Torre Digital Preta Fosca)
7. `atompunk-nucleonic-deck` (Console Nucleônico Atompunk)
8. `steampunk-babbage-engine` (Caixa de Jogos Babbage Steampunk)
9. `pro-tower-with-gamepad` (Torre Pro com Controle Sem Fio)
10. `retro-arcade-bundle-90s` (Console 16-Bit Retrô com Controle)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Base/pés ancorados estritamente em `Y = 0` (disco pedestal para torre vertical/dock ou 4 sapatas de borracha para horizontais).
- Corpo estrutural principal dividido em núcleo/saia e abas/tampa com fendas de ventilação e slot de mídia ou cartucho com ranhuras laterais (`retro-cartridge`); opção `isDigitalEdition = true` remove a fenda e a saliência do drive óptico em consoles modernos.
- Portas frontais de controle/USB (`portCount`), botões físicos de energia/ejeção, módulo traseiro HDMI/energia em LOD0 e controle sem fio ergonômico opcional (`hasGamepad = true`) apoiado em `Y = 0` à frente do console.
- Iluminação emissiva de status (`led`) quando `isPoweredLit = true`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; cantoneiras rebitadas, `side-gears`, `pressure-gauge` e válvula Edison em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `accent`, `led`.
- Support surfaces: `bottom` (`Y = 0`) e `top` (quando horizontal).
- Connectors: `floor-mount` (`Y = 0`), `top-surface` (para empilhar controle/acessório quando horizontal).
- Sockets internos: `front-panel`, `housing-side`.
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/game-console.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
