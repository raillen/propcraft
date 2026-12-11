# L3 | Monitor (`electronics.monitor`)

- **ID**: `electronics.monitor`
- **Prioridade**: P0 · **generatorVersion**: `1` · **Classe de orçamento**: `medium` (alvo LOD0 <= 12.000 tris; LOD1 <= 5.000 tris; LOD2 <= 1.500 tris)
- **Links**: [Categoria Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md)

## Características e referências

Monitor de mesa ou parede com base ancorada em `Y = 0` e frente em `+Z`, cobrindo 7 arquiteturas de tela (`lcd`, `ultra-thin`, `curved`, `crt`, `retro-terminal`, `retro-futurist`, `broadcast-pvm`), diagonais reais `10"–49"` convertidas exatamente de polegadas para metros em 4 proporções (`4:3`, `16:9`, `21:9`, `32:9`), orientação `landscape`/`portrait`, 7 suportes (`pedestal`, `dual-feet`, `swivel-tulip`, `tripod-atomic`, `ergonomic-arm` multi-monitor 1–3 telas, `desk-console`, `wall`), 4 modelos de braço articulado (`gas-spring`, `pole-articulated`, `dual-rail`, `heavy-boom`), aba quebra-sol opcional (`hasHood`), acessório superior (`topAccessory`: `none`, `webcam`, `light-bar`), canaleta traseira de cabos na coluna/braço (`hasCableChannel`) e 7 estados procedurais de tela emissiva.

## Schema

| Chave | Tipo | Default | Domínio / unidade | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `displayType` | enum | `lcd` | `lcd`, `ultra-thin`, `curved`, `crt`, `retro-terminal`, `retro-futurist`, `broadcast-pvm` | sempre visível | `weighted` |
| `diagonalInches` | float | `24` | `10..49 in` (1) | sempre visível | `triangular` |
| `aspectRatio` | enum | `16:9` | `4:3`, `16:9`, `21:9`, `32:9` | CRTs exigem `4:3`; curvos proíbem `4:3` | `weighted` |
| `orientation` | enum | `landscape` | `landscape`, `portrait` | curvos exigem `landscape` | `weighted` |
| `bezelMeters` | float | `0.012` | `0.003..0.06 m` (0.001) | `< min(w, h) / 4` | `triangular` |
| `bodyDepthMeters` | float | `0.045` | `0.014..0.55 m` (0.005) | CRTs exigem `>= 0.18 m` | `triangular` |
| `curvatureRadiusMeters` | float | `1.5` | `0.8..3.0 m` (0.1) | visível quando `displayType === 'curved'` | `triangular` |
| `standStyle` | enum | `pedestal` | `pedestal`, `dual-feet`, `swivel-tulip`, `tripod-atomic`, `ergonomic-arm`, `desk-console`, `wall` | sempre visível | `weighted` |
| `armModel` / `monitorCount` | enum / int | `gas-spring` / `1` | 4 modelos · `1..3` telas | visível em `ergonomic-arm` | `weighted` / `uniform` |
| `standHeightMeters` / `tiltDegrees` | float | `0.12 m` / `0°` | `0.04..0.32 m` / `-10..20°` | `standHeightMeters` oculto em `wall` | `triangular` |
| `hasHood` | bool | `false` | `true/false` | conflita com `topAccessory !== 'none'` | `weighted` |
| `topAccessory` | enum | `none` | `none`, `webcam`, `light-bar` | `light-bar` restrito a telas planas/curvas; conflita com `hasHood` | `weighted` |
| `hasCableChannel` | bool | `true` | `true/false` | visível exceto `wall` e `desk-console` | `weighted` |
| `screenState` / `screenColor` | enum / color | `generic-ui` / `#141a22` | 7 estados procedurais | `screenColor` visível em `solid-color` ou `off` | `weighted` |
| `bodyMaterial`, `bezelMaterial`, `standMaterial` | enum | `plastic-molded` / `metal-steel` | materiais PBR por slot | sempre visível | `weighted` |

### Validação semântica
- `MONITOR_CRT_ASPECT_UNSUPPORTED` e `MONITOR_CRT_DEPTH_TOO_SHALLOW` (`4:3`, profundidade `>= 0.18 m`).
- `MONITOR_CURVED_PORTRAIT_UNSUPPORTED`, `MONITOR_CURVED_ASPECT_UNSUPPORTED` e `MONITOR_CURVED_RADIUS_TOO_SMALL` (`r >= largura/2`).
- `MONITOR_BEZEL_TOO_WIDE`, `MONITOR_TILT_OUT_OF_RANGE` (`-10°..20°`), `MONITOR_CRT_MULTI_ARM_UNSUPPORTED`.
- `MONITOR_ACCESSORY_HOOD_CONFLICT`: proíbe `hasHood === true` junto com `topAccessory !== 'none'`.
- `MONITOR_LIGHTBAR_CRT_UNSUPPORTED`: proíbe `topAccessory === 'light-bar'` em carcaças CRT profundas.

## Construção

Submódulos dedicados em `src/generators/electronics/monitor/screen-geometry.ts` (painéis planos, curvos, funil CRT loftado e acessórios superiores `webcam` / `light-bar` com difusor LED) e `stand-geometry.ts` (7 estilos de base incluindo anel passa-cabos `hasCableChannel`, braços multi-monitor com espaçamento sem colisão via `computeMultiMonitorLayout`), além dos módulos V2 (`perimeter-trim` + `status-lights` em `atompunk`, `side-gears` + `pressure-gauge` + válvulas em `steampunk`).

## Metadados, materiais e LOD

- Slots: `body`, `bezel`, `display`, `stand`, `hardware`, `emissive`.
- Support surfaces: `bottom` em `Y = 0` (exceto montagem `wall`), topo de `desk-console`.
- Connectors: `desk-mount`, `vesa-mount`, `wall-back`.
- 20 presets oficiais (incluindo `base-neutral`, `gaming-curved-240hz`, `creator-lightbar-studio`, `triple-tie-fighter-arm`, `retrofuturist-cosmos-pod` e `steampunk-difference-engine`).

## Aceite

Suíte `tests/monitor.test.ts` (todas as 7 arquiteturas, multi-monitor 1–3 telas, `topAccessory`, `hasCableChannel`, 20 presets dentro do orçamento `medium` LOD0 <= 12.000 tris, validação didática completa, 4 representações × 3 designs, LOD monotônico, 5 seeds fixas, 100 seeds property-based, locks e GLB round-trip) + verificação visual WebGL.
