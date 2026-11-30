---
name: clean-code
description: Revisar nomes, coesão e dependências antes de adicionar ou refatorar TypeScript.
---

# clean-code

Leia a [fonte proprietária](../../../docs/CLEAN_CODE.md) e a ficha ou contrato aplicável.

1. Mapeie entrada, resultado e efeito observável. Nomeie em inglês com unidade quando houver número de domínio.
2. Separe validação, cálculo e efeitos. Extraia abstrações que representem uma responsabilidade real.
3. Revise limites como gatilhos. Prove que o chamador recebe o mesmo resultado quando a tarefa for interna.

## Exemplo PropCraft

Uma função que valida recipe e modifica DOM precisa de duas bordas. Preserve a validação original com fixture.

Registre comandos, resultados e lacunas na revisão.
