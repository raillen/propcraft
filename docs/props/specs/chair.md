# L3 | Cadeira

[Specs](README.md) · [Categoria](../categories/furniture.md) · [Fundação](../FOUNDATION.md)

ID canônico: `furniture.chair`. Gerador v1 implementado (`src/model/families/furniture/chair.ts`, `src/generators/furniture/chair/`); schemaVersion 1. Prioridade P0. Motores: Panel + Sweep + Loft + Assembly. Classe de orçamento: médio (<= 12.000 triângulos em LOD0). Eixos e pivô conforme fundação (`+Z` frente, pivô `[0, 0, 0]` base-centro).

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `seatWidthMeters` | float | 0.45 | 0.32–0.70 / 0.01 | largura útil do assento |
| `seatDepthMeters` | float | 0.43 | 0.30–0.65 / 0.01 | profundidade do assento |
| `seatHeightMeters` | float | 0.46 | 0.30–0.78 / 0.01 | altura do assento (inclui banquetas altas até 0.78 m) |
| `seatThicknessMeters` | float | 0.05 | 0.02–0.12 / 0.005 | espessura total do assento |
| `backHeightMeters` | float | 0.42 | 0.20–0.85 / 0.01 | altura do encosto sobre o assento (inclui gamer alta) |
| `backTiltDegrees` | float | 10 | 0–35 / 1 | inclinação ergonômica para trás (`-Z`, inclui cadeira de praia) |
| `baseStyle` | enum | four-legs | four-legs, sled, pedestal, monoblock-plastic, folding-x, rocking, beach-folding | base estrutural mutuamente exclusiva |
| `backStyle` | enum | slatted | slatted, solid, curved-shell, open-frame, gaming-bucket, sling-canvas | arquitetura do encosto |
| `hasArms` | bool | false | true, false | braços externos (oculto em `folding-x`) |
| `armHeightMeters` | float | 0.20 | 0.12–0.28 / 0.01 | altura do braço sobre assento; se `hasArms` |
| `upholstery` | enum | none | none, fabric, leather | estofamento loftado independente da base |
| `legWidthMeters` | float | 0.036 | 0.018–0.065 / 0.002 | seção das pernas/tubos (oculto em `pedestal`) |
| `legTiltDegrees` | float | 5 | 0–14 / 1 | abertura lateral/traseira das pernas |
| `hasStretcher` | bool | true | true, false | travessas inferiores ou anel apoia-pés em banquetas |
| `hasHardware` | bool | true | true, false | sapatas, rodízios, pivôs dobráveis e costura de almofada (LOD0/1) |

Além disso, seed, style, lod, paleta/material por slot (`frame`, `seat`, `upholstery`, `hardware`) e locks seguem contrato comum. Passos são de UI, validação aceita valores finitos dentro dos limites. Angulações em graus na receita de UI/API são convertidas para radianos em geometria (`-tiltRad` em torno de X para inclinar `+Y` para `-Z`).

## Presets oficiais (13)

- `dining-oak`: Jantar clássica (0.45 × 0.43 m, assento 0.46 m, `four-legs`, encosto ripado, carvalho/nogueira).
- `office-ergo`: Escritório ergonômica (0.52 m, `pedestal` 5 pontas giratório, `fabric`, concha curva e braços em T).
- `school-sled`: Escolar (0.40 m, `sled` tubular contínuo por Sweep Engine, concha compensada curva).
- `plastic-bar-chair`: Cadeira monobloco de plástico de bar (branca, braços e saia moldada).
- `iron-bar-folding-chair`: Cadeira dobrável de ferro de boteco (`folding-x`, assento metálico estampado, arco tubular).
- `wood-boteco-folding-chair`: Cadeira dobrável de madeira de boteco (`folding-x`, ripas curvas envernizadas).
- `bistro-cafe-chair`: Cadeira bistrô parisiense (ferro forjado + almofada em couro verde-escuro + arco aberto).
- `lounge-leather-armchair`: Poltrona mid-century em couro conhaque (0.58 × 0.54 m, braços de madeira com almofada).
- `pub-bar-stool`: Banqueta alta de bar/pub (0.72 m, `pedestal` com anel apoia-pés em latão e couro bordô).
- `gaming-esports-pro`: Cadeira gamer racing bucket (encosto alto 0.80 m, abas laterais, ilhoses de cinto, almofadas de lombar e pescoço, braços 4D e base giratória esportiva).
- `beach-striped-aluminum`: Cadeira de praia dobrável em alumínio (`beach-folding`, lona listrada azul/branca em `sling-canvas`, inclinação 26° e braços planos de polímero).
- `rocking-porch-classic`: Cadeira de balanço clássica em madeira (`rocking`, arcos curvos com contato exato em `Y=0`, encosto ripado alto e braços estendidos).
- `rocking-modern-shell`: Cadeira de balanço moderna em concha curva estofada com base em carvalho claro (`rocking` + `curved-shell`).

## Construção modular

Assento por painel arredondado (`buildExtrudedPanelMesh`) + almofada loftada (`buildCushionLoftMesh`) quando `upholstery !== 'none'`; base conectada à face inferior em `Y = seatBottomY` apoiada exatamente em `Y = 0` (`bases.ts`). Encosto inclinado em pivô na traseira do assento com montantes (`back-support-left/right`), espinha central (`back-support-center`) ou arco contínuo varrido (`buildSweepTubeMesh`), e painel ergonômico curvo (`buildCurvedPanelLoftMesh`). Braços (`arm-left/right`) posicionados estritamente fora da largura útil do assento (`>= seatWidth/2 + 8 mm`).

## Randomização, restrições e validação

Validação semântica (`validateChairSemantics`): espessura do assento abaixo de 38% de `seatHeightMeters` (com folga mínima de 0.19 m sob o assento), braços bloqueados em `folding-x` ou largura `< 0.38 m`, `armHeightMeters < backHeightMeters - 0.02`, e seção de pernas proporcional ao assento. Metadados expõem suporte `seat` e conectores `floor-base`, `seat-under`, `back-mount`, `arm-left` e `arm-right`. Coberto por `tests/chair.test.ts`, `tests/export.test.ts` e `tests/core-architecture.test.ts`.
