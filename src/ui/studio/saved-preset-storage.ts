import { LEGACY_RECIPE_SCHEMA_VERSION } from '../../app-version';
import type { AssetRecipe } from '../../model/assets/contract';
import { migrateRecipePayloadToV2 } from '../../model/assets/recipe-migrations';
import { isPlainObject } from '../../model/assets/validation';
import {
  parseSavedPresetJsonPayload,
  serializeSavedPresetCollectionToJson,
  type SavedUserPreset,
} from '../../model/saved-presets';

const STORAGE_KEY = 'propcraft.savedPresets.v1';
const BACKUP_STORAGE_KEY = 'propcraft.savedPresets.v1.backup';

function isStoredPresetShape(value: unknown): value is SavedUserPreset {
  if (!isPlainObject(value)) return false;
  return (
    typeof value['id'] === 'string' &&
    value['id'].length > 0 &&
    typeof value['name'] === 'string' &&
    value['name'].length > 0 &&
    typeof value['familyId'] === 'string' &&
    isPlainObject(value['recipe'])
  );
}

export function loadSavedPresetsFromStorage(): readonly SavedUserPreset[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = parseSavedPresetJsonPayload(raw);
    if (!parsed.ok) return [];

    const validEntries = parsed.entries.filter(isStoredPresetShape);
    let anyMigratedFromV1 = false;
    const migratedPresets: SavedUserPreset[] = [];

    for (const entry of validEntries) {
      const rawRecipe = entry.recipe as unknown;
      const isLegacyV1 =
        isPlainObject(rawRecipe) && rawRecipe['schemaVersion'] === LEGACY_RECIPE_SCHEMA_VERSION;
      const outcome = migrateRecipePayloadToV2(rawRecipe);
      if (outcome.ok && outcome.migratedPayload) {
        if (isLegacyV1) {
          anyMigratedFromV1 = true;
        }
        migratedPresets.push({
          ...entry,
          recipe: outcome.migratedPayload as unknown as AssetRecipe,
        });
      }
    }

    if (anyMigratedFromV1 && !window.localStorage.getItem(BACKUP_STORAGE_KEY)) {
      window.localStorage.setItem(BACKUP_STORAGE_KEY, raw);
    }

    return migratedPresets;
  } catch {
    return [];
  }
}

export function persistSavedPresetsToStorage(presets: readonly SavedUserPreset[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeSavedPresetCollectionToJson(presets));
  } catch {
    // Ignore quota or storage restriction errors cleanly in sandboxed contexts.
  }
}
