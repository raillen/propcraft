# L3 | Mesa

[Specs](README.md) · [Categoria](../categories/furniture.md) · [Fundação](../FOUNDATION.md)

ID canônico: `furniture.table`. Gerador v1; schemaVersion 1. Prioridade P0. Motores: Panel + Bevel + Assembly (com reuso de Revolution para base pedestal). Classe de orçamento: simples. Eixos e pivô conforme fundação (`Y=0` na base, centro em `X/Z`).

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `widthMeters` | float | 1.50 | 0.40–2.80 / 0.01 | largura útil |
| `depthMeters` | float | 0.85 | 0.35–1.60 / 0.01 | profundidade |
| `heightMeters` | float | 0.75 | 0.35–1.15 / 0.01 | altura final |
| `topThicknessMeters` | float | 0.036 | 0.012–0.10 / 0.001 | espessura do tampo |
| `topShape` | enum | rectangle | rectangle, square, round, oval, rounded-rectangle | contorno; round e square exigem width=depth |
| `cornerRadiusMeters` | float | 0.07 | 0.01–0.25 / 0.005 | raio de canto (somente `rounded-rectangle`) |
| `bevelMeters` | float | 0.006 | 0–0.02 / 0.001 | chanfro limitado a 48% da espessura |
| `baseStyle` | enum | four-legs | four-legs, monoblock-plastic, folding-x, bistro-claw, pedestal, trestle, hairpin | estrutura mutuamente exclusiva |
| `legProfile` | enum | square | square, round, tapered | seção das pernas (`four-legs`/`trestle`/`folding-x`) |
| `legWidthMeters` | float | 0.06 | 0.016–0.14 / 0.002 | largura/diâmetro da perna ou tubo |
| `legInsetMeters` | float | 0.09 | 0.025–0.25 / 0.005 | recuo ao centro da perna ou moldura |
| `legTiltDegrees` | float | 0 | 0–12 / 0.5 | inclinação externa em graus (`four-legs`/`monoblock-plastic`/`hairpin`) |
| `legTaperRatio` | float | 0.72 | 0.55–1.00 / 0.01 | razão base/topo (`tapered`/`monoblock-plastic`) |
| `pedestalRadiusRatio` | float | 0.52 | 0.35–0.72 / 0.02 | razão do raio da base ou garras (`pedestal`/`bistro-claw`) |
| `hasApron` | bool | true | true, false | avental, saia moldada plástica ou moldura perimetral |
| `hasCrossbar` | bool | false | true, false | travessa inferior / tirante ou anel apoia-pés em pedestais/bistrôs |
| `hasHardware` | bool | true | true, false | sapatas, pivôs de dobra, tampa central de guarda-sol e friso metálico (LOD0/1) |

Além disso, seed, style, lod, paleta/material por slot (`top`, `structure`, `hardware` — incluindo madeiras, metais, cromo, `plastic-molded` e `stone-marble`), acabamento, desgaste e locks seguem contrato comum. Passos são de UI; validação aceita valores finitos dentro dos limites. Angulações entram em graus na receita de UI/API e são convertidas para radianos em geometria; campos inativos são preservados sem efeito.

## Presets oficiais

1. `modern-dining` (Modern Dining Table): 1.65 × 0.90 × 0.75 m, `rounded-rectangle`, 4 pernas cônicas inclinadas, carvalho claro + nogueira escura.
2. `rustic-dining` (Rustic Farmhouse Table): 2.00 × 0.96 × 0.76 m, `rectangle`, 4 pernas quadradas pesadas + avental + travessa, madeira rústica.
3. `office-desk` (Studio Office Desk): 1.60 × 0.75 × 0.74 m, `rectangle`, `trestle` em aço escovado + tampo pintado.
4. `coffee-table` (Mid-Century Coffee Table): 1.15 × 0.64 × 0.44 m, `oval`, 4 pernas cônicas inclinadas, estilo `cartoon-cozy`.
5. `cafe-round` (Bistro Café Table): 0.82 × 0.82 × 0.74 m, `round`, `pedestal` torneado em ferro fundido, estilo `stylized-hq`.
6. `industrial-metal` (Industrial Metal Workbench): 1.80 × 0.84 × 0.78 m, `rectangle`, `trestle` oxidado + madeira escura.
7. `plastic-bar-square` (Plastic Bar Table — Square): 0.72 × 0.72 × 0.72 m, `rounded-rectangle`, `monoblock-plastic` branco acetinado, saia oca moldada, pés inclinados e tampa de guarda-sol.
8. `plastic-bar-round` (Plastic Patio Bar Table — Round): 0.90 × 0.90 × 0.72 m, `round`, `monoblock-plastic` vermelho brilhante para bar/calçada.
9. `iron-bar-folding` (Folding Iron Bar Table): 0.70 × 0.70 × 0.74 m, `rounded-rectangle`, `folding-x` tubular em ferro pintado com aba dobrada, pivôs metálicos e sapatas.
10. `iron-bistro-high` (High-Top Iron Pub Table): 0.68 × 0.68 × 1.05 m, `round`, `bistro-claw` em ferro fundido com 4 garras e anel apoia-pés tubular em latão.
11. `iron-patio-wrought` (Wrought-Iron Patio Table): 0.80 × 0.80 × 0.74 m, `round`, `bistro-claw` verde-musgo pintado em ferro forjado (`stylized-hq`).
12. `wood-bar-folding` (Folding Wooden Boteco Table): 0.72 × 0.72 × 0.75 m, `square`, `folding-x` com sarrafos de madeira e ferragens em ferro.
13. `marble-bistro-paris` (Parisian Marble Bistro Table): 0.76 × 0.76 × 0.74 m, `round`, tampo `stone-marble` com friso em latão sobre base `bistro-claw` preta.
14. `loft-hairpin-bar` (Loft Hairpin Counter Table): 1.35 × 0.72 × 0.76 m, `rounded-rectangle`, tampo nogueira sobre 4 pernas `hairpin` em aço preto.
15. `retro-chrome-diner` (Retro Chrome Diner Table): 1.18 × 0.76 × 0.75 m, `rounded-rectangle`, tampo creme brilhante com borda cromada sobre pedestal `metal-chrome` com anel apoia-pés.

## Construção modular

Extrudar contorno no plano XZ via Panel Engine + Bevel Engine; tampo ocupa `y=[height-topThickness, height]`. Calcular `legHeight=height-topThickness`. Para quatro pés, `monoblock-plastic` e `hairpin`, verificar os quatro cantos de cada seção dentro do contorno efetivo (inclusive elipse e retângulo arredondado). `monoblock-plastic` usa saia oca perimetral (`buildHollowContourSkirtMesh`), pés cônicos com colar moldado e tampa de guarda-sol; `folding-x` usa pares de hastes cruzadas (`buildStrutMesh`) deslocadas em X com pivôs e tirantes; `bistro-claw` e `pedestal` reutilizam Revolution Engine (incluindo anel apoia-pés `buildTubularRingMesh`); `trestle` combina duas molduras laterais e viga longitudinal. IDs semânticos: `tabletop`, `tabletop-stamped-lip`, `tabletop-bezel-trim`, `leg-front-left..right`, `leg-fold-left/right`, `claw-foot-01..04`, `apron-*`, `support-*`, `pedestal-column`, `trestle-*`, `hardware-*`.

## Randomização e restrições

`topShape` e `baseStyle` são resolvidos antes das dimensões; para `round`/`square`, profundidade acompanha largura quando destravada. Recuo `>= legWidth/2 + bevel`; chanfro `<= 0.48 * topThickness`; `height - topThickness >= 0.15 m`. Sub-seeds isoladas por componente (`top.*`, `base.*`, `modules.*`, `details.*`, `materials.*`, `wear.*`). Até 16 tentativas de reparo explícito sem nunca violar campos travados.

## Metadados, materiais e LOD

Apoio chão em `Y=0` com pivô `[0, 0, 0]`; superfície de suporte `tabletop` em `y=height`; conectores `ground-center`, `underside-center` e `tabletop-center`. Material slots `top`, `structure`, `hardware`. LOD1 reduz segmentos e bevels; LOD2 remove ferragens, anéis apoia-pés, abas secundárias e travessas preservando bounds e sockets.

## Integração e testes

Contrato em `src/model/families/furniture/table.ts`, geração modular em `src/generators/furniture/table/generate.ts` e `supports.ts`, testes automatizados em `tests/table.test.ts` (todas 5 formas × 7 bases, 15 presets, estilos/LODs, rejeições semânticas, 5 seeds fixas e 100 seeds property-based). Estado de entrega e histórico residem em [ROADMAP](../../../ROADMAP.md) e [CHANGELOG](../../../CHANGELOG.md).
