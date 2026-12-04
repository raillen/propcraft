# L3 | Luminária de Piso (`lighting-decor.floor-lamp`)

ID `lighting-decor.floor-lamp`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Iluminação e Decoração](../categories/lighting-decor.md) · [Fundação](../FOUNDATION.md).

## Características e referências
Luminária de piso autoportante apoiada em `Y = 0`, pivô base-centro, alcance frontal em `+Z`. Suporta 4 arquétipos estruturais (`column`, `arc` em curva Bézier suave sobre base contrapeso, `tripod` de 3 pernas simétricas com colar central, e `torchiere` uplighter voltada ao teto) e 4 perfis de cúpula (`drum`, `cone`, `dome`, `uplight-bowl`), com iluminação emissiva configurável (`isLit`, `emissiveStrength`, `glowColor` preservados em GLB e MTL `Ke`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema
| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `lampStyle` | enum | `arc` | `column`, `arc`, `tripod`, `torchiere` | Sempre | weighted |
| `shadeShape` | enum | `dome` | `drum`, `cone`, `dome`, `uplight-bowl` | Sempre | weighted |
| `heightMeters` | float | `1.78` | `m`, `1.20..2.25`, passo `0.02` | `shadeHeightMeters`, `shadeRadiusMeters`, `arcReachMeters` | triangular |
| `baseRadiusMeters` | float | `0.19` | `m`, `0.12..0.34`, passo `0.01` | `arcReachMeters`, `lampStyle` | triangular |
| `shadeRadiusMeters` | float | `0.18` | `m`, `0.10..0.32`, passo `0.01` | `heightMeters` | triangular |
| `shadeHeightMeters` | float | `0.24` | `m`, `0.12..0.42`, passo `0.02` | `heightMeters` | triangular |
| `arcReachMeters` | float | `0.62` | `m`, `0.25..1.10`, passo `0.02` | `lampStyle === 'arc'` | triangular |
| `headTiltDegrees` | float | `0` | `°`, `-35..45`, passo `1` | `lampStyle === 'arc'` (articulação da cúpula) | triangular |
| `tripodSpreadMeters` | float | `0.32` | `m`, `0.20..0.48`, passo `0.02` | `lampStyle === 'tripod'` | triangular |
| `isLit` | bool | `true` | boolean | Sempre | weighted |
| `emissiveStrength` | float | `1.35` | `0.2..2.5`, passo `0.05` | `isLit === true` | triangular |
| `glowColor` | color | `#ffdca2` | paleta quente/neutra | `isLit === true` | uniform |
| `bodyMaterial` / `bodyColor` | material/color | `metal-chrome` / `#cfd6de` | 9 presets | Sempre | weighted/uniform |
| `baseMaterial` / `baseColor` | material/color | `stone-concrete` / `#e8e4dc` | 9 presets | `lampStyle !== 'tripod'` | weighted/uniform |
| `shadeMaterial` / `shadeColor` | material/color | `metal-chrome` / `#cfd6de` | 6 presets | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `metal-chrome` / `#b6bec8` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.32` / `1.2` / `satin` / `0.05` / `0.04` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)
- `FLOOR_LAMP_SHADE_TOO_TALL`: `shadeHeightMeters > heightMeters * 0.30`.
- `FLOOR_LAMP_SHADE_TOO_WIDE`: `shadeRadiusMeters > heightMeters * 0.25`.
- `FLOOR_LAMP_ARC_TOO_LONG`: em `arc`, `arcReachMeters > heightMeters * 0.65`.
- `FLOOR_LAMP_BASE_UNSTABLE`: em `arc`, `baseRadiusMeters < arcReachMeters * 0.24`.

### Presets oficiais (8)
1. `base-neutral` (Modelo Base Neutro)
2. `modern-arc-marble` (Luminária Arco Mármore & Cromo)
3. `scandi-wood-tripod` (Luminária Tripé Escandinava)
4. `classic-column-linen` (Coluna Clássica Cúpula Linho)
5. `studio-torchiere-brass` (Torchiere Latão Uplighter)
6. `minimal-black-column` (Coluna Minimalista Preta)
7. `atompunk-orbital-arc` (Luminária Arco Orbital Atompunk)
8. `steampunk-edison-standing` (Luminária Coluna Edison Steampunk)

## Construção
Motores: `Revolution Engine`, `Sweep Engine` (`buildSweepTubeMesh`), `Panel Engine`, `Assembly Engine`.
- Base pesada revolucionada (ou 3 pernas simétricas inclinadas com sapatas niveladas em `Y = 0` no `tripod`).
- Haste vertical cônica/cilíndrica em `column`/`torchiere` ou arco Bézier cúbico contínuo sem torção (`buildSweepTubeMesh`) em `arc`.
- Cúpula aberta/fechada proporcional e bulbo emissivo central (ou bulbo Edison enjaulado em `steampunk`).
- Componentes V2: `status-lights` na base/colar em `atompunk`; `side-gears` no colar + `pressure-gauge` na base em `steampunk`.

## Metadados, materiais e LOD
- Slots: `body`, `base`, `shade`, `hardware`, `bulb`.
- Support surfaces: `bottom` (`Y = 0`).
- Connectors: `floor-anchor` (`Y = 0`), `light-origin` (centro do emissor).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite
`tests/floor-lamp.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
