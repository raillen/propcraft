# Interoperabilidade entre os estúdios

Cada estúdio continua proprietário de seu gerador e formato de receita. Transporte o asset por GLB com metadados portáveis e espaço de coordenadas explícito. Uma receita estrangeira fica opaca, com identificação de origem e versão. O importador aceita um conjunto conhecido de codecs e pode usar apenas o mesh quando a receita não estiver disponível.

```ts
interface PortableAssetDescriptor {
  readonly contractVersion: 1
  readonly studio: 'propcraft' | 'polycraft' | 'flora-gen'
  readonly sourceAssetId: string
  readonly metersPerUnit: number
  readonly up: '+Y'
  readonly forward: '+Z'
  readonly pivot: Vec3
  readonly connectors: readonly AssetConnector[]
  readonly supportSurfaces: readonly SupportSurface[]
  readonly materialSlotIds: readonly string[]
}
```

O v1 declara eixos canônicos. Adaptadores transformam posições, normals e winding se a origem exigir espelhamento. Valide formato, versão, limites, eixos e relações de ID antes de encaixar. Materiais aceitam subset PBR do GLB. Material lógico e seed seguem o namespace do estúdio. Ignore metadados opcionais desconhecidos com diagnóstico. Versão de contrato não suportada gera rejeição de montagem. Anexe metadados em extras ou JSON sidecar com hash de vínculo ao artefato, pois importadores podem remover extras. Part IDs em metadados apontam para nós ou IDs externos mapeados.

| Composição | Interface | Teste de troca inicial |
|---|---|---|
| Cadeira dentro de casa PolyCraft | piso como support polygon e footprint da cadeira | caixa fica dentro da área útil e y coincide com piso |
| Planta FloraGen em vaso PropCraft | copa/tronco como proxy e root-plug no interior | compare raio, profundidade e normal da cavidade |
| Banco ao lado da árvore | layout local com reservas de banco e tronco | footprints e área de acesso não cruzam |
| Poste em calçada | ponto de chão, orientação e âncora | y e normal corretos com perfil explícito |
| Props em mesa | tabletop e margens de apoio | centro e pé contidos sem interseção |
| Mobiliário e equipamentos no edifício | lista de anchors, paredes e piso | cada ID mantém origem e escala em nova exportação |

Valide primeiro ponto a ponto com fixtures de cada saída e diagnóstico de eixos/unidades. Considere biblioteca compartilhada apenas após dois adaptadores reais convergirem no mesmo contrato e ownership de versões. Para resultado visual e perdas do formato, siga [exportação](../quality/EXPORT.md).
