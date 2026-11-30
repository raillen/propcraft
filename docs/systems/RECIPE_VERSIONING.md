# Versionamento e importação de receitas

`schemaVersion` seleciona estrutura do documento. `generatorVersion` controla geometria, parâmetros e defaults de uma família. `prngVersion` seleciona algoritmo e derivação. Mudanças em qualquer uma dessas semânticas exigem versão quando alterarem saída de receita publicada. Preset tem versão própria. Uma seed isolada não fixa identidade. A [definição de asset](ASSET_CONTRACT.md) é a fonte dos campos.

1. Limite entrada a 1 MiB antes de parse e limite profundidade e número de chaves antes de validação completa. Aceite apenas objeto JSON simples com `kind` reconhecido. Rejeite propriedades perigosas para merge, chaves inesperadas e caminhos externos.
2. Valide a forma na versão de origem. Se houver migrador puro registrado, transforme em etapas `vN → vN+1`, com diagnósticos e fixture por salto. Gere nova cópia. Preserve os bytes originais com o chamador.
3. Se a versão legada ainda tiver handler, reproduza a versão salva por padrão. Exija opção explícita para atualização que pode alterar aparência. Versão sem handler/migrador gera `recipe.incompatible`. Valores fora do domínio são reprovados, salvo reparo explícito definido por uma migração.
4. Valide, gere e inspecione antes de substituir a última receita válida. Em erros, preserve seleção, estado e histórico. Importe câmera, locks ou histórico somente quando existir um formato de projeto separado. JSON v1 de receita carrega parâmetros, materiais efetivos e overrides de pose.

Exemplo de migração futura: converter `doorAngleDegrees` em novo identificador, preservando unidade ao renomear. Nunca reinterpretar graus como radianos por leitura silenciosa. Uma nova versão de gerador pode conservar parâmetros e trocar tesselação. A fixture compara bounds, materiais e interfaces e documenta diferenças aceitáveis.

Teste limite de bytes, campos extras, propriedades herdadas, versão adiante, migrador ausente, erro intermediário, export→import sem crescimento e side effects em sessão. Depreciação deve aparecer no changelog com versões suportadas e rota de exportação dos legados.
