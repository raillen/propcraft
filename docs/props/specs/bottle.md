# L3 | Garrafa

[Specs](README.md) · [Categoria](../categories/containers.md) · [Fundação](../FOUNDATION.md)

ID canônico: `containers.bottle`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Revolution + Assembly; Decal no rótulo. Classe de orçamento: simples. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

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

## Presets iniciais

Vidro: default, cilíndrica, screw. Plástico: material plastic, altura 0.32 m, raio 0.05 m, rounded. Poção: altura 0.16 m, raio 0.055 m, flask, cork, fillRatio 0.5.

## Construção modular

Perfil por pontos ordenados em y: fundo, corpo, ombro interpolado, gargalo, lábio; reservar altura da tampa quando presente. Revolucione perfil interno com espessura e fundo, evitando raios negativos; líquido é superfície fechada dentro da cavidade, sem coincidir com parede. Rótulo por UV ou decal com offset controlado. IDs body, cap, fill, label.

## Randomização e restrições

Escolher perfil antes de dimensões; neckRadius < bodyRadius*0.75; wallThickness < neckRadius/2; ombro deixa altura positiva; fillRatio só se material/transparência ou interior aberto fizer visível (preservar parâmetro, omitir mesh se invisível). Acabamento e rótulo independentes; sem marca real.

## Metadados, materiais e LOD

Pivot base-centro; socket mouth/cap com raio compatível; support bottom; slots glass/plastic/ceramic, cap, label, liquid. LOD reduz segmentos, mantém perfil e gargalo.

## Validação específica

Na boca do default, raio interno projetado é 0,0095 m. Reserve espessura do fundo e altura da tampa da altura total. Reprove neckRadius 0,005 m com parede 0,008 m.

Testar pequeno, grande, neck inválido, tampa none/cork/screw, 0/90% de líquido, costura UV, parede interna, material transparente com fallback OBJ. Sem faces degeneradas ou z-fighting.

Gate transversal na [definição de pronto](../../quality/DEFINITION_OF_DONE.md).

## Integração

Implementar model/families/containers/bottle.ts (schema, defaults, constraints, presets) e generators/containers/bottle/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `containers.bottle` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes bottle.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
