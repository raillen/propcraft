# Contrato de asset

Proposta v1. A receita contém entradas efetivas. A saída headless contém geometria, materiais lógicos e fatos inspecionáveis. Renderização, edição e transporte consomem esses valores. Nenhum objeto Three.js, recurso de GPU ou estado de viewport faz parte da receita.

Sistema destro, X largura, Y para cima, +Z frente, distâncias em metros. Front face usa winding anti-horário observado pelo lado de fora. Pose usa transformações rígidas e radianos no domínio geométrico. Campos explícitos como `doorAngleDegrees` mantêm `deg` na receita e convertem na fronteira. Eixos e unidades estrangeiros são convertidos na importação ou exportação, uma vez. O pivô é base-centro no chão, centro inferior posterior em parede e centro da fixação no teto. A ficha documenta exceções.

```ts
type Vec3 = readonly [number, number, number]
type Quaternion = readonly [number, number, number, number]
type AssetLod = 0 | 1 | 2
type ArtStyleId = 'realistic-pbr' | 'realistic-low-poly' | 'stylized-hq'
  | 'cartoon-cozy' | 'hand-painted' | 'toon-fantasy' | 'retro-ps1'
type AssetBounds = Readonly<{ min: Vec3; max: Vec3 }>
type RigidTransform = Readonly<{ translation: Vec3; rotation: Quaternion }>
type ParamValue = number | boolean | string | Vec3 | readonly [number, number]
type Parameters = Readonly<Record<string, ParamValue>>
interface AssetRecipe {
  readonly kind: 'propcraft.recipe'
  readonly schemaVersion: number
  readonly generatorId: string
  readonly generatorVersion: number
  readonly prngVersion: number
  readonly seed: string
  readonly style: ArtStyleId
  readonly lod: AssetLod
  readonly parameters: Parameters
  readonly materialOverrides: Readonly<Record<string, string>>
  readonly poseOverrides: Readonly<Record<string, MotionPose>>
}
interface MeshData {
  readonly id: string
  readonly partId: string
  readonly materialSlotId: string
  readonly topology: 'solid' | 'surface'
  readonly positions: Float32Array
  readonly normals: Float32Array
  readonly uv: Float32Array
  readonly indices: Uint32Array
}
interface AssetMetadata {
  readonly pivot: Vec3
  readonly bounds: AssetBounds
  readonly dimensions: Vec3
  readonly connectors: readonly AssetConnector[]
  readonly supportSurfaces: readonly SupportSurface[]
  readonly collisionBounds: readonly CollisionBounds[]
  readonly materialSlots: readonly MaterialSlot[]
  readonly lodLevels: readonly AssetLod[]
  readonly styleTags: readonly string[]
  readonly exportSettings: Readonly<{ unitScale: number }>
}
interface AssetMetrics {
  readonly triangleCount: number
  readonly vertexCount: number
  readonly meshCount: number
  readonly bufferBytes: number
}
interface AssetResult {
  readonly recipe: AssetRecipe
  readonly meshes: readonly MeshData[]
  readonly graph: AssemblyGraph
  readonly metadata: AssetMetadata
  readonly materials: readonly MaterialDefinition[]
  readonly textures: readonly TextureDescriptor[]
  readonly metrics: AssetMetrics
  readonly diagnostics: readonly Diagnostic[]
}
type ExportFormat = 'glb' | 'obj' | 'json' | 'html'
interface ExportArtifact {
  readonly format: ExportFormat
  readonly mediaType: string
  readonly bytes: Uint8Array
  readonly diagnostics: readonly Diagnostic[]
}
```

IDs de família são `category.family`. Partes e slots são ASCII kebab-case por asset. Chaves de parâmetros e comandos seguem seus contratos próprios. Partes que repetem recebem sufixo semântico estável. Buffers usam três escalares por posição/normal, dois por UV e três índices por triângulo. Cada mesh tem um slot por simplicidade inicial. A saída transfere o ownership lógico dos arrays para o consumidor, que publica como somente leitura por contrato. Adaptadores que mutam devem copiar. JSON de receita não serializa arrays de geometria. Materiais e texturas são definidos em [visual](../visual/README.md).

Bounds são AABB em coordenadas do asset após aplicar transforms. `dimensions=max−min`. Uso externo de `unitScale=1` é o baseline. Uma conversão explícita pode produzir outra escala no artefato sem alterar receita ou bounds canônicos. Metadados preservam papéis e IDs entre LODs. Somente caches e resultados de inspeção específicos da malha são recalculados.
