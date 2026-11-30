# Viewport e inspeção

A cena de renderização adapta o snapshot aprovado. Câmera orbita em torno de target derivado dos bounds, com enquadramento e presets frontal, lateral, traseiro, superior e três quartos. Preserve câmera entre patches da mesma família. Fundo, grade e luz são estado de apresentação. No primeiro corte compare uma luz de estúdio com luz neutra e plano de referência métrico.

Ações de orbit, pan, zoom, reset, grade e wireframe. Ferramentas de pivô, sockets, colisões e apoios usam dados headless. Seleção mostra ID, parte e diagnóstico. Modo explodido separa visualmente peças por offsets derivados do grafo sem alterar transform de export. Modo montagem aplica preview e commit a um candidato. Métricas distinguem headless e render. Seleção de LOD é explícita e preserva receita, transform e interface conforme contrato.

Pointer captura durante drag, libere em cancelamento, perda de foco ou troca de modo. Em toque, um dedo orbita e pinça aproxima. Com foco, setas orbitam, Shift+setas desloca, +/− aproxima e Home reenquadra. O controle explicita que a viewport está em foco. Atalhos da cena não interceptam entrada no inspetor. Na perda de contexto WebGL, informe estado e reconstrua a partir do último snapshot. Libere recursos antigos depois da troca e tente recuperar sem reabrir receita.
