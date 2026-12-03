# PropCraft — Contratos de Design Procedural (v1.0)

**Especificação normativa proposta para Gemini Neon / code agents · 02/12/2026**

Repositório: https://github.com/raillen/propcraft · Studio: https://raillen.com/propcraft/

Complementa `PropCraft_Especificacao_Tecnica_Refatoracao.md` (revisão 1.0, auditoria da árvore `343077c42552afc33a333d5c8e7efc5fd467d0a6`). Referência visual: `PropCraft_34_Estilos_Referencias.zip` (34 PNGs). Este documento não substitui `AGENTS.md`, `docs/CLEAN_CODE.md`, `docs/ARCHITECTURE.md` nem os contratos de cada família. O escopo é **especificar designs e interoperabilidade**, não declarar suporte existente. Conferir HEAD e versões antes de implementar. Não houve execução de testes do projeto nesta elaboração.

## 1. Objetivo e regras normativas

Transformar as pranchas visuais em contratos verificáveis: identidade formal, construção, materiais, módulos, famílias compatíveis, configurações e restrições. A estética deve permanecer reconhecível com uma renderização cinza (clay), e não depender de paleta, emissivos ou shader. Um design só é considerado entregue para uma família quando existem geometria funcional, schema efetivo, presets, API, UI, testes e exportação, não apenas um nome no catálogo.

- MUST: requisito bloqueador de merge; SHOULD: recomendação, com exceção justificada; MAY: capacidade opcional. Todos os valores numéricos e IDs novos são propostas de partida a validar no código, não medições físicas, limites existentes ou normas históricas. Não alterar arbitrariamente parâmetros públicos já existentes.
- Cada design escolhe uma gramática de construção, um conjunto limitado de variantes e defaults de componentes. Não há 34 cópias de cada gerador. A família define a função; o arquétipo define topologia; o design escolhe e combina; o componente possui seu schema e a geometria; o material define a superfície; a condição define conservação; a representação artística e o LOD definem como mostrar.
- Não usar meshes estáticas ou texturas externas como substituto de uma geração procedural. Referências geradas são guias de direção visual, não blueprints exatos, reconstituições históricas rigorosas nem assets para copiar. Para cultura histórica, distinguir inspiração de fidelidade; não copiar objetos autorais reconhecíveis, marcas, símbolos ou interfaces de franquias.
- O catálogo contém 34 designs, mais `neutral` como identidade técnica de compatibilidade (não conta como 35º estilo visual). `retro-futurist` deve permanecer somente na migração legada para `atompunk` conforme especificação de refatoração. Variantes de cada design não são estilos artísticos adicionais.
- Não obrigar cada prop a usar todos os elementos listados. Componentes são elegíveis sob condição de função, sockets, orçamento e arquétipo. Se uma família não possui um painel elétrico, não criar um apenas para exibir um botão. Um componente permitido não é necessariamente obrigatório.
- Não adicionar parâmetros sem efeito nem duplicar o mesmo significado sob nomes diferentes. Todos os controles precisam resultar em mudança observável ou em valor derivado documentado. Preserve a liberdade autoral dentro de limites estruturais; identidade estética pode gerar aviso, não impedir uma customização legítima sem justificativa funcional.

## 2. Contrato de design e identificação

IDs públicos em kebab-case, estáveis e em inglês. Chaves de parâmetro em inglês completo e camelCase; labels e diagnósticos em português. Os exemplos TypeScript são interfaces-alvo ilustrativas a integrar aos tipos existentes, não implementação pronta. Dados devem permanecer declarativos, separados do comportamento. Usar registros injetáveis e funções puras; não usar funções dentro de JSON persistido.

```ts
export interface DesignStyleDescriptor {
  readonly id: DesignStyleId;
  readonly version: number;
  readonly label: string;
  readonly description: string;
  readonly availability: DesignAvailability;
  readonly defaultPalette: readonly string[];
  readonly compatibleFamilyIds: readonly string[];
  readonly familyProfiles: readonly DesignFamilyProfile[];
}

export interface DesignFamilyProfile {
  readonly familyId: string;
  readonly supportedArchetypes: readonly string[];
  readonly defaultArchetype: string;
  readonly parameterDefaults: Readonly<Record<string, ParameterValue>>;
  readonly optionalComponentTypes: readonly string[];
  readonly requiredComponentTypes: readonly string[];
}
```

Manter os contratos da especificação de refatoração; complementar descritores com um registro separado de variantes/seletores, regras de composição, preferências de materiais por papel, limitações e evidências de testes. `DesignAvailability` não deve ser inferida da existência de um Markdown. Para famílias planejadas, não retornar suporte gerável em `design.compatibility`. Separar conceitos:

| Campo conceitual | Semântica |
|---|---|
| designStyle / designStyleVersion | ID e versão da gramática de design |
| structuralArchetype | Topologia selecionada de uma família, distinta do design |
| parameters.design | Somente seletores estéticos/compositivos genuínos, sem duplicar escolhas de componentes |
| parameters.shared | Parâmetros funcionais da família preservados na troca de design |
| parameters.archetype | Medidas e opções estruturais específicas da construção |
| componentInstances / parameters.components | Instâncias e parâmetros com IDs estáveis, não índices |
| materialOverrides | Overrides explícitos por slot ou papel semântico, com precedência |
| condition | Estado de conservação independente do design |
| artisticStyle / lod | Representação gráfica e orçamento, não identidade cultural/estrutural |

Cada controle de design apresentado nas fichas é **um seletor canônico proposto** em `parameters.design`, de tipo enum. A lista de variantes é editorial: não criar um segundo seletor para a mesma função. Resolver as opções desse seletor por família/arquetipo; se apenas uma for suportada, informar isso e não mostrar opções inoperantes. Cada escolha pode mudar o plano de montagem e/ou defaults dos componentes ativos. Se uma opção equivale ao `structuralArchetype` ou a um parâmetro de componente já existente na implementação concreta, reutilizar aquele seletor e documentar o mapeamento, não duplicá-lo.

Cada perfil de família exige: estado de disponibilidade real; arquétipos compatíveis; um default; slots e regiões protegidas; componentes exigidos pela topologia e opcionais; regras e defaults; material roles; dependências; estratégia de LOD; fixtures de referência; testes de contrato. Somente depois de implementar e verificar marcar `implemented`. Compatibilidade conceitual nas fichas: `C` = coerente para desenvolver; `A` = exige adaptação específica, não basta reskin; `N` = não recomendado no escopo (rejeitar seleção; nova interpretação precisa de perfil próprio). Esses valores NÃO são flags de runtime; converter gradualmente para `planned`, `experimental`, `implemented` ou `unsupported`. A adaptação ficcional de monitor ou geladeira nunca deve transformar o objeto silenciosamente em outro tipo: quando a função de exibição ou conservação deixa de existir, usar uma família distinta (por exemplo, arca de conservação não refrigerada).

## 3. Parâmetros compartilhados e propriedade semântica

O princípio mais importante é **um único dono de cada significado**. Se duas famílias usam altura total em metros, podem compartilhar a definição utilitária e validação numérica, não necessariamente o mesmo valor. Se duas instâncias de friso pertencem à mesma cadeira, compartilham schema, não o valor da instância. Se o mesmo componente aparece em 20 designs, sua geometria continua em um lugar só. Um parâmetro existente não deve ser renomeado sem migração.

| Escopo | Exemplos e regra |
|---|---|
| Receita universal | seed, design, representação artística, condição, LOD, versões; um campo por dimensão, nunca por componente |
| Família | medidas úteis, quantidade de compartimentos e movimentos; não mudar significado ao trocar design |
| Arquétipo | seção, envelope estrutural, formato da base, perfil da carcaça; quando a família já possui essa definição, mapeá-la |
| Design | seletor de composição (ex.: `mechanismTheme`); defaults de família/componentes não são um segundo conjunto de sliders |
| Componente | `components.<instanceId>.widthMeters` etc.; mesma definição em todas as famílias e designs que usam esse tipo |
| Material | `materialOverrides.<slot>.baseColor`, `roughness`, `metalness`, `textureScale`, opacidade/emissão conforme suporte |
| Condição | `wearRatio`, corrosão/oxidação, poeira, lascas, reparo; estado separado, preservar campos legados conforme significado |

Exemplo: `ornament.densityRatio` na biblioteca é uma notação documental de tipo de componente, NÃO uma chave plana a colocar na receita. Na receita, `parameters.components.back-ornament.densityRatio` identifica a instância no encosto. No documento anterior há exemplo de `parameters.design.ornamentDensityRatio`; preferir um seletor agregado apenas se ele tiver semântica própria e derivar os valores por instância. Não criar dois controles autorais para a mesma densidade. De forma similar, `emissionStrength` de luz e o material emissivo devem ter uma origem autoral única; um valor pode ser derivado do outro. `fillRatio` da garrafa, `staveCount` do barril e `doorAngleDegrees` do armário continuam com o proprietário semântico existente durante a migração, fornecidos ao componente como entrada vinculada. Proibir campos duplicados e conflituosos.

### 3.1. Matriz de parâmetros familiares preserváveis

A tabela usa nomes atuais quando verificados na auditoria anterior, ou grupos dimensionais já existentes. Consultar o schema concreto para intervalos e defaults legados; esta especificação não altera tais limites. Valores comuns permanecem apenas se ativos, semanticamente equivalentes e válidos no destino.

| Família (ID) | Chaves compartilhadas (não exaustivas) | Campos dependentes de arquétipo / componentes | Invariantes obrigatórias |
|---|---|---|---|
| `furniture.chair` | `seatWidthMeters`, `seatDepthMeters`, `seatHeightMeters`, `seatThicknessMeters`, `backHeightMeters`, `backTiltDegrees`, `hasArms`, `armHeightMeters` | baseStyle, backStyle, upholstery, legWidthMeters, legTiltDegrees, hasStretcher, cápsula, trama, pedestais e pés | assento útil desobstruído, contato com chão, encosto/braços presos; altura do assento final não deve crescer ao mudar espessura da almofada |
| `furniture.table` | `widthMeters`, `depthMeters`, `heightMeters`, `topThicknessMeters` | topShape, baseStyle, cornerRadiusMeters, bevelMeters, legProfile, legWidthMeters, legInsetMeters, legTiltDegrees, pedestalRadiusRatio, travessas | tampo apoiado, espaço para pernas, regra quadrado/redondo, altura e área útil |
| `furniture.shelf` | `widthMeters`, `depthMeters`, `heightMeters`, `panelThicknessMeters`, `shelfCount`, `columnCount` | frameStyle, hasBackPanel, baseClearanceMeters, trama e moldura | volumes dos nichos, suporte das prateleiras, fixação mural quando suspensa |
| `furniture.cabinet` | `widthMeters`, `heightMeters`, `depthMeters`, `panelThicknessMeters`, `doorCount`, `drawerCount`, `shelfCount`, `gapMeters`, `doorAngleDegrees`, `drawerExtensionRatio` | portas moldadas, dobradiças, trilhos, frisos e ferragens | varredura de abertura, interior utilizável, pivôs corretos |
| `electronics.monitor` | `diagonalInches`, `aspectRatio`, `orientation`, `standHeightMeters`, `tiltDegrees`, `screenState` | displayType, bezelMeters, bodyDepthMeters, curvatureRadiusMeters, standStyle, armModel, monitorCount, offsets/yaw/gap das telas, cabos | área visível e proporção, múltiplos monitores sem colisão, suporte e pivôs |
| `appliances.refrigerator` | `widthMeters`, `heightMeters`, `depthMeters`, `wallThicknessMeters`, `freezerRatio`, `shelfCount`, `doorAngleDegrees` | layout, handleStyle, hasDispenser, vedação, ventilação, módulos | paredes com espessura, prateleiras úteis, portas e interior livres |
| `containers.barrel` | `heightMeters`, `endRadiusMeters`, `bulgeRatio`, `wallThicknessMeters`, `topStyle` | variant, profileCurve, staveCount, staveGapMeters, bandCount, bandWidthMeters, bandThicknessMeters | manter volume radial, fundo, tampa e suporte, aduelas só quando ativas |
| `containers.bottle` | `heightMeters`, `bodyRadiusMeters`, `neckRadiusMeters`, `neckHeightRatio`, `wallThicknessMeters`, `fillRatio` | profile, capStyle, hasLabel, labelStyle, material, glassOpacity, liquidGlow | gargalo/tampa compatíveis, líquido dentro da parede, opacidade e exportação |
| `containers.crate` | `widthMeters`, `depthMeters`, `heightMeters`, `wallThicknessMeters`, `lidStyle`, `lidAngleDegrees` | variant, slatCount, slatGapMeters, hasReinforcements, travas | volume interno, abertura, alças e empilhamento |
| `street.park-bench` | `widthMeters`, `seatDepthMeters`, `seatHeightMeters`, `backHeightMeters`, `backTiltDegrees`, `hasArms` | frameStyle, seatSlatCount, backSlatCount, slatGapMeters, módulos | área livre de assento, apoios, contatos, jardineira externa à área útil |
| `street.street-bin` | `heightMeters`, `widthMeters`, `depthMeters`, `wallThicknessMeters`, `slotCount`, `mountHeightMeters`, `lidAngleDegrees`, `hasLiner` | variant, lidStyle, sensores, carcaça e compartimentos | abertura utilizável, liner contido, instalação correta |
| `street.street-light` | `heightMeters`, `baseRadiusMeters`, `poleRadiusMeters`, `armCount`, `armReachMeters`, `headWidthMeters`, `emissionStrength` | headStyle, mountStyle, taperRatio, cabeça/lanterna/painel solar/cabo/cristal | base/apoio, braços conectados, cabeça orientada, iluminação sem colidir com suporte |

Parâmetros de material comuns (cor, desgaste, acabamento, rugosidade, metalicidade, escala de textura, variação tonal) existem em famílias com nomes distintos. Migrar por mapa semântico e material slots, não por busca textual global. Ex.: `frameMetalness` continua associado ao slot de estrutura; não se torna `metalness` de todos os materiais. Se um prop muda de arquétipo, pode perder um componente ativo; guardar suas preferências em estado de sessão ou bloco versionado de perfis inativos, mas não enviar valores inativos ao gerador ou sorteá-los.

### 3.2. Regras do schema efetivo

Cada definição precisa de tipo, label, unidade, descrição, default, min/max/step ou escolhas, escopo, dependências, `visibleWhen`, `editableWhen`, impacto e sub-seed. Usar metadados atuais em `src/model/assets/parameter-schema.ts` e acrescentar contexto de geração. Para o catálogo abaixo:

- `float` é número finito; `int` é inteiro; `enum` usa IDs exatos; `bool` é booleano. Sufixo `Meters` = m; `Degrees` = graus; `Ratio` = adimensional, com faixa específica (nem todo ratio está limitado a 1: exemplos de aspecto ou comprimento relativo). `opacity` em [0,1], emissão em unidade relativa do renderizador, não lúmens. Converter cm apenas na UI.
- Intervalos e steps são limites iniciais sugeridos para o editor (não física universal). Intervalos derivados devem restringir essas faixas segundo a dimensão do pai, orçamento e capacidade do gerador. Se um default não couber, derivar default admissível documentado antes de iniciar a sessão, ou diagnosticar combinação inviável. Não clamp silencioso em override. Steps são incremento de edição; se forem usados como quantização obrigatória, alinhar defaults e extremos à grade explicitamente; não invalidar receitas existentes por discretização nova.
- Cada linha de componente abaixo possui default base; defaults das fichas especializam valores apenas quando a instância está ativa. Uma lista de presets não é instrução para instanciar todos os módulos. A seleção estrutural acontece antes da resolução dos parâmetros dos módulos. O contexto fornece medidas, poses, superfície, conexão e áreas reservadas; campos derivados dessas entradas não viram sliders redundantes.
- Visibilidade padrão: somente instância ativa e parâmetro aplicável; seletores de perfil controlam subparâmetros (p.ex. `fluteCount` só em coluna flautada, `ringCount` só em perfil que suporta anéis, `spokeCount` só em válvula com volante, `needleAngleDegrees` só se ponteiro existe). Se oculto mas necessário à execução, permanece válido. Editabilidade: ativo, não derivado, capacidade implementada; lock bloqueia randomização/restauração conforme política e não muda por troca silenciosa.
- Impacto padrão: valores dimensionais, topológicos e de posição = geometry; cor, `opacity`, `emissionStrength`, padrão gráfico em textura = material; mudanças que alteram modo alpha, material slot, representação de padrão/ornamento ou geometria junto = both conforme implementação. Padrão gráfico de textura não exige reconstruir malha. Marcar explicitamente exceções no schema real.
- Randomização: dimensões numéricas triangulares centradas no default efetivo, contagens discretas com pesos adequados; enum ponderado somente dentro de escolhas compatíveis; booleano e cor com política declarada; seletores de design fixos salvo comando explícito de variação; parâmetros derivados/inativos/não editáveis e locks sempre excluídos. Sub-seed por `generatorId`, versão, ID semântico da instância e chave, não ordem de montagem. Limite de tentativas conforme baseline (16) ou menor orçamento medido.
- O resolvedor usa interseção de limites e grafo de dependências acíclico. Precedência: schema base → arquétipo → perfil de design → preset → override autoral; derivados explicitamente definidos. Bloquear conflito de tipo, unidade, dependência, chave ou schema desconhecido. Dados antigos que não puderem ser interpretados devem gerar relatório/migração, nunca desaparecer sem aviso.

## 4. Materiais: biblioteca, papéis e regras de resolução

A biblioteca atual contém 20 presets. Manter seus IDs; abaixo estão materiais adicionais ou aliases de implementação propostos. Um preset não é uma cor fixa; resolve propriedades físicas aproximadas, pattern e slots. Intervalos PBR são heurísticas para assets de jogos, não medições laboratoriais. Color space: entrada HEX sRGB, conversão uma única vez na borda de renderização/export; parâmetros físicos lineares. Evitar iluminação e sombras pintadas diretamente nas texturas de autoria; mapas de detalhe/curvatura opcionais e documentados.

| ID sugerido / existente | Material | Roughness inicial (faixa) | Metalness inicial | Padrão / detalhes |
|---|---|---|---:|---|
| `wood-light` / `wood-dark` / `wood-rustic` / `wood-painted` (existentes) | madeiras e pintadas | 0,45–0,85 | 0 | veios orientados por peça, topo vs lateral, pintura com camada superficial |
| `wood-tropical` | aparência de madeira tropical | 0,40–0,75 | 0 | veios contrastantes; sem exigir espécie real protegida |
| `wood-laminated` | compensado/laminado estrutural | 0,45–0,75 | 0 | camadas visíveis nas bordas; direção coerente |
| `bamboo-natural` | bambu | 0,45–0,80 | 0 | fibras longitudinais e nós em tubos |
| `cane-woven` / `wicker-woven` | palhinha / vime | 0,55–0,90 | 0 | trama geométrica ou máscara alpha/normal em LOD2; não duplicar weaving geometry |
| `metal-steel` / `metal-iron` / `metal-painted` / `metal-oxidized` / `metal-chrome` (existentes) | aço, ferro, pintado, oxidado e cromo | 0,12–0,85 | 0–1 conforme camada | metal exposto ~1, tinta/óxido dielétrico ~0; migrar presets antigos sem modificar resultado silenciosamente |
| `metal-brass` | latão | 0,22–0,65 | 1 | escovado, polido ou patinado por máscara de condição |
| `metal-copper` | cobre | 0,25–0,65 | 1 | tons quentes, pátina opcional |
| `metal-bronze` | bronze | 0,28–0,75 | 1 | tom bronze, pátina localizada |
| `metal-aluminum` | alumínio | 0,20–0,55 | 1 | direção de escovação por peça |
| `metal-galvanized` | chapa galvanizada | 0,35–0,75 | 1 | textura de cristalização sutil |
| `plastic-molded` (existente) | plástico ABS/moldado | 0,20–0,70 | 0 | microtextura de molde, juntas de montagem |
| `plastic-acrylic` | acrílico translúcido | 0,10–0,45 | 0 | alpha/transmissão com fallback documentado, espessura de malha |
| `plastic-biopolymer` | bioplástico visual | 0,30–0,75 | 0 | variação de fibra, sem alegação de sustentabilidade real |
| `rubber-matte` | borracha | 0,65–0,95 | 0 | textura fina, bordas protetoras |
| `enamel-coated` | esmalte sobre corpo | 0,18–0,45 | 0 na camada | verniz e lascas controladas pela condição |
| `laminate-decorative` | laminado decorativo | 0,25–0,65 | 0 | máscara gráfica reutilizável (Memphis, mobiliário moderno) |
| `stone-marble` (existente) | mármore | 0,20–0,60 | 0 | veios e variação moderada |
| `stone-rough` | pedra bruta | 0,65–0,95 | 0 | grão/fissuras rasas, escala coerente |
| `concrete-cast` | concreto aparente | 0,65–0,95 | 0 | poros e marca de fôrma, sem substituir geometria |
| `ceramic-glazed` (existente) / `ceramic-terracotta` | cerâmica esmaltada/terracota | 0,18–0,90 | 0 | poros, vidrado ou superfície fosca |
| `fabric-woven` / `leather-grain` (existentes) | tecido e couro | 0,4–0,95 | 0 | costura e trama coerentes; estofamento modelado |
| `fabric-velvet` / `fabric-linen` | veludo e linho | 0,55–0,95 | 0 | sheen quando suportado, fallback por cor/roughness |
| `paper-fiber` | papel de difusor / fibra | 0,65–0,95 | 0 | fibras, translucidez visual com alpha e emissão separados |
| `display-glass` / `glass-clear` (existentes) / `glass-colored` | vidro de tela, claro ou colorido | 0,08–0,30 | 0 | reflexo, alpha ou transmissão suportada; vidro não é metal |
| `crystal-mineral` | cristal facetado | 0,10–0,50 | 0 | translucidez/emissão opcional por slot |
| `shell-nacre` | concha/madrepérola fictícia | 0,18–0,50 | 0 | iridescência quando suportada, fallback sem shader especial |
| `coral-simulated` | coral simulado | 0,55–0,90 | 0 | poros e estrutura ramificada, material sintético |
| `organic-membrane` | tecido orgânico fictício | 0,25–0,70 | 0 | membrana, nervuras/veios, sem gore; alpha opcional |
| `organic-fungal` | superfície fúngica fictícia | 0,45–0,90 | 0 | variação de chapéu/haste por slot, poros finos |
| `cork-natural`, `cardboard-kraft`, `stylized-craft`, `fantasy-ornate` (existentes) | compatibilidade | preservar defaults | preservar | não usar presets genéricos como desculpa para ignorar propriedades da superfície |

Registrar ID real apenas quando houver implementação (textura, adapter, schema e export), não inserir dezenas de aliases vazios. Variações de cor e acabamento são dados, não novos presets obrigatórios. Para material composto, mapear papéis: `body` (carcaça/superfície principal), `support` (estrutura), `trim` (moldura), `hardware` (fixação), `upholstery`, `lens`, `emissive`, `interior` e `pattern`. São papéis semânticos: resolver para `materialSlot` concreto de cada família/parte, preservando IDs legados. As quatro cores em cada ficha são sugestões de corpo, suporte, contraste e acento; não representam obrigatoriamente emissão. Escolher materiais por componente e função, não pintar todo o objeto com a mesma cor.

### 4.1. Regras de superfície e exportação

1. Resolver material base por slot, perfil de design, preset, override explícito, condição (máscaras não destrutivas), adapter artístico. O valor autoral não deve ser apagado pela estilização. Corrigir sobrescrita observada em `harmonizeRetroFuturistMaterial`; separar a paleta Atompunk do mecanismo geométrico.
2. PBR: materiais de metal exposto vs tinta, madeira, vidro e tecidos coerentes; não forçar metalness por estilo. Transparência em carcaças deve mostrar interior simplificado ou recipiente fechado. `opacity` não é transmissão física; no GLB preservar alphaMode, double-sided quando necessário e emissivo conforme capacidade do exportador. No OBJ documentar limitações do MTL; não prometer shader customizado.
3. PS1: quantização, textura de baixa resolução e tesselação adequada mantêm a estrutura e macroforma; traduzir detalhes pequenos em textura, não trocar design. Não assumir que visualização customizada de shader será exportada idêntica; testar e documentar fallback.
4. LOD0/1/2: reduzir segmentos, padrões pequenos, peças decorativas e custo, mas manter função, pontos de apoio e identificação estética. Nenhum LOD pode gerar partes soltas ou fechar uma abertura funcional sem regra explícita de proxy. Valores autorais ficam intactos.
5. Textura procedural: UV consistente, escala física, veios orientados; atlas, máscaras e cache por propriedades normalizadas e seed. Material e geometria têm budgets e invalidação separados.

## 5. Catálogo de componentes compartilhados

Cada componente é uma responsabilidade reutilizável: input tipado, `MeshData`, material roles, sockets/áreas protegidas, diagnóstico, partIds estáveis, política de LOD e testes headless. Pode ser raiz estrutural ou módulo filho conforme o plano, mas não os dois simultaneamente para a mesma função. Os números a seguir são **faixas iniciais propostas**, não um convite a sobrescrever limites legados. A notação `tipo.chave` identifica o schema do tipo; na receita a chave é namespaced pela instância. O catálogo inclui componentes a desenvolver; não marcar como implementados antes de comprovar.

### 5.1. `shell`

Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `wallThicknessMeters` | float | 0.001..0.15 | `0.012` | 0.001 |
| `cornerRadiusRatio` | float | 0..0.49 | `0.18` | 0.01 |
| `bulgeRatio` | float | 0..0.65 | `0.15` | 0.01 |
| `openingRatio` | float | 0.1..0.95 | `0.65` | 0.01 |
| `profile` | enum | rounded-rectangle, oval, teardrop, shell | `rounded-rectangle` | - |

**Encaixe e restrições:** envelope e contorno de abertura do pai; parede menor que metade da menor seção; folga de abertura e volume interno.

**Geração e LOD:** loft de seções, extrusão ou revolução; LOD reduz anéis e amostragem mantendo abertura e contorno estrutural.

**Papéis de material:** body, interior, edge.

**Reuso previsto:** `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean`.

### 5.2. `panel`

Painel estrutural, tampo, chapa, tábua ou lateral.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `thicknessMeters` | float | 0.002..0.4 | `0.025` | 0.001 |
| `cornerRadiusRatio` | float | 0..0.49 | `0.03` | 0.01 |
| `bevelRatio` | float | 0..0.45 | `0.08` | 0.01 |
| `profile` | enum | rectangle, rounded-rectangle, oval, trapezoid | `rectangle` | - |

**Encaixe e restrições:** superfície de apoio ou moldura; dimensões vêm da família; chanfro <= espessura/2 e distância às aberturas.

**Geração e LOD:** extrusão de contorno e recortes determinísticos; LOD reduz chanfro sem suprimir painel.

**Papéis de material:** face, edge, underside.

**Reuso previsto:** `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological`.

### 5.3. `segmented-panel`

Divisão de uma carcaça em painéis funcionais ou módulos substituíveis.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `rowCount` | int | 1..12 | `2` | 1 |
| `columnCount` | int | 1..12 | `3` | 1 |
| `gapMeters` | float | 0.001..0.06 | `0.005` | 0.001 |
| `reliefMeters` | float | 0..0.05 | `0.006` | 0.001 |
| `layout` | enum | grid, staggered, service-zones | `grid` | - |

**Encaixe e restrições:** superfície apta; células com largura/altura positiva; preservar regiões de serviço; limitar total a 64 células em preview inicial.

**Geração e LOD:** subdivisão UV/superfície local, placas ou sulcos; LOD2 sulcos em textura quando possível.

**Papéis de material:** panel, seam, accent.

**Reuso previsto:** `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `magipunk`.

### 5.4. `perimeter-trim`

Friso contínuo em borda real, não necessariamente metálico.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `widthMeters` | float | 0.001..0.08 | `0.012` | 0.001 |
| `depthMeters` | float | 0.001..0.05 | `0.006` | 0.001 |
| `profile` | enum | flat, rounded, beveled, fluted | `rounded` | - |
| `offsetMeters` | float | -0.015..0.015 | `0` | 0.001 |

**Encaixe e restrições:** caminho fechado ou aberto fornecido pelo suporte; largura <= faixa livre; junção sem z-fighting.

**Geração e LOD:** sweep com perfil fechado; LOD1 seção reduzida; LOD2 borda integrada ou máscara.

**Papéis de material:** trim.

**Reuso previsto:** `atompunk`, `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `baroque-rococo`, `elven`.

### 5.5. `pedestal-support`

Base central em pedestal, trompete ou disco.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `baseRadiusRatio` | float | 0.15..0.49 | `0.35` | 0.01 |
| `topRadiusRatio` | float | 0.08..0.45 | `0.18` | 0.01 |
| `flareRatio` | float | 0..1 | `0.6` | 0.01 |
| `profile` | enum | straight, trumpet, stepped, tapered | `trumpet` | - |

**Encaixe e restrições:** socket inferior e chão; altura derivada da família; raios relativos à menor largura útil; testar apoio.

**Geração e LOD:** revolução de perfil; LOD reduz segmentos mas preserva pé.

**Papéis de material:** support, base, trim.

**Reuso previsto:** `atompunk`, `dieselpunk`, `clean-futurism`, `y2k-futurism`, `brutalism`, `industrial`.

### 5.6. `turned-profile`

Peça torneada, eixo, pé ornamental, vaso, coluna curta.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `profile` | enum | cylinder, tapered, baluster, spool | `baluster` | - |
| `ringCount` | int | 0..8 | `3` | 1 |
| `bulgeRatio` | float | 0..0.6 | `0.22` | 0.01 |
| `ringWidthRatio` | float | 0.01..0.2 | `0.06` | 0.01 |

**Encaixe e restrições:** eixo e extremos; perfil positivo e contínuo; não ultrapassar envelope; altura fornecida.

**Geração e LOD:** revolução; LOD reduz anéis decorativos e segmentos.

**Papéis de material:** body, trim.

**Reuso previsto:** `steampunk`, `clockpunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological`.

### 5.7. `stepped-profile`

Degraus, volumes escalonados e cornijas geométricas.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `stepCount` | int | 1..8 | `3` | 1 |
| `stepDepthRatio` | float | 0.02..0.35 | `0.12` | 0.01 |
| `stepHeightRatio` | float | 0.02..0.35 | `0.12` | 0.01 |
| `orientation` | enum | ascending, descending, mirrored | `ascending` | - |

**Encaixe e restrições:** superfície ou suporte; soma dos degraus <= envelope; ajustar sem cortar apoio.

**Geração e LOD:** extrusão/loft por seções; LOD funde degraus pequenos mantendo macroforma.

**Papéis de material:** body, accent.

**Reuso previsto:** `art-deco`, `brutalism`, `memphis-design`, `dwarven`, `ancient-mythological`.

### 5.8. `column`

Coluna estrutural ou pedestal clássico.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `profile` | enum | plain, fluted, twisted, tapered | `plain` | - |
| `fluteCount` | int | 4..32 | `12` | 1 |
| `fluteDepthRatio` | float | 0..0.2 | `0.06` | 0.01 |
| `capitalStyle` | enum | none, simple, ionic-inspired, lotus-inspired | `simple` | - |

**Encaixe e restrições:** base e topo; flautas não atravessam núcleo; capital cabe sob carga visual.

**Geração e LOD:** revolução e perfis radiais; LOD reduz flautas e detalhe do capitel.

**Papéis de material:** shaft, capital, base.

**Reuso previsto:** `art-deco`, `ancient-mythological`, `aquatic-atlantean`.

### 5.9. `tube`

Tubo, arco, duto ou estrutura tubular curva.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `outerRadiusMeters` | float | 0.002..0.15 | `0.018` | 0.001 |
| `wallThicknessMeters` | float | 0.0005..0.04 | `0.002` | 0.0005 |
| `bendRadiusRatio` | float | 2..12 | `4` | 0.5 |
| `section` | enum | round, square, oval | `round` | - |

**Encaixe e restrições:** dois sockets ou trajetória derivada; espessura < raio; raio de curva >= bendRadiusRatio × raio externo; evitar auto-interseção.

**Geração e LOD:** sweep com frame de transporte paralelo; LOD reduz seção/curva mantendo terminais.

**Papéis de material:** tube, joint.

**Reuso previsto:** `steampunk`, `solarpunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `bauhaus`, `industrial`, `magipunk`.

### 5.10. `valve`

Válvula cenográfica com volante/alavanca e portas.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `bodyRadiusMeters` | float | 0.01..0.2 | `0.035` | 0.005 |
| `wheelRadiusRatio` | float | 0.5..2.5 | `1.2` | 0.05 |
| `spokeCount` | int | 3..10 | `5` | 1 |
| `handleType` | enum | wheel, lever | `wheel` | - |

**Encaixe e restrições:** duas portas alinhadas ao tubo; volante não intercepta outras partes; sem prometer vazão.

**Geração e LOD:** revolução, braços extrudados, montagem; LOD2 simplifica volante.

**Papéis de material:** body, handle, stem.

**Reuso previsto:** `steampunk`, `dieselpunk`, `industrial`.

### 5.11. `gear`

Engrenagem cenográfica ou mecanismo visual com passo compatível.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `toothCount` | int | 8..64 | `24` | 1 |
| `pitchRadiusMeters` | float | 0.008..0.3 | `0.045` | 0.001 |
| `thicknessMeters` | float | 0.002..0.08 | `0.012` | 0.001 |
| `boreRadiusRatio` | float | 0.08..0.65 | `0.28` | 0.01 |
| `toothProfile` | enum | involute-approx, trapezoid | `involute-approx` | - |

**Encaixe e restrições:** eixo central e plano; dentes não cruzam furo; em pares, módulo 2r/z comum, centros a soma dos raios primitivos (externas), fase de encaixe verificável.

**Geração e LOD:** perfil radial extrudado; LOD2 disco dentado simplificado; nunca simulação física implícita.

**Papéis de material:** gear, hub.

**Reuso previsto:** `steampunk`, `clockpunk`, `dwarven`, `magipunk`.

### 5.12. `axle`

Eixo e suporte de mecanismo.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `radiusMeters` | float | 0.001..0.08 | `0.008` | 0.001 |
| `lengthMeters` | float | 0.01..0.5 | `0.07` | 0.005 |
| `collarCount` | int | 0..4 | `2` | 1 |

**Encaixe e restrições:** socket central; comprimento suficiente para mancais e engrenagens; furo/eixo com folga coerente.

**Geração e LOD:** revolução; LOD reduz colares pequenos.

**Papéis de material:** shaft, collar.

**Reuso previsto:** `clockpunk`.

### 5.13. `spring`

Mola visual helicoidal ou espiral plana.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `coilRadiusMeters` | float | 0.005..0.12 | `0.022` | 0.001 |
| `wireRadiusMeters` | float | 0.0005..0.012 | `0.002` | 0.0005 |
| `turnCount` | int | 2..16 | `6` | 1 |
| `profile` | enum | helix, flat-spiral | `helix` | - |

**Encaixe e restrições:** suportes nas pontas; passo > 2× raio do arame salvo contato declarado; raio de fio < raio da mola.

**Geração e LOD:** sweep helicoidal/espiral; LOD2 cilindro estilizado ou omitir se apenas decorativa.

**Papéis de material:** spring.

**Reuso previsto:** `clockpunk`.

### 5.14. `cable`

Cabo flexível com terminais.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `radiusMeters` | float | 0.001..0.025 | `0.004` | 0.001 |
| `slackRatio` | float | 0..0.5 | `0.12` | 0.01 |
| `bendRadiusRatio` | float | 3..15 | `6` | 0.5 |
| `jacket` | enum | smooth, braided, ribbed | `smooth` | - |

**Encaixe e restrições:** portas inicial/final; caminho evita volumes protegidos; comprimento e folga derivados de percurso; sem cabo solto sem ponta fixada.

**Geração e LOD:** curva Bézier/spline e sweep; LOD reduz segmentos, mantém percurso.

**Papéis de material:** jacket, connector.

**Reuso previsto:** `cyberpunk`, `cassette-futurism`, `industrial-sci-fi`, `scrap-punk`.

### 5.15. `connector`

Plugue/porta e flange de encaixe técnico ou arcano.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `profile` | enum | round, rectangular, hexagonal | `round` | - |
| `radiusMeters` | float | 0.002..0.08 | `0.012` | 0.001 |
| `depthMeters` | float | 0.002..0.12 | `0.015` | 0.001 |
| `pinCount` | int | 0..12 | `3` | 1 |

**Encaixe e restrições:** socket com tipo, normal e orientação compatíveis; pinos dentro da face; união intencional.

**Geração e LOD:** revolução/extrusão e pinos; LOD simplifica pinos.

**Papéis de material:** housing, contact.

**Reuso previsto:** `cyberpunk`, `cassette-futurism`, `biopunk`, `industrial-sci-fi`, `magipunk`.

### 5.16. `fastener-array`

Rebites, parafusos, pregos ou pinos repetidos em juntas.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `fastenerType` | enum | rivet, screw, bolt, nail | `rivet` | - |
| `diameterMeters` | float | 0.002..0.045 | `0.008` | 0.001 |
| `protrusionMeters` | float | 0.0005..0.02 | `0.003` | 0.0005 |
| `spacingMeters` | float | 0.012..0.25 | `0.05` | 0.002 |
| `layout` | enum | edge, line, grid | `edge` | - |

**Encaixe e restrições:** linha ou região de junta; spacing >= diâmetro + folga; afastar da borda; máximo inicial 128 instâncias por componente.

**Geração e LOD:** instâncias/revolução simples; LOD1 reduz pequenos; LOD2 mapa de normal/albedo.

**Papéis de material:** hardware.

**Reuso previsto:** `steampunk`, `cyberpunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven`, `magipunk`.

### 5.17. `vent-grid`

Grade, veneziana, entrada de ar.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `slotCount` | int | 2..24 | `6` | 1 |
| `slotWidthRatio` | float | 0.1..0.8 | `0.45` | 0.01 |
| `recessMeters` | float | 0.001..0.06 | `0.008` | 0.001 |
| `slatAngleDegrees` | float | 0..60 | `15` | 1 |
| `layout` | enum | horizontal, vertical, radial | `horizontal` | - |

**Encaixe e restrições:** área de ventilação dentro de painel; manter margens; profundidade <= espaço livre interno.

**Geração e LOD:** recorte/extrusão com abertura real em LOD0 se necessário; LOD2 máscara/normal.

**Papéis de material:** frame, slat, recess.

**Reuso previsto:** `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `brutalism`, `industrial`.

### 5.18. `light-strip`

Indicador ou faixa emissiva com lente e alojamento.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `widthMeters` | float | 0.002..0.08 | `0.012` | 0.001 |
| `depthMeters` | float | 0.001..0.04 | `0.005` | 0.001 |
| `segmentCount` | int | 1..16 | `3` | 1 |
| `emissionStrength` | float | 0..4 | `0.8` | 0.05 |
| `profile` | enum | line, slot, dot | `slot` | - |

**Encaixe e restrições:** caminho ou painel; separação lente/estrutura; não atravessar região de serviço; emissão é material, não ponto de luz obrigatório.

**Geração e LOD:** sweep/extrusão; LOD2 máscara emissiva ou malha simples.

**Papéis de material:** housing, lens, emissive.

**Reuso previsto:** `atompunk`, `cyberpunk`, `solarpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `magipunk`.

### 5.19. `lens`

Lente, difusor, vidro de tela ou superfície translúcida.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `thicknessMeters` | float | 0.001..0.05 | `0.005` | 0.001 |
| `curvatureRatio` | float | 0..0.7 | `0.18` | 0.01 |
| `opacity` | float | 0.08..1 | `0.65` | 0.01 |
| `profile` | enum | flat, convex, concave, dome | `convex` | - |

**Encaixe e restrições:** aro/abertura, espessura cabe no rebaixo; manter área útil; opacidade é fallback para exportação, não transmissão física equivalente.

**Geração e LOD:** loft ou revolução; LOD simplifica tesselação, mantém superfície e modo alpha.

**Papéis de material:** lens, rim.

**Reuso previsto:** `atompunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `magipunk`, `aquatic-atlantean`.

### 5.20. `analog-dial`

Mostrador analógico cenográfico.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `radiusMeters` | float | 0.012..0.15 | `0.04` | 0.001 |
| `tickCount` | int | 4..48 | `12` | 1 |
| `needleAngleDegrees` | float | 0..360 | `90` | 1 |
| `faceProfile` | enum | round, rectangular | `round` | - |

**Encaixe e restrições:** superfície frontal; ponteiro dentro do dial, lente separada; textura original sem marcas.

**Geração e LOD:** revolução e ponteiro; LOD1/2 mostrador por textura.

**Papéis de material:** face, needle, bezel, lens.

**Reuso previsto:** `atompunk`, `steampunk`, `dieselpunk`, `cassette-futurism`, `clockpunk`.

### 5.21. `control-panel`

Interface com controles táteis, tela, indicadores.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `buttonRows` | int | 1..6 | `2` | 1 |
| `buttonColumns` | int | 1..12 | `4` | 1 |
| `buttonHeightMeters` | float | 0.001..0.02 | `0.004` | 0.001 |
| `displayAreaRatio` | float | 0..0.8 | `0.25` | 0.01 |
| `layout` | enum | keys, dials, mixed | `keys` | - |

**Encaixe e restrições:** painel frontal; botões não invadem tela; espaço por botão e margem positivos; até 48 controles no preview.

**Geração e LOD:** painel, extrusão de teclas/mostradores; LOD2 atlas/textura para teclas pequenas.

**Papéis de material:** face, keys, display, indicator.

**Reuso previsto:** `cyberpunk`, `cassette-futurism`, `y2k-futurism`, `magipunk`.

### 5.22. `solar-panel`

Painel fotovoltaico cenográfico com suporte.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `widthMeters` | float | 0.08..2 | `0.35` | 0.01 |
| `heightMeters` | float | 0.08..2 | `0.5` | 0.01 |
| `tiltDegrees` | float | 0..75 | `25` | 1 |
| `rowCount` | int | 1..12 | `4` | 1 |
| `columnCount` | int | 1..12 | `3` | 1 |

**Encaixe e restrições:** socket solar-mount; dimensionar suporte e evitar colisão com cabeça/arm; células não excedem área; <= 64 células em preview.

**Geração e LOD:** painel e moldura, células em textura/mesh; LOD2 textura.

**Papéis de material:** frame, cell, support.

**Reuso previsto:** `solarpunk`.

### 5.23. `woven-surface`

Palhinha, vime, fibras, tecido estrutural trançado.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `fiberDiameterMeters` | float | 0.001..0.02 | `0.004` | 0.001 |
| `spacingMeters` | float | 0.003..0.05 | `0.009` | 0.001 |
| `pattern` | enum | plain, twill, cane-hex | `plain` | - |
| `tensionRatio` | float | 0.2..1 | `0.8` | 0.05 |
| `sagRatio` | float | 0..0.18 | `0.035` | 0.005 |

**Encaixe e restrições:** moldura fechada e pontos de borda; espaçamento >= diâmetro conforme padrão; curvatura não invade assento; evitar custo excessivo.

**Geração e LOD:** curvas entrelaçadas com cruzamentos alternados; LOD1 amostragem menor; LOD2 textura alpha/normal com moldura.

**Papéis de material:** fiber, frame.

**Reuso previsto:** `solarpunk`, `scandinavian`, `japandi`, `rustic-farmhouse`, `brazilian-modernism`, `elven`, `fairy-fantasy`.

### 5.24. `upholstery`

Estofamento, almofada, couro tensionado.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `cushionThicknessMeters` | float | 0.005..0.25 | `0.045` | 0.005 |
| `seamCount` | int | 0..12 | `2` | 1 |
| `roundnessRatio` | float | 0..0.5 | `0.25` | 0.01 |
| `tensionRatio` | float | 0.2..1 | `0.8` | 0.05 |
| `profile` | enum | flat, tufted, sling, segmented | `flat` | - |

**Encaixe e restrições:** seat-top ou back-anchor; respeitar altura útil medida até superfície final; costura não protrui excessivamente.

**Geração e LOD:** loft, costuras curvas/relevo; LOD2 silhueta + textura.

**Papéis de material:** fabric, seam, backing.

**Reuso previsto:** `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven`.

### 5.25. `ornament`

Motivo decorativo integrado, repetição e simetria.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `motif` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | `geometric` | - |
| `densityRatio` | float | 0..1 | `0.35` | 0.05 |
| `scaleRatio` | float | 0.05..0.8 | `0.25` | 0.01 |
| `reliefDepthMeters` | float | 0.0005..0.04 | `0.004` | 0.0005 |
| `symmetry` | enum | none, bilateral, radial | `bilateral` | - |

**Encaixe e restrições:** região de decoração definida por pai; repetir sem sobrepor; preservar abertura e pegada.

**Geração e LOD:** sweep/extrusão/relevo em superfície; LOD2 bake normal/albedo ou omissão controlada.

**Papéis de material:** ornament, backing.

**Reuso previsto:** `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean`.

### 5.26. `carved-relief`

Entalhe/baixo-relevo em superfície sólida.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `motif` | enum | floral, leaf, scroll, geometric, fluted, wave, classical | `geometric` | - |
| `depthMeters` | float | 0.0005..0.04 | `0.004` | 0.0005 |
| `spacingRatio` | float | 0.05..0.6 | `0.2` | 0.01 |
| `mode` | enum | raised, recessed | `raised` | - |

**Encaixe e restrições:** superfície e espessura disponível; profundidade < espessura útil; recorte exige operação robusta ou textura declarada.

**Geração e LOD:** relevo paramétrico/CSG seletivo ou normal map; LOD reduz detalhe.

**Papéis de material:** relief, body.

**Reuso previsto:** `art-nouveau`, `brutalism`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean`.

### 5.27. `crystal`

Cristal simples ou agrupamento ornamental/energético.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `radiusMeters` | float | 0.008..0.35 | `0.04` | 0.002 |
| `heightRatio` | float | 0.5..5 | `2` | 0.1 |
| `facetCount` | int | 3..12 | `6` | 1 |
| `clusterCount` | int | 1..7 | `1` | 1 |
| `emissionStrength` | float | 0..4 | `0.8` | 0.05 |

**Encaixe e restrições:** base em receptáculo ou suporte; agrupamento sem sobreposição indevida; altura relativa ao raio; não exigir suspensão sem perfil.

**Geração e LOD:** extrusão/facetas e ponta; LOD mantém facetas macro e reduz cluster decorativo.

**Papéis de material:** crystal, socket.

**Reuso previsto:** `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `magipunk`, `aquatic-atlantean`.

### 5.28. `branch-frame`

Estrutura orgânica ramificada.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `branchCount` | int | 2..12 | `4` | 1 |
| `depth` | int | 1..3 | `2` | 1 |
| `baseRadiusMeters` | float | 0.006..0.2 | `0.035` | 0.002 |
| `taperRatio` | float | 0.25..0.85 | `0.58` | 0.02 |
| `branchAngleDegrees` | float | 15..75 | `40` | 1 |
| `curvatureRatio` | float | 0..0.8 | `0.45` | 0.05 |

**Encaixe e restrições:** nós conectados e regiões de apoio; raio filho reduzido; limite inicial 64 ramos efetivos; validar suporte e vazios.

**Geração e LOD:** grafo com sweep e junções; LOD reduz ramificação secundária mantendo tronco e suporte.

**Papéis de material:** branch, node.

**Reuso previsto:** `solarpunk`, `biopunk`, `art-nouveau`, `brazilian-modernism`, `elven`, `fairy-fantasy`, `aquatic-atlantean`.

### 5.29. `membrane`

Membrana/tela orgânica ou superfície flexível fictícia.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `thicknessMeters` | float | 0.001..0.04 | `0.004` | 0.001 |
| `tensionRatio` | float | 0.2..1 | `0.7` | 0.05 |
| `curvatureRatio` | float | 0..0.8 | `0.35` | 0.05 |
| `ribCount` | int | 0..12 | `5` | 1 |
| `opacity` | float | 0.08..1 | `0.75` | 0.01 |

**Encaixe e restrições:** contorno de suporte, pontos de fixação; validar espessura e orientação; recipiente exige fechamento e estanqueidade geométrica.

**Geração e LOD:** superfície paramétrica/loft; SDF apenas futuro quando justificado; LOD reduz amostragem.

**Papéis de material:** membrane, ribs.

**Reuso previsto:** `biopunk`, `fairy-fantasy`, `aquatic-atlantean`.

### 5.30. `planter`

Jardineira e suporte de vegetação integrado.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `widthMeters` | float | 0.08..1.2 | `0.35` | 0.01 |
| `depthMeters` | float | 0.08..0.8 | `0.22` | 0.01 |
| `heightMeters` | float | 0.08..0.8 | `0.25` | 0.01 |
| `plantDensityRatio` | float | 0..1 | `0.35` | 0.05 |
| `plantForm` | enum | herb, leafy, vine | `leafy` | - |

**Encaixe e restrições:** socket com apoio e volume protegido; substrato e plantas fora de assento e portas; não depender de FloraGen inicialmente.

**Geração e LOD:** recipiente e vegetação simplificada procedural; LOD reduz folhas; vegetação opcional.

**Papéis de material:** container, soil, plant.

**Reuso previsto:** `solarpunk`, `fairy-fantasy`.

### 5.31. `repair-patch`

Remendo de reparo visual, independente de dano automático.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `widthRatio` | float | 0.05..0.6 | `0.25` | 0.01 |
| `heightRatio` | float | 0.05..0.6 | `0.22` | 0.01 |
| `thicknessMeters` | float | 0.001..0.04 | `0.004` | 0.001 |
| `offsetMeters` | float | 0..0.02 | `0.002` | 0.001 |
| `shape` | enum | rectangular, irregular, strap | `irregular` | - |

**Encaixe e restrições:** região de reparo e fasteners; afastamento de superfície suficiente sem flutuar; fixação precisa; não bloquear aberturas.

**Geração e LOD:** contorno extrudado/projetado; LOD2 máscara de reparo se decorativo.

**Papéis de material:** patch, hardware.

**Reuso previsto:** `scrap-punk`, `dark-fantasy`.

### 5.32. `hinge`

Dobradiça e pivô de tampa/porta.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `leafWidthMeters` | float | 0.008..0.12 | `0.035` | 0.001 |
| `pinRadiusMeters` | float | 0.001..0.018 | `0.004` | 0.001 |
| `knuckleCount` | int | 2..7 | `3` | 1 |
| `profile` | enum | strap, butt, concealed | `butt` | - |

**Encaixe e restrições:** eixo de movimento fornecido pelo pai; folhas ligadas aos dois lados; não duplicar parâmetro doorAngleDegrees.

**Geração e LOD:** extrusão/revolução; LOD reduz segmentos mantendo eixo.

**Papéis de material:** leaf, pin.

**Reuso previsto:** `steampunk`, `clockpunk`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dwarven`, `dark-fantasy`.

### 5.33. `handle`

Puxador, pegador ou alça funcional.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `lengthMeters` | float | 0.02..0.5 | `0.12` | 0.005 |
| `clearanceMeters` | float | 0.005..0.12 | `0.035` | 0.001 |
| `thicknessMeters` | float | 0.002..0.045 | `0.012` | 0.001 |
| `profile` | enum | bar, loop, recessed, knob | `bar` | - |

**Encaixe e restrições:** um ou dois sockets no painel móvel; clearance medido da face; não intersectar área de abertura.

**Geração e LOD:** sweep/revolução ou cavidade de pega; LOD mantém silhueta.

**Papéis de material:** handle, mount.

**Reuso previsto:** `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological`.

### 5.34. `latch`

Trava, fecho ou fechadura cenográfica.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `widthMeters` | float | 0.01..0.15 | `0.045` | 0.001 |
| `heightMeters` | float | 0.01..0.2 | `0.055` | 0.001 |
| `profile` | enum | hasp, clasp, buckle, magnetic-look | `clasp` | - |
| `isDecorativelyLocked` | bool | false, true | `false` | - |

**Encaixe e restrições:** socket de encontro tampa/corpo; se fechado, peças alinhadas; não impedir movimento sem diagnóstico.

**Geração e LOD:** extrusão/montagem; LOD reduz mecanismo decorativo.

**Papéis de material:** body, catch.

**Reuso previsto:** `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven`, `dark-fantasy`.

### 5.35. `lantern`

Luminária, lanterna ou cabeçote com moldura/difusor.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `radiusMeters` | float | 0.025..0.45 | `0.11` | 0.005 |
| `heightRatio` | float | 0.5..4 | `1.6` | 0.05 |
| `frameCount` | int | 3..12 | `4` | 1 |
| `profile` | enum | round, angular, floral, pointed | `angular` | - |
| `emissionStrength` | float | 0..4 | `0.75` | 0.05 |

**Encaixe e restrições:** head-mount, parede ou suspensão; difusor contido e acessível; emissão sem iluminação dinâmica obrigatória.

**Geração e LOD:** revolução/extrusão/sweep; LOD reduz divisões mas mantém corpo.

**Papéis de material:** frame, diffuser, emitter.

**Reuso previsto:** `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean`.

### 5.36. `pointed-arch`

Arco ogival e moldura superior.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `riseRatio` | float | 0.3..1.8 | `0.85` | 0.05 |
| `frameWidthRatio` | float | 0.02..0.2 | `0.08` | 0.01 |
| `profile` | enum | lancet, equilateral, flattened | `lancet` | - |

**Encaixe e restrições:** vão no plano de fachada; curva encontra apoios; altura + rise cabe no envelope.

**Geração e LOD:** dois arcos ou curvas simétricas, sweep; LOD reduz pontos.

**Papéis de material:** frame.

**Reuso previsto:** `gothic`, `dark-fantasy`.

### 5.37. `tracery`

Traceria de vãos góticos e padrões de vitral.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `motif` | enum | lancet, quatrefoil, rose | `quatrefoil` | - |
| `divisionCount` | int | 3..12 | `6` | 1 |
| `barWidthRatio` | float | 0.02..0.15 | `0.06` | 0.01 |

**Encaixe e restrições:** dentro de abertura e moldura; barras conectam-se e mantêm espaços positivos.

**Geração e LOD:** curvas, interseções controladas e extrusão; LOD2 desenho + moldura.

**Papéis de material:** frame, glass.

**Reuso previsto:** `gothic`.

### 5.38. `joinery`

Encaixe de madeira visual, pino, espiga ou junta.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `jointType` | enum | tenon, dowel, half-lap, dovetail | `tenon` | - |
| `depthRatio` | float | 0.1..0.75 | `0.35` | 0.05 |
| `clearanceMeters` | float | 0.0005..0.008 | `0.001` | 0.0005 |
| `exposedRatio` | float | 0..1 | `0.3` | 0.05 |

**Encaixe e restrições:** duas faces compatíveis; profundidade relativa a espessura do suporte; não criar fendas soltas.

**Geração e LOD:** recorte/peças paramétricas quando robusto; representação por sulco em LOD2.

**Papéis de material:** wood, joint.

**Reuso previsto:** `japandi`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`.

### 5.39. `tapered-leg`

Pé inclinado, afunilado ou esculpido.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `taperRatio` | float | 0.1..1 | `0.55` | 0.05 |
| `tiltDegrees` | float | 0..30 | `10` | 1 |
| `curvatureRatio` | float | 0..0.75 | `0.1` | 0.05 |
| `profile` | enum | round, square, cabriole, laminated | `round` | - |

**Encaixe e restrições:** socket inferior + ground contact; altura derivada; pés não cruzam apoio ou área útil.

**Geração e LOD:** loft/sweep de perfil; LOD preserva contato e inclinação.

**Papéis de material:** support, foot.

**Reuso previsto:** `mid-century-modern`, `memphis-design`, `scandinavian`, `baroque-rococo`, `rustic-farmhouse`, `brazilian-modernism`.

### 5.40. `coopered-staves`

Aduelas e aros de tonel; não pertencem ao estilo artístico.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `staveCount` | int | 6..36 | `16` | 1 |
| `staveGapMeters` | float | 0..0.008 | `0.001` | 0.001 |
| `bandCount` | int | 1..6 | `3` | 1 |
| `bandWidthMeters` | float | 0.008..0.12 | `0.035` | 0.002 |

**Encaixe e restrições:** perfil radial da família, tampa e fundo; largura de aro cabe no perfil; não duplicar chaves existentes do barril na migração.

**Geração e LOD:** painéis curvos + aros por revolução; LOD2 representa juntas por textura.

**Papéis de material:** stave, band, interior.

**Reuso previsto:** `medieval`.

### 5.41. `rope`

Corda cenográfica, alça ou amarração.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `radiusMeters` | float | 0.002..0.035 | `0.008` | 0.001 |
| `twistPitchRatio` | float | 2..12 | `5` | 0.5 |
| `slackRatio` | float | 0..0.6 | `0.1` | 0.05 |

**Encaixe e restrições:** extremos fixados, percurso não cruza peça; comprimento derivado; não simular resistência.

**Geração e LOD:** sweep + textura de torção; LOD2 tubo simples.

**Papéis de material:** fiber.

**Reuso previsto:** `medieval`.

### 5.42. `fluid-volume`

Líquido ou gel visual contido.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `fillRatio` | float | 0..1 | `0.65` | 0.01 |
| `opacity` | float | 0.08..1 | `0.65` | 0.01 |
| `emissionStrength` | float | 0..4 | `0` | 0.05 |

**Encaixe e restrições:** interior do recipiente derivado; nível horizontal no referencial de gravidade; preservar margem superior; não duplicar fillRatio de garrafa.

**Geração e LOD:** malha interna recortada ao perfil; LOD preserva nível.

**Papéis de material:** fluid.

**Reuso previsto:** `biopunk`.

### 5.43. `graphic-pattern`

Padrão gráfico abstrato para superfície.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `motif` | enum | dots, stripes, zigzag, confetti, checker, terrazzo | `confetti` | - |
| `scaleRatio` | float | 0.02..0.6 | `0.18` | 0.01 |
| `rotationDegrees` | float | 0..360 | `0` | 5 |
| `densityRatio` | float | 0..1 | `0.45` | 0.05 |

**Encaixe e restrições:** região UV, recorte em bordas e máscara de áreas funcionais; padrões sem marcas.

**Geração e LOD:** textura procedural original, sem geometria extra; LOD controla resolução.

**Papéis de material:** pattern, base.

**Reuso previsto:** `memphis-design`.

### 5.44. `glyph-pattern`

Padrão simbólico ficcional ou motivo cultural explicitamente selecionado.

| Chave | Tipo | Faixa / escolhas | Default base | Step |
|---|---|---|---|---|
| `motif` | enum | fictional-runes, arcane-circuit, classical-geometry, egyptian-inspired | `fictional-runes` | - |
| `scaleRatio` | float | 0.03..0.5 | `0.15` | 0.01 |
| `densityRatio` | float | 0..1 | `0.3` | 0.05 |
| `emissionStrength` | float | 0..4 | `0` | 0.05 |

**Encaixe e restrições:** região UV/superfície; símbolos não alegam tradução histórica; limitar emissão à máscara.

**Geração e LOD:** textura/relevo raso, LOD preserva grandes símbolos.

**Papéis de material:** pattern, emissive.

**Reuso previsto:** `high-fantasy`, `dark-fantasy`, `ancient-mythological`, `magipunk`.

## 6. Composição, aplicação e validação de um perfil

### 6.1. Exemplo integrado — cadeira Atompunk → Steampunk → Atompunk

1. Entrada: cadeira, assento de 0,52 × 0,48 m e altura útil 0,45 m, estilo artístico `realistic-pbr`, seed estável, design `atompunk`, arquétipo cápsula. As medidas são exemplos, validar com schema atual. Usuário trava largura e altura.
2. Resolver família + arquétipo + design + componentes ativos (carcaça, pedestal, estofado e friso). Friso possui largura sugerida 0,012 m; se não cabe, diagnóstico ou default derivado. Não adicionar luz a uma cadeira doméstica só porque está na lista.
3. Usuário muda a largura do friso e a cor do assento. Salvar preferências por design/arquétipo/instância; o material resolver deve usar a cor do usuário, não a paleta fixa.
4. Trocar para `steampunk`. Preservar medidas compartilhadas e locks; escolher arquétipo permitido (p.ex. quatro pés de madeira e suporte), informar mudança estrutural quando cápsula incompatível. Material específico e ornamentos mudam; não importar friso cromado ou luz indiscriminadamente. Aplicar engrenagem apenas se o preset possui mecanismo e encaixe de eixo.
5. Voltar para `atompunk`. Restaurar valores anteriores da cápsula, friso e material sem descartar ajustes compartilhados válidos. Não modificar seeds de componentes preservados.
6. Trocar representação para `retro-ps1`. A mesma cadeira continua cápsula, não volta a quatro pés; reduzir a tesselação e representar detalhe pequeno em textura. Receitas e valores autorais permanecem.

### 6.2. Planos de composição: obrigação de comportamento real

O design registry deve oferecer regras declarativas de seleção, não montar malha diretamente. O resolvedor produz plano com `partId`, `parentId`, `componentType`, versão, `instanceId`, `attachmentId`, slots de material, parâmetros resolvidos, regiões proibidas, dependências e prioridade (`structural`, `functional`, `decorative`). O gerador headless executa topologicamente. Não implantar árvore ECS genérica ou sistema de plugins externo antes de necessidade comprovada.

Exemplo: para `street.street-light` + `solarpunk` + braço curvo, a haste e a base são estrutura obrigatória; cabeça de iluminação é obrigatória para a função; painel solar é obrigatório somente no preset solar; suporte do painel e conectores exigidos por esse módulo devem ser gerados junto dele. Plantas são opcionais, com jardineira própria. O painel deve encontrar `solar-mount`, preservar a faixa livre da cabeça, validar inclinação e atualizar encaixes com alteração da altura/alcance do braço. Se não cabe, retornar diagnóstico, não gerar painel flutuante.

Exemplo: `containers.barrel` + `medieval` exige aduelas e aros se arquétipo aduelado. `atompunk` + cápsula exige carcaça e tampa em vez de aduelas. Se ambos compartilham `heightMeters` e `endRadiusMeters`, preservá-los; `staveCount` deixa de ser ativo na cápsula. O PS1 não decide a topologia.

### 6.3. Encaixes, áreas protegidas e colisão

- Sockets tipados em coordenadas locais, normal, tangente, transform, região disponível, capacidade por tipo, tolerância, volume reservado e IDs estáveis. Recalcular em espaço de mundo considerando hierarquia e poses; impedir ciclos de pais, IDs repetidos, componentes órfãos, dimensões NaN/Inf e escalas negativas não previstas.
- Broad phase por AABB; verificar narrow phase quando relevante (OBB, distância de superfícies, segmentos e/ou BVH conforme necessidade e orçamento). Interseção intencional em junta, solda, encaixe ou volume de contato deve ser declarada. Não confundir qualquer sobreposição de AABB com colisão de malha real. Reservar folgas de abertura de porta, gaveta, tampa e cabos, apoio de usuários, display, empilhamento, superfície útil, ventilação e pega.
- Componentes opcionais seguem busca limitada e determinística: ajustar apenas valores derivados ou não travados dentro de intervalo autorizado; tentar socket alternativo compatível; omitir com aviso quando explicitamente opcional; falhar para componente necessário. Jamais omitir silenciosamente um controle ativado. CSG somente quando recortes exigirem, testar manifold, normals, UV e performance. Superfície implícita/SDF é técnica futura para orgânicos, não dependência P0.
- `AssetConnector`, `SupportSurface`, `BoundingBox3D`, colisores e contatos existentes devem ser ampliados sem perder exportação e inspeção. Verificar se bounds atuais já aplicam transform do pai corretamente; não inferir de bounds locais. Para grounding, usar tolerância de contrato existente (2 mm na árvore auditada) apenas para assets apoiados no solo; montagem mural/suspensa precisa de regra própria.

### 6.4. Geração incremental e desempenho

- UI e comandos devem consumir um único schema efetivo; controles alteram candidato transacional e retornam snapshot válido ou diagnóstico com `path`, `relatedPaths`, `message` e `hint`. Não alterar diretamente o mesh em clique fora da API.
- Cache por receita resolvida e componente, versão e dependências; não incluir métricas de tempo no hash determinístico. Atualização de cor/roughness/padrão sem topologia não deve invalidar malha. Quando uma dimensão muda, recomputar sockets, partes dependentes e metadados. Usar debounce/coalescência, token de revisão, cancelamento de trabalho obsoleto e dispose do recurso após último consumidor. Web Worker apenas após medir necessidade e custo de serialização.
- Limites indicativos de componentes neste documento são caps iniciais, não objetivos de complexidade de cada asset. Não multiplicar 64 ramos × 64 enfeites × 128 rebites. Orçamento por asset e por LOD; usar testes para draw calls, triângulos, partes, memória e tempos. Manter compatibilidade com hardware modesto e GitHub Pages.

## 7. Testes, gates e critérios de aceite para todos os estilos

- Gate de contrato: IDs únicos, versões, defaults válidos, enum choices compatíveis, schema sem dependências circulares, nenhum campo com significado duplicado, relação perfil→componente→parâmetro válida. Nenhum módulo `planned` aparece como gerável. Testar `family.describe` contextual e `recipe.patch` com sucesso/falha.
- Gate funcional: pelo menos três presets de referência distintos por perfil de família que se declara implementado, incluindo variante padrão e limites representativos (o número de presets deve corresponder às variantes que fazem sentido naquela família). Todos os 12 geradores e presets legados continuam utilizáveis; não exigir que todos os 34 estilos cubram 12 famílias.
- Gate de identidade: renderizar clay, PBR e o estilo artístico alternativo suportado, lado a lado. Conferir sinais formais da ficha, silhueta, proporções e hierarquia. Testar cores autorais neutras e desligar emissão; identidade não pode desaparecer. Rejeitar reskin sem topologia/módulo coerente quando a ficha exige mudança estrutural.
- Gate de parâmetros: testar mínimo, default e máximo admissível; verificar efeito de cada controle em geometria/material/plano; esconder ou bloquear não aplicáveis; ida e volta de design com locks, valores inativos, presets e undo/redo se já suportado. Propriedade semântica única de medidas e materiais.
- Gate de determinismo: seed fixa reproduz bytes ou hash estável da malha e materiais normalizados, excluindo tempo/IDs não determinísticos; componente opcional não perturba outros. Testar randomização com valores travados, extremos e incompatibilidades.
- Gate geométrico: índices dentro do buffer, posições/normais/UV finitos, winding, triângulos degenerados, contatos, bounds e transform, encaixes, região funcional, ausência de interseções não declaradas. Testar poses de partes móveis e LOD0/1/2; preservar macroforma e metadados.
- Gate de material/export: override de usuário visível, condição independente, alpha e emissão, slots, pivôs, GLB/OBJ/JSON/HTML e migração V1→V2; round-trip, documentação de fallback para representações artísticas e efeitos customizados. Verificar import de receitas desconhecidas/versões futuras sem perda silenciosa.
- Gate de engenharia: `npm run typecheck`, `npm test`, `npm run build` e navegador WebGL real quando possível; testes de arquitetura/imports, CI e budgets do projeto. Respeitar CC-01 a CC-18 e limites de revisão de `docs/CLEAN_CODE.md` (40 linhas úteis por função, complexidade >10, arquivo >350, mais de 4 args posicionais, 3 níveis de aninhamento como gatilhos de revisão, não metas mecânicas). Código sem abreviações, uma responsabilidade, sem duplicar lógica. Registrar evidências e limitações.
- Gate cultural e visual: design histórico exige fontes por variante se alegar fidelidade; fantasia deve ser rotulada. Pranchas geradas não provam existência histórica. Não reproduzir marcas, objetos autorais ou símbolos reais sem contexto/licença.

### 7.1. Ordem de implementação

Seguir a especificação de refatoração R0–R18. Congelar baseline e validar migrações antes de ampliar estilos. Primeiro separar Atompunk do estilo artístico e consolidar a fundação; usar cadeira, monitor e poste como pilotos. Em seguida Steampunk, Cyberpunk e Solarpunk para exercitar tubos/engrenagens, painéis/cabos e trançado/painel solar. Validar os módulos com mais de um consumidor real quando possível. P2 e P3 entram sob demanda, sem criar pastas vazias ou stubs. As prioridades das fichas mantêm o roadmap anterior, não indicam popularidade.

### 7.2. Modelo de evidência para cada perfil

```text
Design: <id>@<version>
Família / arquétipo / variante: <ids>
Estado de suporte: planned | experimental | implemented | unsupported
Seed e receitas de teste: <paths>
Componentes requeridos: <ids> | opcionais: <ids>
Parâmetros e materiais ativos: <schema gerado e snapshot>
Testes: <comandos e resultados efetivamente obtidos>
Visual: <capturas clay, PBR, LODs e estilo artístico alternativo>
Métricas: <hardware, ambiente, tempo, triângulos, draw calls>
Exportação/round-trip: <evidências e limitações>
Pendências: <diagnósticos, incompatibilidades, issues>
```

## 8. Fontes técnicas e visuais

- Projeto: https://github.com/raillen/propcraft/blob/main/AGENTS.md · https://github.com/raillen/propcraft/blob/main/docs/CLEAN_CODE.md · https://github.com/raillen/propcraft/blob/main/docs/ARCHITECTURE.md · https://github.com/raillen/propcraft/blob/main/src/model/assets/contract.ts · https://github.com/raillen/propcraft/blob/main/src/model/assets/parameter-schema.ts · https://github.com/raillen/propcraft/blob/main/src/generators/shared/retro-futurist.ts · https://github.com/raillen/propcraft/blob/main/src/generators/shared/assembly.ts · https://github.com/raillen/propcraft/blob/main/tests/retro-futurist-style.test.ts.
- Referências institucionais adicionais aparecem nas fichas pertinentes. As definições de ficção são direção de arte proposta para PropCraft; não alegam uma definição universal de subgêneros. Valores, faixas e componentes são decisões propostas de engenharia, não extrações de acervos.
- Referências de imagem: coleção de 34 pranchas de brainstorm fornecida separadamente. Descompactar em `references/` ao lado dos contratos, ou manter a coleção em um diretório de documentação local e ajustar caminhos. Não adicionar PNGs originais ao bundle de produção. O ZIP de contratos contém documentos, não duplica as imagens.


---

# 9. Índice e matriz dos 34 contratos

C = candidato coerente; A = adaptação significativa; N = não recomendado. Não representa implementação.

| Design | Cadeira | Mesa | Estante | Armário | Monitor | Geladeira | Barril | Garrafa | Caixa | Banco de praça | Lixeira urbana | Poste |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Atompunk / Space Age | C | C | C | C | C | C | C | C | C | C | C | C |
| Steampunk | C | C | C | C | A | A | C | C | C | C | C | C |
| Cyberpunk | C | C | C | C | C | C | C | C | C | C | C | C |
| Solarpunk | C | C | C | C | C | C | C | C | C | C | C | C |
| Dieselpunk | C | C | C | C | A | C | C | C | C | C | C | C |
| Cassette Futurism | C | C | C | C | C | C | C | C | C | C | C | C |
| Biopunk | A | A | A | A | C | C | C | C | C | A | A | C |
| Clockpunk | C | C | C | C | N | A | C | C | C | C | C | C |
| Clean Futurism | C | C | C | C | C | C | C | C | C | C | C | C |
| Industrial Sci-Fi / Used Future | C | C | C | C | C | C | C | C | C | C | C | C |
| Y2K Futurism | C | C | C | C | C | C | C | C | C | C | C | C |
| Scrap Punk / Pós-apocalíptico | C | C | C | C | C | C | C | C | C | C | C | C |
| Art Déco | C | C | C | C | A | C | C | C | C | C | C | C |
| Art Nouveau | C | C | C | C | A | A | C | C | C | C | C | C |
| Brutalismo | C | C | C | C | A | A | A | A | C | C | C | C |
| Bauhaus | C | C | C | C | A | A | C | C | C | C | C | C |
| Mid-Century Modern | C | C | C | C | C | C | C | C | C | C | C | C |
| Memphis Design | C | C | C | C | C | C | C | C | C | C | C | C |
| Escandinavo | C | C | C | C | C | C | C | C | C | C | C | C |
| Japandi | C | C | C | C | A | C | C | C | C | C | C | C |
| Barroco / Rococó | C | C | C | C | A | A | A | C | C | C | A | C |
| Gótico | C | C | C | C | N | A | C | C | C | C | C | C |
| Industrial | C | C | C | C | C | C | C | C | C | C | C | C |
| Rústico / Farmhouse | C | C | C | C | A | C | C | C | C | C | C | C |
| Modernismo brasileiro | C | C | C | C | A | A | C | C | C | C | C | C |
| Medieval | C | C | C | C | N | A | C | C | C | C | C | C |
| High Fantasy | C | C | C | C | A | A | C | C | C | C | A | C |
| Élfico | C | C | C | C | A | A | A | C | C | C | A | C |
| Anão / Dwarven | C | C | C | C | A | A | C | C | C | C | C | C |
| Dark Fantasy | C | C | C | C | A | A | C | C | C | C | A | C |
| Fairy Fantasy | C | C | C | C | N | A | C | C | C | C | A | C |
| Mitológico / Civilizações antigas | C | C | C | C | N | A | C | C | C | C | A | C |
| Magipunk / Arcanepunk | C | C | C | C | A | A | C | C | C | C | C | C |
| Aquático / Atlante | C | C | C | C | A | A | C | C | C | C | A | C |

Total: 408 combinações conceituais (353 C, 50 A, 5 N).

# 10. Contratos individuais

## 01. Atompunk / Space Age — `atompunk`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `01_atompunk_space_age.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Cápsulas ovais, transições tangentes, pés trompete, volumes envolventes e friso contínuo acompanhando a silhueta. Proporções de eletrodoméstico e mobiliário de 1950–1970 imaginando a era espacial.

**Variantes editoriais sugeridas:** domestic-streamline, orbital-pod, diner-chrome. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Priorizar um volume principal arredondado e um suporte coerente; friso acompanha uma borda real, indicador luminoso apenas em equipamento; superfícies lisas são intencionais.

**O que evitar / distinção de outros designs:** Não transformar em Cyberpunk com neon contínuo ou em Y2K com plástico translúcido dominante; não cromar cada peça.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | esmalte industrial e plástico moldado |
| Estrutura, peças secundárias e acabamentos | aço cromado, tecido tramado |
| Contraste e componentes especiais | vidro aqua, lente âmbar |

Paleta inicial editável: corpo `#E6DAC4`, suporte `#CCD3DA`, contraste `#CA4B16`, acento `#88C2BD`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `baroque-rococo`, `elven` |
| `pedestal-support` | Base central em pedestal, trompete ou disco. | `dieselpunk`, `clean-futurism`, `y2k-futurism`, `brutalism`, `industrial` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `cyberpunk`, `solarpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `magipunk` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `brutalism`, `industrial` |
| `analog-dial` | Mostrador analógico cenográfico. | `steampunk`, `dieselpunk`, `cassette-futurism`, `clockpunk` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `cassette-futurism`, `biopunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `magipunk`, `aquatic-atlantean` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.streamlineProfile` (`enum`), opções `soft-capsule`, `teardrop`, `flattened-oval`; default `soft-capsule`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: soft-capsule: corpo arredondado contínuo; teardrop: seções afunilam para uma extremidade; flattened-oval: seção elíptica achatada sem reduzir medidas funcionais.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `shell.profile` | `oval` | enum | rounded-rectangle, oval, teardrop, shell | - |
| `shell.cornerRadiusRatio` | `0.38` | float | 0..0.49 | 0.01 |
| `pedestal-support.flareRatio` | `0.85` | float | 0..1 | 0.01 |
| `perimeter-trim.widthMeters` | `0.012` | float | 0.001..0.08 | 0.001 |
| `light-strip.segmentCount` | `3` | int | 1..16 | 1 |
| `lens.curvatureRatio` | `0.35` | float | 0..0.7 | 0.01 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cápsula de assento e pedestal trompete | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo oval moldado e base central | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | nichos arredondados com moldura e pés cônicos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | corpo moldado e portas curvas com puxador embutido | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | CRT pod com lente curva e suporte trompete | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | gabinete esmaltado curvo com alça e vedação | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | cápsula revolvida com aros e tampa | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco oval de vidro aqua e gargalo cromado | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | contêiner de casco moldado com trava e friso | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | assento contínuo cápsula ou ripas arredondadas | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | recipiente cápsula com abertura frontal e aro | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | haste afunilada com cabeçote disco ou cápsula | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Rádio oval, telefone, aspirador, máquina de venda, luminária cogumelo, relógio, torradeira, quiosque. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Cápsula legível em silhueta sem cor; friso sem frestas; pedestal no chão; ajustar materiais sem apagar escolhas.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `01_atompunk_space_age.png` (referência de direção de arte do projeto). Vitra Design Museum — https://www.design-museum.de/en/collection/ (referência de mobiliário e iluminação industrial moderna).


---

## 02. Steampunk — `steampunk`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `02_steampunk.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Volumes vitorianos construídos em madeira, metal fundido e mecanismos aparentes; curvas torneadas, flanges, tubulações e juntas com finalidade visual.

**Variantes editoriais sugeridas:** victorian-workshop, gentleman-salon, steam-infrastructure. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Estrutura artesanal ou industrial antiga; cada tubo tem extremos conectados; engrenagens opcionais em mecanismo visual plausível; usar rebites conforme tipo de junta.

**O que evitar / distinção de outros designs:** Não confundir com Clockpunk (molas e engrenagens sem vapor) ou Dieselpunk (chapa e motor pesado); não decorar cadeira com engrenagens sem função narrativa.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira escura, latão |
| Estrutura, peças secundárias e acabamentos | cobre, ferro forjado, couro |
| Contraste e componentes especiais | vidro, cerâmica, esmalte |

Paleta inicial editável: corpo `#62422F`, suporte `#A98342`, contraste `#9A553B`, acento `#D9B36A`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `solarpunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `bauhaus`, `industrial`, `magipunk` |
| `valve` | Válvula cenográfica com volante/alavanca e portas. | `dieselpunk`, `industrial` |
| `gear` | Engrenagem cenográfica ou mecanismo visual com passo compatível. | `clockpunk`, `dwarven`, `magipunk` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `cyberpunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven`, `magipunk` |
| `analog-dial` | Mostrador analógico cenográfico. | `atompunk`, `dieselpunk`, `cassette-futurism`, `clockpunk` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `clockpunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `clockpunk`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dwarven`, `dark-fantasy` |
| `handle` | Puxador, pegador ou alça funcional. | `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.mechanismTheme` (`enum`), opções `steam`, `workshop`, `salon`; default `steam`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: steam: tubulações e válvulas onde máquina; workshop: ferro e mecanismos aparentes; salon: madeira torneada, couro, detalhes de latão discretos.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `tube.outerRadiusMeters` | `0.018` | float | 0.002..0.15 | 0.001 |
| `gear.toothCount` | `24` | int | 8..64 | 1 |
| `fastener-array.fastenerType` | `rivet` | enum | rivet, screw, bolt, nail | - |
| `analog-dial.tickCount` | `12` | int | 4..48 | 1 |
| `upholstery.profile` | `tufted` | enum | flat, tufted, sling, segmented | - |
| `ornament.motif` | `scroll` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | estrutura torneada, couro e ferragem | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo madeira com pernas ferro e travessa | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | quadro de tubos e prateleiras madeira | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete madeira com dobradiças e puxadores de latão | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | terminal ficcional com mostrador e carcaça madeira sem impor CRT | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | câmara isolada com dutos de resfriamento fictício | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tonel com bandas latão/ferro e válvula opcional | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | vidro em gaiola metálica com tampa roscada visual | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú reforçado e fechadura mecânica | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco madeira e ferro fundido | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | recipiente ferro com tampa de pedal cenográfico | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | coluna ferro, lanterna e tubulação conectada | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Caldeira cenográfica, relógio, fonógrafo, telégrafo, manômetro, lamparina, máquina de oficina. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Tubos conectados, raios de curva válidos, engrenagens apoiadas; madeira e latão continuam personalizáveis.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `02_steampunk.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 03. Cyberpunk — `cyberpunk`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `03_cyberpunk.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Carcaças segmentadas, chanfros angulares, módulos de serviço, interfaces digitais localizadas, cabos em trajetórias intencionais; contraste entre tecnologia e infraestrutura urbana.

**Variantes editoriais sugeridas:** corporate, street-tech, underground. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Identidade deve vir de painéis e montagem, não apenas neon; reservar acesso a portas, conectores e manutenção; cabos não flutuam.

**O que evitar / distinção de outros designs:** Não usar glow em todos os contornos; não igualar Industrial Sci-Fi a Cyberpunk pela cor; sem logotipos de franquias.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | metal pintado, polímero técnico |
| Estrutura, peças secundárias e acabamentos | alumínio, borracha, vidro escuro |
| Contraste e componentes especiais | emissivos e sinalização |

Paleta inicial editável: corpo `#262C37`, suporte `#626E7F`, contraste `#22C9E6`, acento `#E4559A`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `magipunk` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `atompunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `brutalism`, `industrial` |
| `cable` | Cabo flexível com terminais. | `cassette-futurism`, `industrial-sci-fi`, `scrap-punk` |
| `connector` | Plugue/porta e flange de encaixe técnico ou arcano. | `cassette-futurism`, `biopunk`, `industrial-sci-fi`, `magipunk` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `atompunk`, `solarpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `magipunk` |
| `control-panel` | Interface com controles táteis, tela, indicadores. | `cassette-futurism`, `y2k-futurism`, `magipunk` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven`, `magipunk` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.technologyDensity` (`enum`), opções `restrained`, `standard`, `dense`; default `standard`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: restrained: painéis grandes, poucos módulos; standard: módulos de acesso e luz localizada; dense: aumenta módulos nos sockets disponíveis, sem exceder budgets.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `segmented-panel.layout` | `service-zones` | enum | grid, staggered, service-zones | - |
| `segmented-panel.reliefMeters` | `0.012` | float | 0..0.05 | 0.001 |
| `cable.slackRatio` | `0.12` | float | 0..0.5 | 0.01 |
| `light-strip.emissionStrength` | `1.2` | float | 0..4 | 0.05 |
| `vent-grid.slotCount` | `8` | int | 2..24 | 1 |
| `shell.cornerRadiusRatio` | `0.05` | float | 0..0.49 | 0.01 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | estrutura angular de assento com painel de controle opcional | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo modular com calha de cabos | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | rack de perfis com módulos e passagem de fios | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | portas segmentadas e trava eletrônica | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | tela plana ou terminal com entradas e cabos | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | módulos frios com painel de serviço e display | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tambor técnico reforçado com sensor | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco técnico com rótulo e tampa modular | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de carga com cantos e trava | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco modular resistente com luz localizada | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | lixeira de coleta com abertura/sensor | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste angular com cabeçote LED e módulo de sinalização | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Terminal de rua, dispenser, scanner, quiosque, sinalização, caixa de energia, rack, estação de recarga. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Painéis distintos em clay render; cabos fixos; emissão desligável; leitura em PS1 sem depender de bloom.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `03_cyberpunk.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 04. Solarpunk — `solarpunk`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `04_solarpunk.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Estruturas leves, curva suave, junções reparáveis, mistura de construção natural e tecnologia solar; vegetação apenas em módulos que comportem substrato.

**Variantes editoriais sugeridas:** urban-garden, bio-based, clean-eco-tech. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Módulos solares têm apoio e orientação ajustável; trançados sustentados; vegetação não invade área de uso; não exigir planta em todo objeto.

**O que evitar / distinção de outros designs:** Não confundir com Élfico (ornamentação fantástica) ou Clean Futurism (superfícies sintéticas sem linguagem ecológica); evitar greenwashing visual.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | bambu, madeira, bioplástico |
| Estrutura, peças secundárias e acabamentos | fibras naturais, metal reciclado, vidro |
| Contraste e componentes especiais | células solares, cerâmica |

Paleta inicial editável: corpo `#D9D8BF`, suporte `#99774F`, contraste `#71965C`, acento `#426D83`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `bauhaus`, `industrial`, `magipunk` |
| `woven-surface` | Palhinha, vime, fibras, tecido estrutural trançado. | `scandinavian`, `japandi`, `rustic-farmhouse`, `brazilian-modernism`, `elven`, `fairy-fantasy` |
| `planter` | Jardineira e suporte de vegetação integrado. | `fairy-fantasy` |
| `solar-panel` | Painel fotovoltaico cenográfico com suporte. | Específico nesta versão do catálogo; reusar sob demanda |
| `branch-frame` | Estrutura orgânica ramificada. | `biopunk`, `art-nouveau`, `brazilian-modernism`, `elven`, `fairy-fantasy`, `aquatic-atlantean` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `baroque-rococo`, `elven` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `atompunk`, `cyberpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `magipunk` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.ecoConstruction` (`enum`), opções `natural-fiber`, `hybrid`, `recycled-module`; default `hybrid`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: natural-fiber: bambu/trama como estrutura; hybrid: estrutura natural e tecnologia integrada; recycled-module: peças substituíveis e material reaproveitado, sem sucata caótica.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `woven-surface.pattern` | `cane-hex` | enum | plain, twill, cane-hex | - |
| `woven-surface.tensionRatio` | `0.85` | float | 0.2..1 | 0.05 |
| `solar-panel.tiltDegrees` | `30` | float | 0..75 | 1 |
| `planter.plantDensityRatio` | `0.45` | float | 0..1 | 0.05 |
| `branch-frame.curvatureRatio` | `0.5` | float | 0..0.8 | 0.05 |
| `tube.section` | `round` | enum | round, square, oval | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | assento trançado sobre bambu | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo madeira modular com suporte vegetal lateral opcional | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante leve com nicho de cultivo separado | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete madeira/bioplástico com portas reparáveis | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | display eficiente em moldura natural e suporte | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | gabinete eficiente modular com ventilação | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | reservatório para água com tampa e torneira | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco reutilizável vidro e tampa natural | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa empilhável de fibras ou bioplástico | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco com jardineira lateral opcional | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coleta seletiva modular com rótulos | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste com painel solar em suporte e cabeçote orientável | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Estação de recarga, jardineira, coletor de água, abrigo, composteira, bebedouro, luminária solar. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Folhas fora da área funcional; trançado em moldura; tecnologia com suporte; desligar plantas não destrói a estrutura.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `04_solarpunk.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 05. Dieselpunk — `dieselpunk`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `05_dieselpunk.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Massas compactas, chapa prensada/rebitada, perfis aerodinâmicos ou pesados de 1920–1940, suportes mecânicos robustos e mostradores físicos.

**Variantes editoriais sugeridas:** interwar-machine, transport, heavy-workshop. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Linhas de chapa e juntas legíveis; indicadores e ventilação onde há máquina; não simular funcionamento real de motor.

**O que evitar / distinção de outros designs:** Menos ornamento vitoriano que Steampunk; menos módulos eletrônicos e neon que Cyberpunk; não exigir ferrugem.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | aço pintado, ferro |
| Estrutura, peças secundárias e acabamentos | alumínio, borracha, couro |
| Contraste e componentes especiais | latão envelhecido, vidro |

Paleta inicial editável: corpo `#686D5C`, suporte `#3B4041`, contraste `#A17C49`, acento `#BE6D3C`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `magipunk` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven`, `magipunk` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `atompunk`, `cyberpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `brutalism`, `industrial` |
| `analog-dial` | Mostrador analógico cenográfico. | `atompunk`, `steampunk`, `cassette-futurism`, `clockpunk` |
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `bauhaus`, `industrial`, `magipunk` |
| `valve` | Válvula cenográfica com volante/alavanca e portas. | `steampunk`, `industrial` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `pedestal-support` | Base central em pedestal, trompete ou disco. | `atompunk`, `clean-futurism`, `y2k-futurism`, `brutalism`, `industrial` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.machineSilhouette` (`enum`), opções `streamlined`, `rugged`, `heavy`; default `rugged`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: streamlined: volumes alongados, curvas moderadas; rugged: chapa reforçada; heavy: base robusta, painéis e juntas maiores.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `fastener-array.spacingMeters` | `0.04` | float | 0.012..0.25 | 0.002 |
| `segmented-panel.gapMeters` | `0.008` | float | 0.001..0.06 | 0.001 |
| `analog-dial.tickCount` | `16` | int | 4..48 | 1 |
| `vent-grid.slotCount` | `10` | int | 2..24 | 1 |
| `shell.cornerRadiusRatio` | `0.12` | float | 0..0.49 | 0.01 |
| `handle.profile` | `loop` | enum | bar, loop, recessed, knob | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | assento couro com quadro de aço e rebites | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo chapa com base robusta | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | prateleira de oficina rebitada | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário de aço com ventilação | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | terminal analógico ficcional ou monitor em carcaça de época alternativa | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | gabinete industrial com termômetro e alça | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tambor metálico com aros e válvula | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | cantil ou frasco reforçado com metal | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixote de chapa com alças | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de estação com suportes robustos | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | recipiente de chapa com tampa mecânica | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste pesado e cabeça de iluminação blindada | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Compressor cenográfico, rádio de oficina, bomba de combustível, caixa de ferramentas, ventilador, armário de manutenção. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Rebites acompanham juntas; ventilação não obstrui aberturas; diferencia-se de Industrial pela construção interwar.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `05_dieselpunk.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 06. Cassette Futurism — `cassette-futurism`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `06_cassette_futurism.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Carcaça retangular profunda, chanfros discretos, CRT, teclas físicas, módulos de mídia, etiquetas pequenas, juntas de plástico moldado e painéis rebaixados.

**Variantes editoriais sugeridas:** office-terminal, spacecraft-console, domestic-electronics. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Controles táteis e divisão clara em módulos; tela com área útil e vidro separado; ventilação e conexões traseiras.

**O que evitar / distinção de outros designs:** Não usar transparência candy Y2K, nem cromado envolvente Atompunk; pouca luz e sem hologramas.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | plástico ABS bege/cinza, metal pintado |
| Estrutura, peças secundárias e acabamentos | borracha, vidro CRT |
| Contraste e componentes especiais | teclas contrastantes, indicadores |

Paleta inicial editável: corpo `#C8C2AB`, suporte `#4B5351`, contraste `#B67836`, acento `#89A99A`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `dieselpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `magipunk` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `atompunk`, `cyberpunk`, `dieselpunk`, `clean-futurism`, `industrial-sci-fi`, `brutalism`, `industrial` |
| `control-panel` | Interface com controles táteis, tela, indicadores. | `cyberpunk`, `y2k-futurism`, `magipunk` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `biopunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `magipunk`, `aquatic-atlantean` |
| `cable` | Cabo flexível com terminais. | `cyberpunk`, `industrial-sci-fi`, `scrap-punk` |
| `connector` | Plugue/porta e flange de encaixe técnico ou arcano. | `cyberpunk`, `biopunk`, `industrial-sci-fi`, `magipunk` |
| `analog-dial` | Mostrador analógico cenográfico. | `atompunk`, `steampunk`, `dieselpunk`, `clockpunk` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.controlLanguage` (`enum`), opções `terminal`, `appliance`, `console`; default `terminal`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: terminal: área de exibição e teclado; appliance: controles físicos localizados; console: módulos e painel de operação.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `shell.profile` | `rounded-rectangle` | enum | rounded-rectangle, oval, teardrop, shell | - |
| `shell.cornerRadiusRatio` | `0.07` | float | 0..0.49 | 0.01 |
| `control-panel.buttonRows` | `3` | int | 1..6 | 1 |
| `control-panel.buttonColumns` | `6` | int | 1..12 | 1 |
| `lens.curvatureRatio` | `0.24` | float | 0..0.7 | 0.01 |
| `vent-grid.layout` | `horizontal` | enum | horizontal, vertical, radial | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de posto de trabalho com base giratória e estofado | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa técnica com console embutido opcional | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | rack de equipamentos com trilhos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete modular de eletrônicos com venezianas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | CRT com profundidade real, teclado/painel opcional | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | geladeira de laboratório com controle físico | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tambor técnico com etiqueta e tampa | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de amostra com rótulo físico | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de equipamento com fechos e espuma interna | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco institucional de plástico e aço | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | lixeira modular de escritório técnico | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | luminária de infraestrutura com caixa de controle | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Deck de fita, impressora, telefone, walkie-talkie, computador, rack de disquetes, gravador. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** CRT reconhecível de lado; controles não cruzam tela; cabo conecta em porta; botões têm distribuição coerente.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `06_cassette_futurism.png` (referência de direção de arte do projeto). Computer History Museum — https://www.computerhistory.org/brochures/1970s-early1980s/ (equipamentos e controles de época).


---

## 07. Biopunk — `biopunk`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `07_biopunk.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Volumes que parecem crescer; nervuras estruturais, membranas tensas, cavidades, interfaces entre tecido fictício e peças técnicas; assimetria controlada.

**Variantes editoriais sugeridas:** grown-organic, laboratory-hybrid, biomechanical. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Estrutura portante separada de membrana, junções orgânicas contínuas, contêineres com parede fechada; não usar anatomia real como requisito.

**O que evitar / distinção de outros designs:** Não se limitar a cobrir objetos com carne ou tentáculos; evitar gore e estética de fantasia foliar; materiais são fictícios.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | biopolímero fictício, membrana |
| Estrutura, peças secundárias e acabamentos | metal técnico, vidro de contenção |
| Contraste e componentes especiais | fluido translúcido, gel emissivo |

Paleta inicial editável: corpo `#B8A58D`, suporte `#544D49`, contraste `#728B64`, acento `#9B5D78`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `membrane` | Membrana/tela orgânica ou superfície flexível fictícia. | `fairy-fantasy`, `aquatic-atlantean` |
| `branch-frame` | Estrutura orgânica ramificada. | `solarpunk`, `art-nouveau`, `brazilian-modernism`, `elven`, `fairy-fantasy`, `aquatic-atlantean` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `dieselpunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `bauhaus`, `industrial`, `magipunk` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `cassette-futurism`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `magipunk`, `aquatic-atlantean` |
| `fluid-volume` | Líquido ou gel visual contido. | Específico nesta versão do catálogo; reusar sob demanda |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `magipunk` |
| `connector` | Plugue/porta e flange de encaixe técnico ou arcano. | `cyberpunk`, `cassette-futurism`, `industrial-sci-fi`, `magipunk` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `atompunk`, `cyberpunk`, `solarpunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `magipunk` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.organicMorphology` (`enum`), opções `layered`, `ribbed`, `lobed`; default `ribbed`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: layered: cascas sobrepostas com junções; ribbed: nervuras e membrana; lobed: seções bulbosas, transição contínua.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `membrane.ribCount` | `7` | int | 0..12 | 1 |
| `membrane.curvatureRatio` | `0.55` | float | 0..0.8 | 0.05 |
| `branch-frame.taperRatio` | `0.65` | float | 0.25..0.85 | 0.02 |
| `shell.bulgeRatio` | `0.35` | float | 0..0.65 | 0.01 |
| `fluid-volume.opacity` | `0.55` | float | 0.08..1 | 0.01 |
| `lens.opacity` | `0.6` | float | 0.08..1 | 0.01 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | A | assento membrana em nervuras sustentadas | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | A | tampo orgânico com suporte ramificado | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | A | nichos crescidos com suportes horizontais | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | A | cápsulas de armazenagem e aberturas articuladas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | display em carcaça biomecânica com lente | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | câmara de conservação de aparência viva | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | reservatório com membrana dentro de suporte | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de amostra orgânico com gargalo controlado | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | contêiner de concha orgânica e fecho | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | A | assento biopolímero sustentado em nervuras | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | coletor orgânico com boca e liner separado | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | coluna ramificada com fonte luminosa contida | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Biorreator, incubadora cenográfica, recipiente de amostra, válvula orgânica, estação de manutenção, módulo sensorial. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Membrana não autointersecta; fluido contido; ramificações ligadas; LOD preserva silhueta.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `07_biopunk.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 08. Clockpunk — `clockpunk`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `08_clockpunk.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Mecanismos de relógio e autômatos, rodas dentadas, alavancas, molas, madeira torneada e armações de bronze; preferir estrutura aberta onde mecanismo faz sentido.

**Variantes editoriais sugeridas:** renaissance-workshop, automaton, horological. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Engrenagem tem eixo e suporte; engrenagens acopladas com passo compatível; molas e contrapesos são opcionais; nenhum vapor obrigatório.

**O que evitar / distinção de outros designs:** Não usar caldeira ou dutos a vapor por padrão; distinguir de Steampunk pela mecânica de precisão; não prometer simulação de forças.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira trabalhada, bronze |
| Estrutura, peças secundárias e acabamentos | latão, ferro, couro |
| Contraste e componentes especiais | vidro e esmalte |

Paleta inicial editável: corpo `#795638`, suporte `#A7844E`, contraste `#4F4A40`, acento `#D5C59D`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `gear` | Engrenagem cenográfica ou mecanismo visual com passo compatível. | `steampunk`, `dwarven`, `magipunk` |
| `axle` | Eixo e suporte de mecanismo. | Específico nesta versão do catálogo; reusar sob demanda |
| `spring` | Mola visual helicoidal ou espiral plana. | Específico nesta versão do catálogo; reusar sob demanda |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological` |
| `analog-dial` | Mostrador analógico cenográfico. | `atompunk`, `steampunk`, `dieselpunk`, `cassette-futurism` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `dieselpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven`, `magipunk` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `steampunk`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dwarven`, `dark-fantasy` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.mechanicalLanguage` (`enum`), opções `spring-driven`, `geared`, `counterweight`; default `geared`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: spring-driven: mola com apoios; geared: rodas dentadas em eixos; counterweight: trajetória, contrapeso e apoio visuais; não inferir física.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `gear.toothCount` | `32` | int | 8..64 | 1 |
| `gear.toothProfile` | `involute-approx` | enum | involute-approx, trapezoid | - |
| `spring.turnCount` | `6` | int | 2..16 | 1 |
| `turned-profile.ringCount` | `4` | int | 0..8 | 1 |
| `analog-dial.tickCount` | `24` | int | 4..48 | 1 |
| `hinge.profile` | `strap` | enum | strap, butt, concealed | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira torneada com mecanismo ajustável cenográfico | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa com suporte torneado ou dobrável por alavanca | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante madeira com ferragem mecânica | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete com fechadura e mecanismo visível opcional | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | N | monitor eletrônico sem equivalente coerente | Sem geração nesta combinação; diagnóstico de incompatibilidade. |
| Geladeira (`appliances.refrigerator`) | A | armário de conservação alternativo com mecanismo fictício claramente rotulado | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tonel de madeira com tampa travada | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de vidro com suporte mecânico | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú com fechadura de combinação mecânica | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de madeira e bronze | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de madeira/metal com tampa articulada | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | lanterna de coluna com mecanismo de orientação | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Relógio, autômato cenográfico, astrolábio, caixa musical, prensa, luneta, balança. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Rodas dentadas com eixo; não há engrenagens desconectadas; relações de dentes/raios válidas.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `08_clockpunk.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 09. Clean Futurism — `clean-futurism`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `09_clean_futurism.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Volumes contínuos de alta precisão, cantos suaves ou chanfros contidos, junções discretas, módulos embutidos, silhuetas limpas e vazios intencionais.

**Variantes editoriais sugeridas:** clinical, domestic-minimal, aerospace-clean. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Poucas juntas funcionais; acesso de manutenção não desaparece; luz integrada e estreita; materiais coerentes com acabamento.

**O que evitar / distinção de outros designs:** Evitar neon abundante, cabos expostos e ornamento; não é simplesmente branco; sem sobrepor superfícies para ocultar encaixe.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | polímero branco, alumínio acetinado |
| Estrutura, peças secundárias e acabamentos | vidro, compósito |
| Contraste e componentes especiais | emissivo discreto |

Paleta inicial editável: corpo `#E5EAF0`, suporte `#A5B4BF`, contraste `#465761`, acento `#68C6D9`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `baroque-rococo`, `elven` |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `magipunk` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `industrial-sci-fi`, `brutalism`, `industrial` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `atompunk`, `cyberpunk`, `solarpunk`, `biopunk`, `industrial-sci-fi`, `y2k-futurism`, `magipunk` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `cassette-futurism`, `biopunk`, `y2k-futurism`, `art-deco`, `art-nouveau`, `magipunk`, `aquatic-atlantean` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `pedestal-support` | Base central em pedestal, trompete ou disco. | `atompunk`, `dieselpunk`, `y2k-futurism`, `brutalism`, `industrial` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.seamLanguage` (`enum`), opções `seamless-look`, `flush-panel`, `precision-gap`; default `flush-panel`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: seamless-look: juntas integradas ou ocultas por construção; flush-panel: painel nivelado; precision-gap: frestas estreitas visíveis e uniformes.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `shell.cornerRadiusRatio` | `0.24` | float | 0..0.49 | 0.01 |
| `segmented-panel.gapMeters` | `0.002` | float | 0.001..0.06 | 0.001 |
| `perimeter-trim.widthMeters` | `0.004` | float | 0.001..0.08 | 0.001 |
| `light-strip.widthMeters` | `0.006` | float | 0.002..0.08 | 0.001 |
| `handle.profile` | `recessed` | enum | bar, loop, recessed, knob | - |
| `lens.curvatureRatio` | `0.04` | float | 0..0.7 | 0.01 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | assento moldado e suporte limpo | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo contínuo e pedestal | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | nichos modulares de junção discreta | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | portas flush e puxadores embutidos | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | tela fina com base integrada | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | portas sem saliências e display embutido | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | reservatório de carcaça lisa | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco contínuo fosco/translúcido | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | contêiner compacto com fecho oculto visível quando aberto | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco contínuo com apoios discretos | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor com abertura limpa e liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste fino com luminária integrada | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Estação médica cenográfica, luminária, terminal, purificador, módulo de parede, carregador. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Mudança de cor preserva leitura formal; juntas discretas mas válidas; módulos acessíveis e alinhados.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `09_clean_futurism.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 10. Industrial Sci-Fi / Used Future — `industrial-sci-fi`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `10_industrial_scifi_used_future.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Design utilitário de infraestrutura espacial, painéis substituíveis, reforços, alças, cantos protegidos, dutos, módulos padronizados e avisos funcionais.

**Variantes editoriais sugeridas:** cargo, habitat, maintenance. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Juntas padronizadas e peças montáveis; áreas de serviço livres; a condição de desgaste é independente, inclusive versão nova.

**O que evitar / distinção de outros designs:** Não confundir com Scrap Punk: peças industriais coerentes e padronizadas, não improvisadas; sem neon ornamental.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | aço pintado, compósito |
| Estrutura, peças secundárias e acabamentos | alumínio, borracha, polímero |
| Contraste e componentes especiais | etiquetas e emissivos localizados |

Paleta inicial editável: corpo `#A6AFB1`, suporte `#424A50`, contraste `#D0AC49`, acento `#B96B40`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `scrap-punk`, `industrial`, `magipunk` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `dieselpunk`, `clockpunk`, `scrap-punk`, `industrial`, `medieval`, `dwarven`, `magipunk` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `latch` | Trava, fecho ou fechadura cenográfica. | `scrap-punk`, `industrial`, `medieval`, `dwarven`, `dark-fantasy` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `brutalism`, `industrial` |
| `cable` | Cabo flexível com terminais. | `cyberpunk`, `cassette-futurism`, `scrap-punk` |
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `dieselpunk`, `biopunk`, `scrap-punk`, `art-nouveau`, `bauhaus`, `industrial`, `magipunk` |
| `connector` | Plugue/porta e flange de encaixe técnico ou arcano. | `cyberpunk`, `cassette-futurism`, `biopunk`, `magipunk` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `atompunk`, `cyberpunk`, `solarpunk`, `biopunk`, `clean-futurism`, `y2k-futurism`, `magipunk` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.serviceLayout` (`enum`), opções `cargo`, `habitat`, `maintenance`; default `cargo`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: cargo: proteção de cantos, alças e trava; habitat: módulos de uso humano; maintenance: acessos e conexões explícitos.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `segmented-panel.layout` | `grid` | enum | grid, staggered, service-zones | - |
| `fastener-array.fastenerType` | `bolt` | enum | rivet, screw, bolt, nail | - |
| `handle.profile` | `loop` | enum | bar, loop, recessed, knob | - |
| `latch.profile` | `clasp` | enum | hasp, clasp, buckle, magnetic-look | - |
| `vent-grid.slotCount` | `8` | int | 2..24 | 1 |
| `light-strip.emissionStrength` | `0.5` | float | 0..4 | 0.05 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de estação modular com estrutura fixável | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | bancada de manutenção com calha | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | rack de carga modular com reforços | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | locker com painéis removíveis | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | terminal robusto com conectores | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | unidade fria modular com painel de serviço | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tambor de carga com reforço | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | recipiente técnico identificado | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa padronizada empilhável e travas | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de habitat modular | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor com compartimentos e painel de serviço | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | coluna de infraestrutura com caixa técnica | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Caixa de carga, locker, módulo de manutenção, rack, painel de nave, unidade de ventilação, carrinho. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Encaixes e travas repetíveis; alças alcançáveis; zonas de empilhamento livres; funciona novo e desgastado.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `10_industrial_scifi_used_future.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 11. Y2K Futurism — `y2k-futurism`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `11_y2k_futurism.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Formas bolha e fluidas, cápsulas assimétricas suaves, carcaça de plástico translúcido, botões arredondados, prata e cores da virada do milênio.

**Variantes editoriais sugeridas:** translucent-tech, soft-digital, metallic-pop. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Translucidez deve revelar interior simplificado ou volume coerente; junções de peças moldadas; bordas suaves.

**O que evitar / distinção de outros designs:** Não usar a paleta creme/laranja como identidade Atompunk; não transformar tudo em vidro ou neon.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | acrílico translúcido, plástico moldado |
| Estrutura, peças secundárias e acabamentos | alumínio, borracha, tecido |
| Contraste e componentes especiais | vidro colorido e indicadores |

Paleta inicial editável: corpo `#C8D8E7`, suporte `#B1C5D4`, contraste `#8C89D6`, acento `#65C8CE`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `art-deco`, `art-nouveau`, `magipunk`, `aquatic-atlantean` |
| `control-panel` | Interface com controles táteis, tela, indicadores. | `cyberpunk`, `cassette-futurism`, `magipunk` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `clean-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `baroque-rococo`, `elven` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `atompunk`, `cyberpunk`, `solarpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `magipunk` |
| `pedestal-support` | Base central em pedestal, trompete ou disco. | `atompunk`, `dieselpunk`, `clean-futurism`, `brutalism`, `industrial` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.translucentTheme` (`enum`), opções `candy`, `frosted`, `metallic`; default `candy`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: candy: plástico colorido translúcido com volume interno; frosted: acabamento difuso translúcido; metallic: corpo prateado e lente colorida localizada.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `shell.cornerRadiusRatio` | `0.32` | float | 0..0.49 | 0.01 |
| `shell.bulgeRatio` | `0.25` | float | 0..0.65 | 0.01 |
| `lens.opacity` | `0.55` | float | 0.08..1 | 0.01 |
| `lens.curvatureRatio` | `0.3` | float | 0..0.7 | 0.01 |
| `control-panel.buttonHeightMeters` | `0.006` | float | 0.001..0.02 | 0.001 |
| `pedestal-support.profile` | `tapered` | enum | straight, trumpet, stepped, tapered | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira bolha de plástico moldado | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa de tampo acrílico com base curva | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante modular translúcida | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete de frentes curvas e coloridas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | monitor arredondado com carcaça translúcida | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | refrigerador compacto de frente fluida | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | contêiner plástico arredondado | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | garrafa translúcida de perfil bolha | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de plástico colorido com tampa | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco moldado de assentos contínuos | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor plástico de boca arredondada | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | luminária de coluna curva com lente colorida | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Computador translúcido, player portátil, telefone, mouse, caixa de som, luminária bolha, relógio digital. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Carcaça com espessura; alpha consistente; leitura sem emissão; controles físicos acessíveis.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `11_y2k_futurism.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 12. Scrap Punk / Pós-apocalíptico — `scrap-punk`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `12_scrap_punk_post_apocalyptic.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Composição assimétrica de peças reaproveitadas, placas de reforço, remendos e juntas improvisadas, sem perder suporte e função do objeto.

**Variantes editoriais sugeridas:** salvaged, field-repair, improvised. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Remendos têm região de fixação; preservar estrutura útil; condição não é sinônimo de design — objeto reconstruído pode estar limpo.

**O que evitar / distinção de outros designs:** Não gerar caos, flutuação, peças aleatórias nem forçar corrosão; distinguir de Used Future pelo reaproveitamento não padronizado.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | aço recuperado, madeira reaproveitada |
| Estrutura, peças secundárias e acabamentos | lona, borracha, plástico |
| Contraste e componentes especiais | chapas pintadas, arame |

Paleta inicial editável: corpo `#6E6252`, suporte `#51534D`, contraste `#9D6745`, acento `#B6A27C`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `repair-patch` | Remendo de reparo visual, independente de dano automático. | `dark-fantasy` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `industrial`, `medieval`, `dwarven`, `magipunk` |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `industrial`, `magipunk` |
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `art-nouveau`, `bauhaus`, `industrial`, `magipunk` |
| `cable` | Cabo flexível com terminais. | `cyberpunk`, `cassette-futurism`, `industrial-sci-fi` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `latch` | Trava, fecho ou fechadura cenográfica. | `industrial-sci-fi`, `industrial`, `medieval`, `dwarven`, `dark-fantasy` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.salvageSource` (`enum`), opções `mixed-metal`, `reclaimed-wood`, `mixed-utility`; default `mixed-utility`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: mixed-metal: chapas reaproveitadas; reclaimed-wood: pranchas e reforços; mixed-utility: misturar peças compatíveis mantendo apoio e abertura.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `repair-patch.shape` | `irregular` | enum | rectangular, irregular, strap | - |
| `repair-patch.widthRatio` | `0.28` | float | 0.05..0.6 | 0.01 |
| `repair-patch.thicknessMeters` | `0.006` | float | 0.001..0.04 | 0.001 |
| `fastener-array.fastenerType` | `bolt` | enum | rivet, screw, bolt, nail | - |
| `segmented-panel.layout` | `staggered` | enum | grid, staggered, service-zones | - |
| `cable.slackRatio` | `0.2` | float | 0..0.5 | 0.01 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de estrutura reaproveitada com remendo | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo de pranchas e pés de origens distintas mas estáveis | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de perfis reaproveitados | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário remendado com dobradiças funcionais | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | terminal recuperado com carcaça reparada | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | geladeira com painel substituído e vedação válida | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tambor reaproveitado com remendo fixado | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | recipiente reaproveitado com tampa adaptada | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de materiais mistos com reforços | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de ripas recuperadas e suportes | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor improvisado mas estável | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste feito de tubos unidos e luminária recuperada | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Bancada improvisada, gerador cenográfico, barricada, prateleira de sucata, carrinho, luminária recuperada. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Assimetria estável; reparos unidos à base; portas e assentos continuam utilizáveis.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `12_scrap_punk_post_apocalyptic.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 13. Art Déco — `art-deco`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `13_art_deco.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Simetria axial, degraus, flautas, raios solares, formas em leque e acabamento elegante; variante streamline privilegia linhas horizontais curvas.

**Variantes editoriais sugeridas:** luxury-geometric, streamline-moderne, civic. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Motivos geométricos ajustados à superfície, ritmo e simetria controlados; usar materiais sofisticados sem dourar tudo.

**O que evitar / distinção de outros designs:** Distinguir de Art Nouveau pela ordem geométrica; de Barroco pela contenção; evitar símbolos copiados e ornamentos aleatórios.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira laqueada, mármore |
| Estrutura, peças secundárias e acabamentos | latão, cromo, vidro |
| Contraste e componentes especiais | veludo, esmalte |

Paleta inicial editável: corpo `#24292D`, suporte `#B89A60`, contraste `#E5D7BE`, acento `#32625D`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `stepped-profile` | Degraus, volumes escalonados e cornijas geométricas. | `brutalism`, `memphis-design`, `dwarven`, `ancient-mythological` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `baroque-rococo`, `elven` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `y2k-futurism`, `art-nouveau`, `magipunk`, `aquatic-atlantean` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `column` | Coluna estrutural ou pedestal clássico. | `ancient-mythological`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.decoLanguage` (`enum`), opções `zigzag`, `sunburst`, `streamline`; default `zigzag`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: zigzag: degraus e zigue-zague; sunburst: motivo radial; streamline: contornos alongados e friso horizontal, ornamento reduzido.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `stepped-profile.stepCount` | `3` | int | 1..8 | 1 |
| `ornament.motif` | `sunburst` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `ornament.symmetry` | `bilateral` | enum | none, bilateral, radial | - |
| `perimeter-trim.profile` | `fluted` | enum | flat, rounded, beveled, fluted | - |
| `column.profile` | `fluted` | enum | plain, fluted, twisted, tapered | - |
| `upholstery.profile` | `segmented` | enum | flat, tufted, sling, segmented | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira com encosto escalonado e estofado | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo mármore e base escalonada | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante simétrica com molduras | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete laqueado com puxadores geométricos | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | monitor de inspiração deco com moldura em degraus | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | geladeira streamline com linhas horizontais | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | recipiente cilíndrico com faixas geométricas | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco facetado e tampa radial | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú laqueado com friso simétrico | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco cívico com laterais escalonadas | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | lixeira urbana de padrão geométrico | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste com coluna flautada e lanterna geométrica | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Rádio, espelho, relógio, luminária, console, pedestal, cinzeiro decorativo, vaso. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Simetria na variante clássica; motivos alinhados; superfícies úteis livres.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `13_art_deco.png` (referência de direção de arte do projeto). V&A — https://www.vam.ac.uk/collections/art-deco e https://www.vam.ac.uk/articles/art-deco-in-the-home.


---

## 14. Art Nouveau — `art-nouveau`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `14_art_nouveau.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Curvas em chicote, linhas fluentes, motivos botânicos estilizados, madeira curvada e ferro trabalhado; variante geométrica usa estrutura mais contida.

**Variantes editoriais sugeridas:** whiplash, floral, geometric-nouveau. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Ornamento cresce a partir da estrutura ou moldura; curva com continuidade de tangente; folha ou flor nunca substitui apoio necessário.

**O que evitar / distinção de outros designs:** Não confundir com Élfico: linguagem artesanal histórica, sem cristais mágicos por padrão; evitar sobrecarga Barroca.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira trabalhada, ferro |
| Estrutura, peças secundárias e acabamentos | bronze, vidro colorido, cerâmica |
| Contraste e componentes especiais | tecido floral |

Paleta inicial editável: corpo `#80654B`, suporte `#817B58`, contraste `#6E9B72`, acento `#C2AD7D`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `branch-frame` | Estrutura orgânica ramificada. | `solarpunk`, `biopunk`, `brazilian-modernism`, `elven`, `fairy-fantasy`, `aquatic-atlantean` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `brutalism`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `bauhaus`, `mid-century-modern`, `baroque-rococo`, `elven` |
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `industrial`, `magipunk` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `magipunk`, `aquatic-atlantean` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.nouveauMotif` (`enum`), opções `whiplash`, `floral`, `geometric`; default `whiplash`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: whiplash: curvas de inflexão; floral: folhas/flores localizadas; geometric: grade e padrões contidos com motivos orgânicos pontuais.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `branch-frame.curvatureRatio` | `0.65` | float | 0..0.8 | 0.05 |
| `ornament.motif` | `floral` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `ornament.densityRatio` | `0.45` | float | 0..1 | 0.05 |
| `carved-relief.motif` | `leaf` | enum | floral, leaf, scroll, geometric, fluted, wave, classical | - |
| `lantern.profile` | `floral` | enum | round, angular, floral, pointed | - |
| `perimeter-trim.profile` | `rounded` | enum | flat, rounded, beveled, fluted | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira curva de madeira e encosto floral | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa com pernas sinuosas conectadas | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante com laterais vegetais | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário com moldura e relevos botânicos | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | moldura moderna inspirada no estilo, marcada adaptação | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | gabinete moderno com puxador floral | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | recipiente de perfil fluido e bandas decorativas | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de vidro colorido com perfil sinuoso | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú com moldura floral | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de ferro curvo e assento madeira | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor com moldura de ferro trabalhado | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste curvo com lanterna de vitral | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Espelho, vitral, candelabro, cabide, vaso, puxadores florais, biombo. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Continuidade das curvas; motivos ligados à peça; vitral em moldura; silhueta natural sem depender de textura.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `14_art_nouveau.png` (referência de direção de arte do projeto). V&A — https://www.vam.ac.uk/articles/art-nouveau-an-international-style e https://www.vam.ac.uk/collections/art-nouveau.


---

## 15. Brutalismo — `brutalism`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `15_brutalism.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Massas monolíticas, blocos espessos, recortes geométricos, apoios robustos e concreto aparente; textura de fôrma não substitui volumetria.

**Variantes editoriais sugeridas:** board-formed, monolithic, civic-modular. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Geometria pesada e racional com vazios significativos; apoiar massa em superfície adequada; bordas estruturais distinguíveis.

**O que evitar / distinção de outros designs:** Não simplesmente pintar de cinza; evitar ornamento, chrome e superfícies futuristas polidas; não reduzir ergonomia.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | concreto, pedra |
| Estrutura, peças secundárias e acabamentos | aço, madeira contida |
| Contraste e componentes especiais | borracha e vidro |

Paleta inicial editável: corpo `#A7A49D`, suporte `#787871`, contraste `#CEC9BC`, acento `#575B5B`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `stepped-profile` | Degraus, volumes escalonados e cornijas geométricas. | `art-deco`, `memphis-design`, `dwarven`, `ancient-mythological` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `pedestal-support` | Base central em pedestal, trompete ou disco. | `atompunk`, `dieselpunk`, `clean-futurism`, `y2k-futurism`, `industrial` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `industrial` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.massLanguage` (`enum`), opções `monolithic`, `cut-block`, `modular`; default `monolithic`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: monolithic: massas contínuas; cut-block: vazios e recortes com suporte; modular: blocos repetidos e juntas.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `panel.thicknessMeters` | `0.09` | float | 0.002..0.4 | 0.001 |
| `panel.cornerRadiusRatio` | `0.015` | float | 0..0.49 | 0.01 |
| `stepped-profile.stepCount` | `2` | int | 1..8 | 1 |
| `pedestal-support.profile` | `straight` | enum | straight, trumpet, stepped, tapered | - |
| `shell.cornerRadiusRatio` | `0.02` | float | 0..0.49 | 0.01 |
| `carved-relief.motif` | `fluted` | enum | floral, leaf, scroll, geometric, fluted, wave, classical | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de bloco com assento definido | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo espesso e base monolítica | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | nichos por painéis robustos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete de volumes austeros | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | carcaça técnica em bloco sem comprometer display | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | gabinete monolítico com isolamento realista visual | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | A | reservatório de concreto com liner apropriado | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | A | frasco em cerâmica/pedra com recipiente interno, não concreto por padrão | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de volume maciço com alça | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de concreto com apoios | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de concreto com liner removível | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | coluna geométrica com cabeça recortada | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Banco monolítico, floreira, marco, luminária em bloco, pedestal, mesa escultural, bebedouro. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Silhueta maciça em clay; recortes não comprometem suporte; área útil livre.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `15_brutalism.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 16. Bauhaus — `bauhaus`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `16_bauhaus.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Geometria racional, estrutura tubular aparente ou planos simples, repetição funcional, círculos e retângulos com proporções claras.

**Variantes editoriais sugeridas:** tubular-modern, geometric-color, workshop. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** A forma evidencia construção; tubos conectam com assento/tampo; cor primária é alternativa de composição, não obrigação.

**O que evitar / distinção de outros designs:** Não confundir com Memphis: poucas formas e padrões, prioridade funcional; evitar ornamentos complexos.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | aço tubular cromado, madeira |
| Estrutura, peças secundárias e acabamentos | tecido, couro, vidro |
| Contraste e componentes especiais | laminado e cores primárias |

Paleta inicial editável: corpo `#D8D6CC`, suporte `#A8ADB1`, contraste `#C84035`, acento `#325A9A`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `industrial`, `magipunk` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `art-deco`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `mid-century-modern`, `baroque-rococo`, `elven` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.formalLanguage` (`enum`), opções `tubular`, `planar`, `geometric`; default `tubular`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: tubular: estrutura de tubo aparente; planar: planos simples e suportes; geometric: círculo/retângulo com hierarquia funcional.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `tube.section` | `round` | enum | round, square, oval | - |
| `tube.outerRadiusMeters` | `0.014` | float | 0.002..0.15 | 0.001 |
| `panel.cornerRadiusRatio` | `0.03` | float | 0..0.49 | 0.01 |
| `upholstery.profile` | `flat` | enum | flat, tufted, sling, segmented | - |
| `turned-profile.profile` | `cylinder` | enum | cylinder, tapered, baluster, spool | - |
| `handle.profile` | `bar` | enum | bar, loop, recessed, knob | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira cantilever/tubular com assento tecido | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo simples e quadro tubular | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de módulos retangulares | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete planar e puxador simples | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | monitor contemporâneo em linguagem funcionalista | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | eletrodoméstico moderno racional de frente plana | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tambor simples de metal com aro funcional | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco geométrico com tampa cilíndrica | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa retangular funcional | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco tubular com assento plano | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor cilíndrico ou retangular simples | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste tubular com cabeçote geométrico | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Cadeira tubular, luminária esférica, relógio geométrico, prateleira, carrinho, cabideiro. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Tubos contínuos e apoiados; formas essenciais sem excesso decorativo; preservar função.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `16_bauhaus.png` (referência de direção de arte do projeto). MoMA — https://www.moma.org/calendar/galleries/5388; Vitra — https://www.design-museum.de/en/collection/.


---

## 17. Mid-Century Modern — `mid-century-modern`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `17_mid_century_modern.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Pés afunilados e inclinados, tampo de cantos suaves, madeira laminada ou moldada, volumes baixos e suspensos, estofado de perfil contido.

**Variantes editoriais sugeridas:** organic-modern, casegoods, vintage-domestic. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Construção visível por encaixes e pés; madeira acompanha veios; curvas suaves e escala residencial.

**O que evitar / distinção de outros designs:** Não igualar a Atompunk: madeira e proporção doméstica, não cápsulas espaciais por padrão; não usar ornamentação barroca.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira nogueira/teca, compensado |
| Estrutura, peças secundárias e acabamentos | tecido, couro, aço |
| Contraste e componentes especiais | laminado e latão discreto |

Paleta inicial editável: corpo `#A4744C`, suporte `#684B36`, contraste `#759184`, acento `#D0A55F`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `tapered-leg` | Pé inclinado, afunilado ou esculpido. | `memphis-design`, `scandinavian`, `baroque-rococo`, `rustic-farmhouse`, `brazilian-modernism` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `baroque-rococo`, `elven` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `art-deco`, `bauhaus`, `scandinavian`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.furnitureLanguage` (`enum`), opções `tapered`, `molded-plywood`, `low-case`; default `tapered`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: tapered: pés inclinados; molded-plywood: perfis laminados/curvos; low-case: corpo suspenso baixo quando função permitir.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `tapered-leg.taperRatio` | `0.42` | float | 0.1..1 | 0.05 |
| `tapered-leg.tiltDegrees` | `12` | float | 0..30 | 1 |
| `tapered-leg.profile` | `round` | enum | round, square, cabriole, laminated | - |
| `panel.cornerRadiusRatio` | `0.12` | float | 0..0.49 | 0.01 |
| `upholstery.roundnessRatio` | `0.28` | float | 0..0.5 | 0.01 |
| `handle.profile` | `knob` | enum | bar, loop, recessed, knob | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira moldada ou estofada com pés inclinados | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo orgânico com pés afunilados | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de madeira modular com pés | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | aparador baixo com portas lisas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | monitor/TV retro em gabinete de madeira (adaptação funcional) | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | geladeira vintage de frente arredondada moderada | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | recipiente de madeira ou metal de design doméstico | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | garrafa de vidro de perfil limpo | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de madeira com puxador discreto | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de ripas e pés inclinados | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor doméstico em madeira/metal | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste/luminária com cabeça simples e braço delgado | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Aparador, poltrona, luminária tripé, mesa de centro, rádio, relógio de parede, carrinho. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Pés afunilados apoiados e inclinados sem instabilidade visual; veios orientados; composição equilibrada.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `17_mid_century_modern.png` (referência de direção de arte do projeto). Vitra — https://www.design-museum.de/en/collection/ (acervo de mobiliário e iluminação).


---

## 18. Memphis Design — `memphis-design`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `18_memphis_design.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Combinação deliberada de primitivas coloridas, assimetrias equilibradas, padrões laminados e ângulos inesperados; aparência lúdica sem perder função.

**Variantes editoriais sugeridas:** graphic-laminate, playful-geometric, postmodern. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Usar contraste de massas e padrões localizados; escolha de motivos por região; preservar centro de apoio e medidas.

**O que evitar / distinção de outros designs:** Não randomizar cor e forma sem hierarquia; distinguir de Bauhaus pela expressividade e padrão; não impor pastel.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | laminado, plástico, madeira pintada |
| Estrutura, peças secundárias e acabamentos | metal e tecido |
| Contraste e componentes especiais | padrões geométricos |

Paleta inicial editável: corpo `#E8D7B6`, suporte `#2E3036`, contraste `#D74E82`, acento `#32A7A1`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `stepped-profile` | Degraus, volumes escalonados e cornijas geométricas. | `art-deco`, `brutalism`, `dwarven`, `ancient-mythological` |
| `graphic-pattern` | Padrão gráfico abstrato para superfície. | Específico nesta versão do catálogo; reusar sob demanda |
| `tapered-leg` | Pé inclinado, afunilado ou esculpido. | `mid-century-modern`, `scandinavian`, `baroque-rococo`, `rustic-farmhouse`, `brazilian-modernism` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.compositionLanguage` (`enum`), opções `graphic`, `asymmetrical`, `stacked-primitives`; default `graphic`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: graphic: padrões localizados; asymmetrical: distribuição irregular mas equilibrada; stacked-primitives: composição volumétrica de formas simples.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `graphic-pattern.motif` | `confetti` | enum | dots, stripes, zigzag, confetti, checker, terrazzo | - |
| `graphic-pattern.scaleRatio` | `0.18` | float | 0.02..0.6 | 0.01 |
| `stepped-profile.stepCount` | `3` | int | 1..8 | 1 |
| `panel.profile` | `trapezoid` | enum | rectangle, rounded-rectangle, oval, trapezoid | - |
| `tapered-leg.profile` | `square` | enum | round, square, cabriole, laminated | - |
| `upholstery.roundnessRatio` | `0.2` | float | 0..0.5 | 0.01 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira geométrica com encosto e apoios distintos | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo e base de formas contrastantes | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante assimétrica com módulos suportados | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário com frentes gráficas e puxadores distintos | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | carcaça geométrica expressiva com display funcional | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | gabinete colorido com frentes laminadas | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | recipiente geométrico de perfil escalonado | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de formas contrastantes | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de padrão gráfico com tampa | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco modular de formas coloridas | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de volumes contrastantes | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste escultural de formas empilhadas | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Luminária geométrica, estante escultural, relógio, espelho, vaso, mesa lateral, cabide. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Clareza de silhueta e padrão; partes coloridas estruturalmente conectadas; versão monocromática ainda distinta.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `18_memphis_design.png` (referência de direção de arte do projeto). Vitra — https://www.design-museum.de/en/collection/ (tendências pós-modernas).


---

## 19. Escandinavo — `scandinavian`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `19_scandinavian.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Proporções equilibradas, madeira clara, perfis suaves, planos simples e conforto; detalhes pequenos e funcionais.

**Variantes editoriais sugeridas:** light-timber, soft-modern, practical. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Estrutura legível e confortável; juntas e veios coerentes; poucos ornamentos e tons naturais editáveis.

**O que evitar / distinção de outros designs:** Não limitar a branco/bege; distingue-se de Japandi pela menor ênfase em altura baixa e encaixe japonês; não usar desgaste obrigatório.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | carvalho, bétula, madeira clara |
| Estrutura, peças secundárias e acabamentos | lã, linho, metal pintado |
| Contraste e componentes especiais | cerâmica e couro |

Paleta inicial editável: corpo `#D4B88D`, suporte `#E6DED1`, contraste `#7A8881`, acento `#596361`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `tapered-leg` | Pé inclinado, afunilado ou esculpido. | `mid-century-modern`, `memphis-design`, `baroque-rococo`, `rustic-farmhouse`, `brazilian-modernism` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `woven-surface` | Palhinha, vime, fibras, tecido estrutural trançado. | `solarpunk`, `japandi`, `rustic-farmhouse`, `brazilian-modernism`, `elven`, `fairy-fantasy` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.domesticLanguage` (`enum`), opções `light-timber`, `soft-modern`, `practical`; default `light-timber`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: light-timber: madeira clara e junta discreta; soft-modern: curvatura e estofado suave; practical: planos claros e manutenção fácil.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `tapered-leg.taperRatio` | `0.6` | float | 0.1..1 | 0.05 |
| `tapered-leg.tiltDegrees` | `7` | float | 0..30 | 1 |
| `panel.cornerRadiusRatio` | `0.08` | float | 0..0.49 | 0.01 |
| `upholstery.profile` | `flat` | enum | flat, tufted, sling, segmented | - |
| `upholstery.cushionThicknessMeters` | `0.06` | float | 0.005..0.25 | 0.005 |
| `handle.profile` | `knob` | enum | bar, loop, recessed, knob | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira leve de madeira e tecido | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo simples de madeira clara | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante aberta de módulos simples | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário planar com puxador discreto | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | monitor moderno com moldura e suporte discretos | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | geladeira de frente neutra integrada | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | recipiente de madeira/metal simples | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de vidro ou cerâmica suave | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de madeira com encaixe | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de madeira com ripas leves | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de acabamento discreto e liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de madeira/metal com cabeça limpa | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Aparador, luminária, bandeja, cabide, vaso, cesto, prateleira, banco. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Acabamento natural, pés apoiados, ergonomia preservada; sem detalhe ornamental inútil.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `19_scandinavian.png` (referência de direção de arte do projeto). Vitra — https://www.design-museum.de/en/collection/ (mobiliário moderno, referência geral).


---

## 20. Japandi — `japandi`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `20_japandi.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Volumes baixos, juntas de madeira legíveis, vazios, formas retas e curvatura contida; textura natural e assimetria equilibrada.

**Variantes editoriais sugeridas:** low-living, joinery, natural-minimal. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Encaixe construtivo como detalhe, superfícies sem ruído, módulos baixos quando função permitir; respeitar área útil.

**O que evitar / distinção de outros designs:** Não impor altura baixa a postes/armários altos; não confundir com Escandinavo apenas escurecendo madeira; não usar caricaturas culturais.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira clara/escura, bambu |
| Estrutura, peças secundárias e acabamentos | papel, linho, palhinha |
| Contraste e componentes especiais | cerâmica fosca, metal escuro |

Paleta inicial editável: corpo `#C8AE87`, suporte `#6F5741`, contraste `#E4DDD0`, acento `#687568`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `joinery` | Encaixe de madeira visual, pino, espiga ou junta. | `rustic-farmhouse`, `brazilian-modernism`, `medieval` |
| `woven-surface` | Palhinha, vime, fibras, tecido estrutural trançado. | `solarpunk`, `scandinavian`, `rustic-farmhouse`, `brazilian-modernism`, `elven`, `fairy-fantasy` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `scandinavian`, `baroque-rococo`, `rustic-farmhouse`, `ancient-mythological` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.joineryLanguage` (`enum`), opções `exposed`, `flush`, `framed`; default `exposed`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: exposed: encaixes visíveis; flush: encaixe nivelado; framed: molduras de madeira e preenchimento de trama/papel.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `joinery.jointType` | `tenon` | enum | tenon, dowel, half-lap, dovetail | - |
| `joinery.exposedRatio` | `0.55` | float | 0..1 | 0.05 |
| `woven-surface.pattern` | `plain` | enum | plain, twill, cane-hex | - |
| `panel.cornerRadiusRatio` | `0.04` | float | 0..0.49 | 0.01 |
| `lantern.frameCount` | `6` | int | 3..12 | 1 |
| `handle.profile` | `recessed` | enum | bar, loop, recessed, knob | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de estrutura baixa opcional e trama | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa baixa opcional com encaixes | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de madeira modular e juntas | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete de portas planas/ripadas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | display contemporâneo em suporte de madeira, não histórico | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | refrigerador integrado em gabinete discreto | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | recipiente de madeira e bandas ou cerâmica | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco cerâmico de perfil simples | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa com tampa encaixada | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco baixo de madeira | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de madeira com liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de lanterna com difusor translúcido | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Biombo, bandeja, lanterna de papel, mesa baixa, cesto, cerâmica, banco, sapateira. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Encaixes alinhados, trançado suportado e proporções serenas; altura autoral preservada quando compatível.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `20_japandi.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 21. Barroco / Rococó — `baroque-rococo`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `21_baroque_rococo.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Massas curvas, pés cabriole, molduras profundas, volutas e acantos; Barroco enfatiza drama e simetria, Rococó curvas assimétricas e conchas.

**Variantes editoriais sugeridas:** baroque-symmetric, rococo-asymmetric, court-furniture. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Ornamentos presos à superfície; hierarquia principal e secundária; pés e molduras com perfis contínuos; não misturar variantes sem escolha explícita.

**O que evitar / distinção de outros designs:** Evitar dourado integral; não confundir com Gótico vertical; não aplicar entalhes onde impedem abertura ou pegada.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira entalhada, madeira laqueada |
| Estrutura, peças secundárias e acabamentos | bronze dourado, veludo, mármore |
| Contraste e componentes especiais | porcelana, vidro |

Paleta inicial editável: corpo `#74513A`, suporte `#C6A15A`, contraste `#E7D9C3`, acento `#843F4A`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `elven` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `rustic-farmhouse`, `ancient-mythological` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `brazilian-modernism`, `high-fantasy`, `elven` |
| `tapered-leg` | Pé inclinado, afunilado ou esculpido. | `mid-century-modern`, `memphis-design`, `scandinavian`, `rustic-farmhouse`, `brazilian-modernism` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.ornamentLanguage` (`enum`), opções `baroque`, `rococo`; default `rococo`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: baroque: bilateral, massas dramáticas e volutas; rococo: conchas, curvas assimétricas e ornamento mais leve; não misturar padrões sem variante explícita.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `ornament.motif` | `scroll` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `ornament.densityRatio` | `0.65` | float | 0..1 | 0.05 |
| `carved-relief.depthMeters` | `0.008` | float | 0.0005..0.04 | 0.0005 |
| `tapered-leg.profile` | `cabriole` | enum | round, square, cabriole, laminated | - |
| `tapered-leg.curvatureRatio` | `0.6` | float | 0..0.75 | 0.05 |
| `upholstery.profile` | `tufted` | enum | flat, tufted, sling, segmented | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | poltrona estofada de pés curvos e moldura | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa console com pernas curvas e tampo | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante entalhada com cornija | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | cômoda/armário curvo de frentes ornamentadas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | monitor moderno em moldura histórica, adaptação explícita | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | gabinete de conservação contemporâneo com fachada decorada | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | A | recipiente torneado com bandas e ornamento moderado | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco/vaso porcelana com curvas e tampa | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú de madeira e relevo | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de jardim com ferro ornamentado | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | coletor decorativo com abertura livre | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste/candelabro de braços curvos | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Cômoda, espelho, candelabro, relógio, moldura, vaso, bandeja, puxador, console. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Ornamento segue suporte; limite de detalhe por LOD; simetria/assimetria correspondente à variante.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `21_baroque_rococo.png` (referência de direção de arte do projeto). V&A — https://www.vam.ac.uk/articles/the-rococo-style-an-introduction (recorte Rococó; diferenciar Barroco).


---

## 22. Gótico — `gothic`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `22_gothic.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Verticalidade, arcos ogivais, tracerias, pináculos, quadrifólios e perfis entalhados; usar ornamentação de madeira/pedra e ferro.

**Variantes editoriais sugeridas:** medieval-gothic, gothic-revival, ecclesiastical-inspired. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Arcos definidos por curvas/segmentos coerentes; traceria encaixada em moldura; ornamentos verticais não invadem uso.

**O que evitar / distinção de outros designs:** Não confundir com Dark Fantasy: não requer crânios, sangue, espinhos ou decadência; não misturar Barroco arbitrariamente.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira escura, pedra |
| Estrutura, peças secundárias e acabamentos | ferro forjado, bronze |
| Contraste e componentes especiais | vitral, tecido |

Paleta inicial editável: corpo `#4C382D`, suporte `#62615E`, contraste `#9B7A49`, acento `#713D48`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `pointed-arch` | Arco ogival e moldura superior. | `dark-fantasy` |
| `tracery` | Traceria de vãos góticos e padrões de vitral. | Específico nesta versão do catálogo; reusar sob demanda |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `baroque-rococo`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `steampunk`, `clockpunk`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dwarven`, `dark-fantasy` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.traceryLanguage` (`enum`), opções `lancet`, `quatrefoil`, `rose`; default `lancet`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: lancet: arcos estreitos; quatrefoil: traceria em quatro lóbulos; rose: traceria radial dentro de um vão compatível.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `pointed-arch.profile` | `lancet` | enum | lancet, equilateral, flattened | - |
| `pointed-arch.riseRatio` | `1.15` | float | 0.3..1.8 | 0.05 |
| `tracery.motif` | `quatrefoil` | enum | lancet, quatrefoil, rose | - |
| `tracery.divisionCount` | `4` | int | 3..12 | 1 |
| `lantern.profile` | `pointed` | enum | round, angular, floral, pointed | - |
| `hinge.profile` | `strap` | enum | strap, butt, concealed | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira alta de encosto ogival | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa madeira com travessas e detalhes ogivais | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante vertical de arcos e nichos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete entalhado com portas ogivais | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | N | monitor histórico não coerente, nova releitura requer perfil | Sem geração nesta combinação; diagnóstico de incompatibilidade. |
| Geladeira (`appliances.refrigerator`) | A | armário de conservação de inspiração gótica como adaptação | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tonel de madeira e aros escuros | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco cerâmico/vidro com moldura simples | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú de ferro e madeira com ferragens | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de madeira e ferro trabalhado | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de ferro com boca livre | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de ferro com lanterna ogival ou vitral | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Atril, armário alto, lanterna de vitral, espelho, sino, ferragem, relicário cenográfico. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Arcos e vãos legíveis, traceria conectada; decoração não bloqueia portas.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `22_gothic.png` (referência de direção de arte do projeto). V&A — https://www.vam.ac.uk/collections/gothic (motivos e objetos históricos; Revival é uma variante distinta).


---

## 23. Industrial — `industrial`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `23_industrial.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Estrutura de perfis metálicos, chapas, tubos, madeiras utilitárias, ferragens expostas e junções funcionais; geometria de fabricação plausível.

**Variantes editoriais sugeridas:** factory, workshop, loft. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Parafusos na junta, perfis com espessura, dutos com conexão; usar acabamento novo ou envelhecido conforme condição.

**O que evitar / distinção de outros designs:** Não exagerar ferrugem ou acrescentar engrenagens ornamentais; distinguir de Dieselpunk por utilidade contemporânea não alternativa histórica.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | aço, ferro, madeira |
| Estrutura, peças secundárias e acabamentos | chapa galvanizada, couro, borracha |
| Contraste e componentes especiais | vidro e etiquetas |

Paleta inicial editável: corpo `#62686A`, suporte `#8B6745`, contraste `#3C4040`, acento `#B98A42`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `bauhaus`, `magipunk` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `medieval`, `dwarven`, `magipunk` |
| `vent-grid` | Grade, veneziana, entrada de ar. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `brutalism` |
| `valve` | Válvula cenográfica com volante/alavanca e portas. | `steampunk`, `dieselpunk` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `latch` | Trava, fecho ou fechadura cenográfica. | `industrial-sci-fi`, `scrap-punk`, `medieval`, `dwarven`, `dark-fantasy` |
| `pedestal-support` | Base central em pedestal, trompete ou disco. | `atompunk`, `dieselpunk`, `clean-futurism`, `y2k-futurism`, `brutalism` |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `magipunk` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.constructionLanguage` (`enum`), opções `pipe-frame`, `angle-steel`, `sheet-metal`; default `angle-steel`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: pipe-frame: tubos e conexões; angle-steel: perfis angulares e fixações; sheet-metal: chapa dobrada e ventilação funcional.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `tube.section` | `square` | enum | round, square, oval | - |
| `fastener-array.fastenerType` | `bolt` | enum | rivet, screw, bolt, nail | - |
| `vent-grid.layout` | `horizontal` | enum | horizontal, vertical, radial | - |
| `panel.thicknessMeters` | `0.025` | float | 0.002..0.4 | 0.001 |
| `handle.profile` | `loop` | enum | bar, loop, recessed, knob | - |
| `segmented-panel.gapMeters` | `0.006` | float | 0.001..0.06 | 0.001 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira tubular ou de chapa e assento funcional | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | bancada madeira/metal | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | rack de perfis e prateleiras | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário de chapa com venezianas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | C | terminal industrial com carcaça e suporte | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | refrigerador comercial em aço | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tambor metálico | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco técnico com tampa e rótulo | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixote de chapa ou madeira reforçada | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de metal e madeira | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de chapa com liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de perfil metálico e luminária utilitária | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Bancada, estante de oficina, locker, carrinho, duto, ventilador, caixa de ferramentas, luminária. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Apoios claros e perfis sem interseção indevida; ferragens só onde há junta.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `23_industrial.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 24. Rústico / Farmhouse — `rustic-farmhouse`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `24_rustic_farmhouse.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Tábuas e travessas, madeira natural, encaixes simples, perfis torneados discretos, materiais domésticos artesanais.

**Variantes editoriais sugeridas:** farmhouse-painted, raw-timber, country-workshop. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Irregularidade superficial pequena e controlada; encaixes e apoios continuam precisos; pintura/desgaste editáveis.

**O que evitar / distinção de outros designs:** Não confundir com Medieval (tecnologia contemporânea permitida); não envelhecer obrigatoriamente todo objeto; evitar placas com texto aleatório.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira rústica, madeira pintada |
| Estrutura, peças secundárias e acabamentos | ferro, vime, linho |
| Contraste e componentes especiais | cerâmica, esmalte |

Paleta inicial editável: corpo `#A67A51`, suporte `#E6DCC8`, contraste `#706B54`, acento `#77513A`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `joinery` | Encaixe de madeira visual, pino, espiga ou junta. | `japandi`, `brazilian-modernism`, `medieval` |
| `tapered-leg` | Pé inclinado, afunilado ou esculpido. | `mid-century-modern`, `memphis-design`, `scandinavian`, `baroque-rococo`, `brazilian-modernism` |
| `woven-surface` | Palhinha, vime, fibras, tecido estrutural trançado. | `solarpunk`, `scandinavian`, `japandi`, `brazilian-modernism`, `elven`, `fairy-fantasy` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `steampunk`, `clockpunk`, `gothic`, `medieval`, `high-fantasy`, `dwarven`, `dark-fantasy` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `ancient-mythological` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.timberLanguage` (`enum`), opções `raw`, `painted`, `mixed`; default `mixed`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: raw: madeira natural; painted: pintura de marcenaria, sem desgaste obrigatório; mixed: estrutura de madeira e frentes pintadas.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `panel.thicknessMeters` | `0.035` | float | 0.002..0.4 | 0.001 |
| `joinery.jointType` | `half-lap` | enum | tenon, dowel, half-lap, dovetail | - |
| `turned-profile.profile` | `baluster` | enum | cylinder, tapered, baluster, spool | - |
| `hinge.profile` | `strap` | enum | strap, butt, concealed | - |
| `woven-surface.pattern` | `plain` | enum | plain, twill, cane-hex | - |
| `handle.profile` | `knob` | enum | bar, loop, recessed, knob | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de madeira e encosto de ripas | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa de cavalete/travessa e tampo tábuas | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de madeira ou escada | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário de tábuas e ferragens | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | monitor contemporâneo em suporte de madeira | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | C | geladeira em esmalte de linguagem campestre | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | barril madeira com aros | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco cerâmico ou vidro com tampa | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de feira de ripas | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de tábuas e suporte | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de madeira com liner separado | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de madeira com lanterna de metal | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Mesa de fazenda, cesta, leiteira, caixa de feira, cabide, pote, lanterna, armário. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Tábuas unidas, textura de madeira orientada; nenhuma irregularidade impede abrir gaveta.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `24_rustic_farmhouse.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 25. Modernismo brasileiro — `brazilian-modernism`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `25_modernismo_brasileiro.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Madeira de veios marcados, curvas estruturais esculturais, encaixes precisos, palhinha e couro tensionado; volumes leves apesar da madeira maciça.

**Variantes editoriais sugeridas:** solid-wood, cane-webbing, leather-lounge. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Veios orientados por peça; estrutura de madeira e trama/couro apoiados; evitar reduzir design brasileiro a decoração tropical.

**O que evitar / distinção de outros designs:** Não copiar peças autorais literalmente; distinguir de Mid-Century pela materialidade e construção; não exigir espécie de madeira ameaçada real.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira tropical de aparência representativa |
| Estrutura, peças secundárias e acabamentos | couro, palhinha, tecido |
| Contraste e componentes especiais | metal, cerâmica |

Paleta inicial editável: corpo `#795033`, suporte `#B98A55`, contraste `#D8B77B`, acento `#576D51`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `branch-frame` | Estrutura orgânica ramificada. | `solarpunk`, `biopunk`, `art-nouveau`, `elven`, `fairy-fantasy`, `aquatic-atlantean` |
| `tapered-leg` | Pé inclinado, afunilado ou esculpido. | `mid-century-modern`, `memphis-design`, `scandinavian`, `baroque-rococo`, `rustic-farmhouse` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `fairy-fantasy`, `aquatic-atlantean` |
| `woven-surface` | Palhinha, vime, fibras, tecido estrutural trançado. | `solarpunk`, `scandinavian`, `japandi`, `rustic-farmhouse`, `elven`, `fairy-fantasy` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `high-fantasy`, `elven` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `joinery` | Encaixe de madeira visual, pino, espiga ou junta. | `japandi`, `rustic-farmhouse`, `medieval` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.craftLanguage` (`enum`), opções `solid-wood`, `cane`, `leather-sling`; default `solid-wood`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: solid-wood: estrutura escultural e encaixes; cane: trama em moldura; leather-sling: couro tensionado entre apoios, sem almofada obrigatória.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `tapered-leg.profile` | `laminated` | enum | round, square, cabriole, laminated | - |
| `tapered-leg.curvatureRatio` | `0.32` | float | 0..0.75 | 0.05 |
| `woven-surface.pattern` | `cane-hex` | enum | plain, twill, cane-hex | - |
| `woven-surface.tensionRatio` | `0.9` | float | 0.2..1 | 0.05 |
| `upholstery.profile` | `sling` | enum | flat, tufted, sling, segmented | - |
| `joinery.exposedRatio` | `0.45` | float | 0..1 | 0.05 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | poltrona madeira com couro ou palhinha | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo escultural e pés esculpidos | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante modular de madeira e junções | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | aparador com frentes de madeira/palhinha | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | monitor moderno em moldura/suporte de madeira | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | gabinete moderno integrado ao mobiliário | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | recipiente de madeira/metal de desenho moderno | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco cerâmico de perfil escultural | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de madeira com encaixes | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de madeira escultural | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de madeira/trama com liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste/luminária com perfil escultural e difusor | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Poltrona, aparador, carrinho de chá, revisteiro, banco, mesa baixa, luminária, bandeja. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Trama tensionada e fixada, apoio de couro coerente; formas esculturais legíveis sem padrão tropical.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `25_modernismo_brasileiro.png` (referência de direção de arte do projeto). ArchDaily — https://www.archdaily.com/1044353/tradition-and-modernity-in-brazilian-furniture (contexto de tradição e modernidade no mobiliário brasileiro).


---

## 26. Medieval — `medieval`

**Contrato de design v1 · Prioridade P1 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `26_medieval.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Tábuas espessas, cavaletes, aduelas, ferros forjados, ferragens robustas, encaixes artesanais e perfis torneados simples; evitar idealização uniforme de épocas.

**Variantes editoriais sugeridas:** tavern, castle-workshop, village. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Construção pré-industrial plausível; aros seguem perfil do tonel; portas possuem dobradiças; iluminação por chama cenográfica.

**O que evitar / distinção de outros designs:** Sem eletrônicos modernos em reconstrução; distinguir de High Fantasy pela ausência de magia obrigatória; não aplicar arquitetura gótica a tudo.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira, ferro |
| Estrutura, peças secundárias e acabamentos | couro, corda, pedra |
| Contraste e componentes especiais | cerâmica, bronze |

Paleta inicial editável: corpo `#805A3A`, suporte `#45474A`, contraste `#BBA07B`, acento `#9B7548`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `high-fantasy`, `dwarven`, `ancient-mythological` |
| `joinery` | Encaixe de madeira visual, pino, espiga ou junta. | `japandi`, `rustic-farmhouse`, `brazilian-modernism` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `dwarven`, `magipunk` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `steampunk`, `clockpunk`, `gothic`, `rustic-farmhouse`, `high-fantasy`, `dwarven`, `dark-fantasy` |
| `latch` | Trava, fecho ou fechadura cenográfica. | `industrial-sci-fi`, `scrap-punk`, `industrial`, `dwarven`, `dark-fantasy` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `high-fantasy`, `ancient-mythological` |
| `coopered-staves` | Aduelas e aros de tonel; não pertencem ao estilo artístico. | Específico nesta versão do catálogo; reusar sob demanda |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `rope` | Corda cenográfica, alça ou amarração. | Específico nesta versão do catálogo; reusar sob demanda |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.craftContext` (`enum`), opções `village`, `tavern`, `castle`; default `village`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: village: marcenaria simples; tavern: madeira robusta e ferragens utilitárias; castle: apoios e reforços mais elaborados, sem magia obrigatória.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `coopered-staves.staveCount` | `16` | int | 6..36 | 1 |
| `coopered-staves.bandCount` | `3` | int | 1..6 | 1 |
| `hinge.profile` | `strap` | enum | strap, butt, concealed | - |
| `fastener-array.fastenerType` | `nail` | enum | rivet, screw, bolt, nail | - |
| `joinery.jointType` | `tenon` | enum | tenon, dowel, half-lap, dovetail | - |
| `lantern.frameCount` | `4` | int | 3..12 | 1 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira madeira com encaixes | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa cavalete e tampo tábuas | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de madeira com suportes | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário de tábuas com ferragens | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | N | monitor eletrônico histórico não suportado | Sem geração nesta combinação; diagnóstico de incompatibilidade. |
| Geladeira (`appliances.refrigerator`) | A | armário de conservação sem alegar refrigeração histórica | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tonel aduelado com aros | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | jarro/frasco de vidro ou cerâmica com rolha | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixote madeira ou baú | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco rústico de tábuas | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | recipiente de madeira/metal com liner se adaptação moderna | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de madeira/ferro com lanterna não elétrica | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Baú, barril, caixote, banco, mesa, lamparina, balde, atril, jarro, cesto. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Tábuas, apoios e ferragens conectados; sem anacronismo não rotulado; função reconhecível.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `26_medieval.png` (referência de direção de arte do projeto). V&A — https://www.vam.ac.uk/collections/gothic (repertório histórico parcial, não toda cultura material medieval).


---

## 27. High Fantasy — `high-fantasy`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `27_high_fantasy.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Estruturas de fantasia heroica com formas heráldicas, ornamentos legíveis, metais trabalhados e cristais como módulos; combinar lógica artesanal e magia ficcional.

**Variantes editoriais sugeridas:** courtly-magic, adventurer, arcane-library. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Ornamentos destacam função e hierarquia; cristais em suportes; runas são padrões ficcionais; magia opcional.

**O que evitar / distinção de outros designs:** Não confundir com Magipunk: artefato mágico sem máquina tecnológica obrigatória; não usar cristais em cada superfície.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira, pedra, bronze |
| Estrutura, peças secundárias e acabamentos | tecido, metal precioso simulado |
| Contraste e componentes especiais | cristal, vidro, esmalte |

Paleta inicial editável: corpo `#5B473B`, suporte `#B69A58`, contraste `#355B8C`, acento `#8C61C1`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `baroque-rococo`, `gothic`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `crystal` | Cristal simples ou agrupamento ornamental/energético. | `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `magipunk`, `aquatic-atlantean` |
| `glyph-pattern` | Padrão simbólico ficcional ou motivo cultural explicitamente selecionado. | `dark-fantasy`, `ancient-mythological`, `magipunk` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `steampunk`, `clockpunk`, `gothic`, `rustic-farmhouse`, `medieval`, `dwarven`, `dark-fantasy` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `ancient-mythological` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `dwarven`, `ancient-mythological` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `elven` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.fantasyTradition` (`enum`), opções `court`, `adventurer`, `arcane`; default `court`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: court: heráldica e materiais trabalhados; adventurer: robustez e ferragens; arcane: cristais e runas apenas em módulos mágicos.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `ornament.motif` | `geometric` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `ornament.densityRatio` | `0.45` | float | 0..1 | 0.05 |
| `crystal.facetCount` | `6` | int | 3..12 | 1 |
| `crystal.emissionStrength` | `0.7` | float | 0..4 | 0.05 |
| `glyph-pattern.motif` | `fictional-runes` | enum | fictional-runes, arcane-circuit, classical-geometry, egyptian-inspired | - |
| `upholstery.profile` | `tufted` | enum | flat, tufted, sling, segmented | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira heráldica ou trono com relevo | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa arcana com superfície livre | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de biblioteca encantada | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário com motivos e puxadores | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | visor mágico como nova estratégia de exibição, não mero reskin | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | câmara de conservação encantada rotulada | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tonel com aros e selo arcano opcional | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco alquímico e tampa | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú com trava e ornamentos | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de praça fantástica com suportes | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | recipiente de coleta em cenário fantástico | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste com lanterna ou cristal suportado | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Baú mágico, atril, luminária cristal, estandarte, frasco alquímico, pedestal, espelho, mesa de estudo. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Cristais presos ou suspensão explicitamente suportada pelo perfil; símbolos legíveis no LOD; função preservada.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `27_high_fantasy.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 28. Élfico — `elven`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `28_elfico.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Estruturas finas ramificadas, curvas ascendentes e folhas estilizadas, proporções elegantes e linhas que parecem crescidas, mas com suporte funcional.

**Variantes editoriais sugeridas:** woodland, courtly, silverleaf. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Ramos convergem em nós, ornamentos seguem fluxo estrutural, vidro sustentado; silhueta delgada sem fragilidade arbitrária.

**O que evitar / distinção de outros designs:** Distinguir de Art Nouveau pela fantasia de crescimento; de Fairy Fantasy pela escala humana elegante e motivos menos lúdicos.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira clara/trabalhada, metal delicado |
| Estrutura, peças secundárias e acabamentos | tecido, vidro |
| Contraste e componentes especiais | pedra polida, cristal, folhas |

Paleta inicial editável: corpo `#B5A17A`, suporte `#717D55`, contraste `#D3CCB5`, acento `#85B9B3`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `branch-frame` | Estrutura orgânica ramificada. | `solarpunk`, `biopunk`, `art-nouveau`, `brazilian-modernism`, `fairy-fantasy`, `aquatic-atlantean` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `baroque-rococo`, `gothic`, `high-fantasy`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `perimeter-trim` | Friso contínuo em borda real, não necessariamente metálico. | `atompunk`, `solarpunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `baroque-rococo` |
| `crystal` | Cristal simples ou agrupamento ornamental/energético. | `high-fantasy`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `magipunk`, `aquatic-atlantean` |
| `woven-surface` | Palhinha, vime, fibras, tecido estrutural trançado. | `solarpunk`, `scandinavian`, `japandi`, `rustic-farmhouse`, `brazilian-modernism`, `fairy-fantasy` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `upholstery` | Estofamento, almofada, couro tensionado. | `atompunk`, `steampunk`, `y2k-futurism`, `scrap-punk`, `art-deco`, `art-nouveau`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `brazilian-modernism`, `high-fantasy` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.botanicalLanguage` (`enum`), opções `leaf`, `vine`, `branch`; default `leaf`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: leaf: folhas em moldura; vine: curvas entrelaçadas; branch: ramificações estruturais com pontos de apoio.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `branch-frame.taperRatio` | `0.48` | float | 0.25..0.85 | 0.02 |
| `branch-frame.curvatureRatio` | `0.72` | float | 0..0.8 | 0.05 |
| `ornament.motif` | `leaf` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `ornament.densityRatio` | `0.35` | float | 0..1 | 0.05 |
| `lantern.profile` | `floral` | enum | round, angular, floral, pointed | - |
| `carved-relief.motif` | `leaf` | enum | floral, leaf, scroll, geometric, fluted, wave, classical | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de ramos elegantes e estofado | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo sobre base ramificada | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de ramos e nichos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete com frentes curvas e motivos foliares | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | visor mágico de moldura élfica, perfil novo | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | câmara encantada de conservação rotulada | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | A | tonel de perfil orgânico com juntas e tampa | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de vidro com moldura foliar | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú esculpido com fecho | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco orgânico de madeira | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | coletor de cesta orgânica com liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste ramificado com luminária floral | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Harpa, biombo, espelho, lanterna floral, baú, estante ramificada, vaso, pedestal. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Junções ramificadas contínuas; assento/tampo apoiado; folhas não atravessam regiões de uso.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `28_elfico.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 29. Anão / Dwarven — `dwarven`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `29_anao_dwarven.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Volumes baixos e robustos, pedra talhada, placas metálicas, reforços angulares, encaixes pesados e motivos geométricos repetidos.

**Variantes editoriais sugeridas:** forge, stone-hall, mine. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Apoios maciços e juntas legíveis; relevos angulares em superfícies adequadas; engrenagens apenas em mecanismos.

**O que evitar / distinção de outros designs:** Não confundir com Brutalismo (sem motivo artesanal/forja) ou Steampunk (sem vapor obrigatório); evitar ouro em todas as bordas.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | pedra, ferro, madeira grossa |
| Estrutura, peças secundárias e acabamentos | bronze, couro |
| Contraste e componentes especiais | minerais e cristais |

Paleta inicial editável: corpo `#6F6C64`, suporte `#493D34`, contraste `#B48D49`, acento `#A55036`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `ancient-mythological` |
| `stepped-profile` | Degraus, volumes escalonados e cornijas geométricas. | `art-deco`, `brutalism`, `memphis-design`, `ancient-mythological` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `magipunk` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `steampunk`, `clockpunk`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dark-fantasy` |
| `latch` | Trava, fecho ou fechadura cenográfica. | `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dark-fantasy` |
| `gear` | Engrenagem cenográfica ou mecanismo visual com passo compatível. | `steampunk`, `clockpunk`, `magipunk` |
| `crystal` | Cristal simples ou agrupamento ornamental/energético. | `high-fantasy`, `elven`, `dark-fantasy`, `fairy-fantasy`, `magipunk`, `aquatic-atlantean` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.forgeLanguage` (`enum`), opções `stone`, `forged-metal`, `reinforced-timber`; default `stone`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: stone: blocos e relevos; forged-metal: reforços e juntas de forja; reinforced-timber: madeira espessa e placas metálicas.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `panel.thicknessMeters` | `0.065` | float | 0.002..0.4 | 0.001 |
| `stepped-profile.stepCount` | `3` | int | 1..8 | 1 |
| `carved-relief.motif` | `geometric` | enum | floral, leaf, scroll, geometric, fluted, wave, classical | - |
| `fastener-array.fastenerType` | `bolt` | enum | rivet, screw, bolt, nail | - |
| `lantern.profile` | `angular` | enum | round, angular, floral, pointed | - |
| `ornament.motif` | `zigzag` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira maciça pedra/madeira com reforços | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa de forja com pernas robustas | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de blocos ou madeira reforçada | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete anguloso com ferragens | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | visor de forja mágico, perfil de display novo | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | câmara mineral encantada explicitamente fictícia | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tonel reforçado de madeira e metal | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco cerâmico/metal com tampa | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú blindado com reforços | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco robusto de pedra | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor de pedra com liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de pedra e metal com lanterna | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Bigorna, forno cenográfico, carrinho de mina, baú, suporte de ferramentas, caneca, lanterna, mesa de forja. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Massa apoiada, entalhes sem comprometer paredes, ferragens coerentes; escala ajustável sem caricatura.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `29_anao_dwarven.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 30. Dark Fantasy — `dark-fantasy`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `30_dark_fantasy.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Perfis tensos, arcos escuros, pontas controladas, volumes pesados e elementos ritualísticos ficcionais; estrutura sombria mesmo quando nova.

**Variantes editoriais sugeridas:** fallen-court, grim-forge, haunted-relic. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Usar assimetria ou verticalidade com parcimônia; pontas e ornamentos fora das superfícies de uso; desgaste opcional via condição.

**O que evitar / distinção de outros designs:** Não confundir com Gótico histórico: fantasia sombria é intencional; não depender de gore ou símbolos reais; dano não obrigatório.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | ferro escuro, madeira, pedra |
| Estrutura, peças secundárias e acabamentos | couro, bronze patinado |
| Contraste e componentes especiais | tecido escuro, cristal |

Paleta inicial editável: corpo `#35343A`, suporte `#61544A`, contraste `#79413F`, acento `#A17C59`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `pointed-arch` | Arco ogival e moldura superior. | `gothic` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `ancient-mythological`, `aquatic-atlantean` |
| `crystal` | Cristal simples ou agrupamento ornamental/energético. | `high-fantasy`, `elven`, `dwarven`, `fairy-fantasy`, `magipunk`, `aquatic-atlantean` |
| `glyph-pattern` | Padrão simbólico ficcional ou motivo cultural explicitamente selecionado. | `high-fantasy`, `ancient-mythological`, `magipunk` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `fairy-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `latch` | Trava, fecho ou fechadura cenográfica. | `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven` |
| `hinge` | Dobradiça e pivô de tampa/porta. | `steampunk`, `clockpunk`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `dwarven` |
| `repair-patch` | Remendo de reparo visual, independente de dano automático. | `scrap-punk` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.grimLanguage` (`enum`), opções `fallen-court`, `forged`, `relic`; default `relic`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: fallen-court: verticalidade e tecido pesado; forged: metal escuro e apoios; relic: motivo simbólico localizado, sem impor dano.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `pointed-arch.riseRatio` | `1.25` | float | 0.3..1.8 | 0.05 |
| `ornament.motif` | `scroll` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `ornament.densityRatio` | `0.42` | float | 0..1 | 0.05 |
| `crystal.emissionStrength` | `0.45` | float | 0..4 | 0.05 |
| `lantern.profile` | `pointed` | enum | round, angular, floral, pointed | - |
| `carved-relief.depthMeters` | `0.007` | float | 0.0005..0.04 | 0.0005 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira/trono com encosto alto e ornamento contido | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa pesada de madeira/pedra | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante alta escura com arcos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete ritualístico com portas válidas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | visor amaldiçoado ficcional via estratégia própria | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | câmara encantada sombria explicitamente ficcional | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | tonel madeira/ferro com reforço | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de vidro escuro com selo | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú com fecho e ornamento | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de pedra/ferro com área útil | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | coletor de aspecto sombrio mas abertura livre | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de ferro com lanterna escura | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Relicário cenográfico, baú, candelabro, espelho, pedestal, atril, frasco, estandarte. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Silhueta sombria sem depender de preto; sem pontas atravessando assento; conservação independente.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `30_dark_fantasy.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 31. Fairy Fantasy — `fairy-fantasy`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `31_fairy_fantasy.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Formas inspiradas em cogumelos, folhas, flores, sementes, raízes; elementos naturais ampliados ou combinados como mobiliário; ritmo lúdico sem perder leitura.

**Variantes editoriais sugeridas:** mushroom, flower, woodland-miniature. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Motivo natural constitui silhueta ou módulo funcional; raízes se conectam; pétalas não cortam áreas úteis; escala humana ou miniatura declarada.

**O que evitar / distinção de outros designs:** Não confundir com Élfico de linhas finas e solenes; evitar excesso de brilho e decoração uniforme; sem copiar fauna real como brinquedo.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | madeira/raiz fictícia, material fúngico |
| Estrutura, peças secundárias e acabamentos | fibras, pétalas, pedra |
| Contraste e componentes especiais | vidro, cristal, bronze delicado |

Paleta inicial editável: corpo `#906B4B`, suporte `#729B59`, contraste `#C67A9E`, acento `#D7A3DE`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `branch-frame` | Estrutura orgânica ramificada. | `solarpunk`, `biopunk`, `art-nouveau`, `brazilian-modernism`, `elven`, `aquatic-atlantean` |
| `membrane` | Membrana/tela orgânica ou superfície flexível fictícia. | `biopunk`, `aquatic-atlantean` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `aquatic-atlantean` |
| `planter` | Jardineira e suporte de vegetação integrado. | `solarpunk` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `crystal` | Cristal simples ou agrupamento ornamental/energético. | `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `magipunk`, `aquatic-atlantean` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological`, `aquatic-atlantean` |
| `woven-surface` | Palhinha, vime, fibras, tecido estrutural trançado. | `solarpunk`, `scandinavian`, `japandi`, `rustic-farmhouse`, `brazilian-modernism`, `elven` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.natureMotif` (`enum`), opções `mushroom`, `flower`, `seed`, `leaf`; default `mushroom`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: mushroom: perfil de chapéu e haste; flower: pétalas e núcleo apoiado; seed: cápsula de casca; leaf: superfície foliar sustentada.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `branch-frame.curvatureRatio` | `0.65` | float | 0..0.8 | 0.05 |
| `shell.bulgeRatio` | `0.4` | float | 0..0.65 | 0.01 |
| `ornament.motif` | `floral` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `lantern.profile` | `floral` | enum | round, angular, floral, pointed | - |
| `planter.plantDensityRatio` | `0.4` | float | 0..1 | 0.05 |
| `crystal.emissionStrength` | `0.35` | float | 0..4 | 0.05 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de folha ou raiz e assento útil | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa de cogumelo com haste apoiada | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante ramificada com níveis | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete de semente/concha com portas | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | N | monitor eletrônico não recomendado | Sem geração nesta combinação; diagnóstico de incompatibilidade. |
| Geladeira (`appliances.refrigerator`) | A | câmara de conservação mágica, perfil novo explícito | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | reservatório de semente com abertura | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de flor/bolota com gargalo | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú de casca e fecho | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de raízes e folha | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | coletor de fruto oco com liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de flor com difusor sustentado | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Luminária flor, cadeira folha, mesa cogumelo, baú semente, portinhola, jardineira, pote, ponte decorativa. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Motivo reconhecível em clay; suporte contínuo; escala e função declaradas; nenhuma raiz flutuante.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `31_fairy_fantasy.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 32. Mitológico / Civilizações antigas — `ancient-mythological`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `32_mitologico_civilizacoes_antigas.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Proporções clássicas ou egípcias conforme variante; colunas, perfis cerâmicos, baixos-relevos, motivos geométricos específicos de tradição; volumes de pedra, madeira e bronze.

**Variantes editoriais sugeridas:** greek, roman, egyptian, fictional-syncretic. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Escolher subtradição antes de resolver motivos; não misturar automaticamente Egito, Grécia e Roma; objetos ficcionais rotulados.

**O que evitar / distinção de outros designs:** Não tratar civilizações como equivalentes; não usar hieróglifos sem significado como reconstrução histórica; sem tecnologia moderna não rotulada.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | pedra, terracota, madeira |
| Estrutura, peças secundárias e acabamentos | bronze, linho, pigmentos |
| Contraste e componentes especiais | vidro e esmalte |

Paleta inicial editável: corpo `#D9C4A1`, suporte `#8D6A47`, contraste `#A74E36`, acento `#345D8D`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `turned-profile` | Peça torneada, eixo, pé ornamental, vaso, coluna curta. | `steampunk`, `clockpunk`, `art-deco`, `bauhaus`, `mid-century-modern`, `scandinavian`, `japandi`, `baroque-rococo`, `rustic-farmhouse` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `aquatic-atlantean` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `aquatic-atlantean` |
| `stepped-profile` | Degraus, volumes escalonados e cornijas geométricas. | `art-deco`, `brutalism`, `memphis-design`, `dwarven` |
| `column` | Coluna estrutural ou pedestal clássico. | `art-deco`, `aquatic-atlantean` |
| `panel` | Painel estrutural, tampo, chapa, tábua ou lateral. | `solarpunk`, `scrap-punk`, `art-deco`, `brutalism`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy`, `dwarven` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `aquatic-atlantean` |
| `handle` | Puxador, pegador ou alça funcional. | `steampunk`, `cyberpunk`, `solarpunk`, `dieselpunk`, `cassette-futurism`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `bauhaus`, `mid-century-modern`, `memphis-design`, `scandinavian`, `japandi`, `baroque-rococo`, `gothic`, `industrial`, `rustic-farmhouse`, `brazilian-modernism`, `medieval`, `high-fantasy` |
| `glyph-pattern` | Padrão simbólico ficcional ou motivo cultural explicitamente selecionado. | `high-fantasy`, `dark-fantasy`, `magipunk` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.culturalTradition` (`enum`), opções `greek`, `roman`, `egyptian`, `fictional-syncretic`; default `greek`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: greek: perfis cerâmicos e motivos gregos; roman: arcas, molduras e repertório romano; egyptian: capitéis e motivos egípcios com curadoria; fictional-syncretic: mistura explicitamente ficcional. Revisar motivos/paletas para cada tradição.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `column.profile` | `fluted` | enum | plain, fluted, twisted, tapered | - |
| `column.fluteCount` | `12` | int | 4..32 | 1 |
| `ornament.motif` | `geometric` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `carved-relief.motif` | `classical` | enum | floral, leaf, scroll, geometric, fluted, wave, classical | - |
| `glyph-pattern.motif` | `classical-geometry` | enum | fictional-runes, arcane-circuit, classical-geometry, egyptian-inspired | - |
| `turned-profile.profile` | `baluster` | enum | cylinder, tapered, baluster, spool | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de tradição escolhida, madeira/pedra e proporções coerentes | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa de suportes clássicos ou egípcios | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de madeira com nichos de adaptação | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | arca/gabinete com relevo específico | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | N | monitor histórico não suportado | Sem geração nesta combinação; diagnóstico de incompatibilidade. |
| Geladeira (`appliances.refrigerator`) | A | câmara de conservação ficcional ou armário, não geladeira antiga | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | reservatório/tonel conforme tradição e técnica documentada | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | ânfora/frasco cerâmico ou vidro | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | arca com fecho e relevo | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de pedra/madeira com apoios | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | coletor contemporâneo de inspiração antiga | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | coluna com suporte de luminária cenográfica | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Ânfora, cratera, coluna, banco, mesa, lâmpada a óleo cenográfica, caixa, pedestal, mosaico. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Motivos coerentes com tradição escolhida; recipientes fechados; sem misturas acidentais de repertório.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `32_mitologico_civilizacoes_antigas.png` (referência de direção de arte do projeto). The Met — https://www.metmuseum.org/essays/roman-stuccowork e https://www.metmuseum.org/es/about-the-met/collection-areas/greek-and-roman-art; UCL — https://www.ucl.ac.uk/museums-static/digitalegypt/furniture/roman.html (mobiliário no Egito romano, não generalizar a outras épocas).


---

## 33. Magipunk / Arcanepunk — `magipunk`

**Contrato de design v1 · Prioridade P2 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `33_magipunk_arcanepunk.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Tecnologia ficcional movida por magia: máquinas com alojamentos de cristal, condutos energéticos, interfaces rúnicas, módulos substituíveis e suporte mecânico.

**Variantes editoriais sugeridas:** arcane-industrial, civic-magic, laboratory. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Fonte, condução e interface formam cadeia visual coerente; cristal com encaixe; runas ficcionais; não colocar mecanismo em todo mobiliário.

**O que evitar / distinção de outros designs:** Distinguir de Steampunk pela energia arcana e de High Fantasy pela engenharia modular; evitar simplesmente substituir toda luz por cristal.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | bronze, aço, madeira técnica |
| Estrutura, peças secundárias e acabamentos | vidro, pedra, couro |
| Contraste e componentes especiais | cristais emissivos, esmalte |

Paleta inicial editável: corpo `#514635`, suporte `#B48B4F`, contraste `#375F89`, acento `#8C5BCB`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `crystal` | Cristal simples ou agrupamento ornamental/energético. | `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `aquatic-atlantean` |
| `glyph-pattern` | Padrão simbólico ficcional ou motivo cultural explicitamente selecionado. | `high-fantasy`, `dark-fantasy`, `ancient-mythological` |
| `tube` | Tubo, arco, duto ou estrutura tubular curva. | `steampunk`, `solarpunk`, `dieselpunk`, `biopunk`, `industrial-sci-fi`, `scrap-punk`, `art-nouveau`, `bauhaus`, `industrial` |
| `connector` | Plugue/porta e flange de encaixe técnico ou arcano. | `cyberpunk`, `cassette-futurism`, `biopunk`, `industrial-sci-fi` |
| `control-panel` | Interface com controles táteis, tela, indicadores. | `cyberpunk`, `cassette-futurism`, `y2k-futurism` |
| `gear` | Engrenagem cenográfica ou mecanismo visual com passo compatível. | `steampunk`, `clockpunk`, `dwarven` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `aquatic-atlantean` |
| `light-strip` | Indicador ou faixa emissiva com lente e alojamento. | `atompunk`, `cyberpunk`, `solarpunk`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism` |
| `segmented-panel` | Divisão de uma carcaça em painéis funcionais ou módulos substituíveis. | `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `scrap-punk`, `industrial` |
| `fastener-array` | Rebites, parafusos, pregos ou pinos repetidos em juntas. | `steampunk`, `cyberpunk`, `dieselpunk`, `clockpunk`, `industrial-sci-fi`, `scrap-punk`, `industrial`, `medieval`, `dwarven` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.arcaneSystem` (`enum`), opções `crystal-grid`, `rune-circuit`, `alchemical`; default `crystal-grid`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: crystal-grid: fonte cristal e condutos; rune-circuit: interface e canais simbólicos; alchemical: recipientes e conexões de fluido ficcional.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `crystal.emissionStrength` | `1.25` | float | 0..4 | 0.05 |
| `crystal.facetCount` | `6` | int | 3..12 | 1 |
| `glyph-pattern.motif` | `arcane-circuit` | enum | fictional-runes, arcane-circuit, classical-geometry, egyptian-inspired | - |
| `glyph-pattern.emissionStrength` | `0.8` | float | 0..4 | 0.05 |
| `tube.outerRadiusMeters` | `0.014` | float | 0.002..0.15 | 0.001 |
| `control-panel.layout` | `mixed` | enum | keys, dials, mixed | - |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de laboratório com ajuste modular opcional | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | mesa arcana com módulos fora da área de trabalho | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante de equipamentos rúnicos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | armário com fechadura mágica e painel | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | terminal arcano com exibição implementada especificamente | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | câmara de conservação mágica com fonte e portas | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | reservatório arcano com conduto e tampa | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco alquímico técnico com lente | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | caixa de energia/armazenagem com fechos | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de infraestrutura arcana | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | C | coletor com selo/painel e abertura | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste com cristal em suporte e conduto | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Reator ficcional, terminal rúnico, estação alquímica, portal decorativo, caixa de energia, luminária, instrumento. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Cristal contido, condutos conectados, interface legível sem bloom; exportação emissiva documentada.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `33_magipunk_arcanepunk.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.


---

## 34. Aquático / Atlante — `aquatic-atlantean`

**Contrato de design v1 · Prioridade P3 · Disponibilidade: proposta, confirmar no registry**

**Prancha de referência:** `34_aquatico_atlante.png` no arquivo `PropCraft_34_Estilos_Referencias.zip`. A imagem orienta formas e composição, não exige reproduzir cada prop literalmente.

### Identidade e gramática visual

Perfis de conchas, curvas em ondas, ramificações coralinas, madrepérola, volumes hidrodinâmicos ou arquitetura marinha fictícia.

**Variantes editoriais sugeridas:** coral-grown, shell-craft, tidal-classical. Cada variante deve resolver para perfis implementados ou permanecer planejada. Não criar um enum duplicado de `parameters.design` para esses nomes.

**Regras de assinatura (MUST quando aplicáveis):** Ramos de coral sustentados, conchas com espessura e apoio, motivos de onda seguem estrutura; emissão localizada e opcional.

**O que evitar / distinção de outros designs:** Não supor que todo objeto esteja submerso; diferenciar de Biopunk por repertório marinho não laboratorial; não exigir coral real.

### Materiais, acabamentos e paleta

| Papel | Materiais preferenciais |
|---|---|
| Corpo e superfícies dominantes | pedra marinha fictícia, concha, coral simulado |
| Estrutura, peças secundárias e acabamentos | bronze, vidro, compósito |
| Contraste e componentes especiais | madrepérola, cristal |

Paleta inicial editável: corpo `#C7BDB1`, suporte `#4F9294`, contraste `#C88571`, acento `#9CD0DB`. A escolha de cores é sugestão de autoria, não restrição de identidade. Resolver presets/slots por tipo de componente conforme seção 4 da fundação; propriedades físicas dependem do material, não da paleta. Aplicar condição de conservação separadamente. Não tornar todos os materiais metálicos, transparentes ou luminosos por identidade estética.

### Elementos e peças constituintes — biblioteca compartilhada

Estes tipos são elegíveis, não uma lista de peças obrigatórias para todos os props. Para um arquétipo selecionado, tornar requeridos apenas seus apoios e módulos que garantem função. O primeiro conjunto de identidade vem das formas e materiais, não da quantidade de adereços. Consulte o catálogo comum para faixas, encaixes, defaults, LOD e material roles.

| Componente | Papel na composição | Outros designs que reutilizam o mesmo tipo |
|---|---|---|
| `branch-frame` | Estrutura orgânica ramificada. | `solarpunk`, `biopunk`, `art-nouveau`, `brazilian-modernism`, `elven`, `fairy-fantasy` |
| `shell` | Carcaça contínua, cápsula, concha ou corpo moldado; componente ou arquétipo conforme papel. | `atompunk`, `cyberpunk`, `dieselpunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `industrial-sci-fi`, `y2k-futurism`, `brutalism`, `mid-century-modern`, `memphis-design`, `brazilian-modernism`, `fairy-fantasy` |
| `membrane` | Membrana/tela orgânica ou superfície flexível fictícia. | `biopunk`, `fairy-fantasy` |
| `ornament` | Motivo decorativo integrado, repetição e simetria. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological` |
| `carved-relief` | Entalhe/baixo-relevo em superfície sólida. | `art-nouveau`, `brutalism`, `baroque-rococo`, `gothic`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `ancient-mythological` |
| `lens` | Lente, difusor, vidro de tela ou superfície translúcida. | `atompunk`, `cassette-futurism`, `biopunk`, `clean-futurism`, `y2k-futurism`, `art-deco`, `art-nouveau`, `magipunk` |
| `crystal` | Cristal simples ou agrupamento ornamental/energético. | `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `magipunk` |
| `lantern` | Luminária, lanterna ou cabeçote com moldura/difusor. | `steampunk`, `clockpunk`, `art-deco`, `art-nouveau`, `japandi`, `baroque-rococo`, `gothic`, `rustic-farmhouse`, `medieval`, `high-fantasy`, `elven`, `dwarven`, `dark-fantasy`, `fairy-fantasy`, `ancient-mythological` |
| `column` | Coluna estrutural ou pedestal clássico. | `art-deco`, `ancient-mythological` |

### Parâmetros próprios e interoperabilidade

**Seletor de composição proposto:** `parameters.design.marineMotif` (`enum`), opções `shell`, `coral`, `wave`; default `shell`. Ativo somente se pelo menos uma estratégia suportada produzir resultado verificável no plano. Não duplicar com outro seletor estrutural existente. Randomização fixa salvo pedido explícito de variação de composição; sub-seed por caminho semântico estável. Mudança de opção deve reavaliar schema, seleção de componentes, materiais e regiões disponíveis de forma transacional.

Comportamento esperado por escolha: shell: seção de concha com borda; coral: suporte ramificado; wave: curvatura em onda e motivo contínuo.

#### Defaults específicos de design para parâmetros compartilhados

| Tipo de componente / chave | Default sugerido neste design | Tipo | Faixa / escolhas base | Step |
|---|---|---|---|---|
| `shell.profile` | `shell` | enum | rounded-rectangle, oval, teardrop, shell | - |
| `branch-frame.branchCount` | `6` | int | 2..12 | 1 |
| `branch-frame.curvatureRatio` | `0.6` | float | 0..0.8 | 0.05 |
| `ornament.motif` | `wave` | enum | floral, leaf, scroll, shell, sunburst, zigzag, geometric, wave | - |
| `lantern.profile` | `floral` | enum | round, angular, floral, pointed | - |
| `lens.opacity` | `0.6` | float | 0.08..1 | 0.01 |


Esses valores são overrides declarativos **somente de defaults**, nunca sobrescritas da escolha do usuário. Resolver para instâncias ativas, respeitando limites dinâmicos e locks. Se a peça não existe, não mostrar controles correspondentes. Os demais parâmetros do componente seguem o catálogo compartilhado (seção 5) e seus limites. As medidas e propriedades funcionais da família permanecem equivalentes (matriz seção 3.1); campos de componentes não devem redefinir a unidade ou o significado de campos existentes. Em cada troca de design, preservar parâmetros comuns válidos e recuperar valores específicos previamente editados ao retornar ao perfil.

### Aplicação às 12 famílias atuais

`C` = candidato coerente para implementação; `A` = adaptação significativa a especificar/testar; `N` = não recomendado no escopo. Todos são conceituais. Uma célula não é um compromisso de cobertura imediata; a disponibilidade real depende de código e testes. Para `N`, não montar fallback silencioso. Em `A`, verificar se a função original permanece; caso não, usar uma família distinta. Os arquétipos abaixo são intenções de construção, a mapear para IDs reais.

| Família | Compatibilidade | Estratégia de construção / variação | Estrutura funcional mínima (quando implementável) |
|---|---|---|---|
| Cadeira (`furniture.chair`) | C | cadeira de concha com suporte | Assento, estrutura portante, contatos com solo; encosto e braços somente quando ativos. Reservar volume do usuário. |
| Mesa (`furniture.table`) | C | tampo sobre base coralina ou onda | Tampo, estrutura portante, apoios; preservar superfície de apoio e espaço inferior. |
| Estante (`furniture.shelf`) | C | estante ramificada com nichos | Quadro ou estrutura, prateleiras apoiadas, fixação adequada ao modo de montagem; preservar nichos. |
| Armário (`furniture.cabinet`) | C | gabinete de concha com portas e moldura | Carcaça, portas/gavetas ativas, eixos e folgas; manter volume de abertura e armazenamento. |
| Monitor (`electronics.monitor`) | A | visor subaquático fictício com lente e estratégia explícita | Tela com área visível, carcaça ou suporte estrutural, base ou fixação; módulos sem invadir a tela. |
| Geladeira (`appliances.refrigerator`) | A | câmara de conservação aquática fictícia | Carcaça, parede/vedação, portas, prateleiras e volume de conservação; painel/condutos externos a volumes móveis. |
| Barril (`containers.barrel`) | C | reservatório de perfil marinho com tampa | Corpo, fundo, fechamento conforme topStyle; aros/aduela apenas no arquétipo correspondente. |
| Garrafa (`containers.bottle`) | C | frasco de concha/vidro com gargalo | Corpo, gargalo, fechamento quando ativo e líquido contido; rótulos e relevos presos à superfície. |
| Caixa (`containers.crate`) | C | baú de madrepérola com fechos | Corpo, base, fechamento quando ativo; prever alças, empilhamento e volume de abertura. |
| Banco de praça (`street.park-bench`) | C | banco de pedra marinha e curvas | Assento, apoios, encosto/braços quando ativos; não invadir área útil com decoração. |
| Lixeira urbana (`street.street-bin`) | A | coletor de concha com liner | Corpo, boca, liner quando ativo, fixação; manter descarte e movimento de tampa. |
| Poste (`street.street-light`) | C | poste de coral/coluna com luminária sustentada | Base ou fixação, haste/estrutura, cabeça de luz, ligação entre apoios; fonte sustentada. |

### Expansão futura do catálogo de props

Mesa concha, espelho onda, lanterna de pérola, vaso, baú, coluna, pedestal, fonte cenográfica. São sugestões de novas famílias/presets; não criar automaticamente geradores antes de validar utilidade, contratos e reuso. Primeiro consolidar as famílias existentes.

### Aceite específico e testes de identidade

- **Critério de assinatura:** Conchas sem auto-interseções, ramificação ancorada, efeito iridescente com fallback; função e área útil preservadas.
- **Teste de variantes:** comparar dois presets estruturalmente distintos que façam sentido na mesma família e duas famílias de natureza distinta; verificar se cada seletor/override ativo produz efeito. Variantes incompatíveis devem retornar motivo, não gerar uma versão genérica sem aviso.
- **Teste de neutralização:** render clay + PBR com paleta neutra e emissão zero (quando aplicável); comparar com a prancha de referência e com um design vizinho mencionado na seção de distinção. Verificar silhueta, forma de apoio, junções, proporções e materiais. Confirmar que a representação artística alternativa preserva a linguagem do design.
- **Teste de integração:** para cada combinação marcada `implemented`, validar schema, seeds, limites, encaixes/volumes úteis, locks, material override, LOD, exportação, migração e round-trip conforme a fundação. Se a ficha contém um elemento ainda não disponível (p.ex. membrana avançada), registrar pendência e não expor a variante como pronta.
- **Teste de condição independente:** gerar versão nova e versão desgastada com a mesma identidade e parâmetros autorais; desgaste não é necessário para distinguir o estilo. Estado de conservação não pode adicionar dano estrutural sem regra validada.

### Referências

Prancha gerada `34_aquatico_atlante.png` (referência de direção de arte do projeto). A linguagem visual é uma interpretação proposta de design para o PropCraft, orientada pela prancha; aprofundar pesquisa específica antes de alegar precisão histórica ou replicar uma técnica de fabricação real.
