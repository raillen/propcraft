# L3 | Lixeira urbana

[Specs](README.md) · [Categoria](../categories/street.md) · [Fundação](../FOUNDATION.md)

ID canônico: `street.street-bin`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Revolution + Panel + Assembly. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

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
| `claddingStyle` | enum | perforated | smooth, slatted-wood, perforated, fluted | revestimento externo |
| `hasServiceDoor` | bool | false | true, false | porta frontal de serviço |
| `hasAshtrayTop` | bool | false | true, false | cinzeiro acoplado no topo |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Praça: cylindrical, aberta, uma seção. Seletiva: rectangular, 3 seções, largura 0.90 m, `hasServiceDoor`. Poste: mounted, largura 0.32 m, profundidade 0.30 m. Ripada de Alameda: `slatted-wood`, cúpula `swing` e cinzeiro superior. Monolítica Canelada: concreto `fluted` com cinzeiro e porta de serviço. (10 presets oficiais no total, incluindo Atompunk e Steampunk.)

## Construção modular

Corpo radial ou painel oco, fundo real, borda e divisórias; tampa separada, abertura real e pivô conforme estilo. Mounted exige poste/suporte e altura final consistente com mountHeight. Saco interno loft limitado à cavidade. IDs shell, rim, divider-N, lid, mount, liner.

## Randomização e restrições

Variante antes de compartimentos; cylindrical exige width=depth e slotCount=1; mounted exige slotCount=1; largura interna/slot >=0.12 m. Espessura < min(width,depth)/4. Cor por categoria fictícia (sem norma universal). Poses por grupo; sem aleatoriedade estrutural de suporte.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Pivot base-centro para chão; mounted socket back-mount ou poste incluído com chão, documentar opção; support interior-bottom; slots shell, lid, liner, metal. LOD reduz perfurações e nervuras.

## Validação específica

Testar cilindro inconsistente, 3 seções pequenas, tampa 100°, mounted, cavidade e saco contido, lixeira fechada sem passagem falsa. Verificar pose e bounds de suporte.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/street/street-bin.ts (schema, defaults, constraints, presets) e generators/street/street-bin/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `street.street-bin` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes street-bin.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
