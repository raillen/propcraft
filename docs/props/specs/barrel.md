# L3 | Barril

[Specs](README.md) · [Categoria](../categories/containers.md) · [Fundação](../FOUNDATION.md)

ID canônico: `containers.barrel`. Gerador v1; schemaVersion 1. Prioridade P0. Motores: Revolution + Panel + Assembly. Classe de orçamento: simples. Eixos e pivô conforme fundação (`Y=0` na base, centro em `X/Z`).

## Opções específicas

| Chave | Tipo | Default | Domínio / passo | Semântica |
|---|---|---|---|---|
| `variant` | enum | wood | wood, metal, fantasy | arquétipo estrutural |
| `profileCurve` | enum | classic-sine | classic-sine, tapered-cask, industrial-drum | curva paramétrica radial `r(y)` |
| `heightMeters` | float | 0.82 | 0.25–1.40 / 0.01 | altura total |
| `endRadiusMeters` | float | 0.24 | 0.10–0.50 / 0.005 | raio nas extremidades |
| `bulgeRatio` | float | 1.18 | 1.00–1.40 / 0.01 | razão de bojo central |
| `wallThicknessMeters` | float | 0.022 | 0.008–0.06 / 0.001 | espessura real da parede/borda |
| `staveCount` | int | 16 | 8–32 / 1 | número de aduelas (`wood`/`fantasy`) |
| `staveGapMeters` | float | 0.002 | 0–0.006 / 0.0005 | sulco controlado entre aduelas |
| `bandCount` | int | 4 | 0–5 / 1 | número de aros/nervuras |
| `bandWidthMeters` | float | 0.036 | 0.012–0.08 / 0.002 | largura vertical de cada aro |
| `bandThicknessMeters` | float | 0.007 | 0.003–0.018 / 0.001 | projeção radial do aro |
| `topStyle` | enum | closed | closed, open, removable | tampa fechada, cavidade aberta ou tampa removível |

Além disso, seed, style, lod, paleta/material por slot (`shell`, `bands`, `lid`), acabamento, desgaste (`wearRatio`), ferrugem (`rustRatio`), variação por aduela (`colorVariation`) e locks seguem contrato comum.

## Presets oficiais

1. `medieval-oak` (Medieval Oak Barrel): madeira rústica, 16 aduelas, 4 aros de ferro forjado, fechado.
2. `light-wood-cask` (Light Timber Cask): carvalho claro, 18 aduelas, 4 aros em aço escovado, tampa removível.
3. `aged-weathered` (Weathered Cellar Barrel): perfil `tapered-cask`, aberto com cavidade interna real e aros oxidados.
4. `industrial-metal` (Industrial Steel Drum): tambor de aço escovado 0.90 m, 2 nervuras de rolagem, tampões industriais.
5. `painted-oil-drum` (Painted Workshop Drum): tambor esmaltado azul petróleo, 3 aros, tampa removível.
6. `fantasy-ornate` (Ornate Fantasy Keg): barril estilizado bojo 1.32, 12 aduelas, 4 aros dourados com rebites em cúpula (`stylized-hq`).

## Construção modular

Amostra `r(y)` conforme `profileCurve` (`classic-sine`, `tapered-cask` ou `industrial-drum`). Corpo externo usa aduelas 3D cooperadas (`staves`) em LOD0/1 para `wood`/`fantasy` e casca revolucionada (`shell`) em `metal` e LOD2. Fundo (`bottom`) com borda anular em `Y=0` e recesso de chime. Em `open` e `removable`, constrói parede interna real com normais invertidas seguindo `r(y) - wallThicknessMeters`, borda superior real e fundo interno (`interior`); em `removable`, adiciona tampa independente (`lid`) com encaixe e alça. Aros (`band-01..N`) acompanham exatamente a curvatura local `r(y)` sem flutuar nem penetrar.

## Randomização e restrições

`wallThicknessMeters < endRadiusMeters / 3`; `wallThicknessMeters < 0.2 * heightMeters`; `bandCount * bandWidthMeters < 0.65 * heightMeters`; sulco de aduela `< 25%` do passo circunferencial. Sub-seeds isoladas por componente (`barrel.staves`, `materials.body`, `materials.bands`, `wear.*`). Até 16 tentativas de reparo explícito preservando campos travados.

## Metadados, materiais e LOD

Conectores `stack-bottom` em `Y=0`, `stack-top` (quando `closed`) ou `lid-seat` (quando `open`/`removable`). Superfícies de suporte `lid-top` (fechado) ou `interior-bottom` (aberto/removível). Slots `shell`, `bands`, `lid`. LOD1 reduz subdivisões radiais/verticais; LOD2 simplifica aduelas em casca revolucionada e remove detalhes secundários (rebites/tampões/alça) mantendo bounds e sockets.

## Integração e testes

Contrato em `src/model/families/containers/barrel.ts`, geração em `src/generators/containers/barrel/generate.ts`, testes automatizados em `tests/barrel.test.ts` (3 variantes, 3 modos de tampa, aderência radial de aros, 6 presets, 3 estilos, LOD0–2, 5 seeds fixas e 100 seeds property-based). Estado de entrega e histórico residem em [ROADMAP](../../../ROADMAP.md) e [CHANGELOG](../../../CHANGELOG.md).
