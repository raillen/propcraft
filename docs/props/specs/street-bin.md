# L3 | Lixeira urbana

[Specs](README.md) · [Categoria](../categories/street.md) · [Fundação](../FOUNDATION.md)

ID canônico: `street.street-bin`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Revolution + Panel + Assembly; Loft no saco e Motion na tampa. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `heightMeters` | float | 0.85 | 0.35–1.30 / 0.01 | altura |
| `widthMeters` | float | 0.42 | 0.25–0.95 / 0.01 | largura |
| `depthMeters` | float | 0.42 | 0.25–0.95 / 0.01 | profundidade |
| `wallThicknessMeters` | float | 0.015 | 0.004–0.04 / 0.001 | espessura |
| `variant` | enum | cylindrical | cylindrical, rectangular, mounted | silhueta/suporte |
| `lidStyle` | enum | open | open, swing, hinged | abertura |
| `lidAngleDegrees` | float | 0 | 0–100 / 1 | pose de hinged |
| `slotCount` | int | 1 | 1–3 / 1 | compartimentos |
| `mountHeightMeters` | float | 0.20 | 0.10–0.60 / 0.01 | somente mounted |
| `hasLiner` | bool | true | true, false | saco visual |

## Presets iniciais

Praça: cylindrical, aberta, uma seção. Seletiva: rectangular, 3 seções, largura 0.90 m. Poste: mounted, largura 0.32 m, profundidade 0.30 m.

## Construção modular

Corpo radial ou painel oco, fundo real, borda e divisórias; tampa separada, abertura real e pivô conforme estilo. Na variante mounted, use suporte posterior para um poste externo. mountHeight é a altura do ponto de fixação relativa ao chão do conjunto hospedeiro. A geometria da lixeira usa o frame de sua própria fixação. Saco interno loft limitado à cavidade. IDs shell, rim, divider-N, lid, mount, liner.

## Randomização e restrições

Variante antes de compartimentos; cylindrical exige width=depth e slotCount=1; mounted exige slotCount=1; (width−2·wallThickness−(slotCount−1)·wallThickness)/slotCount ≥0,12 m. Espessura < min(width,depth)/4. Cor por categoria fictícia (sem norma universal). Poses por grupo; sem aleatoriedade estrutural de suporte.

## Metadados, materiais e LOD

Pivô base-centro para chão. Na variante mounted, pivô e socket back-mount coincidem e a normal segue o frame de parede. support interior-bottom; slots shell, lid, liner, metal. LOD reduz perfurações e nervuras.

## Validação específica

A seletiva com largura de 0,90 m, parede e divisórias de 0,015 m dá 0,28 m de vão por slot. O default cilíndrico usa diâmetro de 0,42 m.

Testar cilindro inconsistente, 3 seções pequenas, tampa 100°, mounted, cavidade e saco contido, lixeira fechada sem passagem falsa. Verificar pose e bounds de suporte.

Gate transversal na [definição de pronto](../../quality/DEFINITION_OF_DONE.md).

## Integração

Implementar model/families/street/street-bin.ts (schema, defaults, constraints, presets) e generators/street/street-bin/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `street.street-bin` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes street-bin.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
