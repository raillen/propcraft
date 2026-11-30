# L2 | Mobiliário

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

18 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `furniture.table` | Mesa | P0 | jantar, café, escritório | tampo, pés, travessas | largura, profundidade, altura, perfil, espessura | base condicionada à forma; pés simétricos | tampo nivelado e pés no chão |
| `furniture.chair` | Cadeira | P0 | jantar, escritório, escolar | assento, encosto, base, braços | altura, inclinação, largura, base, braços | base compatível com assento | assento apoiado; encosto conectado |
| `furniture.shelf` | Estante | P0 | livros, industrial, loja | montantes, prateleiras, fundo | altura, largura, níveis, células | níveis limitados pela altura útil | nichos livres e suportes |
| `furniture.cabinet` | Armário | P0 | roupeiro, cozinha, arquivo | carcaça, divisórias, portas, gavetas | dimensões, folhas, curso, puxadores | divisão proporcional e folgas | portas e gavetas sem clipping |
| `furniture.stool` | Banqueta | P1 | bar, bancada, oficina | assento, pés ou pedestal, apoio | altura, diâmetro, base | apoio de pés proporcional à altura | estabilidade e contato |
| `furniture.sofa` | Sofá | P1 | dois lugares, modular, chaise | base, almofadas loft, braços, canto | lugares, profundidade, tecido | sub-seed por almofada; módulos compatíveis | junções sem frestas |
| `furniture.armchair` | Poltrona | P1 | club, concha, retrô | casco, almofada, base | inclinação, volume, braços | base por estilo e volume | encosto conectado |
| `furniture.bed` | Cama | P1 | solteiro, casal, beliche | armação, colchão, cabeceira, escada | tamanho, níveis, altura | colchão por tamanho de armação | colchão apoiado; acesso ao beliche |
| `furniture.dresser` | Cômoda | P1 | moderna, rústica | carcaça, gavetas, guias, pés | largura, níveis, puxador, curso | folgas e alturas correlatas | gavetas sem clipping |
| `furniture.nightstand` | Criado-mudo | P1 | nicho, gaveta, suspenso | painéis, gaveta, pés | altura, nichos, ferragens | variação por módulo | apoio ou socket de parede |
| `furniture.desk` | Escrivaninha | P1 | home office, gamer, escolar | tampo, pernas, calha, gaveteiro | dimensões, recorte, acessórios | preservar reserva de pernas | espaço inferior livre |
| `furniture.counter` | Balcão | P1 | recepção, bar, cozinha | bases, tampo, canto | comprimento, altura, módulos | larguras compõem extensão | tampo contínuo; snap lateral |
| `furniture.wardrobe-rack` | Arara | P1 | aberta, móvel, dupla | haste, montantes, base, rodas | largura, altura, barras | espaçar suportes pela extensão | haste sustentada |
| `furniture.folding-screen` | Biombo | P2 | madeira, tecido, papel | quadros, tecido, dobradiças | painéis, ângulos, padrão | ângulos limitados | pivôs comuns |
| `furniture.ottoman` | Pufe | P1 | redondo, cúbico, baú | loft, costura, base | raio, altura, enchimento | deformação suave | base plana |
| `furniture.display-case` | Vitrine | P2 | vidro, joalheria, museu | base, vidro, prateleiras | altura, níveis, abertura | espaço por conteúdo | vidro não cruza portas |
| `furniture.locker` | Escaninho | P2 | escola, academia | células, portas, venezianas | linhas, colunas, cor | variação por célula | volumes independentes |
| `furniture.recliner` | Cadeira reclinável | P3 | estofada, manual visual | assento, encosto, apoio, juntas | pose, ângulos, curso | pose dentro dos limites | reservas de movimento |
