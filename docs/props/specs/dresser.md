# L3 | Cômoda (`furniture.dresser`)

ID `furniture.dresser`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Cômoda / chest of drawers paramétrica apoiada em `Y = 0`, pivô base-centro, frentes das gavetas em `+Z` e fundo em `-Z`. Suporta 4 arquiteturas de gaveteiro (`single-column` com gavetas de largura total, `double-column` com duas colunas e divisória central, `triple-column` com três colunas e duas divisórias verticais, `split-top` com fileira superior bipartida), 4 bases (`tapered-legs`, `recessed-plinth`, `bun-feet` torneados, `metal-sled`), 3 estilos de frente (`flat`, `shaker-framed`, `fluted`), cornija superior opcional (`hasCrownMolding`), espelho emoldurado opcional (`hasMirror`), 3–9 gavetas deslizantes com articulação real da gaveta superior direita (`drawerOpenRatio: 0..0.70`) revelando caixa interna oca e 3 estilos de puxador (`bar`, `knob`, `recessed`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `dresserStyle` | enum | `single-column` | `single-column`, `double-column`, `triple-column`, `split-top` | Sempre | weighted |
| `baseStyle` | enum | `tapered-legs` | `tapered-legs`, `recessed-plinth`, `bun-feet`, `metal-sled` | Sempre | weighted |
| `drawerFrontStyle` | enum | `flat` | `flat`, `shaker-framed`, `fluted` | Sempre | weighted |
| `widthMeters` | float | `1.10` | `m`, `0.70..2.00`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.48` | `m`, `0.38..0.62`, passo `0.02` | Sempre | triangular |
| `heightMeters` | float | `0.86` | `m`, `0.60..1.40`, passo `0.02` | `legHeightMeters`, `drawerCount`, `hasMirror` | triangular |
| `legHeightMeters` | float | `0.12` | `m`, `0.04..0.24`, passo `0.01` | `baseStyle`, `heightMeters` | triangular |
| `drawerCount` | int | `4` | `3..9`, passo `1` | `dresserStyle`, `heightMeters`, `legHeightMeters` | weighted |
| `drawerOpenRatio` | float | `0.0` | `0.0..0.70`, passo `0.05` | Sempre | fixed |
| `handleStyle` | enum | `bar` | `bar`, `knob`, `recessed` | Sempre | weighted |
| `hasCrownMolding` | bool | `false` | boolean | Sempre | weighted |
| `hasMirror` | bool | `false` | boolean | `heightMeters <= 1.05` | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `wood-light` / `#c89f6e` | madeiras, metal, polímero | Sempre | weighted/uniform |
| `topMaterial` / `topColor` | material/color | `wood-light` / `#cfa776` | madeiras, mármore, polímero | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `fantasy-ornate` / `#c6a056` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.46` / `1.0` / `satin` / `0.06` / `0.05` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `DRESSER_DOUBLE_COLUMN_ODD_DRAWERS`: `double-column` exige quantidade par de gavetas (divisão igual entre as duas colunas).
- `DRESSER_TRIPLE_COLUMN_DRAWERS`: `triple-column` exige `6` ou `9` gavetas (múltiplo de 3 para 2 ou 3 fileiras).
- `DRESSER_SPLIT_TOP_TOO_FEW`: `split-top` exige ao menos 3 gavetas (2 na fileira superior bipartida + 1 fileira inteira).
- `DRESSER_PLINTH_TOO_TALL`: `recessed-plinth` com `legHeightMeters > 0.12 m`.
- `DRESSER_MIRROR_TOO_TALL_DRESSER`: `hasMirror` exige altura da cômoda `<= 1.05 m`.
- `DRESSER_DRAWERS_TOO_CRAMPED`: altura útil por frente de gaveta abaixo de `0.11 m` considerando as fileiras da arquitetura.
- `DRESSER_COLUMN_TOO_NARROW`: largura por frente de gaveta abaixo de `0.26 m` (colunas estreitas demais para uso).

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `midcentury-walnut-six` (Mid-Century Walnut Six-Drawer)
3. `modern-double-oak` (Modern Double-Column Oak Dresser)
4. `farmhouse-split-top` (Farmhouse Split-Top Dresser)
5. `industrial-steel-eight` (Industrial Steel Eight-Drawer)
6. `japandi-low-wide` (Japandi Low Wide Dresser)
7. `atompunk-orbital-dresser` (Cômoda Orbital Atompunk)
8. `steampunk-victorian-chest` (Cômoda Vitoriana Steampunk)
9. `wide-triple-fluted-walnut` (Triple-Column Fluted Walnut Credenza)
10. `vanity-shaker-mirror-oak` (Vanity Shaker Oak Dresser with Mirror)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`.

- Base ancorada em `Y = 0`: pernas cônicas (`tapered-legs`), rodapé recuado (`recessed-plinth`), pés torneados (`bun-feet`) ou trenós metálicos com travessa central (`metal-sled`).
- Carcaça oca real (base, laterais, fundo) sob tampo chanfrado com cornija superior opcional (`hasCrownMolding`), divisórias verticais em `double-column`/`triple-column` e divisória curta superior em `split-top`.
- Espelho emoldurado opcional (`hasMirror`) ancorado ao fundo do tampo com folha reflexiva dedicada (`dresser-mirror-glass` em `metal-chrome`).
- Gavetas com folga perimetral de `4 mm`, frentes `flat`, `shaker-framed` ou `fluted`, puxadores metálicos e caixa interna oca real quando a gaveta superior direita desliza em `+Z`.
- Componentes V2: `perimeter-trim`, `status-lights` e pés cônicos cromados em `atompunk`; cantoneiras rebitadas, `side-gears` e `pressure-gauge` (manômetro sobre o tampo) em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `top`, `hardware`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`Y = heightMeters`).
- Connectors: `floor-mount`, `tabletop-mount` (`Y = heightMeters`, compatível com `desk-lamp`, `mirror`, `vase`).
- Sockets internos: `top-perimeter` (tags `perimeter-trim`, `analog-dial`), `side-flank` (tag `gear`).
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite

`tests/dresser.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
