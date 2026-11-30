import type { CommandRegistry } from '../../core/agent-api';
import type { ParameterValue } from '../../model/assets/contract';
import {
  isParameterEditable,
  isParameterVisible,
  PARAMETER_GROUPS,
  type ParameterDefinition,
  type ParameterGroupId,
} from '../../model/assets/parameter-schema';
import { PROP_CATALOG } from '../../model/catalog';
import { listPresetsForFamily } from '../../model/presets';
import type { StudioSessionSnapshot } from '../../model/studio';
import {
  getFamilyDisplayLabel,
  renderModelsTabContent,
} from '../catalog/catalog-panel';
import { createEl, createSvgIcon, ICONS } from '../components/dom-helpers';

export type InspectorTabId = 'models' | 'geometry' | 'structure' | 'appearance';

interface FamilyDescriptionPayload {
  readonly id: string;
  readonly version: number;
  readonly name: string;
  readonly schema: readonly ParameterDefinition[];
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

export function createParameterInspector(
  registry: CommandRegistry,
  onFeedback: (message: string) => void,
  onMobileClose?: () => void,
): ParameterInspectorController {
  const root = createEl(
    'aside',
    'flex flex-col h-full bg-white dark:bg-[#151a24] border-l border-slate-200/90 dark:border-slate-800/90 overflow-hidden select-none',
  );
  root.setAttribute('aria-label', 'Personalização do modelo');

  let activeTab: InspectorTabId = 'models';
  let latestSnapshot: StudioSessionSnapshot | null = null;
  let isSeedOpen = false;
  let isTechnicalOpen = false;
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

  const renderParameterControl = (
    def: ParameterDefinition,
    snapshot: StudioSessionSnapshot,
  ): HTMLElement => {
    const params = snapshot.recipe.parameters;
    const value = params[def.key] ?? def.defaultValue;
    const isLocked = snapshot.recipe.lockedParameters.includes(def.key);
    const editable = isParameterEditable(def, params);
    const fieldDiagnostics = snapshot.diagnostics.filter(
      (d) => d.path === `parameters.${def.key}`,
    );
    const hasError = fieldDiagnostics.some((d) => d.severity === 'error');

    const row = createEl(
      'div',
      `space-y-1.5 py-2.5 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0 ${
        hasError ? 'bg-red-50/70 dark:bg-red-950/25 -mx-1.5 px-1.5 rounded-lg' : ''
      }`,
    );

    const headerRow = createEl('div', 'flex items-center justify-between gap-2');
    const labelEl = createEl(
      'label',
      'text-xs font-medium text-slate-700 dark:text-slate-200 truncate',
      def.unit ? `${def.label} (${def.unit})` : def.label,
    );
    const inputId = `param-${def.key}`;
    labelEl.htmlFor = inputId;
    labelEl.title = def.description;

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
      registry.dispatch('recipe.patch', {
        parameters: { [def.key]: def.defaultValue },
      });
    });

    actions.append(lockBtn, resetBtn);
    headerRow.append(labelEl, actions);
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
        'w-20 px-2 py-1 text-xs font-mono tabular-nums text-right bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 focus:border-[#0f6858] dark:focus:border-teal-400',
      );
      numberInput.id = inputId;
      numberInput.type = 'number';
      numberInput.min = String(def.min);
      numberInput.max = String(def.max);
      numberInput.step = String(def.step);
      numberInput.value = String(numericValue);
      numberInput.disabled = !editable;

      const commitNumeric = (rawText: string): void => {
        const parsed = Number(rawText);
        if (!Number.isFinite(parsed)) {
          registry.dispatch('recipe.patch', { parameters: { [def.key]: Number.NaN } });
          return;
        }
        const nextVal = def.type === 'int' ? Math.round(parsed) : parsed;
        registry.dispatch('recipe.patch', {
          parameters: { [def.key]: nextVal },
        });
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
        'w-full appearance-none pl-2.5 pr-8 py-1.5 text-xs font-medium bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer focus:border-[#0f6858] dark:focus:border-teal-400 transition-colors',
      );
      select.id = inputId;
      select.disabled = !editable;
      for (const choice of def.choices) {
        const opt = createEl('option', '', choice.label);
        opt.value = choice.value;
        opt.selected = value === choice.value;
        select.appendChild(opt);
      }
      select.addEventListener('change', () => {
        registry.dispatch('recipe.patch', {
          parameters: { [def.key]: select.value },
        });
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
        registry.dispatch('recipe.patch', {
          parameters: { [def.key]: !checked },
        });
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
        registry.dispatch('recipe.patch', {
          parameters: { [def.key]: picker.value.toLowerCase() },
        });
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
          registry.dispatch('recipe.patch', {
            parameters: { [def.key]: hex },
          });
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
      row.appendChild(
        createEl(
          'p',
          `text-[11px] leading-snug ${
            diag.severity === 'error'
              ? 'text-red-600 dark:text-red-400'
              : 'text-amber-600 dark:text-amber-300'
          }`,
          diag.message,
        ),
      );
    }

    return row;
  };

  const renderGroupAccordions = (
    groupIds: readonly ParameterGroupId[],
    schema: readonly ParameterDefinition[],
    snapshot: StudioSessionSnapshot,
  ): number => {
    let renderedCount = 0;

    for (const groupId of groupIds) {
      const visibleDefs = schema.filter(
        (def) => def.group === groupId && isParameterVisible(def, snapshot.recipe.parameters),
      );
      if (visibleDefs.length === 0) continue;
      renderedCount += visibleDefs.length;

      const meta = PARAMETER_GROUPS.find((g) => g.id === groupId);
      const groupTitle = GROUP_LABELS_PT[groupId] ?? (meta ? meta.label : groupId);
      const isCollapsed = collapsedGroups.has(groupId);
      const allLocked = visibleDefs.every((d) => snapshot.recipe.lockedParameters.includes(d.key));

      const section = createEl(
        'section',
        'rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#191f2b] overflow-hidden',
      );
      const head = createEl(
        'div',
        'flex items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-50/80 dark:bg-[#1d2432] border-b border-slate-200/70 dark:border-slate-700/70',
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
          body.appendChild(renderParameterControl(def, snapshot));
        }
        section.appendChild(body);
      }

      content.appendChild(section);
    }

    return renderedCount;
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
    const presets = listPresetsForFamily(snapshot.activeFamilyId);
    const activePreset = snapshot.recipe.presetId
      ? presets.find((p) => p.id === snapshot.recipe.presetId)
      : undefined;
    const familyEntry = PROP_CATALOG.find((c) => c.id === snapshot.activeFamilyId);
    const familyLabel = getFamilyDisplayLabel(
      snapshot.activeFamilyId,
      familyEntry ? familyEntry.name : snapshot.activeFamilyId,
    );
    headerSubtitle.textContent = activePreset ? activePreset.name : `${familyLabel} personalizado`;
  };

  const render = (): void => {
    tabBar.innerHTML = '';
    for (const tab of tabs) {
      const isSelected = activeTab === tab.id;
      const btn = createEl(
        'button',
        `flex items-center justify-center gap-1.5 py-2.5 px-1 text-[11.5px] font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
          isSelected
            ? 'border-[#0f6858] dark:border-teal-400 text-[#0f6858] dark:text-teal-300 bg-[#e9f5f2]/65 dark:bg-teal-950/30 rounded-t-lg'
            : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
        }`,
      );
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isSelected));
      btn.setAttribute('data-inspector-tab', tab.id);
      btn.append(createSvgIcon(tab.icon, 13), createEl('span', '', tab.label));
      btn.addEventListener('click', () => {
        activeTab = tab.id;
        render();
      });
      tabBar.appendChild(btn);
    }

    content.innerHTML = '';
    if (!latestSnapshot) return;

    updateHeaderSubtitle(latestSnapshot);

    const errors = latestSnapshot.diagnostics.filter((d) => d.severity === 'error');
    if (errors.length > 0) {
      const banner = createEl(
        'div',
        'rounded-xl border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-950/35 p-3 space-y-1',
      );
      banner.setAttribute('role', 'alert');
      banner.appendChild(
        createEl(
          'div',
          'text-xs font-semibold text-red-700 dark:text-red-300',
          'Ajuste rejeitado — último modelo válido mantido',
        ),
      );
      for (const err of errors) {
        banner.appendChild(createEl('p', 'text-[11px] text-red-600 dark:text-red-200 leading-snug', err.message));
      }
      content.appendChild(banner);
    }

    const familyDesc = getFamilyDescription(latestSnapshot.activeFamilyId);

    if (activeTab === 'models') {
      renderModelsTabContent(content, {
        registry,
        snapshot: latestSnapshot,
        presetThumbnails,
        isSeedOpen,
        onToggleSeed: () => {
          isSeedOpen = !isSeedOpen;
          render();
        },
        onFeedback,
      });
    } else if (activeTab === 'geometry' && familyDesc) {
      renderGroupAccordions(GEOMETRY_GROUPS, familyDesc.schema, latestSnapshot);
    } else if (activeTab === 'structure' && familyDesc) {
      const count = renderGroupAccordions(STRUCTURE_GROUPS, familyDesc.schema, latestSnapshot);
      if (count === 0) {
        content.appendChild(
          createEl(
            'p',
            'text-xs text-slate-500 dark:text-slate-400 text-center py-6',
            'Todos os parâmetros estruturais deste modelo estão disponíveis em Geometria.',
          ),
        );
      }
    } else if (activeTab === 'appearance' && familyDesc) {
      renderGroupAccordions(APPEARANCE_GROUPS, familyDesc.schema, latestSnapshot);
      renderTechnicalAccordion(latestSnapshot);
    }
  };

  return {
    element: root,
    update(snapshot: StudioSessionSnapshot): void {
      latestSnapshot = snapshot;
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
