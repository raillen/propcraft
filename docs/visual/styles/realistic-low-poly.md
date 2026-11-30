# Realistic Low Poly

Perfil proposto para aparência realista com custo geométrico menor. [Direção comum](../ART_DIRECTION.md) · [Referências](../REFERENCES.md)

## Mesa de referência

Mantenha envoltória e relações de espessura. Preserve segmentos que fazem diferença na miniatura. Use normals suavizadas no contorno e microchanfro em bake em faces largas.

## Aparência e iluminação

Laminado e metal com paleta neutra e PBR. Use detalhe em normal e roughness em vez de parafusos menores. Teste bake sob luz móvel. Desgaste concentrado onde cobertura muda.

## LOD e exportação

Reduza lados fora da silhueta e agrupe slots compatíveis. Meça draw calls. Preserve materiais PBR no GLB. Evite alterar escala ou usar sombreamento rugoso para sugerir arredondamento inexistente.

## Aplicação e aceite

Monitor com bezel nítido e caixa com nervuras em textura. Consulte Water Bottle e Three.js instancing para observações transferíveis.

Compare com Realistic PBR na mesma distância. A leitura de forma e material deve permanecer com menos triângulos ou draw calls medidos. Registre análise técnica e revisão artística conforme [definição de pronto](../../quality/DEFINITION_OF_DONE.md).
