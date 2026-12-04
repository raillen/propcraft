# L3 | Poltrona (`furniture.armchair`)

ID `furniture.armchair`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências
Poltrona paramétrica individual para salas de estar, leitura e lounge apoiada em `Y = 0`, pivô base-centro, frente em `+Z` e fundo em `-Z`. Suporta 4 silhuetas arquitetônicas (`club`, `wingback` com abas laterais esculpidas, `midcentury-shell` em concha de compensado curvado com estofado interno, `modern-tub` envolvente em ferradura curva), 4 bases (`tapered-wood`, `metal-sled`, `swivel-pedestal`, `bun-feet`), 4 perfis de braço (`track`, `rolled`, `sloped`, `wood-frame`) e almofada lombar de destaque opcional. Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema
| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `armchairStyle` | enum | `club` | `club`, `wingback`, `midcentury-shell`, `modern-tub` | Sempre | weighted |
| `baseStyle` | enum | `tapered-wood` | `tapered-wood`, `metal-sled`, `swivel-pedestal`, `bun-feet` | `armchairStyle` | weighted |
| `armStyle` | enum | `track` | `track`, `rolled`, `sloped`, `wood-frame` | `club` ou `wingback` | weighted |
| `widthMeters` | float | `0.84` | `m`, `0.68..1.12`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.84` | `m`, `0.68..1.05`, passo `0.02` | Sempre | triangular |
| `seatHeightMeters` | float | `0.44` | `m`, `0.36..0.50`, passo `0.01` | `legHeightMeters` | triangular |
| `backHeightMeters` | float | `0.86` | `m`, `0.72..1.14`, passo `0.02` | `armchairStyle`, `seatHeightMeters` | triangular |
| `legHeightMeters` | float | `0.16` | `m`, `0.06..0.28`, passo `0.01` | `baseStyle`, `seatHeightMeters` | triangular |
| `backReclineDegrees` | float | `13` | `°`, `6..24`, passo `1` | Sempre | triangular |
| `hasLumbarPillow` | bool | `true` | boolean | Sempre | weighted |
| `upholsteryMaterial` / `upholsteryColor` | material/color | `fabric-woven` / `#395c50` | tecido, couro, polímero | Sempre | weighted/uniform |
| `frameMaterial` / `frameColor` | material/color | `wood-dark` / `#5e3d28` | madeiras, metais, polímero | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `fabric-woven` / `#d8b67b` | tecido, couro, latão, cromo | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.72` / `1.0` / `matte` / `0.08` / `0.06` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)
- `ARMCHAIR_SEAT_DECK_TOO_THIN`: `seatHeightMeters < legHeightMeters + 0.14`.
- `ARMCHAIR_BACK_TOO_LOW`: `backHeightMeters < seatHeightMeters + 0.28`.
- `ARMCHAIR_WINGBACK_NEEDS_TALL_BACK`: `armchairStyle === 'wingback'` com `backHeightMeters < 0.92 m`.
- `ARMCHAIR_BUN_FEET_TOO_TALL`: `baseStyle === 'bun-feet'` com `legHeightMeters > 0.15 m`.

### Presets oficiais (8)
1. `base-neutral` (Modelo Base Neutro)
2. `heritage-leather-club` (Heritage Cognac Leather Club)
3. `emerald-velvet-wingback` (Emerald Velvet Wingback)
4. `midcentury-walnut-shell` (Mid-Century Molded Shell Lounge)
5. `boucle-modern-tub` (Cream Bouclé Modern Tub)
6. `scandi-oak-woodframe` (Scandi Oak Exposed-Frame Armchair)
7. `atompunk-pod-lounge` (Poltrona Cápsula Atompunk)
8. `steampunk-victorian-club` (Poltrona Vitoriana Steampunk)

## Construção
Motores: `Panel Engine`, `Loft Engine`, `Revolution Engine`, `Assembly Engine`.
- Bases ancoradas em `Y = 0`: 4 pernas cônicas inclinadas, trenó metálico contínuo (`metal-sled`), pedestal giratório de 4 raios ou pés torneados baixos (`bun-feet`).
- Almofada de assento loftada (`buildCushionLoftMesh`) repousando sobre deck estrutural, encosto inclinado por `backReclineDegrees`, abas laterais esculpidas em `wingback`, concha externa curva em `midcentury-shell` e corpo envolvente em ferradura contínua (`buildCurvedTubWallMesh`) em `modern-tub`.
- Almofada lombar opcional apoiada diretamente na face frontal do encosto inclinado sem interseção.
- Componentes V2: `perimeter-trim`, `pedestal-base` e `status-lights` em `atompunk`; `side-gears`, `pressure-gauge` e pés torneados vitorianos em `steampunk`.

## Metadados, materiais e LOD
- Slots: `upholstery`, `frame`, `accent`.
- Support surfaces: `bottom` (`Y = 0`), `seat-top` (`Y = seatHeightMeters`).
- Connectors: `floor-mount` (`Y = 0`), `seat-mount` (`Y = seatHeightMeters`), `wall-back`.
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite
`tests/armchair.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
