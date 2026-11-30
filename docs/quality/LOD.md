# Níveis de detalhe

LOD0 é a representação de referência. LOD1 reduz segmentos, microchanfros e ferragens secundárias ou os transfere para mapas. LOD2 simplifica silhueta secundária, agrupa materiais compatíveis e substitui detalhes por bake. Todos preservam escala, pivô, pose, contatos, apoios, slots funcionais, conectores e relações semânticas. Uma parte decorativa ausente pode permanecer com metadados de representação omitida.

Use a mesma receita alterando somente `lod`. IDs e sub-seeds de componentes independem da contagem de vértices. A seleção de câmera no futuro pode escolher LOD por erro projetado com histerese, mantendo o controle explícito para exportação. A opção de qualidade da viewport não muda a seed nem as dimensões na receita. A [tabela de orçamento](PERFORMANCE.md) define metas e janelas de medição.

Compare silhueta em vistas fixas na distância alvo. Defina tolerância por ficha para desvio de volume e projeção. Uma tolerância métrica não se aplica a todas as famílias. Portas mantêm seus pivôs e reservas. Garrafa mantém boca e base. Mesa preserva tabletop e quatro áreas de apoio mesmo com bisel simplificado. Verifique bounds funcionais e sockets por ID e transformação, além de orçamento e perdas de material.
