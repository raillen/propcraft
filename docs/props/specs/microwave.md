# L3 | Micro-ondas (`appliances.microwave`)

ID `appliances.microwave`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrodomésticos](../categories/appliances.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Forno de micro-ondas de bancada ou embutido com origem base-centro em `Y = 0` e frente voltada para `+Z`. Carcaça oca real composta por paredes laterais, fundo, teto, base elevada sobre 4 pés niveladores, cavidade interna esmaltada e prato giratório circular com anel de rolamento no interior. A porta esquerda é articulada em torno da dobradiça em `X = -largura/2 + espessura_borda`, girando livremente até `doorOpenDegrees = 95°` sem atravessar o gabinete, e possui visor frontal em vidro translúcido (`glass-clear`) deixando a cavidade e o prato visíveis.

Suporta 5 arquiteturas:
- `countertop-handle`: modelo contemporâneo inox/preto com barra vertical de puxador tubular na porta, painel digital à direita com display LED e teclado membrana tátil.
- `push-button-latch`: modelo doméstico clássico com botão grande de trava mecânica abaixo do painel digital e porta rente sem puxador saliente.
- `retro-dial`: micro-ondas retrô estilo anos 1950 em esmalte creme/pastel com cantos bem arredondados, puxador cromado vertical em arco e dois seletores rotativos duplos (potência e timer).
- `built-in-trim`: módulo para torre de cozinha com moldura perimetral embutida alargada nas laterais/topo para fechamento de nicho.
- `compact-solo`: micro-ondas compacto econômico com aba superior boleada, botões simples e um dial mecânico único.

Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `microwaveStyle` | enum | `countertop-handle` | `countertop-handle`, `push-button-latch`, `retro-dial`, `built-in-trim`, `compact-solo` | Sempre | weighted |
| `widthMeters` | float | `0.50` | `m`, `0.40..0.68`, passo `0.02` | Sempre | triangular |
| `depthMeters` | float | `0.38` | `m`, `0.30..0.48`, passo `0.02` | Sempre | triangular |
| `heightMeters` | float | `0.30` | `m`, `0.24..0.40`, passo `0.02` | Sempre | triangular |
| `doorOpenDegrees` | int | `0` | `deg`, `0..95`, passo `5` | Sempre | triangular |
| `hasTurnTable` | bool | `true` | boolean | Sempre | weighted |
| `hasGrillRack` | bool | `false` | boolean | `heightMeters >= 0.28 && widthMeters >= 0.46` | weighted |
| `hasTopVentHood` | bool | `false` | boolean | `microwaveStyle !== 'built-in-trim'` | weighted |
| `isPoweredLit` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `metal-steel` / `#cfd4dc` | metais pintados, aço, polímero | Sempre | weighted/uniform |
| `hardwareMaterial` / `hardwareColor` | material/color | `metal-iron` / `#222730` | metais escuros, cromo, latão | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.32` / `1.0` / `satin` / `0.06` / `0.02` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `MICROWAVE_CAVITY_WIDTH_TOO_NARROW`: largura útil não comporta cavidade + painel lateral de controle (`widthMeters >= 0,40 m`).
- `MICROWAVE_CAVITY_DEPTH_TOO_SHALLOW`: profundidade insuficiente para alojar cavidade interna e prato giratório (`depthMeters >= 0,30 m`).
- `MICROWAVE_BUILTIN_MIN_WIDTH`: arquitetura `built-in-trim` exige moldura mínima de `0,54 m` de largura externa para fechamento de nicho.
- `MICROWAVE_GRILL_RACK_CLEARANCE`: a grelha elevada exige altura mínima de `0,28 m` e largura mínima de `0,46 m` para acomodação livre acima do prato giratório.
- `MICROWAVE_VENT_BUILTIN_CONFLICT`: modelos `built-in-trim` fecham rente ao nicho do armário e não permitem exaustor frontal superior externo (`hasTopVentHood = false`).
- `MICROWAVE_DOOR_CLEARANCE`: o ângulo de abertura precisa ficar entre `0°` e `95°` para não colidir com a parede esquerda do gabinete.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro — Inox com Puxador)
2. `family-stainless-handle` (Micro-ondas Inox 30L)
3. `classic-white-latch` (Micro-ondas Branco Botão Trava)
4. `retro-cream-1955` (Micro-ondas Retrô Creme Anos 50)
5. `builtin-kitchen-trim` (Micro-ondas de Embutir Inox)
6. `compact-dorm-open` (Compacto Porta Aberta com Prato)
7. `atompunk-radarange` (Forno Radarange Atompunk)
8. `steampunk-copper-heater` (Aquecedor de Cobre Steampunk)
9. `convection-grill-stainless` (Micro-ondas Convecção & Grill 34L)
10. `over-range-exhaust-pro` (Micro-ondas Exaustor Over-the-Range)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Assembly Engine`, `Motion Engine`.

- Pés emborrachados ou torneados (Steampunk) ancorados estritamente em `Y = 0`.
- Carcaça oca real formando cavidade interna (teto, piso, fundo, parede esquerda e divisória direita separando a câmara de aquecimento do compartimento do painel de controle), cobertura mica guia de onda interna em LOD0 e grade de ventilação traseira/lateral.
- Coifa frontal superior opcional (`hasTopVentHood = true`) montada estritamente acima de `y = heightMeters` com lâminas exaustoras sem interferir no giro da porta de `0°` a `95°`.
- Prato giratório circular translúcido/cerâmico, anel de rolamento e eixo central dentro da cavidade quando `hasTurnTable = true`, além de grelha elevada de aço aramado (`hasGrillRack = true` em LOD0/1).
- Porta frontal articulada no eixo vertical esquerdo (`[-halfW + 0.016, bodyBotY + bodyH * 0.5, halfD]`) girando por `-doorOpenDegrees`, com moldura de abertura, vidro translúcido (`glass-clear`), puxador ou trava e pinos de dobradiça em LOD0.
- Painel lateral direito com display LED emissivo (`isPoweredLit`), teclado de botões táteis e/ou seletores rotativos com ponteiro indicador (`retro-dial` / `compact-solo`).
- Componentes V2: `perimeter-trim` e `status-lights` em `atompunk`; cantoneiras rebitadas, `pressure-gauge`, `steam-valve` lateral e `steam-conduit` em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `hardware`, `interior`, `glass`, `led`.
- Support surfaces: `bottom` (`Y = 0`), `top` (`topSurfaceY` considerando coifa quando `hasTopVentHood = true`).
- Connectors: `floor-mount` (`Y = 0`), `top-surface` (`topSurfaceY`).
- Sockets internos: `front-panel`, `housing-side`.
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/microwave.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
