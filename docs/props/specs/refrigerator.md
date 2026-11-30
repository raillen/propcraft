# L3 | Geladeira

[Specs](README.md) · [Categoria](../categories/appliances.md) · [Fundação](../FOUNDATION.md)

ID canônico: `appliances.refrigerator`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Bevel + Assembly + Motion. Classe de orçamento: complexo. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `widthMeters` | float | 0.70 | 0.45–1.10 / 0.01 | largura |
| `heightMeters` | float | 1.75 | 0.80–2.15 / 0.01 | altura |
| `depthMeters` | float | 0.68 | 0.45–0.85 / 0.01 | profundidade |
| `layout` | enum | duplex | single, duplex, side-by-side | compartimentos |
| `wallThicknessMeters` | float | 0.04 | 0.025–0.08 / 0.005 | parede |
| `freezerRatio` | float | 0.28 | 0.18–0.45 / 0.01 | duplex/side-by-side |
| `shelfCount` | int | 3 | 1–6 / 1 | prateleiras refrigeradas |
| `doorAngleDegrees` | float | 0 | 0–110 / 1 | pose por folha |
| `handleStyle` | enum | bar | bar, recessed, integrated | puxador |
| `hasDispenser` | bool | false | true, false | somente side-by-side |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Compacta: single 0.55 × 0.60 × 1.05 m. Duplex: default com freezer superior. Side-by-side: 0.90 × 0.75 × 1.85 m, dispenser.

## Construção modular

Construir casco oco de cinco painéis, parede traseira e separadores; dividir altura (duplex) ou largura (side-by-side) pela razão freezer, descontando espessuras. Prateleiras e gavetas dentro do compartimento, portas chanfradas com vedação e dobradiças laterais. Ângulo aplicado por folha; dispenser é rebaixo visual, não funcional. IDs shell, divider, fridge-door, freezer-door, shelf-N, handle-N.

## Randomização e restrições

Layout e dimensões antes de freezerRatio e níveis; interior positivo e vão de prateleira >=0.10 m. Dispenser apenas em folha suficientemente larga >=0.30 m. Testar curso contra casco, portas vizinhas e interior. Acabamento por sub-seed, sem randomizar posição de dobradiça; pose só por grupo opt-in.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Pivot base-centro, suporte shelf-N, top; wall-back clearance como reserva, não encaixe obrigatório. Slots enamel, seal, interior, metal, glass. LOD reduz grelhas e comandos; conserva cavidades e pivôs.

## Validação específica

Testar layouts, limites, compartimento inválido, dispenser em single, freezerRatio extremos, porta aberta 110 graus, exportação estática OBJ e hierarquia GLB. Sem simulação elétrica, térmica ou segurança de uso.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/appliances/refrigerator.ts (schema, defaults, constraints, presets) e generators/appliances/refrigerator/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `appliances.refrigerator` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes refrigerator.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
