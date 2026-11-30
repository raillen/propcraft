---
name: deterministic-randomization
description: Definir PRNG versionado, distribuição, sub-seeds, restrições e travas.
---

# deterministic-randomization

Leia a [fonte proprietária](../../../docs/systems/RANDOMIZATION.md) e a ficha ou contrato aplicável.

1. Escolha seed e domínio por componente, mantendo ordem semântica.
2. Trave valores e resolva dependências antes de sortear candidaturas limitadas.
3. Compare vetores, trava impossível, independência de aparência e LOD.

## Exemplo PropCraft

Sortear o acabamento da mesa não muda o posicionamento dos pés.

Registre comandos, resultados e lacunas na revisão.
