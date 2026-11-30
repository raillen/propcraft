# Layout

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para disposição determinística sobre suportes e kits limitados. Core, Assembly e o resolvedor de seeds. Consome resultados de famílias pela composição.

## Contrato proposto

```ts
interface LayoutInput {
  surface: SupportSurface
  candidates: readonly LayoutCandidate[]
  clearanceMeters: number
  seed: string
  maxAttempts: number
}
declare function buildLayout(input: LayoutInput): EngineResult<readonly Placement[]>
```

## Construção

Ordene requisitos e IDs, priorizando peças de maior área e relações obrigatórias. Faça candidatos em frames da superfície ou sockets. Exija a projeção da base dentro do polígono de apoio com margem, seguida de consulta a reservas. Para sockets exija compatibilidade e use transformação canônica. Índice espacial rejeita candidatos distantes; refine AABB com OBB ou teste de footprint.

`order → samplePose → checkSupport → queryNeighbors → acceptOrDiagnose`. Limite tentativas por candidato. Falha obrigatória interrompe o kit; item opcional gera aviso e ausência explícita. Espaço fora de um conjunto local é domínio de outros produtos.

Tentativas O(n·a) e consultas dependem da densidade. Limite pior caso de pares por orçamento de composição.

## Aplicações e aceite

Caneca em mesa, vaso com adaptador de planta e kit de feira.

Estabilize posições pela identidade lógica, preservando áreas reservadas. Teste arranjo repetível, suporte estreito, excesso de lotação e encaixe incompatível. Comece com uma superfície e poucas peças.
