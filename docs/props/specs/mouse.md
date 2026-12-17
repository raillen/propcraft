# L3 | Mouse (`electronics.mouse`)

ID `electronics.mouse`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `simple` (`LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Mouse periférico com origem base-centro em `Y = 0` e frente (botões principais) voltada para `+Z`. Suporta 5 arquiteturas (`ergonomic` com aba lateral para polegar e perfil assimétrico, `gaming-sculpted` agressivo com gatilhos divididos e faixa luminosa traseira/inferior, `ambidextrous` simétrico minimalista de perfil baixo, `retro-beige` clássico dos anos 90 com 3 botões retangulares planos e tampa inferior de esfera, e `vertical-ergo` ergonômico vertical em ~58° com apoio para polegar e gatilhos laterais inclinados), casco contínuo gerado por Loft Engine ergonômico com cavidade dorsal perfurada opcional (`hasHoneycombShell` com gaiola de nervuras em magnésio sobre núcleo rebaixado), anel ótico inferior no LOD0, base plana sobre patins PTFE (`Y = 0`), base de carregamento magnética angular opcional (`hasChargingDock` com pinos pogo para modelos sem fio), roda de rolagem recartilhada opcional (`hasScrollWheel`), botões laterais de polegar (`hasSideButtons`), iluminação DPI/LED opcional (`isLit`) e cabo trançado frontal (`connectionMode: 'wired'`) ou receptor USB sem fio (`'wireless'`). Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `mouseStyle` | enum | `ergonomic` | `ergonomic`, `gaming-sculpted`, `ambidextrous`, `retro-beige`, `vertical-ergo` | Sempre | weighted |
| `widthMeters` | float | `0.068` | `m`, `0.054..0.095`, passo `0.002` | `mouseStyle` | triangular |
| `heightMeters` | float | `0.040` | `m`, `0.028..0.088`, passo `0.002` | `mouseStyle` | triangular |
| `lengthMeters` | float | `0.118` | `m`, `0.095..0.145`, passo `0.002` | `mouseStyle` | triangular |
| `connectionMode` | enum | `wireless` | `wireless`, `wired` | Sempre | weighted |
| `hasScrollWheel` | bool | `true` | boolean | Sempre | weighted |
| `hasSideButtons` | bool | `true` | boolean | `mouseStyle !== 'retro-beige'` | weighted |
| `isLit` | bool | `true` | boolean | `mouseStyle !== 'retro-beige'` | weighted |
| `hasChargingDock` | bool | `false` | boolean | `connectionMode === 'wireless' && mouseStyle !== 'retro-beige'` | weighted |
| `hasHoneycombShell` | bool | `false` | boolean | `mouseStyle !== 'retro-beige'` | weighted |
| `shellMaterial` / `shellColor` | material/color | `plastic-molded` / `#262b33` | polímeros, metais | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `plastic-molded` / `#16191e` | polímero, metais | Sempre | weighted/uniform |
| `wheelMaterial` / `wheelColor` | material/color | `metal-steel` / `#b8c0ca` | metais, polímero | Sempre | weighted/uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.36` / `1.0` / `satin` / `0.04` / `0.03` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `MOUSE_VERTICAL_NEEDS_HEIGHT`: o estilo `vertical-ergo` exige altura mínima de `0,062 m` para acomodar a empunhadura vertical.
- `MOUSE_STANDARD_TOO_TALL`: os estilos horizontais (`ergonomic`, `gaming-sculpted`, `ambidextrous`, `retro-beige`) devem ter altura máxima de `0,054 m`.
- `MOUSE_PROPORTIONS_INVALID`: o comprimento (`lengthMeters`) deve superar a largura (`widthMeters`) em pelo menos `15%`.
- `MOUSE_RETRO_CONSTRAINTS`: o estilo `retro-beige` clássico de 3 botões não utiliza botões laterais de polegar (`hasSideButtons`), iluminação RGB (`isLit`) nem carcaça perfurada ultralight (`hasHoneycombShell`).
- `MOUSE_WIRED_NO_DOCK`: o dock magnético de carregamento (`hasChargingDock`) exige conexão `wireless` e não é compatível com `retro-beige`.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `ergo-productivity-pro` (Ergonômico Produtividade Sem Fio)
3. `esports-wired-gaming` (Gamer Esports Com Fio)
4. `minimal-ambidextrous` (Minimalista Ambidestro)
5. `retro-ball-1994` (Mouse Esfera Bege 1994)
6. `vertical-handshake-ergo` (Vertical Ergonômico 58°)
7. `atompunk-pod-mouse` (Mouse Cápsula Atompunk)
8. `steampunk-brass-tracker` (Mouse Latão Steampunk)
9. `ultralight-magnesium-docked` (Gamer Magnésio Ultralight + Dock)
10. `studio-flywheel-dock` (Estúdio Sem Fio com Base Magnética)

## Construção

Motores: `Loft Engine`, `Revolution Engine`, `Sweep Engine`, `Assembly Engine`.

- Patins deslizantes PTFE (ou sapatas) assentados exatamente em `Y = 0` sustentam o chassi principal sem flutuação (ou repousam elevados em ~14° sobre o berço magnético `hasChargingDock` assentado em `Y = 0`).
- Casco principal construído por malha paramétrica `Loft` longitudinal de seções transversais arqueadas (ou inclinação assimétrica contínua em `vertical-ergo`), com sulco central entre botões esquerdo/direito, cavidade rebaixada opcional com treliça dorsal `hasHoneycombShell` e anel ótico inferior no LOD0.
- Roda de rolagem revolucionada/anelada com 6 nervuras táteis circunferenciais no LOD0 e botão DPI atrás da roda.
- Cabo flexível com ponteira anti-dobra e trajetória em `S` sobre o plano da mesa via `buildFilletedPolyline` + `buildSweepTubeMesh` quando `connectionMode === 'wired'`.
- Componentes V2: friso cromado e faixa luminosa âmbar em `atompunk`; micro-engrenagem lateral, micro-manômetro e tubos de cobre em `steampunk` (acompanhando automaticamente a inclinação quando acoplados ao `hasChargingDock`).

## Metadados, materiais e LOD

- Slots: `shell`, `accent`, `wheel`, `led`.
- Support surfaces: `bottom` (`Y = 0`).
- Connectors: `floor-mount` (`Y = 0`).
- Sockets internos: `front-panel` (tags `light-strip`, `analog-dial`), `housing-side` (tags `gear`, `tube`).
- Orçamento: `LOD0 <= 4.000`, `LOD1 <= 1.800`, `LOD2 <= 500` triângulos.

## Aceite

`tests/mouse.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
