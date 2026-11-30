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
          message: `Recipe JSON exceeds maximum allowed size of ${MAX_RECIPE_BYTES} bytes.`,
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
    const msg = err instanceof Error ? err.message : 'Malformed JSON syntax.';
    return {
      ok: false,
      value: null,
      diagnostics: [
        {
          code: 'IMPORT_JSON_SYNTAX_ERROR',
          severity: 'error',
          path: '$',
          message: `Failed to parse recipe JSON: ${msg}`,
        },
      ],
    };
  }
}
