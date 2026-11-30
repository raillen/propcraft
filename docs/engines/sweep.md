# Sweep

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para extrusão ao longo de caminho com orientação estável. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface SweepInput {
  path: readonly BezierSegment[]
  section: readonly Vec2[]
  radiusMetersAt: readonly ScalarKey[]
  twistRadiansAt: readonly ScalarKey[]
  capEnds: boolean
}
declare function buildSweep(input: SweepInput): EngineResult<MeshData>
```

## Construção

Amostre Bézier/spline por erro de corda e rotação de tangente. Rejeite derivada nula sem resolução local e saltos de posição. Inicialize frame ortogonal à tangente com eixo de referência menos paralelo. Transporte frame pela rotação mínima entre tangentes e aplique torção absoluta por amostra, evitando acumular a torção duas vezes. No laço fechado distribua a diferença de rotação residual por arco. Cada ponto é C + N·u + B·v com seção escalada.

`sample → transportFrames → applyTwist → stitch → cap`. V é comprimento acumulado. Limite raio por curvatura local, r·κ < 1 com margem. Curvas afastadas no parâmetro ainda podem colidir no espaço. Teste cápsulas não vizinhas e refine o diagnóstico quando necessário.

O(p·s) para buffers. Limite amostragem e use broad phase antes de comparar pares de trechos.

## Aplicações e aceite

Tubulação, alça de balde e braço de poste.

Preserve amostras de encaixe e vértices do perfil. Teste segmento reto, inflexão, laço, cotovelo apertado, torção e seção degenerada. Exija frame ortonormal sem flips e sem interseção indevida. Comece por seção circular em caminho aberto.
