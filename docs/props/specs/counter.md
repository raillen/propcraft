# L3 | Balcão (`furniture.counter`)

ID `furniture.counter`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Balcão modular paramétrico apoiado em `Y = 0` por rodapé recuado contínuo (`toe-kick`), pivô base-centro, frente voltada para `+Z` (atendimento/cliente) e lado traseiro aberto em `-Z` (operador, com prateleiras internas reais). Suporta 5 arquiteturas (`kitchen` em ilha/bancada, `bar` com apoia-pés tubular frontal, `reception` com bancada interna de atendimento e sobre-tampo elevado frontal, `l-corner` com retorno lateral contínuo, `waterfall-island` com laterais em pedra/madeira até `Y = 0`), 4 acabamentos frontais (`paneled`, `slatted`, `fluted`, `smooth`), bloco traseiro opcional de 2 gavetas do operador (`hasDrawerBank`), protetor salivar em vidro temperado translúcido com prateleira superior (`hasSneezeGuard`), tampo chanfrado com balanço frontal/lateral (`topOverhangMeters`), 1–3 prateleiras traseiras e barra de apoio de pés opcional (`hasFootRail`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `counterStyle` | enum | `kitchen` | `kitchen`, `bar`, `reception`, `l-corner`, `waterfall-island` | Sempre | weighted |
| `frontStyle` | enum | `paneled` | `paneled`, `slatted`, `fluted`, `smooth` | Sempre | weighted |
| `widthMeters` | float | `1.60` | `m`, `0.90..2.60`, passo `0.05` | Sempre | triangular |
| `depthMeters` | float | `0.60` | `m`, `0.45..0.95`, passo `0.05` | Sempre | triangular |
| `heightMeters` | float | `0.92` | `m`, `0.80..1.20`, passo `0.02` | `counterStyle` | triangular |
| `returnLengthMeters` | float | `1.20` | `m`, `0.85..1.80`, passo `0.05` | `counterStyle === 'l-corner'` | triangular |
| `topThicknessMeters` | float | `0.04` | `m`, `0.025..0.070`, passo `0.005` | Sempre | triangular |
| `topOverhangMeters` | float | `0.06` | `m`, `0.02..0.22`, passo `0.01` | `depthMeters` | triangular |
| `toeKickHeightMeters` | float | `0.10` | `m`, `0.06..0.15`, passo `0.01` | `heightMeters` | triangular |
| `shelfCount` | int | `2` | `1..3`, passo `1` | `heightMeters`, `toeKickHeightMeters` | weighted |
| `hasFootRail` | bool | `false` | boolean | `counterStyle !== 'reception'` | weighted |
| `hasDrawerBank` | bool | `false` | boolean | Sempre | weighted |
| `hasSneezeGuard` | bool | `false` | boolean | `counterStyle !== 'reception'` | weighted |
| `topMaterial` / `topColor` | material/color | `stone-marble` / `#e4dfd7` | pedra, madeiras, metal, polímero | Sempre | weighted/uniform |
| `bodyMaterial` / `bodyColor` | material/color | `wood-light` / `#c29869` | madeiras, metal | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-steel` / `#9ba3ac` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.48` / `1.0` / `satin` / `0.06` / `0.05` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `COUNTER_OVERHANG_TOO_DEEP`: `topOverhangMeters` não pode exceder `0.45 * depthMeters` para manter o tampo equilibrado sobre a carcaça.
- `COUNTER_RECEPTION_TOO_LOW`: `reception` exige `heightMeters >= 0.94 m` para acomodar a bancada interna de trabalho (`0.75 m`) e a aba frontal de atendimento.
- `COUNTER_SNEEZE_GUARD_RECEPTION_CONFLICT`: `hasSneezeGuard` não é compatível com `reception` (já possui sobre-tampo elevado).
- `COUNTER_L_CORNER_RETURN_TOO_SHORT`: `l-corner` exige `returnLengthMeters >= depthMeters + 0.30 m` para projetar a ala lateral além do corpo principal.
- `COUNTER_SHELVES_TOO_CRAMPED`: o vão vertical entre prateleiras traseiras precisa de pelo menos `0.16 m`.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `modern-kitchen-island` (Kitchen Marble Island)
3. `pub-oak-bar` (Oak & Brass Bar Counter)
4. `hotel-reception-desk` (Hotel Reception Counter)
5. `cafe-l-corner` (Café L-Corner Counter)
6. `industrial-steel-bar` (Industrial Steel Counter)
7. `atompunk-orbital-bar` (Balcão Orbital Atompunk)
8. `steampunk-apothecary-counter` (Balcão Boticário Steampunk)
9. `waterfall-calacatta-island` (Waterfall Calacatta Marble Island)
10. `espresso-bar-sneeze-guard` (Espresso Bar with Glass Sneeze Guard)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Sweep Engine`, `Assembly Engine`.

- Rodapé recuado em `Y = 0` (`toeKickHeightMeters`) com recuo perimetral evitando Z-fighting; em `waterfall-island`, as ilhargas laterais de pedra/madeira descem até `Y = 0` enquadrando a carcaça.
- Carcaça oca aberta para `-Z` com ilhargas laterais, fundo estrutural inferior, painel frontal em `+Z`, prateleiras traseiras espaçadas uniformemente (`shelfCount`) e bloco superior opcional de gavetas do operador (`hasDrawerBank`).
- Protetor salivar (`hasSneezeGuard`): montantes metálicos com flanges, anteparo frontal inclinado e prateleira pass-through em vidro temperado translúcido (`counter-sneeze-glass`, `alphaMode: 'BLEND'` em GLB).
- Tampo superior chanfrado assentado em `Y = heightMeters - topThicknessMeters`; em `l-corner`, a ala lateral estende-se em `-X` para `+Z`; em `reception`, há mesa interna traseira a `0.75 m` e sobre-tampo frontal elevado.
- Apoio de pés (`hasFootRail`): barra tubular ao longo de `+Z` sustentada por suportes ancorados ao rodapé/frente.
- Componentes V2: `perimeter-trim` no tampo e `status-lights` na frente em `atompunk`; `side-gears` no flanco direito, `pressure-gauge` frontal e `steam-conduit` lateral em `steampunk`.

## Metadados, materiais e LOD

- Slots: `top`, `body`, `accent`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`Y = heightMeters`), `inner-shelf-1`, `sneeze-shelf` (quando `hasSneezeGuard`).
- Connectors: `floor-mount`, `counter-top`, `snap-left` (`[-widthMeters/2, 0, 0]`), `snap-right` (`[widthMeters/2, 0, 0]`).
- Sockets internos: `top-perimeter` (tags `perimeter-trim`, `analog-dial`), `side-flank` (tags `gear`, `tube`).
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite

`tests/counter.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
