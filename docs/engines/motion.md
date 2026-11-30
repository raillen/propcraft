# Motion

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para pose paramétrica e envelopes de movimento. Core, contratos do model e Assembly. Recebe o grafo por valor.

## Contrato proposto

```ts
interface MotionInput {
  graph: AssemblyGraph
  constraint: MotionConstraint
  target: number
  inspectPath: boolean
}
declare function buildMotion(input: MotionInput): EngineResult<AssemblyGraph>
```

## Construção

Rotação local em torno de pivô: T(p)·R(axis,θ)·T(−p). Translação: T(axis·d). Compose pose com matriz base imutável e propague aos filhos. Valide pivô, eixo unitário e intervalo. Use envelope conservador e refino de arco. Para passo Δθ, uma peça com raio máximo R de pivô move até 2R·sin(Δθ/2) entre poses; amplie a inspeção para cobrir o trecho.

`validateTarget → buildTransform → testInterval → updateCandidate`. Pose é configuração persistente em parâmetros, enquanto animação requer amostras/clipes e capacidade de exportação separada. Transform estático é base do grafo.

O(k·p) para k amostras e p pares candidatos, mais propagação na subárvore.

## Aplicações e aceite

Portas de armário, guias de gaveta e tampas articuladas.

Mantenha pivô e reserva entre LODs. Teste extremos, folga zero, colisão intermediária, pivô espelhado e pose neutra. Comece com uma dobradiça em armário.
