# L2 | Temáticos, fantasia e sci-fi

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

18 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `themed.treasure-pile` | Pilha de tesouro | P2 | moedas, gemas | discos, sólidos, arranjo | densidade, raio, paleta | scattering com suporte | sem flutuação |
| `themed.potion-vial` | Frasco alquímico | P1 | esférico, longo | perfil, tampa, líquido | raio, altura, nível, cor | paleta; nível limitado | líquido contido |
| `themed.magic-crystal` | Cristal fantástico | P1 | prisma, aglomerado | poliedros, base, emissivo | pontas, escala, facetas | inclinação por sub-seed | pontas apoiadas |
| `themed.spellbook` | Grimório | P2 | fechado, aberto | capas, páginas, ferragens | dimensões, pose, ornamentos | motivos genéricos | páginas coerentes |
| `themed.alchemy-table` | Mesa de alquimia | P2 | rústica, laboratório | mesa, frascos, utensílios | largura, ocupação, paleta | arranjo sobre suportes | conteúdo apoiado |
| `themed.medieval-lantern` | Lanterna medieval | P1 | ferro, madeira | armação, painéis, alça | altura, lados, emissão | ferragens por tema | painéis encaixados |
| `themed.market-stall` | Barraca de feira | P3 | medieval, moderna | postes, balcão, toldo | vãos, largura, cobertura | paleta compartilhada | acesso livre |
| `themed.anvil` | Bigorna | P1 | clássica, fantasia | loft, bico, base | comprimento, altura, perfil | arquétipo por preset | base plana |
| `themed.forge-prop` | Forja decorativa | P2 | pedra, fantasia | bacia, pedestal, emissivo | altura, raio, emissão | detalhes na bacia | visual apenas |
| `themed.banner` | Estandarte | P1 | parede, poste | tecido, haste, fixadores | largura, queda, padrão | ondulação limitada | tecido preso |
| `themed.sci-fi-crate` | Caixa sci-fi | P1 | carga, tecnologia | painéis, reforços, emissivos | dimensões, detalhes, cor | zonas válidas | reutilizar crate; stack |
| `themed.sci-fi-terminal` | Terminal sci-fi | P2 | holograma visual, painel | pedestal, tela, controles | altura, inclinação, emissão | layout fictício | tela apoiada |
| `themed.sci-fi-door-prop` | Portal autônomo | P3 | deslizante, circular | moldura, folhas, trilhos | largura, abertura, pose | curso por variante | sem gerar edifício |
| `themed.energy-core` | Núcleo fictício | P2 | cilindro, esfera | carcaça, núcleo, anéis | raio, níveis, emissão | simetria radial | núcleo contido |
| `themed.robot-dock` | Base robótica fictícia | P2 | solo, parede | plataforma, suporte, painel | largura, sockets, emissão | layout por compatibilidade | encaixe definido |
| `themed.space-cargo-pod` | Cápsula de carga fictícia | P3 | cilíndrica, hexagonal | casco, portas, fixadores | comprimento, seção, pose | porta por perfil | pivôs e sockets |
| `themed.artifact-pedestal` | Pedestal de artefato | P1 | pedra, metal, fantasia | base, coluna, superfície | altura, raio, forma | paleta por tema | superfície de suporte |
| `themed.dungeon-prop-kit` | Kit de masmorra | P3 | ruínas, templo | baús, lanternas, grades, pedestal | densidade, paleta, layout | arranjo por sockets | sem gerar arquitetura |
