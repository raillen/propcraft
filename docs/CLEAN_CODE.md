# Regras obrigatórias de clean code

Normativo para código novo e alteração de código existente; ver [AGENTS](../AGENTS.md) e [arquitetura](ARCHITECTURE.md). MUST = bloqueia merge; SHOULD = preferir, exceção justificada.

| ID | MUST |
|---|---|
| CC-01 | TS strict, noUncheckedIndexedAccess, exactOptionalPropertyTypes, noImplicitReturns; sem any, non-null assertion ou type assertions para burlar contrato. unknown + guard na fronteira. |
| CC-02 | Identificadores completos em inglês; funções com verbos; booleanos is/has/can; tipos PascalCase, arquivos kebab-case. IDs públicos estáveis. |
| CC-03 | Uma responsabilidade e nível de abstração por função; guard clauses; não misturar parsing, geometria, GPU e DOM. Evitar funções com muitos argumentos: objeto tipado e imutável. |
| CC-04 | Dependências acíclicas conforme arquitetura. Injetar serviços de geração, material e IO; não usar singleton mutável nem service locator oculto. |
| CC-05 | Dados declarativos separados de ações. Sem enums/string literals duplicados em UI, API e gerador. Um schema de opções é a fonte de verdade. |
| CC-06 | Não duplicar primitivas, aleatoriedade, transformação de sockets ou validação. Extrair abstração quando houver responsabilidade e reuso demonstráveis; evitar framework especulativo. |
| CC-07 | Constantes nomeadas com unidade e justificativa para limites, epsilon e budgets. Sem números mágicos de domínio espalhados. |
| CC-08 | Sem Math.random/Date.now em geração, sem mutar receitas, sem ordem de PRNG global. Sub-seeds estáveis e teste de independência. |
| CC-09 | Validação estrutural e semântica na borda; erros estruturados com code/path/message; sem catch vazio, log e seguir, nem fallback silencioso. |
| CC-10 | Geometria finita, índices válidos, winding e normais coerentes, UV, pivôs e suportes testáveis. Sem interseções não declaradas. |
| CC-11 | Gerenciar ownership de recursos: dispose geometria/material/textura quando último consumidor liberar; evitar reconstruir cena completa a cada input; cancelar trabalho obsoleto. |
| CC-12 | Separar configurações de sessão e receita persistente; mudanças incompatíveis exigem versão, migração/teste ou rejeição explícita. |
| CC-13 | Todo controle acessível por comando; schema, diagnósticos, testes headless positivos e negativos. UI não duplica regras de negócio. |
| CC-14 | Testes determinísticos e independentes; assertivas de contrato/resultado, não implementação interna; não reduzir cobertura para passar. |
| CC-15 | Comentar porquê, invariantes, unidades e trade-offs; remover código morto, TODO sem issue ou contexto, logs de debug e imports não usados. |
| CC-16 | Labels, foco visível, teclado, toque, contraste, mensagens de erro vinculadas ao campo; respeitar reduced-motion. |
| CC-17 | Sem segredos em repo/receitas; validar tamanho e estrutura de import, sanitizar texto em HTML, evitar innerHTML não confiável; dependências e assets com licença rastreável. |
| CC-18 | Atualizar README, roadmap e changelog conforme papel; links válidos, testes e evidências reportados; sem prometer funcionalidade ausente. |

## Limites de revisão (SHOULD, gatilho de análise)

Função acima de 40 linhas úteis, complexidade ciclomática acima de 10, arquivo acima de 350 linhas, mais de 4 argumentos posicionais ou 3 níveis de aninhamento exigem revisar responsabilidade. Não quebrar código mecanicamente para bater número; exceções registradas na revisão (ex.: tabelas declarativas, geradores matemáticos coesos). Evitar abstrações que só encaminham uma chamada sem contrato ou responsabilidade real.

## Exemplo

```ts
// Ruim: mutação, unidade implícita, sorteio não reproduzível.
// function make(a: any) { a.h += Math.random(); return a; }

type TableDimensions = Readonly<{ heightMeters: number; topThicknessMeters: number }>;
function calculateLegHeight(dimensions: TableDimensions): number {
  const legHeight = dimensions.heightMeters - dimensions.topThicknessMeters;
  if (!Number.isFinite(legHeight) || legHeight <= 0) {
    throw new RangeError('Tabletop thickness must be below table height');
  }
  return legHeight;
}
```

Validar entradas na borda antes de chamar funções internas; na API converter erros esperados em diagnósticos tipados. Evitar comentários que apenas repetem código.

## Revisão de escopo e coesão

Prefira composição de primitivas puras, injeção de handlers e união discriminada. Uma classe é apropriada quando carrega um ciclo de vida ou invariantes persistentes. Uma extração precisa reduzir acoplamento ou clarificar responsabilidade. Para um módulo com muitos imports, liste os contratos consumidos, relações de dados e efeitos. Dependências bidirecionais e funções que misturam validação, geometria e efeitos exigem revisão na origem. Um enum de UI não pode redefinir restrição geométrica.

Consulte a [definição de pronto](quality/DEFINITION_OF_DONE.md) para os gates de implementação e documentação. Saídas de runtime ausentes nesta etapa entram no [roadmap](../ROADMAP.md).
