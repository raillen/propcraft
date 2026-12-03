import { MAX_RECIPE_BYTES } from '../app-version';
import type { AssetRecipe, Diagnostic } from './assets/contract';
import { isPlainObject } from './assets/validation';
import { MONITOR_GENERATOR_ID } from './families/electronics/monitor';

export const SAVED_PRESET_SCHEMA_VERSION = 1 as const;
export const MAX_SAVED_PRESET_NAME_LENGTH = 64;
export const MAX_SAVED_PRESET_DESCRIPTION_LENGTH = 180;

export interface MonitorScreenSummary {
  readonly index: 1 | 2 | 3;
  readonly orientation: string;
  readonly heightOffsetMeters: number;
  readonly gapMeters?: number;
  readonly yawDegrees: number;
}

export interface MonitorSetupSummary {
  readonly displayType: string;
  readonly aspectRatio: string;
  readonly diagonalInches: number;
  readonly standStyle: string;
  readonly standHeightMeters: number;
  readonly armModel?: string;
  readonly monitorCount: number;
  readonly screens: readonly MonitorScreenSummary[];
}

export interface SavedUserPreset {
  readonly schemaVersion: typeof SAVED_PRESET_SCHEMA_VERSION;
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly savedAt: string;
  readonly familyId: string;
  readonly recipe: AssetRecipe;
  readonly monitorSummary?: MonitorSetupSummary;
}

export interface SavedPresetCollectionDocument {
  readonly schemaVersion: typeof SAVED_PRESET_SCHEMA_VERSION;
  readonly kind: 'propcraft.saved-presets';
  readonly presets: readonly SavedUserPreset[];
}

export interface NameValidationOutcome {
  readonly ok: boolean;
  readonly value: string;
  readonly diagnostics: readonly Diagnostic[];
}

export interface ParsedSavedPresetPayload {
  readonly ok: boolean;
  readonly entries: readonly unknown[];
  readonly diagnostics: readonly Diagnostic[];
}

export function validateSavedPresetName(rawName: unknown): NameValidationOutcome {
  if (typeof rawName !== 'string' || rawName.trim().length === 0) {
    return {
      ok: false,
      value: '',
      diagnostics: [
        {
          code: 'PRESET_NAME_REQUIRED',
          severity: 'error',
          path: 'name',
          message: 'Informe um nome para salvar o preset.',
          hint: 'Digite um nome curto que identifique esta configuração (por exemplo: "Setup Triplo Braço a Gás").',
        },
      ],
    };
  }

  const trimmed = rawName.trim();
  if (trimmed.length > MAX_SAVED_PRESET_NAME_LENGTH) {
    return {
      ok: false,
      value: trimmed,
      diagnostics: [
        {
          code: 'PRESET_NAME_TOO_LONG',
          severity: 'error',
          path: 'name',
          message: `O nome do preset excede o limite de ${MAX_SAVED_PRESET_NAME_LENGTH} caracteres.`,
          hint: 'Use um título mais curto no campo Nome e coloque detalhes extras no campo Descrição.',
        },
      ],
    };
  }

  return {
    ok: true,
    value: trimmed,
    diagnostics: [],
  };
}

export function normalizeSavedPresetDescription(rawDescription: unknown): string {
  if (typeof rawDescription !== 'string') return '';
  return rawDescription.trim().slice(0, MAX_SAVED_PRESET_DESCRIPTION_LENGTH);
}

export function createSavedPresetSlug(
  name: string,
  existingIds: ReadonlySet<string>,
): string {
  const normalized = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const base = normalized.length > 0 ? `user-${normalized}` : 'user-preset';
  if (!existingIds.has(base)) {
    return base;
  }

  let suffix = 2;
  while (existingIds.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

function readStringParam(recipe: AssetRecipe, key: string, fallback: string): string {
  const val = recipe.parameters[key];
  return typeof val === 'string' ? val : fallback;
}

function readNumberParam(recipe: AssetRecipe, key: string, fallback: number): number {
  const val = recipe.parameters[key];
  return typeof val === 'number' && Number.isFinite(val) ? val : fallback;
}

export function extractMonitorSetupSummary(recipe: AssetRecipe): MonitorSetupSummary | undefined {
  if (recipe.generatorId !== MONITOR_GENERATOR_ID) {
    return undefined;
  }

  const standStyle = readStringParam(recipe, 'standStyle', 'pedestal');
  const isArm = standStyle === 'ergonomic-arm';
  const rawCount = isArm ? Math.round(readNumberParam(recipe, 'monitorCount', 1)) : 1;
  const monitorCount = Math.max(1, Math.min(3, rawCount));
  const primaryOrientation = readStringParam(recipe, 'orientation', 'landscape');

  const screens: MonitorScreenSummary[] = [
    {
      index: 1,
      orientation: primaryOrientation,
      heightOffsetMeters: 0,
      yawDegrees: isArm ? readNumberParam(recipe, 'monitor1YawDegrees', 0) : 0,
    },
  ];

  if (monitorCount >= 2) {
    screens.push({
      index: 2,
      orientation: readStringParam(recipe, 'monitor2Orientation', primaryOrientation),
      heightOffsetMeters: readNumberParam(recipe, 'monitor2HeightOffsetMeters', 0),
      gapMeters: readNumberParam(recipe, 'monitor2GapMeters', 0.025),
      yawDegrees: readNumberParam(recipe, 'monitor2YawDegrees', -15),
    });
  }

  if (monitorCount >= 3) {
    screens.push({
      index: 3,
      orientation: readStringParam(recipe, 'monitor3Orientation', primaryOrientation),
      heightOffsetMeters: readNumberParam(recipe, 'monitor3HeightOffsetMeters', 0),
      gapMeters: readNumberParam(recipe, 'monitor3GapMeters', 0.025),
      yawDegrees: readNumberParam(recipe, 'monitor3YawDegrees', 15),
    });
  }

  return {
    displayType: readStringParam(recipe, 'displayType', 'lcd'),
    aspectRatio: readStringParam(recipe, 'aspectRatio', '16:9'),
    diagonalInches: readNumberParam(recipe, 'diagonalInches', 24),
    standStyle,
    standHeightMeters: readNumberParam(recipe, 'standHeightMeters', 0.12),
    ...(isArm ? { armModel: readStringParam(recipe, 'armModel', 'gas-spring') } : {}),
    monitorCount,
    screens,
  };
}

export interface BuildSavedPresetInput {
  readonly name: string;
  readonly description?: string;
  readonly recipe: AssetRecipe;
  readonly savedAt?: string;
  readonly id?: string;
  readonly existingIds?: ReadonlySet<string>;
}

export function buildSavedUserPreset(input: BuildSavedPresetInput): SavedUserPreset {
  const existingIds = input.existingIds ?? new Set<string>();
  const id =
    typeof input.id === 'string' && input.id.trim().length > 0
      ? input.id.trim()
      : createSavedPresetSlug(input.name, existingIds);

  const cleanRecipe: AssetRecipe = {
    ...input.recipe,
    presetId: id,
    lockedParameters: [...input.recipe.lockedParameters],
    parameters: { ...input.recipe.parameters },
    ...(input.recipe.designParameters !== undefined
      ? { designParameters: { ...input.recipe.designParameters } }
      : {}),
    ...(input.recipe.componentInstances !== undefined
      ? { componentInstances: input.recipe.componentInstances.map((inst) => ({ ...inst })) }
      : {}),
    ...(input.recipe.componentParameters !== undefined
      ? {
          componentParameters: Object.fromEntries(
            Object.entries(input.recipe.componentParameters).map(([k, v]) => [k, { ...v }]),
          ),
        }
      : {}),
    ...(input.recipe.materialOverrides !== undefined
      ? {
          materialOverrides: Object.fromEntries(
            Object.entries(input.recipe.materialOverrides).map(([k, v]) => [k, { ...v }]),
          ),
        }
      : {}),
  };

  const monitorSummary = extractMonitorSetupSummary(cleanRecipe);

  return {
    schemaVersion: SAVED_PRESET_SCHEMA_VERSION,
    id,
    name: input.name.trim(),
    description: normalizeSavedPresetDescription(input.description),
    savedAt: typeof input.savedAt === 'string' ? input.savedAt : '',
    familyId: cleanRecipe.generatorId,
    ...(monitorSummary ? { monitorSummary } : {}),
    recipe: cleanRecipe,
  };
}

export function serializeSavedPresetToJson(preset: SavedUserPreset): string {
  return JSON.stringify(preset, null, 2);
}

export function serializeSavedPresetCollectionToJson(
  presets: readonly SavedUserPreset[],
): string {
  const doc: SavedPresetCollectionDocument = {
    schemaVersion: SAVED_PRESET_SCHEMA_VERSION,
    kind: 'propcraft.saved-presets',
    presets,
  };
  return JSON.stringify(doc, null, 2);
}

export function parseSavedPresetJsonPayload(rawText: string): ParsedSavedPresetPayload {
  const byteLength = new TextEncoder().encode(rawText).byteLength;
  if (byteLength > MAX_RECIPE_BYTES) {
    return {
      ok: false,
      entries: [],
      diagnostics: [
        {
          code: 'SAVED_PRESET_PAYLOAD_TOO_LARGE',
          severity: 'error',
          path: '$',
          message: `O JSON de presets excede o tamanho máximo permitido de ${Math.round(MAX_RECIPE_BYTES / 1024)} KB.`,
          hint: 'Importe um arquivo de preset ou coleção salvo pelo PropCraft Studio.',
        },
      ],
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    const detail = err instanceof Error ? err.message : 'Sintaxe JSON inválida.';
    return {
      ok: false,
      entries: [],
      diagnostics: [
        {
          code: 'SAVED_PRESET_JSON_SYNTAX_ERROR',
          severity: 'error',
          path: '$',
          message: `Não foi possível ler o JSON do preset (${detail}).`,
          hint: 'Verifique se o texto JSON foi colado por completo, sem vírgulas faltando ou chaves abertas.',
        },
      ],
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      ok: false,
      entries: [],
      diagnostics: [
        {
          code: 'SAVED_PRESET_INVALID_ROOT',
          severity: 'error',
          path: '$',
          message: 'O conteúdo importado precisa ser um objeto JSON de preset salvo.',
          hint: 'Use um JSON gerado pelo botão "Salvar preset" ou pela exportação de presets salvos.',
        },
      ],
    };
  }

  // Case 1: Collection document { kind: 'propcraft.saved-presets', presets: [...] }
  if (Array.isArray(parsed['presets'])) {
    if (parsed['presets'].length === 0) {
      return {
        ok: false,
        entries: [],
        diagnostics: [
          {
            code: 'SAVED_PRESET_COLLECTION_EMPTY',
            severity: 'error',
            path: 'presets',
            message: 'A coleção importada não contém nenhum preset salvo.',
            hint: 'Selecione um arquivo JSON que contenha pelo menos um preset na lista "presets".',
          },
        ],
      };
    }
    return {
      ok: true,
      entries: parsed['presets'],
      diagnostics: [],
    };
  }

  // Case 2: Single SavedUserPreset { name, recipe, ... }
  if (isPlainObject(parsed['recipe'])) {
    return {
      ok: true,
      entries: [parsed],
      diagnostics: [],
    };
  }

  return {
    ok: false,
    entries: [],
    diagnostics: [
      {
        code: 'SAVED_PRESET_UNRECOGNIZED_FORMAT',
        severity: 'error',
        path: '$',
        message: 'Este JSON não segue o formato de preset salvo do PropCraft.',
        hint: 'Um preset salvo precisa conter os campos "name" e "recipe" (ou uma lista "presets"). Para receitas brutas, use Arquivo > Importar receita JSON.',
      },
    ],
  };
}
