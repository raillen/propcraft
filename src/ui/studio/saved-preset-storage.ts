import {
  parseSavedPresetJsonPayload,
  serializeSavedPresetCollectionToJson,
  type SavedUserPreset,
} from '../../model/saved-presets';
import { isPlainObject } from '../../model/assets/validation';

const STORAGE_KEY = 'propcraft.savedPresets.v1';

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
    return parsed.entries.filter(isStoredPresetShape);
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
