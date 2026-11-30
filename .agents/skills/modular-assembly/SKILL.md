---
name: modular-assembly
description: Projetar sockets, encaixes, hierarquias, poses, colisões e substituição de partes.
---

# modular-assembly

Leia a [fonte proprietária](../../../docs/systems/MODULAR_SYSTEM.md) e a ficha ou contrato aplicável.

1. Defina IDs, pai, papéis, frames, polaridade, tolerância e folga.
2. Valide compatibilidade antes de compor transforms. Proteja o grafo antigo enquanto monta o candidato.
3. Teste ciclo, interseção e troca com falha. Inspecione apoios e envelope em todos os LODs.

## Exemplo PropCraft

Substituir base da mesa move o módulo compatível e preserva o socket inferior do tampo.

Registre comandos, resultados e lacunas na revisão.
