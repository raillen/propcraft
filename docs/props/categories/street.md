# L2 | Rua e mobiliário urbano

[Índice](../README.md) · [Fundação](../FOUNDATION.md) · [Specs](../specs/README.md)

20 famílias planejadas. IDs canônicos category.family; presets não são geradores independentes. Aplicar unidades, contratos, PRNG, LOD, materiais, validação e exportação da fundação. Cada linha é uma ficha de backlog; P0–P3 indica prioridade, não entrega. Limites e defaults serão detalhados em L3 antes da implementação. Nenhuma prop representa engenharia funcional ou conformidade regulatória.

| ID | Família | Prioridade | Variantes / características | Módulos e geometria | Opções | Aleatoriedade condicionada | Aceite específico |
|---|---|---|---|---|---|---|---|
| `street.park-bench` | Banco de praça | P0 | ripas, metal, concreto | pés, travessas, assento, encosto | largura, altura, ripas, braços | ripas por área útil | apoios no chão |
| `street.street-bin` | Lixeira urbana | P0 | poste, seletiva, contêiner | corpo, tampa, saco, suporte | volume, abertura, tampa, cor | tipo define suporte | cavidade e tampa livres |
| `street.street-light` | Poste de iluminação | P0 | clássico, LED, duplo | base, haste, braço, cabeçote | altura, alcance, braços, perfil | taper e braços por variante | base plana; cabeçote conectado |
| `street.traffic-sign` | Placa de trânsito | P1 | redonda, triangular, retangular | contorno, painel, poste, decal | forma, altura, símbolo | símbolo genérico por forma | face legível; fixação |
| `street.traffic-light` | Semáforo | P1 | veicular, pedestre | poste, braço, carcaça, lentes | aspectos, altura, estado | disposição por variante | lentes orientadas |
| `street.bollard` | Balizador | P1 | fixo, iluminado | base, corpo, faixa | altura, raio, seção | faixas em altura relativa | base plana |
| `street.hydrant` | Hidrante | P1 | clássico, moderno | perfil radial, bocais, tampa | altura, raio, bocais | ângulos discretos | bocais conectados |
| `street.mailbox` | Caixa de correio | P1 | residencial, pública | casco, fenda, porta | altura, formato, suporte | suporte por tipo | fenda e pivô válidos |
| `street.bike-rack` | Bicicletário | P1 | U, espiral, grade | tubos, bases, módulos | altura, espaçamento, quantidade | repetir na extensão útil | reserva para bicicleta |
| `street.bus-stop` | Abrigo de ônibus | P3 | vidro, rural, modular | pilares, teto, banco | vãos, profundidade, painéis | preservar acesso | sem pilar no assento |
| `street.road-barrier` | Barreira viária | P1 | concreto, plástico, grade | perfil, pés, conectores | comprimento, altura, cor | alternância de módulos | snap sem degrau |
| `street.traffic-cone` | Cone de trânsito | P1 | baixo, alto | base, cone oco, faixas | altura, raio, faixas | faixas proporcionais | base plana |
| `street.street-bollard-chain` | Corrente de praça | P2 | postes, corda, corrente | postes, elos, cabo | vão, flecha, altura | flecha limitada pelo chão | extremidades conectadas |
| `street.parking-meter` | Parquímetro | P2 | individual, totem | poste, gabinete, painel | altura, tela, botões | proporção por tipo | base e face coerentes |
| `street.street-planter` | Jardineira urbana | P1 | circular, retangular | recipiente, borda, suporte | largura, altura, espessura | perfil por material | socket FloraGen |
| `street.fountain` | Fonte ornamental | P2 | bacia, cascata | bacias, coluna, água estática | raio, níveis, altura | níveis decrescentes | água contida |
| `street.public-clock` | Relógio de rua | P2 | poste, parede | mostrador, aro, ponteiros | diâmetro, altura, hora visual | ângulos consistentes | face visível |
| `street.street-kiosk` | Quiosque | P3 | jornal, comida, informação | painéis, balcão, cobertura | largura, vãos, toldo | layout reserva entrada | objeto autônomo |
| `street.manhole` | Tampa de bueiro | P1 | redonda, quadrada, grelha | aro, tampa, relevo | diâmetro, espessura, padrão | padrão por preset | sem z-fighting |
| `street.street-cabinet` | Caixa técnica urbana | P2 | energia visual, telecom | carcaça, porta, grelha | altura, largura, pose | grelha na área útil | porta livre |
