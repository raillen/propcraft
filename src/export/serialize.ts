import { MAX_RECIPE_BYTES } from '../app-version';
import type { AssetRecipe, Diagnostic } from '../model/assets/contract';

export function serializeRecipeToJson(recipe: AssetRecipe): string {
  return JSON.stringify(recipe, null, 2);
}

export interface JsonParseOutcome {
  readonly ok: boolean;
  readonly value: unknown;
  readonly diagnostics: readonly Diagnostic[];
}

export function parseRecipeJsonText(rawText: string): JsonParseOutcome {
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > MAX_RECIPE_BYTES) {
    return {
      ok: false,
      value: null,
      diagnostics: [
        {
          code: 'IMPORT_PAYLOAD_TOO_LARGE',
          severity: 'error',
          path: '$',
          message: `O arquivo JSON excede o tamanho máximo permitido de ${Math.round(MAX_RECIPE_BYTES / 1024)} KB.`,
          hint: 'Importe apenas receitas geradas pelo PropCraft (arquivos .recipe.json leves).',
        },
      ],
    };
  }

  try {
    const parsed: unknown = JSON.parse(rawText);
    return {
      ok: true,
      value: parsed,
      diagnostics: [],
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Sintaxe JSON inválida.';
    return {
      ok: false,
      value: null,
      diagnostics: [
        {
          code: 'IMPORT_JSON_SYNTAX_ERROR',
          severity: 'error',
          path: '$',
          message: `Não foi possível ler o JSON da receita (${msg}).`,
          hint: 'Verifique se o texto foi colado por completo, sem vírgulas faltando ou chaves abertas.',
        },
      ],
    };
  }
}
