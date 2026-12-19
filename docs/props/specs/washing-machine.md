# L3 | Lavadora de Roupas (`appliances.washing-machine`)

ID `appliances.washing-machine`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Lavadora doméstica ou comercial fotorrealista com origem base-centro em `Y = 0` e frente voltada para `+Z`. Possui gabinete estrutural oco com **recorte circular real** na chapa frontal (sem obstrução da cavidade), tampo superior chanfrado com friso de sombra, laterais com relevo estampado antivibração, 4 pés niveladores de borracha ou pedestal elevado com gaveta inferior, gaxeta sanfonada em borracha EPDM (`rubber-gasket`), cesto/tambor interno em aço inox com relevo perfurado (`perforated-drum`), 3 aletas agitadoras trapezoidais e cruzeta traseira (`hasInternalDrum`), porta articulada até `doorOpenDegrees = 115°` com **visor de vidro óptico côncavo** (`glass-clear` dupla-face + opção de lente acrílica fumê externa), gaveta deslizante com 3 compartimentos e tampa azul de sifão (`drawerOpenRatio`), portinhola inferior de filtro de drenagem (`hasDrainFilterHatch`), conexões hidráulicas traseiras com mangueira corrugada em U e registros frio/quente (`hasRearPlumbing`), e console com display LED digital `0:48` (`washer-display`) e 3 layouts de controle.

Suporta 7 arquiteturas:
- `front-load`: lavadora frontal moderna com cavidade recortada, gaxeta EPDM, tambor perfurado visível através do vidro côncavo, gaveta de 3 compartimentos e console configurável.
- `top-load`: lavadora vertical clássica com console traseiro inclinado em `14°`, tampa superior panorâmica com visor de vidro temperado articulado até `115°` e cesto vertical perfurado com agitador helicoidal.
- `washer-dryer-combo`: lava-e-seca frontal europeia com faixa de controle escura em largura total e porta de aro largo fumê.
- `stacked-laundry`: torre vertical lavadora + secadora empilhadas (`heightMeters >= 1.46 m`) com dois recortes frontais reais, dois tambores perfurados, duas escotilhas de vidro e ponte central de controle.
- `retro-wringer`: lavadora clássica anos 1950 com gabinete esmaltado arredondado, tampa superior e conjunto mecânico superior de rolos espremedores acoplados.
- `commercial-laundromat`: lavadora industrial de lavanderia autoatendimento com aço inox escovado, terminal superior de moedas/cartão, aro industrial parafusado com puxador tubular robusto e pedestal fixado.
- `twin-tub`: tanquinho de cuba dupla (`widthMeters >= 0.68 m`) com cuba de lavagem com pulsador à esquerda, centrífuga de secagem à direita, duas tampas translúcidas articuladas e painel de 3 seletores rotativos.

Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `washerStyle` | enum | `front-load` | `front-load`, `top-load`, `washer-dryer-combo`, `stacked-laundry`, `retro-wringer`, `commercial-laundromat`, `twin-tub` | Sempre | weighted |
| `widthMeters` | float | `0.60` | `m`, `0.50..0.82`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.60` | `m`, `0.48..0.76`, passo `0.02` | Sempre | triangular |
| `heightMeters` | float | `0.86` | `m`, `0.78..1.86`, passo `0.02` | Sempre | triangular |
| `doorOpenDegrees` | int | `0` | `deg`, `0..115`, passo `5` | Sempre | triangular |
| `drawerOpenRatio` | float | `0.0` | `0..0.8`, passo `0.1` | `front-load`, `washer-dryer-combo`, `stacked-laundry`, `commercial-laundromat` | weighted |
| `doorRimStyle` | enum | `modern-chrome` | `modern-chrome`, `smoked-acrylic`, `matte-minimal`, `riveted-industrial` | Arquiteturas frontais | weighted |
| `glassTint` | enum | `clear` | `clear`, `smoked`, `aqua` | Exceto `retro-wringer` | weighted |
| `panelLayout` | enum | `center-dial` | `center-dial`, `dial-right`, `full-touch` | Arquiteturas frontais | weighted |
| `hasPedestal` | bool | `false` | boolean | `front-load`, `washer-dryer-combo`, `commercial-laundromat` | weighted |
| `hasInternalDrum` | bool | `true` | boolean | Sempre | weighted |
| `hasDrainFilterHatch` | bool | `true` | boolean | Exceto `retro-wringer` e `twin-tub` | weighted |
| `hasRearPlumbing` | bool | `true` | boolean | Sempre | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `metal-painted` / `#f1f4f8` | metais pintados, aço, polímero | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `metal-iron` / `#262d38` | cromo, metais escuros, aço, latão | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.28` / `1.0` / `gloss` / `0.05` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `WASHER_STACKED_MIN_HEIGHT`: torre empilhada (`stacked-laundry`) exige altura mínima de `1.46 m` para comportar módulo inferior e superior sem achatar os tambores.
- `WASHER_SINGLE_MAX_HEIGHT`: lavadoras de câmara única não devem exceder `1.12 m` de altura (`heightMeters <= 1.12 m`).
- `WASHER_PEDESTAL_CONFLICT`: pedestal inferior elevado só se aplica às arquiteturas `front-load`, `washer-dryer-combo` e `commercial-laundromat`.
- `WASHER_DRAWER_CONFLICT`: gaveta frontal de sabão (`drawerOpenRatio > 0`) é incompatível com `top-load`, `retro-wringer` e `twin-tub`.
- `WASHER_TWIN_TUB_MIN_WIDTH`: tanquinho de cuba dupla (`twin-tub`) exige largura mínima de `0.68 m` para acomodar cuba de lavagem e centrífuga lado a lado.
- `WASHER_DOOR_ANGLE_RANGE`: o ângulo de abertura (`doorOpenDegrees`) precisa estar entre `0°` e `115°` para não atravessar a carcaça.
- `WASHER_PROPORTIONS_TOO_COMPACT`: dimensões mínimas `0.50 m` de largura e `0.48 m` de profundidade garantem cavidade útil para o tambor.

### Presets oficiais (15)

1. `base-neutral` (Modelo Base Neutro — Frontal Branca)
2. `front-load-inox` (Lavadora Frontal Inox 12kg)
3. `front-load-smoked-bespoke` (Frontal Bespoke Acrílico Fumê)
4. `front-load-obsidian-touch` (Frontal Preto Fosco Full-Touch)
5. `front-load-open-drum` (Frontal Aberta com Gaveta & Tambor)
6. `top-load-agitator-white` (Lavadora Vertical Top-Load Branca)
7. `top-load-inox-glass` (Vertical Inox Tampa Panorâmica)
8. `stacked-laundry-tower` (Torre Lavadora e Secadora Empilhada)
9. `washer-dryer-compact` (Lava e Seca Grafite Escovado)
10. `pedestal-graphite-pro` (Frontal Profissional com Pedestal)
11. `commercial-coin-inox` (Lavadora Industrial Lavanderia Inox)
12. `twin-tub-classic` (Tanquinho Cuba Dupla Clássico)
13. `retro-wringer-1950s` (Lavadora Retrô com Espremedor 1954)
14. `atompunk-bubble-wash` (Cápsula Lavadora Atompunk Turquesa)
15. `steampunk-brass-tumbler` (Tambor de Vapor Steampunk Mogno e Latão)

## Metadados, materiais e LOD

- Partes PBR: `washer-body`, `washer-hardware`, `washer-chrome-trim`, `washer-gasket`, `washer-drum`, `washer-blue-accents`, `washer-red-accents`, `washer-glass`, `washer-leds`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`heightMeters`).
- Connectors: `floor-mount` (`Y = 0`), `top-surface` (`heightMeters`).
- Sockets internos: `front-panel`, `side-flank-right`, `body-flank`.
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite

`tests/washing-machine.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
