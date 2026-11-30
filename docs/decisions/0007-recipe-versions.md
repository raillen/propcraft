# ADR 0007 | Versões independentes de receita, gerador e PRNG

Estado: aceito para a fundação documental em 30/11/2026. Implementação pendente.

## Contexto e alternativas

Uma versão única não diz se mudou forma, interpretação ou sequência aleatória. Migração silenciosa ameaça o asset já publicado.

## Decisão

Despacho por versões e migradores explícitos e puros. Persistir parâmetros efetivos e distinguir projeto de receita.

## Consequências e riscos

Reprodução verificável e evolução localizada. Manter handlers e fixtures antigas tem custo crescente.

## Reversão

Ofereça exportação legada ou diagnóstico antes de remover suporte. Preserve arquivo importado e última sessão válida.

## Referência

[Versionamento](../systems/RECIPE_VERSIONING.md) · [Auditoria](../research/PROJECT_AUDIT.md)
