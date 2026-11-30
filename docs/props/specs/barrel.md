# L3 | Barril

[Specs](README.md) · [Categoria](../categories/containers.md) · [Fundação](../FOUNDATION.md)

ID canônico: `containers.barrel`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Revolution + Panel + Assembly. Classe de orçamento: simples. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `heightMeters` | float | 0.80 | 0.20–1.40 / 0.01 | altura |
| `endRadiusMeters` | float | 0.24 | 0.08–0.50 / 0.005 | raio nas pontas |
| `bulgeRatio` | float | 1.18 | 1.00–1.40 / 0.01 | bojo central |
| `wallThicknessMeters` | float | 0.02 | 0.006–0.06 / 0.001 | parede |
| `variant` | enum | wood | wood, metal, fantasy | material |
| `bandCount` | int | 3 | 0–5 / 1 | aros |
| `bandWidthMeters` | float | 0.035 | 0.01–0.08 / 0.005 | largura |
| `staveCount` | int | 16 | 8–32 / 1 | madeira |
| `topStyle` | enum | closed | closed, open, removable | tampa |
| `wearRatio` | float | 0.2 | 0–1 / 0.05 | desgaste |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Madeira: default 3 aros e 16 aduelas. Metal: raio 0.28 m, altura 0.90 m, bojo 1.03, 2 nervuras. Fantasia: raio 0.18 m, altura 0.55 m, bojo 1.30, 4 aros.

## Construção modular

Amostre perfil r(y)=endRadius*(1+(bulgeRatio-1)*sin(pi*y/height)). Revolucione superfície com costura UV; paredes internas quando aberta, fundo fechado; aros seguem raio local com espessura positiva, posição distribuída sem alcançar bordas. Madeira usa aduelas por UV ou segmentos sem frestas exageradas. IDs shell, band-N, top, bottom.

## Randomização e restrições

Sortear variante e bojo antes de contagens. wallThickness < endRadius/3; bandCount*bandWidth <0.65*height; aros não se sobrepõem. Desgaste e cor por aduela, sem mudar perfil. LOD não muda contagem lógica.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Support top se fechado, interior-bottom se aberto; stack apenas com tampa fechada e base compatível. Slots shell, bands, lid; LOD1 reduz segmentos, LOD2 bake aduelas.

## Validação específica

Testar zero/cinco aros, extremos de bojo, abertura, espessura inválida, winding interno e raio de aro em cada altura. Base y=0; sem face degenerada nos polos.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/containers/barrel.ts (schema, defaults, constraints, presets) e generators/containers/barrel/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `containers.barrel` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes barrel.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
