# Glossário

| Termo | Significado no PropCraft |
|---|---|
| Asset | Geometria, metadados e materiais resultantes de uma receita |
| Família / kit | Entrada de catálogo com propósito e silhueta. Kit compõe resultados que já existem |
| Gerador / motor | A família compõe um gerador. Motor fornece construção reutilizável, como extrudar painel |
| Receita / preset | Receita guarda valores efetivos e versões. Preset produz overrides iniciais |
| Parte / módulo | Parte é ocorrência no grafo. Módulo define interfaces e slots que podem ser reutilizados |
| Frame / pivô | Frame local define origem e orientação. Pivô é referência para posicionar, rotacionar ou exportar |
| Socket / apoio | Socket vincula peças por frame e compatibilidade. Apoio é região de contato utilizável |
| Folga / tolerância / epsilon | Espaço intencional, desvio aceitável de encaixe e limiar numérico, respectivamente |
| Bounds / AABB / OBB | Limites espaciais; AABB alinha à base de eixos e OBB acompanha orientação |
| Winding / costura UV | Ordem de vértices define lado da face. Costura descontinua coordenada de textura e pode duplicar vértice |
| LOD | Nível de detalhe da mesma identidade e interfaces funcionais |
| Bake | Transferência de detalhe ou aparência calculada para mapa ou malha de representação |
| Headless | Geração, inspeção e exportação que dispensam janela e GPU |
| Diagnóstico | Código, caminho e evidência de aviso ou erro |
| Snapshot | Estado aprovado de um asset ou sessão associado a uma revisão |
| Round-trip | Exportar e reimportar para verificar propriedades relevantes |
| Documentado / proposto | Conteúdo entregue como referência e hipótese de implementação, respectivamente |
| Experimental / validado | Prova de hipótese em andamento e resultado aprovado em teste explícito |
| Implementado / bloqueado / descontinuado | Comportamento disponível, dependência impede avanço ou capacidade entrou em retirada |

Veja [contrato de asset](systems/ASSET_CONTRACT.md) para obter os tipos e [roadmap](../ROADMAP.md) para o estado atual.
