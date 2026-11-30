# L3 | Mesa

[Specs](README.md) · [Categoria](../categories/furniture.md) · [Fundação](../FOUNDATION.md)

ID canônico: `furniture.table`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Bevel + Assembly. Classe de orçamento: simples. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `widthMeters` | float | 1.40 | 0.40–2.80 / 0.01 | largura útil |
| `depthMeters` | float | 0.80 | 0.35–1.60 / 0.01 | profundidade |
| `heightMeters` | float | 0.75 | 0.35–1.15 / 0.01 | altura final |
| `topThicknessMeters` | float | 0.035 | 0.015–0.10 / 0.005 | espessura do tampo |
| `topShape` | enum | rectangle | rectangle, round, oval | contorno; round exige width=depth |
| `baseStyle` | enum | four-legs | four-legs, pedestal, trestle | estrutura mutuamente exclusiva |
| `legWidthMeters` | float | 0.06 | 0.03–0.15 / 0.005 | seção; somente four-legs/trestle |
| `legInsetMeters` | float | 0.09 | 0.03–0.25 / 0.005 | recuo ao centro da perna |
| `bevelMeters` | float | 0.006 | 0–0.02 / 0.001 | chanfro limitado pela espessura |
| `hasApron` | bool | true | true, false | travessas; four-legs |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Jantar: 1.40 × 0.80 × 0.75 m, quatro pés, madeira. Café: 0.80 × 0.80 × 0.45 m, round, pedestal. Escritório: 1.60 × 0.75 × 0.74 m, trestle, tampo laminado.

## Construção modular

Extrudar contorno no plano XZ; tampo ocupa y=[height-topThickness,height]. Calcular legHeight=height-topThickness. Para quatro pés, centros x=±(width/2-legInset), z=±(depth/2-legInset); verificar cada seção dentro do contorno, inclusive oval. Travessas entre centros, descontando metade da seção e contato intencional. Pedestal com base radial suficientemente larga para leitura de estabilidade; trestle usa duas molduras e travessa central. IDs top, leg-front-left, leg-front-right, leg-back-left, leg-back-right, apron-front etc.; trocar base não muda top.

## Randomização e restrições

TopShape e baseStyle antes das dimensões; para round vincular profundidade à largura. Recuo >= legWidth/2 + bevel; para elipse testar quatro cantos dos pés dentro do contorno. Chanfro <= min(topThickness/2, legWidth/2) quando aplicável. Apron somente four-legs; rejeitar/reparar de forma explícita. Sub-seeds top/finish, base/finish, hardware; travar tampo preserva dimensões e material conforme lock. Não introduzir jitter nas posições estruturais.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Apoio chão com pivô base-centro; support tabletop em y=height; socket underside-center para base substituível, normal -Y. Material slots top, structure, hardware. LOD1 reduz segmentos e chanfros; LOD2 remove ferragens/travessas secundárias sem alterar apoios.

## Validação específica

Testar rectangle mínimo, round com largura diferente de profundidade (rejeição), oval com pé fora (rejeição), três bases, chanfro máximo. Verificar top bounds y, quatro contatos y=0, suporte plano e ausência de perna atravessando tampo; trocar acabamento preserva posições. Comando snap de objeto sobre tampo.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/furniture/table.ts (schema, defaults, constraints, presets) e generators/furniture/table/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `furniture.table` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes table.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
