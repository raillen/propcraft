# Loft

[Regras comuns](PROCEDURAL_ENGINES.md) · [Matriz de famílias](../props/DEPENDENCIES.md)

Especificação proposta para interpolação entre seções correspondentes. Core matemático e contratos do model. A família injeta valores e chaves; a borda materializa recursos.

## Contrato proposto

```ts
interface LoftInput {
  sections: readonly { stationMeters: number; outline: readonly Vec2[] }[]
  interpolation: 'linear' | 'monotone'
  hasFlatBase: boolean
}
declare function buildLoft(input: LoftInput): EngineResult<MeshData>
```

## Construção

Alinhe winding e costura por marco semântico por seção. Reamostre anéis por arco mantendo cantos registrados. Para t entre estações, P(t,u)=(1−t)A(u)+tB(u) é o baseline. Monotônica pode suavizar a tangente sem ultrapassar o envelope aprovado. Modele assimetria por perfil e infle apenas intervalos internos. A capa de base plana permanece em plano constante.

`alignSeams → resample → interpolate → stitch → cap → inspect`. Amostre estações e verifique contorno/interseções em mudanças bruscas. Normais derivam das faces e suavizam apenas ao longo de costuras marcadas. Taper para ponta usa leque, com regra de fechamento explícita.

O(p·s) para estações p e perímetro s, mais verificação de contornos.

## Aplicações e aceite

Assento acolchoado, saco visual de lixeira e casco de poltrona.

Reduza estações intermediárias, mantendo costura e apoios. Teste contornos assimétricos, contagem diferente, costura invertida e piso plano. Aceite sem torção falsa nem variação de volume fora do envelope. Comece por dois perfis convexos.
