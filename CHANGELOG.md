# Changelog

Alterações relevantes entregues; roadmap mantém planos, e fichas mantêm contratos. Adotar categorias Added, Changed, Fixed, Deprecated, Removed e Security; usar versões SemVer quando houver releases.

## [0.2.18-wave6-catalog-revisit] — 2026-12-17

### Added
- **Onda 6 da revisão completa de modelagem, modularidade e presets do catálogo (4 famílias de eletrônicos e periféricos: `electronics.keyboard`, `electronics.mouse`, `electronics.smartphone` e `electronics.tablet`; 28/32 famílias concluídas; catálogo ampliado de `392 → 400` presets oficiais)**:
  - **Teclados (`electronics.keyboard`, `src/model/families/electronics/keyboard.ts`, `src/generators/electronics/keyboard/generate.ts`)**: knob rotativo CNC recartilhado com colarinho usinado no quadrante superior direito (`hasRotaryEncoder`, incompatível com `retro-ibm`), barra traseira chanfrada de peso acústico com frisos laterais (`hasWeightBar`), alas anguladas bipartidas no apoio de punhos para `ergo-split` (`±0,13 rad`), ajuste automático dos indicadores `atompunk` quando o knob está ativo, diagnóstico PT-BR (`KEYBOARD_RETRO_NO_ENCODER`) e +2 presets (`custom-75-knob-olive`, `wireless-slim-aluminum` — total `10`).
  - **Mouses (`electronics.mouse`, `src/model/families/electronics/mouse.ts`, `src/generators/electronics/mouse/generate.ts`)**: carcaça dorsal perfurada em magnésio (`hasHoneycombShell`) com nervuras contornadas à cúpula sobre núcleo interno rebaixado, base de carregamento magnética angular opcional com pinos pogo e faixa luminosa (`hasChargingDock`), nervuras táteis na roda de rolagem e anel de sensor ótico inferior em `LOD0`, diagnósticos PT-BR (`MOUSE_WIRED_NO_DOCK`, atualização de `MOUSE_RETRO_CONSTRAINTS`) e +2 presets (`ultralight-magnesium-docked`, `studio-flywheel-dock` — total `10`).
  - **Smartphones (`electronics.smartphone`, `src/model/families/electronics/smartphone.ts`, `src/generators/electronics/smartphone/generate.ts`)**: novo platô circular centralizado de câmeras (`cameraLayout: 'circular-island'` com 3 lentes e flash), caneta stylus integrada no trilho esquerdo com realocação automática dos botões de volume para a borda direita (`hasStylus`), anel magnético traseiro Qi2/MagSafe (`hasMagRing`), diagnósticos PT-BR (`SMARTPHONE_STYLUS_UNSUPPORTED`, `SMARTPHONE_MAGRING_SLAB_ONLY`) e +2 presets (`ultra-note-stylus-pro`, `minimal-flat-midnight` — total `10`).
  - **Tablets (`electronics.tablet`, `src/model/families/electronics/tablet.ts`, `src/generators/electronics/tablet/generate.ts`)**: capa magnética destacável com dobradiça, matriz de teclas de 5 fileiras (individuais no `LOD0`, tiras no `LOD1`) e trackpad frontal estendido em `Y = 0` (`hasKeyboardCover`), câmera traseira dupla em ilha + ponto de flash e grades quádruplas de som + porta USB-C em `LOD0`, diagnóstico PT-BR (`TABLET_KEYBOARD_COVER_CONSTRAINTS`) e +2 presets (`pro-keyboard-workstation`, `artist-easel-14-studio` — total `10`).
- **Reparos, catálogo, fichas e testes sincronizados**: atualizações em `src/generators/repairs/tech-repairs.ts`, `src/model/catalog.ts`, `docs/props/specs/{keyboard,mouse,smartphone,tablet}.md`, `README.md`, `ROADMAP.md` e `tests/{keyboard,mouse,smartphone,tablet,retro-futurist-style,steampunk-style}.test.ts`.

### Fixed
- **Ajustes geométricos e V2 após inspeção e revisão em Chromium WebGL**:
  - `electronics.mouse`: substituição de hastes retas em `hasHoneycombShell` por segmentos contornados à curva dorsal da malha `Loft`, garantindo aderência sem pontas salientes; sincronização dos módulos V2 (`atompunk` e `steampunk`) à transformação de inclinação/elevação do berço `hasChargingDock` e ajuste do contato dos patins PTFE sobre o dock sem vão nem penetração abaixo de `Y = 0`.
  - `electronics.tablet`: separação entre o suporte base (`baseFootD`) e o deck frontal de teclado (`keyboardFrontZ`) para alinhar friso `atompunk`, indicadores de status, manômetro/lâmpada `steampunk` e `supportSurface` quando `hasKeyboardCover` está ativo.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **251/251 aprovados (48 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) em duas rodadas com **0 erros e 0 warnings de console**, cobrindo `Custom CNC Oliva com Knob Rotativo`, `Compacto Alumínio Sem Fio`, `Gamer Magnésio Ultralight + Dock`, `Ultra Note Titânio com Stylus`, `Workstation Pro com Capa Teclado` e `Mesa Digitalizadora Estúdio 14"`.
- Escopo entregue nesta etapa conclui a **Onda 6 (28 de 32 famílias)**; Onda 7 restante cobre `electronics.router`, `electronics.game-console`, `electronics.remote-control` e `appliances.microwave`.

## [0.2.17-wave5-catalog-revisit] — 2026-12-14

### Added
- **Onda 5 da revisão completa de modelagem, modularidade e presets do catálogo (5 famílias de eletrônicos: `electronics.television`, `electronics.laptop`, `electronics.desktop-computer`, `electronics.radio` e `electronics.speaker`; 24/32 famílias concluídas; catálogo ampliado de `388 → 392` presets oficiais)**:
  - **Televisores (`electronics.television`, `src/model/families/electronics/television.ts`, `src/generators/electronics/television/generate.ts`)**: nova montagem `tripod-easel` (cavalete tripé de galeria em 3 pernas com berço VESA traseiro e sapatas alinhadas em `Y = 0`), retroiluminação ambiente traseira opcional (`hasBiasLight` com barra emissiva `tv-bias-light`), suporte a madeira em `accentMaterial` (`wood-dark`, `wood-light`) com metalicidade física corrigida, nicho lateral de portas HDMI/USB e clipes de cabo (`flat-led`), respiros laterais e alívio de cabo em CRTs, diagnóstico PT-BR (`TELEVISION_EASEL_FLAT_ONLY`) e +2 presets (`gallery-easel-oled-55`, `crt-studio-monitor-21` — total `10`).
  - **Notebooks (`electronics.laptop`, `src/model/families/electronics/laptop.ts`, `src/generators/electronics/laptop/generate.ts`)**: obturador físico de privacidade da webcam com microfones duplos na moldura superior (`hasPrivacyShutter`), retroiluminação na bandeja do teclado (`hasKeyboardBacklight` com placa emissiva `laptop-keyboard-backlight`), leitor biométrico no apoio de pulso, portas I/O laterais em `LOD0`, diagnóstico PT-BR (`LAPTOP_RETRO_NO_BACKLIGHT`) e atualização dos 10 presets oficiais.
  - **Computadores de Mesa (`electronics.desktop-computer`, `src/model/families/electronics/desktop-computer.ts`, `src/generators/electronics/desktop-computer/generate.ts`)**: montagem vertical de GPU sobre riser PCIe (`hasVerticalGpu`) com ventoinhas axiais e aletas voltadas para o vidro temperado, passa-cabos de borracha na chapa da placa-mãe, filtro magnético perfurado superior em torres modernas, entrada AC IEC C14 com chave gangorra no painel traseiro, diagnóstico PT-BR (`DESKTOP_VERTICAL_GPU_INCOMPATIBLE`) e habilitação em `gaming-rgb-showcase` e `panoramic-aio-showcase` (total `10` presets).
  - **Rádios (`electronics.radio`, `src/model/families/electronics/radio.ts`, `src/generators/electronics/radio/generate.ts`)**: banco equalizador gráfico de 5 bandas (`hasEqualizer`), visor de vidro fumê translúcido no deck K7 de boomboxes (`radio-cassette-glass`, `alphaMode: 'BLEND'`), tampa traseira do compartimento de pilhas + entrada AC (`LOD0`), articulação giratória inclinável na base da antena telescópica, diagnóstico PT-BR (`RADIO_EQUALIZER_INCOMPATIBLE`) e habilitação em `street-boombox-80s` e `shortwave-field-transceiver` (total `10` presets).
  - **Caixas de Som (`electronics.speaker`, `src/model/families/electronics/speaker.ts`, `src/generators/electronics/speaker/generate.ts`)**: seletor modular de guia de ondas/corneta do tweeter (`waveguideStyle`: `flush`, `elliptical-waveguide`, `vintage-horn` em garganta setorial contínua com plugue de fase em bala e aletas de difração), palheta de fluxo em dutos frontais e duto traseiro revolucionado em boca de sino, dissipador aletado em monitores ativos / 4 bornes bi-wire em caixas passivas, buchas frontais de fixação da tela, diagnóstico PT-BR (`SPEAKER_WAVEGUIDE_INCOMPATIBLE`) e +2 presets (`vintage-horn-oak-monitor`, `nordic-birch-bookshelf` — total `10`).
- **Reparos, catálogo, arquétipos e documentação sincronizados**: atualizações em `src/generators/repairs/tech-repairs.ts`, `src/model/catalog.ts`, `src/model/design-styles/archetypes.ts`, `docs/props/specs/{television,laptop,desktop-computer,radio,speaker}.md`, `README.md`, `ROADMAP.md` e `tests/{television,laptop,desktop-computer,radio,speaker,retro-futurist-style,steampunk-style}.test.ts`.

### Fixed
- **Ajustes de orçamento LOD1, materiais PBR e clearance após inspeção em Chromium WebGL**:
  - `electronics.television`: correção da metalicidade em acentos de madeira (`wood-dark`/`wood-light` com `metalness: 0.0`) e eliminação de coerção não-nula (`!`) nas coordenadas das pernas do cavalete `tripod-easel`.
  - `electronics.laptop`: substituição de `buildBoxPanel` (limitado a espessura mínima `2 mm`) por `buildExtrudedPanelMesh` com `0,6 mm` na bandeja `laptop-keyboard-backlight` sob teclas elevadas (`keyBaseY = baseTopY + 0.0011`), preservando o relevo individual e o destaque WASD; gotejamento de portas I/O e microfones para `LOD0` garantindo `LOD1 <= 1.800` em `cartoon-cozy`.
  - `electronics.desktop-computer`: calibração de `gpuLenZ` no modo `panoramic-cube` para manter folga visível entre a GPU vertical no riser PCIe e a coluna frontal direita de ventoinhas AIO.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **251/251 aprovados (48 suítes)**; `npm run build` / `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) em múltiplas rodadas com **0 erros e 0 warnings de console**, validando vistas frontal, lateral e traseira de `TV Galeria 55" Cavalete`, `Monitor TV CRT Estúdio 21"`, `Notebook Gamer 17"`, `PC Gamer Vidro Temperado`, `Cubo Panorâmico Watercooler AIO`, `Boombox Estéreo Anos 80`, `Transceptor Militar Ondas Curtas`, `Monitor Corneta Acústica Vintage`, `Monitor de Estúdio Branco & Preto` e `Bookshelf Nórdico Bétula & Linho`.
- Escopo entregue nesta etapa conclui a **Onda 5 (24 de 32 famílias)**; próximas ondas seguem de `electronics.keyboard` até `appliances.microwave`.

## [0.2.16-wave4-catalog-revisit] — 2026-12-13

### Added
- **Onda 4 da revisão completa de modelagem, modularidade e presets do catálogo (5 famílias de mobiliário: `furniture.nightstand`, `furniture.dresser`, `furniture.ottoman`, `furniture.counter` e `furniture.wardrobe-rack`; 19/32 famílias concluídas; catálogo ampliado de `378 → 388` presets oficiais)**:
  - **Criados-Mudos (`furniture.nightstand`, `src/model/families/furniture/nightstand.ts`, `src/generators/furniture/nightstand/generate.ts`)**: nova arquitetura `metal-frame` em tubos quadrados contínuos, estilos de frente `frontStyle` (`smooth`, `shaker-framed`, `fluted`), puxador `cup-pull`, prateleira inferior ripada (`hasLowerShelf` com superfície `lower-shelf`), tomada/USB-C no tampo (`hasPowerHub`), diagnósticos PT-BR (`NIGHTSTAND_FLOOR_TOO_LOW`, `NIGHTSTAND_METAL_FRAME_TOO_MANY_DRAWERS`, `NIGHTSTAND_LOWER_SHELF_INCOMPATIBLE`, `NIGHTSTAND_LOWER_SHELF_TOO_LOW`) e +2 presets (`industrial-metal-frame-oak`, `fluted-walnut-brass-bedside` — total `10`).
  - **Cômodas (`furniture.dresser`, `src/model/families/furniture/dresser.ts`, `src/generators/furniture/dresser/generate.ts`)**: nova arquitetura `triple-column` (3 colunas separadas por duas divisórias verticais), novas bases `bun-feet` (pés torneados por revolução) e `metal-sled` (trenós metálicos com travessa central), estilos de frente `drawerFrontStyle` (`flat`, `shaker-framed`, `fluted`), cornija superior (`hasCrownMolding`), espelho emoldurado (`hasMirror` com peça reflexiva `dresser-mirror-glass`), diagnósticos PT-BR (`DRESSER_TRIPLE_COLUMN_DRAWERS`, `DRESSER_MIRROR_TOO_TALL_DRESSER`) e +2 presets (`wide-triple-fluted-walnut`, `vanity-shaker-mirror-oak` — total `10`).
  - **Pufes (`furniture.ottoman`, `src/model/families/furniture/ottoman.ts`, `src/generators/furniture/ottoman/generate.ts`)**: nova arquitetura `bench-long` (banco alongado até `1.80 m` com reforço central), base em pedestal cruzado `cross-base`, estilos estofados `cushionStyle` (`smooth`, `channel-pleated`, `biscuit-tufted`), bandeja de servir com alças metálicas (`hasServingTray` com superfície `tray-top`), diagnósticos PT-BR (`OTTOMAN_BENCH_TOO_SHORT`, `OTTOMAN_TRAY_OPEN_LID_CONFLICT`) e +2 presets (`cocktail-tray-velvet-ottoman`, `channel-pleated-boucle-bench` — total `10`).
  - **Balcões (`furniture.counter`, `src/model/families/furniture/counter.ts`, `src/generators/furniture/counter/generate.ts`)**: nova arquitetura `waterfall-island` com laterais em pedra/madeira chanfradas até `Y = 0`, bloco traseiro de gavetas do operador (`hasDrawerBank`), protetor salivar em vidro temperado translúcido (`hasSneezeGuard` com peça `counter-sneeze-glass` em `alphaMode: 'BLEND'` e superfície `sneeze-shelf`), diagnóstico PT-BR (`COUNTER_SNEEZE_GUARD_RECEPTION_CONFLICT`) e +2 presets (`waterfall-calacatta-island`, `espresso-bar-sneeze-guard` — total `10`).
  - **Araras (`furniture.wardrobe-rack`, `src/model/families/furniture/wardrobe-rack.ts`, `src/generators/furniture/wardrobe-rack/generate.ts`)**: nova arquitetura `side-ladder-shelf` com torre lateral de 3 prateleiras (`ladder-shelf-1..3`) e vão esquerdo dedicado aos cabides, prateleira superior (`hasTopShelf` com superfície `top-shelf` e rebaixamento automático do varão), pinos laterais torneados (`hasSideHooks`), diagnósticos PT-BR (`WARDROBE_RACK_LADDER_TOO_NARROW`, `WARDROBE_RACK_TOP_SHELF_INCOMPATIBLE`) e +2 presets (`boutique-ladder-oak-shelf`, `atelier-top-shelf-brass` — total `10`).
- **Reparos, arquétipos, fichas e testes sincronizados**: atualizações em `src/generators/repairs/furniture-repairs.ts`, `src/model/design-styles/archetypes.ts`, `src/model/catalog.ts`, `docs/props/specs/{nightstand,dresser,ottoman,counter,wardrobe-rack}.md`, `README.md`, `ROADMAP.md` e `tests/{nightstand,dresser,ottoman,counter,wardrobe-rack,retro-futurist-style,steampunk-style}.test.ts`.

### Fixed
- **Ajustes de orçamento LOD1/LOD2 e geometria após inspeção em Chromium WebGL**:
  - `furniture.nightstand`, `furniture.ottoman` e `furniture.wardrobe-rack`: otimização seletiva de chanfros, filetes, botões de capitonê e colares/rodízios em `LOD1`/`LOD2` preservando integralmente o detalhamento de `LOD0` e garantindo `LOD1 <= 1.800` e `LOD2 <= 500` em todos os 4 estilos artísticos (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`, `retro-ps1`).
  - `furniture.ottoman`: substituição do debrum octogonal em pufes redondos (`isRound`) por anel de revolução circular contínuo na costura corpo/almofada (`radialSegments: 24` em `LOD0`) e contenção dos canais de `channel-pleated` dentro da borda da almofada.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **251/251 aprovados (48 suítes)**; `npm run build` / `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) em três rodadas com **0 erros de console**, cobrindo `Industrial Steel Three-Drawer`, `Triple-Column Fluted Walnut`, `Vanity Shaker Oak Dresser with Mirror`, `Round Tufted Leather Pouf`, `Channel-Pleated Bouclé Bench`, `Waterfall Calacatta Marble Island`, `Espresso Bar with Glass Sneeze Guard`, `Fluted Walnut & Marble Nightstand`, `Boutique Ladder-Shelf Garment Rack` e `Atelier Brass Rack with Overhead Shelf`.
- Escopo entregue nesta etapa conclui a **Onda 4 (19 de 32 famílias)**; próximas ondas seguem de `electronics.television` até `appliances.microwave`.

## [0.2.15-wave3-catalog-revisit] — 2026-12-13

### Added
- **Onda 3 da revisão completa de modelagem, modularidade e presets do catálogo (5 famílias: `furniture.bed`, `furniture.desk`, `lighting-decor.floor-lamp`, `furniture.stool` e `furniture.armchair`; 14/32 famílias concluídas; catálogo ampliado de `368 → 378` presets oficiais)**:
  - **Camas (`furniture.bed`, `src/model/families/furniture/bed.ts`, `src/generators/furniture/bed/generate.ts`)**: novo layout `canopy` com 4 colunas e sanca perimetral (`canopyHeightMeters`), nova cabeceira `winged-upholstered` com abas laterais estofadas chanfradas, gavetas inferiores embutidas (`hasStorageDrawers`), diagnósticos PT-BR (`BED_CANOPY_TOO_LOW`, `BED_DRAWERS_UNSUPPORTED_LAYOUT`, `BED_DRAWERS_HEIGHT_TOO_LOW`) e +2 presets (`four-poster-canopy-walnut`, `storage-winged-linen` — total `10`).
  - **Escrivaninhas (`furniture.desk`, `src/model/families/furniture/desk.ts`, `src/generators/furniture/desk/generate.ts`)**: nova arquitetura elevatória motorizada `standing-sit-stand` com colunas telescópicas em T e altura expandida (`0.66..1.18 m`), estante superior modular de 3 nichos (`hasHutch` com superfície `hutch-top`), calha traseira inferior de cabos (`hasCableTray`), diagnósticos PT-BR (`DESK_NON_STANDING_TOO_TALL`, `DESK_HUTCH_UNSUPPORTED_STYLE`, `DESK_HUTCH_TOO_NARROW`) e +2 presets (`standing-motorized-oak`, `credenza-hutch-library` — total `10`).
  - **Luminárias de Piso (`lighting-decor.floor-lamp`, `src/model/families/lighting-decor/floor-lamp.ts`, `src/generators/lighting-decor/floor-lamp/generate.ts`)**: novos arquétipos `pharmacy` (haste telescópica + braço pescador inclinado) e `tree-multi` (3 braços curvos em leque), novo seletor `baseShape` (`round`, `square-plinth`, `four-star`), diagnósticos PT-BR (`FLOOR_LAMP_PHARMACY_ARM_TOO_LONG`, `FLOOR_LAMP_TREE_SHADE_TOO_WIDE`, `FLOOR_LAMP_BASE_UNSTABLE` para `pharmacy`) e +2 presets (`pharmacy-brass-reading`, `midcentury-tree-3head` — total `10`).
  - **Banquetas (`furniture.stool`, `src/model/families/furniture/stool.ts`, `src/generators/furniture/stool/generate.ts`)**: nova arquitetura `cantilever-sled` em estrutura tubular contínua, assento anatômico `tractor`, 3 estilos de apoio de pés (`footrestStyle`: `ring`, `double-ring`, `stretchers`), diagnóstico PT-BR (`STOOL_TRACTOR_TOO_NARROW`) e +2 presets (`tractor-industrial-cast-iron`, `modern-cantilever-bar` — total `10`).
  - **Poltronas (`furniture.armchair`, `src/model/families/furniture/armchair.ts`, `src/generators/furniture/armchair/generate.ts`)**: nova silhueta `egg-pod` casulo orgânico contínuo, base `four-star-swivel` fundida em 4 pontas, puff coordenado opcional (`hasOttoman` com superfície `ottoman-top`), capitonê (`hasTufting`), vivo perimetral (`hasPiping`), diagnóstico PT-BR (`ARMCHAIR_EGG_POD_NEEDS_TALL_BACK`) e +2 presets (`eames-lounge-ottoman`, `midcentury-egg-cocoon` — total `10`).
- **Reparos, arquétipos, fichas e testes sincronizados**: atualizações em `src/generators/repairs/{furniture-repairs,tech-repairs}.ts`, `src/model/design-styles/archetypes.ts`, `src/model/catalog.ts`, `docs/props/specs/{bed,desk,floor-lamp,stool,armchair}.md`, `README.md`, `ROADMAP.md` e `tests/{bed,desk,floor-lamp,stool,armchair,retro-futurist-style,steampunk-style}.test.ts`.

### Fixed
- **Refinamentos geométricos após inspeção visual em Chromium WebGL**:
  - `lighting-decor.floor-lamp`: alinhamento do eixo da haste vertical telescópica em `pharmacy` com `Z = baseCenterZ`, eliminando deslocamento entre base, colar de trava e cotovelo do braço.
  - `furniture.armchair`: substituição de abas retas acopladas e aro metálico sobressalente em `egg-pod` por perfil curvo contínuo em `buildCurvedTubWallMesh` com abertura lateral orgânica (`wingFlareMeters`), bojo inferior estofado rente à placa giratória e ajuste fino do vivo perimetral `hasPiping`.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **251/251 aprovados (48 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) sem erros de console cobrindo os 10 novos presets da Onda 3.
- Escopo entregue nesta etapa conclui a **Onda 3 (14 de 32 famílias)**; próximas ondas seguem de `furniture.nightstand` até `appliances.microwave`.

## [0.2.14-wave2-catalog-revisit] — 2026-12-11

### Added
- **Onda 2 da revisão completa de modelagem, modularidade e presets do catálogo (5 famílias: `appliances.refrigerator`, `appliances.stove`, `electronics.monitor`, `lighting-decor.desk-lamp` e `furniture.sofa`; 9/32 famílias concluídas; catálogo ampliado de `358 → 368` presets oficiais)**:
  - **Geladeiras (`appliances.refrigerator`, `src/model/families/appliances/refrigerator.ts`, `src/generators/appliances/refrigerator/generate.ts`)**: novos layouts `bottom-freezer` e `french-door` (duas portas superiores articuladas + gavetão inferior de freezer com abertura deslizante), perfil `cornerStyle` (`modern` vs `retro-rounded`), bandejas e porta-garrafas internos nas portas (`hasDoorBins`), suporte a dispenser frontal também em `french-door`, diagnósticos PT-BR (`FRIDGE_FRENCH_DOOR_TOO_NARROW`, validação de largura de folha) e +2 presets (`french-door-inox`, `retro-smeg-cream` — total `10`).
  - **Fogões (`appliances.stove`, `src/model/families/appliances/stove.ts`, `src/generators/appliances/stove/generate.ts`)**: novo cooktop `hybrid` (gás à esquerda + indução vitrocerâmica à direita), trempes `continuous` em ferro fundido interligado além do `spider`, 3 estilos de painel traseiro (`backsplashMode`: `standard`, `island-trim`, `pro-high-shelf` com prateleira aquecedora superior), anéis cromados nos manípulos e grade dupla interna no forno, diagnósticos PT-BR (`STOVE_HYBRID_TOO_NARROW`, `STOVE_HYBRID_ODD_BURNERS`) e +2 presets (`pro-high-shelf-range`, `hybrid-gas-induction-steel` — total `10`).
  - **Monitores (`electronics.monitor`, `src/model/families/electronics/monitor.ts`, `src/generators/electronics/monitor/{screen-geometry,stand-geometry}.ts`)**: acessórios superiores montados na moldura (`topAccessory`: `webcam` clip-on e `light-bar` LED assimétrica), canaleta traseira de cabos na coluna/braço (`hasCableChannel`), diagnósticos PT-BR (`MONITOR_ACCESSORY_HOOD_CONFLICT`, `MONITOR_LIGHTBAR_CRT_UNSUPPORTED`) e +2 presets (`gaming-curved-240hz`, `creator-lightbar-studio` — total `20`).
  - **Luminárias de Mesa (`lighting-decor.desk-lamp`, `src/model/families/lighting-decor/desk-lamp.ts`, `src/generators/lighting-decor/desk-lamp/generate.ts`)**: novos arquétipos `gooseneck` (pescoço articulado corrugado em curva S) e `linear-bar` (cantilever horizontal com difusor LED), nova cúpula `pleated` (sanfona plissada) e `linear-bar`, molas de tensão externas (`hasExposedSprings` estilo Anglepoise), correntinha de acionamento (`hasPullChain`), `metal-steel` nas opções de cúpula e +2 presets (`anglepoise-studio-cream`, `modern-led-task-bar` — total `10`).
  - **Sofás (`furniture.sofa`, `src/model/families/furniture/sofa.ts`, `src/generators/furniture/sofa/{generate,frame-builders}.ts`)**: novo perfil de braço `tuxedo` (braços nivelados à altura total do encosto), divisão opcional de assento `seatStyle` (`individual` vs `bench-single` em almofada contínua única), acabamento perimetral em vivo (`hasPiping`), diagnóstico PT-BR (`SOFA_TUXEDO_UPHOLSTERED_ONLY`) e +2 presets (`tuxedo-velvet-emerald`, `midcentury-bench-boucle` — total `14`).
- **Reparos, fichas e testes sincronizados**: atualizações em `src/generators/repairs/{tech-repairs,furniture-repairs}.ts`, `src/model/catalog.ts`, `docs/props/specs/{refrigerator,stove,monitor,desk-lamp,sofa}.md`, `README.md`, `ROADMAP.md`, `tests/{refrigerator,stove,monitor,desk-lamp,sofa,retro-futurist-style,steampunk-style}.test.ts`.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **251/251 aprovados (48 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900` e `390×844`) em duas rodadas com **0 erros e 0 warnings de console**, cobrindo `French Door Inox com Dispenser`, `Fogão Gourmet Prateleira Alta`, `Monitor Criador 27" com Light Bar`, `Luminária Linear LED Arquitetônica`, `Luminária Anglepoise Molas Aparentes`, `Sofá Tuxedo Veludo Esmeralda` e `Sofá Mid-Century Assento Único Bouclé`.
- Escopo entregue nesta etapa conclui a **Onda 2 (9 de 32 famílias)**; próximas ondas seguem de `furniture.bed` até `appliances.microwave`.

## [0.2.13-wave1-catalog-revisit] — 2026-12-10

### Added
- **Onda 1 da revisão completa de modelagem, modularidade e presets do catálogo (4 famílias iniciais: `furniture.cabinet`, `street.park-bench`, `street.street-bin`, `street.street-light`; catálogo ampliado de `350 → 358` presets oficiais)**:
  - **Armários (`furniture.cabinet`, `src/model/families/furniture/cabinet.ts`, `src/generators/furniture/cabinet/generate.ts`)**: novos parâmetros modulares `doorStyle` (`shaker` rebaixado, `flat`, `glazed-vitrine` com vidros translúcidos `door-glass-N`, `louvered` veneziana ripada), `baseStyle` (`toe-kick`, `tapered-legs`, `bun-feet`, `hairpin`, `metal-frame`), `handleStyle` (`bar`, `knob`, `cup-pull`, `edge-pull`), `hasCrownMolding`, `hasMullions`, dobradiças cilíndricas em `LOD0` e +2 presets (`glazed-display-vitrine`, `louvered-media-credenza` — total `10`).
  - **Bancos de Praça (`street.park-bench`, `src/model/families/street/park-bench.ts`, `src/generators/street/park-bench/generate.ts`)**: novos parâmetros modulares `backProfile` (`straight`, `arched` com crista arqueada contínua em perfil elíptico, `contoured-lumbar` com curva lombar e borda frontal inclinada), `armStyle` (`scroll` com voluta forjada, `straight`, `loop`), `hasCenterDivider` com diagnóstico PT-BR (`BENCH_DIVIDER_TOO_NARROW`), `seatTiltDegrees` (`0–7°`), anel decorativo na lateral metálica em `LOD0`, parafusos franceses e +2 presets (`central-park-scroll`, `minimalist-contoured-plaza` — total `10`).
  - **Lixeiras Urbanas (`street.street-bin`, `src/model/families/street/street-bin.ts`, `src/generators/street/street-bin/generate.ts`)**: novos parâmetros modulares `claddingStyle` (`smooth`, `slatted-wood` com tambor metálico e rodapé escuro sob ripas verticais, `perforated`, `fluted` canelado), `hasServiceDoor` com porta frontal emoldurada, dobradiças e fechadura triangular, `hasAshtrayTop` com grelha acoplada na cobertura e +2 presets (`timber-slatted-boulevard`, `concrete-ashtray-monolith` — total `10`).
  - **Postes de Iluminação (`street.street-light`, `src/model/families/street/street-light.ts`, `src/generators/street/street-light/generate.ts`)**: nova luminária `acorn` prismática estriada com meridianos em bronze, novos parâmetros `poleProfile` (`round`, `octagonal`, `fluted` com anéis astrais), `armProfile` (`arched`, `swan-neck`, `straight`, `post-top`), `hasCrossbar` (travessa de escada com esferas torneadas), base `flanged` com 4 nervuras triangulares soldadas, porta de inspeção gaxetada, diagnóstico PT-BR (`LIGHT_POST_TOP_SINGLE_HEAD`), reparo (`src/generators/repairs/street-repairs.ts`), arquétipo V2 (`src/model/design-styles/archetypes.ts`) e +2 presets (`haussmann-swan-neck-acorn`, `highway-octagonal-cobra` — total `10`).

### Fixed
- **Refinamentos geométricos após inspeção headless e visual em Chromium WebGL**:
  - `street.park-bench`: suavização do caminho `buildMetalArmMesh` eliminando dobras de curvatura fechada (`GEOM_WINDING_MISMATCH`) e substituição da crista em degraus retos do encosto `arched` por crista oval extrudada contínua.
  - `street.street-bin`: correção de coordenadas `yBottom` e profundidade de corda em `buildServiceDoorMesh` para assentar folhas, dobradiças e fechadura rente ao corpo cilíndrico ripado com rodapé metálico em `slatted-wood`, e remoção de coerção não-nula (`!`).
  - `street.street-light`: ancoragem exata da mão francesa diagonal ao ponto amostrado do braço `swan-neck`, reposicionamento da argola decorativa no triângulo estrutural e folga vertical segura para `crossbar`.
  - `furniture.cabinet`: aumento proporcional do raio dos pés torneados `bun-feet` para sustentação visual coerente em cristaleiras altas.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **251/251 aprovados (48 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) em três rodadas com **0 erros e 0 warnings de console**, cobrindo `Cristaleira / Vitrine Envidraçada`, `Rack Credenza Ripado Mid-Century`, `Banco Central Park (3 Braços Scroll)`, `Lixeira Ripada de Alameda` e `Poste Haussmann Pescoço-de-Cisne (Acorn)`.
- Escopo entregue nesta etapa cobre a **Onda 1 (4 de 32 famílias)** do levantamento completo (restantes em Ondas 2–7 de `appliances.refrigerator` até `appliances.microwave`).

## [0.2.12-p1-console-remote-microwave] — 2026-12-10

### Added
- **3 novas famílias P1 de Eletrônicos e Eletrodomésticos sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 35 → 38 famílias em 6 categorias ativas, e de 326 → 350 presets oficiais)**:
  - **Console de Videogame (`electronics.game-console`, classe `simple`, `docs/props/specs/game-console.md`)**: 5 arquiteturas (`modern-tower` vertical sobre base circular com placas laterais flutuantes e faixa óptica frontal, `slim-horizontal` de mesa, `retro-cartridge` com fenda superior e cartucho protuberante + botões frontais e 2 portas de controle, `classic-box` com relevo em X no topo e 4 conectores frontais, `handheld-docked` console portátil encaixado em base dock frontal com tela `generic-ui` e controles laterais), ventilação opcional (`hasVents`), leitor/mídia (`hasMediaSlot`), LEDs de status, validação semântica PT-BR, reparo automático (`repairGameConsoleCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-nucleonic-deck` e `steampunk-babbage-box`).
  - **Controle Remoto (`electronics.remote-control`, classe `simple`, `docs/props/specs/remote-control.md`)**: 5 estilos (`tv-modern` ergonômico com anel D-pad e teclado numérico, `universal-pro` com mini tela `generic-ui` superior, `ac-climate` largo com visor LCD central, `vintage-clicker` anos 70 em nogueira e barra metálica superior, `minimal-stream` fino com botões essenciais), apoio opcional em base carregadora inclinada (`hasCradle`, `cradleTiltDegrees`), emissor IR/LED superior (`hasIrBlaster`), validação semântica PT-BR, reparo automático (`repairRemoteControlCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-clicker` e `steampunk-telegraph-wand`).
  - **Micro-ondas (`appliances.microwave`, classe `simple`, `docs/props/specs/microwave.md`)**: 5 arquiteturas (`countertop-handle` com puxador vertical, `push-button-latch` com botão trava inferior, `retro-dial` anos 50 com borda arredondada e dois seletores rotativos, `built-in-trim` com moldura arquitetônica de embutir, `compact-solo`), cavidade interna real com prato giratório translúcido (`hasTurntable`), porta articulada na dobradiça esquerda (`doorOpenDegrees: 0°–95°`) com janela de vidro translúcido (`alphaMode: 'BLEND'` em GLB), painel digital ou rotativo, validação semântica PT-BR, reparo automático (`repairMicrowaveCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-radarange-50s` e `steampunk-copper-heater`).
- **Integração V2, fila P1 e testes**: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), registro de geradores (`src/generators/registry.ts`), catálogo (`src/model/catalog.ts`, promovendo as 3 famílias e enfileirando `appliances.washing-machine`, `appliances.toaster` e `appliances.blender` como `planned`), rótulos PT-BR (`src/ui/catalog/catalog-panel.ts`), fichas L3 (`docs/props/specs/game-console.md`, `remote-control.md`, `microwave.md`, `README.md`) e 3 novas suítes de testes (`tests/game-console.test.ts`, `tests/remote-control.test.ts`, `tests/microwave.test.ts`).

### Fixed
- **Ajustes de aterramento e orçamento LOD2 durante validação headless**:
  - `electronics.remote-control`: limitação segura do raio da engrenagem lateral steampunk (`gearR <= padH + thickness * 0.5 - 0.001`) em controles planos garantindo `Ymin >= 0`.
  - `appliances.microwave`: elevação da base dos flanges verticais de `built-in-trim` (`flangeBotY = Math.max(0.002, cabinetBotY - 0.002)`) garantindo `Ymin >= 0` e simplificação do painel/pés em `LOD2` (`<= 500` triângulos nos 4 estilos artísticos).

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **247/247 aprovados (48 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) em duas rodadas com **0 erros e 0 warnings de console**, cobrindo `Console Cartucho Anos 90`, `Portátil Encaixado em Dock`, `Caixa de Jogos Babbage Steampunk`, `Controle Universal Pro com Base`, `Comando Telegráfico Steampunk`, `Compacto Porta Aberta com Prato`, `Forno Radarange Atompunk` e `Aquecedor de Cobre Steampunk`.

## [0.2.11-p1-smartphone-tablet-router] — 2026-12-10

### Added
- **3 novas famílias P1 de Eletrônicos sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 32 → 35 famílias em 6 categorias ativas, e de 302 → 326 presets oficiais)**:
  - **Smartphone (`electronics.smartphone`, classe `simple`, `docs/props/specs/smartphone.md`)**: 5 arquiteturas (`modern-slab`, `feature-phone` com teclado físico 3×4, D-pad e antena stubby, `flip-foldable` dobrável em concha articulado entre `45°` e `180°` com dobradiça cilíndrica e visor externo, `rugged-armor` com cantoneiras reforçadas e `slider-retro` com teclado deslizante rebaixado), 3 modos de apoio (`charging-dock` inclinado com conector USB, `kickstand`, `flat`), 4 layouts de câmera (`single-lens`, `dual-vertical`, `triple-matrix`, `visor-bar`), botões laterais, bumper opcional, 5 estados procedurais de tela, validação semântica PT-BR, reparo automático (`repairSmartphoneCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-pocket-comm` e `steampunk-brass-telegraph`).
  - **Tablet (`electronics.tablet`, classe `simple`, `docs/props/specs/tablet.md`)**: 5 arquiteturas (`pro-slim`, `e-reader` com pega lateral assimétrica e botões de página, `drawing-display` com barra de teclas expressas e dial rotativo, `rugged-field`, `vintage-slate`), 4 apoios (`folio-easel` triangular dobrado, `desk-cradle` ponderado com encosto traseiro, `kickstand`, `flat`), orientação `landscape`/`portrait`, inclinação configurável (`45°–80°`), caneta stylus magnética acoplada opcional, 5 estados procedurais de tela, validação semântica PT-BR, reparo automático (`repairTabletCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-databook` e `steampunk-cartography-slate`).
  - **Roteador Wi-Fi (`electronics.router`, classe `simple`, `docs/props/specs/router.md`)**: 5 arquiteturas (`consumer-desktop` em cunha com venezianas, `mesh-cylinder` torre cilíndrica sem antenas externas, `gaming-spider` com 6 antenas espalmadas, aletas laterais e chevron V-LED frontal, `rackmount-1u` 19" com orelhas em L, `retro-modem` torre vertical com matriz LED), 0–6 antenas articuladas com abertura angular (`0°–45°`), 2–12 portas RJ45/WAN, iluminação de status opcional, validação semântica PT-BR, reparo automático (`repairRouterCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-subspace-relay` e `steampunk-aether-transceiver`).
- **Integração V2, fila P1 e testes**: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), registro de geradores (`src/generators/registry.ts`), catálogo (`src/model/catalog.ts`, promovendo as 3 famílias e enfileirando `electronics.game-console`, `electronics.remote-control` e `appliances.microwave` como `planned`), rótulos PT-BR (`src/ui/catalog/catalog-panel.ts`), fichas L3 (`docs/props/specs/smartphone.md`, `tablet.md`, `router.md`, `README.md`) e 3 novas suítes de testes (`tests/smartphone.test.ts`, `tests/tablet.test.ts`, `tests/router.test.ts`).

### Fixed
- **Refinamentos geométricos e visuais após inspeção WebGL em Chromium (`1440×900`)**:
  - `electronics.smartphone`: substituição do fundo plano inferior de `flip-foldable` por moldura chanfrada rotacionada (`buildRoundedBezelFrame`) liberando o painel flexível inferior; preservação da altura integral do deck superior em `slider-retro` evitando inversão de quads na moldura; ajuste das cantoneiras steampunk sobre o dock sem projeção abaixo da base inclinada.
  - `electronics.tablet`: substituição do suporte vertical por encosto inclinado via `buildBoxPanel` atrás do plano traseiro da tela no modo `desk-cradle` (evitando troca de eixos do `buildStrutMesh` perto da vertical e penetração frontal); contenção das cantoneiras steampunk na moldura chanfrada da prancheta.
  - `electronics.router`: alinhamento convergente exato do V-chevron emissivo no ápice frontal de `gaming-spider` com padrão sólido limpo (`#ef4444`) e acabamento fosco no tampo, além de ancoragem das cantoneiras steampunk apenas no convés superior sem flutuação em degraus.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **232/232 aprovados (45 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) em múltiplas rodadas com **0 erros de console**, cobrindo `charging-dock`, `flip-foldable`, `folio-easel`, `desk-cradle`, `drawing-display`, `gaming-spider` e variantes `steampunk` de Smartphone, Tablet e Roteador Wi-Fi.

## [0.2.10-p1-keyboard-mouse-speaker] — 2026-12-09

### Added
- **3 novas famílias P1 de Eletrônicos e Periféricos sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 29 → 32 famílias em 6 categorias ativas, e de 278 → 302 presets oficiais)**:
  - **Teclado (`electronics.keyboard`, classe `simple`, `docs/props/specs/keyboard.md`)**: 5 arquiteturas (`tkl`, `full-size`, `compact-60`, `ergo-split` estilo Alice angulado com ponte central, `retro-ibm` com testa superior escalonada), teclas trapezoidais discretas em LOD0 (`row bars` em LOD1 e bloco único em LOD2), chassi inclinado apoiado em pés frontais/traseiros em `Y=0`, retroiluminação da placa opcional, apoio de punhos opcional e cabo espiralado aviator opcional, validação semântica PT-BR e reparo automático (`repairKeyboardCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-console-deck` e `steampunk-typewriter-deck`).
  - **Mouse (`electronics.mouse`, classe `simple`, `docs/props/specs/mouse.md`)**: 5 ergonomias em casco loftado multi-estação (`ergonomic`, `gaming-sculpted`, `ambidextrous`, `retro-beige` 3 botões clássicos, `vertical-ergo` 58° handshake), patins PTFE ancorados em `Y=0`, roda de rolagem embutida no contorno dorsal, botões laterais, iluminação DPI/traseira e modo com fio trançado ou recarga USB-C sem fio, validação semântica PT-BR e reparo automático (`repairMouseCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-pod-mouse` e `steampunk-brass-tracker`).
  - **Caixa de Som (`electronics.speaker`, classe `simple`, `docs/props/specs/speaker.md`)**: 5 formatos (`bookshelf`, `studio-monitor`, `floorstanding-tower`, `portable-cylinder`, `vintage-hi-fi` com atenuadores L-pad frontais), configurações `full-range` / `2-way` / `3-way`, transdutores com cones côncavos frontais reais, calota central e anel de suspensão, grades (`open`, `cloth-frame`, `metal-mesh`), duto bass-reflex, LED e bornes traseiros, validação semântica PT-BR e reparo automático (`repairSpeakerCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-sonic-monolith` e `steampunk-gramophone-cab`).
- **Integração V2, fila P1 e testes**: arquétipos (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), registro de geradores (`src/generators/registry.ts`), catálogo (`src/model/catalog.ts`, promovendo as 3 famílias e enfileirando `electronics.smartphone`, `electronics.tablet` e `electronics.router` como `planned`), rótulos PT-BR (`src/ui/catalog/catalog-panel.ts`), fichas L3 (`docs/props/specs/keyboard.md`, `mouse.md`, `speaker.md`, `README.md`) e 3 novas suítes de testes (`tests/keyboard.test.ts`, `tests/mouse.test.ts`, `tests/speaker.test.ts`).

### Fixed
- **Refinamentos geométricos após inspeção visual WebGL (Rodadas 1 e 2)**:
  - `electronics.mouse`: extração de amostrador exato do contorno loftado (`evaluateMouseSurfacePoint`) para encaixar roda de rolagem, divisória central, botão de DPI, teclas retrô e botões laterais exatamente sobre o dorso sem flutuação, inclusive no eixo inclinado de `vertical-ergo`.
  - `electronics.speaker`: correção da orientação normal dos cones côncavos em `buildDriverTransducer` (`invertNormals` + `capTop: false` com vértices estritamente à frente do painel frontal), adoção de normais ortogonais nítidas em gabinetes retangulares (`realistic-pbr`) eliminando reflexos especulares diagonais nas laterais, reposicionamento do manômetro steampunk sem colisão com cantoneiras e ajuste curvo dos botões na caixa portátil cilíndrica.
  - `electronics.keyboard`: contenção das asas `ergo-split` dentro das bordas da carcaça com ponte central integrada ao chassi, fechamento do painel superior no vão acima das setas em TKL/Full-Size, alinhamento do material do apoio de punhos ao chassi e recuo seguro do manômetro steampunk na borda traseira.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **217/217 aprovados (42 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) em duas rodadas com **0 erros e 0 warnings de console** cobrindo TKL, Ergo Alice, Steampunk Typewriter, Gaming Mouse, Vertical Mouse, Audiophile Tower, Steampunk Speaker e Portable Cylinder.

## [0.2.9-p1-electronics-upgrades] — 2026-12-09

### Added
- **Expansão de variedades, controles e presets em 3 famílias P1 de Eletrônicos (`272 → 278 presets oficiais` em `29` famílias ativas)**:
  - **Notebook (`electronics.laptop`, `src/model/families/electronics/laptop.ts`, `src/generators/electronics/laptop/generate.ts`)**: +2 arquiteturas (`rugged-field` blindado com amortecedores de canto, alça tubular frontal, nervuras na tampa e tampas vedadas; `convertible-2in1` conversível 360° com dobradiça dupla de embreagem e abertura até `180°`), +2 controles (`hasSpeakerGrilles` e `hasStylus` com caneta ativa acoplada na lateral), +3 validações semânticas PT-BR (`LAPTOP_RUGGED_TOO_THIN`, `LAPTOP_OVER_EXTENDED_HINGE`, `LAPTOP_RETRO_NO_STYLUS`) e +2 presets oficiais (`rugged-field-expedition`, `convertible-studio-2in1` — total `10`).
  - **Gabinete PC (`electronics.desktop-computer`, `src/model/families/electronics/desktop-computer.ts`, `src/generators/electronics/desktop-computer/generate.ts`)**: +2 formatos (`panoramic-cube` aquário dual-chamber sem coluna com vidro contínuo em L e coluna interna angulada de fans; `workstation-pro` torre com esquis tubulares inferiores, alças tubulares duplas superiores e grade colmeia CNC), novo parâmetro `coolingSystem` (`air-tower` vs `liquid-aio` com bomba circular iluminada, radiador superior com dois fans e mangueiras trançadas), +3 validações semânticas PT-BR (`DESKTOP_RETRO_NO_LIQUID_AIO`, `DESKTOP_PANORAMIC_CONSTRAINTS`, `DESKTOP_WORKSTATION_PROPORTIONS`) e +2 presets oficiais (`panoramic-aio-showcase`, `workstation-pro-rack` — total `10`).
  - **Rádio (`electronics.radio`, `src/model/families/electronics/radio.ts`, `src/generators/electronics/radio/generate.ts`)**: +2 estilos históricos (`midcentury-tabletop` sobre 4 pernas torneadas inclinadas com ponteiras de latão e moldura frontal projetada; `shortwave-receiver` receptor tático com alças frontais em U, volante de sintonia ponderado, medidores duplos e chaves alavanca), novo padrão de grade `sunburst` Art Déco radial, +2 validações semânticas PT-BR (`RADIO_MIDCENTURY_CONSTRAINTS`, `RADIO_SHORTWAVE_CONSTRAINTS`) e +2 presets oficiais (`midcentury-walnut-stereo`, `shortwave-field-transceiver` — total `10`).

### Changed
- **Refinamento geométrico, reparos V2 e documentação**:
  - `electronics.laptop`: chassi unibody afilado com recorte de abertura, mancais usinados na dobradiça, teclas WASD destacadas em `gaming`, TrackPoint + botões físicos em `retro-chunky`/`rugged-field`, grades de áudio e emblema na tampa.
  - `electronics.desktop-computer`: ventoinhas axiais com pás inclinadas (7 pás em `LOD0`, 4 em `LOD1`), interior completo com dissipadores VRM, 4 pentes RAM iluminados, blindagem M.2, GPU multi-partes, cabos trançados curvos com roteamento monotônico seguro para `mini-itx` e espelho traseiro com fendas PCIe.
  - `electronics.radio`: arco ogival contínuo extrudado em `vintage-cathedral`, cones cônicos revolucionados com domo central, deck cassete em `boombox` com carretéis raiados, medidor VU e 5 teclas de transporte escalonadas.
  - Atualização sincronizada de reparos (`src/generators/repairs/tech-repairs.ts`), arquétipos V2 (`src/model/design-styles/archetypes.ts`), fichas L3 (`docs/props/specs/laptop.md`, `desktop-computer.md`, `radio.md`), `ROADMAP.md`, `README.md` e suítes de testes (`tests/laptop.test.ts`, `desktop-computer.test.ts`, `radio.test.ts`, `retro-futurist-style.test.ts`, `steampunk-style.test.ts`).

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **202/202 aprovados (39 suítes)**; `compile_applet` / `lint_applet`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, `1440×900`) confirmando renderização sem erros/warnings de console para `rugged-field-expedition`, `panoramic-aio-showcase`, `workstation-pro-rack` e `midcentury-walnut-stereo`.

## [0.2.8-p1-laptop-pc-radio] — 2026-12-07

### Added
- **3 novas famílias P1 de Eletrônicos sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 26 → 29 famílias em 6 categorias ativas, e de 248 → 272 presets oficiais)**:
  - **Notebook (`electronics.laptop`, classe `simple`, `docs/props/specs/laptop.md`)**: 3 arquiteturas (`ultrabook` 16:10 fino, `gaming` 16:10 com aletas de exaustão traseira, `retro-chunky` 4:3 com trava e baia lateral), diagonais `11"–18"`, tampa articulada em torno do barril da dobradiça (`lidAngleDegrees: 0°–145°`), teclado `compact` / `full-numpad` (teclas discretas em LOD0, fileiras em LOD1), touchpad, portas I/O laterais, 5 estados procedurais de tela, validação semântica PT-BR e reparo automático (`repairLaptopCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-book` e `steampunk-brass-ledger`).
  - **Gabinete PC (`electronics.desktop-computer`, classe `medium`, `docs/props/specs/desktop-computer.md`)**: 3 arquiteturas (`mid-tower` ATX, `mini-itx` SFF, `retro-horizontal` horizontal anos 90), 3 painéis frontais (`mesh`, `slatted`, `solid-vented`), câmara interna visível em `-X` atrás de vidro temperado translúcido (`alphaMode: 'BLEND'` em GLB) com shroud PSU, placa-mãe, cooler torre, GPU e 0–3 ventoinhas frontais com LEDs opcionais, baia óptica/disquete opcional, validação semântica PT-BR e reparo automático (`repairDesktopComputerCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-mainframe-tower` e `steampunk-analytical-tower`).
  - **Rádio (`electronics.radio`, classe `simple`, `docs/props/specs/radio.md`)**: 3 arquiteturas (`vintage-cathedral` com plinto e cúpula arqueada contida acima de `Y=0`, `transistor-portable` compacto, `boombox` estéreo com deck cassete e teclas), 1–2 alto-falantes com aro/cone recuado e 3 grades (`slatted`, `perforated`, `cloth-frame`), visor de dial iluminado, knobs torneados, alça tubular e antena telescópica opcionais, validação semântica PT-BR e reparo automático (`repairRadioCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-transistor-60s` e `steampunk-aether-receiver`).
- **Integração V2 e fila P1 atualizada**: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), registro de geradores (`src/generators/registry.ts`), catálogo (`src/model/catalog.ts`, promovendo as 3 famílias e enfileirando `electronics.keyboard`, `electronics.mouse` e `electronics.speaker` como `planned`), rótulos PT-BR (`src/ui/catalog/catalog-panel.ts`), fichas L3 (`docs/props/specs/laptop.md`, `desktop-computer.md`, `radio.md`, `README.md`) e 3 novas suítes de testes (`tests/laptop.test.ts`, `tests/desktop-computer.test.ts`, `tests/radio.test.ts`).

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **202/202 aprovados (39 suítes)**; `npm run build` / `lint_applet`: **0 erros**.
- Inspeção visual WebGL em navegador não executada nesta entrega; geometria, bounds (`Ymin = 0`), winding, orçamentos de triângulos LOD0–2, trocas `neutral`/`atompunk`/`steampunk` e exportação binária GLB 2.0 validados headless em todas as 39 suítes.

## [0.2.7-p1-counter-rack-tv] — 2026-12-07

### Added
- **3 novas famílias P1 completas sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 23 → 26 famílias em 6 categorias ativas, e de 224 → 248 presets oficiais)**:
  - **Balcão (`furniture.counter`, classe `medium`, `docs/props/specs/counter.md`)**: 4 arquiteturas (`kitchen`, `bar`, `reception`, `l-corner`), 4 painéis frontais (`paneled`, `slatted`, `fluted`, `smooth`), rodapé recuado ancorado em `Y=0`, nichos abertos traseiros com prateleiras internas, balanço de tampo com consoles e apoia-pés tubular no modo `bar`, conectores `snap-left`/`snap-right`, validação semântica PT-BR e reparo automático (`repairCounterCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-diner-counter` e `steampunk-apothecary-counter`).
  - **Arara (`furniture.wardrobe-rack`, classe `simple`, `docs/props/specs/wardrobe-rack.md`)**: 4 arquiteturas (`single-rail`, `double-rail`, `a-frame`, `boutique-arch`), 3 bases (`casters` com rodízios em `Y=0`, `glides`, `shelf-plinth`), prateleira inferior opcional, 0–6 cabides determinísticos com gancho e barra transversal (omitidos em LOD2), validação semântica PT-BR e reparo automático (`repairWardrobeRackCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-space-valet` e `steampunk-brass-valet`).
  - **Televisor (`electronics.television`, classe `medium`, `docs/props/specs/television.md`)**: 4 arquiteturas (`flat-led` 16:9, `crt-box` 4:3 com tubo convexo reutilizando primitiva compartilhada de `monitor/screen-geometry.ts` e funil traseiro escalonado, `vintage-console` em madeira com painel de alto-falantes e seletores rotativos, `retro-space` cápsula ovalada), 4 suportes (`feet`, `pedestal` com trompete Space-Age, `console-legs` torneadas, `wall-mount` com placa VESA em `Y=0`), antena V telescópica e soundbar frontal opcionais, 5 estados procedurais de tela, validação semântica PT-BR e reparo automático (`repairTelevisionCandidate`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-telly` e `steampunk-aetheric-viewer`).
- **Integração V2 e fila P1 atualizada**: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), registro de geradores (`src/generators/registry.ts`), catálogo (`src/model/catalog.ts`, enfileirando `electronics.laptop`, `electronics.desktop-computer` e `electronics.radio` como `planned`), rótulos PT-BR (`src/ui/catalog/catalog-panel.ts`), fichas L3 (`docs/props/specs/counter.md`, `wardrobe-rack.md`, `television.md`, `README.md`) e 3 novas suítes de testes (`tests/counter.test.ts`, `tests/wardrobe-rack.test.ts`, `tests/television.test.ts`).

### Changed
- **Refinamento estrutural e silhueta de Balcão, Arara e Televisor**:
  - **Balcão (`src/generators/furniture/counter/generate.ts`)**: molduras arquitetônicas de rodapé/friso e pilastras entre módulos, painéis `paneled` com almofada em ressalto, `fluted` com colunatas cilíndricas reais, `l-corner` com retorno oco de prateleiras abertas e fechamento em ambos os flancos, mísulas de suporte sob balanços (`>= 0.08 m`), apoia-pés tubular em U com joelhos e flanges torneados no piso/parede, além de ferragens rebitadas e tubulação V2.
  - **Arara (`src/generators/furniture/wardrobe-rack/generate.ts`)**: rodízios completos com garfo duplo, pino de eixo e colar giratório em `Y=0`, luvas e colares usinados em conexões de tubos e ponteiras torneadas nas extremidades das barras, prateleira inferior ripada emoldurada, borda elevada no plinto e cabides anatômicos com arco curvo de ombro, bloco cervical e virola de latão distribuídos entre os dois níveis em `double-rail`.
  - **Televisor (`src/generators/electronics/television/generate.ts`)**: reaproveitamento de `buildLoftedCrtShell` (`src/generators/electronics/monitor/screen-geometry.ts`) para cascos CRT contínuos em `crt-box` e cápsula Space-Age `retro-space`, credenza `vintage-console` com coroa/saia em balanço, ilhargas laterais, grade acústica emoldurada e seletores escalonados, antena telescópica com laço UHF e pontas esféricas, soundbar com suportes ao chassi, suporte articulado de parede VESA e válvula Edison com gaiola/cantoneiras rebitadas no modo `steampunk`.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **187/187 aprovados (36 suítes)**; `npm run build` / `lint_applet`: **0 erros**.
- Inspeção visual WebGL em navegador não executada nesta entrega; geometria, bounds (`Ymin = 0`), winding, orçamentos de triângulos LOD0–2 e exportação binária GLB 2.0 validados headless em todas as 36 suítes.

## [0.2.6-p1-ottoman] — 2026-12-07

### Added
- **Pufe (`furniture.ottoman`, classe `simple`, `docs/props/specs/ottoman.md`) — 23ª família implementada (catálogo de 22 → 23 famílias em 6 categorias ativas, e de 216 → 224 presets oficiais)**:
  - 3 arquiteturas (`cube` com base sólida, `round` em tambor de revolução, `storage-chest` com paredes ocas e tampa estofada articulada na dobradiça traseira com `lidOpenDegrees: 0..100`), 4 estilos de pé (`tapered-wood`, `bun-feet` torneados, `metal-sled`, `plinth` recuado), almofada loftada com coroa, capitonê de botões opcional, debrum de costura opcional.
  - Conectores (`floor-mount`, `seat-mount`), suportes (`bottom`, `top`), sockets internos V2 (`seam-perimeter`, `side-flank`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-pouf` e `steampunk-victorian-footstool`).
  - Validação semântica didática em PT-BR (`OTTOMAN_ROUND_DEPTH_MISMATCH`, `OTTOMAN_CHEST_TOO_SMALL`, `OTTOMAN_BODY_TOO_SHALLOW`) com `path`/`relatedPaths`/`hint` e reparo automático na randomização.
  - Integração V2 completa: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), reparador dedicado (`src/generators/repairs/furniture-repairs.ts`), registro de geradores (`src/generators/registry.ts`), catálogo (`src/model/catalog.ts`), presets (`src/model/presets.ts`), rótulo PT-BR (`src/ui/catalog/catalog-panel.ts`), ficha L3 e nova suíte `tests/ottoman.test.ts`.
- **Fila P1 atualizada**: `electronics.television` enfileirada no catálogo como `planned` (junto de `furniture.counter` e `furniture.wardrobe-rack`) para manter a fila de próximas famílias visível.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **172/172 aprovados (33 suítes)**; `npm run build`: **0 erros**.
- Contagem de triângulos medida em LOD0 nos 5 presets amostrados via exportação HTML headless (`base-neutral` 672, `round-tufted-leather` 1208, `storage-chest-linen` 816, `atompunk-orbital-pouf` 1808, `steampunk-victorian-footstool` 1796; orçamento `simple` `<= 4.000`); LOD1 `<= 1.800` e LOD2 `<= 500` validados por teste.
- Inspeção visual WebGL em navegador não executada nesta entrega (preview HTML headless gerado e conferido por métricas/bounds); sem erros de console coletados em sessão gráfica.

## [0.2.5-p1-dresser] — 2026-12-06

### Added
- **Cômoda (`furniture.dresser`, classe `medium`, `docs/props/specs/dresser.md`) — 22ª família implementada (catálogo de 21 → 22 famílias em 6 categorias ativas, e de 208 → 216 presets oficiais)**:
  - 3 arquiteturas de gaveteiro (`single-column` com gavetas de largura total, `double-column` com duas colunas separadas por divisória central, `split-top` com fileira superior bipartida), 2 bases (`tapered-legs` com avental estrutural, `recessed-plinth` recuado), 3–8 gavetas deslizantes com caixa interna oca articulada na gaveta superior direita (`drawerOpenRatio: 0..0.70`), 3 estilos de puxador (`bar`, `knob`, `recessed`) e tampo chanfrado com balanço.
  - Conectores (`floor-mount`, `tabletop-mount`), suportes (`bottom`, `top`), sockets internos V2 (`top-perimeter`, `side-flank`) e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-dresser` e `steampunk-victorian-chest`).
  - Validação semântica didática em PT-BR (`DRESSER_DOUBLE_COLUMN_ODD_DRAWERS`, `DRESSER_SPLIT_TOP_TOO_FEW`, `DRESSER_PLINTH_TOO_TALL`, `DRESSER_DRAWERS_TOO_CRAMPED`, `DRESSER_COLUMN_TOO_NARROW`) com reparo automático na randomização.
  - Integração V2 completa: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), reparador dedicado (`src/generators/repairs/furniture-repairs.ts`), registro de geradores (`src/generators/registry.ts`), catálogo (`src/model/catalog.ts`), presets (`src/model/presets.ts`), rótulo PT-BR (`src/ui/catalog/catalog-panel.ts`), ficha L3 e nova suíte `tests/dresser.test.ts`.
- **Fila P1 atualizada**: `furniture.wardrobe-rack` (Arara, já descrita em `docs/props/categories/furniture.md`) enfileirada no catálogo como `planned`, mantendo a fila de próximas famílias visível ao lado de `furniture.ottoman` e `furniture.counter`.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **167/167 aprovados (32 suítes)**; `npm run build`: **0 erros**.
- Inspeção visual em Chromium WebGL dos presets `base-neutral`, `modern-double-oak`, `farmhouse-split-top`, `atompunk-orbital-dresser` e `steampunk-victorian-chest` via HTML autônomo exportado (`asset.export` formato `html`): silhueta, colunas, divisórias, gaveta articulada e componentes V2 conferidos; **0 erros e 0 warnings de console**. A inspeção cobriu o visualizador autônomo exportado, não a UI do estúdio.
- Contagem de triângulos medida em LOD0: 1.184–2.624 por preset (orçamento `medium` `<= 12.000`); LOD1 `<= 5.000` e LOD2 `<= 1.500` validados por teste.

## [0.2.4-p1-props-wave3-and-lamp-bed-fixes] — 2026-12-04

### Added
- **3 novas famílias P1 completas sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 18 → 21 famílias em 6 categorias ativas, e de 184 → 208 presets oficiais)**:
  - **Banqueta (`furniture.stool`, classe `simple`, `docs/props/specs/stool.md`)**: 4 arquiteturas (`four-legs`, `three-legs`, `pedestal-swivel`, `drafting-screw` com fuso roscado central e cubo fundido), 4 perfis de assento (`round`, `square`, `saddle` em sela côncava ergonômica, `cushioned-drum` com friso metálico inferior), anel/travessas de apoio de pés ancorados sem flutuação, encosto lombar baixo opcional, conectores (`floor-mount`, `seat-mount`), suportes (`bottom`, `seat-top`), sockets internos V2 e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-barstool` e `steampunk-workshop-screw`).
  - **Poltrona (`furniture.armchair`, classe `medium`, `docs/props/specs/armchair.md`)**: 4 silhuetas (`club`, `wingback` com abas laterais esculpidas, `midcentury-shell` em concha de compensado moldado, `modern-tub` em ferradura contínua com coroa estofada), 4 bases (`tapered-wood`, `metal-sled`, `swivel-pedestal`, `bun-feet`), 4 perfis de braço (`track`, `rolled`, `sloped`, `wood-frame`), almofada lombar opcional, conectores (`floor-mount`, `seat-mount`), suportes (`bottom`, `seat-top`), sockets internos V2 e 8 presets oficiais (incluindo `base-neutral`, `atompunk-pod-lounge` e `steampunk-victorian-club`).
  - **Criado-Mudo (`furniture.nightstand`, classe `simple`, `docs/props/specs/nightstand.md`)**: 4 arquiteturas (`classic-legs`, `cubby-drawer` com nicho aberto superior, `plinth-modern`, `wall-floating` com trilho traseiro French-cleat), 1–3 gavetas deslizantes com caixa interna oca articulada (`drawerOpenRatio: 0..0.70`), 3 estilos de puxador (`knob`, `bar`, `recessed`), guarda-objetos traseiro elevado opcional (`hasBacksplashLip`), conectores (`floor-mount`/`wall-mount`, `tabletop-mount`), suportes (`bottom`, `top`, `cubby-shelf`), sockets internos V2 e 8 presets oficiais (incluindo `base-neutral`, `atompunk-capsule-bedside` e `steampunk-apothecary-bedside`).
- **Integração V2 completa e fila P1 atualizada**: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes (`src/model/design-styles/registry.ts`), reparadores dedicados (`src/generators/repairs/furniture-repairs.ts`), catálogo (`src/model/catalog.ts`, enfileirando `furniture.dresser`, `furniture.ottoman` e `furniture.counter` como `planned`), rótulos PT-BR (`src/ui/catalog/catalog-panel.ts`), fichas L3 (`docs/props/specs/stool.md`, `armchair.md`, `nightstand.md`, `README.md`) e 3 novas suítes de testes (`tests/stool.test.ts`, `tests/armchair.test.ts`, `tests/nightstand.test.ts`).

- **Inclinação configurável das articulações de luminárias (`lighting-decor.desk-lamp` e `lighting-decor.floor-lamp`)**: adicionado controle `upperArmAngleDegrees` (`-25°..75°`, *Upper Joint Tilt*) e expandido `armAngleDegrees` (`-20°..45°`, *Lower Joint Tilt*) e `headTiltDegrees` (*Head Joint Tilt*) para os estilos `articulated-architect` e `banker`, além de `headTiltDegrees` (`-35°..45°`) na articulação da cúpula pendente em luminárias de piso `arc`.

### Fixed
- **Acabamento estrutural do beliche (`src/generators/furniture/bed/generate.ts`)**: reconstrução dos montantes verticais, travessas superiores contínuas e ancoragem rígida da escada lateral sem barras ou vigas flutuantes em `single-dorm-bunk`.
- **Luminárias de mesa e de piso sem elementos flutuantes, sobreposições ou perfurações (`src/generators/shared/lamp-hardware.ts`, `src/generators/lighting-decor/desk-lamp/generate.ts`, `floor-lamp/generate.ts`, `src/model/families/lighting-decor/desk-lamp.ts`, `src/generators/repairs/tech-repairs.ts`)**:
  - Cúpula `banker-trough` em estilos eretos (`classic-shade`, `mushroom-dome`) agora recebe berço em U completo (travessa inferior, hastes laterais verticais e pinos coaxiais nos pivôs laterais), com pivôs centrados em `Y = 0` para manter travamento exato sob qualquer `headTiltDegrees`.
  - Cinemática `banker` reconstruída para alimentar o cubo traseiro do jugo em U por trás sem cruzar ou perfurar a calha; `clamp` centraliza haste no bloco superior, acomoda interruptor e parafuso de aperto simetricamente na aba frontal e dimensiona a largura quando há manômetro Steampunk ou luzes Atompunk.
  - Validação semântica didática em PT-BR bloqueando combinações sem espaço físico na base (`DESK_LAMP_CLAMP_INCOMPATIBLE_STYLE` proibindo `clamp` em `classic-shade`/`mushroom-dome`, e `DESK_LAMP_BASE_TOO_NARROW` exigindo raio mínimo compatível), acompanhada de reparo automático na randomização.
  - Engrenagem lateral Steampunk em luminárias de piso `arc` ancorada exatamente sobre a curva Bézier com pino axial e manômetro apoiado no topo da base de mármore.
- **Orientação CCW e encaixe de poltronas pós-inspeção WebGL (Round 1 → Round 2, `src/generators/furniture/armchair/generate.ts`)**: corrigida a orientação das faces externas/internas em `buildCurvedTubWallMesh` (com seção de 5 vértices e coroa estofada arredondada sobre deck oval) e `buildWingbackCheekMesh` (abas alinhadas ao ângulo de reclinação do encosto e apoiadas nos braços), além da simetria dos rolos em braços `rolled`.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **162/162 aprovados (31 suítes)**; `npm run build` e `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, 1440×900) validando correções em `furniture.bed`, `lighting-decor.desk-lamp` (`mushroom-dome` + `banker-trough`, `classic-shade` + `banker-trough` + erro didático de `clamp`, `banker` + `clamp` + `steampunk` e `articulated-architect` + `clamp` com inclinações personalizadas), `lighting-decor.floor-lamp` e os novos props da Onda 3 (`furniture.stool`, `furniture.armchair`, `furniture.nightstand`): **0 erros de console e 0 warnings**.

## [0.2.3-p1-props-wave2] — 2026-12-03

### Added
- **3 novas famílias P1 completas sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 15 → 18 famílias em 6 categorias ativas, e de 160 → 184 presets oficiais)**:
  - **Cama (`furniture.bed`, classe `complex`, `docs/props/specs/bed.md`)**: 4 arquiteturas (`single`, `double`, `platform` com moldura perimetral estendida e `bunk` de dois andares com grades de proteção e escada lateral ancorada em `Y=0`), 5 estilos de cabeceira (`panel`, `slatted`, `upholstered` com botões capitonê, `iron-bars`, `none`), peseira opcional, colchão loftado (`buildCushionLoftMesh`), edredom dobrado contínuo com dobra superior, 1–4 travesseiros reclinados, suportes (`mattress-top`, `upper-mattress-top`), conectores (`floor-anchor`, `wall-back`), sockets internos V2 e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-sleeper` e `steampunk-brass-berth`).
  - **Escrivaninha (`furniture.desk`, classe `medium`, `docs/props/specs/desk.md`)**: 6 arquiteturas (`standard`, `pedestal-right`, `pedestal-left`, `double-pedestal`, `trestle` em cavalete A e `l-shaped` com ala lateral não sobreposta), gaveteiros ocos com 2–4 gavetas, gaveta superior articulada (`drawerOpenRatio: 0..0.75`) revelando caixa interna real, puxadores metálicos, painel traseiro de modéstia, passa-cabos circulares, suporte elevado para monitor (`riser-top`), conectores (`floor-anchor`, `wall-back`, `cable-pass`), sockets internos V2 e 8 presets oficiais (incluindo `base-neutral`, `atompunk-command-desk` e `steampunk-drafting-desk`).
  - **Luminária de Piso (`lighting-decor.floor-lamp`, classe `simple`, `docs/props/specs/floor-lamp.md`)**: 4 arquétipos (`arc` em curva Bézier cúbica com base contrapeso, `column`, `tripod` com 3 pernas a 120° ancoradas em `Y=0` e `torchiere` uplighter), 4 perfis de cúpula oca (`dome`, `drum`, `cone`, `uplight-bowl`), iluminação emissiva configurável (`isLit`, `emissiveStrength`, `glowColor` preservados em GLB e MTL `Ke`), tubo Edison enjaulado em Steampunk, conectores (`floor-anchor`, `light-origin`), sockets internos V2 e 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-arc` e `steampunk-edison-standing`).
- **Integração V2 completa e fila P1 atualizada**: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes reutilizáveis (`src/model/design-styles/registry.ts`), reparadores dedicados (`src/generators/repairs/furniture-repairs.ts`, `tech-repairs.ts`), catálogo (`src/model/catalog.ts`, enfileirando `furniture.stool`, `furniture.armchair` e `furniture.nightstand` como `planned`), rótulos PT-BR (`src/ui/catalog/catalog-panel.ts`), fichas L3 (`docs/props/specs/README.md`) e 3 novas suítes de testes (`tests/bed.test.ts`, `tests/desk.test.ts`, `tests/floor-lamp.test.ts`).

### Fixed
- **Paredes ocas de cúpula sem inversão de normais (`src/generators/lighting-decor/floor-lamp/generate.ts`)**: refatoradas as cúpulas `uplight-bowl`, `cone`, `drum` e `dome` para separar casca externa, casca interna (`invertNormals: true`) e bordas anulares nítidas (`buildAnnularRimMesh`), eliminando `GEOM_WINDING_MISMATCH` e abrindo o interior do domo hemisférico para exibir o bulbo emissivo.
- **Polimento visual pós-inspeção WebGL (Round 1 → Round 2, `src/generators/furniture/bed/generate.ts`)**: fechamento contínuo dos cantos frontais do edredom dobrado sem fresta branca sobre o colchão e adição de montante vertical terminal ancorando o guarda-corpo superior do beliche ao lado da escada sem barras flutuantes.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **147/147 aprovados (28 suítes)**; `npm run build` e `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, 1440×900) em 2 rodadas validando `furniture.bed` (`modern-queen-oak`, `single-dorm-bunk`), `furniture.desk` (`executive-double-pedestal`) e `lighting-decor.floor-lamp` (`modern-arc-marble`, `steampunk-edison-standing`): **0 erros de console e 0 warnings**.

## [0.2.2-sofa-archetypes-and-fixes] — 2026-12-03

### Added
- **Novas arquiteturas estruturais de Sofá (`furniture.sofa`, 8 → 12 presets oficiais; catálogo total 156 → 160 presets)**:
  - **Clássico Chesterfield (`frameStyle: 'chesterfield'`, preset `chesterfield-leather`)**: encosto e braços enrolados contínuos na mesma altura com rolagem lateral projetada, capitonê profundo em 3 fileiras alternadas no encosto + fileira frontal no avental, tachas de latão acompanhando a voluta dos braços e o friso inferior, almofadas boleadas em couro caramelo e pés torneados.
  - **Madeira Torneada (`frameStyle: 'wood-frame'`, preset `classic-wood-turned`)**: estrutura aparente em madeira maciça com 4 montantes torneados contínuos do piso aos braços vazados planos, travessas laterais, encosto ripado e almofadas soltas com botão central.
  - **Futon Madeira Ripada (`frameStyle: 'wood-slatted'`, preset `slatted-wood-futon`)**: saia frontal e painéis laterais fechados com ombro superior curvo em ripas verticais de madeira natural, pés cônicos, colchão futon contínuo capitonado, encosto reclinado e rolos cilíndricos laterais.
  - **Bambu Natural (`frameStyle: 'bamboo'`, presets `bamboo-lounge-cushioned` e `bamboo-artisan-bare`)**: colmos cilíndricos segmentados com nós em relevo, amarrações de junco escuro nas juntas (`hardwareMaterial: 'wood-dark'`), galeria de balaústres verticais e modo artesanal nu (`hasCushions: false`) com assento ergonômico ripado e travessas diagonais.
  - Novos parâmetros declarativos `frameStyle`, `hasCushions` e `hasThrowPillows`, arquétipos correspondentes no registro V2 e normalização no reparador de mobília.

### Fixed
- **Sobreposição de almofadas de canto no encosto (`src/generators/furniture/sofa/generate.ts`, `frame-builders.ts`)**: almofadas decorativas de canto agora calculam exatamente a face frontal projetada do encosto inclinado e se apoiam sobre o topo da almofada do assento, estritamente à frente do encosto e dentro dos braços (inclusive na parede de retorno em `sectional-l`).
- **Flicker / Z-fighting em braços, deck e trilhos (`src/generators/furniture/sofa/generate.ts`, `frame-builders.ts`)**: eliminadas todas as faces coplanares entre `sofa-deck`, `sofa-base`, `sofa-back-frame` e `sofa-armrests` (incluindo substituição das 3 caixas empilhadas de `armStyle: 'sloped'` por um único prisma contínuo chanfrado `buildSlopedArmPrismMesh`, corrigindo integralmente o flicker em `atompunk-orbital-sofa`).
- **Inversão de cantos em almofadas largas (`src/generators/shared/loft.ts`)**: limitado `sideInset` em `buildCushionLoftMesh` a `0.85 * effectiveCornerR` para impedir inversão de faces em colchões contínuos largos.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **132/132 aprovados (25 suítes)**; `npm run build` e `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, 1440×900) verificando `modern-three-seater`, `sectional-corner-studio`, `atompunk-orbital-sofa`, `chesterfield-leather`, `classic-wood-turned`, `slatted-wood-futon`, `bamboo-lounge-cushioned` e `bamboo-artisan-bare`: **0 erros de console e 0 warnings**.

## [0.2.1-p1-props-wave1] — 2026-12-03

### Added
- **3 novas famílias P1 completas sobre a Arquitetura Ortogonal V2 (catálogo ampliado de 12 → 15 famílias em 6 categorias ativas, e de 132 → 156 presets oficiais)**:
  - **Sofá (`furniture.sofa`, classe `complex`, `docs/props/specs/sofa.md`)**: 4 layouts (`standard`, `chaise-left`, `chaise-right`, `sectional-l`), 2–4 lugares, 4 estilos de braço (`track`, `rolled`, `sloped`, `armless`), 3 estilos de encosto (`loose-cushions`, `tight-tufted`, `channel-ribbed`), 4 bases (`tapered-wood`, `metal-sled`, `plinth`, `bun-feet`), 8 presets oficiais (incluindo `base-neutral`, `atompunk-orbital-sofa` e `steampunk-victorian-sofa`), suportes (`seat`, `chaise`, `arm-left`, `arm-right`), conectores (`floor-anchor`, `wall-back`) e validação semântica didática em português.
  - **Luminária de Mesa (`lighting-decor.desk-lamp`, classe `simple`, `docs/props/specs/desk-lamp.md`)**: ativa a categoria `lighting-decor`; 4 arquétipos (`articulated-architect`, `classic-shade`, `mushroom-dome`, `banker`), 4 perfis de cúpula (`cone`, `cylinder`, `dome`, `banker-trough`), 3 bases (`round`, `weighted-square`, `clamp`), iluminação emissiva configurável (exportada em GLB e MTL `Ke`), 8 presets oficiais (incluindo `base-neutral`, `atompunk-cosmos-lamp` e `steampunk-edison-lamp`), conectores `desk-mount`/`light-origin` e validação semântica de equilíbrio.
  - **Fogão (`appliances.stove`, classe `medium`, `docs/props/specs/stove.md`)**: 3 tipos de mesa (`gas`, `electric-coil`, `induction`), 4–6 bocas, cavidade interna real do forno com grade metálica, porta inferior articulada (`0°–85°`) com visor de vidro translúcido (`BLEND` em GLB), gaveta inferior e espelho traseiro opcionais, 8 presets oficiais (incluindo `base-neutral`, `atompunk-galley-range` e `steampunk-iron-hearth`), suportes `cooktop`/`oven-rack` e conectores `floor-anchor`/`wall-back`/`range-hood-alignment`.
- **Integração V2 completa**: arquétipos estruturais (`src/model/design-styles/archetypes.ts`), matriz de compatibilidade e componentes reutilizáveis (`src/model/design-styles/registry.ts`), reparadores dedicados (`src/generators/repairs/furniture-repairs.ts`, `tech-repairs.ts`), catálogo (`src/model/catalog.ts`, enfileirando `furniture.bed`, `furniture.desk` e `lighting-decor.floor-lamp` como `planned`) e 3 novas suítes de testes (`tests/sofa.test.ts`, `tests/desk-lamp.test.ts`, `tests/stove.test.ts`).

### Fixed
- **Alinhamento da chaise em sofás (`src/generators/furniture/sofa/generate.ts`)**: ajustada a largura do deck e dos trilhos `metal-sled` em `chaise-left` e `chaise-right` para alinhar rente à almofada da chaise sem borda vazia lateral, preservando a extensão completa apenas para a parede de retorno em `sectional-l`.
- **Otimização LOD1/LOD2 e tubulação Steampunk do fogão (`src/generators/appliances/stove/generate.ts`)**: curva planar em C na tubulação de cobre Steampunk eliminando faces invertidas e simplificação geométrica progressiva mantendo 6 bocas dentro dos tetos `LOD0 <= 12.000`, `LOD1 <= 5.000` e `LOD2 <= 1.500` em todas as representações.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **132/132 aprovados (25 suítes)**; `npm run build` e `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, 1440×900) validando `furniture.sofa` (`lounge-chaise-l`), `lighting-decor.desk-lamp` (`steampunk-edison-lamp`) e `appliances.stove` (`classic-4-burner-gas` com porta aberta a 45° e `atompunk-galley-range`): **0 erros de console e 0 warnings**.

## [0.2.0-v2-orthogonal-architecture] — 2026-12-03

### Added
- **Refatoração Arquitetural V2 — Separação das 7 Dimensões Ortogonais (`refact-refs/PropCraft_Especificacao_Tecnica_Refatoracao.md` & `PropCraft_Contratos_34_Estilos_de_Design.md`)**:
  - **Receita V2 (`RECIPE_SCHEMA_VERSION = 2`) e migração determinística V1→V2 (`src/model/assets/contract.ts`, `src/model/assets/migration.ts`, `src/model/assets/validation.ts`)**: substituição do campo legado `style` por `designStyle`, `artisticStyle`, `condition`, `structuralArchetype`, `designParameters`, `componentInstances`, `componentParameters` e `materialOverrides`. Receitas V1 migram determinísticamente (`retro-futurist` → `atompunk` + `realistic-pbr`, `steampunk` → `steampunk` + `realistic-pbr`, estilos puramente artísticos → `neutral` + representação correspondente); versões inválidas ou futuras são rejeitadas com diagnósticos didáticos em português.
  - **Catálogo de 35 Estilos de Design (`src/model/design-styles/types.ts`, `contract.ts`, `registry.ts`)**: `neutral` + 34 estilos canônicos numerados com matriz conceitual (`C`/`A`/`N`), prioridade (`P1`/`P2`/`P3`) e folhas de referência; **apenas `neutral`, `atompunk` e `steampunk` marcados como `implemented`** e os demais 32 honestamente marcados como `planned`/`unsupported`.
  - **Contratos de Arquétipos Estruturais (`src/model/archetypes/contract.ts`), Estados de Conservação (`src/model/conditions/contract.ts`: 4 implementados + 6 planejados) e Biblioteca de Componentes Reutilizáveis (`src/model/components/contract.ts`, `src/generators/components/builders.ts`)**: 7 componentes agnósticos de material (`gear`, `analog-dial`, `valve`, `tube`, `light-strip`, `perimeter-trim`, `pedestal-base`) integrados aos 12 geradores P0.
  - **Composição Dinâmica de Schema Efetivo e Troca Transacional de Design (`src/core/parameters/compose-schema.ts`, `dependencies.ts`, `src/core/design-switch.ts`)**: ordenação topológica com detecção de ciclos e chaves duplicadas (`SCHEMA_DEPENDENCY_CYCLE`, `SCHEMA_DUPLICATE_KEY`), e `switchRecipeDesign` transacional com memória de sessão por `(familyId, designStyle)`, adaptação automática de arquétipos incompatíveis e preservação de dimensões compartilhadas, travas e overrides do usuário.
  - **10 novos comandos headless no Registro Central (total: 39 comandos em `src/agent/commands.ts`)**: `design.list`, `design.describe`, `design.compatibility`, `archetype.list`, `component.list`, `component.describe`, `component.attach`, `component.remove`, `component.toggle`, `recipe.switchDesign`, `recipe.resolve`, `recipe.migrate`, `session.resetParameters` por escopo (`all`/`group`/`materials`/`design`) e enriquecimento de `asset.inspect` (`generationContext`, `internalSockets`, `assemblyPlan`).
  - **Reparadores modulares por domínio (`src/generators/repairs/*.ts`)**: extração dos reparadores de randomização/normalização para módulos dedicados e delegação via `family.normalizePatch` removendo acoplamento de mesa em `src/agent/commands.ts`.
  - **UI Dinâmica Ortogonal (`src/ui/studio/studio-shell.ts`, `src/ui/inspectors/inspector-panel.ts`, `src/ui/catalog/catalog-panel.ts`)**: seletores independentes de **Design** e **Representação** na barra superior (permitindo combinações como `Atompunk × Retrô PS1`), cartão dinâmico **Arquétipo e composição** (aba Geometria), cartão **Módulos do design** com toggles e sliders por componente (aba Estrutura) e seletor **Estado de conservação** + `Restaurar materiais` (aba Aparência).
  - **Nova suíte de aceitação arquitetural `tests/refactoring-architecture.test.ts` (T01–T15)** e migração completa das 21 suítes existentes para Receita V2 (**117/117 testes aprovados em 22 suítes**).

### Changed
- **Desacoplamento do renderer de materiais e atualização incremental (`src/rendering/materials/material-library.ts`, `src/rendering/adapters/mesh-adapter.ts`, `src/rendering/viewport/studio-viewport.ts`, `src/generators/shared/material-resolver.ts`)**: removidas todas as ramificações por estilo de design em `material-library.ts`; `PartMaterialSpec` passou a declarar propriedades físicas explícitas (`clearcoat`, `envMapIntensity`, `bumpScaleFactor`), precedência garantida (`default < usuário < conservação < materialOverrides`) e atualizações somente-material reutilizam buffers de geometria in-place.

### Fixed
- **Acoplamento de curvatura em tubulações Steampunk (`src/generators/shared/steampunk.ts`, `src/generators/appliances/refrigerator/generate.ts`)**: limite defensivo do raio de dobra (`<= 42%` do menor segmento) prevenindo inversão de faces (`GEOM_WINDING_MISMATCH`) em qualquer raio configurado pelo usuário.
- **Limites de altura e orçamento LOD0 sob Atompunk/Steampunk (`src/generators/furniture/cabinet/generate.ts`, `shelf/generate.ts`, `containers/bottle/generate.ts`, `src/model/design-styles/registry.ts`)**: recuo da projeção do friso perimetral cromado dentro de `heightMeters` e componentes opcionais da garrafa definidos como opt-in para respeitar `<= 4000 tris` em LOD0.
- **Refinamento visual pós-inspeção WebGL (Round 1 → Round 2)**: substituídas cantoneiras retangulares flutuantes em tampos `rounded-rectangle` por cinta perimetral contínua aderente ao raio da borda (`src/generators/furniture/table/generate.ts`), e alinhadas as cores dos presets showcase iniciais (`modern-dining`, `classic-park`, `medieval-oak`) aos defaults canônicos das famílias para harmonização fiel de paleta ao alternar para `Atompunk` ou `Steampunk`.

### Evidências e Limitações
- `npm run typecheck`: **0 erros**; `npm test`: **117/117 aprovados (22 suítes)**; `npm run build` e `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, 1440×900) em 2 rodadas validando combinações ortogonais (`Atompunk × PBR Estúdio`, `Atompunk × Retrô PS1`, `Steampunk × PBR Estúdio`), `Estado de conservação`, `Módulos do design`, `Arquétipo e composição` e troca round-trip: **0 erros de console e 0 warnings**.

## [0.1.15-steampunk-style] — 2026-12-01

### Added
- **Novo estilo artístico universal — Steampunk (`steampunk` / Era Vitoriana, Latão, Cobre & Engrenagens) registrado para todas as 12 famílias P0 e contrato obrigatório para futuras famílias P1–P3**:
  - **Contrato, validação, UI e texturas procedurais (`src/model/assets/contract.ts`, `src/model/assets/validation.ts`, `src/ui/studio/studio-shell.ts`, `src/rendering/materials/procedural-textures.ts`, `src/rendering/materials/material-library.ts`)**: registrado `'steampunk'` (`Steampunk`) como 6º estilo implementado (9 estilos totais no contrato), adicionados padrões procedurais `'steampunk-clockwork'` (planta verde de engrenagens CRT) e `'pressure-gauge'` (mostrador marfim vitoriano com ponteiro e faixa de sobrepressão rubi) e calibrada a resposta especular de metais patinados e couro conhaque.
  - **Biblioteca geométrica Steampunk compartilhada (`src/generators/shared/steampunk.ts`)**: primitivos reutilizáveis para todas as famílias atuais e futuras — `buildBrassGearMesh`, `buildPressureGaugeMesh`, `buildValveWheelMesh`, `buildSteamPipeRunMesh`, `buildEdisonFilamentTubeMesh`, `buildRivetedCornerBracketsMesh`, `buildTurnedVictorianFootMesh`, `createSteampunkMaterial` e `harmonizeSteampunkMaterial`.
  - **Integração completa nos 12 geradores P0 e 12 novos modelos prontos oficiais Steampunk (catálogo ampliado de 120 para 132 presets oficiais)**:
    - **Mesas (`furniture.table`)**: `steampunk-chronometer` (*Mesa Oficina Steampunk*) — mogno escuro, cantoneiras rebitadas de latão, engrenagens no avental, tubo de cobre e manômetro lateral.
    - **Cadeiras (`furniture.chair`)**: `steampunk-clockwork-armchair` (*Poltrona Engrenagem Steampunk*) — mogno escuro, estofado em couro conhaque, braços, borda de latão e engrenagens laterais.
    - **Armários (`furniture.cabinet`)**: `steampunk-clockwork-cabinet` (*Armário Relojoeiro Steampunk*) — mogno com pés torneados de latão, cantoneiras rebitadas, engrenagens laterais, tubo de vapor e manômetro.
    - **Estantes (`furniture.shelf`)**: `steampunk-apothecary` (*Estante Boticário Steampunk*) — mogno em 2 colunas com cantoneiras de latão, pés torneados, engrenagens e tubo de cobre lateral.
    - **Geladeiras (`appliances.refrigerator`)**: `steampunk-icebox` (*Geladeira Caldeira Steampunk*) — duplex em cobre patinado com cantoneiras rebitadas de latão, manômetro na porta articulada, condensador lateral com válvula rubi e engrenagens.
    - **Monitores (`electronics.monitor`)**: `steampunk-difference-engine` (*Terminal Diferencial Steampunk*) — terminal 15" 4:3 em mogno/latão com tela verde de engrenagens, válvulas Edison incandescentes no topo, arco de cobre, manômetro e engrenagens laterais.
    - **Barris (`containers.barrel`)**: `steampunk-boiler` (*Barril Caldeira Steampunk*) — caldeira cilíndrica em cobre com 4 cintas rebitadas de latão, manômetro frontal, tubo de vapor lateral e válvula rubi.
    - **Caixas (`containers.crate`)**: `steampunk-trunk` (*Baú Mecânico Steampunk*) — baú em mogno e cantoneiras de latão com tampa articulada, medalhão de engrenagens e manômetro (`LOD2 <= 300 tris`).
    - **Garrafas (`containers.bottle`)**: `steampunk-alembic` (*Frasco Alquímico Steampunk*) — frasco em vidro translúcido (`BLEND` preservado em GLB), aros de latão, tubo condensador de cobre, rótulo pergaminho e elixir luminoso (`LOD0 <= 4000 tris`).
    - **Bancos de Praça (`street.park-bench`)**: `steampunk-victorian-bench` (*Banco Vitoriano Steampunk*) — ferro fundido escuro, ripas de mogno, sapatas torneadas de latão e engrenagens laterais.
    - **Lixeiras Urbanas (`street.street-bin`)**: `steampunk-pneumatic-bin` (*Lixeira Pneumática Steampunk*) — corpo em cobre com cintas e cúpula de latão, manômetro frontal, tubo lateral e válvula rubi.
    - **Postes de Iluminação (`street.street-light`)**: `steampunk-edison-lamp` (*Poste Edison Steampunk*) — ferro fundido e latão com 2 braços de cobre, gaiolas de latão em globos Edison âmbar, conduto de vapor e manômetro.
- **Nova suíte dedicada `tests/steampunk-style.test.ts`** e atualização de `tests/core-architecture.test.ts` + todas as 12 suítes de família (**102/102 testes aprovados em 21 suítes**).

### Fixed
- **Refinamento visual pós-inspeção WebGL (Round 2)**: substituído o preset de cobre escovado por acabamento metálico patinado (`fantasy-ornate`) sem reflexos prateados estourados, removido o excesso de `clearcoat` no couro conhaque e metais Steampunk (`src/rendering/materials/material-library.ts`, `src/generators/shared/steampunk.ts`), e reposicionadas as engrenagens laterais em cadeiras com braços (`src/generators/furniture/chair/generate.ts`) para folga limpa entre os montantes.

### Evidências e Limitações
- `npm test`: **102/102 aprovados (21 suítes)**; `npm run build` e `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, 1440×900) em 2 rodadas validando o seletor `Steampunk` e modelos prontos across categorias: **0 erros de console e 0 warnings**.

## [0.1.14-retro-futurist-presets] — 2026-12-01

### Added
- **12 modelos prontos retrofuturistas oficiais — 1 por categoria/família implementada (catálogo ampliado de 108 para 120 presets oficiais)**:
  - **Mesas (`furniture.table`)**: `retrofuturist-orbital` (*Mesa Orbital Retrofuturista*) — tampo oval em vidro água translúcido, base tulipa cromada e anel apoia-pés.
  - **Barris (`containers.barrel`)**: `retrofuturist-capsule` (*Barril Cápsula Retrofuturista*) — cápsula metálica Space-Age com 3 aros cromados e tampa removível.
  - **Cadeiras (`furniture.chair`)**: `retrofuturist-tulip` (*Poltrona Tulipa Retrofuturista*) — base tulipa cromada, concha curva, braços integrados e estofado laranja queimado.
  - **Caixas (`containers.crate`)**: `retrofuturist-cargo` (*Caixa Cápsula Retrofuturista*) — caixa logística cápsula com tampa articulada a 32°, reforços e ferragens cromadas.
  - **Garrafas (`containers.bottle`)**: `retrofuturist-elixir` (*Frasco Orbital Retrofuturista*) — frasco alquímico em vidro água translúcido, rolha stopper, líquido âmbar e rótulo minimalista.
  - **Estantes (`furniture.shelf`)**: `retrofuturist-display` (*Estante Cápsula Retrofuturista*) — 2 colunas, 4 prateleiras, fundo fechado e vão inferior com pés cônicos cromados inclinados.
  - **Armários (`furniture.cabinet`)**: `retrofuturist-console` (*Armário Console Retrofuturista*) — console 1.32 × 1.18 × 0.50 m com 2 portas, 2 gavetas, prateleira interna, pés cônicos e puxadores esféricos cromados.
  - **Bancos de Praça (`street.park-bench`)**: `retrofuturist-plaza` (*Banco Orbital Retrofuturista*) — banco de 1.65 m com laterais metálicas cápsula, braços, ripas amplas em laranja/creme e luzes âmbar laterais.
  - **Lixeiras Urbanas (`street.street-bin`)**: `retrofuturist-pod` (*Lixeira Cápsula Retrofuturista*) — cápsula cilíndrica de 0.96 m com cúpula basculante e saco interno.
  - **Postes de Iluminação (`street.street-light`)**: `retrofuturist-orbital-globe` (*Poste Orbital Saturno Retrofuturista*) — poste de 3.80 m sobre base tulipa cromada com 2 braços e globos orbitais com anéis planetários inclinados.
  - **Geladeiras (`appliances.refrigerator`)**: `retrofuturist-cosmos` (*Geladeira Cosmos Retrofuturista*) — duplex de 1.76 m em esmalte creme com portas laranja arredondadas, frisos cromados, puxadores tubulares e visor orbital Saturno.
  - **Monitores (`electronics.monitor`)**: `retrofuturist-cosmos-pod` (*Monitor Orbital Retrofuturista*) — CRT 17" 4:3 em carenagem retrofuturista sobre base tulipa giratória, quebra-sol e tela cósmica Saturno.
- **Cobertura de testes ampliada (`tests/retro-futurist-style.test.ts` e todas as 12 suítes de família)**: novo teste headless validando que todas as 12 famílias implementadas possuem ao menos um preset oficial `retro-futurist`, somando 120 presets e aplicando cada um via comando `preset.apply` sem erros e com `Ymin ~ 0`.

### Fixed
- **Altura exata e orçamento LOD0 da geladeira retrofuturista (`src/generators/appliances/refrigerator/generate.ts`)**: descontada a projeção externa das molduras cromadas perimetrais para preservar `Ymax === heightMeters` dentro da tolerância, e otimizada a malha de peças pequenas/internas (pés disco, divisórias e prateleiras internas de vidro) trazendo `retrofuturist-cosmos` para ~9.772 triângulos (`<= 12.000`).
- **Orçamento LOD0 do banco de praça retrofuturista (`src/generators/street/park-bench/generate.ts`)**: ajustada a resolução dos discos de apoio de 4 cm no piso e removida a geração de surround cromado não anexado nos indicadores laterais para manter o orçamento médio abaixo de `12.000` triângulos.

### Evidências e Limitações
- `npm test`: **98/98 aprovados (20 suítes)**; `npm run build` e `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://localhost:3000`, 1440×900) validando todas as 12 contagens no seletor de Categoria e a aplicação dos modelos prontos retrofuturistas: **0 erros de console e 0 warnings**.

## [0.1.13-retro-futurist-style] — 2026-12-01

### Added
- **Novo estilo artístico universal — Retrofuturista (`retro-futurist` / Space-Age & Atompunk) em todas as 12 famílias P0**:
  - **Contrato, validação, UI e exportação (`src/model/assets/contract.ts`, `src/model/assets/validation.ts`, `src/ui/studio/studio-shell.ts`, `src/rendering/materials/procedural-textures.ts`, `src/rendering/materials/material-library.ts`, `src/export/asset-obj.ts`)**: promovido `retro-futurist` a estilo oficial implementado no catálogo de estilos e seletor do estúdio, com novo padrão emissivo `space-cosmos` (planeta Saturno com anel orbital e campo estelar procedural), acabamento acetinado/cromado com `clearcoat` calibrado, micro-textura limpa de polímero moldado e exportação `Ke` em `.mtl`.
  - **Biblioteca compartilhada Space-Age (`src/generators/shared/retro-futurist.ts`, `bevel.ts`, `panel.ts`)**: primitivos geométricos reutilizáveis por P0 e futuras famílias P1–P3 — painéis pílula (`buildPillPanelMesh`), molduras cromadas perimetrais contínuas sem falhas (`buildChromePerimeterBezelMesh`), aletas emissivas âmbar em recesso de 3 fendas (`buildAmberLightClusterMesh`), puxadores esféricos cromados (`buildChromeBallPullMesh`), bases tulipa revolucionadas (`buildSpunTrumpetBaseMesh`), pés cônicos cromados inclinados nivelados a `Y=0` (`buildTaperedChromeConeFootMesh`) e harmonizador de paleta (`#e6dac4` creme acetinado, `#ca4b16`/`#c94d1c` laranja queimado, `#ccd3da` cromo escovado, `#ffb347` âmbar emissivo e `#88c2bd` vidro água-translúcido).
  - **Aplicação completa nas 12 famílias P0**:
    - **Mobiliário (`table`, `chair`, `cabinet`, `shelf`)**: bases tulipa ou pés cônicos cromados, molduras frontais/de assento em cromo, puxadores esféricos, encostos não-estofados em laranja queimado, prateleiras com laterais encapsuladas em cápsula e aletas âmbar traseiras/laterais.
    - **Eletrodomésticos e Eletrônicos (`refrigerator`, `monitor`)**: geladeira com portas arredondadas harmonizadas ao friso cromado e vigia cósmica Saturno (`space-cosmos`) + pés tulipa cromados; monitor com carenagem cápsula Space-Age, quebra-sol opcional e cluster âmbar traseiro.
    - **Mobiliário Urbano (`street-light`, `street-bin`, `park-bench`)**: poste em cônico creme sobre base tulipa cromada com chapéu disco voador laranja e fendas âmbar recuadas no fuste; lixeira cápsula com aro cromado e visor âmbar; banco de praça com laterais em cápsula creme/cromada e ripas laranja queimado.
    - **Recipientes (`barrel`, `crate`, `bottle`)**: barril cápsula creme sem rebites rústicos, tampa laranja com puxador esférico e medidores âmbar frontais/traseiros ajustados à curvatura; caixa logística creme/laranja com aro cromado e indicador âmbar (`LOD2 <= 300 tris`); garrafa em vidro água-translúcido (`BLEND` preservado em GLB), variantes cerâmicas creme/laranja e colarinho cromado no gargalo.
- **Nova suíte dedicada `tests/retro-futurist-style.test.ts`** e atualização de `tests/core-architecture.test.ts` (**97/97 testes aprovados em 20 suítes**): determinismo, `Ymin ~ 0`, redução monotônica `LOD0 >= LOD1 > LOD2`, orçamentos por família, emissão `Ke` no MTL, `alphaMode: 'BLEND'` no GLB e exportação headless via comando de agente.

### Fixed
- **Refinamento visual pós-inspeção WebGL (Round 2)**: ajuste das portas da geladeira retrofuturista para contorno `rounded-rectangle` coincidente 1:1 com a moldura cromada, calibração de acabamento `satin` (`cream-shell`/`orange-accent`) para evitar estouro especular branco, alinhamento dos cantos do friso cromado no armário, encaixe rente das fendas âmbar no fuste curvo do poste e no bojo do barril, e destaque laranja queimado no encosto de cadeiras sem estofamento.

### Evidências e Limitações
- `npx tsc --noEmit` e `npm test`: **97/97 aprovados (20 suítes)**; `npm run build` / `npm run lint`: **0 erros**.
- Inspeção visual em Chromium WebGL (`http://127.0.0.1:3000`, 1440×900) antes e após os ajustes do Round 2: **0 erros de console e 0 warnings**.

## [0.1.12-p0-complete] — 2026-12-01

### Added
- **Conclusão integral da biblioteca P0 (6 novas famílias integradas, totalizando 12 famílias P0 e 108 presets oficiais)**:
  - **Estante (`furniture.shelf`)** (`src/model/families/furniture/shelf.ts`, `src/generators/furniture/shelf/generate.ts`): variantes `panel` e `industrial` com 1–4 colunas, divisão por nicho, fundo recuado ou tirantes em X, vão livre configurável, suportes por nicho e 6 presets (`base-neutral` a `warehouse-heavy-rack`).
  - **Armário (`furniture.cabinet`)** (`src/model/families/furniture/cabinet.ts`, `src/generators/furniture/cabinet/generate.ts`): 1–4 portas articuladas, 0–4 gavetas deslizantes com caixas internas reais, prateleiras internas, puxadores configuráveis e 6 presets.
  - **Banco de Praça (`street.park-bench`)** (`src/model/families/street/park-bench.ts`, `src/generators/street/park-bench/generate.ts`): estruturas `metal`, `wood` e `concrete`, apoio central automático acima de `1.80 m`, ripado curvo/inclinado com ferragens (incluindo latão `fantasy-ornate`), braços opcionais e 6 presets.
  - **Lixeira Urbana (`street.street-bin`)** (`src/model/families/street/street-bin.ts`, `src/generators/street/street-bin/generate.ts`): variantes `cylindrical`, `rectangular` (1–3 seções seletivas) e `mounted`, cavidade interna real com saco interno, tampas `open`/`swing`/`hinged` e 6 presets.
  - **Poste de Iluminação (`street.street-light`)** (`src/model/families/street/street-light.ts`, `src/generators/street/street-light/generate.ts`): bases `flanged` e `embedded`, poste cônico com janela de inspeção em LOD0, 1–3 braços radiais em curva Bézier, luminárias `led`/`lantern`/`globe` emissivas e 6 presets.
  - **Geladeira (`appliances.refrigerator`)** (`src/model/families/appliances/refrigerator.ts`, `src/generators/appliances/refrigerator/generate.ts`): layouts `single`, `duplex` e `side-by-side`, carcaça isolada, interior com prateleiras de vidro/gavetão, portas articuladas com gaxetas/dobradiças em LOD0, dispenser opcional de água/gelo e 6 presets.
- **Integração completa no núcleo, catálogo e UI (`src/generators/registry.ts`, `src/model/catalog.ts`, `src/model/presets.ts`, `src/ui/catalog/catalog-panel.ts`)**:
  - Descritores, normalização/reparo determinístico de randomização, categoria `appliances` ativada, categoria `street` promovida a implementada, rótulos PT-BR na seleção do estúdio e 3 itens P1 explícitos como planejados (`furniture.sofa`, `lighting-decor.desk-lamp`, `appliances.stove`).
- **Cobertura completa de testes (`tests/shelf.test.ts`, `tests/cabinet.test.ts`, `tests/park-bench.test.ts`, `tests/street-bin.test.ts`, `tests/street-light.test.ts`, `tests/refrigerator.test.ts`, `tests/core-architecture.test.ts`, `tests/export.test.ts`, `tests/ps1-style.test.ts`)**:
  - **94/94 testes aprovados em 19 suítes** cobrindo validação semântica didática, orçamentos PS1 e LOD0–2, 5 seeds fixas, 100 seeds property-based por família e round-trip GLB 2.0 nas 12 famílias P0.

### Changed
- **Priorização documental pré-P1 para novos estilos artísticos (`ROADMAP.md`, `README.md`, `docs/props/FOUNDATION.md`)**: registrada a etapa intermediária obrigatória antes da expansão P1, determinando que os próximos ciclos implementarão novos estilos artísticos em todas as 12 famílias P0 já existentes e que esses estilos passarão a compor o contrato base de todos os novos props P1–P3.

### Fixed
- **Postes de estante industrial e divisão multi-coluna (`src/generators/furniture/shelf/generate.ts`)**: altura dos montantes nivelada ao topo exato da estante e prateleiras subdivididas por coluna para não cruzar divisórias centrais.
- **Poste de lixeira montada (`src/generators/street/street-bin/generate.ts`)**: altura da coluna limitada à borda superior do corpo para não colidir com tampas articuladas abertas.
- **Curva de braços de iluminação (`src/generators/street/street-light/generate.ts`)**: substituição de polilinha segmentada por curvas Bézier quadráticas/cúbicas suaves eliminando inversão de faces (`GEOM_WINDING_MISMATCH`) e otimização de `LOD2` em globos triplos.
- **Diferenciação LOD0 vs LOD1 em `retro-ps1` na geladeira (`src/generators/appliances/refrigerator/generate.ts`)**: adição de dobradiças e detalhamento de suportes em LOD0.

### Evidências e Limitações
- `npm test`: **94/94 aprovados (19 suítes)**; `tsc --noEmit` e `npm run build`: **0 erros**.
- Inspeção visual em navegador Chromium WebGL real (`http://localhost:3000`, 1440×900) para todas as 6 novas famílias P0: **0 erros de console e 0 warnings**.

## [0.1.11-saved-presets-preview-toggle] — 2026-12-01

### Added
- **Salvar Presets em JSON com recarregamento e persistência (`src/model/saved-presets.ts`, `src/agent/commands.ts`, `src/ui/studio/saved-preset-storage.ts`, `src/ui/studio/save-preset-dialog.ts`, `src/ui/catalog/catalog-panel.ts`, `src/main.ts`)**:
  - Serialização estruturada em JSON da configuração ativa (incluindo `monitorSummary` explícito no topo com arquitetura da tela, diagonal, proporção, suporte/modelo de braço articulado, quantidade de monitores e orientação/altura/distância/yaw individuais por tela + `recipe` completo versionado).
  - Modal **Salvar preset** com validação didática em português, visualização em tempo real do JSON serializado, cópia para área de transferência, download `.preset.json`, inspeção read-only e importação via arquivo ou JSON colado.
  - Seção **Meus presets salvos** na aba **Modelos** com persistência automática em `localStorage`, recarregamento em 1 clique, inspeção de JSON e exclusão.
  - 6 novos comandos tipados no registro central headless (totalizando **29 comandos**): `preset.save`, `preset.listSaved`, `preset.loadSaved`, `preset.deleteSaved`, `preset.exportSavedJson` e `preset.importSavedJson`.
- **Painel de Preview 3D alternável em tempo real (`src/model/settings.ts`, `src/rendering/viewport/studio-viewport.ts`, `src/ui/studio/studio-shell.ts`, `src/ui/studio/export-dialog.ts`)**:
  - Novo estado `viewport.showPreviewPane` (controlável via `session.setViewport`, botão `Ocultar 3D` / `Mostrar Preview 3D`, atalho de teclado `V` e ação `Inspecionar no Preview 3D` no modal de exportação).
  - Ao ocultar o preview, o loop WebGL pausa sem destruir o contexto `WebGLRenderer` e o configurador expande com grade adaptativa de modelos e barra superior focada; ao reabrir, a câmera e o canvas resincronizam instantaneamente com a configuração atual pronta para rotação e inspeção antes da exportação.
- **Nova suíte `tests/saved-presets.test.ts`** cobrindo validação, serialização/parse de setups multi-monitor em braço articulado, os 6 novos comandos headless (sucesso e erro) e alternância de `showPreviewPane` (**64/64 testes aprovados**).

## [0.1.10-didactic-errors] — 2026-12-01

### Added
- **Diagnósticos didáticos em português e destaque visual de campos com erro (`src/model/assets/contract.ts`, `src/core/diagnostics.ts`, `src/model/assets/validation.ts`, `src/model/assets/seed.ts`, `src/export/serialize.ts`, `src/agent/commands.ts`, `src/model/families/**`, `src/ui/inspectors/error-feedback.ts`, `src/ui/inspectors/parameter-inspector.ts`, `src/styles.css`, `AGENTS.md`)**:
  - Contrato `Diagnostic` ampliado de forma retrocompatível com `hint` (orientação prática de como resolver) e `relatedPaths` (lista de campos relacionados ao conflito).
  - Todas as mensagens de validação geométrica, de esquema, de seed, de importação, de comandos e de regras semânticas das 6 famílias reescritas em português didático e acionável; regra permanente registrada em `AGENTS.md`.
  - Inspetor exibe alerta estruturado com seção **Como resolver**, botões clicáveis para pular direto aos campos envolvidos (inclusive entre abas), borda vermelha + animação pulsante (`studio-error-flash`, respeitando `prefers-reduced-motion`) diferenciando campo principal (**Conflito**) e relacionados (**Relacionado**), abertura automática de grupos recolhidos e indicador discreto nas abas afetadas.
  - Nova suíte `tests/error-feedback.test.ts` e matriz de regressão de 36 combinações de braço articulado em `tests/monitor.test.ts` (**60/60 testes aprovados**).

### Fixed
- **Inversão de faces (`GEOM_WINDING_MISMATCH`) ao usar 3 monitores no braço a gás (`src/generators/electronics/monitor/stand-geometry.ts`)**: eliminado o trecho em curva fechada que dobrava 24 triângulos do segmento inferior central do braço `gas-spring` em alturas baixas, substituindo o eixo central e vãos curtos por haste reta limpa e mantendo raio de dobra limitado ao comprimento real dos segmentos nos braços laterais.

## [0.1.9-monitor-arms] — 2026-12-01

### Added
- **Braços articulados e rig multi-monitor (1–3 telas) em `electronics.monitor` (`src/model/families/electronics/monitor.ts`, `src/generators/electronics/monitor/stand-geometry.ts`, `src/generators/electronics/monitor/generate.ts`, `src/generators/registry.ts`)**:
  - **4 modelos mecânicos de braço articulado** (`armModel` ativo quando `standStyle === 'ergonomic-arm'`): `gas-spring` (pistão pneumático com garra C-clamp, torre giratória, braço inferior/superior e cilindro hidráulico), `pole-articulated` (mastro vertical com abraçadeiras deslizantes na altura exata de cada tela e braços articulados de 2 segmentos), `dual-rail` (barra horizontal contínua com carros deslizantes e micro-ajustes verticais) e `heavy-boom` (braço pantográfico duplo de alta carga com tirantes paralelos).
  - **Configuração multi-monitor lado a lado (`monitorCount: 1..3`)**: controle individual na aba **Estrutura** para orientação (`landscape` / `portrait`), deslocamento vertical (`-0.18` a `+0.25 m`), distância entre telas (`0.005` a `0.20 m`) e rotação horizontal/yaw (`-45°` a `+45°`) por monitor, com cálculo cinemático headless (`computeMultiMonitorLayout`) que evita sobreposição entre molduras e quebra-sóis mesmo em ângulos extremos e validação semântica contra CRT multi-monitor e curvo lateral em retrato.
  - **4 novos presets multi-monitor (16 presets em Monitor, 72 no catálogo)**: `dual-dev-arm-hv` (Dual Dev Horizontal + Vertical em braço a gás), `triple-cockpit-arm` (Cockpit Triplo 3× em mastro articulado), `dual-studio-boom` (Estúdio Duplo em braço pantográfico com quebra-sóis) e `triple-tie-fighter-arm` (Setup Triplo V+H+V em trilho horizontal).
  - **Cobertura automatizada em `tests/monitor.test.ts` (57/57 testes aprovados)**: matriz completa dos 4 modelos de braço × 1–3 telas com orientações mistas, deslocamentos de altura/distância/yaw, contato `Y=0` e regras semânticas.

### Fixed
- **Repintura imediata ao alternar presets na mesma família (`src/rendering/viewport/studio-viewport.ts`)**: em renderização software WebGL, `setAsset` agora sincroniza câmera e força render síncrono imediato quando `reframe` está ativo, evitando quadro desatualizado ao clicar em outro preset da mesma família.

## [0.1.8-bottle] — 2026-11-30

### Added
- **Família 6 — Garrafa (`containers.bottle`) (`src/model/families/containers/bottle.ts`, `src/generators/containers/bottle/generate.ts`)**:
  - **5 perfis de revolução e cavidade real**: `cylindrical` (padrão), `rounded` (orgânico/PET com leve cintura ergonômica), `flask` (frasco bojudo de alquimia/poção), `wine` (garrafa Bordeaux com ombros altos e gargalo fino) e `jug` (garrafa/ânfora cerâmica com alça lateral em curva Bézier cúbica ancorada no gargalo e ombro), todos com parede interna oca real (`rInner(y) = max(0.002, rOuter(y) - wallThicknessMeters)`) e aro anular contínuo no bocal (`mouth`).
  - **3 classes de material, 5 fechamentos, líquido com menisco e rótulo procedural**: `glass` (vidro translúcido), `plastic` (PET moldado) e `ceramic` (grés/porcelana); tampas `none`, `screw` (rosqueada), `cork` (rolha de cortiça cônica), `crown` (tampinha metálica coroa) e `stopper` (tampa cristal lapidada); volume interno `fill` com menisco côncavo e brilho emissivo opcional (`liquidGlow`), omitido automaticamente quando opaco e tampado (preservando `fillRatio` na receita); e rótulo envolvente sem marcas com 4 layouts procedurais (`classic-vintage`, `minimal-modern`, `apothecary-potion`, `craft-band`).
  - **3 novos materiais compartilhados + pipeline transparente PBR/PS1/GLB/OBJ (`src/model/assets/contract.ts`, `procedural-textures.ts`, `material-library.ts`, `ps1-material.ts`, `mesh-adapter.ts`, `asset-glb.ts`, `asset-obj.ts`)**: `glass-clear` (`clearcoat: 1.0`, `ior: 1.52`, `renderOrder` ordenado sobre líquido/rótulo opacos), `ceramic-glazed` e `cork-natural` (totalizando **20 materiais compartilhados**), suporte a transparência no shader `retro-ps1`, exportação GLB 2.0 com `alphaMode: 'BLEND'` e fallback documentado OBJ/MTL com `d <opacity>` e `Ni 1.52`.
  - **10 presets oficiais (totalizando 68 presets no catálogo)** com `base-neutral` (`Modelo Base (Neutro)`) na primeira posição (`classic-glass-bottle`, `mineral-water-pet`, `health-potion-flask`, `mana-elixir-flask`, `bordeaux-red-wine`, `amber-craft-beer`, `crystal-perfume-decanter`, `artisan-ceramic-jug` e `minimal-porcelain-flask`).
  - **Suíte dedicada `tests/bottle.test.ts`** e atualização de `tests/core-architecture.test.ts`, `tests/export.test.ts` e `tests/ps1-style.test.ts` (**56/56 testes aprovados**), validando extremos `0.08–0.55 m`, regras semânticas L3, parede interna real, omissão do líquido opaco tampado, GLB `BLEND`, fallback OBJ/MTL, orçamento `simple` (`<= 4000 tris` em LOD0), 4 estilos, LOD0–2, 5 seeds fixas e 100 seeds property-based.

### Fixed
- **Polimento visual pós-inspeção WebGL**: repintura imediata da cena principal após `captureThumbnail` em `src/rendering/viewport/studio-viewport.ts` (eliminando flash vazio ao trocar de família), compensação de proporção horizontal nos brasões dos rótulos envolventes, suavização da alça cerâmica (`jug`) com Bézier cúbica e calibração de saturação dos líquidos luminosos e contraste do vidro neutro.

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
