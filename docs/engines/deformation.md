# Deformation

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para desgaste geométrico e assimetria cosmética. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface DeformationInput {
  mesh: MeshData
  protectedVertices: readonly number[]
  mode: 'dent' | 'warp' | 'twist'
  amplitudeMeters: number
  seed: string
}
declare function buildDeformation(input: DeformationInput): EngineResult<MeshData>
```

## Construção

Forme máscara contínua de distância a apoios, bordas funcionais e sockets. Em um amassado normal, P'=P+n·A·mask·noise. Arqueamento usa deslocamento suave ao longo de um eixo. Torção converte amplitude em ângulo local por raio de referência e retém eixo. Prenda vértices de costura equivalentes à mesma amostra.

`maskProtected → evaluateField → recomputeNormals → verifyEnvelope`. Preserve frames e interfaces. Rejeite inversão de face, deslocamento acima de margem e colisões flagradas. Use referência no espaço físico, independente da tesselação.

O(v+f) para aplicação e normais, mais verificação geométrica por candidatos.

## Aplicações e aceite

Aba de caixa envelhecida, chapa de barril e almofada de assento.

Em LOD distante transfira microdanos para normal/roughness. Teste seed repetida, UV seam, amplitude zero e proteção de apoio. Comece após painel/casco estável e caso que exija mudança de silhueta.
