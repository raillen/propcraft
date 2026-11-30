# Roadmap | PropCraft

Estado atual: **Fundação F0 + 3 famílias P0 entregues e validadas** (`furniture.table`, `containers.barrel` e `furniture.chair` — 34 presets oficiais). Demais famílias P0–P3 e estilos artísticos adicionais permanecem planejados. Catálogo e especificações: [docs/props](docs/props/README.md).

## F0 — Fundação (bloqueia as demais ondas)

- [x] Definir escopo, catálogo, contratos, arquitetura e regras de engenharia em documentação.
- [x] Instalar scaffold Vite 6 + TS estrito + Three.js + Tailwind CSS v4; fixar versões compatíveis, scripts e workflow de CI/Pages (`.github/workflows/ci-pages.yml`).
- [x] Contratos versionados, validação externa, PRNG determinístico (FNV-1a + Mulberry32) com sub-seeds isoladas, schema declarativo, registry e diagnósticos; gate automatizado de arquitetura (`tests/core-architecture.test.ts`).
- [x] Primitivas reutilizáveis: Panel Engine, Bevel Engine, Revolution Engine, Sweep Engine (`sweep.ts`), Loft Engine (`loft.ts`), Assembly Engine, suportes e sockets.
- [x] Workspace responsivo, preview WebGL com iluminação 3 pontos + RoomEnvironment IBL, câmera (6 vistas + Reframe + Auto-Rotate), catálogo com miniaturas 3D reais, inspetor derivado do schema, undo/redo, locks, randomização parcial/global e preservação transacional da última cena válida.
- [x] 23 comandos headless (`src/core/agent-api.ts` + `src/agent/commands.ts`) + adaptador stdio fino (`scripts/mcp-bridge.ts`); exportadores reais GLB 2.0 (com validação round-trip), OBJ+MTL, JSON versionado (export/import) e HTML autônomo zero-CDN.
- [x] Baseline medido de tempo, triângulos, vértices e draw calls para Table, Barrel e Chair (LOD0–2); build e testes automatizados (33/33) + verificação visual WebGL com 0 erros de console.
- **Limitação registrada**: ambiente de execução sem repositório `.git` inicializado; commit, tag e push para publicação no GitHub Pages ficam sob ação do mantenedor usando o workflow `.github/workflows/ci-pages.yml` entregue.

## P0 — Biblioteca essencial (vertical slices)

- [x] **Mesa (`furniture.table`)**: 5 formatos de tampo, 7 bases (`four-legs`, `pedestal`, `trestle`, `monoblock-plastic`, `folding-x`, `bistro-claw`, `hairpin`), perfis/inclinação de pernas, avental/saia moldada, travessa/apoia-pés tubular, ferragens, validação de contorno exata, 15 presets, 3 estilos implementados, LOD0–2, 5 seeds fixas + 100 seeds property-based, exportação e inspeção visual WebGL.
- [x] **Barril (`containers.barrel`)**: 3 variantes (`wood`, `metal`, `fantasy`), 3 curvas radiais, aduelas 3D cooperadas, aros contornados aderentes à curva `r(y)`, tampas (`closed`, `open` com cavidade interna real, `removable`), 6 presets, 3 estilos implementados, LOD0–2, 5 seeds fixas + 100 seeds property-based, exportação e inspeção visual WebGL.
- [x] **Cadeira (`furniture.chair`)**: 7 bases (`four-legs`, `sled`, `pedestal` giratório 5-pontas/banqueta alta, `monoblock-plastic`, `folding-x`, `rocking` com arcos curvos e `beach-folding` de alumínio), 6 estilos de encosto inclinado (`slatted`, `solid`, `curved-shell`, `open-frame`, `gaming-bucket` com abas/almofadas/ilhoses e `sling-canvas` listrado), braços externos opcionais, estofamento loftado independente (`none`, `fabric`, `leather`), 13 presets, 3 estilos implementados, LOD0–2, 5 seeds fixas + 100 seeds property-based, exportação GLB round-trip e inspeção visual WebGL.
- [ ] Demais famílias P0 planejadas: caixa (`containers.crate`), garrafa (`containers.bottle`), banco de praça, estante, armário, lixeira urbana, poste de iluminação, monitor, geladeira. Fichas em [L3](docs/props/specs/README.md).
- [ ] Estilos artísticos planejados: `realistic-low-poly`, `hand-painted`, `toon-fantasy`, `retro-ps1`.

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
