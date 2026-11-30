# ADR 0001 | Documentação híbrida em três níveis

Estado: aceito para a fundação documental em 30/11/2026. Implementação pendente.

## Contexto e alternativas

Uma ficha completa por família ampliaria manutenção de centenas de documentos. Um catálogo único esconde contratos e não suporta implementação por corte.

## Decisão

Usar L1 para regras compartilhadas, L2 para catálogo e L3 quando a família entrar em foco. Manter estado no roadmap.

## Consequências e riscos

O agente encontra regras sem repetir schemas. Mudança transversal depende de manter links e classificar onde a decisão pertence.

## Reversão

Se um assunto crescer demais, extraia documento proprietário com ponte no caminho original. Preserve IDs de links.

## Referência

[Mapa documental](../README.md) · [Auditoria](../research/PROJECT_AUDIT.md)
