# L3 | Tablet (`electronics.tablet`)

ID `electronics.tablet`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Prancheta eletrônica portátil com origem base-centro em `Y = 0` e frente voltada para `+Z`. Suporta 5 arquiteturas (`pro-slim` tablet fino anodizado 7"–14" com câmera traseira dupla em ilha e grades laterais quádruplas de áudio + porta USB-C no LOD0; `e-reader` leitor digital compacto 6"–9" com moldura assimétrica ergonômica e botões físicos de virar página; `drawing-display` mesa digitalizadora portátil 10"–14" com barra lateral de atalhos e dial rotativo; `rugged-field` prancheta blindada com cantoneiras emborrachadas de impacto; `vintage-slate` slate clássico espesso dos anos 2000 com botões direcionais) e 4 apoios (`folio-easel` capa origami dobrada em cunha traseira apoiada em `Y = 0`, `desk-cradle` base metálica pesada de mesa, `kickstand` haste traseira articulada e `flat` apoiado horizontalmente). Suporta `hasStylus` magnético/encaixado, rotação paisagem/retrato (`orientation`) e capa magnética destacável com teclado e trackpad (`hasKeyboardCover`) em modo paisagem com folio/kickstand. Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `tabletStyle` | enum | `pro-slim` | `pro-slim`, `e-reader`, `drawing-display`, `rugged-field`, `vintage-slate` | Sempre | weighted |
| `standStyle` | enum | `folio-easel` | `folio-easel`, `desk-cradle`, `kickstand`, `flat` | Sempre (`tabletStyle`) | weighted |
| `orientation` | enum | `landscape` | `landscape`, `portrait` | Sempre | weighted |
| `diagonalInches` | int | `11` | `in`, `6..14`, passo `1` | `tabletStyle` | triangular |
| `thicknessMeters` | float | `0.007` | `m`, `0.006..0.022`, passo `0.001` | `tabletStyle` | triangular |
| `tiltAngleDegrees` | int | `65` | `deg`, `45..80`, passo `5` | `standStyle !== 'flat'` | triangular |
| `hasStylus` | bool | `true` | boolean | Sempre | weighted |
| `hasKeyboardCover` | bool | `false` | boolean | `orientation === 'landscape' && (standStyle === 'folio-easel' \|\| standStyle === 'kickstand') && tabletStyle !== 'e-reader'` | weighted |
| `screenState` | enum | `generic-ui` | `off`, `generic-ui`, `broadcast-bars`, `phosphor-amber`, `solid-color` | Sempre | weighted |
| `screenColor` | color | `#1a2838` | hex | `screenState` (`off`/`solid-color`) | uniform |
| `bodyMaterial` / `bodyColor` | material/color | `metal-steel` / `#646e7a` | metais, polímero, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-iron` / `#222730` | metais, polímero, tecido | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.26` / `1.0` / `satin` / `0.04` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `TABLET_PRO_TOO_THICK`: os modelos `pro-slim` e `e-reader` exigem espessura máxima de `0,011 m`.
- `TABLET_EREADER_TOO_LARGE`: o leitor `e-reader` limita a diagonal a no máximo `9"`.
- `TABLET_DRAWING_TOO_SMALL`: a mesa `drawing-display` exige diagonal mínima de `10"`.
- `TABLET_HEAVY_TOO_THIN`: os modelos `rugged-field` e `vintage-slate` exigem espessura mínima de `0,013 m`.
- `TABLET_KEYBOARD_COVER_CONSTRAINTS`: a capa teclado (`hasKeyboardCover`) exige `orientation === 'landscape'`, apoio `folio-easel` ou `kickstand` e não é compatível com `e-reader`.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `pro-studio-12` (Tablet Pro Estúdio 12")
3. `ereader-paper-7` (Leitor Digital E-Ink 7")
4. `drawing-pen-display-13` (Display Criativo 13" com Caneta)
5. `rugged-survey-10` (Tablet Blindado de Campo 10")
6. `vintage-slate-2003` (Slate Clássico 2003)
7. `atompunk-databook` (Prancheta Orbital Atompunk)
8. `steampunk-cartography-slate` (Prancheta de Cartografia Steampunk)
9. `pro-keyboard-workstation` (Workstation Pro com Capa Teclado)
10. `artist-easel-14-studio` (Mesa Digitalizadora Estúdio 14")

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Bisel contínuo arredondado (`buildRoundedBezelFrame`) abrigando a placa de tela (`buildFlatScreenPlane`) posicionada à frente da placa traseira e recuada atrás do lábio frontal para eliminar z-fighting.
- Módulo traseiro de câmera com lente dupla vertical + ponto de flash no LOD0 (exceto `e-reader`/`drawing-display`), grades quádruplas laterais de alto-falante + bisel USB-C no LOD0, micro botões laterais de volume/energia e caneta ativa (`hasStylus`) acoplada magneticamente à borda superior.
- Suporte `folio-easel` formado por base plana apoiada em `Y = 0` e aba dobrada traseira formando triângulo estável atrás da prancheta inclinada em `tiltAngleDegrees`, com opção de deck teclado magnético destacável (`hasKeyboardCover`) contendo dobradiça magnética, matriz de teclas 5 fileiras (individuais no LOD0, tiras no LOD1) e trackpad frontal estendido em `Y = 0`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; cantoneiras rebitadas, `side-gears`, `pressure-gauge` e lâmpada Edison em `steampunk` (alinhando corretamente à borda frontal da capa teclado quando ativa).

## Metadados, materiais e LOD

- Slots: `body`, `accent`, `bezel`, `screen`.
- Support surfaces: `bottom` (`Y = 0`).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel` (`perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (`gear`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/tablet.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
