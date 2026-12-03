import {
  buildAmberLightClusterMesh,
  buildChromePerimeterBezelMesh,
  buildSpunTrumpetBaseMesh,
  type AmberLightClusterOptions,
  type AmberLightClusterResult,
  type ChromePerimeterBezelOptions,
  type SpunTrumpetBaseOptions,
} from '../shared/retro-futurist';
import {
  buildBrassGearMesh,
  buildPressureGaugeMesh,
  buildSteamPipeRunMesh,
  buildValveWheelMesh,
  type BrassGearOptions,
  type PressureGaugeOptions,
  type PressureGaugeResult,
  type SteamPipeRunOptions,
  type ValveWheelOptions,
} from '../shared/steampunk';
import type { MeshData } from '../../model/assets/contract';

/**
 * Reusable material-agnostic component geometry library backed by the shared
 * component catalog (`src/model/design-styles/components-catalog.ts`).
 */
export function buildPerimeterTrimComponent(options: ChromePerimeterBezelOptions): MeshData {
  return buildChromePerimeterBezelMesh(options);
}

export function buildLightStripComponent(options: AmberLightClusterOptions): AmberLightClusterResult {
  return buildAmberLightClusterMesh(options);
}

export function buildPedestalSupportComponent(options: SpunTrumpetBaseOptions): MeshData {
  return buildSpunTrumpetBaseMesh(options);
}

export function buildGearComponent(options: BrassGearOptions): MeshData {
  return buildBrassGearMesh(options);
}

export function buildTubeComponent(options: SteamPipeRunOptions): MeshData {
  return buildSteamPipeRunMesh(options);
}

export function buildValveComponent(options: ValveWheelOptions): MeshData {
  return buildValveWheelMesh(options);
}

export function buildAnalogDialComponent(options: PressureGaugeOptions): PressureGaugeResult {
  return buildPressureGaugeMesh(options);
}
