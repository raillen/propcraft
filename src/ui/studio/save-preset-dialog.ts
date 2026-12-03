import type { CommandRegistry } from '../../core/agent-api';
import { triggerBrowserDownload } from '../../export/download';
import {
  buildSavedUserPreset,
  extractMonitorSetupSummary,
  MAX_SAVED_PRESET_DESCRIPTION_LENGTH,
  MAX_SAVED_PRESET_NAME_LENGTH,
  serializeSavedPresetToJson,
  type MonitorSetupSummary,
  type SavedUserPreset,
} from '../../model/saved-presets';
import type { StudioSessionSnapshot } from '../../model/studio';
import { getFamilyDisplayLabel } from '../catalog/catalog-panel';
import { createEl, createSvgIcon, ICONS } from '../components/dom-helpers';

export interface SavePresetDialogController {
  openSave(snapshot: StudioSessionSnapshot): void;
  openInspect(preset: SavedUserPreset): void;
  openImport(): void;
  close(): void;
}

const ARM_LABELS_PT: Readonly<Record<string, string>> = {
  'gas-spring': 'Braço a Gás',
  'pole-articulated': 'Mastro Articulado',
  'dual-rail': 'Trilho Horizontal',
  'heavy-boom': 'Braço Pantográfico',
};

const DISPLAY_LABELS_PT: Readonly<Record<string, string>> = {
  lcd: 'LCD Plano',
  'ultra-thin': 'OLED Ultrafino',
  curved: 'Tela Curva',
  crt: 'CRT Clássico',
  'retro-terminal': 'Terminal Fósforo',
  'retro-futurist': 'Retrofuturista',
  'broadcast-pvm': 'Broadcast PVM',
};

const ORIENTATION_SHORT_PT: Readonly<Record<string, string>> = {
  landscape: 'H',
  portrait: 'V',
};

export function formatMonitorSummaryLine(summary: MonitorSetupSummary): string {
  const displayLabel = DISPLAY_LABELS_PT[summary.displayType] ?? summary.displayType;
  const parts: string[] = [
    `${displayLabel} ${summary.diagonalInches}" (${summary.aspectRatio})`,
  ];
  if (summary.standStyle === 'ergonomic-arm') {
    const armLabel = summary.armModel ? (ARM_LABELS_PT[summary.armModel] ?? summary.armModel) : 'Braço Articulado';
    const orientCode = summary.screens
      .map((s) => ORIENTATION_SHORT_PT[s.orientation] ?? s.orientation)
      .join('+');
    const countText = summary.monitorCount === 1 ? '1 tela' : `${summary.monitorCount} telas (${orientCode})`;
    parts.push(armLabel, countText);
  }
  return parts.join(' · ');
}

export function createSavePresetDialog(
  registry: CommandRegistry,
  onStatusMessage: (msg: string) => void,
): SavePresetDialogController {
  const backdrop = createEl(
    'div',
    'fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/50 dark:bg-black/70 p-4',
  );
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Salvar e gerenciar presets JSON');
  backdrop.setAttribute('data-testid', 'save-preset-dialog');

  const card = createEl(
    'div',
    'w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden',
  );

  const header = createEl(
    'div',
    'px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3',
  );
  const titleGroup = createEl('div', 'flex items-center gap-2.5 min-w-0');
  const titleBadge = createEl(
    'span',
    'w-8 h-8 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0',
  );
  titleBadge.appendChild(createSvgIcon(ICONS.bookmark, 15));
  const titleTextWrap = createEl('div', 'min-w-0');
  const headingEl = createEl(
    'h2',
    'text-sm font-bold text-slate-900 dark:text-slate-100 truncate',
    'Salvar Preset',
  );
  const subtitleEl = createEl(
    'p',
    'text-[11px] text-slate-500 dark:text-slate-400 truncate',
    'Serializa o estado atual em JSON para armazenar e recarregar quando quiser',
  );
  titleTextWrap.append(headingEl, subtitleEl);
  titleGroup.append(titleBadge, titleTextWrap);

  const closeBtn = createEl(
    'button',
    'p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0',
  );
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Fechar diálogo de preset');
  closeBtn.appendChild(createSvgIcon(ICONS.close, 16));
  header.append(titleGroup, closeBtn);

  const body = createEl('div', 'p-5 space-y-4 max-h-[80vh] overflow-y-auto studio-scroll');

  card.append(header, body);
  backdrop.appendChild(card);
  document.body.appendChild(backdrop);

  const close = (): void => {
    backdrop.classList.add('hidden');
    backdrop.classList.remove('flex');
  };

  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) close();
  });
  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !backdrop.classList.contains('hidden')) {
      close();
    }
  });

  const openSave = (snapshot: StudioSessionSnapshot): void => {
    headingEl.textContent = 'Salvar Preset em JSON';
    subtitleEl.textContent =
      'Armazena a configuração completa atual para recarregar com 1 clique';
    body.innerHTML = '';

    const familyLabel = getFamilyDisplayLabel(snapshot.activeFamilyId, snapshot.activeFamilyId);
    const monitorSummary = extractMonitorSetupSummary(snapshot.recipe);
    const existingIds = new Set(snapshot.savedPresets.map((p) => p.id));

    // Active configuration summary strip (unboxed typographic metadata)
    const summaryBox = createEl(
      'div',
      'rounded-xl bg-slate-50 dark:bg-[#1c2330] border border-slate-200/80 dark:border-slate-700/70 px-3.5 py-2.5 space-y-1',
    );
    summaryBox.appendChild(
      createEl(
        'div',
        'text-[11px] font-semibold text-slate-700 dark:text-slate-200',
        'Configuração capturada',
      ),
    );
    const metaText = monitorSummary
      ? `${familyLabel} · ${formatMonitorSummaryLine(monitorSummary)} · LOD${snapshot.recipe.lod}`
      : `${familyLabel} · Design ${snapshot.recipe.designStyle} · ${snapshot.recipe.artisticStyle} · LOD${snapshot.recipe.lod} · Semente ${snapshot.recipe.seed}`;
    summaryBox.appendChild(
      createEl('p', 'text-xs text-slate-600 dark:text-slate-300 leading-snug', metaText),
    );
    body.appendChild(summaryBox);

    // Form
    const form = createEl('form', 'space-y-3.5');

    const nameField = createEl('div', 'space-y-1.5');
    const nameLabel = createEl(
      'label',
      'block text-xs font-semibold text-slate-700 dark:text-slate-200',
      'Nome do preset',
    );
    nameLabel.htmlFor = 'save-preset-name-input';

    const nameInput = createEl(
      'input',
      'w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11151d] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0f6858] dark:focus:border-teal-400 focus:ring-2 focus:ring-[#0f6858]/20 dark:focus:ring-teal-400/20 transition-colors',
    );
    nameInput.id = 'save-preset-name-input';
    nameInput.type = 'text';
    nameInput.maxLength = MAX_SAVED_PRESET_NAME_LENGTH;
    nameInput.placeholder = monitorSummary
      ? 'Ex.: Setup Triplo Braço a Gás'
      : `Ex.: ${familyLabel} Favorito`;
    nameInput.setAttribute('data-testid', 'save-preset-name-input');
    nameField.append(nameLabel, nameInput);

    const descField = createEl('div', 'space-y-1.5');
    const descLabel = createEl(
      'label',
      'block text-xs font-semibold text-slate-700 dark:text-slate-200',
      'Descrição (opcional)',
    );
    descLabel.htmlFor = 'save-preset-desc-input';

    const descInput = createEl(
      'input',
      'w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#11151d] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[#0f6858] dark:focus:border-teal-400 focus:ring-2 focus:ring-[#0f6858]/20 dark:focus:ring-teal-400/20 transition-colors',
    );
    descInput.id = 'save-preset-desc-input';
    descInput.type = 'text';
    descInput.maxLength = MAX_SAVED_PRESET_DESCRIPTION_LENGTH;
    descInput.placeholder = 'Ex.: 3 telas com ângulos laterais em 25° e central elevada';
    descInput.setAttribute('data-testid', 'save-preset-desc-input');
    descField.append(descLabel, descInput);

    // Didactic validation error container (hidden until needed)
    const errorBox = createEl(
      'div',
      'hidden rounded-xl border-2 border-red-400/90 dark:border-red-500/75 bg-red-50 dark:bg-red-950/45 p-3 space-y-1.5',
    );
    errorBox.setAttribute('role', 'alert');
    errorBox.setAttribute('data-testid', 'save-preset-error');

    // Live Serialized JSON Preview
    const jsonSection = createEl('div', 'space-y-1.5 pt-1');
    const jsonHeader = createEl('div', 'flex items-center justify-between gap-2');
    jsonHeader.appendChild(
      createEl(
        'span',
        'text-xs font-semibold text-slate-700 dark:text-slate-300',
        'JSON serializado em tempo real',
      ),
    );

    const jsonTools = createEl('div', 'flex items-center gap-1.5');
    const copyJsonBtn = createEl(
      'button',
      'px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2330] hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
    );
    copyJsonBtn.type = 'button';
    copyJsonBtn.append(createSvgIcon(ICONS.copy, 12), createEl('span', '', 'Copiar JSON'));

    const downloadJsonBtn = createEl(
      'button',
      'px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2330] hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
    );
    downloadJsonBtn.type = 'button';
    downloadJsonBtn.append(createSvgIcon(ICONS.download, 12), createEl('span', '', 'Baixar .json'));

    jsonTools.append(copyJsonBtn, downloadJsonBtn);
    jsonHeader.appendChild(jsonTools);

    const jsonPre = createEl(
      'pre',
      'w-full max-h-48 overflow-auto studio-scroll p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#11151d] text-[11px] font-mono text-slate-700 dark:text-slate-200 leading-relaxed select-text',
    );
    jsonPre.setAttribute('data-testid', 'save-preset-json-preview');

    const buildPreviewPreset = (): SavedUserPreset =>
      buildSavedUserPreset({
        name: nameInput.value.trim() || 'Meu Preset',
        description: descInput.value.trim(),
        recipe: snapshot.recipe,
        savedAt: new Date().toISOString(),
        existingIds,
      });

    let currentJsonText = '';
    const refreshJsonPreview = (): void => {
      const preview = buildPreviewPreset();
      currentJsonText = serializeSavedPresetToJson(preview);
      jsonPre.textContent = currentJsonText;
    };
    refreshJsonPreview();

    nameInput.addEventListener('input', () => {
      nameInput.removeAttribute('aria-invalid');
      nameInput.classList.remove('border-red-500', 'dark:border-red-400', 'studio-error-flash');
      errorBox.classList.add('hidden');
      refreshJsonPreview();
    });
    descInput.addEventListener('input', refreshJsonPreview);

    copyJsonBtn.addEventListener('click', () => {
      void navigator.clipboard?.writeText(currentJsonText).catch(() => {});
      onStatusMessage('JSON do preset copiado');
    });

    downloadJsonBtn.addEventListener('click', () => {
      const preview = buildPreviewPreset();
      triggerBrowserDownload(
        serializeSavedPresetToJson(preview),
        `${preview.id}.preset.json`,
        'application/json;charset=utf-8',
      );
      onStatusMessage(`Baixado: ${preview.id}.preset.json`);
    });

    jsonSection.append(jsonHeader, jsonPre);

    // Actions row
    const actionsRow = createEl(
      'div',
      'pt-2 flex items-center justify-end gap-2 border-t border-slate-200/80 dark:border-slate-800',
    );
    const cancelBtn = createEl(
      'button',
      'px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap',
      'Cancelar',
    );
    cancelBtn.type = 'button';
    cancelBtn.addEventListener('click', close);

    const submitBtn = createEl(
      'button',
      'px-4 py-2 rounded-xl bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap',
    );
    submitBtn.type = 'submit';
    submitBtn.setAttribute('data-testid', 'save-preset-submit-btn');
    submitBtn.append(createSvgIcon(ICONS.bookmark, 13), createEl('span', '', 'Salvar preset'));

    actionsRow.append(cancelBtn, submitBtn);

    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const res = registry.dispatch<{ readonly preset: SavedUserPreset; readonly json: string }>(
        'preset.save',
        {
          name: nameInput.value,
          description: descInput.value,
          savedAt: new Date().toISOString(),
        },
      );
      if (!res.ok || !res.data) {
        const firstErr = res.diagnostics[0];
        errorBox.innerHTML = '';
        errorBox.classList.remove('hidden', 'studio-error-flash');
        void errorBox.offsetWidth;
        errorBox.classList.add('studio-error-flash');
        errorBox.appendChild(
          createEl(
            'p',
            'text-xs font-semibold text-red-700 dark:text-red-200',
            firstErr?.message ?? 'Não foi possível salvar o preset.',
          ),
        );
        if (firstErr?.hint) {
          const hintP = createEl(
            'p',
            'text-[11px] text-red-800/90 dark:text-red-100/90',
          );
          hintP.append(
            createEl('strong', 'font-semibold', 'Como resolver: '),
            document.createTextNode(firstErr.hint),
          );
          errorBox.appendChild(hintP);
        }
        nameInput.setAttribute('aria-invalid', 'true');
        nameInput.classList.add('border-red-500', 'dark:border-red-400', 'studio-error-flash');
        nameInput.focus();
        return;
      }

      onStatusMessage(`Preset salvo: ${res.data.preset.name}`);
      close();
    });

    form.append(nameField, descField, errorBox, jsonSection, actionsRow);
    body.appendChild(form);

    backdrop.classList.remove('hidden');
    backdrop.classList.add('flex');
    window.requestAnimationFrame(() => nameInput.focus());
  };

  const openInspect = (preset: SavedUserPreset): void => {
    headingEl.textContent = preset.name;
    subtitleEl.textContent = preset.description || 'Objeto JSON completo deste preset salvo';
    body.innerHTML = '';

    const jsonText = serializeSavedPresetToJson(preset);
    const familyLabel = getFamilyDisplayLabel(preset.familyId, preset.familyId);
    const metaLine = preset.monitorSummary
      ? `${familyLabel} · ${formatMonitorSummaryLine(preset.monitorSummary)}`
      : `${familyLabel} · Design ${preset.recipe.designStyle} · ${preset.recipe.artisticStyle} · LOD${preset.recipe.lod}`;

    body.appendChild(
      createEl(
        'div',
        'rounded-xl bg-slate-50 dark:bg-[#1c2330] border border-slate-200/80 dark:border-slate-700/70 px-3.5 py-2.5 text-xs text-slate-600 dark:text-slate-300',
        metaLine,
      ),
    );

    const jsonPre = createEl(
      'pre',
      'w-full max-h-72 overflow-auto studio-scroll p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#11151d] text-[11px] font-mono text-slate-700 dark:text-slate-200 leading-relaxed select-text',
    );
    jsonPre.setAttribute('data-testid', 'inspect-preset-json-content');
    jsonPre.textContent = jsonText;
    body.appendChild(jsonPre);

    const footer = createEl(
      'div',
      'pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 dark:border-slate-800',
    );

    const leftBtns = createEl('div', 'flex items-center gap-2');
    const copyBtn = createEl(
      'button',
      'px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2330] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
    );
    copyBtn.type = 'button';
    copyBtn.append(createSvgIcon(ICONS.copy, 13), createEl('span', '', 'Copiar JSON'));
    copyBtn.addEventListener('click', () => {
      void navigator.clipboard?.writeText(jsonText).catch(() => {});
      onStatusMessage('JSON copiado para a área de transferência');
    });

    const dlBtn = createEl(
      'button',
      'px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2330] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
    );
    dlBtn.type = 'button';
    dlBtn.append(createSvgIcon(ICONS.download, 13), createEl('span', '', 'Baixar .json'));
    dlBtn.addEventListener('click', () => {
      triggerBrowserDownload(jsonText, `${preset.id}.preset.json`, 'application/json;charset=utf-8');
      onStatusMessage(`Baixado: ${preset.id}.preset.json`);
    });
    leftBtns.append(copyBtn, dlBtn);

    const loadBtn = createEl(
      'button',
      'px-4 py-2 rounded-xl bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
      'Carregar preset',
    );
    loadBtn.type = 'button';
    loadBtn.addEventListener('click', () => {
      const res = registry.dispatch('preset.loadSaved', { presetId: preset.id });
      if (res.ok) {
        onStatusMessage(`Preset carregado: ${preset.name}`);
        close();
      } else {
        onStatusMessage(res.diagnostics[0]?.message ?? 'Erro ao carregar preset.');
      }
    });

    footer.append(leftBtns, loadBtn);
    body.appendChild(footer);

    backdrop.classList.remove('hidden');
    backdrop.classList.add('flex');
  };

  const openImport = (): void => {
    headingEl.textContent = 'Importar Preset JSON';
    subtitleEl.textContent = 'Cole o JSON de um preset salvo ou carregue um arquivo .preset.json';
    body.innerHTML = '';

    const textarea = createEl(
      'textarea',
      'w-full h-44 p-3 text-xs font-mono bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 resize-y focus:border-[#0f6858] dark:focus:border-teal-400',
    );
    textarea.placeholder = 'Cole aqui o JSON de um preset salvo ou coleção do PropCraft…';
    textarea.setAttribute('aria-label', 'JSON do preset salvo para importar');
    textarea.setAttribute('data-testid', 'import-saved-preset-textarea');

    const errorBox = createEl(
      'div',
      'hidden rounded-xl border-2 border-red-400/90 dark:border-red-500/75 bg-red-50 dark:bg-red-950/45 p-3 space-y-1',
    );
    errorBox.setAttribute('role', 'alert');

    const fileInput = createEl('input', 'hidden');
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';

    const runImport = (rawJson: string): void => {
      const res = registry.dispatch<{
        readonly importedPresets: readonly SavedUserPreset[];
      }>('preset.importSavedJson', { json: rawJson, loadFirst: true });

      if (!res.ok || !res.data) {
        const firstErr = res.diagnostics[0];
        errorBox.innerHTML = '';
        errorBox.classList.remove('hidden');
        errorBox.appendChild(
          createEl(
            'p',
            'text-xs font-semibold text-red-700 dark:text-red-200',
            firstErr?.message ?? 'Não foi possível importar o JSON informado.',
          ),
        );
        if (firstErr?.hint) {
          const hintP = createEl('p', 'text-[11px] text-red-800/90 dark:text-red-100/90');
          hintP.append(
            createEl('strong', 'font-semibold', 'Como resolver: '),
            document.createTextNode(firstErr.hint),
          );
          errorBox.appendChild(hintP);
        }
        return;
      }

      const count = res.data.importedPresets.length;
      onStatusMessage(
        count === 1
          ? `Preset importado e carregado: ${res.data.importedPresets[0]?.name ?? ''}`
          : `${count} presets importados com sucesso`,
      );
      close();
    };

    fileInput.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      void file.text().then((txt) => {
        textarea.value = txt;
        runImport(txt);
      });
    });

    const footer = createEl(
      'div',
      'pt-2 flex items-center justify-between gap-2 border-t border-slate-200/80 dark:border-slate-800',
    );
    const fileBtn = createEl(
      'button',
      'px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2330] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
    );
    fileBtn.type = 'button';
    fileBtn.append(createSvgIcon(ICONS.upload, 13), createEl('span', '', 'Carregar arquivo .json'));
    fileBtn.addEventListener('click', () => fileInput.click());

    const submitBtn = createEl(
      'button',
      'px-4 py-2 rounded-xl bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
      'Importar e carregar',
    );
    submitBtn.type = 'button';
    submitBtn.setAttribute('data-testid', 'import-saved-preset-submit-btn');
    submitBtn.addEventListener('click', () => runImport(textarea.value));

    footer.append(fileBtn, fileInput, submitBtn);
    body.append(textarea, errorBox, footer);

    backdrop.classList.remove('hidden');
    backdrop.classList.add('flex');
    window.requestAnimationFrame(() => textarea.focus());
  };

  return {
    openSave,
    openInspect,
    openImport,
    close,
  };
}
