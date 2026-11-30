# L3 | Banco de praça

[Specs](README.md) · [Categoria](../categories/street.md) · [Fundação](../FOUNDATION.md)

ID canônico: `street.park-bench`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Sweep + Tiling + Assembly. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `widthMeters` | float | 1.60 | 0.80–2.40 / 0.01 | largura |
| `seatDepthMeters` | float | 0.45 | 0.32–0.65 / 0.01 | profundidade |
| `seatHeightMeters` | float | 0.45 | 0.35–0.60 / 0.01 | altura |
| `backHeightMeters` | float | 0.40 | 0.20–0.65 / 0.01 | encosto |
| `backTiltDegrees` | float | 12 | 0–25 / 1 | inclinação |
| `seatSlatCount` | int | 5 | 3–9 / 1 | ripas do assento |
| `backSlatCount` | int | 4 | 2–8 / 1 | ripas do encosto |
| `slatGapMeters` | float | 0.012 | 0.004–0.025 / 0.001 | espaçamento |
| `frameStyle` | enum | metal | metal, wood, concrete | estrutura |
| `hasArms` | bool | true | true, false | braços |

## Presets iniciais

Praça: default metal/madeira. Jardim: largura 1.20 m, wood, sem braços. Concreto: largura 1.80 m, concrete, 6 ripas no assento.

## Construção modular

Ripas alongadas em X, larguras calculadas por profundidade útil menos gaps. Montar dois suportes laterais e terceiro central se preset exigir vão longo; encosto em plano inclinado preso aos montantes. Braços acompanham suportes laterais; não bloquear zona útil. IDs seat-slat-N, back-slat-N, frame-left/right/center, arm-left/right.

## Randomização e restrições

Escolher frameStyle, largura e profundidade antes de contagens. Largura de ripa >=0.025 m, gaps positivos, apoio central conforme extensão (>1.80 m proposta). Acabamentos por ripa sem deslocar apoios. Tilt limitado por união ao montante.

## Metadados, materiais e LOD

Use um suporte poligonal por ripa do assento. O envelope visual do conjunto é metadado de inspeção e não autoriza apoio sobre frestas. Suportes de chão; sockets de fixação ao piso; slots slats, frame, hardware. LOD simplifica chanfro e parafusos; mantém apoios e ripas principais.

## Validação específica

Cinco ripas e quatro frestas de 0,012 m em profundidade de 0,45 m dão 0,0804 m de largura por ripa. Verifique as regiões úteis em vez de aceitar todo o envelope do assento.

Testar 3/9 ripas, gap máximo, largura 2.40 m com suporte central, tilt 25°, braços ausentes/presentes; sem frestas excessivas, pés y=0 e encosto conectado.

Gate transversal na [definição de pronto](../../quality/DEFINITION_OF_DONE.md).

## Integração

Implementar model/families/street/park-bench.ts (schema, defaults, constraints, presets) e generators/street/park-bench/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `street.park-bench` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes park-bench.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
