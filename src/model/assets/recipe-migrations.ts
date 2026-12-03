import { LEGACY_RECIPE_SCHEMA_VERSION, RECIPE_SCHEMA_VERSION } from '../../app-version';
import type { AssetConditionId } from '../conditions/contract';
import { isValidAssetConditionId } from '../conditions/contract';
import { inferStructuralArchetype } from '../design-styles/archetypes';
import type { DesignStyleId } from '../design-styles/contract';
import {
  getDesignStyleDescriptor,
  isValidDesignStyleId,
  resolveDefaultComponentInstances,
  resolveDefaultComponentParameters,
  resolveDefaultDesignParameters,
} from '../design-styles/registry';
import {
  ARTISTIC_STYLES,
  type ArtisticStyleId,
  type Diagnostic,
  type ParameterRecord,
} from './contract';

export interface RecipeMigrationOutcome {
  readonly ok: boolean;
  readonly migratedFromVersion: number | null;
  readonly migratedPayload: Record<string, unknown> | null;
  readonly diagnostics: readonly Diagnostic[];
  readonly notes: readonly string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isPureArtisticStyle(value: unknown): value is ArtisticStyleId {
  return typeof value === 'string' && ARTISTIC_STYLES.some((entry) => entry.id === value);
}

export function mapLegacyStyleToDimensions(rawStyle: unknown): {
  readonly ok: boolean;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly wasLegacyDesignAlias: boolean;
  readonly note?: string;
} {
  if (rawStyle === 'retro-futurist') {
    return {
      ok: true,
      designStyle: 'atompunk',
      artisticStyle: 'realistic-pbr',
      wasLegacyDesignAlias: true,
      note: 'Estilo legado "retro-futurist" migrado para designStyle="atompunk" com artisticStyle="realistic-pbr".',
    };
  }
  if (rawStyle === 'steampunk') {
    return {
      ok: true,
      designStyle: 'steampunk',
      artisticStyle: 'realistic-pbr',
      wasLegacyDesignAlias: true,
      note: 'Estilo legado "steampunk" migrado para designStyle="steampunk" com artisticStyle="realistic-pbr".',
    };
  }
  if (isPureArtisticStyle(rawStyle)) {
    return {
      ok: true,
      designStyle: 'neutral',
      artisticStyle: rawStyle,
      wasLegacyDesignAlias: false,
    };
  }
  return {
    ok: false,
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    wasLegacyDesignAlias: false,
  };
}

/**
 * Pure, non-mutating deterministic migration from Recipe V1 (or partial V2) to canonical Recipe V2.
 * Rejects unknown/future schema versions cleanly without discarding user data.
 */
export function migrateRecipePayloadToV2(rawInput: unknown): RecipeMigrationOutcome {
  if (!isRecord(rawInput)) {
    return {
      ok: false,
      migratedFromVersion: null,
      migratedPayload: null,
      notes: [],
      diagnostics: [
        {
          code: 'RECIPE_NOT_OBJECT',
          severity: 'error',
          path: '$',
          message: 'A receita fornecida não é um objeto JSON válido.',
          hint: 'Verifique se o arquivo importado começa com "{" e foi exportado pelo PropCraft.',
        },
      ],
    };
  }

  const rawSchemaVersion = rawInput['schemaVersion'];
  if (
    rawSchemaVersion !== LEGACY_RECIPE_SCHEMA_VERSION &&
    rawSchemaVersion !== RECIPE_SCHEMA_VERSION
  ) {
    return {
      ok: false,
      migratedFromVersion: typeof rawSchemaVersion === 'number' ? rawSchemaVersion : null,
      migratedPayload: null,
      notes: [],
      diagnostics: [
        {
          code: 'RECIPE_UNSUPPORTED_SCHEMA_VERSION',
          severity: 'error',
          path: 'schemaVersion',
          message: `A versão do esquema da receita ("${String(rawSchemaVersion)}") não é compatível com esta versão do estúdio.`,
          hint: `Esta versão aceita receitas V${LEGACY_RECIPE_SCHEMA_VERSION} (com migração automática) ou V${RECIPE_SCHEMA_VERSION}.`,
        },
      ],
    };
  }

  const generatorId = typeof rawInput['generatorId'] === 'string' ? rawInput['generatorId'] : '';
  const rawParams = isRecord(rawInput['parameters'])
    ? (rawInput['parameters'] as ParameterRecord)
    : {};

  // Already V2: normalize optional V2 blocks without mutating input
  if (rawSchemaVersion === RECIPE_SCHEMA_VERSION) {
    // Support legacy `style` fallback only if `artisticStyle` wasn't supplied
    let artisticStyleRaw = rawInput['artisticStyle'];
    let designStyleRaw = rawInput['designStyle'];
    const notes: string[] = [];

    if (artisticStyleRaw === undefined && rawInput['style'] !== undefined) {
      const mapped = mapLegacyStyleToDimensions(rawInput['style']);
      if (mapped.ok) {
        artisticStyleRaw = mapped.artisticStyle;
        if (designStyleRaw === undefined) {
          designStyleRaw = mapped.designStyle;
        }
        if (mapped.note) notes.push(mapped.note);
      }
    }

    const designStyle: DesignStyleId = isValidDesignStyleId(designStyleRaw)
      ? designStyleRaw
      : 'neutral';
    const designDesc = getDesignStyleDescriptor(designStyle);
    const structuralArchetype =
      typeof rawInput['structuralArchetype'] === 'string' && rawInput['structuralArchetype'].length > 0
        ? rawInput['structuralArchetype']
        : inferStructuralArchetype(generatorId, rawParams, designStyle);
    const condition: AssetConditionId = isValidAssetConditionId(rawInput['condition'])
      ? rawInput['condition']
      : 'factory-new';

    const next: Record<string, unknown> = {
      ...rawInput,
      schemaVersion: RECIPE_SCHEMA_VERSION,
      designStyle: designStyleRaw ?? designStyle,
      designStyleVersion:
        typeof rawInput['designStyleVersion'] === 'number'
          ? rawInput['designStyleVersion']
          : designDesc.version,
      artisticStyle: artisticStyleRaw,
      structuralArchetype,
      condition: rawInput['condition'] ?? condition,
      designParameters: isRecord(rawInput['designParameters'])
        ? { ...resolveDefaultDesignParameters(designStyle), ...rawInput['designParameters'] }
        : resolveDefaultDesignParameters(designStyle),
      componentInstances: Array.isArray(rawInput['componentInstances'])
        ? rawInput['componentInstances']
        : resolveDefaultComponentInstances(designStyle, generatorId),
      componentParameters: isRecord(rawInput['componentParameters'])
        ? rawInput['componentParameters']
        : resolveDefaultComponentParameters(designStyle, generatorId),
      materialOverrides: isRecord(rawInput['materialOverrides'])
        ? rawInput['materialOverrides']
        : {},
    };
    delete next['style'];

    return {
      ok: true,
      migratedFromVersion: null,
      migratedPayload: next,
      notes,
      diagnostics: [],
    };
  }

  // V1 -> V2 deterministic migration
  const mapped = mapLegacyStyleToDimensions(rawInput['style']);
  if (!mapped.ok) {
    return {
      ok: false,
      migratedFromVersion: LEGACY_RECIPE_SCHEMA_VERSION,
      migratedPayload: null,
      notes: [],
      diagnostics: [
        {
          code: 'RECIPE_INVALID_STYLE',
          severity: 'error',
          path: 'style',
          message: `O estilo visual legado "${String(rawInput['style'])}" não existe no catálogo do PropCraft.`,
          hint: 'Use um estilo válido como realistic-pbr, stylized-hq, cartoon-cozy, retro-ps1, retro-futurist ou steampunk.',
        },
      ],
    };
  }

  const designDesc = getDesignStyleDescriptor(mapped.designStyle);
  const inferredArchetype = inferStructuralArchetype(generatorId, rawParams, mapped.designStyle);
  const notes: string[] = [
    `Receita migrada automaticamente de V${LEGACY_RECIPE_SCHEMA_VERSION} para V${RECIPE_SCHEMA_VERSION}.`,
  ];
  if (mapped.note) {
    notes.push(mapped.note);
  }
  if (generatorId === 'electronics.monitor' && rawParams['displayType'] === 'retro-futurist') {
    notes.push(
      'Arquitetura de tela "retro-futurist" (cápsula CRT) preservada independentemente do estilo artístico.',
    );
  }

  const migrated: Record<string, unknown> = {
    ...rawInput,
    schemaVersion: RECIPE_SCHEMA_VERSION,
    designStyle: mapped.designStyle,
    designStyleVersion: designDesc.version,
    artisticStyle: mapped.artisticStyle,
    structuralArchetype: inferredArchetype,
    condition: 'factory-new',
    designParameters: resolveDefaultDesignParameters(mapped.designStyle),
    componentInstances: resolveDefaultComponentInstances(mapped.designStyle, generatorId),
    componentParameters: resolveDefaultComponentParameters(mapped.designStyle, generatorId),
    materialOverrides: {},
  };
  delete migrated['style'];

  return {
    ok: true,
    migratedFromVersion: LEGACY_RECIPE_SCHEMA_VERSION,
    migratedPayload: migrated,
    notes,
    diagnostics: [
      {
        code: 'RECIPE_MIGRATED_V1_TO_V2',
        severity: 'info',
        path: 'schemaVersion',
        message: notes.join(' '),
      },
    ],
  };
}
