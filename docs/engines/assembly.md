# Assembly

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para montagem e substituição de módulos. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface AssemblyInput {
  modules: readonly ModuleDefinition[]
  rootId: string
  parts: readonly AssetPart[]
  motion: readonly MotionConstraint[]
  edges: readonly AttachmentEdge[]
}
declare function buildAssembly(input: AssemblyInput): EngineResult<AssemblyGraph>
```

## Construção

Resolva IDs, slots e grafo acíclico. A colocação deriva dos frames de socket em [montagem modular](../systems/MODULAR_SYSTEM.md). Use traversal da raiz com ids em ordem estável. Transforme apoios, calcule bounds e compare reservas de movimento e contatos autorizados. Substituição usa uma proposta completa de grafo e só comita se todas as arestas afetadas validarem.

`validateGraph → resolveFrames → transformBounds → narrowPhase → publishCandidate`. Compatibilidade dimensional e de tags antecede encaixe. Região ambígua devolve diagnóstico com candidatos, em ordem estável, para escolha explícita.

O(v+e) para arestas e nós. Broad phase deve reduzir candidatos, com pior caso quadrático para todos os bounds sobrepostos.

## Aplicações e aceite

Mesa com base intercambiável, caixa empilhável e armário articulado.

Preserve IDs, frames e grupos semânticos em todos os LODs. Teste ciclo, pai ausente, encaixe invertido e substituição inválida sem mutação. Comece com raiz, tampo e quatro apoios.
