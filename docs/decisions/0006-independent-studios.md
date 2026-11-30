# ADR 0006 | Estúdios com runtime independente

Estado: aceito para a fundação documental em 30/11/2026. Implementação pendente.

## Contexto e alternativas

Monorepo ou core comum antecipado acoplariam ciclos de entrega. Interoperabilidade sem convenção perde escala e sockets.

## Decisão

GLB mais envelope versionado. Cada estúdio retém aplicação, receita e licença.

## Consequências e riscos

Publicação independente e adapter inspecionável. Parte da validação é repetida na fronteira, com risco de drift.

## Reversão

Mantenha adaptadores antigos enquanto a revisão de contrato estiver publicada. Avalie biblioteca depois de fixtures de pelo menos dois estúdios.

## Referência

[Interoperabilidade](../systems/INTEROPERABILITY.md) · [Auditoria](../research/PROJECT_AUDIT.md)
