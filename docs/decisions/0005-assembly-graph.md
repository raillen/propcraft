# ADR 0005 | Grafo modular e interfaces estáveis

Estado: aceito para a fundação documental em 30/11/2026. Implementação pendente.

## Contexto e alternativas

Cada gerador poderia montar transforms locais com regras próprias. Isso compromete troca de base, inspeção e kits. Um solver geral seria caro cedo.

## Decisão

Use grafo de partes, frames de conectores e apoios. Introduza ligação e colisão conforme necessidade.

## Consequências e riscos

Módulos substituíveis e poses rastreáveis. IDs e tolerâncias viram contrato e precisam de teste.

## Reversão

Troque resolvedor atrás do mesmo contrato e compare fixtures. Qualquer alteração de ID público exige mapeamento versionado.

## Referência

[Montagem](../systems/MODULAR_SYSTEM.md) · [Auditoria](../research/PROJECT_AUDIT.md)
