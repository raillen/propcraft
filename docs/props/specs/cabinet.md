# L3 | Armário

[Specs](README.md) · [Categoria](../categories/furniture.md) · [Fundação](../FOUNDATION.md)

ID canônico: `furniture.cabinet`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Assembly + Motion. Classe de orçamento: complexo. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `widthMeters` | float | 1.20 | 0.45–2.40 / 0.01 | largura |
| `heightMeters` | float | 1.80 | 0.50–2.40 / 0.01 | altura |
| `depthMeters` | float | 0.55 | 0.25–0.80 / 0.01 | profundidade |
| `panelThicknessMeters` | float | 0.022 | 0.015–0.05 / 0.001 | espessura |
| `doorCount` | int | 2 | 1–4 / 1 | folhas |
| `drawerCount` | int | 0 | 0–4 / 1 | gavetas inferiores |
| `shelfCount` | int | 2 | 0–6 / 1 | prateleiras internas |
| `gapMeters` | float | 0.003 | 0.002–0.008 / 0.001 | folga |
| `doorAngleDegrees` | float | 0 | 0–110 / 1 | magnitude padrão das folhas, com override por parte |
| `drawerExtensionRatio` | float | 0 | 0–0.8 / 0.05 | curso proporcional |

## Presets iniciais

Roupeiro: 1.20 × 0.55 × 1.80 m, 2 portas. Cozinha: 0.90 × 0.55 × 0.85 m, 2 portas e 1 gaveta. Arquivo: 0.60 × 0.45 × 1.30 m, 1 porta, 3 prateleiras.

## Construção modular

Montar painéis sem preencher cavidade. Para v1, derive a zona inferior de gavetas com altura por gaveta de 0,12 m mais folgas, validando limites de compartimento. Distribua as frentes por largura útil, descontando as folgas nas bordas e entre folhas. Use pivô no lado da folha, eixo Y, sinais alternados conforme lado. Gaveta com movimento +Z, curso limitado à profundidade útil e guias. Gerar interiores após reservar volume de movimento. IDs door-N, drawer-N, shelf-N, handle-N; transformações locais hierárquicas.

## Randomização e restrições

Escolher função/preset e dimensões antes de portas/gavetas. Cada frente >=0.15 m, altura de gaveta >=0.10 m e prateleira com vão útil >=0.12 m. Pose neutra por default; randomizar pose só em grupo explicitamente selecionado, testar arco de movimento com amostras conservadoras e rejeitar clipping. Puxadores por sub-seed, não alterar juntas.

## Metadados, materiais e LOD

Pivô chão; support top e shelf-N; sockets de módulo lateral, wall-back opcional; material carcass, fronts, hardware. LOD preserva cavidade, hierarquia e pivôs; omite ferragens decorativas.

## Validação específica

Em 1,20 m com duas laterais de 0,022 m e três folgas de 0,003 m, cada uma das duas folhas mede 0,5735 m no vão. Teste as duas folhas de mesmo ângulo com sinais opostos quando espelhadas.

Testar quatro portas estreitas, quatro gavetas em armário baixo (rejeição), abertura 0/90/110 graus, gaveta 0/0.8, combinação de poses, round-trip de hierarquia GLB; não simular estabilidade mecânica real.

Gate transversal na [definição de pronto](../../quality/DEFINITION_OF_DONE.md).

## Integração

Implementar model/families/furniture/cabinet.ts (schema, defaults, constraints, presets) e generators/furniture/cabinet/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `furniture.cabinet` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes cabinet.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
