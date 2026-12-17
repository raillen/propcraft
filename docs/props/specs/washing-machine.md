# L3 | Lavadora de Roupas (`appliances.washing-machine`)

ID `appliances.washing-machine`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Lavadora doméstica ou comercial com origem base-centro em `Y = 0` e frente voltada para `+Z`. Possui gabinete estrutural elevado sobre 4 pés niveladores ou pedestal opcional com gaveta inferior, cavidade cilíndrica interna, cesto/tambor perfurado interno com aletas/agitador (`hasInternalDrum`), porta circular frontal ou tampa superior articulada até `doorOpenDegrees = 115°` sem atravessar a carcaça, visor em vidro translúcido (`glass-clear`), gaveta deslizante de sabão/amaciante (`drawerOpenRatio`) e console com mostrador digital LED (`isPoweredLit`) e seletor rotativo de programas.

Suporta 5 arquiteturas:
- `front-load`: lavadora frontal moderna com tambor horizontal visível atrás do visor circular articulado, gaveta superior esquerda deslizante e painel eletrônico superior direito.
- `top-load`: lavadora vertical clássica com console traseiro inclinado em `14°`, tampa superior articulada voltada para trás e cesto vertical interno com agitador central.
- `washer-dryer-combo`: lava-e-seca frontal europeia com faixa de controle escura integrada em largura total e porta frontal de aro largo escurecido.
- `stacked-laundry`: torre vertical lavadora + secadora empilhadas (`heightMeters >= 1.46 m`) com duas escotilhas frontais alinhadas e ponte central de controle.
- `retro-wringer`: lavadora clássica anos 1950 com gabinete esmaltado arredondado, tampa superior e conjunto mecânico superior de rolos espremedores acoplados.

Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `washerStyle` | enum | `front-load` | `front-load`, `top-load`, `washer-dryer-combo`, `stacked-laundry`, `retro-wringer` | Sempre | weighted |
| `widthMeters` | float | `0.60` | `m`, `0.50..0.78`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.60` | `m`, `0.48..0.76`, passo `0.02` | Sempre | triangular |
| `heightMeters` | float | `0.86` | `m`, `0.78..1.86`, passo `0.02` | Sempre | triangular |
| `doorOpenDegrees` | int | `0` | `deg`, `0..115`, passo `5` | Sempre | triangular |
| `drawerOpenRatio` | float | `0.0` | `0..0.8`, passo `0.1` | `washerStyle !== 'top-load' && washerStyle !== 'retro-wringer'` | weighted |
| `hasPedestal` | bool | `false` | boolean | `washerStyle === 'front-load' || washerStyle === 'washer-dryer-combo'` | weighted |
| `hasInternalDrum` | bool | `true` | boolean | Sempre | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `metal-painted` / `#f1f4f8` | metais pintados, aço, polímero | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `metal-iron` / `#262d38` | cromo, metais escuros, aço, latão | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.28` / `1.0` / `gloss` / `0.05` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `WASHER_STACKED_MIN_HEIGHT`: torre empilhada (`stacked-laundry`) exige altura mínima de `1.46 m` para comportar módulo inferior e superior sem achatar os tambores.
- `WASHER_SINGLE_MAX_HEIGHT`: lavadoras de câmara única não devem exceder `1.12 m` de altura (`heightMeters <= 1.12 m`).
- `WASHER_PEDESTAL_CONFLICT`: pedestal inferior elevado só se aplica às arquiteturas `front-load` e `washer-dryer-combo`.
- `WASHER_DRAWER_CONFLICT`: gaveta frontal de sabão (`drawerOpenRatio > 0`) é incompatível com `top-load` e `retro-wringer`.
- `WASHER_DOOR_ANGLE_RANGE`: o ângulo de abertura (`doorOpenDegrees`) precisa estar entre `0°` e `115°` para não atravessar a carcaça.
- `WASHER_PROPORTIONS_TOO_COMPACT`: dimensões mínimas `0.50 m` de largura e `0.48 m` de profundidade garantem cavidade útil para o tambor.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro — Frontal Branca)
2. `front-load-inox` (Lavadora Frontal Inox 12kg)
3. `front-load-open-drum` (Frontal Aberta com Gaveta & Tambor)
4. `top-load-agitator-white` (Lavadora Vertical Top-Load Branca)
5. `stacked-laundry-tower` (Torre Lavadora e Secadora Empilhada)
6. `washer-dryer-compact` (Lava e Seca Grafite Escovado)
7. `pedestal-graphite-pro` (Frontal Profissional com Pedestal)
8. `retro-wringer-1950s` (Lavadora Retrô com Espremedor 1954)
9. `atompunk-bubble-wash` (Cápsula Lavadora Atompunk Turquesa)
10. `steampunk-brass-tumbler` (Tambor de Vapor Steampunk Mogno e Latão)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`, `Motion Engine`.

- 4 pés niveladores ancorados em `Y = 0`; quando `hasPedestal = true`, base elevada com gaveta inferior e puxador horizontal antes do gabinete principal.
- Gabinete com frente rebaixada/recortada ao redor da boca do tambor, laterais nervuradas em LOD0 e painel traseiro com mangueira/conexão hidráulica discreta.
- Gaveta superior esquerda articulada no eixo `Z` (`drawerOpenRatio * 0.16 m`) com puxador integrado e compartimentos internos visíveis ao abrir.
- Tambor interno em aço perfurado (`hasInternalDrum`) com aletas agitadoras internas ou eixo agitador vertical em `top-load` / `retro-wringer`.
- Porta frontal circular articulada no eixo esquerdo (`-doorOpenDegrees`) ou tampa superior articulada no eixo traseiro (`+doorOpenDegrees` para trás), com aro externo, puxador e visor `glass-clear`.
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; `pressure-gauge`, `steam-valve`, `steam-conduit` e `side-gears` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `hardware`, `interior`, `glass`, `led`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`heightMeters`).
- Connectors: `floor-mount` (`Y = 0`), `top-surface` (`heightMeters`).
- Sockets internos: `front-panel`, `side-flank-right`, `body-flank`.
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite

`tests/washing-machine.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
