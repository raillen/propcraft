---
name: lang-typescript
description: Definir tipos estritos e validar dados de receitas, comandos e formatos na fronteira.
---

# lang-typescript

Leia a [fonte proprietária](../../../docs/systems/PARAMETER_SCHEMA.md) e a ficha ou contrato aplicável.

1. Comece com unknown e valide tipo, finitude e chave de catálogo.
2. Use união discriminada quando a saída puder falhar. O resultado precisa identificar código e caminho.
3. Verifique acesso por índice, defaults e propriedades opcionais. Rode typecheck quando disponível.

## Exemplo PropCraft

Entrada de cor é string desconhecida até validar formato RGB e escolha aplicável ao slot.

Registre comandos, resultados e lacunas na revisão.
