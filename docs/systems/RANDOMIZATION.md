# Randomização determinística

Proposta PRNG v1. Use FNV-1a em unidades UTF-16 com aritmética de 32 bits seguida de Mulberry32. A auditoria do [FloraGen](../research/PROJECT_AUDIT.md) identifica a mesma base. O fluxo cru com a mesma string deve coincidir. A derivação dos componentes é específica deste estúdio.

Codifique `JSON.stringify([seed, generatorId, generatorVersion, componentKey, domain, attempt])` sem ordenar, aparar ou normalizar a string Unicode. Seed tem 1–128 unidades UTF-16, com pelo menos um caractere que sobreviva a trim. O namespace contém a versão do gerador. O campo `prngVersion` seleciona o algoritmo e seu contrato de derivação. Use chaves estáveis por componente, material e detalhe. Um grupo estrutural com candidato global usa o mesmo índice de tentativa em suas sub-seeds. Grupos independentes mantêm suas tentativas próprias. LOD e ordem de visita jamais entram na derivação.

| String de entrada | FNV uint32 | Primeiras saídas Mulberry32 antes de dividir por 2³² |
|---|---:|---|
| `alpha` | 1569418667 | 2147695906, 1123283972, 4288611681 |
| `chá🍃` | 2227510320 | 573063805, 2062687408, 3539795393 |
| `["alpha","furniture.table",1,"top","material",0]` | 3040069410 | 660571685, 1079602498, 2593803621 |

## Distribuições

| Política | Aplicação | Limite |
|---|---|---|
| Uniforme | Mesma importância a todo valor registrado, como fase de textura | `a + u(b−a)`; degrau discreto requer mapa explícito |
| Triangular | Dimensões perto do preset c | Use inversão da CDF, com ramo inferior `a+sqrt(u(b−a)(c−a))` e superior simétrico. Trate intervalo constante |
| Normal truncada | Variação visual em torno de média medida | Aceite só em [a,b] com tentativas e diagnóstico. Dimensão não usa normal ilimitada |
| Ponderada | Escolha de acabamento ou variante incomum | Intervalos cumulativos sobre pesos finitos ≥0 e soma positiva em ordem registrada |
| Discreta | Enum, contagem e booleano | Escolha apenas valores viáveis, com ordem fixa |
| Ruído e jitter | Veios, manchas e pequenas variações posicionais | Ruído por coordenada local, jitter limitado pela folga individual |

## Resolução

```text
expandir preset para parâmetros efetivos
aplicar overrides e calcular conjunto de travas de campo + grupo
agrupar dependências correlacionadas em ordem topológica
para cada grupo selecionado:
    fixar valores travados e restringir domínio pelos pais e pelo preset
    tentar até 16 candidatos, com sub-seeds estáveis
    validar restrições semânticas; aceitar candidato ou devolver diagnóstico
gerar e inspecionar candidato; sessão decide o commit
```

Randomização parcial altera grupos escolhidos. Total percorre todos os grupos elegíveis, com pose fixada salvo pedido explícito. Reparo só é permitido por política de schema e retorna valor anterior, novo valor e diagnóstico. Travar um derivado implica travar ou verificar seus determinantes. Falha esgotada preserva a receita antiga. Não acesse `Math.random()` dentro do gerador.

Na [mesa](../props/specs/table.md), use a receita expandida de Jantar com `seed="alpha"`. Fixe a largura em 1,40 m e sorteie forma/base antes das dimensões. Se circular, a profundidade depende da largura travada. Rejeite base com pés além do contorno. Tampo preserva altura de contato e pernas chegam ao chão. Uma segunda operação pode alterar paleta, material e desgaste pelo namespace visual sem mover encaixes. Ferragens opcionais usam seu próprio namespace. Gere LOD2 da mesma receita mudando somente `lod`. Para reprodução, persista a receita efetiva, incluindo dimensões que não mudaram. Locks são contexto da sessão e entrada do comando, com tratamento em [versionamento](RECIPE_VERSIONING.md).

Teste os vetores cru e derivado, alteração de material sem movimento, independência sob inclusão de detalhe, resolução de dependência circular, restrição impossível com travas, desgaste limitado e paridade de apoios após alteração de LOD. Identidade de recipe é garantida nas versões registradas e ambiente numérico definido pela estratégia de testes.

Exemplo de receita efetiva para a mesa Jantar, antes do sorteio. O exemplo corresponde ao escopo definido de parâmetros e materiais da ficha. Uma versão futura pode exigir outros campos.

```json
{
  "kind": "propcraft.recipe",
  "schemaVersion": 1,
  "generatorId": "furniture.table",
  "generatorVersion": 1,
  "prngVersion": 1,
  "seed": "alpha",
  "style": "realistic-pbr",
  "lod": 0,
  "parameters": {
    "widthMeters": 1.4,
    "depthMeters": 0.8,
    "heightMeters": 0.75,
    "topThicknessMeters": 0.035,
    "topShape": "rectangle",
    "baseStyle": "four-legs",
    "legWidthMeters": 0.06,
    "legInsetMeters": 0.09,
    "bevelMeters": 0.006,
    "hasApron": true
  },
  "materialOverrides": {},
  "poseOverrides": {}
}
```

Para aferir a ordem de resolução, use este caso com largura travada. Se o candidato de `topShape` for `round`, derive `depthMeters=1.4` antes de posicionar a base. Uma trava adicional de profundidade em 0,8 m elimina a forma circular do domínio viável. A saída validada preserva a dupla travada ou falha com `randomization.unsatisfiable` se a forma redonda for obrigatória.
