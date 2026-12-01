export type ViewportBackgroundId = 'studio-dark' | 'slate-neutral' | 'warm-atelier' | 'light-cyclorama';

export type CameraPresetId = 'three-quarter' | 'front' | 'side' | 'back' | 'top' | 'bottom';

export interface StudioViewportSettings {
  readonly showPreviewPane: boolean;
  readonly showGrid: boolean;
  readonly showWireframe: boolean;
  readonly showBounds: boolean;
  readonly showPivot: boolean;
  readonly showSockets: boolean;
  readonly autoRotate: boolean;
  readonly background: ViewportBackgroundId;
  readonly selectedPartId: string | null;
}

export const DEFAULT_VIEWPORT_SETTINGS: StudioViewportSettings = {
  showPreviewPane: true,
  showGrid: true,
  showWireframe: false,
  showBounds: false,
  showPivot: false,
  showSockets: false,
  autoRotate: false,
  background: 'light-cyclorama',
  selectedPartId: null,
};

export interface BackgroundPreset {
  readonly id: ViewportBackgroundId;
  readonly label: string;
  readonly hexColor: string;
  readonly floorColor: string;
  readonly gridMajorColor: string;
  readonly gridMinorColor: string;
  readonly isLight: boolean;
}

export const VIEWPORT_BACKGROUNDS: readonly BackgroundPreset[] = [
  {
    id: 'light-cyclorama',
    label: 'Estúdio Claro',
    hexColor: '#edf2f7',
    floorColor: '#e7eef5',
    gridMajorColor: '#cfd9e5',
    gridMinorColor: '#dde6f0',
    isLight: true,
  },
  {
    id: 'studio-dark',
    label: 'Estúdio Escuro',
    hexColor: '#131720',
    floorColor: '#171c26',
    gridMajorColor: '#2d3648',
    gridMinorColor: '#1f2634',
    isLight: false,
  },
  {
    id: 'slate-neutral',
    label: 'Ardósia Neutra',
    hexColor: '#232934',
    floorColor: '#282f3c',
    gridMajorColor: '#414b5d',
    gridMinorColor: '#313948',
    isLight: false,
  },
  {
    id: 'warm-atelier',
    label: 'Ateliê Quente',
    hexColor: '#211d1a',
    floorColor: '#27221e',
    gridMajorColor: '#463c34',
    gridMinorColor: '#332c26',
    isLight: false,
  },
] as const;
