import type { CommandRegistry } from '../../core/agent-api';
import type { ParameterValue } from '../../model/assets/contract';
import {
  isParameterEditable,
  isParameterVisible,
  PARAMETER_GROUPS,
  type ParameterDefinition,
  type ParameterEvaluationContext,
  type ParameterGroupId,
  type SerializableEffectiveParameter,
} from '../../model/assets/parameter-schema';
import { PROP_CATALOG } from '../../model/catalog';
import { ASSET_CONDITIONS } from '../../model/conditions/contract';
import type {
  ComponentInstanceDescriptor,
  StructuralArchetypeDescriptor,
} from '../../model/design-styles/contract';
import { findSharedComponentDescriptor } from '../../model/design-styles/components-catalog';
import { getDesignStyleDescriptor } from '../../model/design-styles/registry';
import { listPresetsForFamily } from '../../model/presets';
import type { SavedUserPreset } from '../../model/saved-presets';
import type { StudioSessionSnapshot } from '../../model/studio';
import {
  getFamilyDisplayLabel,
  renderModelsTabContent,
  type PresetDesignFilter,
} from '../catalog/catalog-panel';
import { createEl, createSvgIcon, ICONS } from '../components/dom-helpers';
import {
  extractErrorParameterKeys,
  resolveAffectedFields,
  resolveTabsWithErrors,
  type AffectedFieldDescriptor,
  type ErrorFieldMap,
} from './error-feedback';

export type InspectorTabId = 'models' | 'geometry' | 'structure' | 'appearance';

interface FamilyDescriptionPayload {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly schema: readonly ParameterDefinition[];
  readonly effectiveSchema?: readonly SerializableEffectiveParameter[];
  readonly archetypes?: readonly StructuralArchetypeDescriptor[];
  readonly activeComponents?: readonly ComponentInstanceDescriptor[];
  readonly defaultParameters: Readonly<Record<string, ParameterValue>>;
}

export interface ParameterInspectorController {
  readonly element: HTMLElement;
  update(snapshot: StudioSessionSnapshot): void;
  setPresetThumbnail(thumbKey: string, dataUrl: string): void;
  setActiveTab(tab: InspectorTabId): void;
}

const GEOMETRY_GROUPS: readonly ParameterGroupId[] = ['dimensions', 'geometry'];
const STRUCTURE_GROUPS: readonly ParameterGroupId[] = ['structure', 'modules', 'details'];
const APPEARANCE_GROUPS: readonly ParameterGroupId[] = ['materials', 'appearance', 'wear'];

const GROUP_LABELS_PT: Readonly<Record<ParameterGroupId, string>> = {
  dimensions: 'Dimensões',
  geometry: 'Geometria',
  structure: 'Estrutura',
  modules: 'Módulos',
  details: 'Detalhes',
  materials: 'Materiais',
  appearance: 'Cores e acabamento',
  wear: 'Desgaste e pátina',
};

export interface ParameterInspectorCallbacks {
  readonly onMobileClose?: () => void;
  readonly onOpenSavePreset?: () => void;
  readonly onInspectSavedPreset?: (preset: SavedUserPreset) => void;
  readonly onOpenImportSavedPreset?: () => void;
}

export function createParameterInspector(
  registry: CommandRegistry,
  onFeedback: (message: string) => void,
  callbacks: ParameterInspectorCallbacks = {},
): ParameterInspectorController {
  const { onMobileClose, onOpenSavePreset, onInspectSavedPreset, onOpenImportSavedPreset } = callbacks;
  const root = createEl(
    'aside',
    'flex flex-col h-full bg-white dark:bg-[#151a24] border-l border-slate-200/90 dark:border-slate-800/90 overflow-hidden select-none',
  );
  root.setAttribute('aria-label', 'Personalização do modelo');

  let activeTab: InspectorTabId = 'models';
  let latestSnapshot: StudioSessionSnapshot | null = null;
  let isSeedOpen = false;
  let isTechnicalOpen = false;
  let presetDesignFilter: PresetDesignFilter = 'all';
  let lastEditedParameterKey: string | null = null;
  let focusedErrorFieldKey: string | null = null;
  let shouldFlashErrors = false;
  let lastErrorSignature = '';
  const collapsedGroups = new Set<string>();
  const presetThumbnails = new Map<string, string>();

  // Sticky Header (mirrors PolyCraft "Personalização" header)
  const header = createEl(
    'div',
    'px-4 py-3.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-white dark:bg-[#151a24]',
  );

  const headerLeft = createEl('div', 'flex items-center gap-3 min-w-0');
  const iconBadge = createEl(
    'span',
    'w-9 h-9 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs',
  );
  iconBadge.appendChild(createSvgIcon(ICONS.sliders, 17));

  const titleWrap = createEl('div', 'min-w-0');
  const headerTitle = createEl(
    'h2',
    'text-[14.5px] font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight',
    'Personalização',
  );
  const headerSubtitle = createEl(
    'p',
    'text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5',
    'Carregando…',
  );
  titleWrap.append(headerTitle, headerSubtitle);
  headerLeft.append(iconBadge, titleWrap);

  const headerActions = createEl('div', 'flex items-center gap-1 shrink-0');
  const resetAllBtn = createEl(
    'button',
    'px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 flex items-center gap-1.5 transition-colors cursor-pointer',
  );
  resetAllBtn.type = 'button';
  resetAllBtn.title = 'Restaurar parâmetros destravados para o padrão';
  resetAllBtn.append(createSvgIcon(ICONS.reset, 13), createEl('span', '', 'Restaurar'));
  resetAllBtn.addEventListener('click', () => {
    registry.dispatch('session.resetParameters');
    onFeedback('Parâmetros restaurados');
  });
  headerActions.appendChild(resetAllBtn);

  if (onMobileClose) {
    const mobileCloseBtn = createEl(
      'button',
      'lg:hidden p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
    );
    mobileCloseBtn.type = 'button';
    mobileCloseBtn.setAttribute('aria-label', 'Fechar painel de personalização');
    mobileCloseBtn.appendChild(createSvgIcon(ICONS.close, 16));
    mobileCloseBtn.addEventListener('click', onMobileClose);
    headerActions.appendChild(mobileCloseBtn);
  }

  header.append(headerLeft, headerActions);

  // 4 PolyCraft-style Icon+Label Tabs
  const tabBar = createEl(
    'div',
    'grid grid-cols-4 border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#151a24] px-2 shrink-0',
  );
  tabBar.setAttribute('role', 'tablist');
  tabBar.setAttribute('aria-label', 'Seções de personalização');

  const content = createEl(
    'div',
    'flex-1 overflow-y-auto studio-scroll px-4 py-4 space-y-4 bg-white dark:bg-[#151a24]',
  );

  root.append(header, tabBar, content);

  const tabs: readonly { id: InspectorTabId; label: string; icon: readonly string[] }[] = [
    { id: 'models', label: 'Modelos', icon: ICONS.layers },
    { id: 'geometry', label: 'Geometria', icon: ICONS.ruler },
    { id: 'structure', label: 'Estrutura', icon: ICONS.structure },
    { id: 'appearance', label: 'Aparência', icon: ICONS.palette },
  ];

  const getFamilyDescription = (familyId: string): FamilyDescriptionPayload | null => {
    const res = registry.dispatch<FamilyDescriptionPayload>('family.describe', { familyId });
    return res.ok && res.data ? res.data : null;
  };

  const toggleLock = (key: string): void => {
    if (!latestSnapshot) return;
    const currentLocks = new Set(latestSnapshot.recipe.lockedParameters);
    if (currentLocks.has(key)) {
      currentLocks.delete(key);
    } else {
      currentLocks.add(key);
    }
    registry.dispatch('recipe.patch', {
      lockedParameters: Array.from(currentLocks),
    });
  };

  const toggleGroupLock = (defs: readonly ParameterDefinition[]): void => {
    if (!latestSnapshot) return;
    const currentLocks = new Set(latestSnapshot.recipe.lockedParameters);
    const allLocked = defs.every((d) => currentLocks.has(d.key));
    for (const d of defs) {
      if (allLocked) currentLocks.delete(d.key);
      else currentLocks.add(d.key);
    }
    registry.dispatch('recipe.patch', {
      lockedParameters: Array.from(currentLocks),
    });
  };

  const dispatchParameterPatch = (key: string, nextValue: ParameterValue): void => {
    lastEditedParameterKey = key;
    lastErrorSignature = '';
    const outcome = registry.dispatch('recipe.patch', {
      parameters: { [key]: nextValue },
    });
    if (outcome.ok) {
      lastEditedParameterKey = null;
      focusedErrorFieldKey = null;
    }
  };

  const buildEvalContext = (snapshot: StudioSessionSnapshot): ParameterEvaluationContext => {
    const r = snapshot.recipe;
    return {
      generation: {
        familyId: r.generatorId,
        generatorVersion: r.generatorVersion,
        designStyle: r.designStyle,
        designStyleVersion: r.designStyleVersion,
        artisticStyle: r.artisticStyle,
        structuralArchetype: r.structuralArchetype,
        condition: r.condition,
        lod: r.lod,
        seed: r.seed,
      },
      parameters: r.parameters,
      activeComponentIds: (r.componentInstances ?? []).filter((c) => c.enabled).map((c) => c.id),
    };
  };

  const renderParameterControl = (
    def: ParameterDefinition,
    snapshot: StudioSessionSnapshot,
    errorFields: ErrorFieldMap,
    evalContext: ParameterEvaluationContext,
  ): HTMLElement => {
    const params = snapshot.recipe.parameters;
    const value = params[def.key] ?? def.defaultValue;
    const isLocked = snapshot.recipe.lockedParameters.includes(def.key);
    const editable = isParameterEditable(def, params, evalContext);
    const paramPath = `parameters.${def.key}`;
    const fieldDiagnostics = snapshot.diagnostics.filter(
      (d) => d.path === paramPath || (d.relatedPaths?.includes(paramPath) ?? false),
    );
    const isPrimaryError = errorFields.primaryKeys.has(def.key);
    const isRelatedError = !isPrimaryError && errorFields.relatedKeys.has(def.key);
    const hasError = isPrimaryError || isRelatedError;
    const triggerFlash =
      hasError && (shouldFlashErrors || focusedErrorFieldKey === def.key);

    const row = createEl(
      'div',
      `space-y-1.5 transition-all ${
        isPrimaryError
          ? 'my-1.5 -mx-2 px-2.5 py-2.5 rounded-xl border-2 border-red-500 dark:border-red-400 bg-red-50/85 dark:bg-red-950/35 shadow-xs'
          : isRelatedError
            ? 'my-1.5 -mx-2 px-2.5 py-2 rounded-xl border border-dashed border-red-400 dark:border-red-400/80 bg-red-50/45 dark:bg-red-950/20'
            : 'py-2.5 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0'
      }${triggerFlash ? ' studio-error-flash' : ''}`,
    );
    row.setAttribute('data-param-row', def.key);
    if (hasError) {
      row.setAttribute('data-param-error-state', isPrimaryError ? 'primary' : 'related');
    }

    const headerRow = createEl('div', 'flex items-center justify-between gap-2');
    const labelCluster = createEl('div', 'flex items-center gap-1.5 min-w-0');
    const labelEl = createEl(
      'label',
      `text-xs truncate ${
        isPrimaryError
          ? 'font-semibold text-red-800 dark:text-red-200'
          : isRelatedError
            ? 'font-semibold text-red-700 dark:text-red-300'
            : 'font-medium text-slate-700 dark:text-slate-200'
      }`,
      def.unit ? `${def.label} (${def.unit})` : def.label,
    );
    const inputId = `param-${def.key}`;
    labelEl.htmlFor = inputId;
    labelEl.title = def.description;
    labelCluster.appendChild(labelEl);

    if (isPrimaryError) {
      labelCluster.appendChild(
        createEl(
          'span',
          'shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide bg-red-600 text-white dark:bg-red-500',
          'Conflito',
        ),
      );
    } else if (isRelatedError) {
      labelCluster.appendChild(
        createEl(
          'span',
          'shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-200 border border-red-300/80 dark:border-red-700',
          'Relacionado',
        ),
      );
    }

    const actions = createEl('div', 'flex items-center gap-0.5 shrink-0');

    const lockBtn = createEl(
      'button',
      `p-1 rounded-md transition-colors cursor-pointer ${
        isLocked
          ? 'text-[#0f6858] dark:text-teal-300 bg-[#e6f4f0] dark:bg-teal-950/60'
          : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
      }`,
    );
    lockBtn.type = 'button';
    lockBtn.setAttribute('aria-label', `${isLocked ? 'Destravar' : 'Travar'} ${def.label}`);
    lockBtn.setAttribute('aria-pressed', String(isLocked));
    lockBtn.title = isLocked
      ? 'Travado durante randomização'
      : 'Travar parâmetro';
    lockBtn.appendChild(createSvgIcon(isLocked ? ICONS.lock : ICONS.unlock, 12));
    lockBtn.addEventListener('click', () => toggleLock(def.key));

    const resetBtn = createEl(
      'button',
      'p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
    );
    resetBtn.type = 'button';
    resetBtn.setAttribute('aria-label', `Restaurar ${def.label}`);
    resetBtn.title = `Restaurar para ${String(def.defaultValue)}`;
    resetBtn.appendChild(createSvgIcon(ICONS.reset, 12));
    resetBtn.addEventListener('click', () => {
      dispatchParameterPatch(def.key, def.defaultValue);
    });

    actions.append(lockBtn, resetBtn);
    headerRow.append(labelCluster, actions);
    row.appendChild(headerRow);

    if (def.type === 'float' || def.type === 'int') {
      const numericValue = typeof value === 'number' ? value : def.defaultValue;
      const controlWrap = createEl('div', 'flex items-center gap-2.5');

      const rangeInput = createEl('input', 'flex-1 cursor-pointer');
      rangeInput.type = 'range';
      rangeInput.min = String(def.min);
      rangeInput.max = String(def.max);
      rangeInput.step = String(def.step);
      rangeInput.value = String(numericValue);
      rangeInput.disabled = !editable;
      rangeInput.setAttribute('aria-label', `${def.label} slider`);

      const numberInput = createEl(
        'input',
        `w-20 px-2 py-1 text-xs font-mono tabular-nums text-right bg-slate-50 dark:bg-[#11151d] border rounded-lg text-slate-800 dark:text-slate-100 ${
          hasError
            ? 'border-red-500 dark:border-red-400 focus:border-red-600'
            : 'border-slate-200 dark:border-slate-700 focus:border-[#0f6858] dark:focus:border-teal-400'
        }`,
      );
      numberInput.id = inputId;
      numberInput.type = 'number';
      numberInput.min = String(def.min);
      numberInput.max = String(def.max);
      numberInput.step = String(def.step);
      numberInput.value = String(numericValue);
      numberInput.disabled = !editable;
      if (hasError) numberInput.setAttribute('aria-invalid', 'true');

      const commitNumeric = (rawText: string): void => {
        const parsed = Number(rawText);
        if (!Number.isFinite(parsed)) {
          dispatchParameterPatch(def.key, Number.NaN);
          return;
        }
        const nextVal = def.type === 'int' ? Math.round(parsed) : parsed;
        dispatchParameterPatch(def.key, nextVal);
      };

      rangeInput.addEventListener('change', () => commitNumeric(rangeInput.value));
      rangeInput.addEventListener('input', () => {
        numberInput.value = rangeInput.value;
      });
      numberInput.addEventListener('change', () => commitNumeric(numberInput.value));

      controlWrap.append(rangeInput, numberInput);
      row.appendChild(controlWrap);
    } else if (def.type === 'enum' || def.type === 'material') {
      const selectWrap = createEl('div', 'relative');
      const select = createEl(
        'select',
        `w-full appearance-none pl-2.5 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-[#11151d] border rounded-lg text-slate-800 dark:text-slate-100 cursor-pointer transition-colors ${
          hasError
            ? 'border-red-500 dark:border-red-400 focus:border-red-600'
            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:border-[#0f6858] dark:focus:border-teal-400'
        }`,
      );
      select.id = inputId;
      select.disabled = !editable;
      if (hasError) select.setAttribute('aria-invalid', 'true');
      for (const choice of def.choices) {
        const opt = createEl('option', '', choice.label);
        opt.value = choice.value;
        opt.selected = value === choice.value;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => {
        dispatchParameterPatch(def.key, select.value);
      });
      const chevron = createEl(
        'span',
        'pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500',
      );
      chevron.appendChild(createSvgIcon(ICONS.chevronDown, 13));
      selectWrap.append(select, chevron);
      row.appendChild(selectWrap);
    } else if (def.type === 'bool') {
      const checked = value === true;
      const toggleRow = createEl('div', 'flex items-center justify-between gap-2');
      const desc = createEl('span', 'text-[11px] text-slate-500 dark:text-slate-400', def.description);
      const toggleBtn = createEl(
        'button',
        `relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
          checked
            ? 'bg-[#0f6858] dark:bg-teal-500'
            : 'bg-slate-200 dark:bg-slate-700'
        }`,
      );
      toggleBtn.id = inputId;
      toggleBtn.type = 'button';
      toggleBtn.disabled = !editable;
      toggleBtn.setAttribute('role', 'switch');
      toggleBtn.setAttribute('aria-checked', String(checked));
      toggleBtn.setAttribute('aria-label', def.label);
      const thumb = createEl(
        'span',
        `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`,
      );
      toggleBtn.appendChild(thumb);
      toggleBtn.addEventListener('click', () => {
        dispatchParameterPatch(def.key, !checked);
      });
      toggleRow.append(desc, toggleBtn);
      row.appendChild(toggleRow);
    } else if (def.type === 'color') {
      const colorValue = typeof value === 'string' ? value : def.defaultValue;
      const colorRow = createEl('div', 'flex items-center gap-2');
      const picker = createEl(
        'input',
        'w-7 h-7 rounded-lg bg-transparent border border-slate-200 dark:border-slate-700 cursor-pointer p-0.5 shrink-0',
      );
      picker.id = inputId;
      picker.type = 'color';
      picker.value = colorValue;
      picker.disabled = !editable;
      picker.addEventListener('change', () => {
        dispatchParameterPatch(def.key, picker.value.toLowerCase());
      });

      const swatches = createEl('div', 'flex items-center gap-1.5 flex-wrap');
      for (const hex of def.palette) {
        const isMatched = colorValue.toLowerCase() === hex.toLowerCase();
        const sw = createEl(
          'button',
          `w-5 h-5 rounded-md border cursor-pointer transition-transform ${
            isMatched
              ? 'border-[#0f6858] dark:border-teal-300 ring-2 ring-[#0f6858]/30 dark:ring-teal-400/35 scale-110'
              : 'border-slate-300 dark:border-slate-600 hover:scale-105'
          }`,
        );
        sw.type = 'button';
        sw.style.backgroundColor = hex;
        sw.setAttribute('aria-label', `Definir ${def.label} para ${hex}`);
        sw.addEventListener('click', () => {
          dispatchParameterPatch(def.key, hex);
        });
        swatches.appendChild(sw);
      }

      const hexCode = createEl(
        'span',
        'ml-auto text-[11px] font-mono text-slate-400 dark:text-slate-500 uppercase',
        colorValue,
      );

      colorRow.append(picker, swatches, hexCode);
      row.appendChild(colorRow);
    }

    for (const diag of fieldDiagnostics) {
      const isErr = diag.severity === 'error';
      const isInfo = diag.severity === 'info';
      const diagBox = createEl('div', 'space-y-0.5 pt-0.5');
      diagBox.appendChild(
        createEl(
          'p',
          `text-[11px] leading-snug ${
            isErr
              ? 'font-medium text-red-700 dark:text-red-300'
              : isInfo
                ? 'text-sky-700 dark:text-sky-300'
                : 'text-amber-700 dark:text-amber-300'
          }`,
          diag.message,
        ),
      );
      if (diag.hint && isErr && isPrimaryError) {
        diagBox.appendChild(
          createEl(
            'p',
            'text-[10.5px] leading-snug text-red-600/90 dark:text-red-200/85',
            `Dica: ${diag.hint}`,
          ),
        );
      }
      row.appendChild(diagBox);
    }

    return row;
  };

  const renderGroupAccordions = (
    groupIds: readonly ParameterGroupId[],
    schema: readonly ParameterDefinition[],
    snapshot: StudioSessionSnapshot,
    errorFields: ErrorFieldMap,
    evalContext: ParameterEvaluationContext,
  ): number => {
    let renderedCount = 0;

    for (const groupId of groupIds) {
      const visibleDefs = schema.filter(
        (def) => def.group === groupId && isParameterVisible(def, snapshot.recipe.parameters, evalContext),
      );
      if (visibleDefs.length === 0) continue;
      renderedCount += visibleDefs.length;

      const meta = PARAMETER_GROUPS.find((g) => g.id === groupId);
      const groupTitle = GROUP_LABELS_PT[groupId] ?? (meta ? meta.label : groupId);
      const groupHasError = visibleDefs.some((d) => errorFields.allKeys.has(d.key));
      const isCollapsed = collapsedGroups.has(groupId) && !groupHasError;
      const allLocked = visibleDefs.every((d) => snapshot.recipe.lockedParameters.includes(d.key));

      const section = createEl(
        'section',
        `rounded-xl border overflow-hidden bg-white dark:bg-[#191f2b] ${
          groupHasError
            ? 'border-red-300 dark:border-red-500/60'
            : 'border-slate-200/90 dark:border-slate-700/80'
        }`,
      );
      const head = createEl(
        'div',
        `flex items-center justify-between gap-2 px-3.5 py-2.5 border-b ${
          groupHasError
            ? 'bg-red-50/70 dark:bg-red-950/30 border-red-200/80 dark:border-red-800/60'
            : 'bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70'
        }`,
      );

      const toggleBtn = createEl(
        'button',
        'text-xs font-semibold text-slate-800 dark:text-slate-100 hover:text-[#0f6858] dark:hover:text-teal-300 transition-colors cursor-pointer text-left flex-1 flex items-center gap-1.5',
      );
      toggleBtn.type = 'button';
      toggleBtn.setAttribute('aria-expanded', String(!isCollapsed));
      const chev = createSvgIcon(isCollapsed ? ICONS.chevronRight : ICONS.chevronDown, 13);
      chev.classList.add('text-slate-400');
      toggleBtn.append(chev, createEl('span', '', groupTitle));
      if (groupHasError) {
        const dot = createEl('span', 'w-2 h-2 rounded-full bg-red-500 shrink-0');
        dot.setAttribute('aria-hidden', 'true');
        toggleBtn.appendChild(dot);
      }
      toggleBtn.addEventListener('click', () => {
        if (collapsedGroups.has(groupId)) collapsedGroups.delete(groupId);
        else collapsedGroups.add(groupId);
        render();
      });

      const groupActions = createEl('div', 'flex items-center gap-1 shrink-0');

      const randGroupBtn = createEl(
        'button',
        'p-1 rounded-md text-slate-400 dark:text-slate-500 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer',
      );
      randGroupBtn.type = 'button';
      randGroupBtn.setAttribute('aria-label', `Aleatorizar grupo ${groupTitle}`);
      randGroupBtn.title = `Aleatorizar ${groupTitle}`;
      randGroupBtn.appendChild(createSvgIcon(ICONS.shuffle, 12));
      randGroupBtn.addEventListener('click', () => {
        registry.dispatch('recipe.randomize', { group: groupId });
      });

      const lockGroupBtn = createEl(
        'button',
        `p-1 rounded-md transition-colors cursor-pointer ${
          allLocked
            ? 'text-[#0f6858] dark:text-teal-300 bg-[#e6f4f0] dark:bg-teal-950/60'
            : 'text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60'
        }`,
      );
      lockGroupBtn.type = 'button';
      lockGroupBtn.setAttribute(
        'aria-label',
        `${allLocked ? 'Destravar' : 'Travar'} grupo ${groupTitle}`,
      );
      lockGroupBtn.appendChild(createSvgIcon(allLocked ? ICONS.lock : ICONS.unlock, 12));
      lockGroupBtn.addEventListener('click', () => toggleGroupLock(visibleDefs));

      groupActions.append(randGroupBtn, lockGroupBtn);
      head.append(toggleBtn, groupActions);
      section.appendChild(head);

      if (!isCollapsed) {
        const body = createEl('div', 'px-3.5 py-1');
        for (const def of visibleDefs) {
          body.appendChild(renderParameterControl(def, snapshot, errorFields, evalContext));
        }
        section.appendChild(body);
      }

      content.appendChild(section);
    }

    return renderedCount;
  };

  const renderArchetypeAndDesignCard = (
    familyDesc: FamilyDescriptionPayload,
    snapshot: StudioSessionSnapshot,
  ): void => {
    const archetypes = familyDesc.archetypes ?? [];
    const designEntries = (familyDesc.effectiveSchema ?? []).filter(
      (entry) => entry.scope === 'design' && entry.visible,
    );
    if (archetypes.length === 0 && designEntries.length === 0) return;

    const card = createEl(
      'section',
      'rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#191f2b] overflow-hidden',
    );
    card.setAttribute('data-testid', 'archetype-design-card');

    const head = createEl(
      'div',
      'flex items-center justify-between gap-2 px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70',
    );
    head.appendChild(
      createEl(
        'h3',
        'text-xs font-semibold text-slate-800 dark:text-slate-100',
        'Arquétipo e composição',
      ),
    );

    if (snapshot.recipe.designStyle !== 'neutral') {
      const resetDesignBtn = createEl(
        'button',
        'px-2 py-0.5 rounded-md text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer',
        'Restaurar design',
      );
      resetDesignBtn.type = 'button';
      resetDesignBtn.setAttribute('data-testid', 'reset-design-btn');
      resetDesignBtn.addEventListener('click', () => {
        registry.dispatch('session.resetParameters', { scope: 'design' });
        onFeedback('Parâmetros do design restaurados');
      });
      head.appendChild(resetDesignBtn);
    }
    card.appendChild(head);

    const body = createEl('div', 'px-3.5 py-2.5 space-y-3');

    if (archetypes.length > 0) {
      const row = createEl('div', 'space-y-1.5');
      const label = createEl(
        'label',
        'block text-xs font-medium text-slate-700 dark:text-slate-200',
        'Arquétipo estrutural',
      );
      label.htmlFor = 'propcraft-archetype-select';

      const wrap = createEl('div', 'relative');
      const select = createEl(
        'select',
        'w-full appearance-none pl-2.5 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:border-[#0f6858] dark:focus:border-teal-400 rounded-lg text-slate-800 dark:text-slate-100 cursor-pointer transition-colors',
      );
      select.id = 'propcraft-archetype-select';
      select.setAttribute('data-testid', 'archetype-select');

      for (const arch of archetypes) {
        const opt = createEl('option', '', arch.label);
        opt.value = arch.id;
        opt.selected = snapshot.recipe.structuralArchetype === arch.id;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => {
        registry.dispatch('recipe.patch', { structuralArchetype: select.value });
      });

      const chev = createEl(
        'span',
        'pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500',
      );
      chev.appendChild(createSvgIcon(ICONS.chevronDown, 13));
      wrap.append(select, chev);
      row.append(label, wrap);
      body.appendChild(row);
    }

    for (const entry of designEntries) {
      if (entry.type !== 'enum' || !entry.choices) continue;
      const rawKey = entry.canonicalPath.replace(/^designParameters\./, '');
      const row = createEl('div', 'space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800');
      const label = createEl(
        'label',
        'block text-xs font-medium text-slate-700 dark:text-slate-200',
        entry.label,
      );
      label.htmlFor = `design-param-${rawKey}`;
      label.title = entry.description;

      const wrap = createEl('div', 'relative');
      const select = createEl(
        'select',
        'w-full appearance-none pl-2.5 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:border-[#0f6858] dark:focus:border-teal-400 rounded-lg text-slate-800 dark:text-slate-100 cursor-pointer transition-colors',
      );
      select.id = `design-param-${rawKey}`;
      select.setAttribute('data-design-param', rawKey);
      for (const choice of entry.choices) {
        const opt = createEl('option', '', choice.label);
        opt.value = choice.value;
        opt.selected = entry.value === choice.value;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => {
        registry.dispatch('recipe.patch', {
          designParameters: { [rawKey]: select.value },
        });
      });

      const chev = createEl(
        'span',
        'pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500',
      );
      chev.appendChild(createSvgIcon(ICONS.chevronDown, 13));
      wrap.append(select, chev);
      row.append(label, wrap);
      body.appendChild(row);
    }

    card.appendChild(body);
    content.appendChild(card);
  };

  const renderDynamicComponentEntry = (
    instanceId: string,
    entry: SerializableEffectiveParameter,
  ): HTMLElement => {
    const rawKey = entry.canonicalPath.replace(`componentParameters.${instanceId}.`, '');
    const shortLabel = entry.label.includes(' — ')
      ? (entry.label.split(' — ')[1] ?? entry.label)
      : entry.label;

    const row = createEl('div', 'space-y-1 py-1.5');
    const label = createEl(
      'label',
      'block text-[11.5px] font-medium text-slate-600 dark:text-slate-300',
      entry.unit ? `${shortLabel} (${entry.unit})` : shortLabel,
    );
    const inputId = `comp-${instanceId}-${rawKey}`;
    label.htmlFor = inputId;
    row.appendChild(label);

    const dispatchCompVal = (val: ParameterValue): void => {
      registry.dispatch('recipe.patch', {
        componentParameters: { [instanceId]: { [rawKey]: val } },
      });
    };

    if (entry.type === 'float' || entry.type === 'int') {
      const numericVal = typeof entry.value === 'number' ? entry.value : Number(entry.defaultValue);
      const wrap = createEl('div', 'flex items-center gap-2');
      const range = createEl('input', 'flex-1 cursor-pointer');
      range.type = 'range';
      range.min = String(entry.min ?? 0);
      range.max = String(entry.max ?? 1);
      range.step = String(entry.step ?? 0.01);
      range.value = String(numericVal);
      range.setAttribute('data-comp-param-range', `${instanceId}.${rawKey}`);

      const num = createEl(
        'input',
        'w-18 px-2 py-1 text-[11px] font-mono tabular-nums text-right bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100',
      );
      num.id = inputId;
      num.type = 'number';
      num.min = range.min;
      num.max = range.max;
      num.step = range.step;
      num.value = String(numericVal);
      num.setAttribute('data-comp-param-input', `${instanceId}.${rawKey}`);

      const commit = (txt: string): void => {
        const parsed = Number(txt);
        if (!Number.isFinite(parsed)) return;
        dispatchCompVal(entry.type === 'int' ? Math.round(parsed) : parsed);
      };
      range.addEventListener('input', () => {
        num.value = range.value;
      });
      range.addEventListener('change', () => commit(range.value));
      num.addEventListener('change', () => commit(num.value));
      wrap.append(range, num);
      row.appendChild(wrap);
    } else if ((entry.type === 'enum' || entry.type === 'material') && entry.choices) {
      const wrap = createEl('div', 'relative');
      const select = createEl(
        'select',
        'w-full appearance-none pl-2.5 pr-7 py-1 text-[11.5px] font-medium bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 cursor-pointer',
      );
      select.id = inputId;
      select.setAttribute('data-comp-param-select', `${instanceId}.${rawKey}`);
      for (const ch of entry.choices) {
        const opt = createEl('option', '', ch.label);
        opt.value = ch.value;
        opt.selected = entry.value === ch.value;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => dispatchCompVal(select.value));
      const chev = createEl(
        'span',
        'pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-400',
      );
      chev.appendChild(createSvgIcon(ICONS.chevronDown, 12));
      wrap.append(select, chev);
      row.appendChild(wrap);
    } else if (entry.type === 'bool') {
      const checked = entry.value === true;
      const toggle = createEl(
        'button',
        `relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
          checked ? 'bg-[#0f6858] dark:bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'
        }`,
      );
      toggle.id = inputId;
      toggle.type = 'button';
      toggle.setAttribute('role', 'switch');
      toggle.setAttribute('aria-checked', String(checked));
      const thumb = createEl(
        'span',
        `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          checked ? 'translate-x-4.5' : 'translate-x-1'
        }`,
      );
      toggle.appendChild(thumb);
      toggle.addEventListener('click', () => dispatchCompVal(!checked));
      row.appendChild(toggle);
    }

    return row;
  };

  const renderDesignComponentsCard = (
    familyDesc: FamilyDescriptionPayload,
    snapshot: StudioSessionSnapshot,
  ): number => {
    const instances = snapshot.recipe.componentInstances ?? [];
    if (instances.length === 0) return 0;

    const card = createEl(
      'section',
      'rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#191f2b] overflow-hidden',
    );
    card.setAttribute('data-testid', 'design-components-card');

    const head = createEl(
      'div',
      'flex items-center justify-between gap-2 px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70',
    );
    head.append(
      createEl(
        'h3',
        'text-xs font-semibold text-slate-800 dark:text-slate-100',
        `Módulos do design (${instances.filter((i) => i.enabled).length}/${instances.length})`,
      ),
    );
    card.appendChild(head);

    const body = createEl('div', 'divide-y divide-slate-100 dark:divide-slate-800');
    const effectiveEntries = familyDesc.effectiveSchema ?? [];

    for (const inst of instances) {
      const compDesc = findSharedComponentDescriptor(inst.type);
      const item = createEl('div', 'px-3.5 py-2.5 space-y-2');
      item.setAttribute('data-component-instance', inst.id);

      const headerRow = createEl('div', 'flex items-center justify-between gap-2');
      const info = createEl('div', 'min-w-0');
      info.append(
        createEl(
          'div',
          'text-xs font-semibold text-slate-800 dark:text-slate-100 truncate',
          compDesc ? compDesc.label : inst.id,
        ),
        createEl(
          'div',
          'text-[10.5px] font-mono text-slate-400 dark:text-slate-500 truncate',
          `${inst.id} · ${inst.attachmentId}`,
        ),
      );

      const toggleBtn = createEl(
        'button',
        `relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          inst.isRequired
            ? 'opacity-60 cursor-not-allowed'
            : 'cursor-pointer'
        } ${
          inst.enabled
            ? 'bg-[#0f6858] dark:bg-teal-500'
            : 'bg-slate-200 dark:bg-slate-700'
        }`,
      );
      toggleBtn.type = 'button';
      toggleBtn.disabled = inst.isRequired === true;
      toggleBtn.setAttribute('role', 'switch');
      toggleBtn.setAttribute('aria-checked', String(inst.enabled));
      toggleBtn.setAttribute('aria-label', `Ativar ou desativar módulo ${inst.id}`);
      toggleBtn.setAttribute('data-component-toggle', inst.id);
      const thumb = createEl(
        'span',
        `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
          inst.enabled ? 'translate-x-4.5' : 'translate-x-1'
        }`,
      );
      toggleBtn.appendChild(thumb);
      if (!inst.isRequired) {
        toggleBtn.addEventListener('click', () => {
          registry.dispatch('component.toggle', { instanceId: inst.id });
        });
      }

      headerRow.append(info, toggleBtn);
      item.appendChild(headerRow);

      if (inst.enabled) {
        const compEntries = effectiveEntries.filter(
          (entry) =>
            entry.scope === 'component' &&
            entry.componentInstanceId === inst.id &&
            entry.visible,
        );
        if (compEntries.length > 0) {
          const paramsBox = createEl(
            'div',
            'pl-2.5 border-l-2 border-[#0f6858]/25 dark:border-teal-500/30 space-y-1',
          );
          for (const entry of compEntries) {
            paramsBox.appendChild(renderDynamicComponentEntry(inst.id, entry));
          }
          item.appendChild(paramsBox);
        }
      }

      body.appendChild(item);
    }

    card.appendChild(body);
    content.appendChild(card);
    return instances.length;
  };

  const renderConditionCard = (snapshot: StudioSessionSnapshot): void => {
    const card = createEl(
      'section',
      'rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#191f2b] overflow-hidden',
    );
    card.setAttribute('data-testid', 'condition-card');

    const head = createEl(
      'div',
      'flex items-center justify-between gap-2 px-3.5 py-2.5 border-b bg-slate-50/80 dark:bg-[#1d2432] border-slate-200/70 dark:border-slate-700/70',
    );
    head.appendChild(
      createEl(
        'h3',
        'text-xs font-semibold text-slate-800 dark:text-slate-100',
        'Estado de conservação',
      ),
    );
    const resetMatBtn = createEl(
      'button',
      'px-2 py-0.5 rounded-md text-[10.5px] font-semibold text-slate-500 dark:text-slate-400 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer',
      'Restaurar materiais',
    );
    resetMatBtn.type = 'button';
    resetMatBtn.setAttribute('data-testid', 'reset-materials-btn');
    resetMatBtn.addEventListener('click', () => {
      registry.dispatch('session.resetParameters', { scope: 'materials' });
      onFeedback('Materiais e desgaste restaurados');
    });
    head.appendChild(resetMatBtn);
    card.appendChild(head);

    const body = createEl('div', 'px-3.5 py-2.5 space-y-1.5');
    const wrap = createEl('div', 'relative');
    const select = createEl(
      'select',
      'w-full appearance-none pl-2.5 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 focus:border-[#0f6858] dark:focus:border-teal-400 rounded-lg text-slate-800 dark:text-slate-100 cursor-pointer transition-colors',
    );
    select.id = 'propcraft-condition-select';
    select.setAttribute('aria-label', 'Estado de conservação');
    select.setAttribute('data-testid', 'condition-select');

    const activeConds = ASSET_CONDITIONS.filter((c) => c.isImplemented);
    const plannedConds = ASSET_CONDITIONS.filter((c) => !c.isImplemented);

    for (const cond of activeConds) {
      const opt = createEl('option', '', cond.label);
      opt.value = cond.id;
      opt.selected = snapshot.recipe.condition === cond.id;
      select.appendChild(opt);
    }
    if (plannedConds.length > 0) {
      const group = document.createElement('optgroup');
      group.label = 'Em breve';
      for (const cond of plannedConds) {
        const opt = createEl('option', '', `${cond.label} (planejado)`);
        opt.value = cond.id;
        opt.disabled = true;
        group.appendChild(opt);
      }
      select.appendChild(group);
    }
    select.addEventListener('change', () => {
      registry.dispatch('recipe.patch', { condition: select.value });
    });

    const chev = createEl(
      'span',
      'pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500',
    );
    chev.appendChild(createSvgIcon(ICONS.chevronDown, 13));
    wrap.append(select, chev);
    body.appendChild(wrap);

    const activeDesc = ASSET_CONDITIONS.find((c) => c.id === snapshot.recipe.condition);
    if (activeDesc) {
      body.appendChild(
        createEl(
          'p',
          'text-[11px] text-slate-500 dark:text-slate-400 leading-snug',
          activeDesc.description,
        ),
      );
    }

    card.appendChild(body);
    content.appendChild(card);
  };

  const renderTechnicalAccordion = (snapshot: StudioSessionSnapshot): void => {
    const asset = snapshot.lastValidResult;
    const dims = asset.metadata.dimensions;
    const b = asset.metadata.bounds;

    const card = createEl(
      'section',
      'rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#191f2b] overflow-hidden',
    );
    const headBtn = createEl(
      'button',
      'w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer',
    );
    headBtn.type = 'button';
    headBtn.setAttribute('aria-expanded', String(isTechnicalOpen));
    const left = createEl('div', 'min-w-0');
    left.append(
      createEl('div', 'text-xs font-semibold text-slate-700 dark:text-slate-200', 'Inspeção técnica e peças'),
      createEl(
        'div',
        'text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5 tabular-nums',
        `${dims[0].toFixed(2)} × ${dims[1].toFixed(2)} × ${dims[2].toFixed(2)} m · ${asset.parts.length} peças`,
      ),
    );
    const chev = createSvgIcon(isTechnicalOpen ? ICONS.chevronDown : ICONS.chevronRight, 15);
    chev.classList.add('text-slate-400');
    headBtn.append(left, chev);
    headBtn.addEventListener('click', () => {
      isTechnicalOpen = !isTechnicalOpen;
      render();
    });
    card.appendChild(headBtn);

    if (isTechnicalOpen) {
      const body = createEl(
        'div',
        'px-3.5 py-3 space-y-3.5 border-t border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#161b26]',
      );

      // Bounds summary
      const boundsList = createEl('div', 'space-y-1');
      const rows: readonly [string, string][] = [
        ['Dimensões (L×A×P)', `${dims[0].toFixed(3)} × ${dims[1].toFixed(3)} × ${dims[2].toFixed(3)} m`],
        ['Limites Mín.', `[${b.min[0].toFixed(2)}, ${b.min[1].toFixed(2)}, ${b.min[2].toFixed(2)}]`],
        ['Limites Máx.', `[${b.max[0].toFixed(2)}, ${b.max[1].toFixed(2)}, ${b.max[2].toFixed(2)}]`],
        ['Pivô', `[${asset.metadata.pivot.join(', ')}]`],
        ['Apoios no piso', `${asset.metadata.groundContacts.length} pontos em Y=0`],
      ];
      for (const [k, v] of rows) {
        const r = createEl('div', 'flex items-center justify-between gap-2 text-[11px]');
        r.append(
          createEl('span', 'text-slate-500 dark:text-slate-400', k),
          createEl('span', 'font-mono tabular-nums text-slate-700 dark:text-slate-200', v),
        );
        boundsList.appendChild(r);
      }
      body.appendChild(boundsList);

      // Clickable modular parts list (highlights part in 3D!)
      const partsWrap = createEl('div', 'space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800');
      const partsHead = createEl('div', 'flex items-center justify-between');
      partsHead.append(
        createEl('span', 'text-[11px] font-semibold text-slate-700 dark:text-slate-300', `Peças modulares (${asset.parts.length})`),
        createEl('span', 'text-[10px] text-slate-400', 'Clique para destacar'),
      );
      partsWrap.appendChild(partsHead);

      const partList = createEl('div', 'space-y-1 max-h-44 overflow-y-auto studio-scroll pr-0.5');
      for (const part of asset.parts) {
        const isSelected = snapshot.viewport.selectedPartId === part.partId;
        const btn = createEl(
          'button',
          `w-full text-left px-2.5 py-1.5 rounded-lg border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
            isSelected
              ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/50 text-[#0f6858] dark:text-teal-200'
              : 'border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#1a202c] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`,
        );
        btn.type = 'button';
        const pLeft = createEl('div', 'min-w-0');
        pLeft.append(
          createEl('div', 'text-[11.5px] font-medium truncate', part.label),
          createEl('div', 'text-[10px] font-mono text-slate-400 truncate', `${part.partId} · ${part.materialSlot}`),
        );
        const tris = createEl(
          'span',
          'text-[10.5px] font-mono tabular-nums text-slate-400 shrink-0',
          `${Math.floor(part.mesh.indices.length / 3)} tri`,
        );
        btn.append(pLeft, tris);
        btn.addEventListener('click', () => {
          registry.dispatch('session.setViewport', {
            viewport: { selectedPartId: isSelected ? null : part.partId },
          });
        });
        partList.appendChild(btn);
      }
      partsWrap.appendChild(partList);
      body.appendChild(partsWrap);

      // Connectors & Diagnostics
      const diagWrap = createEl('div', 'space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800');
      diagWrap.appendChild(
        createEl(
          'div',
          'text-[11px] font-semibold text-slate-700 dark:text-slate-300',
          `Conectores (${asset.metadata.connectors.length}) · Superfícies (${asset.metadata.supportSurfaces.length})`,
        ),
      );
      if (snapshot.diagnostics.length === 0) {
        diagWrap.appendChild(
          createEl(
            'p',
            'text-[11px] text-emerald-600 dark:text-emerald-400',
            'Malha, normais, encaixes e restrições semânticas validados.',
          ),
        );
      } else {
        for (const d of snapshot.diagnostics) {
          const cls =
            d.severity === 'error'
              ? 'text-red-600 dark:text-red-400'
              : d.severity === 'warning'
                ? 'text-amber-600 dark:text-amber-300'
                : 'text-sky-600 dark:text-sky-300';
          diagWrap.appendChild(createEl('p', `text-[11px] ${cls}`, `[${d.code}] ${d.message}`));
        }
      }
      body.appendChild(diagWrap);

      card.appendChild(body);
    }

    content.appendChild(card);
  };

  const updateHeaderSubtitle = (snapshot: StudioSessionSnapshot): void => {
    const activeSaved = snapshot.activeSavedPresetId
      ? snapshot.savedPresets.find((p) => p.id === snapshot.activeSavedPresetId)
      : undefined;
    if (activeSaved) {
      headerSubtitle.textContent = `${activeSaved.name} (salvo)`;
      return;
    }
    const presets = listPresetsForFamily(snapshot.activeFamilyId);
    const activePreset = snapshot.recipe.presetId
      ? presets.find((p) => p.id === snapshot.recipe.presetId)
      : undefined;
    const familyEntry = PROP_CATALOG.find((c) => c.id === snapshot.activeFamilyId);
    const familyLabel = getFamilyDisplayLabel(
      snapshot.activeFamilyId,
      familyEntry ? familyEntry.name : snapshot.activeFamilyId,
    );
    const designSuffix =
      snapshot.recipe.designStyle !== 'neutral'
        ? ` · ${getDesignStyleDescriptor(snapshot.recipe.designStyle).label}`
        : '';
    headerSubtitle.textContent = `${
      activePreset ? activePreset.name : `${familyLabel} personalizado`
    }${designSuffix}`;
  };

  const jumpToAffectedField = (field: AffectedFieldDescriptor): void => {
    collapsedGroups.delete(field.group);
    focusedErrorFieldKey = field.key;
    activeTab = field.tab;
    render();
    window.requestAnimationFrame(() => {
      const targetRow = content.querySelector<HTMLElement>(`[data-param-row="${field.key}"]`);
      if (targetRow) {
        targetRow.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const focusable = targetRow.querySelector<HTMLElement>('select, input:not([type="range"]), button[role="switch"]');
        if (focusable) {
          focusable.focus({ preventScroll: true });
        }
      }
    });
  };

  const render = (): void => {
    const familyDesc = latestSnapshot ? getFamilyDescription(latestSnapshot.activeFamilyId) : null;
    const errors = latestSnapshot
      ? latestSnapshot.diagnostics.filter((d) => d.severity === 'error')
      : [];
    const errorFields = latestSnapshot
      ? extractErrorParameterKeys(latestSnapshot.diagnostics, lastEditedParameterKey)
      : { primaryKeys: new Set<string>(), relatedKeys: new Set<string>(), allKeys: new Set<string>() };
    const affectedFields =
      latestSnapshot && familyDesc
        ? resolveAffectedFields(latestSnapshot.diagnostics, familyDesc.schema, lastEditedParameterKey)
        : [];
    const tabsWithErrors = resolveTabsWithErrors(affectedFields);

    tabBar.innerHTML = '';
    for (const tab of tabs) {
      const isSelected = activeTab === tab.id;
      const tabHasError = tabsWithErrors.has(tab.id);
      const btn = createEl(
        'button',
        `relative flex items-center justify-center gap-1.5 py-2.5 px-1 text-[11.5px] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
          isSelected
            ? 'border-[#0f6858] dark:border-teal-400 text-[#0f6858] dark:text-teal-300 bg-[#e9f5f2]/65 dark:bg-teal-950/30 rounded-t-lg'
            : tabHasError
              ? 'border-transparent text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300'
              : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
        }`,
      );
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isSelected));
      btn.setAttribute('data-inspector-tab', tab.id);
      if (tabHasError) {
        btn.setAttribute('data-tab-has-error', 'true');
      }
      btn.append(createSvgIcon(tab.icon, 13), createEl('span', '', tab.label));
      if (tabHasError) {
        const indicator = createEl(
          'span',
          'absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500 dark:bg-red-400 pointer-events-none',
        );
        indicator.title = 'Esta aba contém campos envolvidos no aviso atual';
        indicator.setAttribute('aria-hidden', 'true');
        btn.appendChild(indicator);
      }
      btn.addEventListener('click', () => {
        activeTab = tab.id;
        render();
      });
      tabBar.appendChild(btn);
    }

    content.innerHTML = '';
    if (!latestSnapshot) return;

    updateHeaderSubtitle(latestSnapshot);

    if (errors.length > 0) {
      const banner = createEl(
        'div',
        `rounded-xl border-2 border-red-400/90 dark:border-red-500/70 bg-red-50/95 dark:bg-red-950/45 p-3.5 space-y-2.5 shadow-xs${
          shouldFlashErrors ? ' studio-error-flash' : ''
        }`,
      );
      banner.setAttribute('role', 'alert');
      banner.setAttribute('data-testid', 'inspector-error-banner');

      const bannerHead = createEl('div', 'flex items-start gap-2');
      const alertIcon = createSvgIcon(ICONS.alertTriangle, 16);
      alertIcon.classList.add('text-red-600', 'dark:text-red-400', 'mt-0.5');
      const bannerTitleWrap = createEl('div', 'min-w-0 flex-1');
      bannerTitleWrap.append(
        createEl(
          'div',
          'text-xs font-bold text-red-800 dark:text-red-200 leading-snug',
          'Ajuste não aplicado — modelo anterior mantido',
        ),
      );
      bannerHead.append(alertIcon, bannerTitleWrap);
      banner.appendChild(bannerHead);

      const errorList = createEl('div', 'space-y-2');
      for (const err of errors) {
        const item = createEl('div', 'space-y-1 pl-6');
        item.appendChild(
          createEl(
            'p',
            'text-[11.5px] font-medium text-red-700 dark:text-red-200 leading-relaxed',
            err.message,
          ),
        );
        if (err.hint) {
          const hintLine = createEl(
            'p',
            'text-[11px] text-red-800/90 dark:text-red-100/90 bg-white/75 dark:bg-red-950/60 border border-red-200/80 dark:border-red-800/70 rounded-lg px-2.5 py-1.5 leading-snug',
          );
          const strongLabel = createEl('strong', 'font-semibold text-red-900 dark:text-red-100', 'Como resolver: ');
          hintLine.append(strongLabel, document.createTextNode(err.hint));
          item.appendChild(hintLine);
        }
        errorList.appendChild(item);
      }
      banner.appendChild(errorList);

      if (affectedFields.length > 0) {
        const fieldsSection = createEl(
          'div',
          'pl-6 pt-1.5 border-t border-red-200/70 dark:border-red-800/60 space-y-1.5',
        );
        fieldsSection.appendChild(
          createEl(
            'div',
            'text-[10.5px] font-semibold uppercase tracking-wider text-red-700/80 dark:text-red-300/90',
            'Campos envolvidos (clique para destacar)',
          ),
        );
        const btnWrap = createEl('div', 'flex flex-wrap gap-1.5');
        for (const field of affectedFields) {
          const jumpBtn = createEl(
            'button',
            `px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              field.isPrimary
                ? 'bg-red-600 text-white border-red-700 hover:bg-red-700 dark:bg-red-500 dark:border-red-400 dark:hover:bg-red-400'
                : 'bg-white dark:bg-[#191f2b] text-red-700 dark:text-red-200 border-red-300 dark:border-red-600/80 hover:bg-red-100 dark:hover:bg-red-900/40'
            }`,
            field.label,
          );
          jumpBtn.type = 'button';
          jumpBtn.setAttribute('data-jump-field', field.key);
          jumpBtn.title = `Ir para o campo ${field.label}`;
          jumpBtn.addEventListener('click', () => jumpToAffectedField(field));
          btnWrap.appendChild(jumpBtn);
        }
        fieldsSection.appendChild(btnWrap);
        banner.appendChild(fieldsSection);
      }

      content.appendChild(banner);
    }

    if (activeTab === 'models') {
      renderModelsTabContent(content, {
        registry,
        snapshot: latestSnapshot,
        presetThumbnails,
        isSeedOpen,
        designFilter: presetDesignFilter,
        onChangeDesignFilter: (nextFilter) => {
          presetDesignFilter = nextFilter;
          render();
        },
        onToggleSeed: () => {
          isSeedOpen = !isSeedOpen;
          render();
        },
        onFeedback,
        ...(onOpenSavePreset ? { onOpenSavePreset } : {}),
        ...(onInspectSavedPreset ? { onInspectSavedPreset } : {}),
        ...(onOpenImportSavedPreset ? { onOpenImportSavedPreset } : {}),
      });
    } else if (activeTab === 'geometry' && familyDesc) {
      const evalContext = buildEvalContext(latestSnapshot);
      renderArchetypeAndDesignCard(familyDesc, latestSnapshot);
      renderGroupAccordions(
        GEOMETRY_GROUPS,
        familyDesc.schema,
        latestSnapshot,
        errorFields,
        evalContext,
      );
    } else if (activeTab === 'structure' && familyDesc) {
      const evalContext = buildEvalContext(latestSnapshot);
      const compCount = renderDesignComponentsCard(familyDesc, latestSnapshot);
      const count = renderGroupAccordions(
        STRUCTURE_GROUPS,
        familyDesc.schema,
        latestSnapshot,
        errorFields,
        evalContext,
      );
      if (count === 0 && compCount === 0) {
        content.appendChild(
          createEl(
            'p',
            'text-xs text-slate-500 dark:text-slate-400 text-center py-6',
            'Todos os parâmetros estruturais deste modelo estão disponíveis em Geometria.',
          ),
        );
      }
    } else if (activeTab === 'appearance' && familyDesc) {
      const evalContext = buildEvalContext(latestSnapshot);
      renderConditionCard(latestSnapshot);
      renderGroupAccordions(
        APPEARANCE_GROUPS,
        familyDesc.schema,
        latestSnapshot,
        errorFields,
        evalContext,
      );
      renderTechnicalAccordion(latestSnapshot);
    }

    shouldFlashErrors = false;
    focusedErrorFieldKey = null;
  };

  return {
    element: root,
    update(snapshot: StudioSessionSnapshot): void {
      latestSnapshot = snapshot;
      const errSig = snapshot.diagnostics
        .filter((d) => d.severity === 'error')
        .map((d) => `${d.code}:${d.path}:${d.message}`)
        .join('|');
      if (errSig.length > 0 && errSig !== lastErrorSignature) {
        shouldFlashErrors = true;
      } else if (errSig.length === 0) {
        lastEditedParameterKey = null;
        focusedErrorFieldKey = null;
      }
      lastErrorSignature = errSig;
      render();
    },
    setPresetThumbnail(thumbKey: string, dataUrl: string): void {
      presetThumbnails.set(thumbKey, dataUrl);
      // Surgically hydrate matching thumbnail stage without resetting scroll position!
      const stage = content.querySelector<HTMLElement>(`[data-thumb-key="${thumbKey}"]`);
      if (stage) {
        const existingImg = stage.querySelector('img');
        if (existingImg) {
          existingImg.src = dataUrl;
        } else {
          const pulse = stage.querySelector('.animate-pulse');
          if (pulse) pulse.remove();
          const img = createEl(
            'img',
            'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105',
          );
          img.src = dataUrl;
          img.alt = '';
          stage.insertBefore(img, stage.firstChild);
        }
      }
    },
    setActiveTab(tab: InspectorTabId): void {
      activeTab = tab;
      render();
    },
  };
}
