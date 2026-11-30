# L3 | Monitor

[Specs](README.md) · [Categoria](../categories/electronics.md) · [Fundação](../FOUNDATION.md)

ID canônico: `electronics.monitor`. Gerador v1 proposto; schemaVersion 1. Prioridade P0. Motores: Panel + Bevel + Revolution + Assembly. Classe de orçamento: médio. Especificação pré-implementação: medidas propostas para controle artístico, não normas de fabricação. Eixos e pivô conforme fundação.

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `diagonalInches` | float | 24 | 10–49 / 1 | diagonal |
| `aspectRatio` | enum | 16:9 | 4:3, 16:9, 21:9, 32:9 | proporção |
| `displayType` | enum | lcd | lcd, crt, curved | carcaça |
| `bezelMeters` | float | 0.012 | 0.004–0.06 / 0.001 | moldura |
| `bodyDepthMeters` | float | 0.045 | 0.02–0.55 / 0.005 | profundidade |
| `standHeightMeters` | float | 0.12 | 0.06–0.30 / 0.01 | altura abaixo da tela |
| `standStyle` | enum | pedestal | pedestal, dual-feet, wall | base |
| `tiltDegrees` | float | 0 | -10–20 / 1 | inclinação |
| `curvatureRadiusMeters` | float | 1.5 | 0.8–3.0 / 0.1 | somente curved |
| `screenState` | enum | off | off, generic-ui, solid-color | aparência |

Além disso, seed, style, lod, paleta/material por slot e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API, converter para radianos em geometria; campos inativos preservados, sem efeito. Defaults efetivos devem validar; presets são overrides explícitos e versionados. Flags/enum são escolha discreta, cores paleta ponderada, dimensões distribuição triangular centrada no preset salvo regra específica; parâmetros derivados não são sorteados isoladamente.

## Presets iniciais

LCD: 24 pol, 16:9, pedestal. CRT: 17 pol, 4:3, corpo 0.38 m, bezel 0.04 m. Ultrawide: 34 pol, 21:9, curved, raio 1.5 m.

## Construção modular

Converter diagonal D=inch*0.0254; largura D*a/sqrt(a²+b²), altura D*b/sqrt(a²+b²). Painel interno e moldura real sem z-fighting; CRT usa traseira loft e vidro curvo, curved usa arco com largura como corda, raio >= largura/2. Montar pescoço e base ou socket de parede; inclinação no suporte traseiro. Tela é material independente e decal genérico, sem UI protegida.

## Randomização e restrições

Tipo e aspecto primeiro; CRT restringe profundidade >=0.18 m e 4:3, curved exige raio válido, lcd não usa curvatura. Base compatível com dimensões; bezel < min(w,h)/4. Tela e material por sub-seed; tilt somente quando suporte permite; locks preservam aspecto e diagonal.

Aplicar seed por família/versão/componente, travas por campo/grupo, 16 tentativas no máximo e diagnóstico estruturado se restrições não puderem ser satisfeitas. Não alterar campo travado silenciosamente.

## Metadados, materiais e LOD

Suporte sobre mesa ou wall-back; socket stand-mount, vesa-conceptual (não certificação); slots body, bezel, display, stand. LOD reduz ventilação e botões, mantém silhueta e tela.

## Validação específica

Testar 10/49 pol, quatro aspectos, CRT incompatível (rejeição), raio insuficiente, tilt extremos, tela sem z-fighting e base apoiada. Conferir proporção e unidade convertida.

Gate comum: defaults + min/max + pares de restrições inválidas; cinco seeds fixas; determinismo de buffers/metadata; locks; sub-seeds; finitude, índices, winding, UV, normais, degeneração; bounds, pivô, contatos e colisões declaradas; LOD0–2; quatro vistas; orçamento de classe conforme fundação, medir baseline; GLB/OBJ/JSON/HTML conforme capacidades; regressão de import e comandos. Resultado inválido preserva última cena válida. Nenhuma verificação foi executada: código ainda não existe.

## Integração

Implementar model/families/electronics/monitor.ts (schema, defaults, constraints, presets) e generators/electronics/monitor/generate.ts (composição; extrair arquivos apenas por responsabilidade). Registrar `electronics.monitor` no catálogo e registry; family.describe, preset.apply, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.export e, quando aplicável, asset.snap/asset.setPose. Inspector derivado do schema. Testes monitor.test.ts e fixture de round-trip; atualizar roadmap e changelog somente após evidência.
