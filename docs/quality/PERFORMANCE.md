# Performance e orçamento inicial

Metas propostas por asset para a primeira baseline. Não há benchmark do PropCraft. Valide em equipamento de referência com navegador, resolução, versões, viewport e contexto de hardware registrados.

| Classe | Triângulos LOD0/1/2 | Vértices LOD0 | Meshes/draw calls LOD0 | Materiais | Texturas e GPU estimada | Geração p95 |
|---|---:|---:|---:|---:|---|---:|
| Simples | 2.000 / 1.000 / 300 | 3.000 | 12 / 8 | 4 | 2 mapas × 512², 4 MiB | 100 ms |
| Média | 12.000 / 5.000 / 1.500 | 18.000 | 32 / 20 | 8 | 4 × 1024², 24 MiB | 300 ms |
| Complexa | 50.000 / 20.000 / 5.000 | 70.000 | 80 / 40 | 16 | 6 × 1024², 36 MiB | 700 ms |
| Composição | 120.000 / 60.000 / 20.000 | 160.000 | 180 / 100 | 32 | 12 × 1024², 72 MiB | 1.500 ms |

Reserve slots de submeshes e draws por material. Frustum culling, batching, instancing ou subpartes omitidas explicam casos de draw calls abaixo de meshes. Reporte instâncias e total visível efetivo. Memória estimada usa largura × altura × bytes por texel × fator de mips (~4/3) mais buffers e cópias transitórias. Meça separadamente. Export e carregamento comprimido registram bytes e tempo até uso, sem deduzir RAM a partir de tamanho do arquivo.

Faça baseline com cinco seeds fixas e três presets, 10 execuções de aquecimento e pelo menos 30 amostras por cenário. Guarde mediana, p95 e maior valor. Faça cold e warm separados. Marque parse, geração, inspeção, reconstrução, primeiro frame, export e download. Registre cache hit, retomada após cancelamento, memória antes/depois de ciclo de troca e pico durante export. Use como metas de laboratório: primeiro feedback ≤100 ms, mediana de frame ≤16,7 ms desktop e ≤33,3 ms mobile de referência, controle responde antes da conclusão assíncrona. Valide p95 de exportação separadamente e estabeleça teto por formato após baseline.

Reaproveite buffers por parâmetros efetivos e separe geometria, aparência e pose. Instancing exige identidade de mesh/material e metadados por ocorrência. Merge somente onde IDs, pivôs e motivos de inspeção sobrevivem. Worker entra após medir custo da transferência de buffers e bloquear a thread principal. Token de revisão cancela candidatos superados. Cache limitado por bytes e ownership explícito libera recursos quando nenhum consumidor retiver. Desempenho não justifica omitir invariantes.
