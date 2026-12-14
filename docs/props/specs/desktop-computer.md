# L3 | Computador de Mesa / Gabinete (`electronics.desktop-computer`)

ID `electronics.desktop-computer`; prioridade `P1`; `generatorVersion: 1`; classe de orçamento `medium` (`LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos). Links: [Eletrônicos](../categories/electronics.md) · [Fundação](../FOUNDATION.md).

## Características e referências

Gabinete de computador de mesa com origem base-centro em `Y = 0` e frente voltada para `+Z`. Suporta 5 formatos (`mid-tower` ATX vertical, `mini-itx` compacto de bancada, `retro-horizontal` estilo desktop bege anos 90, `panoramic-cube` gabinete aquário dual-chamber sem coluna com vidro em L contínuo na esquerda e frente, `workstation-pro` torre de renderização com trilhos inferiores tipo skid, alças tubulares duplas superiores e grade frontal CNC tipo colmeia), 3 estilos de painel frontal (`mesh` perfurado/gradeado, `slatted` com aletas verticais, `solid-vented` com entradas laterais), 2 sistemas de refrigeração (`air-tower` dissipador aletado com heatpipes ou `liquid-aio` bloco bomba CPU com radiador superior e mangueiras trançadas), lateral em vidro temperado transparente opcional (`hasGlassPanel`) revelando placa-mãe com VRMs, 4 pentes RAM iluminados, NVMe M.2, passa-cabos de borracha, GPU horizontal ou vertical em riser PCIe (`hasVerticalGpu`) com ventoinhas axiais voltadas ao vidro, cabos trançados curvos e ventoinhas de pás inclinadas (`fanCount` `0..3`), filtro magnético superior, espelho traseiro com entrada AC C14 e interruptor da fonte, baia ótica frontal `5,25"` opcional (`hasOpticalBay`) e estado ligado/desligado com iluminação LED. Compatível ortogonalmente com `neutral`, `atompunk` e `steampunk` × 4 estilos artísticos × 4 estados de conservação.

## Schema

| Chave | Tipo | Default | Unidade, domínio, passo/enum | Visibilidade e dependências | Política random |
|---|---|---|---|---|---|
| `caseFormat` | enum | `mid-tower` | `mid-tower`, `mini-itx`, `retro-horizontal`, `panoramic-cube`, `workstation-pro` | Sempre | weighted |
| `frontStyle` | enum | `mesh` | `mesh`, `slatted`, `solid-vented` | Sempre | weighted |
| `coolingSystem` | enum | `air-tower` | `air-tower`, `liquid-aio` | `caseFormat !== 'retro-horizontal'` | weighted |
| `widthMeters` | float | `0.22` | `m`, `0.15..0.52`, passo `0.01` | `caseFormat` | triangular |
| `heightMeters` | float | `0.47` | `m`, `0.12..0.58`, passo `0.01` | `caseFormat` | triangular |
| `depthMeters` | float | `0.45` | `m`, `0.24..0.58`, passo `0.01` | `caseFormat` | triangular |
| `hasGlassPanel` | bool | `true` | boolean | `caseFormat !== 'retro-horizontal'` | weighted |
| `hasVerticalGpu` | bool | `false` | boolean | `caseFormat !== 'retro-horizontal' && hasGlassPanel === true` | weighted |
| `fanCount` | int | `3` | `0..3`, passo `1` | `caseFormat` | uniform |
| `hasOpticalBay` | bool | `false` | boolean | Sempre | weighted |
| `isPoweredOn` | bool | `true` | boolean | Sempre | weighted |
| `bodyMaterial` / `bodyColor` | material/color | `metal-iron` / `#20252d` | metais, polímero, madeira | Sempre | weighted/uniform |
| `accentMaterial` / `accentColor` | material/color | `metal-steel` / `#8f9aa6` | metais, polímero | Sempre | weighted/uniform |
| `glassColor` | color | `#8ab2c4` | hex | `hasGlassPanel === true && caseFormat !== 'retro-horizontal'` | uniform |
| `ledColor` | color | `#38bdf8` | hex | `isPoweredOn === true` | uniform |
| `roughness` / `textureScale` / `finish` / `wearRatio` / `colorVariation` | float/enum | `0.36` / `1.0` / `satin` / `0.04` / `0.03` | padrões fundação | Sempre | triangular/weighted |

### Relações semânticas e diagnósticos (PT-BR)

- `DESKTOP_RETRO_NO_GLASS`: gabinetes horizontais clássicos (`retro-horizontal`) usam tampa metálica fechada e não suportam lateral de vidro temperado (`hasGlassPanel`).
- `DESKTOP_RETRO_NO_LIQUID_AIO`: gabinetes horizontais retrô (`retro-horizontal`) não comportam radiador watercooler `liquid-aio`.
- `DESKTOP_RETRO_TOO_TALL`: gabinetes horizontais (`retro-horizontal`) devem ter altura máxima de `0,22 m` para apoiar o monitor por cima.
- `DESKTOP_TOWER_PROPORTIONS`: torres `mid-tower` exigem altura mínima de `0,36 m` e largura máxima de `0,32 m`.
- `DESKTOP_MINI_ITX_OVERSIZED`: gabinetes compactos `mini-itx` têm limite de altura `<= 0,36 m`, profundidade `<= 0,40 m` e no máximo `2` ventoinhas frontais.
- `DESKTOP_PANORAMIC_CONSTRAINTS`: cubos panorâmicos `panoramic-cube` exigem vidro temperado ativo (`hasGlassPanel = true`), largura mínima de `0,25 m` e altura mínima de `0,32 m`.
- `DESKTOP_WORKSTATION_PROPORTIONS`: torres `workstation-pro` exigem altura mínima de `0,38 m` e largura máxima de `0,32 m`.
- `DESKTOP_VERTICAL_GPU_INCOMPATIBLE`: a montagem vertical de GPU (riser) exige painel de vidro temperado ativo (`hasGlassPanel = true`), formato vertical (`caseFormat !== 'retro-horizontal'`) e largura mínima de `0,21 m` em `mini-itx`.

### Presets oficiais (10)

1. `base-neutral` (Modelo Base Neutro)
2. `workstation-airflow-tower` (Torre Workstation Airflow)
3. `gaming-rgb-showcase` (PC Gamer Vidro Temperado)
4. `mini-itx-sff-cube` (Mini-ITX Compacto de Bancada)
5. `retro-beige-90s-desktop` (Desktop Bege Anos 90)
6. `studio-minimal-aluminum` (Torre Minimalista Alumínio)
7. `atompunk-mainframe-tower` (Terminal Mainframe Atompunk)
8. `steampunk-analytical-tower` (Torre Analítica Steampunk)
9. `panoramic-aio-showcase` (Cubo Panorâmico Watercooler AIO)
10. `workstation-pro-rack` (Workstation Pro Alças Tubulares)

## Construção

Motores: `Panel Engine`, `Bevel Engine`, `Revolution Engine`, `Sweep Engine`, `Assembly Engine`.

- Pés usinados/borracha assentados em `Y = 0` (ou esquis tubulares inferiores em `workstation-pro`) levantando o chassi para entrada inferior de ar da fonte.
- Quando `hasGlassPanel` está ativo, a câmara interna exibe placa-mãe com dissipadores de VRM, passa-cabos de borracha na chapa, 4 pentes RAM iluminados, NVMe M.2, GPU multi-partes (ou GPU montada na vertical sobre riser PCIe com duas ventoinhas axiais e aletas expostas quando `hasVerticalGpu = true`, com comprimento calibrado ao recuo das ventoinhas laterais em `panoramic-cube`), cabos trançados curvos (`buildSweepTubeMesh`), cobertura de fonte, `air-tower` aletado ou conjunto `liquid-aio` (bomba circular + radiador superior com dois fans e mangueiras trançadas) e ventoinhas de pás inclinadas (7 pás em `LOD0`, 4 em `LOD1`), fechada por vidro temperado (`alphaMode: 'BLEND'`) com friso cerâmico escuro e 4 parafusos recartilhados (ou vidro em L sem coluna frontal no `panoramic-cube`).
- Painel frontal com grade perfurada/ripada/colmeia CNC (`workstation-pro`) ou chanfro sólido ventilado, filtro magnético perfurado superior em torres modernas, painel I/O superior/frontal (botão power iluminado, USBs), baia ótica opcional (`hasOpticalBay`) e espelho traseiro completo (I/O, fendas PCIe horizontais/verticais, fan de exaustão, grade da fonte, entrada AC IEC C14 e chave gangorra).
- Componentes V2: `perimeter-trim`, `status-lights` e pés cápsula em `atompunk`; `side-gears`, `pressure-gauge`, `steam-conduit` e válvula em `steampunk`.

## Metadados, materiais e LOD

- Slots: `body`, `accent`, `glass`, `led`.
- Support surfaces: `bottom` (`Y = 0`), `top-case` (topo plano do gabinete ou plano entre as alças em `workstation-pro`).
- Connectors: `floor-mount` (`Y = 0`), `top-monitor-rest` (sobre o tampo).
- Sockets internos: `front-bezel` (tags `perimeter-trim`, `light-strip`, `analog-dial`), `housing-side` (tags `gear`, `tube`, `valve`).
- Orçamento: `LOD0 <= 12.000`, `LOD1 <= 5.000`, `LOD2 <= 1.500` triângulos.

## Aceite

`tests/desktop-computer.test.ts`, `tests/core-architecture.test.ts`, `tests/retro-futurist-style.test.ts`, `tests/steampunk-style.test.ts`, `tests/export.test.ts`.
