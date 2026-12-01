import type { AssetRecipe, AssetResult, Diagnostic } from './assets/contract';
import type { SavedUserPreset } from './saved-presets';
import type { StudioViewportSettings } from './settings';

export interface StudioSessionSnapshot {
  readonly revision: number;
  readonly activeFamilyId: string;
  readonly recipe: AssetRecipe;
  readonly lastValidResult: AssetResult;
  readonly diagnostics: readonly Diagnostic[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly historyDepth: number;
  readonly viewport: StudioViewportSettings;
  readonly savedPresets: readonly SavedUserPreset[];
  readonly activeSavedPresetId: string | null;
}
