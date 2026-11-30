# L3 | Estante

[Specs](README.md) · [Categoria](../categories/furniture.md) · [Fundação](../FOUNDATION.md)

ID canônico: `furniture.shelf`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Tiling + Assembly. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `widthMeters` | float | 0.90 | 0.30–2.40 / 0.01 | largura total |
| `depthMeters` | float | 0.32 | 0.18–0.80 / 0.01 | profundidade |
| `heightMeters` | float | 1.80 | 0.50–2.80 / 0.01 | altura total |
| `panelThicknessMeters` | float | 0.025 | 0.012–0.06 / 0.001 | espessura |
| `shelfCount` | int | 5 | 2–10 / 1 | inclui base e topo |
| `columnCount` | int | 1 | 1–4 / 1 | colunas |
| `hasBackPanel` | bool | true | true, false | fundo |
| `baseClearanceMeters` | float | 0.05 | 0–0.20 / 0.01 | altura da base |
| `frameStyle` | enum | panel | panel, industrial | montantes |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Livros: 0.90 × 0.32 × 1.80 m, 5 níveis, fundo. Industrial: 1.40 × 0.50 × 2.10 m, 5 níveis, estrutura aberta. Loja: 1.20 × 0.40 × 1.50 m, duas colunas.

## Construção modular

Calcular altura útil H=height-baseClearance-shelfCount*thickness; gap=H/(shelfCount-1). Largura útil entre montantes=(width-(columnCount+1)*thickness)/columnCount. Montar laterais, divisórias, prateleiras por índices semânticos e fundo opcional recuado; cada nicho tem suporte local descontando espessura e fundo. BaseClearance >0 exige pés/rodapé.

## Randomização e restrições

Sortear dimensões e estilo, depois contagens condicionadas a gap >=0.12 m e nicho >=0.12 m. Sub-seeds shelf-N/finish e frame; sem deslocamentos aleatórios nas prateleiras. Locks de níveis rejeitam redução de altura incompatível.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Support shelf-N-column-M; socket linear left/right para módulos de mesma altura/profundidade; slot panel, frame, backing, hardware. LOD reduz chanfros e parafusos sem perder superfícies.

## Validação específica

Testar máximo de níveis em altura mínima (rejeição), fundo ligado/desligado, 4 colunas, base suspensa; medir áreas de apoio, topo horizontal e ausência de cruzamento não intencional.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/furniture/shelf.ts (schema, defaults, constraints, presets) e generators/furniture/shelf/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `furniture.shelf` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes shelf.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
