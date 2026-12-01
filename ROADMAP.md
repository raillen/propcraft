# Roadmap | PropCraft

Estado atual: **Fundação F0 + 6 famílias P0 entregues e validadas** (`furniture.table`, `containers.barrel`, `furniture.chair`, `containers.crate`, `containers.bottle` e `electronics.monitor` — 72 presets oficiais, 4 estilos artísticos implementados, 20 materiais compartilhados). Demais 6 famílias P0, catálogo P1–P3 e estilos artísticos adicionais permanecem planejados. Catálogo e especificações: [docs/props](docs/props/README.md).

## F0 — Fundação (bloqueia as demais ondas)

- [x] Definir escopo, catálogo, contratos, arquitetura e regras de engenharia em documentação.
- [x] Instalar scaffold Vite 6 + TS estrito + Three.js + Tailwind CSS v4; fixar versões compatíveis, scripts e workflow de CI/Pages (`.github/workflows/ci-pages.yml`).
- [x] Contratos versionados, validação externa, PRNG determinístico (FNV-1a + Mulberry32) com sub-seeds isoladas, schema declarativo, registry e diagnósticos; gate automatizado de arquitetura (`tests/core-architecture.test.ts`).
- [x] Primitivas reutilizáveis: Panel Engine, Bevel Engine, Revolution Engine, Sweep Engine (`sweep.ts`), Loft Engine (`loft.ts`), Assembly Engine, suportes e sockets.
- [x] Workspace responsivo, preview WebGL alternável em tempo real (`Ocultar 3D` / `Mostrar Preview 3D` / atalho `V`) com iluminação 3 pontos + RoomEnvironment IBL, câmera (6 vistas + Reframe + Auto-Rotate), catálogo com miniaturas 3D reais, presets salvos pelo usuário em JSON (`Salvar preset` + `localStorage` + importar/inspecionar), inspetor derivado do schema, undo/redo, locks, randomização parcial/global e preservação transacional da última cena válida.
- [x] 29 comandos headless (`src/core/agent-api.ts` + `src/agent/commands.ts`) + adaptador stdio fino (`scripts/mcp-bridge.ts`); exportadores reais GLB 2.0 (com validação round-trip), OBJ+MTL, JSON versionado (export/import) e HTML autônomo zero-CDN.
- [x] Baseline medido de tempo, triângulos, vértices e draw calls para Table, Barrel, Chair, Crate, Bottle e Monitor (LOD0–2); build e testes automatizados (64/64) + verificação visual WebGL com 0 erros de console.
- **Limitação registrada**: ambiente de execução sem repositório `.git` inicializado; commit, tag e push para publicação no GitHub Pages ficam sob ação do mantenedor usando o workflow `.github/workflows/ci-pages.yml` entregue.

## P0 — Biblioteca essencial (vertical slices)

- [x] **Mesa (`furniture.table`)**: 5 formatos de tampo, 7 bases (`four-legs`, `pedestal`, `trestle`, `monoblock-plastic`, `folding-x`, `bistro-claw`, `hairpin`), perfis/inclinação de pernas, avental/saia moldada, travessa/apoia-pés tubular, ferragens, validação de contorno exata, 16 presets (incluindo Modelo Base Neutro), 4 estilos implementados, LOD0–2, 5 seeds fixas + 100 seeds property-based, exportação e inspeção visual WebGL.
- [x] **Barril (`containers.barrel`)**: 3 variantes (`wood`, `metal`, `fantasy`), 3 curvas radiais, aduelas 3D cooperadas, aros contornados aderentes à curva `r(y)`, tampas (`closed`, `open` com cavidade interna real, `removable`), 7 presets (incluindo Modelo Base Neutro), 4 estilos implementados, LOD0–2, 5 seeds fixas + 100 seeds property-based, exportação e inspeção visual WebGL.
- [x] **Cadeira (`furniture.chair`)**: 7 bases (`four-legs`, `sled`, `pedestal` giratório 5-pontas/banqueta alta, `monoblock-plastic`, `folding-x`, `rocking` com arcos curvos e `beach-folding` de alumínio), 6 estilos de encosto inclinado (`slatted`, `solid`, `curved-shell`, `open-frame`, `gaming-bucket` com abas/almofadas/ilhoses e `sling-canvas` listrado), braços externos opcionais, estofamento loftado independente (`none`, `fabric`, `leather`), 14 presets (incluindo Modelo Base Neutro), 4 estilos implementados, LOD0–2, 5 seeds fixas + 100 seeds property-based, exportação GLB round-trip e inspeção visual WebGL.
- [x] **Caixa (`containers.crate`)**: 3 variantes (`wood` com ripas/postes internos/travessas/diagonais faceadas/cantoneiras forjadas, `cardboard` papelão ondulado com abas fechadas com fita polímero e etiqueta ou 4 abas abertas e `plastic` caixa logística Euro com alças vazadas abaixo do colar de empilhamento/nervuras/travas), 3 estilos de tampa (`open` com cavidade real, `closed` com suporte superior e `hinged` articulada em eixo X `0°–120°`), conectores `stack-bottom`/`stack-top`, 9 presets (incluindo Modelo Base Neutro), 4 estilos implementados (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`, `retro-ps1`), LOD0–2 (`LOD2 ≤ 300 tris`), 5 seeds fixas + 100 seeds property-based, exportação GLB round-trip e inspeção visual WebGL.
- [x] **Monitor (`electronics.monitor`)**: 7 arquiteturas de tela (`lcd`, `ultra-thin` OLED ultrafino, `curved` ultrawide/super-ultrawide cilíndrico, `crt` bege anos 90 com tubo convexo, `retro-terminal` fosforescente verde P1 / âmbar P3, `retro-futurist` Atompunk estilo Fallout e Space-Age estilo Jetsons/Philco Predicta, e `broadcast-pvm` de estúdio com alças cromadas e dials), orientação `landscape` e `portrait` (vertical), diagonais `10"–49"` em 4 proporções (`4:3`, `16:9`, `21:9`, `32:9`), 7 suportes (`pedestal`, `dual-feet`, `swivel-tulip`, `tripod-atomic`, `ergonomic-arm`, `desk-console`, `wall`), 4 modelos mecânicos de braço articulado (`gas-spring`, `pole-articulated`, `dual-rail`, `heavy-boom`) com suporte multi-monitor para 1 a 3 telas lado a lado controlando altura, distância, ângulo horizontal (`-45°` a `+45°`) e orientação horizontal/vertical individual por tela, quebra-sol opcional, inclinação `-10°` a `+20°`, 7 estados procedurais de tela emissiva com material `display-glass`, conectores `stand-mount`/`vesa-conceptual`/`screen-front`/`wall-back`, 16 presets (incluindo Modelo Base Neutro e 4 setups multi-monitor em braço articulado), 4 estilos implementados, LOD0–2, 5 seeds fixas + 100 seeds property-based, exportação GLB 2.0 round-trip e inspeção visual WebGL.
- [x] **Garrafa (`containers.bottle`)**: 5 perfis contínuos de revolução (`cylindrical`, `rounded`, `flask` alquímico, `wine` Bordeaux e `jug` cerâmico com alça Bézier), cavidade interna real com espessura de parede (`wallThicknessMeters`) e aro anular na boca, 3 materiais (`glass` translúcido com `clearcoat`/`ior: 1.52`, `plastic` PET moldado e `ceramic` esmaltado), 5 fechamentos (`none`, `screw`, `cork`, `crown`, `stopper`), volume líquido interno (`fill`) com menisco côncavo omitido automaticamente quando opaco e tampado (preservando `fillRatio` na receita), rótulo genérico envolvente com 4 estilos procedurais (`classic-vintage`, `minimal-modern`, `apothecary-potion`, `craft-band`), conectores `mouth`/`cap` condicional e suporte `bottom` em `Y=0`, exportação GLB 2.0 (`alphaMode: 'BLEND'`) e fallback OBJ/MTL (`d` + `Ni 1.52`), 10 presets (incluindo Modelo Base Neutro), 4 estilos implementados, LOD0–2 (`<= 4000 tris` em LOD0), 5 seeds fixas + 100 seeds property-based e inspeção visual WebGL.
- [ ] Demais 6 famílias P0 planejadas: estante (`furniture.shelf`), banco de praça (`street.park-bench`), lixeira urbana (`street.street-bin`), poste de iluminação (`street.street-light`), armário (`furniture.cabinet`), geladeira (`appliances.refrigerator`). Fichas em [L3](docs/props/specs/README.md).
- [ ] Estilos artísticos planejados: `realistic-low-poly`, `hand-painted`, `toon-fantasy`.

## P1 — Expansão universal

- [ ] Demais móveis, utensílios, eletrônicos, luminárias, recipientes, sinalização, armazenamento e ferramentas P1 do catálogo.
- [ ] Peças articuladas, encaixes empilháveis e de parede; kits coerentes de interior, escritório e rua.

## P2 — Especialização

- [ ] Cozinha e banheiro detalhados, comércio, oficina, logística, indústria, esporte, lazer, rural e temáticos P2.
- [ ] Geometria de tecido, instancing onde útil, material variants avançados e sockets de manutenção.

## P3 — Complexidade e composição

- [ ] Props P3: mecanismos, módulos de playground, quiosques, infraestrutura, máquinas complexas e kits com dependências.
- [ ] Encaixe por transformação (`asset.snap`), reservas de movimento, colisão ampla/precisa, interoperabilidade PolyCraft/FloraGen, batch export e migrações de receitas.

## P4 — Estabilização e publicação

- [ ] Regressão visual automatizada por diffs controlados, auditoria completa de acessibilidade em múltiplos dispositivos e releases semânticos.

## Ordem de trabalho

Uma fatia vertical por PR. Escrever ou revisar ficha L3 antes da implementação de cada família que entrar na fila. Atualizar caixas acima somente com evidências (teste, benchmark, inspeção visual ou aprovação). Documentar bloqueios aqui, não em cópias do catálogo.
