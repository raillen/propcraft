# Estratégia de testes

| Camada | Prova e falha detectável |
|---|---|
| Unitária | Vetores, curves, passos, seleção, hash, triangulação e mudança de unidade |
| Propriedades | Muitas seeds e domínios: fixtures reproduzíveis, shrink por parâmetro, sem perder seed original |
| Arquitetura | Resolver aliases e imports estáticos/dinâmicos; grafo de SCC e arestas proibidas no [mapa](../ARCHITECTURE.md) |
| Contratos e catálogo | IDs únicos, presets/defaults válidos, funções registradas e dependências acíclicas |
| Geometria | Finitude, índices, winding, normal, UV, área, bounds, pivô, IDs e classificação de superfície |
| Modular e pose | Hierarquia, compatibilidade, encaixes, suposições de contato, trajetória e colisões |
| Material | Slots, espaço de cor, alpha, textura, visual e fallback |
| Export/import/migração | Round-trip por formato, origem da revisão, fixtures legadas e perda declarada |
| Sessão e comandos | Resultado positivo/negativo por ID, alias, autenticação local, versão e revisão |
| UI e acessibilidade | Preview cancelado, foco, teclado, touch, drawer, erro inline e loading |
| Browser WebGL | Carregar, trocar módulo, alterar parâmetro, observar alteração e exportar. Sessão gráfica isolada |
| Performance | Mediana/p95 e budgets com hardware/versões. Candidato lento e memória pós-descarte |

## Invariantes geométricas

1. Tripla de posição e normal tem valores finitos. Índices são inteiros válidos e não repetem vértice na face. Normal unitária dentro do epsilon e consistente com orientação da face. UV finita no domínio declarado, incluindo repetição permitida.
2. Área positiva. Para malha sólida, após unir vértices coincidentes em costuras dentro da tolerância, cada aresta tem duas incidências opostas. Para superfície aberta, bordas esperadas são declaradas e testadas. Ausência de auto-interseção imprópria se prova com broad phase e precisão apropriada à topologia.
3. Bounds incluem vértices transformados e batem com medidas derivadas. Pivô e supports casam com plano e envelope funcional. Colisões fora de pares/regiões declarados são erro. Frames de socket unitários e sem espelhamento. Grafo sem ciclos, instâncias rastreáveis.

## Matriz por família

Default, todos os presets, mínimo/máximo por parâmetro em combinações válidas, pares de extremos que devem falhar, `alpha/beta/gamma/delta/epsilon`, amostragem ampla para propriedades críticas, locks de campo/grupo, LOD0–2, pose neutra/limites/trecho, exportação e comandos. Descreva invariantes mantendo o smoke rápido. Fixe receitas e hash ou tolerância para reprodução. Não conte comparação de screenshots como teste de contratos geométricos.

Revisão artística em vistas frontal, lateral, traseira e três quartos, superior e inferior quando relevantes. Compare escala, proporção, contatos, leitura de materiais, textura em UV e miniatura. Registre aprovação humana e versões. Uma aprovação visual não substitui testes de suporte, colisões ou exportação.
