# L3 | Fogão (`appliances.stove`)

- **ID**: `appliances.stove`
- **Prioridade**: P1 · **generatorVersion**: `1` · **Classe de orçamento**: `medium` (alvo LOD0 <= 12.000 tris; LOD1 <= 5.000 tris; LOD2 <= 1.500 tris)
- **Links**: [Categoria Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md)

## Características e referências

Fogão de piso residencial/comercial apoiado em `Y = 0`, pivô base-centro, frente em `+Z`, com três tipos de mesa de cocção (`gas` com queimadores e trempes de ferro fundido, `electric-coil` com espirais metálicas e `induction` com tampo vitrocerâmico e zonas marcadas), 4 a 6 bocas distribuídas na área útil, forno com cavidade real e grade interna, porta do forno articulada em torno do eixo X inferior (`0°–85°`), visor de vidro opcional, painel frontal de manípulos, gaveta aquecedora inferior e espelho traseiro (`backsplash`) opcional.

## Schema

| Chave | Tipo | Default | Domínio / unidade | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `cooktopType` | enum | `gas` | `gas`, `electric-coil`, `induction` | sempre visível | `weighted` |
| `burnerCount` | int | `4` | `4..6` | `6` exige `widthMeters >= 0.72` | `weighted` |
| `widthMeters` | float | `0.76` | `0.52..1.10 m` (0.02) | correlacionado com `burnerCount` | `triangular` |
| `depthMeters` | float | `0.64` | `0.54..0.78 m` (0.02) | sempre visível | `triangular` |
| `heightMeters` | float | `0.90` | `0.80..0.98 m` (0.02) | altura da mesa de cocção | `triangular` |
| `hasBacksplash` | bool | `true` | `true/false` | sempre visível | `weighted` |
| `backsplashHeightMeters` | float | `0.18` | `0.08..0.32 m` (0.02) | visível quando `hasBacksplash === true` | `triangular` |
| `hasOvenWindow` | bool | `true` | `true/false` | sempre visível | `weighted` |
| `ovenDoorAngleDegrees` | float | `0` | `0..85 °` (5) | sempre visível | `fixed` |
| `hasWarmingDrawer` | bool | `true` | `true/false` | sempre visível | `weighted` |
| `bodyMaterial` / `bodyColor` | enum/color | `metal-steel` / `#cfd5dc` | aço, pintado, ferro | sempre visível | `weighted` |
| `cooktopMaterial` / `cooktopColor` | enum/color | `metal-iron` / `#262a30` | ferro, aço, vidro | sempre visível | `weighted` |
| `hardwareMaterial` / `hardwareColor` | enum/color | `metal-chrome` / `#b4bcc6` | metais | sempre visível | `weighted` |

### Validação semântica
- `burnerCount === 6` exige `widthMeters >= 0.72 m` (3 colunas × 2 fileiras sem sobreposição de queimadores).
- `burnerCount === 5` exige `widthMeters >= 0.66 m` (queimador central tripla-chama + 4 cantos).
- `depthMeters >= 0.54 m` para acomodar cavidade do forno e 2 fileiras de bocas.

## Construção

Carcaça metálica isolada via `buildExtrudedPanelMesh` com cavidade real do forno + grade interna + puxador tubular + porta articulada em torno de `y = ovenBottomY, z = frontZ`, botões rotativos revolucionados via `buildRevolutionSurfaceMesh`, queimadores + trempes em cruz (`gas`), anéis helicoidais (`electric-coil`) ou mesa plana vitrocerâmica (`induction`), além dos componentes V2 (`perimeter-trim` + `status-lights` sob `atompunk`, `pressure-gauge` + `steam-valve` + `steam-conduit` sob `steampunk`).

## Metadados, materiais e LOD

- Slots: `body`, `cooktop`, `grate`, `hardware`, `glass`, `interior`.
- Support surfaces: `cooktop` em `Y = heightMeters`, `oven-rack` no interior da cavidade.
- Connectors: `floor-anchor`, `wall-back`, `range-hood-alignment` acima do cooktop.
- 8 presets oficiais (incluindo `base-neutral`, `atompunk-galley-range` e `steampunk-iron-hearth`).

## Aceite

Suíte `tests/stove.test.ts` (3 tipos de mesa, 4/5/6 bocas, porta articulada, 8 presets dentro do orçamento médio LOD0 <= 12.000 tris, validação didática, 4 representações × 3 designs, LOD monotônico, 5 seeds fixas, 100 seeds property-based, locks e GLB round-trip) + verificação visual WebGL.
