# Diagnósticos estruturados

```ts
interface Diagnostic {
  readonly code: string
  readonly severity: 'error' | 'warning' | 'info'
  readonly path: readonly (string | number)[]
  readonly message: string
  readonly subjectIds?: readonly string[]
}
type Result<Value> =
  | { readonly ok: true; readonly value: Value; readonly diagnostics: readonly Diagnostic[] }
  | { readonly ok: false; readonly diagnostics: readonly Diagnostic[] }
```

UI pode traduzir por código e parâmetros locais. Testes verificam código, caminho e IDs em vez de texto. O caminho aponta para campo ou elemento. `['parameters','topThicknessMeters']` permite focar o controle correto. Erro implica falha e candidato descartado. Aviso permite resultado com perda declarada, como transparência no OBJ. Ordene por caminho, código e IDs para obter regressões estáveis. Limite contagem e agregue itens repetidos com um diagnóstico de truncamento.

| Código | Evidência |
|---|---|
| `schema.invalid`, `recipe.incompatible` | Estrutura inválida ou versões sem handler |
| `geometry.degenerate`, `geometry.self-intersection` | Face abaixo da tolerância ou regiões cruzadas |
| `assembly.incompatible`, `assembly.collision` | Par de sockets reprovado ou partes sobrepostas fora do contato |
| `motion.clearance` | Pose ou trecho intermediário bloqueado |
| `randomization.unsatisfiable` | Travas e domínio não produziram candidato válido |
| `export.loss`, `export.unsupported` | Perda declarada ou capacidade obrigatória indisponível |
| `command.unknown`, `command.conflict`, `command.cancelled`, `command.capability-required`, `limits.exceeded` | Despacho, revisão, cancelamento, capacidade ou orçamento |
