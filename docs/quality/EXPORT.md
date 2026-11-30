# Exportação e round-trip

Proposta. O exportador consome snapshot headless imutável, materializa uma cópia quando o backend exigir mutação e libera recursos após terminar. A saída do registro é artefato limitado ou handle. Formatos descrevem capacidades diferentes. Diagnósticos indicam perdas.

| Aspecto | GLB | OBJ | JSON de receita | HTML interativo |
|---|---|---|---|---|
| Eixos, unidades, pivô | Y-up, metros e pivô nó raiz conforme contrato. Registrar conversão quando necessária | transfere vértices no espaço escolhido, sem unidade/pivô padrão portável | unidade e parâmetros canônicos, pivô derivado no gerador | mesmo enquadramento e GLB anexado |
| Geometria, normais e UV | posições, índices, normais, UV e tangentes onde pertinentes | posições/faces/normais/UV, transform aplicado | gerador e entrada efetiva, sem buffer | GLB inline e visualizador local |
| Materiais e texturas | PBR core, alpha e emissivo. Extensions só com gate de consumidor | MTL quando solicitado e empacotado, perdas de PBR, alpha e emissivo avançado | IDs e overrides, sem PNG de export | capacidades do GLB |
| Hierarquia e instância | nós e transforms; compartilhe mesh se compatível | grupos estáticos, sem hierarquia de transform portável; expandir instâncias com cota | relações derivadas de parâmetros e versões | cena restituída pelo loader |
| Pose e animação | pose como transform; animação só em fase com clipe e teste | pose assada e sem animação | valor de pose efetivo | viewer pode orientar câmera, clipe só se presente |
| Metadados | extras/sidecar versionado com perda informada | comentário ou sidecar, opcional | contrato integral de receita | metadados visíveis limitados |

GLB exporta core PBR. Reimporte com parser independente, compare contagens, buffers dentro da tolerância, transform mundial e bounds. Teste alpha modes, emissivo e texturas normalizadas. Teste achatar instância e pose em OBJ, valide índice, winding, grupos e MTL no pacote. JSON migra e regenera com as versões registradas. HTML abre offline em origem neutra sem servidor ou CDN, com viewer empacotado e dados tratados como dados, sem HTML de rótulo não confiável. Teste trama de UV, labels com caracteres especiais, zoom e reset e bloqueio de URL externa. Cada teste verifica artefato da revisão selecionada.

Alvos de interoperabilidade para futura matriz: Blender, Unity, Unreal Engine, Godot e Three.js. Para cada versão do consumidor registre formato, eixo, unidade, pivot, topologia, materiais, alpha e proveniência do resultado. Use régua de 1 m e frente +Z no fixture. Compatibilidade com cada combinação só é confirmada depois de importar e inspecionar. [Protocolo entre estúdios](../systems/INTEROPERABILITY.md)
