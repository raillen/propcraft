import type { CommandRegistry } from '../../core/agent-api';
import type { AssetLod } from '../../model/assets/contract';
import { PROP_CATALOG } from '../../model/catalog';
import { listPresetsForFamily } from '../../model/presets';
import type { SavedUserPreset } from '../../model/saved-presets';
import type { StudioSessionSnapshot } from '../../model/studio';
import { createEl, createSvgIcon, ICONS } from '../components/dom-helpers';

const FAMILY_LABELS_PT: Readonly<Record<string, string>> = {
  'furniture.table': 'Mesas',
  'containers.barrel': 'Barris',
  'furniture.chair': 'Cadeiras',
  'containers.crate': 'Caixas',
  'containers.bottle': 'Garrafas',
  'furniture.shelf': 'Estantes',
  'furniture.cabinet': 'Armários',
  'street.park-bench': 'Bancos de Praça',
  'street.street-bin': 'Lixeiras Urbanas',
  'street.street-light': 'Postes de Iluminação',
  'appliances.refrigerator': 'Geladeiras',
  'electronics.monitor': 'Monitores',
  'furniture.sofa': 'Sofás',
  'lighting-decor.desk-lamp': 'Luminárias de Mesa',
  'appliances.stove': 'Fogões',
  'furniture.bed': 'Camas',
  'furniture.desk': 'Escrivaninhas',
  'lighting-decor.floor-lamp': 'Luminárias de Piso',
  'furniture.stool': 'Banquetas',
  'furniture.armchair': 'Poltronas',
  'furniture.nightstand': 'Criados-Mudos',
  'furniture.dresser': 'Cômodas',
  'furniture.ottoman': 'Pufes',
  'furniture.counter': 'Balcões',
  'furniture.wardrobe-rack': 'Araras',
  'electronics.television': 'Televisores',
  'electronics.laptop': 'Notebooks',
  'electronics.desktop-computer': 'Computadores de Mesa',
  'electronics.radio': 'Rádios e Boomboxes',
  'electronics.keyboard': 'Teclados',
  'electronics.mouse': 'Mouses',
  'electronics.speaker': 'Caixas de Som',
  'electronics.smartphone': 'Celulares',
  'electronics.tablet': 'Tablets',
  'electronics.router': 'Roteadores Wi-Fi',
  'electronics.game-console': 'Consoles de Videogame',
  'electronics.remote-control': 'Controles Remotos',
  'appliances.microwave': 'Micro-ondas',
  'appliances.washing-machine': 'Lavadoras de Roupas',
  'appliances.toaster': 'Torradeiras',
  'appliances.blender': 'Liquidificadores',
};

const ARM_SHORT_PT: Readonly<Record<string, string>> = {
  'gas-spring': 'Braço a Gás',
  'pole-articulated': 'Mastro',
  'dual-rail': 'Trilho',
  'heavy-boom': 'Pantográfico',
};

export function getFamilyDisplayLabel(familyId: string, fallbackName: string): string {
  return FAMILY_LABELS_PT[familyId] ?? fallbackName;
}

function formatSavedPresetMeta(preset: SavedUserPreset): string {
  const fam = getFamilyDisplayLabel(preset.familyId, preset.familyId);
  if (preset.monitorSummary) {
    const ms = preset.monitorSummary;
    if (ms.standStyle === 'ergonomic-arm') {
      const arm = ms.armModel ? (ARM_SHORT_PT[ms.armModel] ?? ms.armModel) : 'Braço';
      const screens = ms.monitorCount === 1 ? '1 tela' : `${ms.monitorCount} telas`;
      return `${fam} · ${screens} · ${arm} · ${ms.diagonalInches}"`;
    }
    return `${fam} · ${ms.diagonalInches}" (${ms.aspectRatio})`;
  }
  return `${fam} · ${preset.recipe.designStyle} · ${preset.recipe.artisticStyle} · LOD${preset.recipe.lod}`;
}

export type PresetDesignFilter = 'all' | 'neutral' | 'atompunk' | 'steampunk';

const DESIGN_BADGE_LABELS_PT: Readonly<Record<string, string>> = {
  neutral: 'Neutro',
  atompunk: 'Atompunk',
  steampunk: 'Steampunk',
};

export interface ModelsTabOptions {
  readonly registry: CommandRegistry;
  readonly snapshot: StudioSessionSnapshot;
  readonly presetThumbnails: ReadonlyMap<string, string>;
  readonly isSeedOpen: boolean;
  readonly designFilter?: PresetDesignFilter;
  readonly onChangeDesignFilter?: (filter: PresetDesignFilter) => void;
  readonly onToggleSeed: () => void;
  readonly onFeedback: (message: string) => void;
  readonly onOpenSavePreset?: () => void;
  readonly onInspectSavedPreset?: (preset: SavedUserPreset) => void;
  readonly onOpenImportSavedPreset?: () => void;
}

export function renderModelsTabContent(
  container: HTMLElement,
  options: ModelsTabOptions,
): void {
  const {
    registry,
    snapshot,
    presetThumbnails,
    isSeedOpen,
    designFilter = 'all',
    onChangeDesignFilter,
    onToggleSeed,
    onFeedback,
    onOpenSavePreset,
    onInspectSavedPreset,
    onOpenImportSavedPreset,
  } = options;

  // 1. Família (Category / Prop Family Selector — mirrors PolyCraft "Categoria")
  const familySection = createEl('section', 'space-y-2');
  const familyLabel = createEl(
    'label',
    'block text-xs font-semibold text-slate-700 dark:text-slate-300',
    'Categoria',
  );
  familyLabel.htmlFor = 'propcraft-family-select';

  const implementedFamilies = PROP_CATALOG.filter((entry) => entry.status === 'implemented');
  const plannedFamilies = PROP_CATALOG.filter((entry) => entry.status === 'planned');

  const selectWrap = createEl('div', 'relative');
  const selectIcon = createEl(
    'span',
    'pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#0f6858] dark:text-teal-400',
  );
  selectIcon.appendChild(createSvgIcon(ICONS.cube, 15));

  const familySelect = createEl(
    'select',
    'w-full appearance-none pl-9 pr-9 py-2.5 text-[13px] font-semibold rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1a202c] text-slate-800 dark:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 focus:border-[#0f6858] dark:focus:border-teal-400 transition-colors cursor-pointer',
  );
  familySelect.id = 'propcraft-family-select';
  familySelect.setAttribute('data-testid', 'family-select');

  for (const family of implementedFamilies) {
    const presetCount = listPresetsForFamily(family.id).length;
    const label = `${getFamilyDisplayLabel(family.id, family.name)} (${presetCount} modelos)`;
    const opt = createEl('option', '', label);
    opt.value = family.id;
    opt.selected = snapshot.activeFamilyId === family.id;
    familySelect.appendChild(opt);
  }

  if (plannedFamilies.length > 0) {
    const optGroup = document.createElement('optgroup');
    optGroup.label = 'Em breve no catálogo';
    for (const planned of plannedFamilies) {
      const opt = createEl('option', '', `${planned.name} (planejado)`);
      opt.value = planned.id;
      opt.disabled = true;
      optGroup.appendChild(opt);
    }
    familySelect.appendChild(optGroup);
  }

  familySelect.addEventListener('change', () => {
    if (familySelect.value !== snapshot.activeFamilyId) {
      registry.dispatch('recipe.create', { familyId: familySelect.value });
    }
  });

  const chevron = createEl(
    'span',
    'pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500',
  );
  chevron.appendChild(createSvgIcon(ICONS.chevronDown, 15));

  selectWrap.append(selectIcon, familySelect, chevron);
  familySection.append(familyLabel, selectWrap);
  container.appendChild(familySection);

  // 2. Meus presets salvos (JSON serialized user setups with 1-click reload)
  const savedSection = createEl('section', 'space-y-2');
  savedSection.setAttribute('data-testid', 'saved-presets-section');

  const savedHeader = createEl('div', 'flex items-center justify-between gap-2');
  const savedTitleWrap = createEl('div', 'flex items-center gap-1.5 min-w-0');
  savedTitleWrap.append(
    createEl(
      'h3',
      'text-xs font-semibold text-slate-700 dark:text-slate-300 truncate',
      'Meus presets salvos',
    ),
    createEl(
      'span',
      'text-[11px] text-slate-400 dark:text-slate-500 tabular-nums shrink-0',
      `(${snapshot.savedPresets.length})`,
    ),
  );

  const savedActions = createEl('div', 'flex items-center gap-1 shrink-0');
  if (onOpenImportSavedPreset) {
    const importBtn = createEl(
      'button',
      'px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap',
      'Importar',
    );
    importBtn.type = 'button';
    importBtn.title = 'Importar preset JSON salvo';
    importBtn.setAttribute('data-testid', 'catalog-import-saved-preset-btn');
    importBtn.addEventListener('click', onOpenImportSavedPreset);
    savedActions.appendChild(importBtn);
  }
  if (onOpenSavePreset) {
    const saveBtn = createEl(
      'button',
      'px-2.5 py-1 rounded-lg bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap',
    );
    saveBtn.type = 'button';
    saveBtn.title = 'Salvar configuração atual em JSON';
    saveBtn.setAttribute('data-testid', 'catalog-save-preset-btn');
    saveBtn.append(createSvgIcon(ICONS.bookmark, 11), createEl('span', '', 'Salvar atual'));
    saveBtn.addEventListener('click', onOpenSavePreset);
    savedActions.appendChild(saveBtn);
  }
  savedHeader.append(savedTitleWrap, savedActions);
  savedSection.appendChild(savedHeader);

  if (snapshot.savedPresets.length === 0) {
    const emptyNote = createEl(
      'p',
      'rounded-xl border border-dashed border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-[#191f2b]/60 px-3 py-2.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed',
      'Nenhum preset salvo ainda. Clique em "Salvar atual" para guardar sua configuração de braço, telas ou prop em JSON.',
    );
    savedSection.appendChild(emptyNote);
  } else {
    const savedList = createEl('div', 'space-y-1.5');
    for (const saved of snapshot.savedPresets) {
      const isActive = snapshot.activeSavedPresetId === saved.id;
      const row = createEl(
        'div',
        `rounded-xl border transition-colors flex items-center gap-1.5 p-1.5 ${
          isActive
            ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35'
            : 'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600'
        }`,
      );
      row.setAttribute('data-saved-preset-card', saved.id);

      const loadBtn = createEl(
        'button',
        'flex-1 min-w-0 text-left px-2 py-1 rounded-lg cursor-pointer',
      );
      loadBtn.type = 'button';
      loadBtn.setAttribute('aria-label', `Carregar preset ${saved.name}`);
      loadBtn.setAttribute('aria-pressed', String(isActive));
      loadBtn.setAttribute('data-load-saved-preset', saved.id);

      const titleLine = createEl(
        'div',
        `text-xs font-semibold truncate ${
          isActive
            ? 'text-[#0b4f43] dark:text-teal-200'
            : 'text-slate-800 dark:text-slate-100'
        }`,
        saved.name,
      );
      const metaLine = createEl(
        'div',
        'text-[10.5px] text-slate-500 dark:text-slate-400 truncate mt-0.5',
        formatSavedPresetMeta(saved),
      );
      loadBtn.append(titleLine, metaLine);
      if (saved.description) {
        loadBtn.appendChild(
          createEl(
            'div',
            'text-[10.5px] text-slate-400 dark:text-slate-500 truncate mt-0.5',
            saved.description,
          ),
        );
      }
      loadBtn.addEventListener('click', () => {
        const res = registry.dispatch('preset.loadSaved', { presetId: saved.id });
        if (res.ok) {
          onFeedback(`Preset carregado: ${saved.name}`);
        } else {
          onFeedback(res.diagnostics[0]?.message ?? 'Erro ao carregar preset salvo.');
        }
      });

      const iconGroup = createEl('div', 'flex items-center gap-0.5 shrink-0');

      if (onInspectSavedPreset) {
        const jsonBtn = createEl(
          'button',
          'w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-[#0f6858] dark:hover:text-teal-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
        );
        jsonBtn.type = 'button';
        jsonBtn.title = `Ver JSON de ${saved.name}`;
        jsonBtn.setAttribute('aria-label', `Ver JSON de ${saved.name}`);
        jsonBtn.setAttribute('data-inspect-saved-preset', saved.id);
        jsonBtn.appendChild(createSvgIcon(ICONS.code, 13));
        jsonBtn.addEventListener('click', () => onInspectSavedPreset(saved));
        iconGroup.appendChild(jsonBtn);
      }

      const deleteBtn = createEl(
        'button',
        'w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer',
      );
      deleteBtn.type = 'button';
      deleteBtn.title = `Excluir preset ${saved.name}`;
      deleteBtn.setAttribute('aria-label', `Excluir preset ${saved.name}`);
      deleteBtn.setAttribute('data-delete-saved-preset', saved.id);
      deleteBtn.appendChild(createSvgIcon(ICONS.trash, 13));
      deleteBtn.addEventListener('click', () => {
        const res = registry.dispatch('preset.deleteSaved', { presetId: saved.id });
        if (res.ok) {
          onFeedback(`Preset removido: ${saved.name}`);
        }
      });
      iconGroup.appendChild(deleteBtn);

      row.append(loadBtn, iconGroup);
      savedList.appendChild(row);
    }
    savedSection.appendChild(savedList);
  }
  container.appendChild(savedSection);

  // 3. Modelos prontos (2-column visual card gallery with real 3D transparent thumbnails)
  const allPresets = listPresetsForFamily(snapshot.activeFamilyId);
  const presets =
    designFilter === 'all'
      ? allPresets
      : allPresets.filter((p) => p.designStyle === designFilter);
  const presetSection = createEl('section', 'space-y-2.5');
  const presetHeader = createEl('div', 'flex items-center justify-between');
  presetHeader.append(
    createEl('h3', 'text-xs font-semibold text-slate-700 dark:text-slate-300', 'Modelos prontos'),
    createEl(
      'span',
      'text-[11px] text-slate-400 dark:text-slate-500 tabular-nums',
      `${presets.length} de ${allPresets.length}`,
    ),
  );
  presetSection.appendChild(presetHeader);

  if (onChangeDesignFilter) {
    const filterRow = createEl('div', 'grid grid-cols-4 gap-1');
    filterRow.setAttribute('role', 'group');
    filterRow.setAttribute('aria-label', 'Filtrar modelos prontos por design');
    const filterItems: readonly { id: PresetDesignFilter; label: string }[] = [
      { id: 'all', label: 'Todos' },
      { id: 'neutral', label: 'Neutro' },
      { id: 'atompunk', label: 'Atompunk' },
      { id: 'steampunk', label: 'Steampunk' },
    ];
    for (const item of filterItems) {
      const isSelected = designFilter === item.id;
      const btn = createEl(
        'button',
        `px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer truncate ${
          isSelected
            ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/50 text-[#0f6858] dark:text-teal-200'
            : 'border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
        }`,
        item.label,
      );
      btn.type = 'button';
      btn.setAttribute('data-design-filter', item.id);
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.addEventListener('click', () => onChangeDesignFilter(item.id));
      filterRow.appendChild(btn);
    }
    presetSection.appendChild(filterRow);
  }

  const presetGrid = createEl('div', 'grid grid-cols-[repeat(auto-fill,minmax(152px,1fr))] gap-2.5');
  for (const preset of presets) {
    const isActive = snapshot.recipe.presetId === preset.id;
    const thumbKey = `${preset.generatorId}:${preset.id}`;
    const thumbUrl = presetThumbnails.get(thumbKey);

    const card = createEl(
      'button',
      `group text-left rounded-xl border overflow-hidden transition-all duration-150 flex flex-col cursor-pointer ${
        isActive
          ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/35 ring-1 ring-[#0f6858]/20 dark:ring-teal-400/20'
          : 'border-slate-200/90 dark:border-slate-700/80 bg-white dark:bg-[#1a202c] hover:border-slate-300 dark:hover:border-slate-600 hover:shadow-xs'
      }`,
    );
    card.type = 'button';
    card.setAttribute('data-preset-id', preset.id);
    card.setAttribute('aria-pressed', String(isActive));

    const stage = createEl(
      'div',
      `relative w-full aspect-[4/3] overflow-hidden flex items-center justify-center p-1.5 ${
        isActive
          ? 'bg-[#dfeee9] dark:bg-[#132927]'
          : 'bg-[#edf2f7] dark:bg-[#141923] group-hover:bg-[#e7eef5] dark:group-hover:bg-[#181f2c]'
      }`,
    );
    stage.setAttribute('data-thumb-key', thumbKey);

    if (thumbUrl) {
      const img = createEl(
        'img',
        'w-full h-full object-contain transition-transform duration-200 group-hover:scale-105',
      );
      img.src = thumbUrl;
      img.alt = preset.name;
      stage.appendChild(img);
    } else {
      const placeholder = createEl(
        'div',
        'w-8 h-8 rounded-lg bg-slate-200/70 dark:bg-slate-700/40 animate-pulse',
      );
      stage.appendChild(placeholder);
    }

    if (isActive) {
      const checkBadge = createEl(
        'span',
        'absolute top-2 right-2 w-5 h-5 rounded-full bg-[#0f6858] dark:bg-teal-500 text-white flex items-center justify-center shadow-xs',
      );
      checkBadge.appendChild(createSvgIcon(ICONS.check, 12));
      stage.appendChild(checkBadge);
    }

    const meta = createEl('div', 'px-2.5 py-2 flex-1 flex flex-col justify-start');
    const nameEl = createEl(
      'div',
      `text-[12.5px] font-semibold leading-snug line-clamp-1 ${
        isActive
          ? 'text-[#0b4f43] dark:text-teal-200'
          : 'text-slate-800 dark:text-slate-100'
      }`,
      preset.name,
    );
    const descEl = createEl(
      'div',
      `text-[11px] leading-snug mt-0.5 line-clamp-2 ${
        isActive
          ? 'text-[#2b685d] dark:text-teal-300/80'
          : 'text-slate-500 dark:text-slate-400'
      }`,
      preset.description,
    );
    meta.append(nameEl, descEl);
    if (preset.designStyle !== 'neutral') {
      meta.appendChild(
        createEl(
          'div',
          'text-[10px] font-semibold uppercase tracking-wider text-[#0f6858] dark:text-teal-400 mt-1',
          DESIGN_BADGE_LABELS_PT[preset.designStyle] ?? preset.designStyle,
        ),
      );
    }

    card.append(stage, meta);
    card.addEventListener('click', () => {
      registry.dispatch('preset.apply', {
        familyId: preset.generatorId,
        presetId: preset.id,
      });
    });

    presetGrid.appendChild(card);
  }
  presetSection.appendChild(presetGrid);
  container.appendChild(presetSection);

  // 3. Collapsible "Semente e LOD" accordion (mirrors PolyCraft's clean collapsible seed box)
  const seedCard = createEl(
    'section',
    'rounded-xl border border-slate-200/90 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#191f2b] overflow-hidden',
  );

  const seedHeaderBtn = createEl(
    'button',
    'w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer',
  );
  seedHeaderBtn.type = 'button';
  seedHeaderBtn.setAttribute('aria-expanded', String(isSeedOpen));

  const seedLeft = createEl('div', 'min-w-0');
  seedLeft.append(
    createEl(
      'div',
      'text-xs font-semibold text-slate-700 dark:text-slate-200',
      'Semente da geração e LOD',
    ),
    createEl(
      'div',
      'text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate mt-0.5',
      `${snapshot.recipe.seed} · LOD${snapshot.recipe.lod}`,
    ),
  );
  const seedChevron = createSvgIcon(isSeedOpen ? ICONS.chevronDown : ICONS.chevronRight, 15);
  seedChevron.classList.add('text-slate-400');
  seedHeaderBtn.append(seedLeft, seedChevron);
  seedHeaderBtn.addEventListener('click', onToggleSeed);
  seedCard.appendChild(seedHeaderBtn);

  if (isSeedOpen) {
    const seedBody = createEl(
      'div',
      'px-3.5 pb-3.5 pt-2.5 space-y-3 border-t border-slate-200/80 dark:border-slate-700/70 bg-white dark:bg-[#161b26]',
    );

    const seedRow = createEl('div', 'flex items-center gap-1.5');
    const seedInput = createEl(
      'input',
      'flex-1 min-w-0 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#11151e] text-slate-800 dark:text-slate-100 focus:border-[#0f6858] dark:focus:border-teal-400',
    );
    seedInput.type = 'text';
    seedInput.value = snapshot.recipe.seed;
    seedInput.setAttribute('aria-label', 'Semente determinística');
    seedInput.addEventListener('change', () => {
      const next = seedInput.value.trim();
      if (next.length > 0) {
        registry.dispatch('recipe.patch', { seed: next });
      }
    });

    const copyBtn = createEl(
      'button',
      'p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1b2230] text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer',
    );
    copyBtn.type = 'button';
    copyBtn.title = 'Copiar semente';
    copyBtn.setAttribute('aria-label', 'Copiar semente');
    copyBtn.appendChild(createSvgIcon(ICONS.copy, 14));
    copyBtn.addEventListener('click', () => {
      void navigator.clipboard?.writeText(snapshot.recipe.seed).catch(() => {});
      onFeedback(`Semente copiada: ${snapshot.recipe.seed}`);
    });
    seedRow.append(seedInput, copyBtn);

    // LOD 3-step segmented bar
    const lodWrap = createEl('div', 'space-y-1.5');
    lodWrap.appendChild(
      createEl('div', 'text-[11px] font-semibold text-slate-600 dark:text-slate-400', 'Nível de detalhe (LOD)'),
    );
    const lodGrid = createEl('div', 'grid grid-cols-3 gap-1.5');
    const lodItems: readonly { lod: AssetLod; label: string; hint: string }[] = [
      { lod: 0, label: 'LOD 0', hint: 'Hero' },
      { lod: 1, label: 'LOD 1', hint: 'Médio' },
      { lod: 2, label: 'LOD 2', hint: 'Distante' },
    ];
    for (const item of lodItems) {
      const active = snapshot.recipe.lod === item.lod;
      const btn = createEl(
        'button',
        `py-1.5 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
          active
            ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/50 text-[#0f6858] dark:text-teal-300'
            : 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-[#1a202c] text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`,
      );
      btn.type = 'button';
      btn.setAttribute('data-lod', String(item.lod));
      btn.append(
        createEl('div', 'text-[11px] font-mono font-semibold', item.label),
        createEl('div', 'text-[10px] opacity-75', item.hint),
      );
      btn.addEventListener('click', () => {
        registry.dispatch('recipe.patch', { lod: item.lod });
      });
      lodGrid.appendChild(btn);
    }
    lodWrap.appendChild(lodGrid);

    const lockCount = snapshot.recipe.lockedParameters.length;
    const lockNote = createEl(
      'p',
      'text-[11px] text-slate-500 dark:text-slate-400 leading-snug',
      lockCount > 0
        ? `${lockCount} parâmetro(s) travado(s) serão mantidos ao clicar em Aleatório.`
        : 'Use o cadeado nas abas Geometria, Estrutura ou Aparência para fixar valores.',
    );

    seedBody.append(seedRow, lodWrap, lockNote);
    seedCard.appendChild(seedBody);
  }

  container.appendChild(seedCard);
}
