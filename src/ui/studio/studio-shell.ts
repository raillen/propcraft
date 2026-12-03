import type { StudioAgentInstance } from '../../agent/commands';
import type { ExportFormat } from '../../agent/protocol';
import { APP_NAME, APP_VERSION } from '../../app-version';
import { ARTISTIC_STYLES, type AssetResult } from '../../model/assets/contract';
import { PROP_CATALOG } from '../../model/catalog';
import { inferStructuralArchetype } from '../../model/design-styles/archetypes';
import {
  DESIGN_STYLES,
  getDesignStyleDescriptor,
  resolveDefaultComponentInstances,
  resolveDefaultComponentParameters,
  resolveDefaultDesignParameters,
} from '../../model/design-styles/registry';
import { listPresetsForFamily } from '../../model/presets';
import {
  VIEWPORT_BACKGROUNDS,
  type CameraPresetId,
  type ViewportBackgroundId,
} from '../../model/settings';
import type { StudioSessionSnapshot } from '../../model/studio';
import {
  createStudioViewport,
  type StudioViewportController,
} from '../../rendering/viewport/studio-viewport';
import { createEl, createSvgIcon, ICONS } from '../components/dom-helpers';
import { createParameterInspector } from '../inspectors/parameter-inspector';
import { createExportDialog } from './export-dialog';
import { createSavePresetDialog } from './save-preset-dialog';

export interface StudioShellController {
  dispose(): void;
}

const STYLE_LABELS_PT: Readonly<Record<string, string>> = {
  'realistic-pbr': 'PBR Estúdio',
  'stylized-hq': 'Estilizado HQ',
  'cartoon-cozy': 'Cartoon Cozy',
  'realistic-low-poly': 'Low-Poly Realista',
  'hand-painted': 'Pintado à Mão',
  'toon-fantasy': 'Toon Fantasia',
  'retro-ps1': 'Retrô PS1',
};

const DESIGN_SHORT_LABELS_PT: Readonly<Record<string, string>> = {
  neutral: 'Neutro',
  atompunk: 'Atompunk',
  steampunk: 'Steampunk',
};

function computeMeshBytes(asset: AssetResult): number {
  let bytes = 0;
  for (const part of asset.parts) {
    bytes +=
      part.mesh.positions.byteLength +
      part.mesh.normals.byteLength +
      part.mesh.uvs.byteLength +
      part.mesh.indices.byteLength;
  }
  return bytes;
}

function formatByteSizePt(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function createAboutModal(): { open: () => void; close: () => void } {
  const backdrop = createEl(
    'div',
    'fixed inset-0 z-50 hidden items-center justify-center bg-slate-900/50 dark:bg-black/70 p-4',
  );
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-label', `Sobre ${APP_NAME}`);

  const card = createEl(
    'div',
    'w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#171d28] text-slate-900 dark:text-slate-100 shadow-2xl overflow-hidden',
  );

  const head = createEl(
    'div',
    'px-5 py-4 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between',
  );
  const brand = createEl('div', 'flex items-center gap-2.5');
  const badge = createEl(
    'span',
    'w-8 h-8 rounded-xl bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center',
  );
  badge.appendChild(createSvgIcon(ICONS.cube, 16));
  const titleWrap = createEl('div');
  titleWrap.append(
    createEl('h2', 'text-sm font-bold', APP_NAME),
    createEl('p', 'text-[11px] font-mono text-slate-400', `ALPHA ${APP_VERSION}`),
  );
  brand.append(badge, titleWrap);

  const closeBtn = createEl(
    'button',
    'p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer',
  );
  closeBtn.type = 'button';
  closeBtn.setAttribute('aria-label', 'Fechar informações');
  closeBtn.appendChild(createSvgIcon(ICONS.close, 16));
  head.append(brand, closeBtn);

  const implementedCount = PROP_CATALOG.filter((c) => c.status === 'implemented').length;
  const plannedCount = PROP_CATALOG.filter((c) => c.status === 'planned').length;

  const body = createEl('div', 'p-5 space-y-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed');
  body.append(
    createEl(
      'p',
      '',
      'Estúdio procedural determinístico para gerar props 3D modulares com materiais PBR, encaixes validados, LODs e exportação direta para GLB 2.0, OBJ+MTL, JSON e HTML.',
    ),
  );

  const statsBox = createEl(
    'div',
    'rounded-xl bg-slate-50 dark:bg-[#1c2330] border border-slate-200/80 dark:border-slate-700/70 p-3 space-y-1.5',
  );
  statsBox.append(
    createEl('div', 'font-semibold text-slate-800 dark:text-slate-100', 'Atalhos rápidos'),
    createEl('div', 'flex justify-between', 'Arrastar no 3D: orbitar · Scroll: zoom · Botão direito: mover'),
    createEl('div', 'font-mono text-[11px] text-slate-500 dark:text-slate-400', 'Ctrl+Z Desfazer · Ctrl+Y Refazer · F Enquadrar'),
    createEl(
      'div',
      'pt-1.5 mt-1.5 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px] text-slate-500 dark:text-slate-400',
      `Catálogo atual: ${implementedCount} famílias ativas · ${plannedCount} planejadas no roadmap.`,
    ),
  );
  body.appendChild(statsBox);

  card.append(head, body);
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
    if (ev.key === 'Escape' && !backdrop.classList.contains('hidden')) close();
  });

  return {
    open(): void {
      backdrop.classList.remove('hidden');
      backdrop.classList.add('flex');
    },
    close,
  };
}

export function mountStudioShell(
  container: HTMLElement,
  agent: StudioAgentInstance,
): StudioShellController {
  container.innerHTML = '';

  const shell = createEl(
    'div',
    'relative flex h-screen w-screen overflow-hidden bg-[#edf2f7] dark:bg-[#11151d] text-slate-900 dark:text-slate-100',
  );

  // Full-Bleed Dominant 3D Viewport Preview Pane (toggle-able)
  const viewportMain = createEl('main', 'relative flex-1 min-w-0 h-full overflow-hidden');
  viewportMain.setAttribute('data-testid', 'viewport-preview-pane');
  viewportMain.setAttribute('aria-label', 'Preview 3D interativo');
  const canvasHost = createEl('div', 'w-full h-full');
  viewportMain.appendChild(canvasHost);

  // Toast status feedback (quiet, centered near bottom so it never covers any top header)
  const toastEl = createEl(
    'div',
    'pointer-events-none fixed bottom-16 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-[#0f6858]/30 dark:border-teal-500/40 shadow-md text-xs font-medium text-[#0f6858] dark:text-teal-200 opacity-0 transition-opacity duration-150',
  );
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  shell.appendChild(toastEl);

  let toastTimer = 0;
  const showToast = (msg: string): void => {
    toastEl.textContent = msg;
    toastEl.classList.remove('opacity-0');
    toastEl.classList.add('opacity-100');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('opacity-100');
      toastEl.classList.add('opacity-0');
    }, 2400);
  };

  const togglePreviewPane = (explicitVisible?: boolean): void => {
    const currentVisible = agent.getSnapshot().viewport.showPreviewPane;
    const nextVisible = explicitVisible !== undefined ? explicitVisible : !currentVisible;
    agent.registry.dispatch('session.setViewport', {
      viewport: { showPreviewPane: nextVisible },
    });
    showToast(nextVisible ? 'Preview 3D ativado' : 'Preview 3D ocultado');
  };

  const aboutModal = createAboutModal();
  const exportDialog = createExportDialog(agent.registry, showToast, () => {
    if (!agent.getSnapshot().viewport.showPreviewPane) {
      togglePreviewPane(true);
    }
    viewportRef?.reframe();
  });
  const savePresetDialog = createSavePresetDialog(agent.registry, showToast);

  // ============================================================================
  // TOP FLOATING BAR: Unified flex row prevents overlap on narrow mobile screens
  // ============================================================================
  const topFloatingBar = createEl(
    'div',
    'pointer-events-none absolute top-3 inset-x-3 sm:top-3.5 sm:inset-x-3.5 z-20 flex items-start justify-between gap-2',
  );

  const topLeftCluster = createEl(
    'div',
    'flex flex-wrap items-center gap-2 min-w-0',
  );

  const brandCard = createEl(
    'div',
    'pointer-events-auto flex items-center gap-2 sm:gap-2.5 pl-1.5 pr-2 sm:pl-2 sm:pr-2.5 py-1 sm:py-1.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm shrink-0',
  );
  const brandIcon = createEl(
    'span',
    'w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0',
  );
  brandIcon.appendChild(createSvgIcon(ICONS.cube, 16));

  const brandText = createEl('div', 'leading-tight');
  const brandTitle = createEl(
    'div',
    'text-[12px] sm:text-[13px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap',
  );
  const brandStrong = createEl('span', 'font-bold', 'PropCraft');
  const brandLight = createEl(
    'span',
    'hidden sm:inline font-medium text-slate-600 dark:text-slate-300 ml-1',
    'Studio',
  );
  brandTitle.append(brandStrong, brandLight);
  const brandVersion = createEl(
    'div',
    'text-[9px] sm:text-[9.5px] font-semibold tracking-wider text-slate-400 dark:text-slate-500 uppercase mt-0.5',
    `ALPHA ${APP_VERSION}`,
  );
  brandText.append(brandTitle, brandVersion);

  const helpBtn = createEl(
    'button',
    'w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 flex items-center justify-center transition-colors cursor-pointer shrink-0',
  );
  helpBtn.type = 'button';
  helpBtn.title = 'Sobre o PropCraft Studio e atalhos';
  helpBtn.setAttribute('aria-label', 'Sobre o PropCraft Studio');
  helpBtn.appendChild(createSvgIcon(ICONS.help, 12));
  helpBtn.addEventListener('click', () => aboutModal.open());

  brandCard.append(brandIcon, brandText, helpBtn);

  // Real Mesh Telemetry Card (triangles, parts, actual mesh byte size)
  const metricsCard = createEl(
    'div',
    'pointer-events-auto hidden md:flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm text-xs text-slate-600 dark:text-slate-300 tabular-nums',
  );
  metricsCard.setAttribute('data-testid', 'studio-metrics-bar');

  const triItem = createEl('span', 'flex items-center gap-1.5 whitespace-nowrap');
  const triIcon = createSvgIcon(ICONS.triangle, 12);
  triIcon.classList.add('text-slate-400');
  const triStrong = createEl('strong', 'font-semibold text-slate-800 dark:text-slate-100', '0');
  triItem.append(triIcon, triStrong, createEl('span', 'text-slate-500 dark:text-slate-400', 'tris'));

  const sep1 = createEl('span', 'w-px h-3.5 bg-slate-200 dark:bg-slate-700');
  sep1.setAttribute('aria-hidden', 'true');

  const partsItem = createEl('span', 'flex items-center gap-1.5 whitespace-nowrap');
  const partsIcon = createSvgIcon(ICONS.layers, 12);
  partsIcon.classList.add('text-slate-400');
  const partsStrong = createEl('strong', 'font-semibold text-slate-800 dark:text-slate-100', '0');
  partsItem.append(partsIcon, partsStrong, createEl('span', 'text-slate-500 dark:text-slate-400', 'peças'));

  const sep2 = createEl('span', 'w-px h-3.5 bg-slate-200 dark:bg-slate-700');
  sep2.setAttribute('aria-hidden', 'true');

  const sizeItem = createEl('span', 'flex items-center gap-1.5 whitespace-nowrap');
  const sizeIcon = createSvgIcon(ICONS.fileCode, 12);
  sizeIcon.classList.add('text-slate-400');
  const sizeStrong = createEl('strong', 'font-semibold text-slate-800 dark:text-slate-100', '0 KB');
  sizeItem.append(sizeIcon, createEl('span', 'text-slate-500 dark:text-slate-400', 'malha'), sizeStrong);

  metricsCard.append(triItem, sep1, partsItem, sep2, sizeItem);
  topLeftCluster.append(brandCard, metricsCard);

  // ============================================================================
  // TOP-RIGHT FLOATING CLUSTER: Undo/Redo + Style/Backdrop Dropdown + Day/Night
  // ============================================================================
  const topRightCluster = createEl(
    'div',
    'pointer-events-auto flex items-center gap-1.5 sm:gap-2 shrink-0',
  );

  // Compact Undo/Redo capsule
  const historyCapsule = createEl(
    'div',
    'hidden sm:flex items-center p-1 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm',
  );
  const undoBtn = createEl(
    'button',
    'w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer',
  );
  undoBtn.type = 'button';
  undoBtn.title = 'Desfazer (Ctrl+Z)';
  undoBtn.setAttribute('aria-label', 'Desfazer');
  undoBtn.appendChild(createSvgIcon(ICONS.undo, 14));
  undoBtn.addEventListener('click', () => {
    agent.registry.dispatch('session.undo');
  });

  const redoBtn = createEl(
    'button',
    'w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer',
  );
  redoBtn.type = 'button';
  redoBtn.title = 'Refazer (Ctrl+Y)';
  redoBtn.setAttribute('aria-label', 'Refazer');
  redoBtn.appendChild(createSvgIcon(ICONS.redo, 14));
  redoBtn.addEventListener('click', () => {
    agent.registry.dispatch('session.redo');
  });
  historyCapsule.append(undoBtn, redoBtn);

  // Orthogonal Design Style Dropdown Popover
  const designWrap = createEl('div', 'relative');
  const designTrigger = createEl(
    'button',
    'h-9 px-2.5 sm:px-3 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800/90 text-[11.5px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap',
  );
  designTrigger.type = 'button';
  designTrigger.title = 'Estilo de Design (forma, módulos e materiais)';
  designTrigger.setAttribute('aria-haspopup', 'menu');
  designTrigger.setAttribute('aria-expanded', 'false');
  designTrigger.setAttribute('data-testid', 'design-dropdown-trigger');

  const designIcon = createSvgIcon(ICONS.layers, 14);
  designIcon.classList.add('text-[#0f6858]', 'dark:text-teal-400');
  const designLabelSpan = createEl('span', '', 'Neutro');
  const designChevron = createSvgIcon(ICONS.chevronDown, 13);
  designChevron.classList.add('text-slate-400');
  designTrigger.append(designIcon, designLabelSpan, designChevron);

  const designPopover = createEl(
    'div',
    'hidden absolute right-0 mt-2 w-72 max-h-[70vh] overflow-y-auto studio-scroll rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-2 z-30',
  );
  designPopover.setAttribute('role', 'menu');
  designPopover.setAttribute('data-testid', 'design-dropdown-popover');
  designWrap.append(designTrigger, designPopover);

  // Artistic Representation & Backdrop Dropdown Popover
  const styleWrap = createEl('div', 'relative');
  const styleTrigger = createEl(
    'button',
    'h-9 px-2.5 sm:px-3 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800/90 text-[11.5px] sm:text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap',
  );
  styleTrigger.type = 'button';
  styleTrigger.title = 'Representação artística e cenário';
  styleTrigger.setAttribute('aria-haspopup', 'menu');
  styleTrigger.setAttribute('aria-expanded', 'false');
  styleTrigger.setAttribute('data-testid', 'style-dropdown-trigger');

  const styleSparkle = createSvgIcon(ICONS.sparkles, 14);
  styleSparkle.classList.add('text-[#0f6858]', 'dark:text-teal-400');
  const styleLabelSpan = createEl('span', '', 'PBR Estúdio');
  const styleChevron = createSvgIcon(ICONS.chevronDown, 13);
  styleChevron.classList.add('text-slate-400');
  styleTrigger.append(styleSparkle, styleLabelSpan, styleChevron);

  const stylePopover = createEl(
    'div',
    'hidden absolute right-0 mt-2 w-64 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2 space-y-2 z-30',
  );
  stylePopover.setAttribute('role', 'menu');
  styleWrap.append(styleTrigger, stylePopover);

  // Day / Night Toggle Button
  let isDarkTheme = false;
  const themeBtn = createEl(
    'button',
    'w-9 h-9 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800/90 text-slate-700 dark:text-amber-300 flex items-center justify-center transition-colors cursor-pointer shrink-0',
  );
  themeBtn.type = 'button';
  themeBtn.title = 'Alternar tema claro / escuro';
  themeBtn.setAttribute('aria-label', 'Alternar tema claro ou escuro');
  themeBtn.setAttribute('data-testid', 'theme-toggle');

  const syncThemeIcon = (): void => {
    themeBtn.innerHTML = '';
    themeBtn.appendChild(createSvgIcon(isDarkTheme ? ICONS.moon : ICONS.sun, 16));
  };
  syncThemeIcon();

  const applyTheme = (dark: boolean): void => {
    isDarkTheme = dark;
    document.documentElement.classList.toggle('dark', dark);
    syncThemeIcon();
    const targetBg: ViewportBackgroundId = dark ? 'studio-dark' : 'light-cyclorama';
    agent.registry.dispatch('session.setViewport', {
      viewport: { background: targetBg },
    });
  };

  themeBtn.addEventListener('click', () => {
    applyTheme(!isDarkTheme);
  });

  // Toggle 3D Viewport Preview Pane Button (V shortcut)
  const previewHideBtn = createEl(
    'button',
    'h-9 px-2.5 sm:px-3 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800/90 text-[11.5px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0',
  );
  previewHideBtn.type = 'button';
  previewHideBtn.title = 'Ocultar painel de Preview 3D (V)';
  previewHideBtn.setAttribute('aria-label', 'Alternar Preview 3D');
  previewHideBtn.setAttribute('aria-pressed', 'true');
  previewHideBtn.setAttribute('data-testid', 'toggle-3d-preview-btn');
  previewHideBtn.append(
    createSvgIcon(ICONS.eyeOff, 14),
    createEl('span', 'hidden sm:inline', 'Ocultar 3D'),
  );
  previewHideBtn.addEventListener('click', () => togglePreviewPane(false));

  topRightCluster.append(previewHideBtn, historyCapsule, designWrap, styleWrap, themeBtn);
  topFloatingBar.append(topLeftCluster, topRightCluster);
  viewportMain.appendChild(topFloatingBar);

  // ============================================================================
  // BOTTOM FLOATING CONTROLS: Left Camera/Grid Capsule + Right Aleatorio/Arquivo
  // ============================================================================
  let viewportRef: StudioViewportController | null = null;

  const bottomLeftBar = createEl(
    'div',
    'absolute bottom-16 sm:bottom-4 left-1/2 -translate-x-1/2 sm:left-4 sm:translate-x-0 z-20 flex items-center gap-0.5 p-1 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm',
  );
  bottomLeftBar.setAttribute('role', 'toolbar');
  bottomLeftBar.setAttribute('aria-label', 'Controles de câmera e visualização');

  const makeViewportIconBtn = (
    label: string,
    iconPaths: readonly string[],
    testId: string,
    onClick: () => void,
  ): HTMLButtonElement => {
    const btn = createEl(
      'button',
      'w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
    );
    btn.type = 'button';
    btn.title = label;
    btn.setAttribute('aria-label', label);
    btn.setAttribute('data-viewport-toggle', testId);
    btn.appendChild(createSvgIcon(iconPaths, 15));
    btn.addEventListener('click', onClick);
    bottomLeftBar.appendChild(btn);
    return btn;
  };

  makeViewportIconBtn('Aproximar zoom', ICONS.zoomIn, 'zoomIn', () => viewportRef?.zoomIn());
  makeViewportIconBtn('Afastar zoom', ICONS.zoomOut, 'zoomOut', () => viewportRef?.zoomOut());
  makeViewportIconBtn('Enquadrar modelo (F)', ICONS.focus, 'reframe', () => viewportRef?.reframe());

  const autoRotateBtn = makeViewportIconBtn('Rotação automática', ICONS.rotate, 'autoRotate', () => {
    const cur = agent.getSnapshot().viewport.autoRotate;
    agent.registry.dispatch('session.setViewport', { viewport: { autoRotate: !cur } });
  });

  const gridBtn = makeViewportIconBtn('Alternar grade do piso', ICONS.grid, 'grid', () => {
    const cur = agent.getSnapshot().viewport.showGrid;
    agent.registry.dispatch('session.setViewport', { viewport: { showGrid: !cur } });
  });

  const wireBtn = makeViewportIconBtn('Alternar wireframe', ICONS.wireframe, 'wireframe', () => {
    const cur = agent.getSnapshot().viewport.showWireframe;
    agent.registry.dispatch('session.setViewport', { viewport: { showWireframe: !cur } });
  });

  // Inspection Overlays & Camera Angles Popover
  const inspectWrap = createEl('div', 'relative');
  const inspectTrigger = createEl(
    'button',
    'w-8 h-8 rounded-lg flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer',
  );
  inspectTrigger.type = 'button';
  inspectTrigger.title = 'Ângulos de câmera e inspeção (Bounds, Pivô, Encaixes)';
  inspectTrigger.setAttribute('aria-label', 'Ângulos de câmera e overlays de inspeção');
  inspectTrigger.setAttribute('data-testid', 'overlays-menu-trigger');
  inspectTrigger.appendChild(createSvgIcon(ICONS.eye, 15));

  const inspectPopover = createEl(
    'div',
    'hidden absolute bottom-11 left-0 sm:left-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-2.5 space-y-2.5 z-30',
  );
  inspectWrap.append(inspectTrigger, inspectPopover);
  bottomLeftBar.appendChild(inspectWrap);
  viewportMain.appendChild(bottomLeftBar);

  // Bottom-Right Floating Action Dock (Aleatório + Arquivo ▾ + mobile Personalizar)
  const bottomRightDock = createEl(
    'div',
    'absolute bottom-3.5 left-1/2 -translate-x-1/2 sm:left-auto sm:translate-x-0 sm:right-4 z-20 flex items-center gap-2',
  );

  const savePresetDockBtn = createEl(
    'button',
    'h-10 px-3.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm hover:bg-[#e9f5f2] dark:hover:bg-teal-950/40 hover:border-[#0f6858]/40 dark:hover:border-teal-500/40 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap',
  );
  savePresetDockBtn.type = 'button';
  savePresetDockBtn.title = 'Salvar configuração atual como preset JSON';
  savePresetDockBtn.setAttribute('data-testid', 'save-preset-btn');
  savePresetDockBtn.append(
    createSvgIcon(ICONS.bookmark, 14),
    createEl('span', '', 'Salvar preset'),
  );
  savePresetDockBtn.addEventListener('click', () => {
    closeAllPopovers();
    savePresetDialog.openSave(agent.getSnapshot());
  });

  const randomizeBtn = createEl(
    'button',
    'h-10 px-3.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap',
  );
  randomizeBtn.type = 'button';
  randomizeBtn.setAttribute('data-testid', 'randomize-btn');
  randomizeBtn.append(createSvgIcon(ICONS.shuffle, 14), createEl('span', '', 'Aleatório'));
  randomizeBtn.addEventListener('click', () => {
    agent.registry.dispatch('recipe.randomize', {});
  });

  // Arquivo Dropdown (Quick export GLB/OBJ/JSON/HTML + Save/Import JSON)
  const fileWrap = createEl('div', 'relative');
  const fileTrigger = createEl(
    'button',
    'h-10 px-4 rounded-xl bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white shadow-sm text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap',
  );
  fileTrigger.type = 'button';
  fileTrigger.setAttribute('aria-haspopup', 'menu');
  fileTrigger.setAttribute('aria-expanded', 'false');
  fileTrigger.setAttribute('data-testid', 'file-menu-trigger');
  fileTrigger.append(
    createSvgIcon(ICONS.folder, 14),
    createEl('span', '', 'Arquivo'),
    createSvgIcon(ICONS.chevronDown, 13),
  );

  const filePopover = createEl(
    'div',
    'hidden absolute bottom-12 right-0 w-56 rounded-2xl bg-white dark:bg-[#181e29] border border-slate-200 dark:border-slate-700 shadow-xl p-1.5 space-y-0.5 z-30',
  );
  filePopover.setAttribute('role', 'menu');

  const quickExports: readonly { format: ExportFormat; label: string; ext: string }[] = [
    { format: 'glb', label: 'Exportar GLB 2.0', ext: '.glb' },
    { format: 'obj', label: 'Exportar OBJ + MTL', ext: '.obj' },
    { format: 'json', label: 'Salvar Receita JSON', ext: '.json' },
    { format: 'html', label: 'Exportar Viewer 3D', ext: '.html' },
  ];

  for (const item of quickExports) {
    const btn = createEl(
      'button',
      'w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#e9f5f2] dark:hover:bg-teal-950/50 hover:text-[#0f6858] dark:hover:text-teal-300 flex items-center justify-between gap-2 transition-colors cursor-pointer',
    );
    btn.type = 'button';
    btn.setAttribute('data-quick-export', item.format);
    const left = createEl('span', 'flex items-center gap-2');
    left.append(createSvgIcon(ICONS.download, 13), createEl('span', '', item.label));
    btn.append(left, createEl('span', 'text-[10.5px] font-mono text-slate-400', item.ext));
    btn.addEventListener('click', () => {
      closeAllPopovers();
      exportDialog.exportDirect(item.format);
    });
    filePopover.appendChild(btn);
  }

  filePopover.appendChild(createEl('div', 'my-1 border-t border-slate-100 dark:border-slate-800'));

  const savePresetMenuBtn = createEl(
    'button',
    'w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#e9f5f2] dark:hover:bg-teal-950/50 hover:text-[#0f6858] dark:hover:text-teal-300 flex items-center gap-2 transition-colors cursor-pointer',
  );
  savePresetMenuBtn.type = 'button';
  savePresetMenuBtn.append(
    createSvgIcon(ICONS.bookmark, 13),
    createEl('span', '', 'Salvar preset atual…'),
  );
  savePresetMenuBtn.addEventListener('click', () => {
    closeAllPopovers();
    savePresetDialog.openSave(agent.getSnapshot());
  });

  const openImportBtn = createEl(
    'button',
    'w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer',
  );
  openImportBtn.type = 'button';
  openImportBtn.append(createSvgIcon(ICONS.upload, 13), createEl('span', '', 'Importar receita JSON…'));
  openImportBtn.addEventListener('click', () => {
    closeAllPopovers();
    exportDialog.open('import');
  });

  const openFullDialogBtn = createEl(
    'button',
    'w-full px-3 py-2 rounded-xl text-left text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer',
  );
  openFullDialogBtn.type = 'button';
  openFullDialogBtn.append(createSvgIcon(ICONS.folder, 13), createEl('span', '', 'Abrir central de arquivos…'));
  openFullDialogBtn.addEventListener('click', () => {
    closeAllPopovers();
    exportDialog.open('export');
  });

  filePopover.append(savePresetMenuBtn, openImportBtn, openFullDialogBtn);
  fileWrap.append(fileTrigger, filePopover);

  // Mobile-only "Personalizar" button to open the right sheet (matches PolyCraft mobile!)
  const mobileCustomizeBtn = createEl(
    'button',
    'lg:hidden h-10 px-3.5 rounded-xl bg-white/95 dark:bg-[#181e29]/95 border border-slate-200/90 dark:border-slate-700/75 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap',
  );
  mobileCustomizeBtn.type = 'button';
  mobileCustomizeBtn.setAttribute('data-testid', 'mobile-customize-btn');
  mobileCustomizeBtn.append(createSvgIcon(ICONS.sliders, 14), createEl('span', '', 'Personalizar'));

  bottomRightDock.append(savePresetDockBtn, randomizeBtn, fileWrap, mobileCustomizeBtn);
  viewportMain.appendChild(bottomRightDock);

  // ============================================================================
  // SINGLE UNIFIED RIGHT SIDEBAR ("Personalização") + FOCUSED MODE HEADER BAR
  // ============================================================================
  let isMobileDrawerOpen = false;
  const drawerBackdrop = createEl(
    'div',
    'fixed inset-0 z-30 bg-slate-900/40 dark:bg-black/60 hidden lg:hidden',
  );
  const inspectorSlot = createEl(
    'div',
    'w-[min(92vw,376px)] lg:w-[376px] shrink-0 h-full z-40 lg:static fixed inset-y-0 right-0 flex flex-col transition-transform duration-200',
  );

  // Focused-mode utility header (shown only when the 3D Viewport Preview pane is toggled OFF)
  const focusedHeaderBar = createEl(
    'div',
    'hidden shrink-0 items-center justify-between gap-3 px-4 py-2.5 bg-white dark:bg-[#151a24] border-b border-slate-200/90 dark:border-slate-800',
  );
  focusedHeaderBar.setAttribute('data-testid', 'preview-collapsed-bar');

  const focusedLeft = createEl('div', 'flex items-center gap-2.5 min-w-0');
  const focusedBrandIcon = createEl(
    'span',
    'w-7 h-7 rounded-lg bg-[#0f6858] dark:bg-teal-600 text-white flex items-center justify-center shrink-0',
  );
  focusedBrandIcon.appendChild(createSvgIcon(ICONS.cube, 14));
  const focusedBrandText = createEl('div', 'min-w-0');
  focusedBrandText.appendChild(
    createEl(
      'div',
      'text-xs font-bold text-slate-900 dark:text-slate-100 truncate',
      'PropCraft Studio',
    ),
  );
  const focusedMetricsText = createEl(
    'div',
    'text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate',
    'Preview 3D oculto',
  );
  focusedBrandText.appendChild(focusedMetricsText);
  focusedLeft.append(focusedBrandIcon, focusedBrandText);

  const focusedActions = createEl('div', 'flex items-center gap-1.5 shrink-0');

  const focusedSaveBtn = createEl(
    'button',
    'h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1b2230] hover:bg-slate-50 dark:hover:bg-slate-800 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
  );
  focusedSaveBtn.type = 'button';
  focusedSaveBtn.setAttribute('data-testid', 'focused-save-preset-btn');
  focusedSaveBtn.append(createSvgIcon(ICONS.bookmark, 13), createEl('span', 'hidden sm:inline', 'Salvar preset'));
  focusedSaveBtn.addEventListener('click', () => savePresetDialog.openSave(agent.getSnapshot()));

  const focusedExportBtn = createEl(
    'button',
    'h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#1b2230] hover:bg-slate-50 dark:hover:bg-slate-800 text-[11.5px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
  );
  focusedExportBtn.type = 'button';
  focusedExportBtn.append(createSvgIcon(ICONS.folder, 13), createEl('span', 'hidden sm:inline', 'Exportar'));
  focusedExportBtn.addEventListener('click', () => exportDialog.open('export'));

  const previewShowBtn = createEl(
    'button',
    'h-8 px-3 rounded-lg bg-[#0f6858] hover:bg-[#0c5649] dark:bg-teal-600 dark:hover:bg-teal-500 text-white text-[11.5px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap',
  );
  previewShowBtn.type = 'button';
  previewShowBtn.title = 'Abrir painel de Preview 3D em tempo real (V)';
  previewShowBtn.setAttribute('aria-label', 'Mostrar Preview 3D');
  previewShowBtn.setAttribute('aria-pressed', 'false');
  previewShowBtn.setAttribute('data-testid', 'show-3d-preview-btn');
  previewShowBtn.append(createSvgIcon(ICONS.eye, 13), createEl('span', '', 'Mostrar Preview 3D'));
  previewShowBtn.addEventListener('click', () => togglePreviewPane(true));

  focusedActions.append(focusedSaveBtn, focusedExportBtn, previewShowBtn);
  focusedHeaderBar.append(focusedLeft, focusedActions);

  const syncLayoutVisibility = (): void => {
    const showPreview = agent.getSnapshot().viewport.showPreviewPane;
    const isDesktop = window.innerWidth >= 1024;

    viewportMain.classList.toggle('hidden', !showPreview);
    viewportMain.setAttribute('aria-hidden', String(!showPreview));
    focusedHeaderBar.classList.toggle('hidden', showPreview);
    focusedHeaderBar.classList.toggle('flex', !showPreview);

    if (!showPreview) {
      // Focused configuration mode: inspector fills clean centered workspace on desktop & full screen on mobile.
      inspectorSlot.className =
        'flex-1 min-w-0 max-w-3xl mx-auto w-full h-full z-40 static flex flex-col border-x border-slate-200/90 dark:border-slate-800 shadow-xs';
      drawerBackdrop.classList.add('hidden');
    } else if (isDesktop) {
      inspectorSlot.className =
        'w-[376px] shrink-0 h-full z-40 static flex flex-col';
      drawerBackdrop.classList.add('hidden');
    } else {
      inspectorSlot.className =
        `w-[min(92vw,376px)] shrink-0 h-full z-40 fixed inset-y-0 right-0 flex flex-col transition-transform duration-200 ${
          isMobileDrawerOpen ? 'shadow-2xl' : 'translate-x-full'
        }`;
      drawerBackdrop.classList.toggle('hidden', !isMobileDrawerOpen);
    }

    mobileCustomizeBtn.setAttribute('aria-expanded', String(isMobileDrawerOpen));
    viewportRef?.setVisible(showPreview);
  };

  const inspectorPanel = createParameterInspector(agent.registry, showToast, {
    onMobileClose: () => {
      isMobileDrawerOpen = false;
      syncLayoutVisibility();
    },
    onOpenSavePreset: () => {
      savePresetDialog.openSave(agent.getSnapshot());
    },
    onInspectSavedPreset: (preset) => {
      savePresetDialog.openInspect(preset);
    },
    onOpenImportSavedPreset: () => {
      savePresetDialog.openImport();
    },
  });
  inspectorPanel.element.classList.add('flex-1', 'min-h-0');
  inspectorSlot.append(focusedHeaderBar, inspectorPanel.element);

  mobileCustomizeBtn.addEventListener('click', () => {
    isMobileDrawerOpen = !isMobileDrawerOpen;
    syncLayoutVisibility();
  });
  drawerBackdrop.addEventListener('click', () => {
    isMobileDrawerOpen = false;
    syncLayoutVisibility();
  });
  window.addEventListener('resize', syncLayoutVisibility);
  syncLayoutVisibility();

  shell.append(viewportMain, drawerBackdrop, inspectorSlot);
  container.appendChild(shell);

  // ============================================================================
  // POPOVER MANAGEMENT (Style, Overlays, File)
  // ============================================================================
  const closeAllPopovers = (): void => {
    designPopover.classList.add('hidden');
    stylePopover.classList.add('hidden');
    inspectPopover.classList.add('hidden');
    filePopover.classList.add('hidden');
    designTrigger.setAttribute('aria-expanded', 'false');
    styleTrigger.setAttribute('aria-expanded', 'false');
    fileTrigger.setAttribute('aria-expanded', 'false');
  };

  const renderDesignPopover = (snapshot: StudioSessionSnapshot): void => {
    designPopover.innerHTML = '';

    const activeTitle = createEl(
      'div',
      'px-2.5 pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500',
      'Design ativo (forma e linguagem)',
    );
    designPopover.appendChild(activeTitle);

    const implementedList = createEl('div', 'space-y-0.5');
    const implementedDesigns = DESIGN_STYLES.filter((d) => d.availability === 'implemented');
    const plannedDesigns = DESIGN_STYLES.filter((d) => d.availability !== 'implemented');

    for (const design of implementedDesigns) {
      const isSelected = snapshot.recipe.designStyle === design.id;
      const btn = createEl(
        'button',
        `w-full px-2.5 py-2 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          isSelected
            ? 'bg-[#e9f5f2] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300 font-semibold'
            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium'
        }`,
      );
      btn.type = 'button';
      btn.setAttribute('data-design-id', design.id);
      const labelWrap = createEl('div', 'min-w-0');
      labelWrap.append(
        createEl('div', 'truncate', design.label),
        createEl(
          'div',
          'text-[10.5px] font-normal text-slate-400 dark:text-slate-500 truncate',
          design.description,
        ),
      );
      btn.appendChild(labelWrap);
      if (isSelected) {
        btn.appendChild(createSvgIcon(ICONS.check, 13));
      }
      btn.addEventListener('click', () => {
        const res = agent.registry.dispatch('recipe.switchDesign', { designStyle: design.id });
        if (res.ok) {
          const infoDiag = res.diagnostics.find((d) => d.code === 'DESIGN_ARCHETYPE_ADAPTED');
          showToast(infoDiag ? infoDiag.message : `Design alterado: ${design.label}`);
        } else {
          showToast(res.diagnostics[0]?.message ?? 'Não foi possível trocar o design.');
        }
        closeAllPopovers();
      });
      implementedList.appendChild(btn);
    }
    designPopover.appendChild(implementedList);

    if (plannedDesigns.length > 0) {
      designPopover.appendChild(createEl('div', 'border-t border-slate-100 dark:border-slate-800'));
      designPopover.appendChild(
        createEl(
          'div',
          'px-2.5 pt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500',
          `Planejados no catálogo (${plannedDesigns.length})`,
        ),
      );
      const plannedList = createEl('div', 'space-y-0.5 max-h-44 overflow-y-auto studio-scroll pr-0.5');
      for (const design of plannedDesigns) {
        const btn = createEl(
          'button',
          'w-full px-2.5 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between gap-2 text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-75',
        );
        btn.type = 'button';
        btn.disabled = true;
        btn.setAttribute('data-design-id', design.id);
        btn.setAttribute('data-design-availability', design.availability);
        btn.append(
          createEl('span', 'truncate', design.label),
          createEl('span', 'text-[10px] shrink-0', 'Planejado'),
        );
        plannedList.appendChild(btn);
      }
      designPopover.appendChild(plannedList);
    }
  };

  const renderStylePopover = (snapshot: StudioSessionSnapshot): void => {
    stylePopover.innerHTML = '';

    const styleTitle = createEl(
      'div',
      'px-2.5 pt-1 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500',
      'Representação artística',
    );
    stylePopover.appendChild(styleTitle);

    const styleList = createEl('div', 'space-y-0.5');
    for (const style of ARTISTIC_STYLES) {
      const isSelected = snapshot.recipe.artisticStyle === style.id;
      const label = STYLE_LABELS_PT[style.id] ?? style.label;
      const btn = createEl(
        'button',
        `w-full px-2.5 py-1.5 rounded-xl text-left text-xs flex items-center justify-between gap-2 transition-colors ${
          !style.isImplemented
            ? 'text-slate-400 dark:text-slate-500 cursor-not-allowed opacity-70'
            : isSelected
              ? 'bg-[#e9f5f2] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300 font-semibold cursor-pointer'
              : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium cursor-pointer'
        }`,
      );
      btn.type = 'button';
      btn.disabled = !style.isImplemented;
      btn.setAttribute('data-style-id', style.id);
      btn.appendChild(createEl('span', '', label));
      if (!style.isImplemented) {
        btn.appendChild(createEl('span', 'text-[10px] text-slate-400', 'Em breve'));
      } else if (isSelected) {
        btn.appendChild(createSvgIcon(ICONS.check, 13));
      }
      if (style.isImplemented) {
        btn.addEventListener('click', () => {
          agent.registry.dispatch('recipe.patch', { artisticStyle: style.id });
          closeAllPopovers();
        });
      }
      styleList.appendChild(btn);
    }
    stylePopover.appendChild(styleList);

    stylePopover.appendChild(createEl('div', 'border-t border-slate-100 dark:border-slate-800'));

    const bgTitle = createEl(
      'div',
      'px-2.5 pt-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500',
      'Cenário do estúdio',
    );
    stylePopover.appendChild(bgTitle);

    const bgGrid = createEl('div', 'grid grid-cols-2 gap-1');
    for (const bg of VIEWPORT_BACKGROUNDS) {
      const isSelected = snapshot.viewport.background === bg.id;
      const btn = createEl(
        'button',
        `px-2 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
          isSelected
            ? 'border-[#0f6858] dark:border-teal-400 bg-[#e9f5f2] dark:bg-teal-950/50 text-[#0f6858] dark:text-teal-200'
            : 'border-slate-200/80 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
        }`,
      );
      btn.type = 'button';
      const dot = createEl('span', 'w-2.5 h-2.5 rounded-full border border-slate-300/80 shrink-0');
      dot.style.backgroundColor = bg.hexColor;
      btn.append(dot, createEl('span', 'truncate', bg.label));
      btn.addEventListener('click', () => {
        agent.registry.dispatch('session.setViewport', { viewport: { background: bg.id } });
        closeAllPopovers();
      });
      bgGrid.appendChild(btn);
    }
    stylePopover.appendChild(bgGrid);
  };

  const renderInspectPopover = (snapshot: StudioSessionSnapshot): void => {
    inspectPopover.innerHTML = '';

    inspectPopover.appendChild(
      createEl(
        'div',
        'text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500',
        'Ângulos de câmera',
      ),
    );
    const camGrid = createEl('div', 'grid grid-cols-3 gap-1');
    const camViews: readonly { id: CameraPresetId; label: string }[] = [
      { id: 'three-quarter', label: '3/4' },
      { id: 'front', label: 'Frente' },
      { id: 'side', label: 'Lateral' },
      { id: 'back', label: 'Costas' },
      { id: 'top', label: 'Topo' },
      { id: 'bottom', label: 'Base' },
    ];
    for (const view of camViews) {
      const btn = createEl(
        'button',
        'px-2 py-1.5 rounded-lg text-[11px] font-medium bg-slate-50 dark:bg-[#1f2634] hover:bg-[#e9f5f2] dark:hover:bg-teal-950/50 text-slate-700 dark:text-slate-200 hover:text-[#0f6858] dark:hover:text-teal-300 transition-colors cursor-pointer',
        view.label,
      );
      btn.type = 'button';
      btn.setAttribute('data-camera-preset', view.id);
      btn.addEventListener('click', () => {
        viewportRef?.setCameraPreset(view.id);
        closeAllPopovers();
      });
      camGrid.appendChild(btn);
    }
    inspectPopover.appendChild(camGrid);

    inspectPopover.appendChild(createEl('div', 'border-t border-slate-100 dark:border-slate-800'));

    inspectPopover.appendChild(
      createEl(
        'div',
        'text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500',
        'Overlays técnicos',
      ),
    );
    const overlayList = createEl('div', 'space-y-1');
    const overlays: readonly {
      key: 'showBounds' | 'showPivot' | 'showSockets';
      label: string;
      icon: readonly string[];
      active: boolean;
    }[] = [
      { key: 'showBounds', label: 'Caixa delimitadora (Bounds)', icon: ICONS.box, active: snapshot.viewport.showBounds },
      { key: 'showPivot', label: 'Eixos e pivô (Y=0)', icon: ICONS.axis, active: snapshot.viewport.showPivot },
      { key: 'showSockets', label: 'Encaixes e apoios', icon: ICONS.plug, active: snapshot.viewport.showSockets },
    ];
    for (const ov of overlays) {
      const btn = createEl(
        'button',
        `w-full px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
          ov.active
            ? 'bg-[#e9f5f2] dark:bg-teal-950/60 text-[#0f6858] dark:text-teal-300'
            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`,
      );
      btn.type = 'button';
      btn.setAttribute('aria-pressed', String(ov.active));
      const left = createEl('span', 'flex items-center gap-2');
      left.append(createSvgIcon(ov.icon, 13), createEl('span', '', ov.label));
      btn.appendChild(left);
      if (ov.active) btn.appendChild(createSvgIcon(ICONS.check, 12));
      btn.addEventListener('click', () => {
        agent.registry.dispatch('session.setViewport', {
          viewport: { [ov.key]: !ov.active },
        });
      });
      overlayList.appendChild(btn);
    }
    inspectPopover.appendChild(overlayList);
  };

  designTrigger.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const wasHidden = designPopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) {
      renderDesignPopover(agent.getSnapshot());
      designPopover.classList.remove('hidden');
      designTrigger.setAttribute('aria-expanded', 'true');
    }
  });

  styleTrigger.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const wasHidden = stylePopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) {
      renderStylePopover(agent.getSnapshot());
      stylePopover.classList.remove('hidden');
      styleTrigger.setAttribute('aria-expanded', 'true');
    }
  });

  inspectTrigger.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const wasHidden = inspectPopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) {
      renderInspectPopover(agent.getSnapshot());
      inspectPopover.classList.remove('hidden');
    }
  });

  fileTrigger.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const wasHidden = filePopover.classList.contains('hidden');
    closeAllPopovers();
    if (wasHidden) {
      filePopover.classList.remove('hidden');
      fileTrigger.setAttribute('aria-expanded', 'true');
    }
  });

  const onDocumentClick = (ev: MouseEvent): void => {
    const target = ev.target as Node | null;
    if (!target) return;
    if (
      !designWrap.contains(target) &&
      !styleWrap.contains(target) &&
      !inspectWrap.contains(target) &&
      !fileWrap.contains(target)
    ) {
      closeAllPopovers();
    }
  };
  document.addEventListener('click', onDocumentClick);

  // ============================================================================
  // THREE.JS VIEWPORT & PROGRESSIVE REAL 3D PRESET THUMBNAIL QUEUE
  // ============================================================================
  const viewport = createStudioViewport(
    canvasHost,
    undefined,
    (clickedPartId) => {
      const current = agent.getSnapshot().viewport.selectedPartId;
      agent.registry.dispatch('session.setViewport', {
        viewport: { selectedPartId: current === clickedPartId ? null : clickedPartId },
      });
    },
  );
  viewportRef = viewport;

  const generatedThumbKeys = new Set<string>();
  const thumbQueue: { familyId: string; presetId: string }[] = [];
  let thumbPumpId = 0;

  const pumpThumbnailQueue = (): void => {
    thumbPumpId = 0;
    if (thumbQueue.length === 0) return;

    // Render up to 2 transparent 3D miniatures per animation frame to keep UI silky smooth.
    for (let i = 0; i < 2 && thumbQueue.length > 0; i++) {
      const next = thumbQueue.shift();
      if (!next) break;
      const key = `${next.familyId}:${next.presetId}`;
      if (generatedThumbKeys.has(key)) continue;

      const family = agent.generators.getFamily(next.familyId);
      const preset = listPresetsForFamily(next.familyId).find((p) => p.id === next.presetId);
      if (!family || !preset) continue;

      const baseRecipe = family.createDefaultRecipe(0);
      const mergedParams: Record<string, (typeof baseRecipe.parameters)[string]> = {
        ...baseRecipe.parameters,
      };
      for (const [paramKey, paramVal] of Object.entries(preset.parameters)) {
        if (paramVal !== undefined) {
          mergedParams[paramKey] = paramVal;
        }
      }
      const designDesc = getDesignStyleDescriptor(preset.designStyle);
      const presetRecipe = {
        ...baseRecipe,
        presetId: preset.id,
        seed: `${preset.id}-thumb`,
        designStyle: preset.designStyle,
        designStyleVersion: designDesc.version,
        artisticStyle: preset.artisticStyle,
        structuralArchetype:
          preset.structuralArchetype ??
          inferStructuralArchetype(family.id, mergedParams, preset.designStyle),
        condition: preset.condition ?? 'factory-new',
        designParameters: {
          ...resolveDefaultDesignParameters(preset.designStyle),
          ...(preset.designParameters ?? {}),
        },
        componentInstances:
          preset.componentInstances ??
          resolveDefaultComponentInstances(preset.designStyle, family.id),
        componentParameters: {
          ...resolveDefaultComponentParameters(preset.designStyle, family.id),
          ...(preset.componentParameters ?? {}),
        },
        materialOverrides: preset.materialOverrides ? { ...preset.materialOverrides } : {},
        parameters: mergedParams,
      };
      const asset = family.generate(presetRecipe);
      const url = viewport.captureThumbnail(asset);
      generatedThumbKeys.add(key);
      inspectorPanel.setPresetThumbnail(key, url);
    }

    if (thumbQueue.length > 0) {
      thumbPumpId = window.requestAnimationFrame(pumpThumbnailQueue);
    }
  };

  const enqueueFamilyThumbnails = (familyId: string): void => {
    const presets = listPresetsForFamily(familyId);
    for (const preset of presets) {
      const key = `${familyId}:${preset.id}`;
      if (generatedThumbKeys.has(key)) continue;
      if (!thumbQueue.some((q) => q.familyId === familyId && q.presetId === preset.id)) {
        thumbQueue.push({ familyId, presetId: preset.id });
      }
    }
    if (thumbQueue.length > 0 && thumbPumpId === 0) {
      thumbPumpId = window.requestAnimationFrame(pumpThumbnailQueue);
    }
  };

  const setCapsuleBtnActive = (btn: HTMLButtonElement, active: boolean): void => {
    btn.classList.toggle('bg-[#e6f4f0]', active);
    btn.classList.toggle('dark:bg-teal-950/70', active);
    btn.classList.toggle('text-[#0f6858]', active);
    btn.classList.toggle('dark:text-teal-300', active);
    btn.setAttribute('aria-pressed', String(active));
  };

  const renderMetrics = (snapshot: StudioSessionSnapshot): void => {
    const asset = snapshot.lastValidResult;
    const m = asset.metrics;
    const triStr = m.triangleCount.toLocaleString('pt-BR');
    const sizeStr = formatByteSizePt(computeMeshBytes(asset));
    triStrong.textContent = triStr;
    partsStrong.textContent = String(m.partCount);
    sizeStrong.textContent = sizeStr;
    focusedMetricsText.textContent = `${triStr} tris · ${m.partCount} peças · ${sizeStr}`;
  };

  let lastRenderedRevision = -1;
  let lastFamilyId: string | null = null;
  let lastPresetId: string | null = null;
  let lastPreviewVisible: boolean | null = null;

  const syncFromSnapshot = (snapshot: StudioSessionSnapshot): void => {
    undoBtn.disabled = !snapshot.canUndo;
    redoBtn.disabled = !snapshot.canRedo;

    const designDesc = getDesignStyleDescriptor(snapshot.recipe.designStyle);
    designLabelSpan.textContent =
      DESIGN_SHORT_LABELS_PT[snapshot.recipe.designStyle] ?? designDesc.label;
    styleLabelSpan.textContent =
      STYLE_LABELS_PT[snapshot.recipe.artisticStyle] ?? snapshot.recipe.artisticStyle;

    setCapsuleBtnActive(autoRotateBtn, snapshot.viewport.autoRotate);
    setCapsuleBtnActive(gridBtn, snapshot.viewport.showGrid);
    setCapsuleBtnActive(wireBtn, snapshot.viewport.showWireframe);
    setCapsuleBtnActive(
      inspectTrigger,
      snapshot.viewport.showBounds || snapshot.viewport.showPivot || snapshot.viewport.showSockets,
    );

    if (lastPreviewVisible !== snapshot.viewport.showPreviewPane) {
      lastPreviewVisible = snapshot.viewport.showPreviewPane;
      syncLayoutVisibility();
    }

    if (!inspectPopover.classList.contains('hidden')) {
      renderInspectPopover(snapshot);
    }

    viewport.applySettings(snapshot.viewport);
    if (snapshot.revision !== lastRenderedRevision) {
      const isInitial = lastRenderedRevision === -1;
      const currentPresetId = snapshot.recipe.presetId ?? null;
      const familyChanged = lastFamilyId !== snapshot.activeFamilyId;
      const presetChanged = currentPresetId !== null && lastPresetId !== currentPresetId;
      lastRenderedRevision = snapshot.revision;
      lastFamilyId = snapshot.activeFamilyId;
      lastPresetId = currentPresetId;
      viewport.setAsset(snapshot.lastValidResult, isInitial || familyChanged || presetChanged);

      if (isInitial || familyChanged) {
        enqueueFamilyThumbnails(snapshot.activeFamilyId);
      }
    }

    inspectorPanel.update(snapshot);
    renderMetrics(snapshot);

    document.body.dataset['family'] = snapshot.activeFamilyId;
    document.body.dataset['lod'] = String(snapshot.recipe.lod);
    document.body.dataset['design'] = snapshot.recipe.designStyle;
    document.body.dataset['style'] = snapshot.recipe.artisticStyle;
    document.body.dataset['archetype'] = snapshot.recipe.structuralArchetype;
    document.body.dataset['condition'] = snapshot.recipe.condition;
    document.body.dataset['revision'] = String(snapshot.revision);
    document.body.dataset['previewVisible'] = String(snapshot.viewport.showPreviewPane);
    document.body.dataset['savedPresetCount'] = String(snapshot.savedPresets.length);
  };

  const unsubscribe = agent.subscribe(syncFromSnapshot);
  syncFromSnapshot(agent.getSnapshot());

  // Keyboard shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z or Ctrl+Y redo, F reframe, V toggle 3D preview, Escape popovers
  const onKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      closeAllPopovers();
      return;
    }
    const target = ev.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'z') {
      ev.preventDefault();
      if (ev.shiftKey) agent.registry.dispatch('session.redo');
      else agent.registry.dispatch('session.undo');
    } else if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'y') {
      ev.preventDefault();
      agent.registry.dispatch('session.redo');
    } else if (ev.key.toLowerCase() === 'f') {
      viewport.reframe();
    } else if (ev.key.toLowerCase() === 'v' && !ev.metaKey && !ev.ctrlKey && !ev.altKey) {
      togglePreviewPane();
    }
  };
  window.addEventListener('keydown', onKeyDown);

  return {
    dispose(): void {
      window.clearTimeout(toastTimer);
      window.cancelAnimationFrame(thumbPumpId);
      document.removeEventListener('click', onDocumentClick);
      window.removeEventListener('resize', syncLayoutVisibility);
      window.removeEventListener('keydown', onKeyDown);
      unsubscribe();
      viewport.dispose();
    },
  };
}
