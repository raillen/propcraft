# ADR 0003 | Comandos compartilhados entre UI e agentes

Estado: aceito para a fundação documental em 30/11/2026. Implementação pendente.

## Contexto e alternativas

Uma UI autoritativa exige automação por clique. Uma segunda API separada tende a duplicar validação e efeitos de estado.

## Decisão

Registro tipado único com gateways de apresentação, HTTP/SSE, stdio e headless.

## Consequências e riscos

Sucesso e falha ficam verificáveis em modo headless. Schemas e escopo de sessão exigem trabalho mesmo no primeiro controle.

## Reversão

Troque adaptadores atrás de dispatcher, teste paridade e use versão/alias temporário se precisar renomear comando público.

## Referência

[API](../systems/AGENT_API.md) · [Auditoria](../research/PROJECT_AUDIT.md)
