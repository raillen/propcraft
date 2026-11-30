# Panel

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para contornos e extrusão de placas, tampos, molduras, cavidades e carcaças. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface PanelInput {
  outer: readonly Vec2[]
  holes: readonly (readonly Vec2[])[]
  thicknessMeters: number
  breaksMeters?: readonly number[]
}
declare function buildPanel(input: PanelInput): EngineResult<MeshData>
```

## Construção

Valide anéis simples, orientados no plano XZ com base local e espessura em Y. Normalize o sentido de cada anel a partir da área assinada. Furos precisam estar estritamente contidos e com margem positiva entre si e a borda. Corte recortes que abrem para a borda no contorno externo. Uma cavidade cega combina fundo e paredes com união/topologia declarada. Um furo passante liga as duas capas.

`validateRings → triangulateConstrained → duplicateCaps → stitchWalls → validateMesh`. Triangule concavidades e furos preservando arestas de contorno. Se subdivisões de painel forem solicitadas, insira cortes como restrições antes da triangulação. Inverta a capa inferior e oriente a parede de cada furo para a cavidade. Nas capas UV deriva de X/Z em escala métrica. Na parede, U usa perímetro acumulado e V a espessura. Separe vértices em quinas e costuras de UV.

Teste inicial O(n²) para cruzamentos e triangulação por orelhas em entradas pequenas. Limite n e prefira triangulação robusta com furos após prova de compatibilidade.

## Aplicações e aceite

Mesa com contorno oval, moldura de monitor com janela e carcaça de armário com cavidade.

LOD reduz amostras curvas e cortes visuais. Preserva furos, margens e a área de apoio. Teste retângulo, anel em L, dois furos, furo tangente e contorno cruzado. Seção útil e normais devem manter sentido e a área das capas deve se aproximar da área exterior menos furos. Comece por tampo convexo sem furos.
