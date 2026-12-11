import { createCanonicalDefaultRecipe } from '../../assets/recipe-factory';
import type { DesignStyleId } from '../../design-styles/contract';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  Diagnostic,
  MaterialPresetId,
  ParameterRecord,
  SurfaceFinish,
} from '../../assets/contract';
import type {
  ParameterChoice,
  ParameterDefinition,
} from '../../assets/parameter-schema';

export const MONITOR_GENERATOR_ID = 'electronics.monitor';
export const MONITOR_GENERATOR_VERSION = 1;
const DEFAULT_MONITOR_SEED = 'propcraft-alpha-01';

export type MonitorDisplayType =
  | 'lcd'
  | 'ultra-thin'
  | 'crt'
  | 'curved'
  | 'retro-terminal'
  | 'retro-futurist'
  | 'broadcast-pvm';

export type MonitorAspectRatio = '4:3' | '16:9' | '21:9' | '32:9';

export type MonitorOrientation = 'landscape' | 'portrait';

export type MonitorStandStyle =
  | 'pedestal'
  | 'dual-feet'
  | 'swivel-tulip'
  | 'tripod-atomic'
  | 'ergonomic-arm'
  | 'desk-console'
  | 'wall';

export type MonitorArmModel =
  | 'gas-spring'
  | 'pole-articulated'
  | 'dual-rail'
  | 'heavy-boom';

export type MonitorScreenState =
  | 'off'
  | 'generic-ui'
  | 'phosphor-green'
  | 'phosphor-amber'
  | 'retro-radar'
  | 'broadcast-bars'
  | 'solid-color';

export type MonitorTopAccessory = 'none' | 'webcam' | 'light-bar';

export interface MonitorParameters extends ParameterRecord {
  readonly displayType: MonitorDisplayType;
  readonly orientation: MonitorOrientation;
  readonly diagonalInches: number;
  readonly aspectRatio: MonitorAspectRatio;
  readonly bezelMeters: number;
  readonly bodyDepthMeters: number;
  readonly standStyle: MonitorStandStyle;
  readonly armModel: MonitorArmModel;
  readonly monitorCount: number;
  readonly monitor1YawDegrees: number;
  readonly monitor2Orientation: MonitorOrientation;
  readonly monitor2HeightOffsetMeters: number;
  readonly monitor2GapMeters: number;
  readonly monitor2YawDegrees: number;
  readonly monitor3Orientation: MonitorOrientation;
  readonly monitor3HeightOffsetMeters: number;
  readonly monitor3GapMeters: number;
  readonly monitor3YawDegrees: number;
  readonly standHeightMeters: number;
  readonly tiltDegrees: number;
  readonly curvatureRadiusMeters: number;
  readonly hasHood: boolean;
  readonly topAccessory: MonitorTopAccessory;
  readonly hasCableChannel: boolean;
  readonly screenState: MonitorScreenState;
  readonly bodyMaterial: MaterialPresetId;
  readonly bodyColor: string;
  readonly bezelMaterial: MaterialPresetId;
  readonly bezelColor: string;
  readonly standMaterial: MaterialPresetId;
  readonly standColor: string;
  readonly screenColor: string;
  readonly bodyRoughness: number;
  readonly standMetalness: number;
  readonly textureScale: number;
  readonly finish: SurfaceFinish;
  readonly wearRatio: number;
}

export interface MonitorPresetDefinition {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly designStyle: DesignStyleId;
  readonly artisticStyle: ArtisticStyleId;
  readonly seed: string;
  readonly parameters: Partial<MonitorParameters>;
}

export interface MonitorDisplayDimensions {
  readonly diagonalMeters: number;
  readonly screenWidthMeters: number;
  readonly screenHeightMeters: number;
  readonly aspectNumeric: number;
}

const INCH_TO_METERS = 0.0254;

export function isCrtMonitorType(displayType: MonitorDisplayType): boolean {
  return (
    displayType === 'crt' ||
    displayType === 'retro-terminal' ||
    displayType === 'retro-futurist' ||
    displayType === 'broadcast-pvm'
  );
}

export function parseAspectRatioTuple(aspectRatio: MonitorAspectRatio): readonly [number, number] {
  switch (aspectRatio) {
    case '4:3':
      return [4, 3];
    case '21:9':
      return [21, 9];
    case '32:9':
      return [32, 9];
    case '16:9':
    default:
      return [16, 9];
  }
}

/**
 * Converts nominal display diagonal (inches), aspect ratio, and orientation
 * into exact physical screen width and height in meters.
 */
export function computeMonitorDisplayDimensions(
  diagonalInches: number,
  aspectRatio: MonitorAspectRatio,
  orientation: MonitorOrientation,
): MonitorDisplayDimensions {
  const [a, b] = parseAspectRatioTuple(aspectRatio);
  const diagMeters = diagonalInches * INCH_TO_METERS;
  const norm = Math.hypot(a, b);
  const landscapeW = (diagMeters * a) / norm;
  const landscapeH = (diagMeters * b) / norm;

  if (orientation === 'portrait') {
    return {
      diagonalMeters: diagMeters,
      screenWidthMeters: landscapeH,
      screenHeightMeters: landscapeW,
      aspectNumeric: b / a,
    };
  }
  return {
    diagonalMeters: diagMeters,
    screenWidthMeters: landscapeW,
    screenHeightMeters: landscapeH,
    aspectNumeric: a / b,
  };
}

export interface MonitorUnitEnvelope {
  readonly index: 1 | 2 | 3;
  readonly role: 'primary' | 'right' | 'left';
  readonly orientation: MonitorOrientation;
  readonly screenWidthMeters: number;
  readonly screenHeightMeters: number;
  readonly outerWidthMeters: number;
  readonly outerHeightMeters: number;
  readonly rearMountZLocal: number;
  readonly frontEdgeZLocal: number;
  readonly heightOffsetMeters: number;
  readonly gapMeters: number;
  readonly yawDegrees: number;
}

export interface MonitorUnitPlacement {
  readonly index: 1 | 2 | 3;
  readonly role: 'primary' | 'right' | 'left';
  readonly orientation: MonitorOrientation;
  readonly outerWidthMeters: number;
  readonly outerHeightMeters: number;
  readonly rearMountZLocal: number;
  readonly frontEdgeZLocal: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly centerZ: number;
  readonly yawRadians: number;
  readonly tiltRadians: number;
  readonly vesaWorld: readonly [number, number, number];
  readonly rearNormalWorld: readonly [number, number, number];
}

export function computeMonitorUnitEnvelope(
  p: MonitorParameters,
  orientation: MonitorOrientation,
): {
  readonly screenWidthMeters: number;
  readonly screenHeightMeters: number;
  readonly outerWidthMeters: number;
  readonly outerHeightMeters: number;
  readonly rearMountZLocal: number;
  readonly frontEdgeZLocal: number;
} {
  const dims = computeMonitorDisplayDimensions(p.diagonalInches, p.aspectRatio, orientation);
  const screenW = dims.screenWidthMeters;
  const screenH = dims.screenHeightMeters;
  const isCrt = isCrtMonitorType(p.displayType);

  if (isCrt) {
    const isPvm = p.displayType === 'broadcast-pvm';
    const isTerminal = p.displayType === 'retro-terminal';
    const isRetroFuturist = p.displayType === 'retro-futurist';
    const sideBezel = Math.max(0.018, p.bezelMeters);
    const topBezel = Math.max(0.018, p.bezelMeters * (isRetroFuturist ? 1.15 : 1.0));
    const bottomBezel = isPvm
      ? Math.max(0.068, p.bezelMeters * 2.4)
      : isTerminal
        ? Math.max(0.062, p.bezelMeters * 2.1)
        : isRetroFuturist
          ? Math.max(0.056, p.bezelMeters * 1.65)
          : Math.max(0.044, p.bezelMeters * 1.45);
    const outerW = screenW + sideBezel * 2;
    const outerH = screenH + topBezel + bottomBezel;
    const depth = Math.max(0.18, p.bodyDepthMeters);
    const bezelDepth = isPvm ? 0.022 : isRetroFuturist ? 0.028 : 0.024;
    const hoodDepth = p.hasHood
      ? isRetroFuturist
        ? Math.min(0.13, Math.max(0.072, outerW * 0.22))
        : Math.min(0.14, Math.max(0.078, outerW * 0.24))
      : 0;
    return {
      screenWidthMeters: screenW,
      screenHeightMeters: screenH,
      outerWidthMeters: outerW,
      outerHeightMeters: outerH,
      rearMountZLocal: -depth * 0.52,
      frontEdgeZLocal: bezelDepth + hoodDepth,
    };
  }

  if (p.displayType === 'curved') {
    const sideBezel = p.bezelMeters;
    const topBezel = p.bezelMeters;
    const bottomBezel = Math.max(p.bezelMeters * 1.9, 0.016);
    const outerW = screenW + sideBezel * 2;
    const outerH = screenH + topBezel + bottomBezel;
    const radius = Math.max(outerW * 0.52, p.curvatureRadiusMeters);
    const maxAngle = Math.asin(Math.min(0.95, (outerW * 0.5) / radius));
    const bodyThick = Math.max(0.018, Math.min(0.055, p.bodyDepthMeters * 0.72));
    const hubDepth = Math.max(0.012, p.bodyDepthMeters - bodyThick);
    const edgeForwardZ = radius * (1 - Math.cos(maxAngle)) + 0.006;
    return {
      screenWidthMeters: screenW,
      screenHeightMeters: screenH,
      outerWidthMeters: outerW,
      outerHeightMeters: outerH,
      rearMountZLocal: -bodyThick - hubDepth,
      frontEdgeZLocal: edgeForwardZ,
    };
  }

  const isUltraThin = p.displayType === 'ultra-thin';
  const sideBezel = p.bezelMeters;
  const topBezel = p.bezelMeters;
  const bottomBezel = isUltraThin
    ? Math.max(p.bezelMeters * 1.6, 0.011)
    : Math.max(p.bezelMeters * 1.85, 0.018);
  const outerW = screenW + sideBezel * 2;
  const outerH = screenH + topBezel + bottomBezel;
  const totalDepth = isUltraThin
    ? Math.min(0.024, Math.max(0.014, p.bodyDepthMeters))
    : Math.max(0.024, p.bodyDepthMeters);
  const frontLipDepth = isUltraThin ? 0.004 : Math.min(0.008, totalDepth * 0.22);
  const bladeDepth = isUltraThin ? 0.007 : totalDepth * 0.58;
  const backPackDepth = Math.max(0.006, totalDepth - bladeDepth);
  const hoodDepth = p.hasHood ? Math.min(0.16, Math.max(0.08, screenW * 0.24)) : 0;

  return {
    screenWidthMeters: screenW,
    screenHeightMeters: screenH,
    outerWidthMeters: outerW,
    outerHeightMeters: outerH,
    rearMountZLocal: -bladeDepth - backPackDepth,
    frontEdgeZLocal: frontLipDepth + hoodDepth,
  };
}

/**
 * Computes collision-free world-space placement (X, Y, Z, yaw, rear VESA anchor & rear normal)
 * for 1 to 3 side-by-side monitors on an articulated arm rig.
 * - 1 monitor: Monitor 1 centered at X = 0.
 * - 2 monitors: Monitor 1 (Left) & Monitor 2 (Right), balanced around X = 0.
 * - 3 monitors: Monitor 1 (Center), Monitor 2 (Right), Monitor 3 (Left).
 */
export function computeMultiMonitorLayout(
  p: MonitorParameters,
  envelopesOverride?: readonly MonitorUnitEnvelope[],
): readonly MonitorUnitPlacement[] {
  const effectiveCount =
    p.standStyle === 'ergonomic-arm' && !isCrtMonitorType(p.displayType)
      ? Math.max(1, Math.min(3, Math.round(p.monitorCount)))
      : 1;

  const isCrt = isCrtMonitorType(p.displayType);
  const tiltRad = -(p.tiltDegrees * Math.PI) / 180;
  const degToRad = (deg: number): number => (deg * Math.PI) / 180;

  const buildEnvelope = (
    index: 1 | 2 | 3,
    role: 'primary' | 'right' | 'left',
    orientation: MonitorOrientation,
    heightOffsetMeters: number,
    gapMeters: number,
    yawDegrees: number,
  ): MonitorUnitEnvelope => {
    const env = computeMonitorUnitEnvelope(p, orientation);
    return {
      index,
      role,
      orientation,
      ...env,
      heightOffsetMeters,
      gapMeters,
      yawDegrees,
    };
  };

  const units: readonly MonitorUnitEnvelope[] =
    envelopesOverride ??
    (() => {
      const list: MonitorUnitEnvelope[] = [
        buildEnvelope(
          1,
          'primary',
          p.orientation,
          0,
          0,
          p.standStyle === 'ergonomic-arm' ? p.monitor1YawDegrees : 0,
        ),
      ];
      if (effectiveCount >= 2) {
        list.push(
          buildEnvelope(
            2,
            'right',
            p.monitor2Orientation,
            p.monitor2HeightOffsetMeters,
            p.monitor2GapMeters,
            p.monitor2YawDegrees,
          ),
        );
      }
      if (effectiveCount >= 3) {
        list.push(
          buildEnvelope(
            3,
            'left',
            p.monitor3Orientation,
            p.monitor3HeightOffsetMeters,
            p.monitor3GapMeters,
            p.monitor3YawDegrees,
          ),
        );
      }
      return list;
    })();

  const primary = units[0];
  if (!primary) {
    return [];
  }

  const computeTiltDrop = (outerH: number): number =>
    Math.abs(Math.sin(tiltRad)) * (outerH * 0.5 + (isCrt ? p.bodyDepthMeters * 0.35 : 0.02));

  const primaryMinClearance = computeTiltDrop(primary.outerHeightMeters) + 0.018;
  const primaryClearance =
    p.standStyle === 'wall'
      ? primary.outerHeightMeters * 0.5
      : Math.max(p.standHeightMeters, primaryMinClearance);
  const primaryCenterY =
    p.standStyle === 'wall'
      ? primary.outerHeightMeters * 0.5
      : primaryClearance + primary.outerHeightMeters * 0.5;

  const rotXOffset = (lx: number, lz: number, yaw: number): number =>
    lx * Math.cos(yaw) + lz * Math.sin(yaw);
  const rotZOffset = (lx: number, lz: number, yaw: number): number =>
    -lx * Math.sin(yaw) + lz * Math.cos(yaw);

  interface RawPos {
    readonly unit: MonitorUnitEnvelope;
    cx: number;
    cy: number;
    cz: number;
    readonly yawRad: number;
  }

  const yaw1 = degToRad(primary.yawDegrees);
  const placed: RawPos[] = [
    {
      unit: primary,
      cx: 0,
      cy: primaryCenterY,
      cz: 0,
      yawRad: yaw1,
    },
  ];

  // Place Monitor 2 immediately to the RIGHT of Monitor 1 with exact collision-free gap
  const unit2 = units.find((u) => u.index === 2);
  if (unit2) {
    const yaw2 = degToRad(unit2.yawDegrees);
    const hw1 = primary.outerWidthMeters * 0.5;
    const hw2 = unit2.outerWidthMeters * 0.5;

    const aRightFrontX = rotXOffset(hw1, primary.frontEdgeZLocal, yaw1);
    const aRightFrontZ = rotZOffset(hw1, primary.frontEdgeZLocal, yaw1);
    const aRightRearX = rotXOffset(hw1, primary.rearMountZLocal, yaw1);

    const bLeftFrontX = rotXOffset(-hw2, unit2.frontEdgeZLocal, yaw2);
    const bLeftFrontZ = rotZOffset(-hw2, unit2.frontEdgeZLocal, yaw2);
    const bLeftRearX = rotXOffset(-hw2, unit2.rearMountZLocal, yaw2);

    const deltaX = Math.max(aRightFrontX - bLeftFrontX, aRightRearX - bLeftRearX) + unit2.gapMeters;
    const cz2 = aRightFrontZ - bLeftFrontZ;
    const minY2 = computeTiltDrop(unit2.outerHeightMeters) + 0.018 + unit2.outerHeightMeters * 0.5;
    const cy2 = Math.max(primaryCenterY + unit2.heightOffsetMeters, minY2);

    placed.push({
      unit: unit2,
      cx: deltaX,
      cy: cy2,
      cz: cz2,
      yawRad: yaw2,
    });
  }

  // Place Monitor 3 immediately to the LEFT of Monitor 1 with exact collision-free gap
  const unit3 = units.find((u) => u.index === 3);
  if (unit3) {
    const yaw3 = degToRad(unit3.yawDegrees);
    const hw1 = primary.outerWidthMeters * 0.5;
    const hw3 = unit3.outerWidthMeters * 0.5;

    const aLeftFrontX = rotXOffset(-hw1, primary.frontEdgeZLocal, yaw1);
    const aLeftFrontZ = rotZOffset(-hw1, primary.frontEdgeZLocal, yaw1);
    const aLeftRearX = rotXOffset(-hw1, primary.rearMountZLocal, yaw1);

    const cRightFrontX = rotXOffset(hw3, unit3.frontEdgeZLocal, yaw3);
    const cRightFrontZ = rotZOffset(hw3, unit3.frontEdgeZLocal, yaw3);
    const cRightRearX = rotXOffset(hw3, unit3.rearMountZLocal, yaw3);

    const deltaXLeft = Math.max(cRightFrontX - aLeftFrontX, cRightRearX - aLeftRearX) + unit3.gapMeters;
    const cz3 = aLeftFrontZ - cRightFrontZ;
    const minY3 = computeTiltDrop(unit3.outerHeightMeters) + 0.018 + unit3.outerHeightMeters * 0.5;
    const cy3 = Math.max(primaryCenterY + unit3.heightOffsetMeters, minY3);

    placed.push({
      unit: unit3,
      cx: -deltaXLeft,
      cy: cy3,
      cz: cz3,
      yawRad: yaw3,
    });
  }

  // In 2-monitor mode, center the pair symmetrically over the central desk clamp (X = 0)
  if (placed.length === 2) {
    const p1 = placed[0];
    const p2 = placed[1];
    if (p1 && p2) {
      const leftBound = p1.cx - p1.unit.outerWidthMeters * 0.5 * Math.cos(p1.yawRad);
      const rightBound = p2.cx + p2.unit.outerWidthMeters * 0.5 * Math.cos(p2.yawRad);
      const shiftX = -(leftBound + rightBound) * 0.5;
      const shiftZ = -(p1.cz + p2.cz) * 0.5;
      p1.cx += shiftX;
      p2.cx += shiftX;
      p1.cz += shiftZ;
      p2.cz += shiftZ;
    }
  }

  return placed.map((entry): MonitorUnitPlacement => {
    const sinY = Math.sin(entry.yawRad);
    const cosY = Math.cos(entry.yawRad);
    const vesaX = entry.cx + entry.unit.rearMountZLocal * sinY;
    const vesaY = entry.cy;
    const vesaZ = entry.cz + entry.unit.rearMountZLocal * cosY;

    return {
      index: entry.unit.index,
      role: entry.unit.role,
      orientation: entry.unit.orientation,
      outerWidthMeters: entry.unit.outerWidthMeters,
      outerHeightMeters: entry.unit.outerHeightMeters,
      rearMountZLocal: entry.unit.rearMountZLocal,
      frontEdgeZLocal: entry.unit.frontEdgeZLocal,
      centerX: entry.cx,
      centerY: entry.cy,
      centerZ: entry.cz,
      yawRadians: entry.yawRad,
      tiltRadians: tiltRad,
      vesaWorld: [vesaX, vesaY, vesaZ],
      rearNormalWorld: [-sinY, 0, -cosY],
    };
  });
}

const DISPLAY_TYPE_CHOICES: readonly ParameterChoice[] = [
  { value: 'lcd', label: 'Flat LCD', weight: 2.2 },
  { value: 'ultra-thin', label: 'Ultra-Thin OLED', weight: 1.5 },
  { value: 'curved', label: 'Curved Widescreen', weight: 1.4 },
  { value: 'crt', label: 'Classic CRT', weight: 1.3 },
  { value: 'retro-terminal', label: 'Retro Phosphor Terminal', weight: 1.0 },
  { value: 'retro-futurist', label: 'Retrofuturist Pod (Atompunk / Space Age)', weight: 0.9 },
  { value: 'broadcast-pvm', label: 'Broadcast Studio PVM CRT', weight: 0.8 },
];

const ORIENTATION_CHOICES: readonly ParameterChoice[] = [
  { value: 'landscape', label: 'Landscape (Horizontal)', weight: 4.0 },
  { value: 'portrait', label: 'Portrait (Vertical)', weight: 1.0 },
];

const ASPECT_RATIO_CHOICES: readonly ParameterChoice[] = [
  { value: '4:3', label: '4:3 Classic', weight: 1.4 },
  { value: '16:9', label: '16:9 Widescreen', weight: 2.6 },
  { value: '21:9', label: '21:9 Ultrawide', weight: 1.1 },
  { value: '32:9', label: '32:9 Super Ultrawide', weight: 0.6 },
];

const STAND_STYLE_CHOICES: readonly ParameterChoice[] = [
  { value: 'pedestal', label: 'Pedestal Stand', weight: 2.2 },
  { value: 'dual-feet', label: 'V-Splayed Dual Feet', weight: 1.5 },
  { value: 'swivel-tulip', label: 'Space-Age Swivel Tulip', weight: 1.0 },
  { value: 'tripod-atomic', label: 'Atomic Sputnik Tripod', weight: 0.8 },
  { value: 'ergonomic-arm', label: 'Articulated Desk Arm (1–3x)', weight: 1.3 },
  { value: 'desk-console', label: 'Heavy Console Plinth', weight: 1.0 },
  { value: 'wall', label: 'Wall VESA Mount', weight: 0.7 },
];

const ARM_MODEL_CHOICES: readonly ParameterChoice[] = [
  { value: 'gas-spring', label: 'Gas-Spring Pneumatic Arm', weight: 2.2 },
  { value: 'pole-articulated', label: 'Tall Pole & Knuckle Arms', weight: 1.8 },
  { value: 'dual-rail', label: 'Horizontal Crossbar Rail', weight: 1.4 },
  { value: 'heavy-boom', label: 'Heavy Parallelogram Boom', weight: 1.2 },
];

const SCREEN_STATE_CHOICES: readonly ParameterChoice[] = [
  { value: 'off', label: 'Powered Off (Dark Glass)', weight: 1.4 },
  { value: 'generic-ui', label: 'Studio Workspace UI', weight: 2.0 },
  { value: 'phosphor-green', label: 'P1 Green Phosphor CLI', weight: 1.2 },
  { value: 'phosphor-amber', label: 'P3 Amber Phosphor CLI', weight: 0.9 },
  { value: 'retro-radar', label: 'Retrofuturist Radar / Scope', weight: 0.9 },
  { value: 'broadcast-bars', label: 'SMPTE Broadcast Bars', weight: 0.7 },
  { value: 'solid-color', label: 'Solid Calibrated Color', weight: 0.6 },
];

const BODY_MATERIAL_CHOICES: readonly ParameterChoice[] = [
  { value: 'plastic-molded', label: 'Molded ABS / Polymer', weight: 2.8 },
  { value: 'metal-painted', label: 'Painted Industrial Steel', weight: 1.6 },
  { value: 'metal-steel', label: 'Brushed Aluminum / Steel', weight: 1.3 },
  { value: 'metal-iron', label: 'Dark Cast Steel', weight: 0.8 },
  { value: 'metal-oxidized', label: 'Weathered Vault Steel', weight: 0.6 },
  { value: 'stylized-craft', label: 'Stylized Retro Shell', weight: 0.6 },
];

const STAND_MATERIAL_CHOICES: readonly ParameterChoice[] = [
  { value: 'metal-steel', label: 'Brushed Aluminum / Steel', weight: 2.2 },
  { value: 'metal-chrome', label: 'Polished Chrome', weight: 1.4 },
  { value: 'plastic-molded', label: 'Molded Polymer', weight: 1.6 },
  { value: 'metal-iron', label: 'Matte Black Steel', weight: 1.4 },
  { value: 'metal-painted', label: 'Enamel Painted Metal', weight: 1.0 },
  { value: 'fantasy-ornate', label: 'Retro Brass Accent', weight: 0.5 },
];

const FINISH_CHOICES: readonly ParameterChoice[] = [
  { value: 'matte', label: 'Matte', weight: 2.0 },
  { value: 'satin', label: 'Satin', weight: 1.8 },
  { value: 'gloss', label: 'Gloss', weight: 0.9 },
  { value: 'raw', label: 'Raw Industrial', weight: 0.6 },
];

export const MONITOR_PARAMETER_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'displayType',
    type: 'enum',
    label: 'Display Architecture',
    description: 'Chassis silhouette: flat LCD, ultra-thin OLED, curved widescreen, classic CRT, phosphor terminal, retrofuturist pod, or broadcast PVM.',
    defaultValue: 'lcd',
    group: 'structure',
    choices: DISPLAY_TYPE_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.architecture',
  },
  {
    key: 'diagonalInches',
    type: 'float',
    label: 'Screen Diagonal',
    description: 'Nominal screen diagonal measured in inches (converted accurately to meters).',
    unit: 'in',
    min: 10,
    max: 49,
    step: 1,
    defaultValue: 24,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'aspectRatio',
    type: 'enum',
    label: 'Aspect Ratio',
    description: 'Active screen width-to-height ratio (4:3 for CRTs; 16:9, 21:9, or 32:9 for widescreen/ultrawide).',
    defaultValue: '16:9',
    group: 'dimensions',
    choices: ASPECT_RATIO_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'bezelMeters',
    type: 'float',
    label: 'Bezel Width',
    description: 'Frame border width surrounding the active display panel.',
    unit: 'm',
    min: 0.003,
    max: 0.06,
    step: 0.001,
    defaultValue: 0.012,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'bodyDepthMeters',
    type: 'float',
    label: 'Chassis Depth',
    description: 'Total front-to-back housing depth (ultra-thin 0.016 m, LCD ~0.045 m, CRT >= 0.18 m).',
    unit: 'm',
    min: 0.014,
    max: 0.55,
    step: 0.005,
    defaultValue: 0.045,
    group: 'dimensions',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'curvatureRadiusMeters',
    type: 'float',
    label: 'Curvature Radius',
    description: 'Horizontal cylindrical bend radius in meters for curved widescreen monitors (lower = tighter curve).',
    unit: 'm',
    min: 0.8,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.5,
    group: 'dimensions',
    visibleWhen: (p) => p['displayType'] === 'curved',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['displayType', 'diagonalInches', 'aspectRatio'],
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'standStyle',
    type: 'enum',
    label: 'Stand / Mount Style',
    description: 'Desk support architecture: pedestal, dual V-feet, space-age tulip, atomic tripod, articulated arm (1–3 monitors), console plinth, or wall mount.',
    defaultValue: 'pedestal',
    group: 'structure',
    choices: STAND_STYLE_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.stand',
  },
  {
    key: 'armModel',
    type: 'enum',
    label: 'Articulated Arm Model',
    description: 'Mechanical arm architecture: pneumatic gas-spring piston, tall steel mast with sliding knuckle arms, horizontal crossbar rail, or heavy dual-strut parallelogram boom.',
    defaultValue: 'gas-spring',
    group: 'structure',
    choices: ARM_MODEL_CHOICES,
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['standStyle'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitorCount',
    type: 'int',
    label: 'Monitor Count',
    description: 'Number of side-by-side monitors mounted on the articulated arm rig (1 to 3 displays).',
    min: 1,
    max: 3,
    step: 1,
    defaultValue: 1,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm',
    affects: 'geometry',
    randomPolicy: 'uniform',
    dependencies: ['standStyle', 'displayType'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'orientation',
    type: 'enum',
    label: 'Monitor 1 Orientation',
    description: 'Horizontal (Landscape) or 90° vertical (Portrait) orientation for Monitor 1 (Primary).',
    defaultValue: 'landscape',
    group: 'structure',
    choices: ORIENTATION_CHOICES,
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.dimensions',
  },
  {
    key: 'monitor1YawDegrees',
    type: 'float',
    label: 'Monitor 1 Angle (Yaw)',
    description: 'Horizontal swivel angle of Monitor 1 (Primary) around the vertical axis (-45° left to +45° right).',
    unit: 'deg',
    min: -45,
    max: 45,
    step: 1,
    defaultValue: 0,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle', 'monitorCount'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor2Orientation',
    type: 'enum',
    label: 'Monitor 2 Orientation',
    description: 'Horizontal (Landscape) or 90° vertical (Portrait) orientation for Monitor 2 (Right).',
    defaultValue: 'landscape',
    group: 'structure',
    choices: ORIENTATION_CHOICES,
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 2,
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['standStyle', 'monitorCount', 'displayType'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor2HeightOffsetMeters',
    type: 'float',
    label: 'Monitor 2 Height Offset',
    description: 'Vertical elevation offset of Monitor 2 (Right) relative to Monitor 1 (-0.18 m to +0.25 m).',
    unit: 'm',
    min: -0.18,
    max: 0.25,
    step: 0.01,
    defaultValue: 0,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 2,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle', 'monitorCount'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor2GapMeters',
    type: 'float',
    label: 'Monitor 2 Distance',
    description: 'Edge-to-edge horizontal spacing between Monitor 1 and Monitor 2 (Right).',
    unit: 'm',
    min: 0.005,
    max: 0.2,
    step: 0.005,
    defaultValue: 0.025,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 2,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle', 'monitorCount'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor2YawDegrees',
    type: 'float',
    label: 'Monitor 2 Angle (Yaw)',
    description: 'Horizontal wing swivel angle of Monitor 2 (Right; negative values angle inward toward viewer).',
    unit: 'deg',
    min: -45,
    max: 45,
    step: 1,
    defaultValue: -15,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 2,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle', 'monitorCount'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor3Orientation',
    type: 'enum',
    label: 'Monitor 3 Orientation',
    description: 'Horizontal (Landscape) or 90° vertical (Portrait) orientation for Monitor 3 (Left).',
    defaultValue: 'landscape',
    group: 'structure',
    choices: ORIENTATION_CHOICES,
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 3,
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['standStyle', 'monitorCount', 'displayType'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor3HeightOffsetMeters',
    type: 'float',
    label: 'Monitor 3 Height Offset',
    description: 'Vertical elevation offset of Monitor 3 (Left) relative to Monitor 1 (-0.18 m to +0.25 m).',
    unit: 'm',
    min: -0.18,
    max: 0.25,
    step: 0.01,
    defaultValue: 0,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 3,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle', 'monitorCount'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor3GapMeters',
    type: 'float',
    label: 'Monitor 3 Distance',
    description: 'Edge-to-edge horizontal spacing between Monitor 1 and Monitor 3 (Left).',
    unit: 'm',
    min: 0.005,
    max: 0.2,
    step: 0.005,
    defaultValue: 0.025,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 3,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle', 'monitorCount'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'monitor3YawDegrees',
    type: 'float',
    label: 'Monitor 3 Angle (Yaw)',
    description: 'Horizontal wing swivel angle of Monitor 3 (Left; positive values angle inward toward viewer).',
    unit: 'deg',
    min: -45,
    max: 45,
    step: 1,
    defaultValue: 15,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] === 'ergonomic-arm' && Number(p['monitorCount']) >= 3,
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle', 'monitorCount'],
    subSeedComponent: 'monitor.arm',
  },
  {
    key: 'standHeightMeters',
    type: 'float',
    label: 'Stand Clearance',
    description: 'Clearance height from the desk surface (Y = 0) up to the bottom bezel edge.',
    unit: 'm',
    min: 0.04,
    max: 0.32,
    step: 0.01,
    defaultValue: 0.12,
    group: 'structure',
    visibleWhen: (p) => p['standStyle'] !== 'wall',
    affects: 'geometry',
    randomPolicy: 'triangular',
    dependencies: ['standStyle'],
    subSeedComponent: 'monitor.stand',
  },
  {
    key: 'tiltDegrees',
    type: 'float',
    label: 'Screen Tilt',
    description: 'Vertical pitch tilt around the rear hinge mount (-10° downward to +20° upward).',
    unit: 'deg',
    min: -10,
    max: 20,
    step: 1,
    defaultValue: 0,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.stand',
  },
  {
    key: 'hasHood',
    type: 'bool',
    label: 'Glare Shield Hood',
    description: 'Add a 3-sided studio calibration glare shield or armored retrofuturist brow hood.',
    defaultValue: false,
    group: 'structure',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.details',
  },
  {
    key: 'topAccessory',
    type: 'enum',
    label: 'Top Bezel Accessory',
    description: 'Top-mounted peripheral: clip-on studio webcam or asymmetric task light bar.',
    defaultValue: 'none',
    group: 'structure',
    choices: [
      { value: 'none', label: 'None', weight: 3.2 },
      { value: 'webcam', label: 'Clip-On Webcam', weight: 1.4 },
      { value: 'light-bar', label: 'Monitor Task Light Bar', weight: 1.2 },
    ],
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['hasHood', 'displayType'],
    subSeedComponent: 'monitor.details',
  },
  {
    key: 'hasCableChannel',
    type: 'bool',
    label: 'Stand Cable Channel',
    description: 'Adds rear cable routing pass-through collar or clip hardware along the support column or arm.',
    defaultValue: true,
    trueWeight: 0.82,
    group: 'details',
    visibleWhen: (p) => p['standStyle'] !== 'wall' && p['standStyle'] !== 'desk-console',
    affects: 'geometry',
    randomPolicy: 'weighted',
    dependencies: ['standStyle'],
    subSeedComponent: 'monitor.stand',
  },
  {
    key: 'screenState',
    type: 'enum',
    label: 'Screen Display',
    description: 'Active screen glass rendering: powered off, studio UI, green/amber phosphor terminal, retro radar, SMPTE bars, or solid tint.',
    defaultValue: 'generic-ui',
    group: 'appearance',
    choices: SCREEN_STATE_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.screen',
  },
  {
    key: 'screenColor',
    type: 'color',
    label: 'Screen Tint',
    description: 'Display color used for solid calibrated screen or subtle off-glass hue.',
    defaultValue: '#1c2b3a',
    group: 'appearance',
    visibleWhen: (p) => p['screenState'] === 'solid-color' || p['screenState'] === 'off',
    palette: ['#141a22', '#1c2b3a', '#123828', '#224c78', '#2e2138', '#382414'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.screen',
  },
  {
    key: 'bodyMaterial',
    type: 'enum',
    label: 'Chassis Material',
    description: 'Material preset for the rear housing and main monitor shell.',
    defaultValue: 'plastic-molded',
    group: 'materials',
    choices: BODY_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.materials',
  },
  {
    key: 'bodyColor',
    type: 'color',
    label: 'Chassis Color',
    description: 'Primary color of the monitor rear shell and body.',
    defaultValue: '#252a32',
    group: 'appearance',
    palette: [
      '#252a32',
      '#d9d1bc',
      '#4a5943',
      '#4eb3ad',
      '#353940',
      '#c7ccd4',
      '#8d4c3b',
      '#e3c36e',
    ],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.colors',
  },
  {
    key: 'bezelMaterial',
    type: 'enum',
    label: 'Bezel Material',
    description: 'Material preset for the front frame bezel and trim controls.',
    defaultValue: 'plastic-molded',
    group: 'materials',
    choices: BODY_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.materials',
  },
  {
    key: 'bezelColor',
    type: 'color',
    label: 'Bezel Color',
    description: 'Front frame bezel color surrounding the screen.',
    defaultValue: '#1b1f26',
    group: 'appearance',
    palette: ['#1b1f26', '#cfc6b0', '#384434', '#eaf0f2', '#2b2f36', '#c5cdd6'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.colors',
  },
  {
    key: 'standMaterial',
    type: 'enum',
    label: 'Stand Material',
    description: 'Material preset for the desk stand, swivel neck, or wall bracket.',
    defaultValue: 'metal-steel',
    group: 'materials',
    choices: STAND_MATERIAL_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.materials',
  },
  {
    key: 'standColor',
    type: 'color',
    label: 'Stand Color',
    description: 'Finish color of the stand base, column, or articulated arm.',
    defaultValue: '#8f98a3',
    group: 'appearance',
    palette: ['#8f98a3', '#272c34', '#d8dfe6', '#cfc6b0', '#3d4a39', '#c79f48'],
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.colors',
  },
  {
    key: 'bodyRoughness',
    type: 'float',
    label: 'Chassis Roughness',
    description: 'Surface micro-roughness for monitor housing and bezel.',
    min: 0.14,
    max: 0.9,
    step: 0.01,
    defaultValue: 0.42,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'standMetalness',
    type: 'float',
    label: 'Stand Metalness',
    description: 'Metallic reflectance of the monitor stand and hardware accents.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.82,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'textureScale',
    type: 'float',
    label: 'Texture Scale',
    description: 'Procedural surface grain tiling factor.',
    min: 0.4,
    max: 3.0,
    step: 0.1,
    defaultValue: 1.0,
    group: 'appearance',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'finish',
    type: 'enum',
    label: 'Surface Finish',
    description: 'Clearcoat and sheen profile applied across monitor housing.',
    defaultValue: 'satin',
    group: 'appearance',
    choices: FINISH_CHOICES,
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'monitor.finish',
  },
  {
    key: 'wearRatio',
    type: 'float',
    label: 'Surface Wear',
    description: 'Controlled scuffs, aging, and studio/industrial handling wear on the casing.',
    min: 0,
    max: 1,
    step: 0.01,
    defaultValue: 0.08,
    group: 'wear',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'monitor.wear',
  },
];

export const MONITOR_DEFAULT_PARAMETERS: MonitorParameters = {
  displayType: 'lcd',
  orientation: 'landscape',
  diagonalInches: 24,
  aspectRatio: '16:9',
  bezelMeters: 0.012,
  bodyDepthMeters: 0.045,
  standStyle: 'pedestal',
  armModel: 'gas-spring',
  monitorCount: 1,
  monitor1YawDegrees: 0,
  monitor2Orientation: 'landscape',
  monitor2HeightOffsetMeters: 0,
  monitor2GapMeters: 0.025,
  monitor2YawDegrees: -15,
  monitor3Orientation: 'landscape',
  monitor3HeightOffsetMeters: 0,
  monitor3GapMeters: 0.025,
  monitor3YawDegrees: 15,
  standHeightMeters: 0.12,
  tiltDegrees: 0,
  curvatureRadiusMeters: 1.5,
  hasHood: false,
  topAccessory: 'none',
  hasCableChannel: true,
  screenState: 'generic-ui',
  bodyMaterial: 'plastic-molded',
  bodyColor: '#252a32',
  bezelMaterial: 'plastic-molded',
  bezelColor: '#1b1f26',
  standMaterial: 'metal-steel',
  standColor: '#98a1ac',
  screenColor: '#141a22',
  bodyRoughness: 0.42,
  standMetalness: 0.82,
  textureScale: 1.0,
  finish: 'satin',
  wearRatio: 0.06,
};

export function validateMonitorSemantics(parameters: ParameterRecord): readonly Diagnostic[] {
  const p = parameters as MonitorParameters;
  const diagnostics: Diagnostic[] = [];

  const dims = computeMonitorDisplayDimensions(p.diagonalInches, p.aspectRatio, p.orientation);
  const isCrt = isCrtMonitorType(p.displayType);

  if (isCrt && p.aspectRatio !== '4:3') {
    diagnostics.push({
      code: 'MONITOR_CRT_ASPECT_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.aspectRatio',
      relatedPaths: ['parameters.displayType'],
      message: `Monitores de tubo (CRT/Retrô) usam tela clássica 4:3 e não combinam com a proporção "${p.aspectRatio}".`,
      hint: 'Mude a Proporção (Aspect Ratio) para 4:3 ou escolha um modelo plano/curvo (LCD, Ultra-Thin ou Curved).',
    });
  }

  if (isCrt && p.bodyDepthMeters < 0.18) {
    diagnostics.push({
      code: 'MONITOR_CRT_DEPTH_TOO_SHALLOW',
      severity: 'error',
      path: 'parameters.bodyDepthMeters',
      relatedPaths: ['parameters.displayType'],
      message: `A profundidade do corpo (${p.bodyDepthMeters.toFixed(2)} m) é rasa demais para acomodar o tubo de imagem CRT (mínimo de 0.18 m).`,
      hint: 'Aumente a Profundidade do Corpo (Body Depth) para pelo menos 0.18 m ou troque para um monitor plano.',
    });
  }

  if (p.displayType === 'curved' && p.orientation === 'portrait') {
    diagnostics.push({
      code: 'MONITOR_CURVED_PORTRAIT_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.orientation',
      relatedPaths: ['parameters.displayType'],
      message: 'Monitores curvos widescreen não podem ficar na orientação vertical (retrato).',
      hint: 'Altere a Orientação do Monitor 1 para Horizontal (Landscape) ou troque o tipo de tela para LCD ou Ultra-Thin.',
    });
  }

  if (p.displayType === 'curved' && p.aspectRatio === '4:3') {
    diagnostics.push({
      code: 'MONITOR_CURVED_ASPECT_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.aspectRatio',
      relatedPaths: ['parameters.displayType'],
      message: 'Monitores curvos precisam de formato panorâmico (widescreen) e não aceitam proporção 4:3.',
      hint: 'Selecione 16:9, 21:9 ou 32:9 em Aspect Ratio, ou troque o tipo de tela para LCD/CRT.',
    });
  }

  if (p.displayType === 'curved') {
    const minRadius = dims.screenWidthMeters * 0.5;
    if (p.curvatureRadiusMeters < minRadius) {
      diagnostics.push({
        code: 'MONITOR_CURVED_RADIUS_TOO_SMALL',
        severity: 'error',
        path: 'parameters.curvatureRadiusMeters',
        relatedPaths: ['parameters.diagonalInches', 'parameters.aspectRatio'],
        message: `O raio de curvatura (${p.curvatureRadiusMeters.toFixed(2)} m) é fechado demais para uma tela desta largura (mínimo necessário: ${minRadius.toFixed(2)} m).`,
        hint: `Aumente o Raio de Curvatura para pelo menos ${minRadius.toFixed(2)} m ou reduza o tamanho da tela.`,
      });
    }
  }

  const maxBezel = Math.min(dims.screenWidthMeters, dims.screenHeightMeters) / 4;
  if (p.bezelMeters >= maxBezel) {
    diagnostics.push({
      code: 'MONITOR_BEZEL_TOO_WIDE',
      severity: 'error',
      path: 'parameters.bezelMeters',
      relatedPaths: ['parameters.diagonalInches'],
      message: `A moldura (${(p.bezelMeters * 100).toFixed(1)} cm) ficou larga demais para o tamanho da tela (máximo permitido: ${(maxBezel * 100).toFixed(1)} cm).`,
      hint: 'Diminua a largura da Moldura (Bezel Width) ou aumente as polegadas da tela.',
    });
  }

  if (p.tiltDegrees < -10 || p.tiltDegrees > 20) {
    diagnostics.push({
      code: 'MONITOR_TILT_OUT_OF_RANGE',
      severity: 'error',
      path: 'parameters.tiltDegrees',
      message: `A inclinação vertical (${p.tiltDegrees}°) ultrapassa o limite mecânico do suporte (-10° a +20°).`,
      hint: 'Ajuste o campo Tilt Angle para um valor entre -10° e +20°.',
    });
  }

  if (p.standStyle === 'ergonomic-arm' && p.monitorCount > 1 && isCrt) {
    diagnostics.push({
      code: 'MONITOR_CRT_MULTI_ARM_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.monitorCount',
      relatedPaths: ['parameters.displayType', 'parameters.standStyle'],
      message: `Monitores CRT/Retrô são pesados e profundos demais para montar ${p.monitorCount} telas juntas no braço articulado (máximo: 1 tela).`,
      hint: 'Reduza a Quantidade de Monitores para 1 ou troque a Arquitetura da Tela (Display Architecture) para LCD, Ultra-Thin ou Curved.',
    });
  }

  if (p.standStyle === 'ergonomic-arm' && p.displayType === 'curved') {
    if (p.monitorCount >= 2 && p.monitor2Orientation === 'portrait') {
      diagnostics.push({
        code: 'MONITOR_CURVED_PORTRAIT_UNSUPPORTED',
        severity: 'error',
        path: 'parameters.monitor2Orientation',
        relatedPaths: ['parameters.displayType'],
        message: 'O Monitor 2 está configurado como tela curva, que não suporta montagem na vertical (retrato).',
        hint: 'Mude a orientação do Monitor 2 para Horizontal (Landscape) ou troque o tipo de tela para LCD/Ultra-Thin.',
      });
    }
    if (p.monitorCount >= 3 && p.monitor3Orientation === 'portrait') {
      diagnostics.push({
        code: 'MONITOR_CURVED_PORTRAIT_UNSUPPORTED',
        severity: 'error',
        path: 'parameters.monitor3Orientation',
        relatedPaths: ['parameters.displayType'],
        message: 'O Monitor 3 está configurado como tela curva, que não suporta montagem na vertical (retrato).',
        hint: 'Mude a orientação do Monitor 3 para Horizontal (Landscape) ou troque o tipo de tela para LCD/Ultra-Thin.',
      });
    }
  }

  const topAccessory = p.topAccessory ?? 'none';
  if (p.hasHood && topAccessory !== 'none') {
    diagnostics.push({
      code: 'MONITOR_ACCESSORY_HOOD_CONFLICT',
      severity: 'error',
      path: 'parameters.topAccessory',
      relatedPaths: ['parameters.hasHood'],
      message: 'A barra de luz ou webcam superior colide com a aba quebra-sol (Glare Shield Hood) montada no topo da moldura.',
      hint: 'Desative o Quebra-Sol (Glare Shield Hood) ou defina o Acessório Superior como Nenhum.',
    });
  }

  if (isCrt && topAccessory === 'light-bar') {
    diagnostics.push({
      code: 'MONITOR_LIGHTBAR_CRT_UNSUPPORTED',
      severity: 'error',
      path: 'parameters.topAccessory',
      relatedPaths: ['parameters.displayType'],
      message: 'Barras de luz assimétricas são projetadas para bordas finas de monitores planos ou curvos, não sendo compatíveis com gabinetes CRT profundos.',
      hint: 'Selecione Webcam Clip-On ou Nenhum, ou altere a Arquitetura da Tela para LCD, Ultra-Thin ou Curved.',
    });
  }

  return diagnostics;
}

export const MONITOR_PRESETS: readonly MonitorPresetDefinition[] = [
  {
    id: 'base-neutral',
    name: 'Modelo Base (Neutro)',
    description:
      'Monitor plano neutro 24" 16:9 em acabamento fosco cinza sobre pedestal reto, tela desligada, sem inclinação, quebra-sol ou desgaste — ideal para personalizar do zero.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-base-neutral',
    parameters: {
      displayType: 'lcd',
      orientation: 'landscape',
      diagonalInches: 24,
      aspectRatio: '16:9',
      bezelMeters: 0.012,
      bodyDepthMeters: 0.04,
      standStyle: 'pedestal',
      standHeightMeters: 0.12,
      tiltDegrees: 0,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'off',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#a4acb6',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#8d95a1',
      standMaterial: 'plastic-molded',
      standColor: '#98a1ac',
      screenColor: '#1b2028',
      bodyRoughness: 0.64,
      standMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.0,
    },
  },
  {
    id: 'modern-lcd-24',
    name: 'Modern Studio LCD 24"',
    description:
      'Clean 24" 16:9 flat desktop LCD monitor with matte obsidian bezel, brushed aluminum pedestal, and active dark-mode studio workspace display.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-modern-lcd-24',
    parameters: {
      displayType: 'lcd',
      orientation: 'landscape',
      diagonalInches: 24,
      aspectRatio: '16:9',
      bezelMeters: 0.01,
      bodyDepthMeters: 0.04,
      standStyle: 'pedestal',
      standHeightMeters: 0.13,
      tiltDegrees: 3,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#252a32',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#191d24',
      standMaterial: 'metal-steel',
      standColor: '#aeb6c0',
      screenColor: '#141a22',
      bodyRoughness: 0.4,
      standMetalness: 0.86,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'ultrathin-oled-27',
    name: 'Ultra-Thin Frameless OLED 27"',
    description:
      'Razor-thin 27" 16:9 frameless aluminum OLED display with micro-bezel, ultra-slim upper blade profile, and minimalist machined stand.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-ultrathin-oled-27',
    parameters: {
      displayType: 'ultra-thin',
      orientation: 'landscape',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.004,
      bodyDepthMeters: 0.016,
      standStyle: 'pedestal',
      standHeightMeters: 0.13,
      tiltDegrees: 4,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#cfd5dc',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#12151a',
      standMaterial: 'metal-steel',
      standColor: '#d2d8e0',
      screenColor: '#10141a',
      bodyRoughness: 0.24,
      standMetalness: 0.92,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
  {
    id: 'curved-ultrawide-34',
    name: 'Curved Ultrawide 34" (21:9)',
    description:
      'Immersive 34" 21:9 panoramic curved monitor (1.5 m radius) supported on V-splayed matte aluminum gaming feet.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-curved-ultrawide-34',
    parameters: {
      displayType: 'curved',
      orientation: 'landscape',
      diagonalInches: 34,
      aspectRatio: '21:9',
      bezelMeters: 0.008,
      bodyDepthMeters: 0.045,
      standStyle: 'dual-feet',
      standHeightMeters: 0.13,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#20242c',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#161920',
      standMaterial: 'metal-iron',
      standColor: '#363d48',
      screenColor: '#10161e',
      bodyRoughness: 0.36,
      standMetalness: 0.8,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
  {
    id: 'super-ultrawide-49',
    name: 'Super Ultrawide 49" (32:9)',
    description:
      'Command-center 49" 32:9 deeply curved panoramic display (1.8 m radius) anchored on wide V-splayed titanium-tone legs.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-super-ultrawide-49',
    parameters: {
      displayType: 'curved',
      orientation: 'landscape',
      diagonalInches: 49,
      aspectRatio: '32:9',
      bezelMeters: 0.009,
      bodyDepthMeters: 0.05,
      standStyle: 'dual-feet',
      standHeightMeters: 0.14,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.8,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1d222a',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#14171d',
      standMaterial: 'metal-steel',
      standColor: '#7b8594',
      screenColor: '#10161e',
      bodyRoughness: 0.34,
      standMetalness: 0.85,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'vertical-dev-27',
    name: 'Vertical Coding Monitor 27" (Portrait)',
    description:
      '27" 16:9 flat monitor rotated 90° into vertical portrait orientation on an articulated studio C-clamp desk arm.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-vertical-dev-27',
    parameters: {
      displayType: 'lcd',
      orientation: 'portrait',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.008,
      bodyDepthMeters: 0.036,
      standStyle: 'ergonomic-arm',
      standHeightMeters: 0.14,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#232830',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#181c22',
      standMaterial: 'metal-iron',
      standColor: '#2d323b',
      screenColor: '#141a22',
      bodyRoughness: 0.42,
      standMetalness: 0.78,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.06,
    },
  },
  {
    id: 'classic-crt-90s',
    name: 'Classic 90s Beige CRT 17"',
    description:
      'Iconic 1990s 17" 4:3 warm-beige office CRT with convex glass tube, deep tapered louvered rear shell, chin controls, and swivel pedestal.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-classic-crt-90s',
    parameters: {
      displayType: 'crt',
      orientation: 'landscape',
      diagonalInches: 17,
      aspectRatio: '4:3',
      bezelMeters: 0.036,
      bodyDepthMeters: 0.38,
      standStyle: 'pedestal',
      standHeightMeters: 0.10,
      tiltDegrees: 3,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#dad2be',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#cfc6b0',
      standMaterial: 'plastic-molded',
      standColor: '#c9bfaa',
      screenColor: '#1b2226',
      bodyRoughness: 0.54,
      standMetalness: 0.0,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.22,
    },
  },
  {
    id: 'green-phosphor-terminal',
    name: 'Vintage Green Phosphor Terminal (P1)',
    description:
      'Authentic 1970s/80s monochrome P1 green phosphor 14" 4:3 CRT computer terminal with deep sloped console deck, rotary knobs, and glowing green scanlines.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-green-phosphor-p1',
    parameters: {
      displayType: 'retro-terminal',
      orientation: 'landscape',
      diagonalInches: 14,
      aspectRatio: '4:3',
      bezelMeters: 0.034,
      bodyDepthMeters: 0.35,
      standStyle: 'desk-console',
      standHeightMeters: 0.06,
      tiltDegrees: 6,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'phosphor-green',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#cdc4ad',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#36383a',
      standMaterial: 'metal-painted',
      standColor: '#484b4e',
      screenColor: '#0c2b16',
      bodyRoughness: 0.58,
      standMetalness: 0.28,
      textureScale: 1.1,
      finish: 'matte',
      wearRatio: 0.3,
    },
  },
  {
    id: 'amber-phosphor-terminal',
    name: 'Retro Amber Phosphor Terminal (P3)',
    description:
      'Classic 1980s warm charcoal monochrome P3 amber phosphor CRT terminal (14", 4:3) with tactile rotary dials and luminous amber scanline CLI.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-amber-phosphor-p3',
    parameters: {
      displayType: 'retro-terminal',
      orientation: 'landscape',
      diagonalInches: 14,
      aspectRatio: '4:3',
      bezelMeters: 0.032,
      bodyDepthMeters: 0.34,
      standStyle: 'desk-console',
      standHeightMeters: 0.06,
      tiltDegrees: 5,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'phosphor-amber',
      bodyMaterial: 'metal-painted',
      bodyColor: '#3f3d39',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#252320',
      standMaterial: 'metal-iron',
      standColor: '#302e2b',
      screenColor: '#2c1806',
      bodyRoughness: 0.56,
      standMetalness: 0.48,
      textureScale: 1.1,
      finish: 'matte',
      wearRatio: 0.34,
    },
  },
  {
    id: 'fallout-atompunk-terminal',
    name: 'Atompunk Vault Terminal (Fallout-Style)',
    description:
      'Heavy olive-drab weathered steel retrofuturist 15" 4:3 CRT terminal with armored visor hood, bubble glass, industrial side cooling fins, dials, and glowing radar scope.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-fallout-atompunk',
    parameters: {
      displayType: 'retro-futurist',
      orientation: 'landscape',
      diagonalInches: 15,
      aspectRatio: '4:3',
      bezelMeters: 0.038,
      bodyDepthMeters: 0.38,
      standStyle: 'desk-console',
      standHeightMeters: 0.06,
      tiltDegrees: 6,
      curvatureRadiusMeters: 1.5,
      hasHood: true,
      screenState: 'retro-radar',
      bodyMaterial: 'metal-painted',
      bodyColor: '#4c5b44',
      bezelMaterial: 'metal-painted',
      bezelColor: '#353e33',
      standMaterial: 'metal-painted',
      standColor: '#3b4238',
      screenColor: '#0b2b1d',
      bodyRoughness: 0.56,
      standMetalness: 0.65,
      textureScale: 1.2,
      finish: 'matte',
      wearRatio: 0.38,
    },
  },
  {
    id: 'jetsons-spaceage-pod',
    name: 'Space-Age Swivel Pod (Jetsons / Predicta)',
    description:
      'Mid-century 1960s retrofuturist pastel-turquoise bubble CRT pod (17", 4:3) floating on a flared chrome swivel tulip pedestal with atomic roof fin.',
    designStyle: 'neutral',
    artisticStyle: 'stylized-hq',
    seed: 'monitor-jetsons-spaceage',
    parameters: {
      displayType: 'retro-futurist',
      orientation: 'landscape',
      diagonalInches: 17,
      aspectRatio: '4:3',
      bezelMeters: 0.032,
      bodyDepthMeters: 0.32,
      standStyle: 'swivel-tulip',
      standHeightMeters: 0.16,
      tiltDegrees: 5,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'retro-radar',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#49b5ae',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#f0ece0',
      standMaterial: 'metal-chrome',
      standColor: '#dce3ea',
      screenColor: '#0c2e28',
      bodyRoughness: 0.24,
      standMetalness: 0.94,
      textureScale: 0.9,
      finish: 'gloss',
      wearRatio: 0.06,
    },
  },
  {
    id: 'broadcast-pvm-sony',
    name: 'Broadcast Studio PVM Monitor',
    description:
      'Rugged dark-gunmetal studio Sony PVM/BVM reference CRT (15", 4:3) with tubular chrome grab handles, calibration dial deck, sun hood, and SMPTE color bars.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-broadcast-pvm',
    parameters: {
      displayType: 'broadcast-pvm',
      orientation: 'landscape',
      diagonalInches: 15,
      aspectRatio: '4:3',
      bezelMeters: 0.028,
      bodyDepthMeters: 0.38,
      standStyle: 'desk-console',
      standHeightMeters: 0.04,
      tiltDegrees: 0,
      curvatureRadiusMeters: 1.5,
      hasHood: true,
      screenState: 'broadcast-bars',
      bodyMaterial: 'metal-painted',
      bodyColor: '#373c44',
      bezelMaterial: 'metal-painted',
      bezelColor: '#252930',
      standMaterial: 'metal-chrome',
      standColor: '#c8d0d8',
      screenColor: '#1b1f26',
      bodyRoughness: 0.46,
      standMetalness: 0.88,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.14,
    },
  },
  {
    id: 'dual-dev-arm-hv',
    name: 'Dual Dev Setup (Horizontal + Vertical)',
    description:
      'Dual 27" flat developer workstation on a pneumatic gas-spring articulated arm: primary horizontal display paired with an inward-angled vertical coding display.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-dual-dev-hv',
    parameters: {
      displayType: 'lcd',
      orientation: 'landscape',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.008,
      bodyDepthMeters: 0.036,
      standStyle: 'ergonomic-arm',
      armModel: 'gas-spring',
      monitorCount: 2,
      monitor1YawDegrees: 6,
      monitor2Orientation: 'portrait',
      monitor2HeightOffsetMeters: 0.04,
      monitor2GapMeters: 0.025,
      monitor2YawDegrees: -18,
      standHeightMeters: 0.18,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#222730',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#161a21',
      standMaterial: 'metal-steel',
      standColor: '#3a414d',
      screenColor: '#141a22',
      bodyRoughness: 0.4,
      standMetalness: 0.84,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.05,
    },
  },
  {
    id: 'triple-cockpit-arm',
    name: 'Triple Cockpit Rig (3× Pole Arm)',
    description:
      'Wrap-around triple 24" 16:9 workstation mounted on a tall central steel mast with height-matched sliding knuckle arms and ±22° inward wing angles.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-triple-cockpit',
    parameters: {
      displayType: 'ultra-thin',
      orientation: 'landscape',
      diagonalInches: 24,
      aspectRatio: '16:9',
      bezelMeters: 0.005,
      bodyDepthMeters: 0.018,
      standStyle: 'ergonomic-arm',
      armModel: 'pole-articulated',
      monitorCount: 3,
      monitor1YawDegrees: 0,
      monitor2Orientation: 'landscape',
      monitor2HeightOffsetMeters: 0.0,
      monitor2GapMeters: 0.015,
      monitor2YawDegrees: -22,
      monitor3Orientation: 'landscape',
      monitor3HeightOffsetMeters: 0.0,
      monitor3GapMeters: 0.015,
      monitor3YawDegrees: 22,
      standHeightMeters: 0.16,
      tiltDegrees: 3,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#262c36',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#13161c',
      standMaterial: 'metal-iron',
      standColor: '#2d333d',
      screenColor: '#10151d',
      bodyRoughness: 0.32,
      standMetalness: 0.85,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'dual-studio-boom',
    name: 'Dual Studio Editing Rig (Heavy Boom)',
    description:
      'Dual 27" color-grading monitors with glare-shield hoods suspended on heavy-duty twin-strut parallelogram articulated booms in a symmetric V-angle.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-dual-studio-boom',
    parameters: {
      displayType: 'lcd',
      orientation: 'landscape',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.01,
      bodyDepthMeters: 0.042,
      standStyle: 'ergonomic-arm',
      armModel: 'heavy-boom',
      monitorCount: 2,
      monitor1YawDegrees: 14,
      monitor2Orientation: 'landscape',
      monitor2HeightOffsetMeters: 0.0,
      monitor2GapMeters: 0.03,
      monitor2YawDegrees: -14,
      standHeightMeters: 0.17,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.5,
      hasHood: true,
      screenState: 'broadcast-bars',
      bodyMaterial: 'metal-painted',
      bodyColor: '#2d323b',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#1a1e24',
      standMaterial: 'metal-steel',
      standColor: '#8d97a6',
      screenColor: '#161a20',
      bodyRoughness: 0.44,
      standMetalness: 0.88,
      textureScale: 1.0,
      finish: 'matte',
      wearRatio: 0.08,
    },
  },
  {
    id: 'triple-tie-fighter-arm',
    name: 'Triple Dev TIE-Fighter (V + H + V Rail)',
    description:
      'Iconic developer "TIE-Fighter" triple array on a horizontal crossbar rail: central horizontal 27" screen flanked by two angled vertical portrait displays.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-triple-tie-fighter',
    parameters: {
      displayType: 'lcd',
      orientation: 'landscape',
      diagonalInches: 24,
      aspectRatio: '16:9',
      bezelMeters: 0.007,
      bodyDepthMeters: 0.036,
      standStyle: 'ergonomic-arm',
      armModel: 'dual-rail',
      monitorCount: 3,
      monitor1YawDegrees: 0,
      monitor2Orientation: 'portrait',
      monitor2HeightOffsetMeters: 0.02,
      monitor2GapMeters: 0.02,
      monitor2YawDegrees: -18,
      monitor3Orientation: 'portrait',
      monitor3HeightOffsetMeters: 0.02,
      monitor3GapMeters: 0.02,
      monitor3YawDegrees: 18,
      standHeightMeters: 0.19,
      tiltDegrees: 2,
      curvatureRadiusMeters: 1.5,
      hasHood: false,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#20252d',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#14181f',
      standMaterial: 'metal-steel',
      standColor: '#98a3b0',
      screenColor: '#121822',
      bodyRoughness: 0.38,
      standMetalness: 0.88,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'retrofuturist-cosmos-pod',
    name: 'Monitor Orbital Retrofuturista',
    description: 'Terminal Space-Age CRT 17" 4:3 em cápsula creme com viseira, pedestal tulipa cromado, tela orbital de Saturno e luzes âmbar.',
    designStyle: 'atompunk',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-retrofuturist-cosmos-pod',
    parameters: {
      displayType: 'retro-futurist',
      orientation: 'landscape',
      diagonalInches: 17,
      aspectRatio: '4:3',
      bezelMeters: 0.032,
      bodyDepthMeters: 0.34,
      standStyle: 'swivel-tulip',
      standHeightMeters: 0.14,
      tiltDegrees: 4,
      hasHood: true,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#e6dac4',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#ca4b16',
      standMaterial: 'metal-chrome',
      standColor: '#ccd3da',
      screenColor: '#0e1624',
      bodyRoughness: 0.22,
      standMetalness: 0.94,
      textureScale: 1.0,
      finish: 'gloss',
      wearRatio: 0.04,
    },
  },
  {
    id: 'steampunk-difference-engine',
    name: 'Terminal Diferencial Steampunk',
    description: 'Terminal mecânico vitoriano 15" 4:3 em mogno, latão e cobre com tela verde de engrenagens, válvulas Edison incandescentes no topo, manômetro e engrenagens laterais.',
    designStyle: 'steampunk',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-steampunk-difference-engine',
    parameters: {
      displayType: 'retro-terminal',
      orientation: 'landscape',
      diagonalInches: 15,
      aspectRatio: '4:3',
      bezelMeters: 0.034,
      bodyDepthMeters: 0.34,
      standStyle: 'desk-console',
      standHeightMeters: 0.12,
      tiltDegrees: 4,
      hasHood: false,
      screenState: 'phosphor-green',
      bodyMaterial: 'metal-painted',
      bodyColor: '#5c3520',
      bezelMaterial: 'metal-steel',
      bezelColor: '#b58d3d',
      standMaterial: 'metal-iron',
      standColor: '#2c2724',
      screenColor: '#0e281c',
      bodyRoughness: 0.42,
      standMetalness: 0.88,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.14,
    },
  },
  {
    id: 'gaming-curved-240hz',
    name: 'Monitor Gamer Curvo 27" 240Hz',
    description: 'Monitor gamer curvo 27" 16:9 com base em V aberto, canaleta traseira de cabos e webcam clip-on superior.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-gaming-curved-240hz',
    parameters: {
      displayType: 'curved',
      orientation: 'landscape',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.006,
      bodyDepthMeters: 0.044,
      curvatureRadiusMeters: 1.5,
      standStyle: 'dual-feet',
      standHeightMeters: 0.13,
      tiltDegrees: 3,
      hasHood: false,
      topAccessory: 'webcam',
      hasCableChannel: true,
      screenState: 'generic-ui',
      bodyMaterial: 'plastic-molded',
      bodyColor: '#1b1f26',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#13161c',
      standMaterial: 'metal-steel',
      standColor: '#2d333d',
      screenColor: '#10151d',
      bodyRoughness: 0.38,
      standMetalness: 0.86,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.04,
    },
  },
  {
    id: 'creator-lightbar-studio',
    name: 'Monitor Criador 27" com Light Bar',
    description: 'Monitor ultrafino 27" para estúdio com barra de iluminação assimétrica acoplada no topo, pedestal em alumínio e passa-cabos integrado.',
    designStyle: 'neutral',
    artisticStyle: 'realistic-pbr',
    seed: 'monitor-creator-lightbar-studio',
    parameters: {
      displayType: 'ultra-thin',
      orientation: 'landscape',
      diagonalInches: 27,
      aspectRatio: '16:9',
      bezelMeters: 0.004,
      bodyDepthMeters: 0.016,
      standStyle: 'pedestal',
      standHeightMeters: 0.14,
      tiltDegrees: 2,
      hasHood: false,
      topAccessory: 'light-bar',
      hasCableChannel: true,
      screenState: 'generic-ui',
      bodyMaterial: 'metal-steel',
      bodyColor: '#272c35',
      bezelMaterial: 'plastic-molded',
      bezelColor: '#15181e',
      standMaterial: 'metal-steel',
      standColor: '#b8c1cc',
      screenColor: '#141a22',
      bodyRoughness: 0.3,
      standMetalness: 0.9,
      textureScale: 1.0,
      finish: 'satin',
      wearRatio: 0.02,
    },
  },
];

export function createDefaultMonitorRecipe(
  lod: AssetLod = 0,
  seed: string = DEFAULT_MONITOR_SEED,
): AssetRecipe<MonitorParameters> {
  const showcase =
    MONITOR_PRESETS.find((preset) => preset.id === 'modern-lcd-24') ?? MONITOR_PRESETS[0];
  const parameters: MonitorParameters = showcase
    ? ({ ...MONITOR_DEFAULT_PARAMETERS, ...showcase.parameters } as MonitorParameters)
    : { ...MONITOR_DEFAULT_PARAMETERS };

  return createCanonicalDefaultRecipe({
    generatorId: MONITOR_GENERATOR_ID,
    generatorVersion: MONITOR_GENERATOR_VERSION,
    seed,
    designStyle: showcase?.designStyle ?? 'neutral',
    artisticStyle: showcase?.artisticStyle ?? 'realistic-pbr',
    lod,
    presetId: showcase?.id ?? 'modern-lcd-24',
    parameters,
  });
}
