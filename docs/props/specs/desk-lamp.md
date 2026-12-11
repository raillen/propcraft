# L3 | Luminária de Mesa / Abajur (`lighting-decor.desk-lamp`)

- **ID**: `lighting-decor.desk-lamp`
- **Prioridade**: P1 · **generatorVersion**: `1` · **Classe de orçamento**: `simple` (alvo LOD0 <= 4.000 tris; LOD1 <= 1.800 tris; LOD2 <= 500 tris)
- **Links**: [Categoria Iluminação e Decoração](../categories/lighting-decor.md) · [Fundação](../FOUNDATION.md)

## Características e referências

Luminária de mesa / abajur apoiada em superfície (`Y = 0`), pivô base-centro, frente em `+Z`, ativando a categoria `lighting-decor`. Cobre seis arquétipos estruturais (`articulated-architect`, `classic-shade`, `mushroom-dome`, `banker`, `gooseneck` com pescoço flexível contínuo em curva S, e `linear-bar` com barra cantilever horizontal), seis perfis de cúpula (`cone`, `cylinder`, `dome`, `banker-trough`, `pleated` plissado sanfonado, e `linear-bar` difusor linear), três bases (`round`, `weighted-square`, `clamp`), articulação individual das juntas (`armAngleDegrees`, `upperArmAngleDegrees`, `headTiltDegrees`), molas externas estilo Anglepoise (`hasExposedSprings`), correntinha de acionamento com pêndulo em latão (`hasPullChain`), além de núcleo emissivo calibrável (`isLit`, `emissiveStrength`, `glowColor`).

## Schema

| Chave | Tipo | Default | Domínio / unidade | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `lampStyle` | enum | `articulated-architect` | `articulated-architect`, `classic-shade`, `mushroom-dome`, `banker`, `gooseneck`, `linear-bar` | sempre visível | `weighted` |
| `shadeShape` | enum | `cone` | `cone`, `cylinder`, `dome`, `banker-trough`, `pleated`, `linear-bar` | sempre visível | `weighted` |
| `baseShape` | enum | `round` | `round`, `weighted-square`, `clamp` | `clamp` incompatível com `classic-shade` / `mushroom-dome` | `weighted` |
| `heightMeters` | float | `0.48` | `0.26..0.78 m` (0.01) | sempre visível | `triangular` |
| `baseRadiusMeters` | float | `0.095` | `0.055..0.16 m` (0.005) | sempre visível | `triangular` |
| `shadeRadiusMeters` | float | `0.09` | `0.05..0.19 m` (0.005) | limitado pela altura útil (`<= height * 0.48`) | `triangular` |
| `shadeHeightMeters` | float | `0.15` | `0.07..0.28 m` (0.01) | `<= heightMeters * 0.55` | `triangular` |
| `armReachMeters` | float | `0.22` | `0.0..0.38 m` (0.01) | visível em estilos articulados, `banker`, `gooseneck` e `linear-bar` | `triangular` |
| `armAngleDegrees` / `upperArmAngleDegrees` | float | `22°` / `36°` | `-20..45°` / `-25..75°` | visível em `articulated-architect` e `banker` | `triangular` |
| `headTiltDegrees` | float | `28` | `-20..65 °` (1) | visível em estilos articulados, `banker`, `gooseneck` e `linear-bar` | `triangular` |
| `hasExposedSprings` | bool | `false` | `true/false` | visível em `articulated-architect` | `weighted` |
| `hasPullChain` | bool | `false` | `true/false` | visível em `classic-shade`, `mushroom-dome` e `banker` | `weighted` |
| `isLit` / `emissiveStrength` / `glowColor` | bool/float/color | `true` / `1.35` / `#ffdca2` | `0.2..2.5` · paleta quente/fria | `emissiveStrength`/`glowColor` visíveis se `isLit` | `weighted`/`triangular` |
| `bodyMaterial` / `shadeMaterial` / `hardwareMaterial` | enum | `metal-painted` / `metal-chrome` | metais, madeira, tecido, vidro, cerâmica | sempre visível | `weighted` |

### Validação semântica
- `DESK_LAMP_CLAMP_INCOMPATIBLE_STYLE`: proíbe `baseShape === 'clamp'` com `classic-shade` ou `mushroom-dome`.
- `DESK_LAMP_BASE_TOO_NARROW`: exige `baseRadiusMeters >= 0.075 m` para `classic-shade`/`mushroom-dome` e `>= 0.065 m` para `clamp`.
- `DESK_LAMP_SHADE_TOO_TALL` e `DESK_LAMP_SHADE_TOO_WIDE`: `shadeHeightMeters <= height * 0.55` e `shadeRadiusMeters <= height * 0.48`.
- `DESK_LAMP_REACH_TOO_LONG` e `DESK_LAMP_BASE_UNSTABLE`: para `articulated-architect`, `gooseneck` e `linear-bar`, `armReachMeters <= height * 0.85` e `baseRadiusMeters >= armReach * 0.24`; para `banker`, `baseRadiusMeters >= max(0.075, armReach * 0.24)`.

## Construção

Reutiliza `buildRevolutionSurfaceMesh` (base pesada, cúpulas `cone`/`cylinder`/`dome`, anéis corrugados do `gooseneck`, soquete e bulbo), `buildPleatedShadeMesh` (cúpula plissada em acordeão), `buildExtrudedPanelMesh` (base quadrada, grampos e barra linear cantilever com difusor LED), `buildBankerArchTroughMesh`, `buildSpringCoilMesh` (`hasExposedSprings`), pêndulo de contas (`hasPullChain`), além de componentes V2 (`status-lights` em `atompunk`, `side-gears` + `pressure-gauge` / gaiola Edison em `steampunk`).

## Metadados, materiais e LOD

- Slots: `body`, `shade`, `hardware`, `bulb` (`emissiveIntensity` exportado em GLB e `Ke` em MTL).
- Support surfaces: `bottom` em `Y = 0`.
- Connectors: `desk-mount` em `[0, 0, 0]`, `light-origin` no centro do bulbo.
- 10 presets oficiais (incluindo `base-neutral`, `anglepoise-studio-cream`, `modern-led-task-bar`, `atompunk-cosmos-lamp` e `steampunk-edison-lamp`).

## Aceite

Suíte `tests/desk-lamp.test.ts` (6 arquétipos, 6 cúpulas, 3 bases, molas aparentes e correntinha, 10 presets dentro do orçamento simples LOD0 <= 4.000 tris, validação didática, 4 representações × 3 designs, LOD monotônico, 5 seeds fixas, 100 seeds property-based, locks e GLB round-trip) + verificação visual WebGL.
