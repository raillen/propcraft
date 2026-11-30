# Decal

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para rótulos e marcações originais exportáveis. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface DecalInput {
  partId: string
  region: UvRectangle
  content: { kind: 'symbol'; id: string } | { kind: 'text'; value: string }
  resolutionPixels: number
}
declare function buildDecal(input: DecalInput): EngineResult<DecalLayout>
```

## Construção

Resolva uma região UV ou projeção limitada aos triângulos atingidos. Reserve padding para mips no atlas e limite resolução. Para máscara alfa, combine em linear: C = α·Cdecal+(1−α)·Cbase. Em geometria sobreposta use offset menor que a folga e documente artefatos. Em bake use atlas com versão e UV final.

`validateContent → resolveSurface → padAtlas → emitProjectionOrBake`. Conteúdo é texto limitado, sem HTML, URLs ou recursos externos. Fonte e símbolos próprios ou licenciados. Sanitização de exportação fica na borda. Evite detalhes de marca comercial.

O(pixels + t) para região rasterizada e t triângulos selecionados.

## Aplicações e aceite

Rótulo de garrafa, sinalização genérica e gabinete de equipamento.

Reduza resolução preservando contraste, fixe orientação e margem. Teste UV fora, Unicode suportado, costura, padding e export sem z-fighting. Comece por marcação em painel plano.
