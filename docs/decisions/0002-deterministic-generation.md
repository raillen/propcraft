# ADR 0002 | Geração determinística

Estado: aceito para a fundação documental em 30/11/2026. Implementação pendente.

## Contexto e alternativas

O resultado precisa ser reproduzível com a receita salva. Fluxo aleatório único fica sensível à ordem e torna detalhe cosmético capaz de mover a estrutura.

## Decisão

Chaves de sub-seed por componente e domínio, algoritmo e derivação versionados. Armazenar parâmetros efetivos.

## Consequências e riscos

Teste e reprodução ficam previsíveis. Uma mudança na estratégia de seed exige nova versão e fixture legada.

## Reversão

Selecione entre handlers por versão. Antes de lançar receita v1, revise vetores e migração planejada.

## Referência

[Randomização](../systems/RANDOMIZATION.md) · [Auditoria](../research/PROJECT_AUDIT.md)
