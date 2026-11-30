# Presets versionados

Presets representam valores declarativos. Família e versão do gerador definem a compatibilidade e as restrições. Um preset de estilo escolhe o perfil artístico, enquanto presets temáticos coordenam módulos, paleta e acabamentos por família. Presets de material preenchem slots. Presets de complexidade reduzem detalhes opcionais dentro da identidade. Presets de LOD fixam uma seleção de representação.

```ts
interface PresetDefinition {
  readonly id: string
  readonly version: number
  readonly generatorId: string
  readonly generatorVersion: number
  readonly kind: 'family' | 'art' | 'theme' | 'material' | 'complexity' | 'lod'
  readonly baseId?: string
  readonly override: RecipePatch
}
type RecipePatch = Partial<Pick<AssetRecipe, 'seed' | 'style' | 'lod'
  | 'parameters' | 'materialOverrides'>>
```

Ordem: defaults do gerador → base declarada → override do preset → overrides explícitos. Merge de mapas usa chave. Propriedades escalares são substituídas inteiras. Permita uma base direta, com a versão fixada pelo catálogo da família, e rejeite ciclos. Resolva no momento de aplicar. Para reabrir, use valores efetivos da receita sem precisar da versão atual de um preset. Aplicação respeita travas da sessão e produz aviso ou erro se valores pedidos conflitam. Uma migração modifica a receita, não o significado silencioso de um preset publicado.

O preset Jantar aplica retângulo, quatro pés e material de madeira. Café aplica disco, pedestal e dimensões coerentes. Escritório usa base trestle e laminado. Esses dados são propriedade da [ficha da mesa](../props/specs/table.md). Aceite: expandir cada preset de L3 até obter validação limpa e identificar override rejeitado por caminho.
