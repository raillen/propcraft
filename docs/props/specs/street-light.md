# L3 | Poste de iluminação

[Specs](README.md) · [Categoria](../categories/street.md) · [Fundação](../FOUNDATION.md)

ID canônico: `street.street-light`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Revolution + Sweep + Assembly. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `heightMeters` | float | 4.0 | 1.5–10.0 / 0.05 | altura até cabeçote |
| `baseRadiusMeters` | float | 0.18 | 0.08–0.45 / 0.01 | base |
| `poleRadiusMeters` | float | 0.065 | 0.025–0.18 / 0.005 | raio inferior da haste |
| `taperRatio` | float | 0.65 | 0.35–1.0 / 0.05 | raio superior relativo |
| `armCount` | int | 1 | 1–3 / 1 | braços |
| `armReachMeters` | float | 0.8 | 0.2–2.0 / 0.05 | alcance |
| `headStyle` | enum | led | led, lantern, globe, acorn | cabeçote |
| `headWidthMeters` | float | 0.26 | 0.12–0.60 / 0.01 | largura |
| `emissionStrength` | float | 1.0 | 0–4 / 0.1 | emissão visual |
| `mountStyle` | enum | flanged | flanged, embedded | base |
| `poleProfile` | enum | round | round, octagonal, fluted | seção do fuste |
| `armProfile` | enum | arched | arched, swan-neck, straight, post-top | perfil do braço |
| `hasCrossbar` | bool | false | true, false | travessa horizontal de escada |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

Urbano LED: default. Praça clássica: 2.8 m, lantern, fuste `fluted`, 2 braços, alcance 0.45 m, `hasCrossbar`. Boulevard: 6.5 m, LED, fuste `octagonal`, 2 braços, alcance 1.2 m. Haussmann Pescoço-de-Cisne: 4.10 m, `acorn`, `fluted`, `swan-neck`, `hasCrossbar`. Rodoviário Octogonal Duplo: 7.50 m, `octagonal`, `straight`, 2 cabeçotes LED. (10 presets oficiais no total, incluindo Atompunk e Steampunk.)

## Construção modular

Perfil radial de base e haste afunilada; braço sweep com raio e curva válidos, distribuído em azimutes 2*pi*i/count. Definir altura do eixo de conexão descontando envelope do cabeçote para respeitar height. Cabeçote extrudado ou radial conforme tipo, difusor e emissivo separados. IDs base, pole, arm-N, head-N, diffuser-N.

## Randomização e restrições

Escolher headStyle e armCount antes de alcance; baseRadius > poleRadius; taper positivo; cabeçotes separados (distância centros > headWidth+folga); alcance compatível com altura e tipo. Variação de material e emissivo sem mudar geometria. Não sortear braços individualmente em arranjo simétrico.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Pivot no chão, ground-anchor e head-socket-N; slots pole, base, head, diffuser, emissive. Luz real no viewport opcional e separada da malha; GLB preserva emissivo, sem garantir luz dinâmica. LOD reduz segmentos, parafusos, ornamentos.

## Validação específica

Testar 1/3 braços, alcance mínimo com cabeçote máximo (rejeitar se colisão), altura extrema, base > haste, emissivo 0 e 4. Verificar conexão e bounds, sem alegar dimensionamento elétrico/estrutural.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/street/street-light.ts (schema, defaults, constraints, presets) e generators/street/street-light/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `street.street-light` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes street-light.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
