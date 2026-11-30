# Montagem modular

Proposta. O módulo define as interfaces publicáveis da peça. A parte é uma ocorrência com identidade e transform. O grafo define hierarquia e ligações. Grupos semânticos, como base ou ferragens, retêm IDs para inspeção mesmo quando o LOD reduz a representação.

```ts
type PartRole = 'structural' | 'decorative' | 'functional'
type ConnectorKind = 'linear' | 'radial' | 'surface' | 'wall' | 'ceiling'
  | 'stack' | 'socket' | 'corner' | 'path' | 'joint' | 'profile'
interface AttachmentPoint {
  readonly id: string
  readonly local: RigidTransform
}
interface AssetConnector extends AttachmentPoint {
  readonly kind: ConnectorKind
  readonly polarity: 'plug' | 'socket' | 'neutral'
  readonly compatibleTags: readonly string[]
  readonly dimensionsMeters: Vec3
}
interface SupportSurface {
  readonly id: string
  readonly partId: string
  readonly polygon: readonly Vec3[]
  readonly normal: Vec3
}
interface CollisionBounds {
  readonly partId: string
  readonly local: AssetBounds
  readonly purpose: 'solid' | 'clearance'
}
interface MaterialSlot {
  readonly id: string
  readonly defaultMaterialId: string
}
type MotionPose =
  | { readonly unit: 'deg'; readonly value: number }
  | { readonly unit: 'm'; readonly value: number }
interface MotionConstraint {
  readonly partId: string
  readonly pivot: AttachmentPoint
  readonly unitAxis: Vec3
  readonly travel:
    | { readonly kind: 'hinge'; readonly radians: readonly [number, number] }
    | { readonly kind: 'slide'; readonly meters: readonly [number, number] }
}
interface ModuleDefinition {
  readonly id: string
  readonly connectors: readonly AssetConnector[]
  readonly slots: readonly MaterialSlot[]
  readonly flags: readonly ('optional' | 'replaceable' | 'repeatable' | 'articulated' | 'compound')[]
}
interface AssetPart {
  readonly id: string
  readonly moduleId: string
  readonly parentId: string | null
  readonly groupId: string
  readonly role: PartRole
  readonly local: RigidTransform
}
interface AttachmentEdge {
  readonly parentId: string
  readonly parentSocketId: string
  readonly childId: string
  readonly childSocketId: string
}
interface AssemblyGraph {
  readonly rootId: string
  readonly parts: readonly AssetPart[]
  readonly edges: readonly AttachmentEdge[]
  readonly motion: readonly MotionConstraint[]
}
```

Na receita, uma pose específica por parte prevalece sobre o padrão de grupo da família. Valide a unidade contra o tipo de junta e converta graus para radianos ao construir o candidato. Uma peça removida deixa seu override inativo até que o ID volte a existir em uma variante compatível.

Em sockets, +Z local é normal de saída e +Y indica orientação de chave. Quaternions XYZW unitários, sem escala. Com vetores coluna o candidato em mundo é `Wchild=Wparent·Sparent·Mmate·inverse(Schild)`. Um encaixe oposto usa meia-volta sobre +Y em `Mmate`. A pose medida após encaixe deve coincidir dentro da tolerância linear e angular. Base inicial de 1 mm e 1° para mobiliário. Gargalos e detalhes pequenos requerem tolerância menor definida em L3. Epsilon numérico, tolerância de encaixe, margem de apoio e folga de movimento têm propósitos diferentes.

1. Compare tipo, polaridade, tags e dimensões antes de calcular a pose.
2. A ligação só é candidata se a regra dimensional aprovar, por exemplo `abs(diâmetroExterno−diâmetroNominal) <= tolerância`, e a cavidade acomodar o plug com folga positiva.
3. Confirme área de apoio, reservas, contatos intencionais com par e região e limites de movimento. Use AABB como filtro e OBB/triângulos quando necessário para concavidade ou rotação.
4. Empate produz candidatos ordenados por erro e ID. Sessão escolhe explicitamente. Falha conserva o grafo original. Desmontagem remove subárvore ou requer reanexação válida.

Linear e radial distribuem sobre eixo ou círculo. Superfície, parede e teto precisam do frame da normal e área útil. Pilha compara footprint e face oposta. Socket e perfil conferem polaridade e seção. Canto compõe dois referenciais. Caminho carrega tangente. Junta entrega eixo e reserva ao [motor de movimento](../engines/motion.md).

| Exemplo | Interface estável | Rejeição característica |
|---|---|---|
| Mesa e bases | `underside-center` e tabletop | base excede contorno útil |
| Cadeira | assento/base e encaixe traseiro | encosto encosta em braço fora da interface |
| Armário | `door-N`, guias e suportes internos | folha ocupa envelope de gaveta |
| Sofá | conectores laterais e costas alinhadas | diferença de alturas visível |
| Cerca | conectores de extremidade com chave | cruzamento de segmentos |
| Poste | `head-socket-N` e seção de suporte | difusor com diâmetro errado |
| Garrafa | boca e tampa por diâmetro de contato | tampa invade cavidade |
| Caixa | base e topo para pilha | footprint fora da margem |

Veja a [vista explodida e o alinhamento](../diagrams/README.md#montagem-e-poses). Teste IDs duplicados, ciclo, estrutura sem pai, rotação espelhada, contato declarado, encaixe incompatível e substituição idempotente. LOD deve manter as interfaces no mesmo frame.
