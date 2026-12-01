import {
  createCommandRegistry,
  type CommandRegistry,
  type CommandResult,
} from '../core/agent-api';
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
} from '../model/assets/contract';
import { isPlainObject } from '../model/assets/validation';
import { PROP_CATALOG, PROP_CATEGORIES } from '../model/catalog';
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
} from './protocol';

const MAX_HISTORY_ENTRIES = 60;

export type SessionChangeListener = (snapshot: StudioSessionSnapshot) => void;

export interface StudioAgentInstance {
  readonly registry: CommandRegistry;
  readonly generators: GeneratorRegistry;
  getSnapshot(): StudioSessionSnapshot;
  subscribe(listener: SessionChangeListener): () => void;
}

function ok<T>(command: string, data: T, diagnostics: readonly Diagnostic[] = []): CommandResult<T> {
  return { ok: true, command, data, diagnostics };
}

function fail(command: string, diagnostics: readonly Diagnostic[]): CommandResult<null> {
  return { ok: false, command, data: null, diagnostics };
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

    const generated = family.generate(validation.normalizedRecipe, validation.diagnostics);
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
    summary: 'List all prop categories, implemented and planned families, artistic styles, and shared material presets.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () =>
      ok('catalog.list', {
        categories: PROP_CATEGORIES,
        families: PROP_CATALOG,
        styles: ARTISTIC_STYLES,
        materials: MATERIAL_PRESETS,
      }),
  });

  registry.register({
    name: 'family.describe',
    summary: 'Describe a registered prop family including its declarative parameter schema, defaults, and presets.',
    inputSchema: {
      description: 'Specify familyId to describe.',
      fields: [{ name: 'familyId', type: 'string', required: true, description: 'Canonical generatorId (e.g. furniture.table).' }],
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
      return ok('family.describe', {
        id: family.id,
        version: family.version,
        name: family.name,
        schema: family.schema,
        defaultParameters: family.defaultParameters,
        presets: listPresetsForFamily(family.id),
      });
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
      const requestedFamily = isPlainObject(rawInput) && typeof rawInput['familyId'] === 'string'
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
    summary: 'Apply a named preset recipe to the active or specified family and regenerate the asset.',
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
      const nextRecipe: AssetRecipe = {
        ...base,
        style: preset.style,
        presetId: preset.id,
        lockedParameters: [],
        parameters: {
          ...family.defaultParameters,
          ...preset.parameters,
        } as ParameterRecord,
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
    name: 'recipe.patch',
    summary: 'Patch seed, style, LOD, locks, or parameters of the active recipe transactionally.',
    inputSchema: {
      description: 'Partial recipe update object.',
      fields: [
        { name: 'seed', type: 'string', required: false, description: 'New seed string.' },
        { name: 'style', type: 'string', required: false, description: 'Official artistic style ID.' },
        { name: 'lod', type: 'number', required: false, description: 'LOD 0, 1, or 2.' },
        { name: 'lockedParameters', type: 'array', required: false, description: 'Parameter keys locked from randomization.' },
        { name: 'parameters', type: 'object', required: false, description: 'Partial parameter overrides.' },
      ],
    },
    execute: (rawInput) => {
      if (!isPlainObject(rawInput)) {
        return fail('recipe.patch', [
          { code: 'PATCH_INVALID_INPUT', severity: 'error', path: '$', message: 'Patch input must be an object.' },
        ]);
      }
      const patchParams = isPlainObject(rawInput['parameters']) ? rawInput['parameters'] : {};
      const mergedParams: Record<string, unknown> = {
        ...currentRecipe.parameters,
        ...patchParams,
      };

      // Convenience symmetric coupling when user explicitly switches to round/square via single parameter patch
      if (
        currentRecipe.generatorId === TABLE_GENERATOR_ID &&
        (patchParams['topShape'] === 'round' || patchParams['topShape'] === 'square') &&
        patchParams['depthMeters'] === undefined &&
        patchParams['widthMeters'] === undefined
      ) {
        const w = typeof mergedParams['widthMeters'] === 'number' ? mergedParams['widthMeters'] : 0.85;
        const d = typeof mergedParams['depthMeters'] === 'number' ? mergedParams['depthMeters'] : 0.85;
        const synced = Math.min(1.55, Math.max(0.45, Math.min(w, d)));
        mergedParams['widthMeters'] = synced;
        mergedParams['depthMeters'] = synced;
      }

      const candidate = {
        ...currentRecipe,
        ...(rawInput['seed'] !== undefined ? { seed: rawInput['seed'] } : {}),
        ...(rawInput['style'] !== undefined ? { style: rawInput['style'] } : {}),
        ...(rawInput['lod'] !== undefined ? { lod: rawInput['lod'] } : {}),
        ...(rawInput['lockedParameters'] !== undefined ? { lockedParameters: rawInput['lockedParameters'] } : {}),
        parameters: mergedParams,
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
    summary: 'Parse, validate, and apply a versioned JSON recipe string without destroying the last valid scene on failure.',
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
    summary: 'Inspect the last valid generated asset without requiring WebGL or screenshots.',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () =>
      ok('asset.inspect', {
        recipe: lastValidResult.recipe,
        metadata: lastValidResult.metadata,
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
    summary: 'Reset all unlocked parameters of the active family back to schema defaults (or active preset defaults).',
    inputSchema: { description: 'No input required.', fields: [] },
    execute: () => {
      const family = generators.getFamily(currentRecipe.generatorId);
      if (!family) {
        return fail('session.resetParameters', [
          { code: 'FAMILY_NOT_FOUND', severity: 'error', path: 'generatorId', message: 'Active family missing.' },
        ]);
      }
      const preset = currentRecipe.presetId ? findPreset(family.id, currentRecipe.presetId) : undefined;
      const resetTarget: Record<string, unknown> = {
        ...family.defaultParameters,
        ...(preset ? preset.parameters : {}),
      };
      const lockedSet = new Set(currentRecipe.lockedParameters);
      for (const lockedKey of lockedSet) {
        if (lockedKey in currentRecipe.parameters) {
          resetTarget[lockedKey] = currentRecipe.parameters[lockedKey];
        }
      }
      const outcome = commitRecipe({ ...currentRecipe, parameters: resetTarget }, true);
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
    summary: 'Serialize the active prop configuration (including monitor arm and multi-display setup) into a named JSON preset and store it in the session library.',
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
