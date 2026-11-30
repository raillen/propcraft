# Registro de comandos e adaptadores

Proposta. Cada ação pública tem ID, schema de entrada e saída executável, handler registrado, limites e testes positivos e negativos. O core define interfaces e registro injetável. Handlers em agent coordenam famílias, sessão e exportação. UI e adaptadores chamam o mesmo dispatcher. A composição fornece dependências e escopo da sessão. Consultas headless trabalham com buffers, volumes e diagnósticos, sem viewport.

```ts
interface CommandContext {
  readonly sessionId: string
  readonly signal: AbortSignal
  readonly expectedRevision?: number
}
interface Schema<Value> {
  parse(input: unknown): Result<Value>
  describe(): Readonly<Record<string, unknown>>
}
interface CommandSpec<Input, Output> {
  readonly id: string
  readonly input: Schema<Input>
  readonly output: Schema<Output>
  execute(input: Input, context: CommandContext): Promise<Result<Output>>
}
```

API versionada independente das receitas. Envelope leva versão, ID de requisição, resultado ou diagnóstico e revisão de sessão quando aplicável. Agentes descobrem comandos e schemas reais, sem depender de texto de documentação. Resultados grandes usam handles opacos escopados à sessão com limite de vida. Assets são snapshots imutáveis. Nos exemplos, A é um handle de asset, R uma receita válida, P o ID de preset e T a família `furniture.table`. `ref` aponta para asset ou revisão publicada. Uma coluna de falha define o teste negativo mínimo por comando, além do caso de sucesso indicado.

| Comando | Input e exemplo | Saída | Falha mínima e validação |
|---|---|---|---|
| `catalog.list` | `{category?}`, exemplo `{category:"furniture"}` | lista ordenada de famílias | categoria desconhecida |
| `family.describe` | `{familyId:T}` | schema, módulos e capacidades | ID ausente do catálogo |
| `preset.list` | `{familyId:T, kind?}` | presets compatíveis | família ou kind inválido |
| `preset.apply` | `{recipe:R, presetId:P, locks?}` | receita efetiva | versão incompatível ou trava conflitante |
| `recipe.create` | `{familyId:T, seed:"alpha"}` | receita default | seed vazia ou família inválida |
| `recipe.validate` | `{document:R}` | receita normalizada e diagnósticos | limite ou combinação inválida |
| `recipe.patch` | `{recipe:R, patch:{lod:1}, locks?, commit?}` | receita candidata ou estado publicado | propriedade somente leitura, revisão vencida |
| `recipe.randomize` | `{recipe:R, seed:"beta", groups:["structure"], locks?, commit?}` | receita e relatório de alterações | grupos desconhecidos ou restrição impossível |
| `recipe.import` | `{json, migrate?, commit?}` | receita, trajetória de migração | tamanho, parse ou versão inválida |
| `recipe.export` | `{recipe:R}` | bytes JSON canônicos | receita inválida |
| `asset.generate` | `{recipe:R, commit?}` | handle e metadados | orçamento ou geometria inválida |
| `asset.inspect` | `{ref:A, include?}` | resumo com seções selecionadas | handle vencido ou escopo alheio |
| `asset.getBounds` | `{ref:A, partId?}` | AABB em espaço do asset | parte desconhecida |
| `asset.getParts` | `{ref:A, groupId?}` | subgrafo semântico | grupo desconhecido |
| `asset.getConnectors` | `{ref:A, partId?}` | conectores e frame de mundo | parte desconhecida |
| `asset.getSupportSurfaces` | `{ref:A, partId?}` | polígonos e normais | parte desconhecida |
| `asset.getMaterialSlots` | `{ref:A, partId?}` | IDs e escolhas efetivas | parte desconhecida |
| `asset.getMetrics` | `{ref:A}` | métricas headless | handle vencido |
| `asset.getDiagnostics` | `{ref:A, severity?}` | diagnósticos filtrados | severidade inválida |
| `asset.raycast` | `{ref:A, origin:[0,2,0], direction:[0,-1,0], maxDistanceMeters:3}` | acerto mais próximo ou null | direção zero, vetor inválido ou distância não positiva |
| `asset.snap` | `{ref:A, sourceConnectorId, targetRef?, targetConnectorId, commit?}` | proposta de transform e diagnósticos | mismatch de tags ou colisão |
| `asset.setPose` | `{ref:A, partId, pose:{value:20, unit:"deg"}, commit?}` | novo candidato, override persistível e envelope | unidade, intervalo ou trecho bloqueado |
| `asset.export` | `{ref:A, format:"glb"}` | artefato limitado ou handle | formato, perda intolerável ou budget |
| `session.getState` | `{}` | snapshot, revisão e flags de undo/redo | sessão não autorizada |
| `session.undo` | `{}` com revisão esperada | nova revisão com snapshot anterior | histórico vazio ou conflito |
| `session.redo` | `{}` com revisão esperada | nova revisão com snapshot posterior | histórico vazio ou conflito |

Consultas e transformações são repetíveis para inputs e snapshot iguais. Aplicar preset a uma receita já expandida produz os mesmos valores nas mesmas condições. Gerar pode renovar handle e exportar pode emitir evento, sem duplicar mutações. Só comandos com `commit:true` e undo/redo alteram a sessão. Exporte arquivos para o chamador, sem escrita em caminho arbitrário. Comandos de câmera, overlays e foco da vista pertencem ao registro de apresentação com schema e capacidade de viewport. A UI pode usá-los via mesmo dispatcher, e headless retorna `command.capability-required` quando uma operação pede capacidade de renderização.

## Sessão, limites e erros

Leia revisão → valide input → gere candidato → inspecione → confirme revisão esperada → publique snapshot e evento. Se houver conflito ou cancelamento, descarte candidato e mantenha snapshot anterior. Undo e redo operam sobre snapshots limitados, publicam nova revisão e preservam a opção de redo até um novo commit. Idempotência de mutações exige a mesma chave de requisição, sessão e payload. Repetição com payload diferente é conflito. Em lote, cliente fornece lista limitada em ordem explícita e recebe resultados por item. Cada item headless usa cancelamento e falha própria. Operações em lote não alteram sessão por padrão.

Metas iniciais: corpo JSON de 1 MiB, lote de até 16 itens, uma mutação ativa por sessão, até 32 snapshots limitados também por bytes e deadline de geração por classe. Aplique cotas de export e concorrência antes de alocar, limite lista de diagnósticos e libere handles ao finalizar a sessão. Teste pressão de fila, cache limitado, sessão concorrente, cancelamento antes do commit e descarte de eventos em cliente lento.

## Transportes

- Headless recebe dependências pelo composition root e retorna objetos puros e artefatos. Um smoke pode criar receita de mesa, gerar, medir, fazer raycast vertical e exportar.
- Bridge local usa bind explícito em loopback, token de sessão, rejeição de origins e hosts não autorizados, corpo limitado antes do parse e rate limit por sessão. `GET /commands`, `POST /command` e `GET /events` entregam schemas, despacho e SSE com revisão. Em overflow, encerre ou sinalize ressincronização. Estado de modelo e segredos não aparecem em logs.
- MCP stdio publica os mesmos schemas em tools/list e delega tools/call ao dispatcher. O processo mantém stdout só para o protocolo. Mensagens acima da cota falham antes do parse. Recursos são enums de conteúdo autorizado, sem acesso a shell, filesystem arbitrário ou URLs. Associe cancelamento a operações em curso.
- Smoke futuro deve verificar paridade de saída e diagnósticos nos três transportes, token inválido, payload acima do limite, origem não autorizada e tentativa de uso de comando não registrado. Nenhum adaptador reimplementa validação de domínio.
