import type { AssetExportOutput, ExportFormat } from '../../agent/protocol';
import type { CommandRegistry } from '../../core/agent-api';
import { triggerBrowserDownload } from '../../export/download';
import { createEl, createSvgIcon, ICONS } from '../components/dom-helpers';

export interface ExportDialogController {
  open(initialMode?: 'export' | 'import'): void;
  close(): void;
  exportDirect(format: ExportFormat): void;
}

export function createExportDialog(
  registry: CommandRegistry,
  onStatusMessage: (msg: string) => void,
  onInspectIn3D?: () => void,
): ExportDialogController {
  const backdrop = createEl(
    'div',
    'fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/50 dark:bg-black/70 p-4',
  );
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', 'Exportar e importar arquivos');

  const card = createEl(
    'div',
    'w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden',
  );

  const header = createEl(
    'div',
    'px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3',
  );
  const titleGroup = createEl('div', 'flex items-center gap-2.5');
  const titleBadge = createEl(
    'span',
    'w-8 h-8 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0',
  );
  titleBadge.appendChild(createSvgIcon(ICONS.folder, 15));
  const titleTextWrap = createEl('div');
  titleTextWrap.append(
    createEl('h2', 'text-sm font-bold text-slate-900 dark:text-slate-100', 'Arquivo e Exportação'),
    createEl(
      'p',
      'text-[11px] text-slate-500 dark:text-slate-400',
      'Exporte malhas 3D prontas ou importe receitas determinísticas',
    ),
  );
  titleGroup.append(titleBadge, titleTextWrap);

  const closeBtn = createEl(
    'button',
    'p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
  );
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Fechar diálogo de exportação');
  closeBtn.appendChild(createSvgIcon(ICONS.close, 16));
  header.append(titleGroup, closeBtn);

  const body = createEl('div', 'p-5 space-y-5 max-h-[78vh] overflow-y-auto studio-scroll');

  const exportDirect = (format: ExportFormat): void => {
    const res = registry.dispatch<AssetExportOutput>('asset.export', { format });
    if (!res.ok || !res.data) {
      const msg = res.diagnostics[0]?.message ?? 'Falha ao exportar arquivo.';
      onStatusMessage(msg);
      return;
    }
    const data = res.data;
    const content =
      data.content instanceof Uint8Array ? new Uint8Array(data.content) : data.content;
    triggerBrowserDownload(content, data.filename, data.mimeType);
    if (data.companionFile) {
      triggerBrowserDownload(
        data.companionFile.content,
        data.companionFile.filename,
        data.companionFile.mimeType,
      );
    }
    onStatusMessage(`Exportado: ${data.filename}`);
  };

  // Export section
  const exportSection = createEl('section', 'space-y-2.5');
  const exportHeaderRow = createEl('div', 'flex items-center justify-between gap-2');
  exportHeaderRow.appendChild(
    createEl('h3', 'text-xs font-semibold text-slate-700 dark:text-slate-300', 'Exportar modelo atual'),
  );
  if (onInspectIn3D) {
    const inspect3dBtn = createEl(
      'button',
      'px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2330] hover:bg-[#e9f5f2] dark:hover:bg-teal-950/40 text-[11px] font-semibold text-[#0f6858] dark:text-teal-300 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
    );
    inspect3dBtn.type = 'button';
    inspect3dBtn.setAttribute('data-testid', 'export-open-3d-preview-btn');
    inspect3dBtn.append(
      createSvgIcon(ICONS.eye, 12),
      createEl('span', '', 'Inspecionar no Preview 3D'),
    );
    inspect3dBtn.addEventListener('click', () => {
      close();
      onInspectIn3D();
    });
    exportHeaderRow.appendChild(inspect3dBtn);
  }
  exportSection.appendChild(exportHeaderRow);

  const formats: readonly {
    format: ExportFormat;
    title: string;
    detail: string;
  }[] = [
    {
      format: 'glb',
      title: 'GLB 2.0 Binário (.glb)',
      detail: 'Preserva hierarquia, materiais PBR, UVs, normais e metadados PropCraft.',
    },
    {
      format: 'obj',
      title: 'Wavefront OBJ + MTL (.obj + .mtl)',
      detail: 'Malha estática com grupos semânticos e biblioteca de materiais MTL.',
    },
    {
      format: 'json',
      title: 'Receita Versionada (.recipe.json)',
      detail: 'Semente, estilo, LOD, travas e parâmetros para reprodução exata.',
    },
    {
      format: 'html',
      title: 'Visualizador 3D Standalone (.html)',
      detail: 'Arquivo HTML autônomo sem CDN com câmera orbital e inspeção técnica.',
    },
  ];

  const formatList = createEl('div', 'grid grid-cols-1 gap-2');
  for (const item of formats) {
    const btn = createEl(
      'button',
      'w-full text-left px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-[#1c2330] hover:bg-[#e9f5f2] dark:hover:bg-teal-950/40 hover:border-[#0f6858]/50 dark:hover:border-teal-500/50 transition-colors flex items-center justify-between gap-3 cursor-pointer',
    );
    btn.type = 'button';
    btn.setAttribute('data-export-format', item.format);
    const left = createEl('div', 'space-y-0.5');
    left.append(
      createEl('div', 'text-xs font-semibold text-slate-800 dark:text-slate-100', item.title),
      createEl('div', 'text-[11px] text-slate-500 dark:text-slate-400', item.detail),
    );
    const icon = createSvgIcon(ICONS.download, 16);
    icon.classList.add('text-[#0f6858]', 'dark:text-teal-400');
    btn.append(left, icon);

    btn.addEventListener('click', () => exportDirect(item.format));
    formatList.appendChild(btn);
  }
  exportSection.appendChild(formatList);

  // Import JSON recipe section
  const importSection = createEl(
    'section',
    'space-y-2.5 pt-4 border-t border-slate-200/80 dark:border-slate-800',
  );
  importSection.appendChild(
    createEl('h3', 'text-xs font-semibold text-slate-700 dark:text-slate-300', 'Importar receita JSON'),
  );

  const fileRow = createEl('div', 'flex items-center gap-2');
  const fileInput = createEl('input', 'hidden');
  fileInput.type = 'file';
  fileInput.accept = '.json,application/json';

  const fileBtn = createEl(
    'button',
    'px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1c2330] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer',
  );
  fileBtn.type = 'button';
  fileBtn.append(createSvgIcon(ICONS.upload, 13), document.createTextNode('Carregar .json'));
  fileBtn.addEventListener('click', () => fileInput.click());

  const importFeedback = createEl('div', 'text-[11px] min-h-[16px]');

  const textarea = createEl(
    'textarea',
    'w-full h-28 p-3 text-xs font-mono bg-slate-50 dark:bg-[#11151d] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-slate-100 resize-y focus:border-[#0f6858] dark:focus:border-teal-400',
  );
  textarea.placeholder = 'Cole aqui o conteúdo de um arquivo .recipe.json do PropCraft…';
  textarea.setAttribute('aria-label', 'Conteúdo JSON da receita');

  const applyImportBtn = createEl(
    'button',
    'px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white transition-colors cursor-pointer',
    'Validar e importar',
  );
  applyImportBtn.type = 'button';

  const runImport = (jsonText: string): void => {
    const res = registry.dispatch('recipe.import', { json: jsonText });
    if (res.ok) {
      importFeedback.className = 'text-[11px] text-emerald-600 dark:text-emerald-400';
      importFeedback.textContent = 'Receita validada e aplicada com sucesso.';
      onStatusMessage('Receita JSON importada com sucesso');
      close();
    } else {
      importFeedback.className = 'text-[11px] text-red-600 dark:text-red-400';
      importFeedback.textContent = res.diagnostics.map((d) => d.message).join(' ');
    }
  };

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    void file.text().then((text) => {
      textarea.value = text;
      runImport(text);
    });
  });

  applyImportBtn.addEventListener('click', () => runImport(textarea.value));

  fileRow.append(fileBtn, fileInput, applyImportBtn);
  importSection.append(textarea, fileRow, importFeedback);

  body.append(exportSection, importSection);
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

  return {
    open(initialMode = 'export'): void {
      importFeedback.textContent = '';
      backdrop.classList.remove('hidden');
      backdrop.classList.add('flex');
      if (initialMode === 'import') {
        textarea.focus();
      }
    },
    close,
    exportDirect,
  };
}
