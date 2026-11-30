# Workspace do editor

O foco é editar um objeto ou kit local. O PolyCraft e o FloraGen orientam HUD, viewport dominante, categorias e drawer. O PropCraft prioriza troca de módulos, sockets e inspeção de asset. A UI apresenta a revisão da sessão e envia comandos sem duplicar regras de geração. [Auditoria](../research/PROJECT_AUDIT.md) · [Comandos](../systems/AGENT_API.md)

```text
desktop / tablet largo
+ marca · categoria · prop                    exportar · ajuda +
| biblioteca       | viewport + HUD           | inspetor       |
| busca e cartões  | cena e seleção            | grupos e erros |
|                  | câmera e overlays         |                |
+ seed · sortear · travas              undo · redo · status   +

mobile
+ categoria · prop           exportar +
| viewport · câmera · overlays        |
+ catálogo · editar · sortear · undo  +
  catálogo e inspetor abrem uma gaveta por vez
```

Em desktop a biblioteca ocupa painel recolhível e o inspetor lateral. Em tablet, recolha biblioteca ao editar e preserve acesso ao manipular toque. Em mobile, troque a lateral por drawer com título, rolagem própria e fechamento previsível. A viewport de 320 px precisa preservar controles essenciais e não ter overflow horizontal. O drawer não disputa gesto da câmera quando em foco.

| Fluxo | Interação | Estado observável |
|---|---|---|
| Abrir família | Categoria → miniatura real → preset | Última revisão válida aparece até candidato estar pronto |
| Ajustar | Editar valor → validar → confirmar | Erro ligado ao campo, modelo anterior visível |
| Sortear | Seed e grupos → travas → confirmar | Mudanças e rejeições explicáveis, undo em uma transação |
| Montar | Selecionar módulo e socket → prévia → aceitar | Compatibilidade e volume de reserva antes do commit |
| Inspecionar | Alternar métricas, pivôs e colisões | Diagnóstico vincula partes e foco |
| Exportar | Escolher formato → ler perdas → salvar | Progresso, cancelamento e artefato da revisão selecionada |

Miniaturas renderizadas com receita e câmera versionadas. Use cache por revisão/preset/estilo. Placeholder informa geração ou indisponibilidade em vez de imagem de referência se passar por resultado. Presets e materiais aparecem por capacidade, com diagnóstico quando indisponíveis. Histórico registra mudanças efetivas. Aba e valor de controle do usuário não somem diante de reconstrução falha.
