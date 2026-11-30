# Design system proposto

Tokens semânticos separam superfícies, texto, borda, foco, seleção, aviso e erro. Cores propostas no tema claro: fundo do painel #f8f9fc, texto #151b2a, foco #2456c6 e erro #a52330. Em tema escuro proponha #171d29, #f4f6fc, #8aaeff e #ff9ca4. Verifique contrastes em estado normal, hover, seleção, disabled informativo e overlay sobre cena. Bordas e ícones não carregam significado sozinhos.

Grid de espaçamento de 4 px. Use intervalos 4, 8, 12, 16 e 24 px. Texto base de 14–16 px com altura de linha de 1,45 em listas. Rótulos mantêm unidade próxima. Uso de mono limitado a valores e IDs. Controle denso mantém área de interação suficiente. Para toque use alvo de 44 px como meta para ações primárias.

| Componente | Estados obrigatórios |
|---|---|
| Botão de comando | Default, foco, pressionado para toggle, ocupado, indisponível com motivo |
| Campo numérico | Pristine, editando, inválido, derivado, locked |
| Cartão de prop | Placeholder, pronto, selecionado, falha com reintento |
| Drawer | Aberto, fechado e retorno de foco |
| Diagnóstico | Info, aviso, erro com parte/campo vinculável |
| Barra de revisão | Atual, pendente, confirmada, cancelada |

Use ícone, texto visível suficiente e nome acessível. Trunque título só com forma de ler por completo. Protótipos de contraste e foco entram na [validação](ACCESSIBILITY.md). Evite efeitos de cenário em elementos de interface.
