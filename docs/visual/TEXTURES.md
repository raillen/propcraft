# Texturas procedurais e recursos

```ts
type TextureChannel = 'baseColor' | 'roughness' | 'metalness' | 'normal' | 'ao' | 'emission'
interface TextureDescriptor {
  readonly id: string
  readonly channel: TextureChannel
  readonly width: number
  readonly height: number
  readonly metersPerRepeat: number
  readonly colorSpace: 'srgb' | 'linear'
  readonly source:
    | { readonly kind: 'procedural'; readonly recipeId: string; readonly seed: string }
    | { readonly kind: 'bundled'; readonly assetId: string; readonly licenseId: string }
}
```

Base color e emissão codificados em sRGB. Roughness, metalness, normal e AO em linear. UV e frame tangente estável dão orientação. Para glTF, converta convenção do normal map uma vez. Para mapas empacotados use R=AO, G=roughness, B=metalness e compartilhe imagem somente quando resolução e UV coincidirem.

Pipeline: escolha slot → transforme posição para frame da peça → avalie máscaras por sub-seed → amostre na resolução do artefato → faça bake controlado → valide preview e exportação. Veios seguem eixo longitudinal. Riscos usam máscara direcional perto de zonas de uso. Ferrugem nasce onde cobertura perde espessura. Poeira, manchas e descoloração respeitam orientação e exposição. Tramas alternam fio e altura de relevo, costura segue eixo do tecido. Impressões e rótulos usam [decal](../engines/decal.md). Imperfeições em borda usam distância local e ficam contínuas em costuras.

A chave de cache inclui algoritmo, versão, seed, canal, perfil, densidade, resolução e overrides efetivos. O renderer retém e libera textura/instância por dono. O exportador recebe buffers próprios ou retém snapshot até completar. Não descarte textura em uso por thumbnails ou outro material. Evite alocar resolução máxima para cada slot. Orçamento de texturas em [performance](../quality/PERFORMANCE.md). Comece com PNG/WebP conforme suporte explícito do formato, preserve alpha e só adote compressão GPU depois de prova de compatibilidade. A imagem gerada recebe versão determinística independente do backend de visualização.

Teste mapa uniforme, costura no UV, escalas de veio, contagem e descarte de cache e sample de cor linear reimportado. Rejeite textura externa fora do catálogo, dimensões exageradas e licença ausente. No modo retrô use sampler coerente com perfil, sem misturar requisito de viewport aos mapas do GLB.
