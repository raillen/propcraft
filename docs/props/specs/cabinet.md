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
| `doorAngleDegrees` | float | 0 | 0–110 / 1 | pose; por folha |
| `drawerExtensionRatio` | float | 0 | 0–0.8 / 0.05 | curso proporcional |
| `doorStyle` | enum | shaker | shaker, flat, glazed-vitrine, louvered | estilo das portas |
| `baseStyle` | enum | toe-kick | toe-kick, tapered-legs, bun-feet, hairpin, metal-frame | tipo de base |
| `handleStyle` | enum | bar | bar, knob, cup-pull, edge-pull | tipo de puxador |
| `hasCrownMolding` | bool | false | true, false | moldura cornija superior |
| `hasMullions` | bool | true | true, false | quadriculado na vitrine |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Roupeiro: 1.20 × 0.55 × 1.80 m, 2 portas. Cozinha: 0.90 × 0.55 × 0.85 m, 2 portas e 1 gaveta. Arquivo: 0.60 × 0.45 × 1.30 m, 1 porta, 3 prateleiras. Cristaleira Envidraçada: 1.08 × 0.40 × 1.94 m, portas `glazed-vitrine` com `hasMullions`, cornija e `bun-feet`. Rack Credenza Ripado: 1.65 × 0.44 × 0.78 m, 3 portas `louvered`, `tapered-legs` e `edge-pull`. (10 presets oficiais no total, incluindo Atompunk e Steampunk.)

## Construção modular

Montar painéis sem preencher cavidade. Reservar zona inferior de gavetas por preset; distribuir frentes por largura útil, descontando folgas; usar hinge pivot no lado da folha, eixo Y, sinais alternados conforme lado. Gaveta com movimento +Z, curso limitado à profundidade útil e guias. Gerar interiores após reservar volume de movimento. IDs door-N, drawer-N, shelf-N, handle-N; transformações locais hierárquicas.

## Randomização e restrições

Escolher função/preset e dimensões antes de portas/gavetas. Cada frente >=0.15 m, altura de gaveta >=0.10 m e prateleira com vão útil >=0.12 m. Pose neutra por default; randomizar pose só em grupo explicitamente selecionado, testar arco de movimento com amostras conservadoras e rejeitar clipping. Puxadores por sub-seed, não alterar juntas.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Pivô chão; support top e shelf-N; sockets de módulo lateral, wall-back opcional; material carcass, fronts, hardware. LOD preserva cavidade, hierarquia e pivôs; omite ferragens decorativas.

## Validação específica

Testar quatro portas estreitas, quatro gavetas em armário baixo (rejeição), abertura 0/90/110 graus, gaveta 0/0.8, combinação de poses, round-trip de hierarquia GLB; não simular estabilidade mecânica real.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/furniture/cabinet.ts (schema, defaults, constraints, presets) e generators/furniture/cabinet/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `furniture.cabinet` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes cabinet.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
