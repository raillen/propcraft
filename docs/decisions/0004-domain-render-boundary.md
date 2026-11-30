# ADR 0004 | Domínio separado de renderização

Estado: aceito para a fundação documental em 30/11/2026. Implementação pendente.

## Contexto e alternativas

Three.js no núcleo simplificaria a primeira malha, mas liga testes e exportação a recursos de render e suas versões.

## Decisão

Buffers e contratos próprios no domínio. Conversão Three.js em adaptador de borda.

## Consequências e riscos

Geração headless e teste de invariantes mais simples. Custo de adaptação precisa ser medido e ownership explícito.

## Reversão

Se conversão dominar tempo, revise representação e ownership original antes de autorizar dependência. Teste equivalência de buffers e preserve contrato.

## Referência

[Arquitetura](../ARCHITECTURE.md) · [Auditoria](../research/PROJECT_AUDIT.md)
