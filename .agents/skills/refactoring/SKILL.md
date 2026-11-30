---
name: refactoring
description: Refatorar primitivas e serviços preservando resultados aceitos e fronteiras.
---

# refactoring

Leia a [fonte proprietária](../../../docs/CLEAN_CODE.md) e a ficha ou contrato aplicável.

1. Capture fixture de contrato para geração, inspeção ou exportação afetada.
2. Faça uma extração coerente por vez e mantenha a escala da responsabilidade.
3. Compare IDs, transforms e dados efetivos. Mantenha ADR e migration apenas se contrato mudou.

## Exemplo PropCraft

Centralizar uma função de raio preserva os mesmos limites verificados no poste e na garrafa.

Registre comandos, resultados e lacunas na revisão.
