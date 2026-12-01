# Changelog

Alterações relevantes entregues; roadmap mantém planos, e fichas mantêm contratos. Adotar categorias Added, Changed, Fixed, Deprecated, Removed e Security; usar versões SemVer quando houver releases.

## [0.1.7-monitor] — 2026-11-30

### Added
- **Família 5 — Monitor (`electronics.monitor`) (`src/model/families/electronics/monitor.ts`, `src/generators/electronics/monitor/`)**:
  - **7 arquiteturas distintas**: `lcd` (tela plana moderna com moldura recuada e traseira ventilada), `ultra-thin` (OLED ultrafino quase sem borda com perfil lâmina), `curved` (tela curva widescreen/ultrawide com arco cilíndrico real e raio `0.8–3.0 m`), `crt` (monitor CRT bege clássico anos 90 com tubo convexo, carcaça loftada afunilada, botões OSD e base giratória), `retro-terminal` (terminal de fósforo verde P1 / âmbar P3 estilo anos 70/80 com grade frontal, dials rotativos e console inclinado), `retro-futurist` (arquétipos Atompunk estilo Fallout com quebra-sol blindado/aletas/interruptores e Space-Age estilo Jetsons/Philco Predicta em cápsula arredondada sobre pedestal tulipa cromado) e `broadcast-pvm` (monitor CRT de estúdio estilo Sony PVM/BVM com tubo cilíndrico, alças cromadas tubulares, 5 potenciômetros de calibração e barras SMPTE).
  - **Orientação, ergonomia e suportes**: alternância `landscape` / `portrait` (monitor vertical), diagonais `10"–49"` convertidas com precisão métrica nas proporções `4:3`, `16:9`, `21:9` e `32:9`, inclinação `-10°` a `+20°` com proteção automática contra penetração no piso, quebra-sol opcional (`hasHood`) e **7 suportes** (`pedestal`, `dual-feet`, `swivel-tulip`, `tripod-atomic`, `ergonomic-arm`, `desk-console` e `wall` com conector `wall-back`).
  - **Material emissivo compartilhado `display-glass` e 7 padrões procedurais de tela (`src/model/assets/contract.ts`, `src/rendering/materials/procedural-textures.ts`, `material-library.ts`, `ps1-material.ts`, `src/export/asset-glb.ts`)**: `off`, `generic-ui`, `phosphor-green` (CLI fósforo P1 com scanlines), `phosphor-amber` (CLI fósforo P3), `retro-radar` (radar/osciloscópio retrofuturista), `broadcast-bars` (barras de cor SMPTE) e `solid-color`, com emissão PBR, suporte self-lit no shader `retro-ps1` e exportação `emissiveFactor` em GLB 2.0 (totalizando 17 materiais compartilhados).
  - **12 presets oficiais (totalizando 58 presets no catálogo)** com `base-neutral` (`Modelo Base (Neutro)`) na primeira posição (`modern-lcd-24`, `ultrathin-oled-27`, `curved-ultrawide-34`, `super-ultrawide-49`, `vertical-dev-27`, `classic-crt-90s`, `green-phosphor-terminal`, `amber-phosphor-terminal`, `fallout-atompunk-terminal`, `jetsons-spaceage-pod` e `broadcast-pvm-sony`).
  - **Suíte dedicada `tests/monitor.test.ts`** e atualização de `tests/core-architecture.test.ts`, `tests/export.test.ts` e `tests/ps1-style.test.ts` (**49/49 testes aprovados**), cobrindo diagonais/proporções/orientações, 7 arquiteturas × 7 suportes × inclinações extremas, validações semânticas, 4 estilos, redução progressiva LOD0–2, 5 seeds fixas, 100 seeds property-based e round-trip GLB 2.0.

### Fixed
- **Polimento geométrico do Monitor após inspeção WebGL**: ancoragem firme das aletas laterais e crista superior retrofuturistas sobre a carenagem frontal larga, encaixe das aletas de ventilação do CRT clássico sobre o colar superior sem flutuação, dimensionamento interno do quebra-sol do `broadcast-pvm` entre as alças cromadas externas sem intersecção, e ajuste da base giratória do CRT clássico.

## [0.1.6-crate] — 2026-11-30

### Added
- **Família 4 — Caixa (`containers.crate`) (`src/model/families/containers/crate.ts`, `src/generators/containers/crate/generate.ts`)**:
  - **3 variantes estruturais**: `wood` (paredes ripadas com frestas reais, postes internos nos cantos, travessas perimetrais externas, diagonais faceadas e cantoneiras metálicas em L), `cardboard` (papelão kraft ondulado com abas fechadas + fita adesiva polimérica lisa + etiqueta de envio, 4 abas abertas inclinadas ou tampa articulada tipo mailer) e `plastic` (caixa logística padrão Euro com alças laterais vazadas abaixo do colar de empilhamento, nervuras estruturais verticais/cinturão central e tampa encaixada com travas).
  - **3 modos de tampa e articulação real**: `open` (cavidade interna oca visível em LOD0–2), `closed` (com suporte superior `lid-top`) e `hinged` (articulação angular `0°–120°` em eixo X traseiro com dobradiças metálicas e fecho frontal).
  - **Empilhamento e conectores**: `stack-bottom` (`Y=0`) e `stack-top` (`Y=height`), além de `interior-bottom` e `lid-top` condicional, validados em empilhamento vertical sem penetração.
  - **9 presets oficiais (totalizando 46 presets no catálogo)** com `base-neutral` (`Modelo Base (Neutro)`) na primeira posição (`wooden-cargo`, `cardboard-parcel`, `plastic-euro`, `hinged-supply`, `fruit-market`, `cardboard-open`, `plastic-tool-tote` e `fantasy-cargo`).
  - **Novo material PBR compartilhado (`cardboard-kraft`)**: textura procedural de papelão ondulado com micro-ondulação e fibras recicladas (`src/model/assets/contract.ts`, `src/rendering/materials/procedural-textures.ts`), totalizando 16 materiais compartilhados.
  - **Suíte dedicada `tests/crate.test.ts`** e atualização de `tests/core-architecture.test.ts`, `tests/export.test.ts` e `tests/ps1-style.test.ts` (**43/43 testes aprovados**), cobrindo 3×3 variantes/tampas, empilhamento vertical, validações semânticas, 4 estilos (incluindo `retro-ps1`), LOD2 ≤ 300 triângulos (`96 tris`), 5 seeds fixas, 100 seeds property-based e round-trip GLB 2.0.

### Fixed
- **Invariante de chanfro em cantos arredondados (`src/generators/shared/panel.ts`)**: `buildExtrudedPanelMesh` agora limita `safeBevelHalfSpan` ao raio de curvatura do canto para evitar inversão de winding em tábuas estreitas sob `cartoon-cozy` e `stylized-hq`.
- **Polimento geométrico da Caixa após inspeção WebGL**: alinhamento exato das diagonais de madeira ao plano das travessas externas, reposicionamento do recorte vazado das alças plásticas abaixo do colar superior e acabamento polimérico liso para fita adesiva nas caixas de papelão.

## [0.1.5-retro-ps1] — 2026-11-30

### Added
- **Estilo visual PlayStation 1 (`retro-ps1`) promovido a implementado em todas as 3 famílias (`furniture.table`, `containers.barrel`, `furniture.chair`)**:
  - **Quantização e dithering de hardware (`src/core/color/ps1-quantize.ts`)**: módulo puro e headless com a matriz ordenada 4×4 exata do GPU PSX (`nocash PSX-SPX`) e quantização RGB555 de 15 bits (32 níveis por canal).
  - **Geometria low-poly facetada (`src/model/assets/contract.ts`, `src/generators/shared/bevel.ts`, `loft.ts`, `barrel/generate.ts`)**: chanfros zerados (`bevelMultiplier: 0.0`), segmentos reduzidos (`segmentMultiplier: 0.34`, silhuetas hexagonais/octogonais/decagonais) e redução expressiva de triângulos em relação ao `realistic-pbr`.
  - **Texturas `64×64` Nearest-Neighbor (`src/rendering/materials/procedural-textures.ts`)**: downsampling pixelado com escurecimento de frestas, sujeira sutil de fim dos anos 90, dithering 4×4 + RGB555 e `THREE.NearestFilter` sem mipmaps.
  - **Shader GLSL GTE/GPU (`src/rendering/materials/ps1-material.ts`)**: vertex snapping em espaço de tela estilo GTE, mapeamento de textura afim (sem correção de perspectiva), iluminação Gouraud por vértice, névoa de distância sincronizada ao tema e quantização RGB555 com dithering 4×4.
  - **Rasterização ~256p pixelada no viewport (`src/rendering/viewport/studio-viewport.ts`)**: escala automática para resolução interna estilo PS1 com `image-rendering: pixelated` e névoa de distância PS1, restaurando renderização HD ao trocar para estilos modernos.
  - **Suíte dedicada `tests/ps1-style.test.ts`** (37/37 testes passando) cobrindo matriz 4×4, quantização RGB555, redução de triângulos nas 3 famílias e round-trip de exportação GLB/OBJ/JSON/HTML.
- **Modelo Base (Neutro) (`base-neutral`) adicionado no topo de `Modelos prontos` de cada categoria** (`furniture.table`, `containers.barrel` e `furniture.chair`, totalizando 16 mesas, 7 barris e 14 cadeiras): presets neutros em acabamento fosco sem opcionais ativos (sem saia, travessas, ferragens, aros metálicos, braços, estofamento, inclinação ou desgaste) para começar personalizações do zero sem precisar desligar controles.

## [0.1.4-studio-ui] — 2026-11-30

### Changed
- **Redesign completo de UI/UX do estúdio (`src/ui/**`, `src/styles.css`, `src/rendering/viewport/studio-viewport.ts`, `src/rendering/adapters/mesh-adapter.ts`)**:
  - Layout focado no viewport 3D em tela cheia com controles flutuantes limpos (cartão de marca + telemetria real de malha em `tris`, `peças` e tamanho em `KB/MB`, menu flutuante de estilo/cenário, alternador de tema Dia/Noite, cápsula de câmera/zoom/grade/wireframe/overlays e dock de ações `Aleatório` + `Arquivo`).
  - Consolidação das duas barras laterais anteriores em um único painel lateral direito (`Personalização`) com 4 abas com ícone e rótulo (`Modelos`, `Geometria`, `Estrutura` e `Aparência` com acordeão de inspeção técnica), seletor de categoria/família e galeria visual 2 colunas de `Modelos prontos` com miniaturas 3D reais em PNG transparente geradas progressivamente.
  - Tema claro diurno (`Estúdio Claro`) como padrão com alternância completa para tema escuro (`Estúdio Escuro`), controles deslizantes e seletores customizados em paleta esmeralda/petróleo, e gaveta responsiva para telas móveis.

## [0.1.3-chair-archetypes] — 2026-11-30

### Added
- **Novos arquétipos estruturais e ergonômicos em `furniture.chair`**:
  - **Cadeira Gamer (`backStyle: 'gaming-bucket'`)**: encosto alto tipo concha esportiva (até 0,85 m) com abas laterais anguladas de apoio para ombros e coxas, ilhoses duplos de passagem de cinto, almofadas loftadas de lombar e pescoço, dobradiças reclináveis laterais, braços 4D mais largos e faixas esportivas nos raios da base giratória 5 pontas.
  - **Cadeira de Praia (`baseStyle: 'beach-folding'` + `backStyle: 'sling-canvas'`)**: armação dobrável em tubos de alumínio em U com sapatas antiderrapantes em `Y=0`, arco traseiro de apoio, braços planos moldados em polímero com bloco de catraca reclinável e assento/encosto em lona listrada de 5 faixas.
  - **Cadeira de Balanço (`baseStyle: 'rocking'`)**: arcos curvos em madeira/metal varridos pelo Sweep Engine com contato exato em `Y=0` no ponto central, quatro pernas engastadas nos arcos, travessas de reforço e braços de balanço estendidos.
- **4 novos presets oficiais em `furniture.chair` (total de 13 cadeiras e 34 presets no catálogo)**: `gaming-esports-pro`, `beach-striped-aluminum`, `rocking-porch-classic` e `rocking-modern-shell`.
- Domínio de `backHeightMeters` expandido para `0.20–0.85 m` e `backTiltDegrees` para `0°–35°`.

## [0.1.2-chair] — 2026-11-30

### Added
- **Novos motores geométricos compartilhados (`src/generators/shared/`)**:
  - `sweep.ts` (**Sweep Engine**): geração de polilinhas com filetes de curvatura (`buildFilletedPolyline`) e varredura tubular/retangular arredondada com frames de transporte paralelo sem torção (`buildSweepTubeMesh`).
  - `loft.ts` (**Loft Engine**): almofadas estofadas abauladas com simplificação progressiva por LOD (`buildCushionLoftMesh`) e conchas/encostos ergonômicos curvos com espessura fechada (`buildCurvedPanelLoftMesh`).
- **Novos materiais PBR compartilhados (`src/model/assets/contract.ts`, `procedural-textures.ts`, `material-library.ts`)**: `fabric-woven` (tecido trançado com sheen) e `leather-grain` (couro granulado acetinado), totalizando 15 presets compartilhados.
- **Família 3 — `furniture.chair` (`src/model/families/furniture/chair.ts`, `src/generators/furniture/chair/`)**:
  - 5 bases estruturais: `four-legs`, `sled` (tubo contínuo), `pedestal` (giratória 5 pontas com pistão/alavanca e banqueta alta com apoia-pés tubular), `monoblock-plastic` e `folding-x` (boteco dobrável).
  - 4 estilos de encosto com inclinação ergonômica (`0°–25°`): `slatted`, `solid`, `curved-shell` e `open-frame`; braços externos (`arm-left/right`) com folga garantida e estofamento independente (`none`, `fabric`, `leather`).
  - 9 presets oficiais (`dining-oak`, `office-ergo`, `school-sled`, `plastic-bar-chair`, `iron-bar-folding-chair`, `wood-boteco-folding-chair`, `bistro-cafe-chair`, `lounge-leather-armchair` e `pub-bar-stool`) — total de 30 presets no catálogo.
  - Suíte completa `tests/chair.test.ts` (33/33 testes totais) e round-trip GLB 2.0 validado em `tests/export.test.ts`.

## [0.1.1-tables] — 2026-11-30

### Added
- **Novas arquiteturas estruturais em `furniture.table` (`src/generators/furniture/table/supports.ts`)**:
  - `monoblock-plastic`: saia perimetral oca moldada (`buildHollowContourSkirtMesh`), 4 pés cônicos inclinados com colar moldado, nervuras inferiores opcionais e tampa central de guarda-sol.
  - `folding-x`: pernas dobráveis em X cruzadas (`buildStrutMesh`) com deslocamento axial limpo, pivôs centrais, trilhos inferiores, tirantes transversais, sapatas e aba metálica estampada para tampos metálicos.
  - `bistro-claw`: coluna torneada em ferro fundido com 4 garras arqueadas, sapatas niveladoras, anel decorativo e suporte ao anel apoia-pés tubular (`buildTubularRingMesh`).
  - `hairpin`: 4 pernas metálicas em V de hastes duplas soldadas com chapas de canto e ponteiras de piso.
  - Suporte ao anel apoia-pés tubular (`hasCrossbar`) também em bases `pedestal`.
- **Novos materiais PBR compartilhados (`src/model/assets/contract.ts`, `procedural-textures.ts`)**: `plastic-molded` (polipropileno moldado), `stone-marble` (mármore Carrara com veios procedurais) e `metal-chrome` (cromo polido), totalizando 13 presets compartilhados.
- **9 novos presets oficiais de mesa (total de 15 modelos em `furniture.table`)**: `plastic-bar-square`, `plastic-bar-round`, `iron-bar-folding`, `iron-bistro-high`, `iron-patio-wrought`, `wood-bar-folding`, `marble-bistro-paris`, `loft-hairpin-bar` e `retro-chrome-diner`.

### Fixed
- Ajuste de falloff radial suave no mapa de rugosidade de ferrugem (`procedural-textures.ts`) e limiar de oxidação em `generate.ts` para eliminar manchas circulares rígidas em tampos de ferro pintado e forjado.
- Compensação exata da seção transversal de hastes inclinadas em `folding-x`, `bistro-claw` e `hairpin` garantindo apoio exato em `Y=0` em todos os LODs e seeds.

## [0.1.0-phase01] — 2026-11-30

### Added
- **Fundação e Scaffold**: Vite 6, TypeScript estrito (`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`), Three.js, Tailwind CSS v4, workflow GitHub Pages (`.github/workflows/ci-pages.yml`) com `base: './'`.
- **Motores Geométricos Compartilhados (`src/generators/shared/`)**:
  - `bevel.ts` (Bevel Engine), `panel.ts` (Panel Engine para 5 contornos + postes cônicos/inclinados), `revolution.ts` (Revolution Engine para perfis radiais, bordas anulares, aros contornados e aduelas 3D), `assembly.ts` (Assembly Engine com pivô, bounds, conectores e diagnósticos geométricos) e `randomizer.ts`.
- **Núcleo Determinístico (`src/core/`)**: PRNG FNV-1a + Mulberry32 com sub-seeds isoladas por componente (`prng.ts`), matemática de malhas com descarte de triângulos degenerados (`mesh-math.ts`), validação de finitude/índices/winding/normais (`diagnostics.ts`) e registro central de comandos (`agent-api.ts`).
- **Família 1 — `furniture.table`**: 5 formatos de tampo (`rectangle`, `square`, `round`, `oval`, `rounded-rectangle`), 3 bases (`four-legs`, `pedestal`, `trestle`), perfis/inclinação/afunilamento de pernas, avental, travessa, ferragens/sapatas, validação semântica de contorno, 6 presets e LOD0–2.
- **Família 2 — `containers.barrel`**: 3 variantes (`wood`, `metal`, `fantasy`), 3 curvas radiais (`classic-sine`, `tapered-cask`, `industrial-drum`), aduelas 3D cooperadas, aros metálicos aderentes ao perfil `r(y)`, tampas (`closed`, `open` com cavidade interna real, `removable`), 6 presets e LOD0–2.
- **Estilos Artísticos e Materiais**: 3 estilos implementados (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`) e 4 marcados explicitamente como planejados; 10 presets PBR procedurais com CanvasTexture e gerenciamento de descarte na GPU.
- **API Headless & Bridge**: 23 comandos tipados em `src/agent/commands.ts` (catálogo, família, presets, receitas, validação, randomização, inspeção headless, sessão/undo/redo, viewport e exportação) e bridge stdio fino em `scripts/mcp-bridge.ts`.
- **Exportadores e Importação**: GLB 2.0 binário com validador round-trip (`asset-glb.ts`), OBJ + MTL com perdas documentadas (`asset-obj.ts`), JSON versionado com limite de 1 MiB e importação transacional (`serialize.ts`), e HTML autônomo WebGL zero-CDN com escape de strings (`asset-presentation.ts`).
- **Estúdio Web Responsivo**: Viewport 3D dominante com RoomEnvironment IBL, iluminação 3 pontos, 6 vistas de câmera + Reframe + Auto-Rotate, overlays (Grid, Wireframe, Bounds, Pivot, Sockets), 4 fundos de estúdio, miniaturas 3D reais no Catálogo, Inspetor dinâmico por schema e drawers móveis auto-recolhíveis.
- **Suíte de Testes (`tests/`)**: 28 testes em 6 suítes cobrindo gates de arquitetura/clean code, fundação/comandos/locks/undo-redo, mesa (5 seeds + 100 property seeds), barril (5 seeds + 100 property seeds) e round-trip de exportadores/bridge.

### Fixed
- Otimização de rebites da variante `fantasy-ornate` de barril usando cúpulas revolucionadas de 8 lados, reduzindo a contagem de triângulos em LOD0 de 26.444 para 6.476 (-75,5%).
- Auto-recolhimento responsivo das gavetas (Catálogo e Inspetor) ao cruzar o breakpoint `< 1024px`, com backdrop de fechamento e 0 px de overflow horizontal em 390×844.
- Organização do dock inferior de câmera e inspeção em duas linhas intencionais e alinhamento exato dos passos de sliders de mesa aos valores de presets.

### Evidências e Limitações
- `npm test`: 28/28 aprovados; `npm run typecheck` e `npm run build`: 0 erros.
- Inspeção visual em navegador WebGL real (Playwright) em desktop 1440×900 e mobile 390×844: 0 erros de console.
- Ambiente sem diretório `.git` inicializado; commit e push para GitHub Pages permanecem pendentes de execução pelo mantenedor.

## [0.0.1-docs] — 2026-11-30

### Added
- Inicialização do README e constituição AGENTS com governança documental e API headless como requisito.
- Catálogo de famílias planejadas em três níveis: visão, fichas por categoria e especificações individuais dos primeiros geradores.
- Fundação de geração modular, opções, determinismo, contratos, qualidade, arquitetura de pastas, regras obrigatórias de clean code e roadmap com critérios de saída.
