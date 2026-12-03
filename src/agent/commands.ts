import {
  createCommandRegistry,
  type CommandRegistry,
  type CommandResult,
} from '../core/agent-api';
import { composeEffectiveSchema } from '../core/parameters/compose-schema';
import { generateNextDeterministicSeed } from '../core/random/prng';
import { exportAssetToGlb } from '../export/asset-glb';
import { exportAssetToObj } from '../export/asset-obj';
import { exportAssetToPresentationHtml } from '../export/asset-presentation';
import { parseRecipeJsonText, serializeRecipeToJson } from '../export/serialize';
import {
  createGeneratorRegistry,
  type GeneratorRegistry,
} from '../generators/registry';
import {
  ARTISTIC_STYLES,
  MATERIAL_PRESETS,
  type AssetRecipe,
  type AssetResult,
  type Diagnostic,
  type ParameterRecord,
  type ParameterValue,
} from '../model/assets/contract';
import type { ParameterGroupId } from '../model/assets/parameter-schema';
import {
  mapLegacyStyleToDimensions,
  migrateRecipePayloadToV2,
} from '../model/assets/recipe-migrations';
import { isPlainObject } from '../model/assets/validation';
import { PROP_CATALOG, PROP_CATEGORIES } from '../model/catalog';
import { ASSET_CONDITIONS } from '../model/conditions/contract';
import {
  applyArchetypeSyncToParameters,
  findArchetypeDescriptor,
  inferStructuralArchetype,
  listArchetypesForFamily,
} from '../model/design-styles/archetypes';
import {
  findSharedComponentDescriptor,
  SHARED_COMPONENT_CATALOG,
} from '../model/design-styles/components-catalog';
import type {
  ComponentInstanceDescriptor,
  DesignAvailability,
  DesignStyleId,
  MaterialSlotOverride,
} from '../model/design-styles/contract';
import {
  DESIGN_STYLES,
  evaluateDesignCompatibility,
  getDesignFamilyProfile,
  getDesignStyleDescriptor,
  isValidDesignStyleId,
  resolveDefaultComponentInstances,
  resolveDefaultComponentParameters,
  resolveDefaultDesignParameters,
} from '../model/design-styles/registry';
import { TABLE_GENERATOR_ID } from '../model/families/furniture/table';
import { findPreset, listPresetsForFamily } from '../model/presets';
import {
  buildSavedUserPreset,
  normalizeSavedPresetDescription,
  parseSavedPresetJsonPayload,
  serializeSavedPresetCollectionToJson,
  serializeSavedPresetToJson,
  validateSavedPresetName,
  type SavedUserPreset,
} from '../model/saved-presets';
import {
  DEFAULT_VIEWPORT_SETTINGS,
  type StudioViewportSettings,
} from '../model/settings';
import type { StudioSessionSnapshot } from '../model/studio';
import type {
  AssetExportOutput,
  ExportFormat,
  SessionResetScope,
} from './protocol';

const MAX_HISTORY_ENTRIES = 60;

export type SessionChangeListener = (snapshot: StudioSessionSnapshot) => void;

export interface StudioAgentInstance {
  readonly registry: CommandRegistry;
  readonly generators: GeneratorRegistry;
  getSnapshot(): StudioSessionSnapshot;
  subscribe(listener: SessionChangeListener): () => void;
}

interface DesignSessionMemoryEntry {
  readonly designParameters: ParameterRecord;
  readonly componentInstances: readonly ComponentInstanceDescriptor[];
  readonly componentParameters: Readonly<Record<string, ParameterRecord>>;
  readonly materialOverrides: Readonly<Record<string, MaterialSlotOverride>>;
  readonly structuralArchetype: string;
}

function ok<T>(command: string, data: T, diagnostics: readonly Diagnostic[] = []): CommandResult<T> {
  return { ok: true, command, data, diagnostics };
}

function fail(command: string, diagnostics: readonly Diagnostic[]): CommandResult<null> {
  return { ok: false, command, data: null, diagnostics };
}

function mergeComponentParametersMap(
  base: Readonly<Record<string, ParameterRecord>> | undefined,
  patch: unknown,
): Readonly<Record<string, ParameterRecord>> {
  const result: Record<string, ParameterRecord> = {};
  if (base) {
    for (const [id, block] of Object.entries(base)) {
      result[id] = { ...block };
    }
  }
  if (!isPlainObject(patch)) {
    return result;
  }
  for (const [id, rawBlock] of Object.entries(patch)) {
    if (!isPlainObject(rawBlock)) continue;
    const mergedBlock: Record<string, ParameterValue> = {
      ...(result[id] ?? {}),
    };
    for (const [key, val] of Object.entries(rawBlock)) {
      if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
        mergedBlock[key] = val;
      }
    }
    result[id] = mergedBlock;
  }
  return result;
}

function mergeMaterialOverridesMap(
  base: Readonly<Record<string, MaterialSlotOverride>> | undefined,
  patch: unknown,
): Readonly<Record<string, MaterialSlotOverride>> {
  const result: Record<string, MaterialSlotOverride> = {};
  if (base) {
    for (const [slot, entry] of Object.entries(base)) {
      result[slot] = { ...entry };
    }
  }
  if (!isPlainObject(patch)) {
    return result;
  }
  for (const [slot, rawEntry] of Object.entries(patch)) {
    if (rawEntry === null) {
      delete result[slot];
      continue;
    }
    if (!isPlainObject(rawEntry)) continue;
    const prev = result[slot] ?? {};
    const finishRaw = rawEntry['finish'];
    const validFinish =
      finishRaw === 'matte' || finishRaw === 'satin' || finishRaw === 'gloss' || finishRaw === 'raw'
        ? finishRaw
        : undefined;
    result[slot] = {
      ...prev,
      ...(typeof rawEntry['baseColor'] === 'string' ? { baseColor: rawEntry['baseColor'] } : {}),
      ...(typeof rawEntry['roughness'] === 'number' ? { roughness: rawEntry['roughness'] } : {}),
      ...(typeof rawEntry['metalness'] === 'number' ? { metalness: rawEntry['metalness'] } : {}),
      ...(validFinish !== undefined ? { finish: validFinish } : {}),
      ...(typeof rawEntry['wear'] === 'number' ? { wear: rawEntry['wear'] } : {}),
      ...(typeof rawEntry['rust'] === 'number' ? { rust: rawEntry['rust'] } : {}),
    };
  }
  return result;
}

export function createStudioAgent(
  generators: GeneratorRegistry = createGeneratorRegistry(),
  initialFamilyId = TABLE_GENERATOR_ID,
  initialSavedPresets: readonly SavedUserPreset[] = [],
): StudioAgentInstance {
  const initialFamily = generators.getFamily(initialFamilyId);
  if (!initialFamily) {
    throw new Error(`Initial generator family "${initialFamilyId}" is not registered.`);
  }

  const initialRecipe = initialFamily.createDefaultRecipe(0);
  let lastValidResult: AssetResult = initialFamily.generate(initialRecipe);
  let currentRecipe: AssetRecipe = lastValidResult.recipe;
  let lastDiagnostics: readonly Diagnostic[] = lastValidResult.diagnostics;
  let viewport: StudioViewportSettings = { ...DEFAULT_VIEWPORT_SETTINGS };
  let savedPresets: SavedUserPreset[] = [...initialSavedPresets];
  let activeSavedPresetId: string | null = null;
  let revision = 1;
  let seedCounter = 1;

  const undoStack: AssetRecipe[] = [];
  const redoStack: AssetRecipe[] = [];
  const listeners = new Set<SessionChangeListener>();
  // Remembers design-specific overrides across transactional design switches within the session
  const designSessionMemory = new Map<string, DesignSessionMemoryEntry>();

  const getMemoryKey = (familyId: string, designStyle: DesignStyleId): string =>
    `${familyId}::${designStyle}`;

  const saveCurrentDesignMemory = (): void => {
    designSessionMemory.set(getMemoryKey(currentRecipe.generatorId, currentRecipe.designStyle), {
      designParameters: { ...(currentRecipe.designParameters ?? {}) },
      componentInstances: (currentRecipe.componentInstances ?? []).map((inst) => ({ ...inst })),
      componentParameters: mergeComponentParametersMap(currentRecipe.componentParameters, undefined),
      materialOverrides: mergeMaterialOverridesMap(currentRecipe.materialOverrides, undefined),
      structuralArchetype: currentRecipe.structuralArchetype,
    });
  };

  const getSnapshot = (): StudioSessionSnapshot => ({
    revision,
    activeFamilyId: currentRecipe.generatorId,
    recipe: currentRecipe,
    lastValidResult,
    diagnostics: lastDiagnostics,
    canUndo: undoStack.length > 0,
    canRedo: redoStack.length > 0,
    historyDepth: undoStack.length,
    viewport,
    savedPresets: [...savedPresets],
    activeSavedPresetId,
  });

  const emitChange = (): void => {
    const snap = getSnapshot();
    for (const listener of listeners) {
      listener(snap);
    }
  };

  // Transactional commit: validates candidate, generates candidate asset, and only swaps scene on zero errors.
  const commitRecipe = (
    rawCandidate: unknown,
    recordUndo: boolean,
    extraDiagnostics: readonly Diagnostic[] = [],
  ): { readonly ok: boolean; readonly result: AssetResult | null; readonly diagnostics: readonly Diagnostic[] } => {
    if (!isPlainObject(rawCandidate)) {
      return {
        ok: false,
        result: null,
        diagnostics: [
          {
            code: 'RECIPE_INVALID_PAYLOAD',
            severity: 'error',
            path: '$',
            message: 'A receita enviada para geração está em um formato inválido.',
            hint: 'Forneça um objeto de receita completo com família, semente e parâmetros.',
          },
        ],
      };
    }

    const generatorId = rawCandidate['generatorId'];
    const family = typeof generatorId === 'string' ? generators.getFamily(generatorId) : undefined;
    if (!family) {
      const diag: Diagnostic = {
        code: 'FAMILY_NOT_FOUND',
        severity: 'error',
        path: 'generatorId',
        message: `A família de prop "${String(generatorId)}" ainda não está disponível nesta versão.`,
        hint: 'Escolha uma das famílias implementadas na aba Modelos.',
      };
      lastDiagnostics = [diag];
      emitChange();
      return { ok: false, result: null, diagnostics: [diag] };
    }

    const validation = family.validateRecipe(rawCandidate);
    if (!validation.isValid || !validation.normalizedRecipe) {
      // Preserve last valid scene without destructive mutation!
      lastDiagnostics = validation.diagnostics;
      emitChange();
      return { ok: false, result: null, diagnostics: validation.diagnostics };
    }

    const mergedPriorDiagnostics = [...extraDiagnostics, ...validation.diagnostics];
    const generated = family.generate(validation.normalizedRecipe, mergedPriorDiagnostics);
    const hasGenError = generated.diagnostics.some((d) => d.severity === 'error');
    if (hasGenError) {
      lastDiagnostics = generated.diagnostics;
      emitChange();
      return { ok: false, result: null, diagnostics: generated.diagnostics };
    }

    if (recordUndo) {
      undoStack.push(currentRecipe);
      if (undoStack.length > MAX_HISTORY_ENTRIES) {
        undoStack.shift();
      }
      redoStack.length = 0;
    }

    currentRecipe = generated.recipe;
    lastValidResult = generated;
    lastDiagnostics = generated.diagnostics;
    activeSavedPresetId =
      typeof generated.recipe.presetId === 'string' &&
      savedPresets.some((p) => p.id === generated.recipe.presetId)
        ? generated.recipe.presetId
        : null;
    revision += 1;
    emitChange();
    return { ok: true, result: generated, diagnostics: generated.diagnostics };
  };

  const registry = createCommandRegistry();

  registry.register({
    name: 'catalog.list',
    summary:
      'List all prop categories, implemented and planned families, artistic styles, design styles, asset conditions, shared components, and material presets.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () =>
      ok('catalog.list', {
        categories: PROP_CATEGORIES,
        families: PROP_CATALOG,
        styles: ARTISTIC_STYLES,
        designs: DESIGN_STYLES,
        conditions: ASSET_CONDITIONS,
        components: SHARED_COMPONENT_CATALOG,
        materials: MATERIAL_PRESETS,
      }),
  });

  registry.register({
    name: 'design.list',
    summary: 'List all 35 canonical design styles (neutral + 34 designs) with availability and optional family compatibility.',
    inputSchema: {
      description: 'Optional familyId and availability filters.',
      fields: [
        { name: 'familyId', type: 'string', required: false, description: 'Optional canonical family ID to attach compatibility info.' },
        { name: 'availability', type: 'string', required: false, description: 'Optional filter: implemented | experimental | planned | unsupported.' },
      ],
    },
    execute: (rawInput) => {
      const inputObj = isPlainObject(rawInput) ? rawInput : {};
      const familyId = typeof inputObj['familyId'] === 'string' ? inputObj['familyId'] : undefined;
      if (familyId && !generators.hasFamily(familyId)) {
        return fail('design.list', [
          {
            code: 'FAMILY_NOT_FOUND',
            severity: 'error',
            path: 'familyId',
            message: `A família "${familyId}" não existe no catálogo.`,
            hint: 'Informe uma família implementada (ex.: furniture.chair) ou omita familyId.',
          },
        ]);
      }
      const availabilityFilter =
        typeof inputObj['availability'] === 'string'
          ? (inputObj['availability'] as DesignAvailability)
          : undefined;

      const filtered = availabilityFilter
        ? DESIGN_STYLES.filter((entry) => entry.availability === availabilityFilter)
        : DESIGN_STYLES;

      const designs = filtered.map((entry) => ({
        ...entry,
        ...(familyId ? { compatibility: evaluateDesignCompatibility(familyId, entry.id) } : {}),
      }));

      return ok('design.list', {
        totalCount: designs.length,
        designs,
      });
    },
  });

  registry.register({
    name: 'design.describe',
    summary: 'Return full contract details for a specific design style and optional compatibility report for a family.',
    inputSchema: {
      description: 'Specify designStyle and optional familyId.',
      fields: [
        { name: 'designStyle', type: 'string', required: true, description: 'Canonical DesignStyleId (e.g. atompunk, steampunk, neutral).' },
        { name: 'familyId', type: 'string', required: false, description: 'Optional familyId for compatibility evaluation.' },
      ],
    },
    execute: (rawInput) => {
      const rawDesign = isPlainObject(rawInput) ? rawInput['designStyle'] : undefined;
      if (!isValidDesignStyleId(rawDesign)) {
        return fail('design.describe', [
          {
            code: 'DESIGN_STYLE_UNKNOWN',
            severity: 'error',
            path: 'designStyle',
            message: `O estilo de design "${String(rawDesign)}" não existe no catálogo oficial.`,
            hint: 'Use design.list para consultar os identificadores válidos (ex.: neutral, atompunk, steampunk).',
          },
        ]);
      }
      const descriptor = getDesignStyleDescriptor(rawDesign);
      const familyId =
        isPlainObject(rawInput) && typeof rawInput['familyId'] === 'string'
          ? rawInput['familyId']
          : undefined;
      if (familyId && !generators.hasFamily(familyId)) {
        return fail('design.describe', [
          {
            code: 'FAMILY_NOT_FOUND',
            severity: 'error',
            path: 'familyId',
            message: `A família "${familyId}" não existe no catálogo.`,
            hint: 'Informe uma família válida ou omita familyId.',
          },
        ]);
      }
      return ok('design.describe', {
        descriptor,
        ...(familyId ? { compatibility: evaluateDesignCompatibility(familyId, rawDesign) } : {}),
      });
    },
  });

  registry.register({
    name: 'design.compatibility',
    summary: 'Evaluate availability, conceptual compatibility, supported archetypes, and fallback suggestions for a (familyId, designStyle) pair.',
    inputSchema: {
      description: 'Specify familyId and designStyle.',
      fields: [
        { name: 'familyId', type: 'string', required: true, description: 'Canonical generatorId.' },
        { name: 'designStyle', type: 'string', required: true, description: 'Canonical DesignStyleId.' },
      ],
    },
    execute: (rawInput) => {
      const familyId = isPlainObject(rawInput) ? rawInput['familyId'] : undefined;
      const designStyle = isPlainObject(rawInput) ? rawInput['designStyle'] : undefined;
      if (typeof familyId !== 'string' || !generators.hasFamily(familyId)) {
        return fail('design.compatibility', [
          {
            code: 'FAMILY_NOT_FOUND',
            severity: 'error',
            path: 'familyId',
            message: `A família "${String(familyId)}" não está registrada no estúdio.`,
            hint: 'Use catalog.list para ver as famílias implementadas.',
          },
        ]);
      }
      if (!isValidDesignStyleId(designStyle)) {
        return fail('design.compatibility', [
          {
            code: 'DESIGN_STYLE_UNKNOWN',
            severity: 'error',
            path: 'designStyle',
            message: `O estilo de design "${String(designStyle)}" não é reconhecido.`,
            hint: 'Use design.list para listar os 35 designs registrados.',
          },
        ]);
      }
      return ok('design.compatibility', evaluateDesignCompatibility(familyId, designStyle));
    },
  });

  registry.register({
    name: 'archetype.list',
    summary: 'List structural archetypes available for a prop family, optionally filtered by designStyle.',
    inputSchema: {
      description: 'Optional familyId and designStyle.',
      fields: [
        { name: 'familyId', type: 'string', required: false, description: 'Defaults to active family.' },
        { name: 'designStyle', type: 'string', required: false, description: 'Optional designStyle filter.' },
      ],
    },
    execute: (rawInput) => {
      const inputObj = isPlainObject(rawInput) ? rawInput : {};
      const familyId =
        typeof inputObj['familyId'] === 'string' ? inputObj['familyId'] : currentRecipe.generatorId;
      if (!generators.hasFamily(familyId)) {
        return fail('archetype.list', [
          {
            code: 'FAMILY_NOT_FOUND',
            severity: 'error',
            path: 'familyId',
            message: `A família "${familyId}" não está registrada.`,
            hint: 'Informe uma família válida ou omita familyId para usar a família ativa.',
          },
        ]);
      }
      const rawDesign = inputObj['designStyle'];
      if (rawDesign !== undefined && !isValidDesignStyleId(rawDesign)) {
        return fail('archetype.list', [
          {
            code: 'DESIGN_STYLE_UNKNOWN',
            severity: 'error',
            path: 'designStyle',
            message: `O design "${String(rawDesign)}" não existe.`,
            hint: 'Use neutral, atompunk ou steampunk.',
          },
        ]);
      }
      const designFilter = isValidDesignStyleId(rawDesign) ? rawDesign : undefined;
      return ok('archetype.list', {
        familyId,
        ...(designFilter ? { designStyle: designFilter } : {}),
        archetypes: listArchetypesForFamily(familyId, designFilter),
      });
    },
  });

  registry.register({
    name: 'component.list',
    summary: 'List the reusable shared component catalog and the component instances currently attached to the active recipe.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () =>
      ok('component.list', {
        catalog: SHARED_COMPONENT_CATALOG,
        activeInstances: currentRecipe.componentInstances ?? [],
        componentParameters: currentRecipe.componentParameters ?? {},
      }),
  });

  registry.register({
    name: 'component.describe',
    summary: 'Describe a shared reusable component type, its declarative parameter schema, and compatible sockets.',
    inputSchema: {
      description: 'Component type identifier.',
      fields: [{ name: 'type', type: 'string', required: true, description: 'Shared component type (e.g. gear, tube, valve, analog-dial, light-strip, perimeter-trim, pedestal-support).' }],
    },
    execute: (rawInput) => {
      const rawType = isPlainObject(rawInput) ? rawInput['type'] : undefined;
      const descriptor = typeof rawType === 'string' ? findSharedComponentDescriptor(rawType) : undefined;
      if (!descriptor) {
        return fail('component.describe', [
          {
            code: 'COMPONENT_TYPE_UNKNOWN',
            severity: 'error',
            path: 'type',
            message: `O componente compartilhado "${String(rawType)}" não existe no catálogo.`,
            hint: 'Use component.list para listar os componentes reutilizáveis disponíveis.',
          },
        ]);
      }
      return ok('component.describe', descriptor);
    },
  });

  registry.register({
    name: 'component.attach',
    summary: 'Attach a new reusable component instance to the active recipe transactionally.',
    inputSchema: {
      description: 'Instance ID, shared component type, attachment socket ID, and optional initial parameters.',
      fields: [
        { name: 'id', type: 'string', required: true, description: 'Unique instance identifier on this recipe.' },
        { name: 'type', type: 'string', required: true, description: 'Shared component type ID.' },
        { name: 'attachmentId', type: 'string', required: true, description: 'Target internal socket or anchor ID.' },
        { name: 'enabled', type: 'boolean', required: false, description: 'Initial enabled state (default true).' },
        { name: 'parameters', type: 'object', required: false, description: 'Optional parameter overrides for the component.' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput)) {
        return fail('component.attach', [
          {
            code: 'COMPONENT_ATTACH_INVALID_INPUT',
            severity: 'error',
            path: '$',
            message: 'Informe um objeto com id, type e attachmentId para acoplar um componente.',
            hint: 'Exemplo: { id: "extra-gear", type: "gear", attachmentId: "side-panel" }.',
          },
        ]);
      }
      const id = typeof rawInput['id'] === 'string' ? rawInput['id'].trim() : '';
      const type = typeof rawInput['type'] === 'string' ? rawInput['type'].trim() : '';
      const attachmentId =
        typeof rawInput['attachmentId'] === 'string' ? rawInput['attachmentId'].trim() : '';

      if (id.length === 0 || attachmentId.length === 0) {
        return fail('component.attach', [
          {
            code: 'COMPONENT_ATTACH_MISSING_FIELDS',
            severity: 'error',
            path: id.length === 0 ? 'id' : 'attachmentId',
            message: 'Os campos "id" e "attachmentId" são obrigatórios para acoplar um componente.',
            hint: 'Escolha um identificador único e um ponto de encaixe válido da peça.',
          },
        ]);
      }
      const descriptor = findSharedComponentDescriptor(type);
      if (!descriptor) {
        return fail('component.attach', [
          {
            code: 'COMPONENT_TYPE_UNKNOWN',
            severity: 'error',
            path: 'type',
            message: `O tipo de componente "${type}" não está registrado na biblioteca compartilhada.`,
            hint: 'Use component.list para ver os tipos suportados (gear, tube, valve, analog-dial, light-strip, perimeter-trim, pedestal-support).',
          },
        ]);
      }

      const existing = currentRecipe.componentInstances ?? [];
      if (existing.some((inst) => inst.id === id)) {
        return fail('component.attach', [
          {
            code: 'COMPONENT_DUPLICATE_ID',
            severity: 'error',
            path: 'id',
            message: `Já existe um componente com o identificador "${id}" nesta receita.`,
            hint: 'Escolha outro "id" ou use component.toggle / recipe.patch para editar o componente existente.',
          },
        ]);
      }

      const defaults: Record<string, ParameterValue> = {};
      for (const def of descriptor.schema) {
        defaults[def.key] = def.defaultValue;
      }
      const userParams = isPlainObject(rawInput['parameters']) ? rawInput['parameters'] : {};
      for (const [k, v] of Object.entries(userParams)) {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          defaults[k] = v;
        }
      }

      const nextInstances: readonly ComponentInstanceDescriptor[] = [
        ...existing,
        {
          id,
          type: descriptor.type,
          version: descriptor.version,
          attachmentId,
          enabled: typeof rawInput['enabled'] === 'boolean' ? rawInput['enabled'] : true,
          isRequired: false,
        },
      ];
      const nextCompParams = mergeComponentParametersMap(currentRecipe.componentParameters, {
        [id]: defaults,
      });

      const outcome = commitRecipe(
        {
          ...currentRecipe,
          componentInstances: nextInstances,
          componentParameters: nextCompParams,
        },
        true,
      );
      return outcome.ok && outcome.result
        ? ok('component.attach', outcome.result, outcome.diagnostics)
        : fail('component.attach', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'component.remove',
    summary: 'Remove an optional component instance from the active recipe transactionally.',
    inputSchema: {
      description: 'Target instanceId to remove.',
      fields: [{ name: 'instanceId', type: 'string', required: true, description: 'Instance ID to remove.' }],
    },
    execute: (rawInput) => {
      const instanceId =
        isPlainObject(rawInput) && typeof rawInput['instanceId'] === 'string'
          ? rawInput['instanceId'].trim()
          : '';
      const existing = currentRecipe.componentInstances ?? [];
      const found = existing.find((inst) => inst.id === instanceId);
      if (!found) {
        return fail('component.remove', [
          {
            code: 'COMPONENT_INSTANCE_NOT_FOUND',
            severity: 'error',
            path: 'instanceId',
            message: `O componente "${instanceId}" não foi encontrado na receita atual.`,
            hint: 'Use component.list para ver os módulos ativos deste modelo.',
          },
        ]);
      }
      if (found.isRequired) {
        return fail('component.remove', [
          {
            code: 'COMPONENT_REQUIRED_CANNOT_REMOVE',
            severity: 'error',
            path: `componentInstances.${instanceId}`,
            message: `O componente "${instanceId}" é obrigatório para o design atual e não pode ser removido.`,
            hint: 'Ajuste os parâmetros do componente ou troque o estilo de design se desejar outra arquitetura.',
          },
        ]);
      }

      const nextInstances = existing.filter((inst) => inst.id !== instanceId);
      const nextCompParams: Record<string, ParameterRecord> = {};
      if (currentRecipe.componentParameters) {
        for (const [k, v] of Object.entries(currentRecipe.componentParameters)) {
          if (k !== instanceId) {
            nextCompParams[k] = { ...v };
          }
        }
      }

      const outcome = commitRecipe(
        {
          ...currentRecipe,
          componentInstances: nextInstances,
          componentParameters: nextCompParams,
        },
        true,
      );
      return outcome.ok && outcome.result
        ? ok('component.remove', outcome.result, outcome.diagnostics)
        : fail('component.remove', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'component.toggle',
    summary: 'Enable or disable an optional component instance on the active recipe without deleting its saved parameters.',
    inputSchema: {
      description: 'Instance ID and optional explicit enabled boolean.',
      fields: [
        { name: 'instanceId', type: 'string', required: true, description: 'Component instance ID.' },
        { name: 'enabled', type: 'boolean', required: false, description: 'Explicit boolean; toggles when omitted.' },
      ],
    },
    execute: (rawInput) => {
      const instanceId =
        isPlainObject(rawInput) && typeof rawInput['instanceId'] === 'string'
          ? rawInput['instanceId'].trim()
          : '';
      const existing = currentRecipe.componentInstances ?? [];
      const found = existing.find((inst) => inst.id === instanceId);
      if (!found) {
        return fail('component.toggle', [
          {
            code: 'COMPONENT_INSTANCE_NOT_FOUND',
            severity: 'error',
            path: 'instanceId',
            message: `O módulo "${instanceId}" não existe na receita atual.`,
            hint: 'Use component.list para conferir os módulos disponíveis para o design ativo.',
          },
        ]);
      }

      const nextEnabled =
        isPlainObject(rawInput) && typeof rawInput['enabled'] === 'boolean'
          ? rawInput['enabled']
          : !found.enabled;

      if (!nextEnabled && found.isRequired) {
        return fail('component.toggle', [
          {
            code: 'COMPONENT_REQUIRED_CANNOT_DISABLE',
            severity: 'error',
            path: `componentInstances.${instanceId}`,
            message: `O módulo "${instanceId}" é estruturalmente obrigatório e não pode ser desativado.`,
            hint: 'Você pode personalizar os parâmetros dele ou trocar o estilo de design.',
          },
        ]);
      }

      const nextInstances = existing.map((inst) =>
        inst.id === instanceId ? { ...inst, enabled: nextEnabled } : inst,
      );

      const outcome = commitRecipe(
        {
          ...currentRecipe,
          componentInstances: nextInstances,
        },
        true,
      );
      return outcome.ok && outcome.result
        ? ok('component.toggle', outcome.result, outcome.diagnostics)
        : fail('component.toggle', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'family.describe',
    summary:
      'Describe a registered prop family including its base schema, JSON-serializable effective schema, archetypes, design compatibility, active components, and presets.',
    inputSchema: {
      description: 'Specify familyId and optional recipe context.',
      fields: [
        { name: 'familyId', type: 'string', required: true, description: 'Canonical generatorId (e.g. furniture.table).' },
        { name: 'recipe', type: 'object', required: false, description: 'Optional AssetRecipe to compose effectiveSchema against.' },
      ],
    },
    execute: (rawInput) => {
      const familyId = isPlainObject(rawInput) ? rawInput['familyId'] : undefined;
      if (typeof familyId !== 'string') {
        return fail('family.describe', [
          { code: 'INPUT_MISSING_FAMILY_ID', severity: 'error', path: 'familyId', message: 'familyId string is required.' },
        ]);
      }
      const family = generators.getFamily(familyId);
      if (!family) {
        return fail('family.describe', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'familyId', message: `Family "${familyId}" is not registered.` },
        ]);
      }

      let contextRecipe: AssetRecipe =
        currentRecipe.generatorId === family.id ? currentRecipe : family.createDefaultRecipe(0);
      if (isPlainObject(rawInput) && isPlainObject(rawInput['recipe'])) {
        const validated = family.validateRecipe(rawInput['recipe']);
        if (validated.isValid && validated.normalizedRecipe) {
          contextRecipe = validated.normalizedRecipe;
        }
      }

      const presets = listPresetsForFamily(family.id);
      const activePreset = contextRecipe.presetId
        ? presets.find((p) => p.id === contextRecipe.presetId)
        : undefined;
      const composed = composeEffectiveSchema(
        contextRecipe,
        family.schema,
        family.defaultParameters,
        activePreset?.parameters,
      );

      return ok(
        'family.describe',
        {
          id: family.id,
          version: family.version,
          name: family.name,
          schema: family.schema,
          effectiveSchema: composed.entries,
          defaultParameters: family.defaultParameters,
          archetypes: listArchetypesForFamily(family.id, contextRecipe.designStyle),
          allArchetypes: listArchetypesForFamily(family.id),
          designStyles: DESIGN_STYLES.map((design) =>
            evaluateDesignCompatibility(family.id, design.id),
          ),
          activeComponents: contextRecipe.componentInstances ?? [],
          presets,
        },
        composed.diagnostics,
      );
    },
  });

  registry.register({
    name: 'preset.list',
    summary: 'List declarative presets for a given family or the active family.',
    inputSchema: {
      description: 'Optional familyId filter.',
      fields: [{ name: 'familyId', type: 'string', required: false, description: 'Filter presets by family ID.' }],
    },
    execute: (rawInput) => {
      const requestedFamily =
        isPlainObject(rawInput) && typeof rawInput['familyId'] === 'string'
          ? rawInput['familyId']
          : currentRecipe.generatorId;
      if (!generators.hasFamily(requestedFamily)) {
        return fail('preset.list', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'familyId', message: `Unknown family "${requestedFamily}".` },
        ]);
      }
      return ok('preset.list', {
        familyId: requestedFamily,
        presets: listPresetsForFamily(requestedFamily),
      });
    },
  });

  registry.register({
    name: 'preset.apply',
    summary: 'Apply a named preset recipe (V2) to the active or specified family and regenerate the asset.',
    inputSchema: {
      description: 'Target presetId and optional familyId.',
      fields: [
        { name: 'presetId', type: 'string', required: true, description: 'Preset identifier.' },
        { name: 'familyId', type: 'string', required: false, description: 'Optional family identifier.' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput) || typeof rawInput['presetId'] !== 'string') {
        return fail('preset.apply', [
          { code: 'INPUT_MISSING_PRESET_ID', severity: 'error', path: 'presetId', message: 'presetId string is required.' },
        ]);
      }
      const familyId =
        typeof rawInput['familyId'] === 'string' ? rawInput['familyId'] : currentRecipe.generatorId;
      const family = generators.getFamily(familyId);
      if (!family) {
        return fail('preset.apply', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'familyId', message: `Unknown family "${familyId}".` },
        ]);
      }
      const preset = findPreset(familyId, rawInput['presetId']);
      if (!preset) {
        return fail('preset.apply', [
          {
            code: 'PRESET_NOT_FOUND',
            severity: 'error',
            path: 'presetId',
            message: `Preset "${rawInput['presetId']}" does not exist for family "${familyId}".`,
          },
        ]);
      }

      const base = family.createDefaultRecipe(currentRecipe.lod, preset.seed);
      const mergedParams = {
        ...family.defaultParameters,
        ...preset.parameters,
      } as ParameterRecord;
      const designDesc = getDesignStyleDescriptor(preset.designStyle);
      const structuralArchetype =
        preset.structuralArchetype ??
        inferStructuralArchetype(familyId, mergedParams, preset.designStyle);

      const nextRecipe: AssetRecipe = {
        ...base,
        designStyle: preset.designStyle,
        designStyleVersion: designDesc.version,
        artisticStyle: preset.artisticStyle,
        structuralArchetype,
        condition: preset.condition ?? 'factory-new',
        presetId: preset.id,
        lockedParameters: [],
        parameters: mergedParams,
        designParameters: {
          ...resolveDefaultDesignParameters(preset.designStyle),
          ...(preset.designParameters ?? {}),
        },
        componentInstances:
          preset.componentInstances ?? resolveDefaultComponentInstances(preset.designStyle, familyId),
        componentParameters: mergeComponentParametersMap(
          resolveDefaultComponentParameters(preset.designStyle, familyId),
          preset.componentParameters,
        ),
        materialOverrides: preset.materialOverrides ? { ...preset.materialOverrides } : {},
      };

      const outcome = commitRecipe(nextRecipe, true);
      return outcome.ok && outcome.result
        ? ok('preset.apply', outcome.result, outcome.diagnostics)
        : fail('preset.apply', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'recipe.create',
    summary: 'Switch to a registered family with its default recipe and generate the asset.',
    inputSchema: {
      description: 'Create a fresh recipe for a prop family.',
      fields: [
        { name: 'familyId', type: 'string', required: true, description: 'Canonical generatorId.' },
        { name: 'seed', type: 'string', required: false, description: 'Optional initial seed.' },
        { name: 'lod', type: 'number', required: false, description: 'Optional LOD level (0, 1, or 2).' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput) || typeof rawInput['familyId'] !== 'string') {
        return fail('recipe.create', [
          { code: 'INPUT_MISSING_FAMILY_ID', severity: 'error', path: 'familyId', message: 'familyId string is required.' },
        ]);
      }
      const family = generators.getFamily(rawInput['familyId']);
      if (!family) {
        return fail('recipe.create', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'familyId', message: `Family "${rawInput['familyId']}" is not registered.` },
        ]);
      }
      const lod = rawInput['lod'] === 0 || rawInput['lod'] === 1 || rawInput['lod'] === 2 ? rawInput['lod'] : 0;
      const seed = typeof rawInput['seed'] === 'string' ? rawInput['seed'] : undefined;
      const recipe = family.createDefaultRecipe(lod, seed);
      const outcome = commitRecipe(recipe, true);
      return outcome.ok && outcome.result
        ? ok('recipe.create', outcome.result, outcome.diagnostics)
        : fail('recipe.create', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'recipe.validate',
    summary: 'Validate an unknown recipe object structurally and semantically without mutating session state.',
    inputSchema: {
      description: 'Pass a recipe object to validate.',
      fields: [{ name: 'recipe', type: 'object', required: true, description: 'Candidate AssetRecipe payload.' }],
    },
    execute: (rawInput) => {
      const candidate = isPlainObject(rawInput) && 'recipe' in rawInput ? rawInput['recipe'] : rawInput;
      if (!isPlainObject(candidate)) {
        return fail('recipe.validate', [
          { code: 'RECIPE_NOT_OBJECT', severity: 'error', path: '$', message: 'Recipe must be an object.' },
        ]);
      }
      const familyId = candidate['generatorId'];
      const family = typeof familyId === 'string' ? generators.getFamily(familyId) : undefined;
      if (!family) {
        return fail('recipe.validate', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'generatorId', message: `Unknown family "${String(familyId)}".` },
        ]);
      }
      const validation = family.validateRecipe(candidate);
      return validation.isValid && validation.normalizedRecipe
        ? ok('recipe.validate', { isValid: true, recipe: validation.normalizedRecipe }, validation.diagnostics)
        : fail('recipe.validate', validation.diagnostics);
    },
  });

  registry.register({
    name: 'recipe.migrate',
    summary: 'Deterministically migrate a Recipe V1 (or partial V2) payload to canonical Recipe V2 without mutating session state.',
    inputSchema: {
      description: 'Pass a raw recipe payload to migrate.',
      fields: [{ name: 'recipe', type: 'object', required: true, description: 'Raw V1 or V2 recipe object.' }],
    },
    execute: (rawInput) => {
      const rawCandidate = isPlainObject(rawInput) && 'recipe' in rawInput ? rawInput['recipe'] : rawInput;
      const migration = migrateRecipePayloadToV2(rawCandidate);
      if (!migration.ok || !migration.migratedPayload) {
        return fail('recipe.migrate', migration.diagnostics);
      }

      const generatorId = migration.migratedPayload['generatorId'];
      const family = typeof generatorId === 'string' ? generators.getFamily(generatorId) : undefined;
      if (family) {
        const validation = family.validateRecipe(migration.migratedPayload);
        if (!validation.isValid || !validation.normalizedRecipe) {
          return fail('recipe.migrate', [...migration.diagnostics, ...validation.diagnostics]);
        }
        return ok<unknown>(
          'recipe.migrate',
          {
            migratedFromVersion: migration.migratedFromVersion,
            recipe: validation.normalizedRecipe,
            notes: migration.notes,
          },
          [...migration.diagnostics, ...validation.diagnostics],
        );
      }

      return ok<unknown>(
        'recipe.migrate',
        {
          migratedFromVersion: migration.migratedFromVersion,
          recipe: migration.migratedPayload,
          notes: migration.notes,
        },
        migration.diagnostics,
      );
    },
  });

  registry.register({
    name: 'recipe.resolve',
    summary:
      'Pure dry-run resolution: validate, compose effective schema, and compute assembly plan without mutating studio session state.',
    inputSchema: {
      description: 'Optional recipe object; defaults to active session recipe.',
      fields: [{ name: 'recipe', type: 'object', required: false, description: 'Optional candidate recipe.' }],
    },
    execute: (rawInput) => {
      const candidate =
        isPlainObject(rawInput) && rawInput['recipe'] !== undefined
          ? rawInput['recipe']
          : currentRecipe;

      if (!isPlainObject(candidate)) {
        return fail('recipe.resolve', [
          {
            code: 'RECIPE_NOT_OBJECT',
            severity: 'error',
            path: '$',
            message: 'A receita fornecida para resolução não é um objeto válido.',
            hint: 'Forneça um objeto AssetRecipe completo ou omita o parâmetro para inspecionar a receita ativa.',
          },
        ]);
      }

      const familyId = candidate['generatorId'];
      const family = typeof familyId === 'string' ? generators.getFamily(familyId) : undefined;
      if (!family) {
        return fail('recipe.resolve', [
          {
            code: 'FAMILY_NOT_FOUND',
            severity: 'error',
            path: 'generatorId',
            message: `A família "${String(familyId)}" não está registrada no estúdio.`,
            hint: 'Use catalog.list para ver as famílias suportadas.',
          },
        ]);
      }

      const validation = family.validateRecipe(candidate);
      if (!validation.isValid || !validation.normalizedRecipe) {
        return fail('recipe.resolve', validation.diagnostics);
      }

      const generated = family.generate(validation.normalizedRecipe, validation.diagnostics);
      const activePreset = generated.recipe.presetId
        ? findPreset(family.id, generated.recipe.presetId)
        : undefined;
      const composed = composeEffectiveSchema(
        generated.recipe,
        family.schema,
        family.defaultParameters,
        activePreset?.parameters,
      );

      return ok(
        'recipe.resolve',
        {
          recipe: generated.recipe,
          effectiveSchema: composed.entries,
          assemblyPlan: generated.metadata.assemblyPlan,
          generationContext: generated.metadata.generationContext,
          internalSockets: generated.metadata.internalSockets ?? [],
          metrics: generated.metrics,
        },
        [...generated.diagnostics, ...composed.diagnostics],
      );
    },
  });

  registry.register({
    name: 'recipe.switchDesign',
    summary:
      'Transactionally switch the active recipe to another designStyle while preserving shared dimensions, locks, artisticStyle, condition, and per-design session memory.',
    inputSchema: {
      description: 'Target designStyle and optional preserveOverrides / structuralArchetype.',
      fields: [
        { name: 'designStyle', type: 'string', required: true, description: 'Canonical DesignStyleId (e.g. neutral, atompunk, steampunk).' },
        { name: 'preserveOverrides', type: 'boolean', required: false, description: 'Restore previous session overrides for the target design when available (default true).' },
        { name: 'structuralArchetype', type: 'string', required: false, description: 'Optional target structural archetype override.' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput) || typeof rawInput['designStyle'] !== 'string') {
        return fail('recipe.switchDesign', [
          {
            code: 'DESIGN_SWITCH_MISSING_ID',
            severity: 'error',
            path: 'designStyle',
            message: 'Informe o estilo de design de destino em "designStyle".',
            hint: 'Exemplos disponíveis: neutral, atompunk, steampunk.',
          },
        ]);
      }

      const targetDesignRaw = rawInput['designStyle'];
      if (!isValidDesignStyleId(targetDesignRaw)) {
        return fail('recipe.switchDesign', [
          {
            code: 'DESIGN_STYLE_UNKNOWN',
            severity: 'error',
            path: 'designStyle',
            message: `O estilo de design "${targetDesignRaw}" não existe no catálogo oficial.`,
            hint: 'Use design.list para consultar os estilos válidos (implementados: neutral, atompunk, steampunk).',
          },
        ]);
      }

      const familyId = currentRecipe.generatorId;
      const compat = evaluateDesignCompatibility(familyId, targetDesignRaw);
      if (!compat.isGeneratable) {
        const diag: Diagnostic = {
          code: 'DESIGN_STYLE_NOT_IMPLEMENTED',
          severity: 'error',
          path: 'designStyle',
          message: compat.reason,
          hint: `Escolha um design implementado para esta família: ${compat.suggestedAlternativeDesigns.join(', ')}.`,
        };
        lastDiagnostics = [diag];
        emitChange();
        return fail('recipe.switchDesign', [diag]);
      }

      if (targetDesignRaw === currentRecipe.designStyle) {
        return ok('recipe.switchDesign', lastValidResult, []);
      }

      // Persist overrides of the outgoing design in session memory for lossless round-trip switching
      saveCurrentDesignMemory();

      const preserveOverrides = rawInput['preserveOverrides'] !== false;
      const remembered = preserveOverrides
        ? designSessionMemory.get(getMemoryKey(familyId, targetDesignRaw))
        : undefined;

      const targetDescriptor = getDesignStyleDescriptor(targetDesignRaw);
      const lockedSet = new Set(currentRecipe.lockedParameters);
      const infoDiagnostics: Diagnostic[] = [];

      const requestedArchetype =
        typeof rawInput['structuralArchetype'] === 'string' &&
        rawInput['structuralArchetype'].trim().length > 0
          ? rawInput['structuralArchetype'].trim()
          : undefined;

      let nextArchetype =
        requestedArchetype ?? remembered?.structuralArchetype ?? currentRecipe.structuralArchetype;

      let nextParameters: ParameterRecord = { ...currentRecipe.parameters };

      if (
        compat.supportedArchetypes.length > 0 &&
        !compat.supportedArchetypes.includes(nextArchetype)
      ) {
        const previousArchetype = nextArchetype;
        nextArchetype = compat.defaultArchetype;
        nextParameters = applyArchetypeSyncToParameters(
          familyId,
          nextArchetype,
          nextParameters,
          lockedSet,
        );
        infoDiagnostics.push({
          code: 'DESIGN_ARCHETYPE_ADAPTED',
          severity: 'info',
          path: 'structuralArchetype',
          message: `Arquétipo estrutural ajustado de "${previousArchetype}" para "${nextArchetype}" para manter compatibilidade com ${targetDescriptor.label}.`,
          hint: 'Você pode selecionar outro arquétipo compatível na aba Geometria.',
        });
      } else if (requestedArchetype || (remembered && remembered.structuralArchetype !== currentRecipe.structuralArchetype)) {
        nextParameters = applyArchetypeSyncToParameters(
          familyId,
          nextArchetype,
          nextParameters,
          lockedSet,
        );
      }

      const nextDesignParameters = remembered
        ? { ...resolveDefaultDesignParameters(targetDesignRaw), ...remembered.designParameters }
        : resolveDefaultDesignParameters(targetDesignRaw);

      const nextComponentInstances = remembered
        ? remembered.componentInstances.map((inst) => ({ ...inst }))
        : resolveDefaultComponentInstances(targetDesignRaw, familyId);

      const nextComponentParameters = remembered
        ? mergeComponentParametersMap(
            resolveDefaultComponentParameters(targetDesignRaw, familyId),
            remembered.componentParameters,
          )
        : resolveDefaultComponentParameters(targetDesignRaw, familyId);

      const nextMaterialOverrides = remembered
        ? mergeMaterialOverridesMap(remembered.materialOverrides, undefined)
        : mergeMaterialOverridesMap(currentRecipe.materialOverrides, undefined);

      const candidate: AssetRecipe = {
        ...currentRecipe,
        designStyle: targetDesignRaw,
        designStyleVersion: targetDescriptor.version,
        structuralArchetype: nextArchetype,
        parameters: nextParameters,
        designParameters: nextDesignParameters,
        componentInstances: nextComponentInstances,
        componentParameters: nextComponentParameters,
        materialOverrides: nextMaterialOverrides,
      };

      const outcome = commitRecipe(candidate, true, infoDiagnostics);
      return outcome.ok && outcome.result
        ? ok('recipe.switchDesign', outcome.result, outcome.diagnostics)
        : fail('recipe.switchDesign', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'recipe.patch',
    summary:
      'Patch seed, artisticStyle, designStyle, structuralArchetype, condition, LOD, locks, parameters, designParameters, components, or materialOverrides transactionally.',
    inputSchema: {
      description: 'Partial V2 recipe update object.',
      fields: [
        { name: 'seed', type: 'string', required: false, description: 'New seed string.' },
        { name: 'artisticStyle', type: 'string', required: false, description: 'Official artistic representation style ID.' },
        { name: 'designStyle', type: 'string', required: false, description: 'Official design style ID.' },
        { name: 'structuralArchetype', type: 'string', required: false, description: 'Structural archetype ID for the active family.' },
        { name: 'condition', type: 'string', required: false, description: 'Asset conservation condition ID.' },
        { name: 'style', type: 'string', required: false, description: 'Deprecated V1 alias mapped deterministically when artisticStyle is omitted.' },
        { name: 'lod', type: 'number', required: false, description: 'LOD 0, 1, or 2.' },
        { name: 'lockedParameters', type: 'array', required: false, description: 'Parameter keys locked from randomization.' },
        { name: 'parameters', type: 'object', required: false, description: 'Partial family parameter overrides.' },
        { name: 'designParameters', type: 'object', required: false, description: 'Partial design-specific parameter overrides.' },
        { name: 'componentInstances', type: 'array', required: false, description: 'Updated component instance list.' },
        { name: 'componentParameters', type: 'object', required: false, description: 'Partial component parameter overrides keyed by instanceId.' },
        { name: 'materialOverrides', type: 'object', required: false, description: 'Per-slot material overrides.' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput)) {
        return fail('recipe.patch', [
          { code: 'PATCH_INVALID_INPUT', severity: 'error', path: '$', message: 'Patch input must be an object.' },
        ]);
      }

      const family = generators.getFamily(currentRecipe.generatorId);
      const lockedList = Array.isArray(rawInput['lockedParameters'])
        ? (rawInput['lockedParameters'].filter((k): k is string => typeof k === 'string'))
        : currentRecipe.lockedParameters;
      const lockedSet = new Set(lockedList);

      const patchParams = isPlainObject(rawInput['parameters']) ? rawInput['parameters'] : {};
      let mergedParams: Record<string, unknown> = {
        ...currentRecipe.parameters,
        ...patchParams,
      };

      // Delegate family-specific parameter coupling/normalization cleanly to the family descriptor
      if (family?.normalizePatch) {
        const typedMerged: Record<string, ParameterValue> = {};
        for (const [k, v] of Object.entries(mergedParams)) {
          if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
            typedMerged[k] = v;
          }
        }
        const typedPatch: Partial<Record<string, ParameterValue>> = {};
        for (const [k, v] of Object.entries(patchParams)) {
          if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
            typedPatch[k] = v;
          }
        }
        family.normalizePatch(typedMerged, typedPatch, lockedSet);
        mergedParams = { ...mergedParams, ...typedMerged };
      }

      let nextArtisticStyle: unknown = currentRecipe.artisticStyle;
      let nextDesignStyle: unknown = currentRecipe.designStyle;
      let nextDesignVersion = currentRecipe.designStyleVersion;

      if (rawInput['artisticStyle'] !== undefined) {
        nextArtisticStyle = rawInput['artisticStyle'];
      } else if (rawInput['style'] !== undefined) {
        const mapped = mapLegacyStyleToDimensions(rawInput['style']);
        if (mapped.ok) {
          nextArtisticStyle = mapped.artisticStyle;
          if (rawInput['designStyle'] === undefined && mapped.wasLegacyDesignAlias) {
            nextDesignStyle = mapped.designStyle;
          }
        } else {
          nextArtisticStyle = rawInput['style'];
        }
      }

      if (rawInput['designStyle'] !== undefined) {
        nextDesignStyle = rawInput['designStyle'];
      }
      if (isValidDesignStyleId(nextDesignStyle)) {
        nextDesignVersion = getDesignStyleDescriptor(nextDesignStyle).version;
      }

      let nextArchetype = currentRecipe.structuralArchetype;
      if (typeof rawInput['structuralArchetype'] === 'string') {
        nextArchetype = rawInput['structuralArchetype'];
        if (findArchetypeDescriptor(currentRecipe.generatorId, nextArchetype)) {
          const synced = applyArchetypeSyncToParameters(
            currentRecipe.generatorId,
            nextArchetype,
            mergedParams as ParameterRecord,
            lockedSet,
          );
          mergedParams = { ...synced };
        }
      }

      const nextDesignParams = isPlainObject(rawInput['designParameters'])
        ? { ...(currentRecipe.designParameters ?? {}), ...rawInput['designParameters'] }
        : currentRecipe.designParameters;

      const nextComponentInstances = Array.isArray(rawInput['componentInstances'])
        ? rawInput['componentInstances']
        : currentRecipe.componentInstances;

      const nextComponentParameters =
        rawInput['componentParameters'] !== undefined
          ? mergeComponentParametersMap(currentRecipe.componentParameters, rawInput['componentParameters'])
          : currentRecipe.componentParameters;

      const nextMaterialOverrides =
        rawInput['materialOverrides'] !== undefined
          ? mergeMaterialOverridesMap(currentRecipe.materialOverrides, rawInput['materialOverrides'])
          : currentRecipe.materialOverrides;

      const candidate = {
        ...currentRecipe,
        ...(rawInput['seed'] !== undefined ? { seed: rawInput['seed'] } : {}),
        artisticStyle: nextArtisticStyle,
        designStyle: nextDesignStyle,
        designStyleVersion: nextDesignVersion,
        structuralArchetype: nextArchetype,
        ...(rawInput['condition'] !== undefined ? { condition: rawInput['condition'] } : {}),
        ...(rawInput['lod'] !== undefined ? { lod: rawInput['lod'] } : {}),
        ...(rawInput['lockedParameters'] !== undefined ? { lockedParameters: rawInput['lockedParameters'] } : {}),
        parameters: mergedParams,
        ...(nextDesignParams !== undefined ? { designParameters: nextDesignParams } : {}),
        ...(nextComponentInstances !== undefined ? { componentInstances: nextComponentInstances } : {}),
        ...(nextComponentParameters !== undefined ? { componentParameters: nextComponentParameters } : {}),
        ...(nextMaterialOverrides !== undefined ? { materialOverrides: nextMaterialOverrides } : {}),
      };

      const outcome = commitRecipe(candidate, true);
      return outcome.ok && outcome.result
        ? ok('recipe.patch', outcome.result, outcome.diagnostics)
        : fail('recipe.patch', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'recipe.randomize',
    summary: 'Deterministically randomize all unlocked parameters or a specific parameter group.',
    inputSchema: {
      description: 'Optional seed and optional parameter group to randomize.',
      fields: [
        { name: 'seed', type: 'string', required: false, description: 'Optional explicit seed; generates next deterministic seed when omitted.' },
        { name: 'group', type: 'string', required: false, description: 'Optional parameter group ID for partial randomization.' },
      ],
    },
    execute: (rawInput) => {
      const family = generators.getFamily(currentRecipe.generatorId);
      if (!family) {
        return fail('recipe.randomize', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'generatorId', message: 'Active family missing.' },
        ]);
      }

      const inputObj = isPlainObject(rawInput) ? rawInput : {};
      const nextSeed =
        typeof inputObj['seed'] === 'string' && inputObj['seed'].trim().length > 0
          ? inputObj['seed'].trim()
          : generateNextDeterministicSeed(currentRecipe.seed, seedCounter++);

      const group = typeof inputObj['group'] === 'string' ? inputObj['group'] : undefined;
      const randomOutcome = family.randomizeParameters(
        currentRecipe,
        nextSeed,
        group as Parameters<typeof family.randomizeParameters>[2],
      );

      if (!randomOutcome.ok) {
        lastDiagnostics = randomOutcome.diagnostics;
        emitChange();
        return fail('recipe.randomize', randomOutcome.diagnostics);
      }

      const candidate: AssetRecipe = {
        ...currentRecipe,
        seed: nextSeed,
        parameters: randomOutcome.parameters,
      };

      const commitOutcome = commitRecipe(candidate, true);
      return commitOutcome.ok && commitOutcome.result
        ? ok('recipe.randomize', commitOutcome.result, commitOutcome.diagnostics)
        : fail('recipe.randomize', commitOutcome.diagnostics);
    },
  });

  registry.register({
    name: 'recipe.import',
    summary: 'Parse, migrate (if V1), validate, and apply a versioned JSON recipe string without destroying the last valid scene on failure.',
    inputSchema: {
      description: 'JSON string containing a versioned AssetRecipe.',
      fields: [{ name: 'json', type: 'string', required: true, description: 'Raw JSON recipe text (max 1 MiB).' }],
    },
    execute: (rawInput) => {
      const jsonText =
        typeof rawInput === 'string'
          ? rawInput
          : isPlainObject(rawInput) && typeof rawInput['json'] === 'string'
            ? rawInput['json']
            : null;
      if (jsonText === null) {
        return fail('recipe.import', [
          { code: 'IMPORT_MISSING_JSON', severity: 'error', path: 'json', message: 'A json string payload is required.' },
        ]);
      }
      const parsed = parseRecipeJsonText(jsonText);
      if (!parsed.ok) {
        lastDiagnostics = parsed.diagnostics;
        emitChange();
        return fail('recipe.import', parsed.diagnostics);
      }
      const outcome = commitRecipe(parsed.value, true);
      return outcome.ok && outcome.result
        ? ok('recipe.import', outcome.result, outcome.diagnostics)
        : fail('recipe.import', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'asset.generate',
    summary: 'Generate the active recipe or an explicitly provided recipe and return the full AssetResult.',
    inputSchema: {
      description: 'Optional explicit recipe object; regenerates active recipe if omitted.',
      fields: [{ name: 'recipe', type: 'object', required: false, description: 'Optional AssetRecipe to commit and generate.' }],
    },
    execute: (rawInput) => {
      if (isPlainObject(rawInput) && rawInput['recipe'] !== undefined) {
        const outcome = commitRecipe(rawInput['recipe'], true);
        return outcome.ok && outcome.result
          ? ok('asset.generate', outcome.result, outcome.diagnostics)
          : fail('asset.generate', outcome.diagnostics);
      }
      const outcome = commitRecipe(currentRecipe, false);
      return outcome.ok && outcome.result
        ? ok('asset.generate', outcome.result, outcome.diagnostics)
        : fail('asset.generate', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'asset.inspect',
    summary: 'Inspect the last valid generated asset including internalSockets, assemblyPlan, and generationContext without requiring WebGL or screenshots.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () =>
      ok('asset.inspect', {
        recipe: lastValidResult.recipe,
        metadata: lastValidResult.metadata,
        internalSockets: lastValidResult.metadata.internalSockets ?? [],
        assemblyPlan: lastValidResult.metadata.assemblyPlan,
        generationContext: lastValidResult.metadata.generationContext,
        metrics: lastValidResult.metrics,
        diagnostics: lastValidResult.diagnostics,
        parts: lastValidResult.parts.map((part) => ({
          partId: part.partId,
          parentId: part.parentId,
          label: part.label,
          materialSlot: part.materialSlot,
          materialPreset: part.material.preset,
          baseColor: part.material.baseColor,
          pivot: part.pivot,
          bounds: part.bounds,
          triangleCount: Math.floor(part.mesh.indices.length / 3),
          vertexCount: Math.floor(part.mesh.positions.length / 3),
        })),
      }),
  });

  registry.register({
    name: 'asset.getBounds',
    summary: 'Return world-space bounding box, dimensions, pivot, and ground contacts of the active asset.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () =>
      ok('asset.getBounds', {
        bounds: lastValidResult.metadata.bounds,
        dimensions: lastValidResult.metadata.dimensions,
        pivot: lastValidResult.metadata.pivot,
        groundContacts: lastValidResult.metadata.groundContacts,
      }),
  });

  registry.register({
    name: 'asset.getParts',
    summary: 'Return semantic part hierarchy, bounds, pivots, material slots, and triangle counts.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () =>
      ok(
        'asset.getParts',
        lastValidResult.parts.map((part) => ({
          partId: part.partId,
          parentId: part.parentId,
          label: part.label,
          materialSlot: part.materialSlot,
          bounds: part.bounds,
          pivot: part.pivot,
          triangleCount: Math.floor(part.mesh.indices.length / 3),
          vertexCount: Math.floor(part.mesh.positions.length / 3),
        })),
      ),
  });

  registry.register({
    name: 'asset.getConnectors',
    summary: 'Return sockets, stack connectors, and surface attachment metadata.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => ok('asset.getConnectors', lastValidResult.metadata.connectors),
  });

  registry.register({
    name: 'asset.getSupportSurfaces',
    summary: 'Return usable horizontal placement support surfaces of the active asset.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => ok('asset.getSupportSurfaces', lastValidResult.metadata.supportSurfaces),
  });

  registry.register({
    name: 'asset.getMetrics',
    summary: 'Return measured geometry and generation metrics for the active asset.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => ok('asset.getMetrics', lastValidResult.metrics),
  });

  registry.register({
    name: 'asset.getDiagnostics',
    summary: 'Return current validation and geometry diagnostics.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => ok('asset.getDiagnostics', lastDiagnostics),
  });

  registry.register({
    name: 'asset.export',
    summary: 'Export the active generated asset to GLB, OBJ (+MTL), versioned JSON recipe, or standalone interactive HTML.',
    inputSchema: {
      description: 'Target export format and optional base filename.',
      fields: [
        { name: 'format', type: 'string', required: true, description: 'One of: glb, obj, json, html.' },
        { name: 'baseName', type: 'string', required: false, description: 'Optional base filename without extension.' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput) || typeof rawInput['format'] !== 'string') {
        return fail('asset.export', [
          { code: 'EXPORT_MISSING_FORMAT', severity: 'error', path: 'format', message: 'format must be glb, obj, json, or html.' },
        ]);
      }
      const format = rawInput['format'] as ExportFormat;
      const safeFamilySlug = lastValidResult.recipe.generatorId.replace(/\./g, '-');
      const safeSeedSlug = lastValidResult.recipe.seed.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 32);
      const baseName =
        typeof rawInput['baseName'] === 'string' && rawInput['baseName'].trim().length > 0
          ? rawInput['baseName'].trim()
          : `${safeFamilySlug}-${safeSeedSlug}-lod${lastValidResult.recipe.lod}`;

      switch (format) {
        case 'glb': {
          const bytes = exportAssetToGlb(lastValidResult);
          const payload: AssetExportOutput = {
            format: 'glb',
            filename: `${baseName}.glb`,
            mimeType: 'model/gltf-binary',
            content: bytes,
          };
          return ok('asset.export', payload);
        }
        case 'obj': {
          const bundle = exportAssetToObj(lastValidResult, baseName);
          const payload: AssetExportOutput = {
            format: 'obj',
            filename: `${baseName}.obj`,
            mimeType: 'text/plain;charset=utf-8',
            content: bundle.obj,
            companionFile: {
              filename: bundle.mtlFilename,
              mimeType: 'text/plain;charset=utf-8',
              content: bundle.mtl,
            },
            documentedLosses: bundle.documentedLosses,
          };
          return ok('asset.export', payload);
        }
        case 'json': {
          const text = serializeRecipeToJson(lastValidResult.recipe);
          const payload: AssetExportOutput = {
            format: 'json',
            filename: `${baseName}.recipe.json`,
            mimeType: 'application/json;charset=utf-8',
            content: text,
          };
          return ok('asset.export', payload);
        }
        case 'html': {
          const html = exportAssetToPresentationHtml(lastValidResult);
          const payload: AssetExportOutput = {
            format: 'html',
            filename: `${baseName}.presentation.html`,
            mimeType: 'text/html;charset=utf-8',
            content: html,
          };
          return ok('asset.export', payload);
        }
        default:
          return fail('asset.export', [
            { code: 'EXPORT_UNSUPPORTED_FORMAT', severity: 'error', path: 'format', message: `Unsupported export format "${String(format)}".` },
          ]);
      }
    },
  });

  registry.register({
    name: 'session.getState',
    summary: 'Return full studio session state including revision, active recipe, history flags, and viewport settings.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => ok('session.getState', getSnapshot()),
  });

  registry.register({
    name: 'session.undo',
    summary: 'Revert the active recipe to the previous history entry.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => {
      const previous = undoStack.pop();
      if (!previous) {
        return fail('session.undo', [
          { code: 'SESSION_NOTHING_TO_UNDO', severity: 'warning', path: 'history', message: 'Undo stack is empty.' },
        ]);
      }
      redoStack.push(currentRecipe);
      const outcome = commitRecipe(previous, false);
      return outcome.ok && outcome.result
        ? ok('session.undo', outcome.result, outcome.diagnostics)
        : fail('session.undo', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'session.redo',
    summary: 'Reapply the most recently undone recipe state.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => {
      const next = redoStack.pop();
      if (!next) {
        return fail('session.redo', [
          { code: 'SESSION_NOTHING_TO_REDO', severity: 'warning', path: 'history', message: 'Redo stack is empty.' },
        ]);
      }
      undoStack.push(currentRecipe);
      const outcome = commitRecipe(next, false);
      return outcome.ok && outcome.result
        ? ok('session.redo', outcome.result, outcome.diagnostics)
        : fail('session.redo', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'session.resetParameters',
    summary: 'Reset unlocked parameters by scope: all (default), group, design, or materials.',
    inputSchema: {
      description: 'Optional reset scope and group.',
      fields: [
        { name: 'scope', type: 'string', required: false, description: 'One of: all, group, design, materials.' },
        { name: 'group', type: 'string', required: false, description: 'Parameter group ID when scope is "group".' },
      ],
    },
    execute: (rawInput) => {
      const family = generators.getFamily(currentRecipe.generatorId);
      if (!family) {
        return fail('session.resetParameters', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'generatorId', message: 'Active family missing.' },
        ]);
      }
      const inputObj = isPlainObject(rawInput) ? rawInput : {};
      const scopeRaw = inputObj['scope'];
      const scope: SessionResetScope =
        scopeRaw === 'all' || scopeRaw === 'group' || scopeRaw === 'design' || scopeRaw === 'materials'
          ? scopeRaw
          : 'all';

      if (scopeRaw !== undefined && scopeRaw !== scope) {
        return fail('session.resetParameters', [
          {
            code: 'RESET_INVALID_SCOPE',
            severity: 'error',
            path: 'scope',
            message: `O escopo de restauração "${String(scopeRaw)}" não é suportado.`,
            hint: 'Use "all", "group", "design" ou "materials".',
          },
        ]);
      }

      const preset = currentRecipe.presetId ? findPreset(family.id, currentRecipe.presetId) : undefined;
      const lockedSet = new Set(currentRecipe.lockedParameters);

      if (scope === 'design') {
        designSessionMemory.delete(getMemoryKey(family.id, currentRecipe.designStyle));
        const profile = getDesignFamilyProfile(currentRecipe.designStyle, family.id);
        const targetArchetype = profile?.defaultArchetype ?? currentRecipe.structuralArchetype;
        const syncedParams = applyArchetypeSyncToParameters(
          family.id,
          targetArchetype,
          currentRecipe.parameters,
          lockedSet,
        );
        const outcome = commitRecipe(
          {
            ...currentRecipe,
            structuralArchetype: targetArchetype,
            parameters: syncedParams,
            designParameters: resolveDefaultDesignParameters(currentRecipe.designStyle),
            componentInstances: resolveDefaultComponentInstances(currentRecipe.designStyle, family.id),
            componentParameters: resolveDefaultComponentParameters(currentRecipe.designStyle, family.id),
          },
          true,
        );
        return outcome.ok && outcome.result
          ? ok('session.resetParameters', outcome.result, outcome.diagnostics)
          : fail('session.resetParameters', outcome.diagnostics);
      }

      const baseTarget: Record<string, unknown> = {
        ...family.defaultParameters,
        ...(preset ? preset.parameters : {}),
      };

      if (scope === 'materials') {
        const nextParams: Record<string, unknown> = { ...currentRecipe.parameters };
        for (const def of family.schema) {
          if (
            (def.group === 'materials' || def.group === 'appearance' || def.group === 'wear') &&
            !lockedSet.has(def.key)
          ) {
            nextParams[def.key] = baseTarget[def.key] ?? def.defaultValue;
          }
        }
        const outcome = commitRecipe(
          {
            ...currentRecipe,
            condition: 'factory-new',
            parameters: nextParams,
            materialOverrides: {},
          },
          true,
        );
        return outcome.ok && outcome.result
          ? ok('session.resetParameters', outcome.result, outcome.diagnostics)
          : fail('session.resetParameters', outcome.diagnostics);
      }

      if (scope === 'group') {
        const targetGroup =
          typeof inputObj['group'] === 'string' ? (inputObj['group'] as ParameterGroupId) : undefined;
        if (!targetGroup) {
          return fail('session.resetParameters', [
            {
              code: 'RESET_MISSING_GROUP',
              severity: 'error',
              path: 'group',
              message: 'Informe o nome do grupo ("group") ao usar scope="group".',
              hint: 'Exemplos: geometry, structure, materials, appearance, wear, detail.',
            },
          ]);
        }
        const nextParams: Record<string, unknown> = { ...currentRecipe.parameters };
        for (const def of family.schema) {
          if (def.group === targetGroup && !lockedSet.has(def.key)) {
            nextParams[def.key] = baseTarget[def.key] ?? def.defaultValue;
          }
        }
        const outcome = commitRecipe({ ...currentRecipe, parameters: nextParams }, true);
        return outcome.ok && outcome.result
          ? ok('session.resetParameters', outcome.result, outcome.diagnostics)
          : fail('session.resetParameters', outcome.diagnostics);
      }

      // scope === 'all'
      const resetTarget: Record<string, unknown> = { ...baseTarget };
      for (const lockedKey of lockedSet) {
        if (lockedKey in currentRecipe.parameters) {
          resetTarget[lockedKey] = currentRecipe.parameters[lockedKey];
        }
      }
      designSessionMemory.delete(getMemoryKey(family.id, currentRecipe.designStyle));
      const outcome = commitRecipe(
        {
          ...currentRecipe,
          condition: preset?.condition ?? 'factory-new',
          parameters: resetTarget,
          designParameters: {
            ...resolveDefaultDesignParameters(currentRecipe.designStyle),
            ...(preset?.designParameters ?? {}),
          },
          componentInstances:
            preset?.componentInstances ??
            resolveDefaultComponentInstances(currentRecipe.designStyle, family.id),
          componentParameters: mergeComponentParametersMap(
            resolveDefaultComponentParameters(currentRecipe.designStyle, family.id),
            preset?.componentParameters,
          ),
          materialOverrides: preset?.materialOverrides ? { ...preset.materialOverrides } : {},
        },
        true,
      );
      return outcome.ok && outcome.result
        ? ok('session.resetParameters', outcome.result, outcome.diagnostics)
        : fail('session.resetParameters', outcome.diagnostics);
    },
  });

  registry.register({
    name: 'session.setViewport',
    summary: 'Update non-persistent viewport inspection settings (grid, wireframe, bounds, pivot, sockets, background, autoRotate).',
    inputSchema: {
      description: 'Partial StudioViewportSettings patch.',
      fields: [{ name: 'viewport', type: 'object', required: true, description: 'Viewport toggles and background.' }],
    },
    execute: (rawInput) => {
      const patch = isPlainObject(rawInput) && isPlainObject(rawInput['viewport']) ? rawInput['viewport'] : null;
      if (!patch) {
        return fail('session.setViewport', [
          { code: 'VIEWPORT_INVALID_INPUT', severity: 'error', path: 'viewport', message: 'viewport object is required.' },
        ]);
      }
      viewport = {
        ...viewport,
        ...(typeof patch['showPreviewPane'] === 'boolean'
          ? { showPreviewPane: patch['showPreviewPane'] }
          : {}),
        ...(typeof patch['showGrid'] === 'boolean' ? { showGrid: patch['showGrid'] } : {}),
        ...(typeof patch['showWireframe'] === 'boolean' ? { showWireframe: patch['showWireframe'] } : {}),
        ...(typeof patch['showBounds'] === 'boolean' ? { showBounds: patch['showBounds'] } : {}),
        ...(typeof patch['showPivot'] === 'boolean' ? { showPivot: patch['showPivot'] } : {}),
        ...(typeof patch['showSockets'] === 'boolean' ? { showSockets: patch['showSockets'] } : {}),
        ...(typeof patch['autoRotate'] === 'boolean' ? { autoRotate: patch['autoRotate'] } : {}),
        ...(typeof patch['background'] === 'string'
          ? { background: patch['background'] as StudioViewportSettings['background'] }
          : {}),
        ...(patch['selectedPartId'] === null || typeof patch['selectedPartId'] === 'string'
          ? { selectedPartId: patch['selectedPartId'] }
          : {}),
      };
      emitChange();
      return ok('session.setViewport', viewport);
    },
  });

  registry.register({
    name: 'preset.save',
    summary: 'Serialize the active prop configuration into a named JSON preset and store it in the session library.',
    inputSchema: {
      description: 'Provide a name and optional description to save the active setup.',
      fields: [
        { name: 'name', type: 'string', required: true, description: 'User-visible preset name (1-64 chars).' },
        { name: 'description', type: 'string', required: false, description: 'Optional setup notes.' },
        { name: 'savedAt', type: 'string', required: false, description: 'Optional ISO timestamp string.' },
        { name: 'id', type: 'string', required: false, description: 'Optional explicit ID to overwrite an existing saved preset.' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput)) {
        return fail('preset.save', [
          {
            code: 'PRESET_SAVE_INVALID_INPUT',
            severity: 'error',
            path: '$',
            message: 'Os dados para salvar o preset estão em um formato inválido.',
            hint: 'Informe um objeto com o campo "name" contendo o nome do preset.',
          },
        ]);
      }

      const nameCheck = validateSavedPresetName(rawInput['name']);
      if (!nameCheck.ok) {
        return fail('preset.save', nameCheck.diagnostics);
      }

      const explicitId =
        typeof rawInput['id'] === 'string' && rawInput['id'].trim().length > 0
          ? rawInput['id'].trim()
          : undefined;
      const existingIds = new Set(savedPresets.map((p) => p.id));

      const preset = buildSavedUserPreset({
        name: nameCheck.value,
        description: normalizeSavedPresetDescription(rawInput['description']),
        recipe: lastValidResult.recipe,
        savedAt: typeof rawInput['savedAt'] === 'string' ? rawInput['savedAt'] : '',
        ...(explicitId ? { id: explicitId } : {}),
        existingIds,
      });

      const existingIdx = savedPresets.findIndex((p) => p.id === preset.id);
      if (existingIdx >= 0) {
        savedPresets = savedPresets.map((p, idx) => (idx === existingIdx ? preset : p));
      } else {
        savedPresets = [preset, ...savedPresets];
      }

      activeSavedPresetId = preset.id;
      currentRecipe = { ...currentRecipe, presetId: preset.id };
      emitChange();

      return ok('preset.save', {
        preset,
        json: serializeSavedPresetToJson(preset),
      });
    },
  });

  registry.register({
    name: 'preset.listSaved',
    summary: 'List user-saved JSON presets stored in the session, optionally filtered by familyId.',
    inputSchema: {
      description: 'Optional familyId filter.',
      fields: [
        { name: 'familyId', type: 'string', required: false, description: 'Filter saved presets by canonical generatorId.' },
      ],
    },
    execute: (rawInput) => {
      const familyId =
        isPlainObject(rawInput) && typeof rawInput['familyId'] === 'string'
          ? rawInput['familyId']
          : undefined;
      if (familyId && !generators.hasFamily(familyId)) {
        return fail('preset.listSaved', [
          {
            code: 'FAMILY_NOT_FOUND',
            severity: 'error',
            path: 'familyId',
            message: `A família "${familyId}" não existe no catálogo.`,
            hint: 'Informe uma família válida (ex.: electronics.monitor) ou omita o filtro para listar todos os presets salvos.',
          },
        ]);
      }
      const list = familyId
        ? savedPresets.filter((p) => p.familyId === familyId)
        : [...savedPresets];
      return ok('preset.listSaved', {
        presets: list,
        totalCount: savedPresets.length,
      });
    },
  });

  registry.register({
    name: 'preset.loadSaved',
    summary: 'Reload a previously saved user preset transactionally and regenerate the 3D prop.',
    inputSchema: {
      description: 'Saved preset ID to reload.',
      fields: [
        { name: 'presetId', type: 'string', required: true, description: 'Identifier of the saved user preset.' },
      ],
    },
    execute: (rawInput) => {
      const presetId =
        isPlainObject(rawInput) && typeof rawInput['presetId'] === 'string'
          ? rawInput['presetId']
          : '';
      if (presetId.trim().length === 0) {
        return fail('preset.loadSaved', [
          {
            code: 'INPUT_MISSING_PRESET_ID',
            severity: 'error',
            path: 'presetId',
            message: 'Informe o identificador do preset salvo que deseja carregar.',
            hint: 'Escolha um preset na lista "Meus presets salvos".',
          },
        ]);
      }

      const found = savedPresets.find((p) => p.id === presetId);
      if (!found) {
        return fail('preset.loadSaved', [
          {
            code: 'SAVED_PRESET_NOT_FOUND',
            severity: 'error',
            path: 'presetId',
            message: `O preset salvo "${presetId}" não foi encontrado.`,
            hint: 'Verifique se o preset ainda está na lista "Meus presets salvos" ou importe o arquivo JSON correspondente.',
          },
        ]);
      }

      const outcome = commitRecipe({ ...found.recipe, presetId: found.id }, true);
      if (!outcome.ok || !outcome.result) {
        return fail('preset.loadSaved', outcome.diagnostics);
      }
      activeSavedPresetId = found.id;
      emitChange();
      return ok('preset.loadSaved', outcome.result, outcome.diagnostics);
    },
  });

  registry.register({
    name: 'preset.deleteSaved',
    summary: 'Delete a saved user preset from the session library by ID.',
    inputSchema: {
      description: 'Saved preset ID to delete.',
      fields: [
        { name: 'presetId', type: 'string', required: true, description: 'Identifier of the saved user preset.' },
      ],
    },
    execute: (rawInput) => {
      const presetId =
        isPlainObject(rawInput) && typeof rawInput['presetId'] === 'string'
          ? rawInput['presetId']
          : '';
      const exists = savedPresets.some((p) => p.id === presetId);
      if (!exists) {
        return fail('preset.deleteSaved', [
          {
            code: 'SAVED_PRESET_NOT_FOUND',
            severity: 'error',
            path: 'presetId',
            message: `O preset salvo "${presetId}" não existe ou já foi removido.`,
            hint: 'Atualize a lista de presets salvos antes de tentar excluir novamente.',
          },
        ]);
      }

      savedPresets = savedPresets.filter((p) => p.id !== presetId);
      if (activeSavedPresetId === presetId) {
        activeSavedPresetId = null;
      }
      emitChange();
      return ok('preset.deleteSaved', {
        deletedId: presetId,
        remainingCount: savedPresets.length,
      });
    },
  });

  registry.register({
    name: 'preset.exportSavedJson',
    summary: 'Serialize a single saved preset or the full saved presets collection into formatted JSON.',
    inputSchema: {
      description: 'Optional presetId; exports entire collection when omitted.',
      fields: [
        { name: 'presetId', type: 'string', required: false, description: 'Optional specific saved preset ID.' },
      ],
    },
    execute: (rawInput) => {
      const presetId =
        isPlainObject(rawInput) && typeof rawInput['presetId'] === 'string'
          ? rawInput['presetId']
          : undefined;
      if (presetId) {
        const found = savedPresets.find((p) => p.id === presetId);
        if (!found) {
          return fail('preset.exportSavedJson', [
            {
              code: 'SAVED_PRESET_NOT_FOUND',
              severity: 'error',
              path: 'presetId',
              message: `O preset salvo "${presetId}" não foi encontrado para exportação.`,
              hint: 'Selecione um preset existente em "Meus presets salvos".',
            },
          ]);
        }
        return ok('preset.exportSavedJson', {
          filename: `${found.id}.preset.json`,
          json: serializeSavedPresetToJson(found),
          count: 1,
        });
      }
      return ok('preset.exportSavedJson', {
        filename: 'propcraft-saved-presets.json',
        json: serializeSavedPresetCollectionToJson(savedPresets),
        count: savedPresets.length,
      });
    },
  });

  registry.register({
    name: 'preset.importSavedJson',
    summary: 'Parse, validate, and import one or more saved presets from JSON into the session library.',
    inputSchema: {
      description: 'JSON text of a saved preset or saved-presets collection.',
      fields: [
        { name: 'json', type: 'string', required: true, description: 'Serialized saved preset JSON string.' },
        { name: 'loadFirst', type: 'boolean', required: false, description: 'When true, immediately activates the first imported preset.' },
      ],
    },
    execute: (rawInput) => {
      const jsonText =
        typeof rawInput === 'string'
          ? rawInput
          : isPlainObject(rawInput) && typeof rawInput['json'] === 'string'
            ? rawInput['json']
            : null;
      if (jsonText === null) {
        return fail('preset.importSavedJson', [
          {
            code: 'SAVED_PRESET_MISSING_JSON',
            severity: 'error',
            path: 'json',
            message: 'Cole ou carregue um texto JSON para importar presets salvos.',
            hint: 'Use o JSON copiado do botão "Salvar preset" ou um arquivo .preset.json.',
          },
        ]);
      }

      const parsed = parseSavedPresetJsonPayload(jsonText);
      if (!parsed.ok) {
        return fail('preset.importSavedJson', parsed.diagnostics);
      }

      const existingIds = new Set(savedPresets.map((p) => p.id));
      const validatedPresets: SavedUserPreset[] = [];

      for (let i = 0; i < parsed.entries.length; i += 1) {
        const entry = parsed.entries[i];
        if (!isPlainObject(entry)) {
          return fail('preset.importSavedJson', [
            {
              code: 'SAVED_PRESET_INVALID_ENTRY',
              severity: 'error',
              path: `presets[${i}]`,
              message: `O item #${i + 1} da lista de presets não é um objeto válido.`,
              hint: 'Cada entrada da lista "presets" precisa conter "name" e "recipe".',
            },
          ]);
        }

        const nameCheck = validateSavedPresetName(entry['name']);
        if (!nameCheck.ok) {
          return fail('preset.importSavedJson', nameCheck.diagnostics);
        }

        const rawRecipe = entry['recipe'];
        if (!isPlainObject(rawRecipe) || typeof rawRecipe['generatorId'] !== 'string') {
          return fail('preset.importSavedJson', [
            {
              code: 'SAVED_PRESET_INVALID_RECIPE',
              severity: 'error',
              path: `presets[${i}].recipe`,
              message: `O preset "${nameCheck.value}" não possui uma receita 3D válida.`,
              hint: 'Verifique se o campo "recipe" contém "generatorId" e "parameters".',
            },
          ]);
        }

        const family = generators.getFamily(rawRecipe['generatorId']);
        if (!family) {
          return fail('preset.importSavedJson', [
            {
              code: 'FAMILY_NOT_FOUND',
              severity: 'error',
              path: `presets[${i}].recipe.generatorId`,
              message: `O preset "${nameCheck.value}" usa uma família não disponível ("${rawRecipe['generatorId']}").`,
              hint: 'Importe presets pertencentes a famílias implementadas no PropCraft Studio.',
            },
          ]);
        }

        const validation = family.validateRecipe(rawRecipe);
        if (!validation.isValid || !validation.normalizedRecipe) {
          return fail('preset.importSavedJson', validation.diagnostics);
        }

        const explicitId =
          typeof entry['id'] === 'string' && entry['id'].trim().length > 0
            ? entry['id'].trim()
            : undefined;
        const built = buildSavedUserPreset({
          name: nameCheck.value,
          description: normalizeSavedPresetDescription(entry['description']),
          recipe: validation.normalizedRecipe,
          savedAt: typeof entry['savedAt'] === 'string' ? entry['savedAt'] : '',
          ...(explicitId ? { id: explicitId } : {}),
          existingIds,
        });
        existingIds.add(built.id);
        validatedPresets.push(built);
      }

      // Merge imported presets (updating existing IDs in place, prepending new ones).
      let merged = [...savedPresets];
      for (const preset of validatedPresets) {
        const idx = merged.findIndex((p) => p.id === preset.id);
        if (idx >= 0) {
          merged = merged.map((p, k) => (k === idx ? preset : p));
        } else {
          merged = [preset, ...merged];
        }
      }
      savedPresets = merged;

      const loadFirst = isPlainObject(rawInput) && rawInput['loadFirst'] === true;
      let loadedResult: AssetResult | null = null;
      const firstPreset = validatedPresets[0];
      if (loadFirst && firstPreset) {
        const outcome = commitRecipe({ ...firstPreset.recipe, presetId: firstPreset.id }, true);
        if (!outcome.ok || !outcome.result) {
          emitChange();
          return fail('preset.importSavedJson', outcome.diagnostics);
        }
        activeSavedPresetId = firstPreset.id;
        loadedResult = outcome.result;
      }

      emitChange();
      return ok('preset.importSavedJson', {
        importedPresets: validatedPresets,
        totalCount: savedPresets.length,
        loadedResult,
      });
    },
  });

  return {
    registry,
    generators,
    getSnapshot,
    subscribe(listener: SessionChangeListener): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
