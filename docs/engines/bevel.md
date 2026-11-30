# Bevel

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para arredondamento e chanfro de perfis extrudados. Core e estruturas de entrada do Panel. Compartilha contornos e triangulação.

## Contrato proposto

```ts
interface BevelInput {
  panel: PanelInput
  radiusMeters: number
  segments: number
  normals: 'smooth' | 'faceted'
}
declare function buildBevel(input: BevelInput): EngineResult<MeshData>
```

## Construção

Calcule a distância livre por aresta e entre anéis. Limite o raio a metade da espessura e às distâncias locais. Para raio positivo, retraia a capa e forme anéis intermediários. Para borda convexa com abertura θ o recuo ao longo da aresta é r cot(θ/2). Em cantos agudos prefira junção quebrada a uma ponta ilimitada. Valide os anéis deslocados antes de costurar. Em concavidades faça rollback do candidato se o contorno colapsar.

`limitRadius → insetRings → checkOffsets → stitchProfile → joinCap`. Interpole seção circular para arredondamento ou degrau linear para chanfro. Una tangentes onde suave e separe normais para facetas. Controle a capa retraída para continuar com área funcional suficiente.

O(n·s) para emitir n vértices por s segmentos, mais O(n²) para cruzamento dos offsets pequenos.

## Aplicações e aceite

Tampo, almofada com borda rígida e moldura de monitor.

Reduza s antes de reduzir raio. Teste raio zero, limite de meia espessura, vértice agudo e furo estreito. Preserve envelope externo, apoios e espessura positiva. Comece em perfis convexos com um segmento.
