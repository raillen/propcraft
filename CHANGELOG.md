# Changelog

Alterações relevantes entregues; roadmap mantém planos, e fichas mantêm contratos. Adotar categorias Added, Changed, Fixed, Deprecated, Removed e Security; usar versões SemVer quando houver releases.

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
