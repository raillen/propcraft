import type { CommandResult } from '../core/agent-api';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  ParameterRecord,
} from '../model/assets/contract';
import type { ParameterGroupId } from '../model/assets/parameter-schema';
import type { StudioViewportSettings } from '../model/settings';

export type ExportFormat = 'glb' | 'obj' | 'json' | 'html';

export interface PresetApplyInput {
  readonly familyId?: string;
  readonly presetId: string;
}

export interface RecipeCreateInput {
  readonly familyId: string;
  readonly seed?: string;
  readonly lod?: AssetLod;
}

export interface RecipePatchInput {
  readonly seed?: string;
  readonly style?: ArtisticStyleId;
  readonly lod?: AssetLod;
  readonly presetId?: string;
  readonly lockedParameters?: readonly string[];
  readonly parameters?: Partial<ParameterRecord>;
}

export interface RecipeRandomizeInput {
  readonly seed?: string;
  readonly group?: ParameterGroupId;
}

export interface RecipeImportInput {
  readonly json: string;
}

export interface AssetExportInput {
  readonly format: ExportFormat;
  readonly baseName?: string;
}

export interface AssetExportOutput {
  readonly format: ExportFormat;
  readonly filename: string;
  readonly mimeType: string;
  readonly content: string | Uint8Array;
  readonly companionFile?: {
    readonly filename: string;
    readonly mimeType: string;
    readonly content: string;
  };
  readonly documentedLosses?: readonly string[];
}

export interface SessionViewportPatchInput {
  readonly viewport: Partial<StudioViewportSettings>;
}

export interface BridgeRequestEnvelope {
  readonly id: string;
  readonly command: string;
  readonly input?: unknown;
}

export interface BridgeResponseEnvelope {
  readonly id: string;
  readonly result: CommandResult<unknown>;
}

export interface SessionHistoryEntry {
  readonly recipe: AssetRecipe;
}
