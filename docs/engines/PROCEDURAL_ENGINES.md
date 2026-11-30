# Contrato comum dos motores

Proposta. Motores recebem dados já normalizados e retornam valores e [diagnósticos](../systems/DIAGNOSTICS.md). A família escolhe a ordem e combina motores. Operações pequenas entram em core ou na família até haver uma fronteira de reuso comprovada. A etapa documental não fixa um pacote de triangulação.

```ts
type Vec2 = readonly [number, number]
type EngineResult<Value> = Result<Value>
type ScalarKey = Readonly<{ stationNormalized: number; value: number }>
type BezierSegment = readonly [Vec3, Vec3, Vec3, Vec3]
type Placement = Readonly<{ id: string; local: RigidTransform }>
type UvRectangle = Readonly<{ min: Vec2; max: Vec2 }>
type DecalLayout = Readonly<{ region: UvRectangle; atlasKey: string }>
type LayoutCandidate = Readonly<{
  id: string
  footprint: readonly Vec2[]
  required: boolean
  connectorId?: string
}>
```

Tipos de buffer e escala pertencem ao [contrato de asset](../systems/ASSET_CONTRACT.md). Assembly e Motion operam no [grafo modular](../systems/MODULAR_SYSTEM.md). Motores usados na mesma família podem compartilhar matemática pura. Operações de processo, cache, I/O e cancelamento ficam no orquestrador. Passe limites antes de alocar. Consultas demoradas usam checkpoints em lotes limitados. Rejeite NaN, áreas abaixo do epsilon adequado à escala e índices fora da faixa. Borda aberta, costura UV e contato autorizado exigem identificação explícita. O [aceite geométrico](../quality/TESTING.md) define as verificações comuns.

## Ordem de corte

1. Mesa retangular usa Panel, Bevel simples e Assembly. Só então entram perfis curvos, alternativas de base e encaixes adicionais da ficha.
2. Caixa e estante consolidam repetição e fechos. Barril e garrafa introduzem Revolution e cavidades. Banco, cadeira e poste motivam Sweep e Loft conforme seus módulos.
3. Armário, monitor, geladeira e lixeira usam pose, decal ou cavidade conforme variantes verificadas. O motor só cresce com o requisito que prova necessidade.
4. Fabric, Deformation e Layout ficam condicionados às primeiras famílias que exigem esses comportamentos. A [matriz](../props/DEPENDENCIES.md) é projeção de dependências e não calendário.

Os custos nas fichas medem o algoritmo indicado com insumos limitados. Os limites de produto e a metodologia estão em [performance](../quality/PERFORMANCE.md).
