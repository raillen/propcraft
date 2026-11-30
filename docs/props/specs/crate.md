# L3 | Caixa

[Specs](README.md) · [Categoria](../categories/containers.md) · [Fundação](../FOUNDATION.md)

ID canônico: `containers.crate`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Bevel + Assembly; Tiling em ripas e Motion na tampa articulada. Classe de orçamento: simples. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `widthMeters` | float | 0.55 | 0.15–1.50 / 0.01 | largura |
| `depthMeters` | float | 0.40 | 0.15–1.20 / 0.01 | profundidade |
| `heightMeters` | float | 0.35 | 0.10–0.90 / 0.01 | altura |
| `wallThicknessMeters` | float | 0.018 | 0.005–0.05 / 0.001 | espessura |
| `variant` | enum | wood | wood, cardboard, plastic | material/estrutura |
| `slatCount` | int | 4 | 2–8 / 1 | somente wood |
| `slatGapMeters` | float | 0.004 | 0–0.02 / 0.001 | somente wood |
| `lidStyle` | enum | open | open, closed, hinged | tampa |
| `lidAngleDegrees` | float | 0 | 0–110 / 1 | somente hinged |
| `hasReinforcements` | bool | true | true, false | madeira/plástico |

## Presets iniciais

Madeira: default, aberta, ripas e reforços. Papelão: variante cardboard, 0.40 × 0.30 × 0.30 m, fechada, sem reforços. Plástico: variante plastic, 0.60 × 0.40 × 0.32 m, aberta.

## Construção modular

Fundo e quatro paredes com espessura, cavidade real. Madeira divide altura útil em ripas (height−wallThickness−(slatCount−1)·slatGap)/slatCount, reforços nos cantos; papelão com abas e vincos; plástico com nervuras e borda. Tampa separada, pivô traseiro eixo X quando hinged. IDs bottom, wall-front/back/left/right, slat-side-N, lid, corner-N.

## Randomização e restrições

Variante primeiro; espessura < min(width,depth,height)/3; ripas com altura positiva >=0.015 m; não permitir reforços incompatíveis. Trava de dimensão afeta stack; veios/variação de cor por ripa com sub-seed estável; nenhuma ripa fora do contorno.

## Metadados, materiais e LOD

Stack-bottom/top com tags e dimensões compatíveis; support interior-bottom, lid-top quando fechada; slots wood/cardboard/plastic, hardware. LOD reduz juntas/nervuras sem fechar cavidade.

## Validação específica

No default, cada ripa tem 0,080 m. Com altura de 0,10 m, fundo de 0,018 m, oito ripas e folgas de 0,004 m, cada ripa teria 0,00675 m. Rejeite por largura inferior ao mínimo documentado.

Testar três materiais, ripas máximas/folga máxima em altura mínima (rejeitar), tampa aberta/fechada, cavidade, duas caixas empilhadas sem penetração e pivô no chão.

Gate transversal na [definição de pronto](../../quality/DEFINITION_OF_DONE.md).

## Integração

Implementar model/families/containers/crate.ts (schema, defaults, constraints, presets) e generators/containers/crate/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `containers.crate` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes crate.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
