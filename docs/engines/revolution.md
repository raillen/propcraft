# Revolution

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para superfícies radiais abertas ou fechadas. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface RevolutionInput {
  profile: readonly { radiusMeters: number; heightMeters: number }[]
  radialSegments: number
  closure: 'open' | 'base' | 'sealed'
}
declare function buildRevolution(input: RevolutionInput): EngineResult<MeshData>
```

## Construção

Interpola perfis por segmentos ou curva monotônica com tolerância explícita. A seção externa e a interna descrevem lados distintos do mesmo perfil; valide espessura mínima em regiões inclinadas e fundo útil. Gere P=(r cos θ,y,r sin θ). U=θ/(2π) e V é o arco acumulado do perfil em escala de textura. Duplique a costura onde U passa de 1 para 0, com posição e normal equivalentes.

`sampleProfile → emitRingsOrPole → connectAdjacent → validateWinding`. Use um leque quando só um lado do intervalo é polo; dois polos consecutivos não formam faces. Inverter a orientação no interior produz normais voltadas para a cavidade. Modele tampa e gargalo como peças com interface quando substituíveis.

O(p·s) e memória O(p·s), com p amostras do perfil e s segmentos radiais.

## Aplicações e aceite

Garrafa e vaso ocos, barril com fundo fechado, poste afunilado.

Reduza primeiro segmentos radiais mantendo a tolerância de silhueta no gargalo. Teste seam, abertura, polos, raios repetidos e perfil interno cruzado. Aceite sem triângulos de área zero e espessura verificável. Comece por pedestal ou corpo fechado antes da cavidade.
