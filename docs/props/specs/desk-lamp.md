# L3 | Luminária de Mesa / Abajur (`lighting-decor.desk-lamp`)

- **ID**: `lighting-decor.desk-lamp`
- **Prioridade**: P1 · **generatorVersion**: `1` · **Classe de orçamento**: `simple` (alvo LOD0 <= 4.000 tris; LOD1 <= 1.800 tris; LOD2 <= 500 tris)
- **Links**: [Categoria Iluminação e Decoração](../categories/lighting-decor.md) · [Fundação](../FOUNDATION.md)

## Características e referências

Luminária de mesa / abajur apoiada em superfície (`Y = 0`), pivô base-centro, frente em `+Z`, ativando a categoria `lighting-decor`. Cobre quatro arquétipos (`articulated-architect`, `classic-shade`, `mushroom-dome`, `banker`), quatro formas de cúpula (`cone`, `cylinder`, `dome`, `banker-trough`), três bases (`round`, `weighted-square`, `clamp`), inclinação individual das articulações (`armAngleDegrees`, `upperArmAngleDegrees`, `headTiltDegrees`), além de núcleo emissivo calibrável (`isLit`, `emissiveStrength`, `glowColor`).

## Schema

| Chave | Tipo | Default | Domínio / unidade | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `lampStyle` | enum | `articulated-architect` | `articulated-architect`, `classic-shade`, `mushroom-dome`, `banker` | sempre visível | `weighted` |
| `shadeShape` | enum | `cone` | `cone`, `cylinder`, `dome`, `banker-trough` | sempre visível | `weighted` |
| `baseShape` | enum | `round` | `round`, `weighted-square`, `clamp` | sempre visível (`clamp` incompatível com `classic-shade`/`mushroom-dome`) | `weighted` |
| `heightMeters` | float | `0.48` | `0.26..0.78 m` (0.01) | sempre visível | `triangular` |
| `baseRadiusMeters` | float | `0.095` | `0.055..0.16 m` (0.005) | sempre visível | `triangular` |
| `shadeRadiusMeters` | float | `0.09` | `0.05..0.19 m` (0.005) | limitado pela altura útil | `triangular` |
| `shadeHeightMeters` | float | `0.15` | `0.07..0.28 m` (0.01) | <= `heightMeters * 0.55` | `triangular` |
| `armReachMeters` | float | `0.22` | `0.0..0.38 m` (0.01) | visível em estilos articulados/banker | `triangular` |
| `armAngleDegrees` | float | `22` | `-20..45 °` (1) | visível em `articulated-architect` e `banker` (articulação inferior) | `triangular` |
| `upperArmAngleDegrees` | float | `36` | `-25..75 °` (1) | visível em `articulated-architect` e `banker` (articulação superior) | `triangular` |
| `headTiltDegrees` | float | `28` | `-20..65 °` (1) | visível em `articulated-architect` e `banker` (articulação da cúpula) | `triangular` |
| `isLit` | bool | `true` | `true/false` | sempre visível | `weighted` |
| `emissiveStrength` | float | `1.35` | `0.2..2.5` (0.05) | visível quando `isLit === true` | `triangular` |
| `glowColor` | color | `#ffdca2` | paleta quente/fria | visível quando `isLit === true` | `weighted` |
| `bodyMaterial` / `bodyColor` | enum/color | `metal-painted` / `#2f3942` | metais, madeira, cerâmica | sempre visível | `weighted` |
| `shadeMaterial` / `shadeColor` | enum/color | `metal-painted` / `#2f3942` | metal, tecido, vidro | sempre visível | `weighted` |
| `hardwareMaterial` / `hardwareColor` | enum/color | `metal-chrome` / `#b6bec8` | metais | sempre visível | `weighted` |

### Validação semântica
- `DESK_LAMP_CLAMP_INCOMPATIBLE_STYLE`: proíbe `baseShape === 'clamp'` com `classic-shade` ou `mushroom-dome` (corpos largos não cabem no grampo sem sobras ou elementos flutuantes).
- `DESK_LAMP_BASE_TOO_NARROW`: exige `baseRadiusMeters >= 0.075 m` para `classic-shade`/`mushroom-dome` e `>= 0.065 m` para `clamp` (garante espaço físico para haste, interruptor e acessórios sem sobreposição).
- `DESK_LAMP_SHADE_TOO_TALL`: `shadeHeightMeters <= heightMeters * 0.55`.
- `DESK_LAMP_SHADE_TOO_WIDE`: `shadeRadiusMeters <= heightMeters * 0.48`.
- Em `articulated-architect`: `armReachMeters <= heightMeters * 0.85` e `baseRadiusMeters >= armReachMeters * 0.24`; em `banker` sem grampo: `baseRadiusMeters >= max(0.075, armReachMeters * 0.24)`.

## Construção

Reutiliza `buildRevolutionSurfaceMesh` (base pesada, cúpulas `cone`/`cylinder`/`dome`, soquete e bulbo), `buildExtrudedPanelMesh` (base quadrada, grampos dimensionados aos acessórios), `buildBankerArchTroughMesh` (calha curva com pivôs laterais centrados em `Y = 0` e jugo em U completo com hastes verticais em estilos eretos e articulados), `buildShadeSpiderFitterMesh` e `buildStrutMesh`, além de componentes V2 (`status-lights` sob `atompunk`, `side-gears` e `pressure-gauge` / gaiola Edison sob `steampunk`).

## Metadados, materiais e LOD

- Slots: `body`, `shade`, `hardware`, `bulb` (`emissiveIntensity` exportado em GLB e `Ke` em MTL).
- Support surfaces: `bottom` em `Y = 0`.
- Connectors: `desk-mount` em `[0, 0, 0]`, `light-origin` no centro do bulbo.
- 8 presets oficiais (incluindo `base-neutral`, `atompunk-cosmos-lamp` e `steampunk-edison-lamp`).

## Aceite

Suíte `tests/desk-lamp.test.ts` (4 estilos, 4 cúpulas, 3 bases, 8 presets dentro do orçamento simples LOD0 <= 4.000 tris, validação didática, 4 representações × 3 designs, LOD monotônico, 5 seeds fixas, 100 seeds property-based, locks e GLB round-trip) + verificação visual WebGL.
