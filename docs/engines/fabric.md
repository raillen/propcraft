# Fabric

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para superfície visual presa a âncoras. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface FabricInput {
  anchors: readonly Vec3[]
  foldAmplitudeMeters: number
  foldCount: number
  sagMeters: number
  thicknessMeters?: number
}
declare function buildFabric(input: FabricInput): EngineResult<MeshData>
```

## Construção

Use patch bilinear de quatro âncoras no primeiro corte. Uma ondulação A·sin(2πku+φ)·sin(πv) ou máscara equivalente zera nas bordas presas. Somente bordas livres podem receber franjas. Adicione flecha sob tensão visual com função suave de distância da âncora. Fixe ID e posição de bordas; costuras seguem UV ao longo da tensão. Espessura opcional gera reverso e paredes com offset limitado por curvatura.

`samplePatch → applyAnchoredWaves → testClearance → emitOpenOrShell`. Teste clearance por volumes proxy conservadores contra moldura. Rejeite amplitude que atravesse obstáculo. Sem simulação de forças.

O(u·v) para grade, mais inspeção por proxies.

## Aplicações e aceite

Cortina, toldo e biombo de tecido.

Diminua frequência e amostras em LOD, preservando fixações e silhueta de queda. Teste tensão zero, amplitude extrema, pano aberto e espessura. Âncoras permanecem nos pontos de referência. Comece por patch simples sem franja.
