# L3 | Banco de praça

[Specs](README.md) · [Categoria](../categories/street.md) · [Fundação](../FOUNDATION.md)

ID canônico: `street.park-bench`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Sweep + Assembly. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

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
| `backProfile` | enum | contoured-lumbar | straight, arched, contoured-lumbar | perfil do espaldar |
| `armStyle` | enum | scroll | scroll, straight, loop | desenho dos braços |
| `hasCenterDivider` | bool | false | true, false | braço divisor central |
| `seatTiltDegrees` | float | 3 | 0–7 / 0.5 | inclinação do assento |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Praça: default metal/madeira. Jardim: largura 1.20 m, wood, sem braços. Concreto: largura 1.80 m, concrete, 6 ripas. Central Park (3 Braços Scroll): 1.95 m, espaldar `arched`, braços `scroll` + `hasCenterDivider`. Praça Contornado em Concreto: 1.85 m, `contoured-lumbar` e braços `loop`. (10 presets oficiais no total, incluindo Atompunk e Steampunk.)

## Construção modular

Ripas alongadas em X, larguras calculadas por profundidade útil menos gaps. Montar dois suportes laterais e terceiro central se preset exigir vão longo; encosto em plano inclinado preso aos montantes. Braços acompanham suportes laterais; não bloquear zona útil. IDs seat-slat-N, back-slat-N, frame-left/right/center, arm-left/right.

## Randomização e restrições

Escolher frameStyle, largura e profundidade antes de contagens. Largura de ripa >=0.025 m, gaps positivos, apoio central conforme extensão (>1.80 m proposta). Acabamentos por ripa sem deslocar apoios. Tilt limitado por união ao montante.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Support seat (polígono envelope com indicação de gaps), chão; sockets de fixação ao piso; slots slats, frame, hardware. LOD simplifica chanfro e parafusos; mantém apoios e ripas principais.

## Validação específica

Testar 3/9 ripas, gap máximo, largura 2.40 m com suporte central, tilt 25°, braços ausentes/presentes; sem frestas excessivas, pés y=0 e encosto conectado.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/street/park-bench.ts (schema, defaults, constraints, presets) e generators/street/park-bench/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `street.park-bench` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes park-bench.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
