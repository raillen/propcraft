# L3 | Cadeira

[Specs](README.md) · [Categoria](../categories/furniture.md) · [Fundação](../FOUNDATION.md)

ID canônico: `furniture.chair`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Sweep + Loft + Assembly; Revolution no pedestal. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `seatWidthMeters` | float | 0.45 | 0.32–0.70 / 0.01 | largura |
| `seatDepthMeters` | float | 0.43 | 0.30–0.65 / 0.01 | profundidade |
| `seatHeightMeters` | float | 0.46 | 0.30–0.65 / 0.01 | altura do assento |
| `seatThicknessMeters` | float | 0.05 | 0.02–0.12 / 0.005 | espessura |
| `backHeightMeters` | float | 0.42 | 0.20–0.75 / 0.01 | altura sobre assento |
| `backTiltDegrees` | float | 10 | 0–25 / 1 | inclinação para trás |
| `baseStyle` | enum | four-legs | four-legs, sled, pedestal | base |
| `hasArms` | bool | false | true, false | braços |
| `armHeightMeters` | float | 0.20 | 0.12–0.28 / 0.01 | altura sobre assento; se braços |
| `upholstery` | enum | none | none, fabric, leather | estofamento |

## Presets iniciais

Jantar: 0.45 × 0.43 m, assento 0.46 m, quatro pés. Escritório: largura 0.52 m, pedestal, tecido, braços. Escolar: largura 0.40 m, sled, madeira.

## Construção modular

Gerar assento por painel arredondado ou loft; a face inferior fica em y = seatHeight − seatThickness. A base se conecta nessa face. Encosto inclinado em pivô na traseira do assento, usando dois montantes ou suporte central definido pela variante. Braços partem da estrutura ou encosto com suportes explícitos. Rodízios decorativos opcionais entram em versão futura, não no default. IDs seat, back, back-support-left/right, base, arm-left/right.

## Randomização e restrições

Escolher base e estofamento primeiro; dimensionar backHeight e tilt pela silhueta. Braços ativos só se largura e estrutura suportam; altura do braço acima do assento < backHeight; espessura < seatHeight. Trava de assento fixa seu envelope; detalhes de tecido usam sub-seed independente. Não sortear inclinação de pés individualmente.

## Metadados, materiais e LOD

Support seat, pivô base-centro; socket seat-under, back-mount, arm-left/right. Slots seat, back, frame, upholstery, hardware. LOD1 simplifica loft, LOD2 remove costuras e detalhes.

## Validação específica

No default, base chega a y=0,41 m e superfície superior do assento a y=0,46 m. Teste uma combinação de braço a 0,28 m com encosto de 0,20 m e exija rejeição.

Verificar apoio no chão, base abaixo do assento, encosto conectado após inclinação, braços não invadem área de sentar. Testar tilt extremos, três bases, braços ativos/inativos, seatHeight mínimo e upholstery independente.

Gate transversal na [definição de pronto](../../quality/DEFINITION_OF_DONE.md).

## Integração

Implementar model/families/furniture/chair.ts (schema, defaults, constraints, presets) e generators/furniture/chair/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `furniture.chair` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes chair.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
