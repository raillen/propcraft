# L3 | Pufe (`furniture.ottoman`)

ID `furniture.ottoman`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Mobiliário](../categories/furniture.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Pufe / ottoman paramétrico apoiado em `Y = 0`, pivô base-centro, frente em `+Z`. Suporta 4 arquiteturas (`cube`, `round` em tambor de revolução, `storage-chest` com paredes ocas e tampa articulada na dobradiça traseira `0°–100°`, `bench-long` banco alongado de pé de cama/hall), 5 estilos de pé (`tapered-wood`, `bun-feet`, `metal-sled`, `plinth`, `cross-base` pedestal metálico em X), 3 acabamentos de almofada (`smooth`, `channel-pleated`, `biscuit-tufted`), bandeja de servir opcional em madeira e alças metálicas (`hasServingTray`), capitonê de botões (`hasTufting`) e debrum de costura (`hasPiping`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `ottomanStyle` | enum | `cube` | `cube`, `round`, `storage-chest`, `bench-long` | Sempre | weighted |
| `footStyle` | enum | `tapered-wood` | `tapered-wood`, `bun-feet`, `metal-sled`, `plinth`, `cross-base` | Sempre | weighted |
| `cushionStyle` | enum | `smooth` | `smooth`, `channel-pleated`, `biscuit-tufted` | Sempre | weighted |
| `widthMeters` | float | `0.60` | `m`, `0.40..1.80`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.60` | `m`, `0.38..1.20`, passo `0.02` | `ottomanStyle !== 'round'` | triangular |
| `heightMeters` | float | `0.42` | `m`, `0.30..0.60`, passo `0.02` | `legHeightMeters` | triangular |
| `legHeightMeters` | float | `0.10` | `m`, `0.04..0.22`, passo `0.01` | `footStyle`, `heightMeters` | triangular |
| `lidOpenDegrees` | float | `0` | `°`, `0..100`, passo `5` | `ottomanStyle === 'storage-chest'` | fixed |
| `hasServingTray` | bool | `false` | boolean | `!(ottomanStyle === 'storage-chest' && lidOpenDegrees > 0)` | weighted |
| `hasTufting` | bool | `false` | boolean | Sempre | weighted |
| `hasPiping` | bool | `true` | boolean | Sempre | weighted |
| `upholsteryMaterial` / `upholsteryColor` | material/color | `fabric-woven` / `#5c6f7e` | tecidos, couro | Sempre | weighted/uniform |
| `frameMaterial` / `frameColor` | material/color | `wood-light` / `#c89f6e` | madeiras, metal, polímero | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `fantasy-ornate` / `#c6a056` | metais | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.56` / `1.0` / `satin` / `0.06` / `0.05` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `OTTOMAN_ROUND_DEPTH_MISMATCH`: `round` exige `depthMeters` igual a `widthMeters` (tolerância `0.01 m`), pois a largura é o diâmetro.
- `OTTOMAN_CHEST_TOO_SMALL`: `storage-chest` exige no mínimo `0.50 m` de largura e `0.40 m` de profundidade para o interior oco.
- `OTTOMAN_BENCH_TOO_SHORT`: `bench-long` exige largura `>= 0.90 m` com razão `widthMeters >= depthMeters * 1.45`.
- `OTTOMAN_TRAY_OPEN_LID_CONFLICT`: `hasServingTray` exige tampa fechada (`lidOpenDegrees === 0`) em `storage-chest`.
- `OTTOMAN_BODY_TOO_SHALLOW`: corpo estofado (`heightMeters - legHeightMeters`) abaixo de `0.22 m`.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `round-tufted-leather` (Round Tufted Leather Pouf)
3. `square-boucle-sled` (Square Bouclé Sled Ottoman)
4. `storage-chest-linen` (Linen Storage Chest Ottoman)
5. `japandi-round-low` (Japandi Low Round Pouf)
6. `industrial-cube-iron` (Industrial Iron Cube Ottoman)
7. `atompunk-orbital-pouf` (Pufe Orbital Atompunk)
8. `steampunk-victorian-footstool` (Pufe Vitoriano Steampunk)
9. `cocktail-tray-velvet-ottoman` (Cocktail Tray Velvet Ottoman)
10. `channel-pleated-boucle-bench` (Channel-Pleated Bouclé Bench)

## Construção

Motores: `Loft Engine`, `Revolution Engine`, `Panel Engine`, `Assembly Engine`.

- Pés ancorados em `Y = 0`: pernas cônicas, pés torneados de revolução, trenós metálicos, pedestal em X (`cross-base`) com sapatas niveladoras ou rodapé recuado (`round` usa contorno circular).
- Corpo: caixa sólida (`cube`/`bench-long`), tambor de revolução (`round`) ou paredes ocas com fundo e tampa articulada (`storage-chest`).
- Almofada loftada (`buildCushionLoftMesh`) com coroa e gomos `channel-pleated` / `biscuit-tufted`, botões de capitonê sobre a coroa, debrum circular de revolução em `round` ou perimetral em retangulares e bandeja de madeira opcional (`hasServingTray`).
- Componentes V2: `perimeter-trim` na base, `status-lights` frontais e pés cônicos cromados em `atompunk`; `side-gears` no flanco e `pressure-gauge` frontal na base em `steampunk`.

## Metadados, materiais e LOD

- Slots: `upholstery`, `frame`, `accent`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`Y = heightMeters`), `tray-top` (quando `hasServingTray` com tampa fechada).
- Connectors: `floor-mount`, `seat-mount` (`Y = heightMeters`, compatível com `seat`, `footrest`, `tray`).
- Sockets internos: `seam-perimeter` (tags `perimeter-trim`, `analog-dial`), `side-flank` (tag `gear`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/ottoman.test.ts`, `tests/core-architecture.test.ts`, `tests/refactoring-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts` + inspeção visual WebGL.
