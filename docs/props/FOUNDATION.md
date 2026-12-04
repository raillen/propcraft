# L1 | Fundação procedural

Especificação proposta, compatível conceitualmente com [contrato FloraGen](https://github.com/raillen/flora-gen/blob/main/src/model/assets/contract.ts) e [fundação PolyCraft](https://github.com/raillen/polycraft/blob/main/docs/props/FUNDACAO_TECNICA.md). [Índice](README.md).

## Contrato e coordenadas

Metros, sistema destro, Y para cima, +Z frente, X largura. Pivô base-centro para props de chão; parede: centro inferior da face traseira; teto: centro do ponto de fixação. Documente exceções. Radianos internamente; UI pode exibir graus. Bounds calculados da geometria transformada; dimensões não são escala arbitrária após geração.

```ts
type VectorTuple = readonly [number, number, number];
type AssetLod = 0 | 1 | 2;
type ConnectorType = 'linear' | 'surface' | 'socket' | 'corner' | 'stack' | 'path';
interface AssetRecipe<Parameters> {
  schemaVersion: 2;
  generatorId: string;
  generatorVersion: number;
  seed: string;
  designStyle: DesignStyleId;
  artisticStyle: ArtisticStyleId;
  condition: AssetConditionId;
  lod: AssetLod;
  structuralArchetype?: string;
  designParameters?: ParameterRecord;
  componentInstances?: readonly ComponentInstanceDescriptor[];
  componentParameters?: Readonly<Record<string, ParameterRecord>>;
  materialOverrides?: Readonly<Record<string, MaterialSlotOverride>>;
  parameters: Parameters;
}
interface AssetConnector {
  id: string;
  type: ConnectorType;
  position: VectorTuple;
  rotation: VectorTuple;
  compatibleTags: readonly string[];
}
interface AssetMetadata {
  dimensions: VectorTuple;
  pivot: VectorTuple;
  bounds: { min: VectorTuple; max: VectorTuple };
  connectors: readonly AssetConnector[];
  supportSurfaces: readonly { id: string; polygon: readonly VectorTuple[]; normal: VectorTuple }[];
  collisionBounds: readonly { min: VectorTuple; max: VectorTuple }[];
  materialSlots: readonly string[];
  lodLevels: readonly AssetLod[];
  styleTags: readonly string[];
  exportSettings: { unitScale: number };
}
```

Preservar campos compartilhados; extensões versionadas para peças com partId, parentId, transform local, material slot, mesh buffers, pivô de movimento, eixo e intervalo. Recipe não contém objetos GPU. AssetResult = receita normalizada + meshes + metadata + diagnósticos + métricas. Resultados inválidos não substituem cena. Dados externos unknown, tamanho inicial máximo 1 MiB para receita; versão incompatível rejeitada ou migrada explicitamente. Não confundir versão de schema com versão do gerador. Tags e IDs ASCII kebab-case; IDs de peça sem dependência do índice de render.

## Motores: construir sob demanda

| Motor | Estratégia e invariantes |
|---|---|
| Panel | Extrudar painéis/contornos 2D, espessura positiva, subdivisões por intervalos, reservar cavidades e portas reais. |
| Bevel | Chanfro limitado por espessura/aresta; segmentos dependem do LOD, preservar facetas artísticas. |
| Revolution | Perfil radial anel a anel, polos sem triângulos degenerados, cavidade e espessura para recipientes abertos; UV por arco. |
| Sweep | Seção ao longo de curva com frames estáveis, raio menor que curvatura local, evitar auto-interseção. |
| Loft | Seções interpoladas para almofadas, sacos, carcaças; continuidade, base plana e espessura quando necessário. |
| Fabric | Superfície paramétrica de dobras entre âncoras; sem simulação obrigatória; evitar atravessar moldura. |
| Tiling | Repetição por largura útil, recortar extremidades e limitar contagem; instancing se medido. |
| Assembly | Grafo de partes e sockets tipados, transformação local, validação de apoio, folga e colisão. |
| Decal | Texto/símbolos genéricos, UV/atlas, sem marcas de terceiros; fallback de material para exportação. |
| Layout | Arranjos sobre superfícies e snap com AABB broad-phase, teste preciso quando necessário; não gerar edifícios/cidades. |

Para encaixar, Tfilho = Talvo × Rinversão (se conectores opostos) × inversa(TsocketFilho). Validar tags, direção normal, tolerância inicial de 1 mm para props métricas (ajustável por escala), limites de movimento e volume reservado. AABB não prova ausência de colisão em formas côncavas; usar OBB/teste geométrico onde crítico. Contatos intencionais e folgas documentados. Repetição por posições semânticas (left-leg, shelf-02), não índice de draw call. Evitar booleanos CSG caros quando painéis com abertura bastarem.

## Opções e aleatoriedade

Schema de cada família descreve key, type (float/int/enum/bool/color), unit, min/max/step ou choices, default, group, visibleWhen, editableWhen, affects (geometry/material/pose), randomPolicy (fixed/weighted/uniform/triangular), dependências e constraints. UI, import e API consomem o mesmo schema. Campos ocultos preservam valor quando seguro, mas não afetam geometria fora da variante. Se mudar opção invalida outra, retornar ajuste explícito com diagnóstico ou rejeitar. Limites iniciais nas specs não são normas de fabricação.

PRNG v1 proposto: FNV-1a sobre UTF-16 + Mulberry32, como [FloraGen](https://github.com/raillen/flora-gen/blob/main/src/model/assets/seed.ts); derive seed via JSON.stringify([seed, familyId, generatorVersion, componentKey]). Documentar vetores de teste antes de uso. String 1–128 caracteres, sem vazia/brancos. Nunca usar Math.random no gerador. Sorteios por grupos: dimensões, topologia, acabamentos, acessórios, desgaste e pose. Travar por campo ou grupo; preset limita o domínio; nova seed não altera campos travados. A receita final guarda todos os valores efetivos; versão e seed não substituem parâmetros.

Pipeline: preset → overrides explícitos → sortear não travados na ordem das dependências → validar restrições → gerar candidato → inspecionar → aceitar ou rejeitar. Ex.: cadeira sorteia variante de base antes de largura do assento; escolher pés ou pedestal mutuamente exclusivos; braço só quando há suporte. Peso de variantes declarado por preset (default uniforme; pesos artísticos ajustados depois de evidência). Dimensões correlacionadas, jitter pequeno por material; não sortear peças estruturais de forma independente. Tentativas limitadas (16 como ponto inicial), erro se não houver combinação válida, sem loops infinitos. Testar mesma seed+receita+versão+LOD e independência de sub-seeds; materiais não mudam topologia estrutural, LOD não re-sorteia identidade.

## Aparência, LOD e performance

As dimensões de aparência são estritamente ortogonais em Receita V2: **Estilo de Design** (`neutral` + 34 estilos canônicos no catálogo — `neutral`, `atompunk` e `steampunk` implementados; 32 planejados), **Estilo Artístico / Representação** (`realistic-pbr`, `stylized-hq`, `cartoon-cozy`, `retro-ps1` implementados; `realistic-low-poly`, `hand-painted`, `toon-fantasy` planejados; sem estilos proibidos `voxel`/`faceted`) e **Estado de Conservação** (`factory-new`, `used`, `worn`, `corroded` implementados; 6 planejados). Qualquer design implementado combina livremente com qualquer representação e conservação implementados (ex.: `atompunk × retro-ps1 × worn`), com precedência explícita `default < parâmetro do usuário < conservação < materialOverrides`. Metalness/roughness coerentes, mapas em espaço correto; madeira segue direção da peça; desgaste em quinas e contatos. Vidro e emissivos com fallback para formatos limitados. Sem marcas e imagens sem licença.

| Classe | LOD0 triângulos | LOD1 | LOD2 | Draw calls LOD0 |
|---|---:|---:|---:|---:|
| simples | 2.000 | 1.000 | 300 | 8 |
| médio | 12.000 | 5.000 | 1.500 | 20 |
| complexo | 50.000 | 20.000 | 5.000 | 40 |

Orçamentos iniciais, não medições: ajustar por família com benchmark e justificativa. LOD0 mantém silhueta e detalhes, LOD1 remove ferragens/dobras menores, LOD2 bake/reduz repetição; sockets, pivô, identidade e bounds funcionais preservados. Instancing de peças idênticas; juntar por material somente quando não destruir semântica/pivôs. Cache de material/mesh por chave de parâmetros efetivos; recursos com ownership e dispose. Medir mediana/p95 geração, export, triângulos, draw calls, memória em equipamento identificado; meta inicial p95 de 100 ms para props simples e 300 ms para médias, reavaliar após baseline. Debounce de reconstrução; preview não altera receita.

## API e exportação

Comandos planejados: catalog.list, family.describe, preset.apply, recipe.validate, recipe.patch, recipe.randomize, asset.generate, asset.inspect, asset.raycast, asset.snap, asset.setPose, asset.export. Inputs/resultados tipados, diagnósticos com code, severity, path, message, métricas; não executar shell arbitrário. UI, bridge e MCP usam os mesmos handlers. Headless sem WebGL para gerar/inspecionar/serializar; adaptador de exportação de texturas não depende de screenshot.

GLB mantém escala, materiais, hierarquia e pivôs, extras quando suportado; validar reimport; OBJ estático sem hierarquia ou animação (MTL quando aplicável, documentar perda); JSON receita versionada; HTML apresentação autônoma com escape de texto e recursos incorporados. Não prometer equivalência material em todos formatos. Licença de texturas e autoria registradas.

## Gate de família

Defaults, limites, combinações inválidas, cinco seeds fixas (alpha, beta, gamma, delta, epsilon), locks e sub-seeds, partes e sockets únicos, posições finitas, índices dentro de faixa, normais, UV, faces degeneradas, winding, apoios, colisões, movimento e LOD. Validar quatro vistas (frente, lado, costas, três quartos), export/import por formato, comandos de sucesso/erro, orçamento e acessibilidade. Miniatura real do gerador, não imagem de referência. Testar explicitamente as invariantes da ficha. Sem alegação de física estrutural ou conformidade regulatória.
