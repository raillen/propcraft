---
name: testing-quality
description: Escolher testes de contrato, determinismo, UI e integração proporcionais à alteração.
---

# testing-quality

Leia a [fonte proprietária](../../../docs/quality/TESTING.md) e a ficha ou contrato aplicável.

1. Declare o defeito que cada fixture detecta. Comece pelo default e um caso de fronteira.
2. Fixe seeds e versões. Exercite entradas inválidas, regressões e o resultado observável.
3. Confirme contagens da suíte e registre falha, skip e não executado de modo distinto.

## Exemplo PropCraft

Um teste de encaixe lê frame e bounds do resultado. Um snapshot de screenshot não demonstra folga.

Registre comandos, resultados e lacunas na revisão.
