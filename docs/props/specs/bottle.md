# L3 | Garrafa

[Specs](README.md) · [Categoria](../categories/containers.md) · [Fundação](../FOUNDATION.md)

ID canônico: `containers.bottle`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Revolution + Assembly. Classe de orçamento: simples. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `heightMeters` | float | 0.28 | 0.08–0.55 / 0.005 | altura total |
| `bodyRadiusMeters` | float | 0.045 | 0.015–0.12 / 0.001 | raio |
| `neckRadiusMeters` | float | 0.012 | 0.005–0.04 / 0.001 | raio do gargalo |
| `neckHeightRatio` | float | 0.20 | 0.10–0.35 / 0.01 | fração da altura |
| `wallThicknessMeters` | float | 0.0025 | 0.001–0.008 / 0.0005 | parede |
| `profile` | enum | cylindrical | cylindrical, rounded, flask | silhueta |
| `material` | enum | glass | glass, plastic, ceramic | acabamento |
| `capStyle` | enum | screw | none, screw, cork | tampa |
| `fillRatio` | float | 0 | 0–0.9 / 0.05 | líquido visual |
| `hasLabel` | bool | true | true, false | rótulo genérico |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Vidro: default, cilíndrica, screw. Plástico: altura 0.32 m, raio 0.05 m, rounded. Poção: altura 0.16 m, raio 0.055 m, flask, cork, fillRatio 0.5.

## Construção modular

Perfil por pontos ordenados em y: fundo, corpo, ombro interpolado, gargalo, lábio; reservar altura da tampa quando presente. Revolucione perfil interno com espessura e fundo, evitando raios negativos; líquido é superfície fechada dentro da cavidade, sem coincidir com parede. Rótulo por UV ou decal com offset controlado. IDs body, cap, fill, label.

## Randomização e restrições

Escolher perfil antes de dimensões; neckRadius < bodyRadius*0.75; wallThickness < neckRadius/2; ombro deixa altura positiva; fillRatio só se material/transparência ou interior aberto fizer visível (preservar parâmetro, omitir mesh se invisível). Acabamento e rótulo independentes; sem marca real.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Pivot base-centro; socket mouth/cap com raio compatível; support bottom; slots glass/plastic/ceramic, cap, label, liquid. LOD reduz segmentos, mantém perfil e gargalo.

## Validação específica

Testar pequeno, grande, neck inválido, tampa none/cork/screw, 0/90% de líquido, costura UV, parede interna, material transparente com fallback OBJ. Sem faces degeneradas ou z-fighting.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/containers/bottle.ts (schema, defaults, constraints, presets) e generators/containers/bottle/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `containers.bottle` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes bottle.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
