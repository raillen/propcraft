# Schema declarativo de parâmetros

A família possui o schema e as restrições de domínio. UI e catálogo usam sua projeção de apresentação. Agentes recebem schema executável, inclusive opções disponíveis por revisão. Dados das bordas são `unknown` até validar.

```ts
type ParameterKind = 'integer' | 'decimal' | 'boolean' | 'enum' | 'color'
  | 'vector' | 'range' | 'text' | 'material' | 'module'
type Condition = Readonly<{ key: string; equals: ParamValue }>
interface ParameterSpec {
  readonly id: string
  readonly label: string
  readonly description: string
  readonly groupId: string
  readonly kind: ParameterKind
  readonly unit: 'm' | 'deg' | 'ratio' | 'count' | 'in' | 'none'
  readonly defaultValue?: ParamValue
  readonly limits?: readonly [number, number]
  readonly slider?: Readonly<{ min: number; max: number; step: number }>
  readonly choices?: readonly string[]
  readonly maxLength?: number
  readonly dependsOn: readonly string[]
  readonly visibleWhen?: Condition
  readonly enabledWhen?: Condition
  readonly mode: 'editable' | 'derived' | 'read-only'
  readonly randomPolicy: 'fixed' | 'uniform' | 'triangular' | 'weighted' | 'discrete'
  readonly affects: readonly ('geometry' | 'material' | 'pose')[]
  readonly constraintIds: readonly string[]
}
interface ParameterGroup {
  readonly id: string
  readonly label: string
}
```

Na implementação, estreite cada `kind` a uma união discriminada com metadados obrigatórios. Vetor é tripla finita. Intervalo é par ordenado. Cor canônica é hex RGB. Texto exige limite e normalização própria da ficha. IDs de módulo/material provêm do catálogo aplicável. Campos derivados e somente leitura não recebem patch. Campos inativos podem preservar valor na receita sem efeito sobre resultado desde que continuem estruturalmente válidos.

O slider define faixa de interação e passo. `limits` limita o valor persistido. Invariantes geométricas limitam combinações. Exemplo: tampo de 0,035 m admite bevel até 0,0175 m por espessura antes da restrição de folga, embora o slider geral vá a 0,02 m. Campos incompatíveis retornam diagnóstico com IDs das restrições. Valide tipo, limites, dependências acíclicas, defaults e candidato semântico. Registre as fórmulas em L3 e projete os controles no [inspetor](../interface/INSPECTOR.md).

Teste campo desconhecido, número não finito, passo decimal, hidden→active, atualização de dois campos dependentes na mesma transação e default válido. Um diâmetro anunciado em polegadas, como monitor, converte uma única vez antes de medir o mesh.
