# L3 | Fogão (`appliances.stove`)

- **ID**: `appliances.stove`
- **Prioridade**: P1 · **generatorVersion**: `1` · **Classe de orçamento**: `medium` (alvo LOD0 <= 12.000 tris; LOD1 <= 5.000 tris; LOD2 <= 1.500 tris)
- **Links**: [Categoria Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md)

## Características e referências

Fogão de piso residencial/comercial apoiado em `Y = 0`, pivô base-centro, frente em `+Z`, com quatro tipos de mesa de cocção (`gas` com queimadores e trempes de ferro fundido, `electric-coil` com espirais metálicas, `induction` com tampo vitrocerâmico e zonas marcadas, e `hybrid` combinando zonas a gás à esquerda e indução à direita), dois estilos de trempe (`spider` individual e `continuous` perimetral contínua), 4 a 6 bocas distribuídas na área útil, forno com cavidade real e dupla grade interna, porta do forno articulada em torno do eixo X inferior (`0°–85°`), visor de vidro opcional, painel frontal de manípulos, gaveta aquecedora inferior e espelho traseiro em três perfis (`standard`, `island-trim` e `pro-high-shelf` com prateleira aquecedora superior).

## Schema

| Chave | Tipo | Default | Domínio / unidade | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `cooktopType` | enum | `gas` | `gas`, `electric-coil`, `induction`, `hybrid` | sempre visível (`hybrid` exige `widthMeters >= 0.78` e paridade de bocas) | `weighted` |
| `grateStyle` | enum | `spider` | `spider`, `continuous` | visível em `gas` e `hybrid` | `weighted` |
| `burnerCount` | int | `4` | `4..6` | `5` exige `widthMeters >= 0.66`; `6` exige `>= 0.72` | `weighted` |
| `widthMeters` | float | `0.76` | `0.52..1.10 m` (0.02) | correlacionado com `burnerCount` e `cooktopType` | `triangular` |
| `depthMeters` | float | `0.64` | `0.54..0.78 m` (0.02) | sempre visível | `triangular` |
| `heightMeters` | float | `0.90` | `0.80..0.98 m` (0.02) | altura da mesa de cocção | `triangular` |
| `hasBacksplash` | bool | `true` | `true/false` | sempre visível | `weighted` |
| `backsplashMode` | enum | `standard` | `standard`, `island-trim`, `pro-high-shelf` | visível quando `hasBacksplash === true` | `weighted` |
| `backsplashHeightMeters` | float | `0.18` | `0.08..0.32 m` (0.02) | visível quando `hasBacksplash === true && backsplashMode !== 'island-trim'` | `triangular` |
| `hasOvenWindow` | bool | `true` | `true/false` | sempre visível | `weighted` |
| `ovenDoorAngleDegrees` | float | `0` | `0..85 °` (5) | sempre visível | `fixed` |
| `hasWarmingDrawer` | bool | `true` | `true/false` | sempre visível | `weighted` |
| `bodyMaterial` / `bodyColor` | enum/color | `metal-steel` / `#cfd5dc` | aço, pintado, ferro, cromo | sempre visível | `weighted` |
| `cooktopMaterial` / `cooktopColor` | enum/color | `metal-iron` / `#262a30` | ferro, aço, vidro, esmalte | sempre visível | `weighted` |
| `hardwareMaterial` / `hardwareColor` | enum/color | `metal-chrome` / `#b4bcc6` | metais | sempre visível | `weighted` |

### Validação semântica
- `STOVE_HYBRID_TOO_NARROW`: `cooktopType === 'hybrid'` exige `widthMeters >= 0.78 m`.
- `STOVE_HYBRID_ODD_BURNERS`: `cooktopType === 'hybrid'` exige `burnerCount` par (`4` ou `6`).
- `STOVE_6_BURNERS_TOO_NARROW`: `burnerCount === 6` exige `widthMeters >= 0.72 m`.
- `STOVE_5_BURNERS_TOO_NARROW`: `burnerCount === 5` exige `widthMeters >= 0.66 m`.
- `STOVE_DEPTH_TOO_SHALLOW`: `depthMeters >= 0.54 m`.

## Construção

Carcaça metálica isolada via `buildExtrudedPanelMesh` com cavidade real do forno + dupla grade interna + puxador tubular + porta articulada em torno de `y = ovenBottomY, z = frontZ`, manípulos revolucionados com anéis cromados, queimadores + trempes em cruz ou grade contínua em ferro fundido (`gas`), espirais (`electric-coil`), mesa vitrocerâmica (`induction`) ou mista (`hybrid`), espelho traseiro baixo/padrão/prateleira alta (`backsplashMode`), além dos componentes V2 (`perimeter-trim` + `status-lights` em `atompunk`, `pressure-gauge` + `steam-valve` + `steam-conduit` em `steampunk`).

## Metadados, materiais e LOD

- Slots: `body`, `cooktop`, `grate`, `hardware`, `glass`, `interior`.
- Support surfaces: `cooktop` em `Y = heightMeters`, `oven-rack` no interior da cavidade.
- Connectors: `floor-anchor`, `wall-back`, `range-hood-alignment` acima do cooktop.
- 10 presets oficiais (incluindo `base-neutral`, `pro-high-shelf-range`, `hybrid-gas-induction-steel`, `atompunk-galley-range` e `steampunk-iron-hearth`).

## Aceite

Suíte `tests/stove.test.ts` (4 tipos de mesa incluindo `hybrid`, trempes `spider`/`continuous`, 3 modos de backsplash, 4/5/6 bocas, porta articulada, 10 presets dentro do orçamento `medium` LOD0 <= 12.000 tris, validação didática, 4 representações × 3 designs, LOD monotônico, 5 seeds fixas, 100 seeds property-based, locks e GLB round-trip) + verificação visual WebGL.
