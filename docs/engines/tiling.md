# Tiling

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para repetição posicionada por intervalo ou grade. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface TilingInput {
  pattern: 'line' | 'radial' | 'grid'
  spanMeters: Vec2
  pieceMeters: Vec2
  gapMeters: Vec2
  edge: 'center' | 'trim' | 'distribute'
  maxCount: number
}
declare function buildTiling(input: TilingInput): EngineResult<readonly Placement[]>
```

## Construção

N=floor((L+g)/(w+g)), resto=L−(N·w+(N−1)·g) quando N>0. Centralize sobra, distribua em N−1 vãos ou recorte uma extremidade conforme regra de encaixe. N=0 e N=1 têm regras explícitas. Em radial confira distância entre centros por corda 2r·sin(π/N). Grade repete o cálculo nos dois eixos. IDs usam coordenadas semânticas de faixa/célula.

`count → enforceBudget → assignOffsets → applyBoundedJitter → inspect`. Limite jitter à folga disponível por peça e mantenha posições de suporte. Compartilhe buffers na borda para instancing se os protótipos e materiais forem iguais.

O(n) para n placements. Multiplicação e limite de grade precedem alocação.

## Aplicações e aceite

Prateleiras, ripas de banco e segmentos de cerca.

LOD simplifica protótipo, mantendo contagem funcional. Teste peça grande demais, uma peça, folga zero e reordenação estável. Aceite sem sobreposição e sem extrapolar intervalo. Comece linear.
