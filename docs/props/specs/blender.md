# L3 | Liquidificador (`appliances.blender`)

ID `appliances.blender`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Liquidificador de bancada com origem base-centro em `Y = 0` e frente de comandos voltada para `+Z`. Composto por base motora com pés antiderrapantes, bloco de acoplamento com lâmina cruzada em aço inox no fundo interno da jarra, jarra cônica ou facetada em vidro ou polímero translúcido (`glass-clear`) com alça lateral anatômica em `+X` e bico vertedor em `-X`, conteúdo líquido interno opcional (`fillRatio` + `fillColor`), tampa ajustada com copo dosador transparente (`hasLidCap`), além de suporte para cúpula antirruído e bastão socador em modelos comerciais.

Suporta 5 arquiteturas:
- `classic-tall`: liquidificador doméstico clássico com base escalonada cilíndrica, botões frontais ou dial rotativo, jarra cônica alta com bico e alça lateral.
- `high-power-pro`: liquidificador comercial de alta potência com base quadrada chanfrada, chaves alavanca + potenciômetro, jarra larga facetada e suporte para `hasTamperStick`.
- `retro-beehive`: clássico anos 1950 com base cromada escalonada em colmeia, chave seletora metálica de alavanca e jarra bojuda.
- `personal-cup`: mini liquidificador individual tipo bullet compacto sem alça lateral grande, com copo estreito acoplado diretamente.
- `vacuum-quiet-shield`: estação profissional de café com cúpula acústica transparente articulada envolvendo a jarra.

Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `blenderStyle` | enum | `classic-tall` | `classic-tall`, `high-power-pro`, `retro-beehive`, `personal-cup`, `vacuum-quiet-shield` | Sempre | weighted |
| `widthMeters` | float | `0.18` | `m`, `0.12..0.26`, passo `0.01` | Sempre | triangular |
| `depthMeters` | float | `0.18` | `m`, `0.12..0.26`, passo `0.01` | Sempre | triangular |
| `heightMeters` | float | `0.40` | `m`, `0.28..0.52`, passo `0.02` | Sempre | triangular |
| `jarMaterial` | enum | `glass` | `glass`, `plastic` | Sempre | weighted |
| `fillRatio` | float | `0.35` | `0.0..0.85`, passo `0.05` | Sempre | triangular |
| `fillColor` | color | `#e05a47` | paleta frutas/bebidas | `fillRatio > 0` | uniform |
| `hasLidCap` | bool | `true` | boolean | Sempre | weighted |
| `hasTamperStick` | bool | `false` | boolean | `blenderStyle === 'high-power-pro'` | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `metal-steel` / `#cfd4dc` | aço, metal pintado, cromo, polímero | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `plastic-molded` / `#1d222a` | polímero, metal escuro, cromo, latão | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.28` / `1.0` / `gloss` / `0.05` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `BLENDER_PERSONAL_MAX_DIMENSIONS`: arquitetura `personal-cup` é compacta e exige `heightMeters <= 0.38 m` e `widthMeters <= 0.18 m`.
- `BLENDER_PRO_MIN_DIMENSIONS`: arquiteturas `high-power-pro` e `vacuum-quiet-shield` exigem `heightMeters >= 0.38 m` e `widthMeters >= 0.16 m` para acomodar o conjunto motor e jarra/cúpula.
- `BLENDER_TAMPER_CONFLICT`: bastão socador superior (`hasTamperStick`) só pode ser usado na arquitetura `high-power-pro`.
- `BLENDER_BASE_STABILITY_RATIO`: a base motora precisa manter largura e profundidade mínimas equivalentes a `32%` da altura total (`widthMeters >= heightMeters * 0.32`).

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro — Jarra de Vidro Clássica)
2. `classic-glass-pitcher` (Liquidificador Clássico Inox & Vidro)
3. `pro-commercial-smoothie` (Liquidificador Pro Alta Potência com Socador)
4. `retro-chrome-beehive-50s` (Liquidificador Retrô Colmeia Cromado 1956)
5. `personal-sport-bullet` (Mini Liquidificador Individual Sport)
6. `quiet-shield-cafe` (Estação Café com Cúpula Antirruído)
7. `berry-smoothie-filled` (Vitamina de Frutas Vermelhas Cheio)
8. `matte-sage-nordic` (Liquidificador Escandinavo Sálvia Fosco)
9. `atompunk-atomic-mixer` (Misturador Atômico Atompunk Creme & Laranja)
10. `steampunk-alchemical-extractor` (Extrator Alquímico Steampunk Latão & Cobre)

## Construção

Motores: `Revolution Engine`, `Panel Engine`, `Sweep Engine`, `Assembly Engine`.

- Pés de borracha antiderrapantes ancorados em `Y = 0` sustentando base motora de revolução (cilíndrica/colmeia) ou prismática chanfrada (`high-power-pro` / `vacuum-quiet-shield`).
- Painel frontal com dial giratório chanfrado, botões táteis ou chaves alavanca + anel/display LED (`isPoweredLit`).
- Colarinho acoplador superior com conjunto de 4 lâminas metálicas inclinadas visíveis no fundo interno da jarra em LOD0/1.
- Jarra em revolução cônica/facetada com parede externa e interna translúcidas (`glass-clear`), graduada por anéis sutis em `glass` ou `plastic`, bico vertedor curvo em `-X`, alça contínua por `Sweep Engine` em `+X` (exceto `personal-cup`) e massa de líquido interno preenchida proporcionalmente a `fillRatio`.
- Tampa superior moldada (`hardware`) com copo dosador central encaixado (`hasLidCap`), bastão socador passando pelo centro (`hasTamperStick`) e cúpula acústica frontal articulada em `vacuum-quiet-shield`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `pressure-gauge`, `steam-valve`, `steam-conduit` e `side-gears` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `hardware`, `interior`, `glass`, `led`, `accent` (líquido/frutas via `fillColor`).
- Support surfaces: `bottom` (`Y = 0`), `top` (`heightMeters`).
- Connectors: `floor-mount` (`Y = 0`), `top-surface` (`heightMeters`).
- Sockets internos: `front-panel`, `side-flank-right`, `body-flank`.
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/blender.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
