# L3 | Sofá (`furniture.sofa`)

- **ID**: `furniture.sofa`
- **Prioridade**: P1 · **generatorVersion**: `1` · **Classe de orçamento**: `complex` (alvo LOD0 <= 18.000 tris; LOD1 <= 7.000 tris; LOD2 <= 2.000 tris)
- **Links**: [Categoria Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md)

## Características e referências

Sofá modular apoiado no piso (`Y = 0`), pivô base-centro, frente em `+Z`, cobrindo 5 arquiteturas estruturais (`upholstered`, `chesterfield`, `wood-frame`, `wood-slatted` e `bamboo`), variações de 2 a 4 lugares, layouts `standard`, `chaise-left`, `chaise-right` e `sectional-l` (no modo `upholstered`), quatro perfis de braço (`track`, `rolled`, `sloped`, `armless`), três estilos de encosto (`loose-cushions`, `tight-tufted`, `channel-ribbed`), quatro bases (`tapered-wood`, `metal-sled`, `plinth`, `bun-feet`) e controles opcionais de almofadas (`hasCushions`, `hasThrowPillows`). Compatível com todos os designs implementados (`neutral`, `atompunk`, `steampunk`), representações (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`, `retro-ps1`) e conservação (`factory-new` a `corroded`).

## Schema

| Chave | Tipo | Default | Domínio / unidade | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `frameStyle` | enum | `upholstered` | `upholstered`, `chesterfield`, `wood-frame`, `wood-slatted`, `bamboo` | sempre visível | `weighted` |
| `layout` | enum | `standard` | `standard`, `chaise-left`, `chaise-right`, `sectional-l` | visível quando `frameStyle === 'upholstered'` | `weighted` |
| `seatCount` | int | `3` | `2..4` | sempre visível | `weighted` |
| `widthMeters` | float | `2.1` | `1.3..3.2 m` (0.05) | depende de `seatCount`, `armWidthMeters` | `triangular` |
| `depthMeters` | float | `0.9` | `0.75..1.15 m` (0.02) | sempre visível | `triangular` |
| `seatHeightMeters` | float | `0.44` | `0.36..0.52 m` (0.01) | > `legHeightMeters + 0.14` | `triangular` |
| `backHeightMeters` | float | `0.82` | `0.68..1.05 m` (0.02) | > `seatHeightMeters + 0.24` | `triangular` |
| `legHeightMeters` | float | `0.14` | `0.04..0.24 m` (0.01) | sempre visível | `triangular` |
| `armStyle` | enum | `track` | `track`, `rolled`, `sloped`, `armless` | sempre visível | `weighted` |
| `armWidthMeters` | float | `0.15` | `0.08..0.28 m` (0.01) | visível quando `armStyle !== 'armless'` | `triangular` |
| `backStyle` | enum | `loose-cushions` | `loose-cushions`, `tight-tufted`, `channel-ribbed` | sempre visível | `weighted` |
| `baseStyle` | enum | `tapered-wood` | `tapered-wood`, `metal-sled`, `plinth`, `bun-feet` | sempre visível | `weighted` |
| `chaiseLengthMeters` | float | `1.55` | `1.2..2.0 m` (0.05) | visível quando `frameStyle === 'upholstered'` e `layout !== 'standard'` | `triangular` |
| `hasCushions` | bool | `true` | `true / false` | visível em `bamboo` e `wood-frame` | `weighted` |
| `hasThrowPillows` | bool | `true` | `true / false` | visível quando `hasCushions !== false` e `frameStyle !== 'chesterfield'` | `weighted` |
| `upholsteryMaterial` / `upholsteryColor` | enum/color | `fabric-woven` / `#5c6f7e` | tecidos e couro | sempre visível | `weighted` |
| `frameMaterial` / `frameColor` | enum/color | `wood-dark` / `#4a3222` | madeiras e metais | sempre visível | `weighted` |
| `hardwareMaterial` / `hardwareColor` | enum/color | `metal-steel` / `#6c7480` | metais e junco/madeira escura (`wood-dark`) | sempre visível | `weighted` |

### Validação semântica
- Largura útil de assento (`widthMeters - 2 * effectiveArmW`) dividida por `seatCount` >= `0.44 m`.
- `backHeightMeters >= seatHeightMeters + 0.24 m`.
- `seatHeightMeters >= legHeightMeters + 0.14 m`.
- Quando `frameStyle === 'upholstered'` e `layout !== 'standard'`, `chaiseLengthMeters >= depthMeters + 0.25 m`.

## Construção

Empilhamento estritamente não coplanar (base/trilho abaixo do deck; encosto estrutural e braços exclusivamente acima de `deckTopY`, recuados e desacoplados entre si para eliminar Z-fighting/flicker). Reutiliza `buildCushionLoftMesh` (almofadas de assento, encosto, chaise, futon e almofadas decorativas posicionadas estritamente à frente do encosto), `buildExtrudedPanelMesh`, `buildSlopedArmPrismMesh` (prisma contínuo chanfrado para braços inclinados), `buildTurnedBalusterPostMesh` (montantes torneados para madeira), `buildBambooPoleMesh` + `buildRattanLashingMesh` (colmos de bambu com nós e amarrações de junco), `buildTaperedPostMesh` / `buildStrutMesh` / `buildTaperedChromeConeFootMesh` / `buildTurnedVictorianFootMesh` (pés nivelados exatamente em `Y = 0`), além dos componentes V2 (`perimeter-trim` sob `atompunk`, `side-gears` sob `steampunk`).

## Metadados, materiais e LOD

- Slots: `upholstery`, `frame`, `hardware`.
- Support surfaces: `seat`, `chaise` (quando aplicável), `arm-left` e `arm-right` (quando há braços).
- Connectors: `floor-anchor` (base), `wall-back` (face traseira `-Z`).
- 12 presets oficiais (incluindo `base-neutral`, `chesterfield-leather`, `classic-wood-turned`, `slatted-wood-futon`, `bamboo-lounge-cushioned`, `bamboo-artisan-bare`, `atompunk-orbital-sofa` e `steampunk-victorian-sofa`).

## Aceite

Suíte `tests/sofa.test.ts` (todas as 5 arquiteturas, modo bambu artesanal sem almofadas, toggle de almofadas de canto, todos os layouts, braços, encostos, 12 presets, validação semântica didática, 4 representações × 3 designs, LOD0->LOD1->LOD2 monotônico dentro do teto `complex`, 5 seeds fixas, 100 seeds property-based, locks e GLB 2.0 round-trip) + verificação visual WebGL.
