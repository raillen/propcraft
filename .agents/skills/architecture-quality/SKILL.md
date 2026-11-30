---
name: architecture-quality
description: Revisar imports e composição em contratos, registro de comandos, renderização e exportação.
---

# architecture-quality

Leia a [fonte proprietária](../../../docs/ARCHITECTURE.md) e a ficha ou contrato aplicável.

1. Liste imports da nova fatia e seu destino. Marque tipo, runtime ou efeito de transporte.
2. Desenhe caminho de volta a partir da dependência. Injete registro e adaptadores no ponto de composição.
3. Teste imports proibidos, inclusive alias, e rode o comando headless sem DOM.

## Exemplo PropCraft

Exportação pode adaptar MeshData com código puro. Importar a viewport adicionaria renderer e estado da sessão à exportação.

Registre comandos, resultados e lacunas na revisão.
