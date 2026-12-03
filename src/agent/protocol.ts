import type { CommandResult } from '../core/agent-api';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  LegacyArtisticStyleId,
  ParameterRecord,
} from '../model/assets/contract';
import type { ParameterGroupId } from '../model/assets/parameter-schema';
import type { AssetConditionId } from '../model/conditions/contract';
import type {
  ComponentInstanceDescriptor,
  DesignStyleId,
  MaterialSlotOverride,
} from '../model/design-styles/contract';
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
  readonly artisticStyle?: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly structuralArchetype?: string;
  readonly condition?: AssetConditionId;
  readonly style?: LegacyArtisticStyleId;
  readonly lod?: AssetLod;
  readonly presetId?: string;
  readonly lockedParameters?: readonly string[];
  readonly parameters?: Partial<ParameterRecord>;
  readonly designParameters?: Partial<ParameterRecord>;
  readonly componentInstances?: readonly ComponentInstanceDescriptor[];
  readonly componentParameters?: Readonly<Record<string, Partial<ParameterRecord>>>;
  readonly materialOverrides?: Readonly<Record<string, MaterialSlotOverride>>;
}

export interface RecipeSwitchDesignInput {
  readonly designStyle: DesignStyleId;
  readonly preserveOverrides?: boolean;
  readonly structuralArchetype?: string;
}

export interface ComponentAttachInput {
  readonly id: string;
  readonly type: string;
  readonly attachmentId: string;
  readonly enabled?: boolean;
  readonly parameters?: Partial<ParameterRecord>;
}

export interface ComponentRemoveInput {
  readonly instanceId: string;
}

export interface ComponentToggleInput {
  readonly instanceId: string;
  readonly enabled?: boolean;
}

export type SessionResetScope = 'all' | 'group' | 'design' | 'materials';

export interface SessionResetInput {
  readonly scope?: SessionResetScope;
  readonly group?: ParameterGroupId;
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
