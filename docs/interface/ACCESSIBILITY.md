# Acessibilidade e interação

Meta WCAG 2.2 AA. Numere steps de teste pelo fluxo real de abrir família, alterar tamanho, rejeitar combinação e exportar. Use elementos nativos para ação, rótulos, unidades e mensagens. Erro do campo tem `aria-describedby` e `aria-invalid`. Um status em região live anuncia resultado de commit. Agrupe alterações rápidas para evitar leitura a cada pixel.

A navegação por Tab alcança catálogo, viewport, controles e exportador em ordem visual. Drawer modal prende o foco, fecha com Escape e devolve foco ao acionador. Elementos sob drawer ficam inertes. Navegue abas com setas conforme semântica adotada. Controles da cena têm alternativa por botões ou teclado e inspeção com texto. Usuário não depende de cor para ler colisão, foco ou seleção de socket.

| Prova | Aceite |
|---|---|
| Teclado e leitor de tela | Editar e exportar com nomes claros, rótulos/erro anunciados e retorno de foco |
| Zoom de texto a 200% e largura 320 px | Sem perda de operabilidade ou scroll horizontal no workspace |
| Tablet e mobile | Pan/zoom sem fechar drawer ou disparar ação vizinha |
| Contraste | 4,5:1 para texto normal, 3:1 para texto grande e controles aplicáveis |
| Movimento reduzido | Drawer e mudança de câmera sem animação necessária |
| WebGL perdido | Mesma receita, status legível e operação headless disponível |

Automação de DOM cobre nomes, estado e fluxo. Revisão humana cobre ordem percebida, foco visível, gesto e feedback. [Estratégia de testes](../quality/TESTING.md)
