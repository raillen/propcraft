import type { ParameterValue } from '../../model/assets/contract';
import {
  REFRIGERATOR_DEFAULT_PARAMETERS,
  computeRefrigeratorLayoutMetrics,
  type RefrigeratorParameters,
} from '../../model/families/appliances/refrigerator';
import {
  computeMonitorDisplayDimensions,
  isCrtMonitorType,
  type MonitorAspectRatio,
  type MonitorDisplayType,
  type MonitorOrientation,
} from '../../model/families/electronics/monitor';
import {
  TELEVISION_MAX_CRT_DIAGONAL_INCHES,
  TELEVISION_MAX_FLAT_DEPTH_METERS,
  TELEVISION_MIN_CRT_DEPTH_METERS,
  TELEVISION_MIN_FLAT_DIAGONAL_INCHES,
  isCrtTelevisionType,
  type TelevisionType,
} from '../../model/families/electronics/television';
import {
  LAPTOP_MAX_CLAMSHELL_ANGLE_DEGREES,
  LAPTOP_MAX_ULTRABOOK_THICKNESS_METERS,
  LAPTOP_MIN_GAMING_DIAGONAL_INCHES,
  LAPTOP_MIN_NUMPAD_DIAGONAL_INCHES,
  LAPTOP_MIN_RETRO_THICKNESS_METERS,
  LAPTOP_MIN_RUGGED_THICKNESS_METERS,
  type LaptopType,
} from '../../model/families/electronics/laptop';
import {
  DESKTOP_MAX_ITX_DEPTH_METERS,
  DESKTOP_MAX_ITX_FANS,
  DESKTOP_MAX_ITX_HEIGHT_METERS,
  DESKTOP_MAX_RETRO_HEIGHT_METERS,
  DESKTOP_MAX_TOWER_WIDTH_METERS,
  DESKTOP_MAX_WORKSTATION_WIDTH_METERS,
  DESKTOP_MIN_PANORAMIC_HEIGHT_METERS,
  DESKTOP_MIN_PANORAMIC_WIDTH_METERS,
  DESKTOP_MIN_TOWER_HEIGHT_METERS,
  DESKTOP_MIN_WORKSTATION_HEIGHT_METERS,
  type DesktopCaseFormat,
} from '../../model/families/electronics/desktop-computer';
import {
  RADIO_MAX_PORTABLE_DEPTH_METERS,
  RADIO_MAX_PORTABLE_WIDTH_METERS,
  RADIO_MIN_BOOMBOX_WIDTH_METERS,
  RADIO_MIN_MIDCENTURY_WIDTH_METERS,
  RADIO_MIN_SHORTWAVE_DEPTH_METERS,
  type RadioStyle,
} from '../../model/families/electronics/radio';
import {
  KEYBOARD_MAX_COMPACT_DEPTH_METERS,
  KEYBOARD_MAX_COMPACT_WIDTH_METERS,
  KEYBOARD_MIN_ERGO_DEPTH_METERS,
  KEYBOARD_MIN_ERGO_WIDTH_METERS,
  KEYBOARD_MIN_FULLSIZE_WIDTH_METERS,
  type KeyboardLayout,
} from '../../model/families/electronics/keyboard';
import {
  MOUSE_MAX_HORIZONTAL_HEIGHT_METERS,
  MOUSE_MIN_LENGTH_TO_WIDTH_RATIO,
  MOUSE_MIN_VERTICAL_HEIGHT_METERS,
  type MouseStyle,
} from '../../model/families/electronics/mouse';
import {
  SPEAKER_MAX_COMPACT_HEIGHT_METERS,
  SPEAKER_MAX_PORTABLE_WIDTH_METERS,
  SPEAKER_MIN_THREE_WAY_HEIGHT_METERS,
  SPEAKER_MIN_TOWER_HEIGHT_METERS,
  type SpeakerDriverConfig,
  type SpeakerStyle,
  type SpeakerWaveguideStyle,
} from '../../model/families/electronics/speaker';
import {
  SMARTPHONE_MAX_FEATURE_SCREEN_INCHES,
  SMARTPHONE_MAX_SLIM_THICKNESS_METERS,
  SMARTPHONE_MIN_RETRO_THICKNESS_METERS,
  SMARTPHONE_MIN_SMART_SCREEN_INCHES,
  type SmartphoneCameraLayout,
  type SmartphoneStandStyle,
  type SmartphoneStyle,
} from '../../model/families/electronics/smartphone';
import {
  TABLET_MAX_EREADER_DIAGONAL_INCHES,
  TABLET_MAX_SLIM_THICKNESS_METERS,
  TABLET_MIN_DRAWING_DIAGONAL_INCHES,
  TABLET_MIN_HEAVY_THICKNESS_METERS,
  type TabletOrientation,
  type TabletStandStyle,
  type TabletStyle,
} from '../../model/families/electronics/tablet';
import {
  ROUTER_MAX_MESH_FOOTPRINT_DIFF_METERS,
  ROUTER_MAX_RACKMOUNT_HEIGHT_METERS,
  ROUTER_MIN_GAMING_ANTENNAS,
  ROUTER_MIN_MESH_HEIGHT_METERS,
  ROUTER_MIN_RACKMOUNT_WIDTH_METERS,
  type RouterStyle,
} from '../../model/families/electronics/router';
import {
  CONSOLE_HANDHELD_MAX_DEPTH_METERS,
  CONSOLE_HANDHELD_MAX_HEIGHT_METERS,
  CONSOLE_HANDHELD_MIN_HEIGHT_METERS,
  CONSOLE_HANDHELD_MIN_WIDTH_METERS,
  CONSOLE_MAX_HORIZONTAL_HEIGHT_METERS,
  CONSOLE_MAX_TOWER_VERTICAL_WIDTH_METERS,
  CONSOLE_MIN_HORIZONTAL_WIDTH_METERS,
  CONSOLE_MIN_TOWER_VERTICAL_HEIGHT_METERS,
  type GameConsoleOrientation,
  type GameConsoleStyle,
} from '../../model/families/electronics/game-console';
import {
  REMOTE_MAX_RETRO_ROWS,
  REMOTE_MAX_STREAMING_ROWS,
  REMOTE_MIN_LENGTH_TO_WIDTH_RATIO,
  type RemoteControlStyle,
} from '../../model/families/electronics/remote-control';
import {
  MICROWAVE_MAX_DOOR_ANGLE_DEGREES,
  MICROWAVE_MIN_BUILTIN_WIDTH_METERS,
  MICROWAVE_MIN_DEPTH_METERS,
  MICROWAVE_MIN_GRILL_HEIGHT_METERS,
  MICROWAVE_MIN_GRILL_WIDTH_METERS,
  MICROWAVE_MIN_WIDTH_METERS,
  type MicrowaveStyle,
} from '../../model/families/appliances/microwave';
import {
  WASHER_MAX_DOOR_ANGLE_DEGREES,
  WASHER_MIN_DEPTH_METERS,
  WASHER_MIN_WIDTH_METERS,
  WASHER_SINGLE_MAX_HEIGHT_METERS,
  WASHER_STACKED_MIN_HEIGHT_METERS,
  WASHER_TWIN_TUB_MIN_WIDTH_METERS,
  type WasherStyle,
} from '../../model/families/appliances/washing-machine';
import {
  TOASTER_FOUR_SLOT_MIN_WIDTH_METERS,
  TOASTER_LONG_SLOT_MIN_DEPTH_METERS,
  type ToasterStyle,
} from '../../model/families/appliances/toaster';
import {
  BLENDER_MIN_FOOTPRINT_RATIO,
  BLENDER_PERSONAL_MAX_HEIGHT_METERS,
  BLENDER_PERSONAL_MAX_WIDTH_METERS,
  BLENDER_PRO_MIN_HEIGHT_METERS,
  BLENDER_PRO_MIN_WIDTH_METERS,
  type BlenderStyle,
} from '../../model/families/appliances/blender';

export function repairMonitorCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const displayType: MonitorDisplayType =
    candidate['displayType'] === 'ultra-thin' ||
    candidate['displayType'] === 'crt' ||
    candidate['displayType'] === 'curved' ||
    candidate['displayType'] === 'retro-terminal' ||
    candidate['displayType'] === 'retro-futurist' ||
    candidate['displayType'] === 'broadcast-pvm'
      ? candidate['displayType']
      : 'lcd';

  const isCrt = isCrtMonitorType(displayType);

  if (isCrt) {
    if (!lockedSet.has('aspectRatio')) {
      candidate['aspectRatio'] = '4:3';
    }
    if (!lockedSet.has('bodyDepthMeters')) {
      const curD =
        typeof candidate['bodyDepthMeters'] === 'number' ? candidate['bodyDepthMeters'] : 0.36;
      candidate['bodyDepthMeters'] = Math.max(0.24, Math.min(0.46, curD));
    }
    if (!lockedSet.has('diagonalInches')) {
      const curDiag =
        typeof candidate['diagonalInches'] === 'number' ? candidate['diagonalInches'] : 17;
      candidate['diagonalInches'] = Math.max(12, Math.min(21, Math.round(curDiag)));
    }
    if (!lockedSet.has('orientation')) {
      candidate['orientation'] = 'landscape';
    }
    if (!lockedSet.has('bezelMeters')) {
      const curB = typeof candidate['bezelMeters'] === 'number' ? candidate['bezelMeters'] : 0.032;
      candidate['bezelMeters'] = Math.max(0.02, Math.min(0.045, curB));
    }
    if (!lockedSet.has('standHeightMeters')) {
      const curH =
        typeof candidate['standHeightMeters'] === 'number' ? candidate['standHeightMeters'] : 0.08;
      candidate['standHeightMeters'] = Math.max(0.05, Math.min(0.18, curH));
    }
  } else if (displayType === 'curved') {
    if (!lockedSet.has('orientation')) {
      candidate['orientation'] = 'landscape';
    }
    if (!lockedSet.has('aspectRatio') && candidate['aspectRatio'] === '4:3') {
      candidate['aspectRatio'] = '21:9';
    }
    if (!lockedSet.has('diagonalInches')) {
      const curDiag =
        typeof candidate['diagonalInches'] === 'number' ? candidate['diagonalInches'] : 34;
      candidate['diagonalInches'] = Math.max(24, Math.min(49, Math.round(curDiag)));
    }
    if (!lockedSet.has('bodyDepthMeters')) {
      candidate['bodyDepthMeters'] = 0.045;
    }
  } else if (displayType === 'ultra-thin') {
    if (!lockedSet.has('bodyDepthMeters')) {
      candidate['bodyDepthMeters'] = 0.016;
    }
    if (!lockedSet.has('bezelMeters')) {
      candidate['bezelMeters'] = 0.004;
    }
  } else {
    if (!lockedSet.has('bodyDepthMeters')) {
      const curD =
        typeof candidate['bodyDepthMeters'] === 'number' ? candidate['bodyDepthMeters'] : 0.042;
      candidate['bodyDepthMeters'] = Math.min(0.07, Math.max(0.025, curD));
    }
  }

  const aspect: MonitorAspectRatio =
    candidate['aspectRatio'] === '4:3' ||
    candidate['aspectRatio'] === '21:9' ||
    candidate['aspectRatio'] === '32:9'
      ? candidate['aspectRatio']
      : '16:9';
  const orientation: MonitorOrientation =
    candidate['orientation'] === 'portrait' ? 'portrait' : 'landscape';
  const diag = typeof candidate['diagonalInches'] === 'number' ? candidate['diagonalInches'] : 24;
  const dims = computeMonitorDisplayDimensions(diag, aspect, orientation);

  if (displayType === 'curved' && !lockedSet.has('curvatureRadiusMeters')) {
    const minRadius = Math.max(0.8, Math.ceil((dims.screenWidthMeters * 0.65) * 10) / 10);
    const curR =
      typeof candidate['curvatureRadiusMeters'] === 'number'
        ? candidate['curvatureRadiusMeters']
        : 1.5;
    candidate['curvatureRadiusMeters'] = Math.min(3.0, Math.max(minRadius, curR));
  }

  const maxBezel = Math.max(
    0.003,
    Math.floor((Math.min(dims.screenWidthMeters, dims.screenHeightMeters) / 4 - 0.002) * 1000) /
      1000,
  );
  const curBezel = typeof candidate['bezelMeters'] === 'number' ? candidate['bezelMeters'] : 0.012;
  if (!lockedSet.has('bezelMeters') && curBezel > maxBezel) {
    candidate['bezelMeters'] = Math.max(0.003, maxBezel);
  }

  if (isCrt || candidate['standStyle'] !== 'ergonomic-arm') {
    if (!lockedSet.has('monitorCount')) {
      candidate['monitorCount'] = 1;
    }
  }
  if (displayType === 'curved') {
    if (!lockedSet.has('monitor2Orientation')) {
      candidate['monitor2Orientation'] = 'landscape';
    }
    if (!lockedSet.has('monitor3Orientation')) {
      candidate['monitor3Orientation'] = 'landscape';
    }
  }

  const topAccessory =
    candidate['topAccessory'] === 'webcam' || candidate['topAccessory'] === 'light-bar'
      ? candidate['topAccessory']
      : 'none';
  if (candidate['hasHood'] === true && topAccessory !== 'none') {
    if (!lockedSet.has('topAccessory')) {
      candidate['topAccessory'] = 'none';
    } else if (!lockedSet.has('hasHood')) {
      candidate['hasHood'] = false;
    }
  }
  if (candidate['topAccessory'] === 'light-bar' && isCrt && !lockedSet.has('topAccessory')) {
    candidate['topAccessory'] = 'webcam';
  }
}

export function repairRefrigeratorCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let layout: RefrigeratorParameters['layout'] =
    candidate['layout'] === 'single' ||
    candidate['layout'] === 'side-by-side' ||
    candidate['layout'] === 'bottom-freezer' ||
    candidate['layout'] === 'french-door'
      ? candidate['layout']
      : 'duplex';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.7;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.75;
  const depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.68;
  let wall =
    typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.04;
  let freezerRatio =
    typeof candidate['freezerRatio'] === 'number' ? candidate['freezerRatio'] : 0.28;
  let shelfCount = typeof candidate['shelfCount'] === 'number' ? candidate['shelfCount'] : 3;
  let hasDispenser = candidate['hasDispenser'] === true;

  if (layout === 'french-door' && width < 0.72) {
    if (!lockedSet.has('widthMeters')) {
      width = 0.84;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('layout')) {
      layout = 'bottom-freezer';
      candidate['layout'] = layout;
    }
  }

  if (!lockedSet.has('wallThicknessMeters') && wall * 2 >= Math.min(width, depth) * 0.45) {
    wall = Math.max(0.025, Math.floor((Math.min(width, depth) * 0.21) * 200) / 200);
    candidate['wallThicknessMeters'] = wall;
  }

  if (
    layout !== 'side-by-side' &&
    layout !== 'french-door' &&
    hasDispenser &&
    !lockedSet.has('hasDispenser')
  ) {
    hasDispenser = false;
    candidate['hasDispenser'] = false;
  }

  const snapFridge = (): RefrigeratorParameters => ({
    ...REFRIGERATOR_DEFAULT_PARAMETERS,
    ...(candidate as Partial<RefrigeratorParameters>),
    layout,
    widthMeters: width,
    heightMeters: height,
    depthMeters: depth,
    wallThicknessMeters: wall,
    freezerRatio,
    shelfCount,
    hasDispenser,
  });

  if (layout === 'duplex') {
    const innerH = computeRefrigeratorLayoutMetrics(snapFridge()).innerHeightMeters;
    if (innerH * freezerRatio < 0.16 && !lockedSet.has('freezerRatio')) {
      freezerRatio = Math.min(0.45, Math.ceil((0.17 / Math.max(0.3, innerH)) * 100) / 100);
      candidate['freezerRatio'] = freezerRatio;
    }
    if (
      computeRefrigeratorLayoutMetrics(snapFridge()).innerHeightMeters * freezerRatio < 0.16 &&
      !lockedSet.has('heightMeters')
    ) {
      height = Math.min(2.15, Math.max(height, 1.15));
      candidate['heightMeters'] = height;
    }
  } else if (layout === 'bottom-freezer' || layout === 'french-door') {
    const innerH = computeRefrigeratorLayoutMetrics(snapFridge()).innerHeightMeters;
    if (innerH * freezerRatio < 0.18 && !lockedSet.has('freezerRatio')) {
      freezerRatio = Math.min(0.45, Math.ceil((0.19 / Math.max(0.3, innerH)) * 100) / 100);
      candidate['freezerRatio'] = freezerRatio;
    }
    if (
      computeRefrigeratorLayoutMetrics(snapFridge()).innerHeightMeters * freezerRatio < 0.18 &&
      !lockedSet.has('heightMeters')
    ) {
      height = Math.min(2.15, Math.max(height, 1.2));
      candidate['heightMeters'] = height;
    }
    if (
      layout === 'french-door' &&
      hasDispenser &&
      computeRefrigeratorLayoutMetrics(snapFridge()).frenchDoorLeafWidthMeters < 0.34
    ) {
      if (!lockedSet.has('widthMeters')) {
        width = Math.min(1.1, Math.max(width, 0.72));
        candidate['widthMeters'] = width;
      }
      if (
        computeRefrigeratorLayoutMetrics(snapFridge()).frenchDoorLeafWidthMeters < 0.34 &&
        !lockedSet.has('hasDispenser')
      ) {
        hasDispenser = false;
        candidate['hasDispenser'] = false;
      }
    }
  } else if (layout === 'side-by-side') {
    const innerW = computeRefrigeratorLayoutMetrics(snapFridge()).innerWidthMeters;
    if (innerW * freezerRatio < 0.16 && !lockedSet.has('freezerRatio')) {
      freezerRatio = Math.min(0.45, Math.ceil((0.17 / Math.max(0.25, innerW)) * 100) / 100);
      candidate['freezerRatio'] = freezerRatio;
    }
    if (hasDispenser && computeRefrigeratorLayoutMetrics(snapFridge()).freezerLeafWidthMeters < 0.3) {
      if (!lockedSet.has('freezerRatio')) {
        freezerRatio = Math.min(
          0.45,
          Math.max(freezerRatio, Math.ceil((0.31 / Math.max(0.45, width - 0.006)) * 100) / 100),
        );
        candidate['freezerRatio'] = freezerRatio;
      }
      if (
        computeRefrigeratorLayoutMetrics(snapFridge()).freezerLeafWidthMeters < 0.3 &&
        !lockedSet.has('widthMeters')
      ) {
        width = Math.min(1.1, Math.ceil((0.31 / freezerRatio + 0.006) * 100) / 100);
        candidate['widthMeters'] = width;
      }
      if (
        computeRefrigeratorLayoutMetrics(snapFridge()).freezerLeafWidthMeters < 0.3 &&
        !lockedSet.has('hasDispenser')
      ) {
        hasDispenser = false;
        candidate['hasDispenser'] = false;
      }
    }
  }

  while (
    shelfCount > 1 &&
    !lockedSet.has('shelfCount') &&
    computeRefrigeratorLayoutMetrics(snapFridge()).shelfGapMeters < 0.1
  ) {
    shelfCount -= 1;
    candidate['shelfCount'] = shelfCount;
  }

  if (!lockedSet.has('enamelMetalness')) {
    const mat = candidate['enamelMaterial'];
    candidate['enamelMetalness'] =
      mat === 'metal-steel' || mat === 'metal-chrome' ? 0.85 : mat === 'metal-iron' ? 0.65 : 0.08;
  }
}

export function repairDeskLampCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let lampStyle =
    candidate['lampStyle'] === 'classic-shade' ||
    candidate['lampStyle'] === 'mushroom-dome' ||
    candidate['lampStyle'] === 'banker' ||
    candidate['lampStyle'] === 'gooseneck' ||
    candidate['lampStyle'] === 'linear-bar'
      ? candidate['lampStyle']
      : 'articulated-architect';
  let baseShape =
    candidate['baseShape'] === 'weighted-square' || candidate['baseShape'] === 'clamp'
      ? candidate['baseShape']
      : 'round';
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.48;
  let baseR = typeof candidate['baseRadiusMeters'] === 'number' ? candidate['baseRadiusMeters'] : 0.095;
  let shadeR = typeof candidate['shadeRadiusMeters'] === 'number' ? candidate['shadeRadiusMeters'] : 0.09;
  let shadeH = typeof candidate['shadeHeightMeters'] === 'number' ? candidate['shadeHeightMeters'] : 0.15;
  let reach = typeof candidate['armReachMeters'] === 'number' ? candidate['armReachMeters'] : 0.22;

  if (baseShape === 'clamp' && (lampStyle === 'classic-shade' || lampStyle === 'mushroom-dome')) {
    if (!lockedSet.has('baseShape')) {
      baseShape = 'round';
      candidate['baseShape'] = baseShape;
    } else if (!lockedSet.has('lampStyle')) {
      lampStyle = 'articulated-architect';
      candidate['lampStyle'] = lampStyle;
    }
  }

  if (shadeH > height * 0.55) {
    if (!lockedSet.has('shadeHeightMeters')) {
      shadeH = Math.max(0.07, Math.floor(height * 0.52 * 100) / 100);
      candidate['shadeHeightMeters'] = shadeH;
    } else if (!lockedSet.has('heightMeters')) {
      height = Math.min(0.78, Math.ceil((shadeH / 0.53) * 100) / 100);
      candidate['heightMeters'] = height;
    }
  }

  if (shadeR > height * 0.48) {
    if (!lockedSet.has('shadeRadiusMeters')) {
      shadeR = Math.max(0.05, Math.floor(height * 0.45 * 200) / 200);
      candidate['shadeRadiusMeters'] = shadeR;
    } else if (!lockedSet.has('heightMeters')) {
      height = Math.min(0.78, Math.ceil((shadeR / 0.46) * 100) / 100);
      candidate['heightMeters'] = height;
    }
  }

  if (lampStyle === 'articulated-architect' || lampStyle === 'gooseneck' || lampStyle === 'linear-bar') {
    if (reach > height * 0.85) {
      if (!lockedSet.has('armReachMeters')) {
        reach = Math.max(0.08, Math.floor(height * 0.8 * 100) / 100);
        candidate['armReachMeters'] = reach;
      } else if (!lockedSet.has('heightMeters')) {
        height = Math.min(0.78, Math.ceil((reach / 0.82) * 100) / 100);
        candidate['heightMeters'] = height;
      }
    }
    if (baseShape !== 'clamp' && baseR < reach * 0.24) {
      if (!lockedSet.has('baseRadiusMeters')) {
        baseR = Math.min(0.16, Math.ceil(reach * 0.26 * 200) / 200);
        candidate['baseRadiusMeters'] = baseR;
      } else if (!lockedSet.has('armReachMeters')) {
        reach = Math.max(0.0, Math.floor((baseR / 0.25) * 100) / 100);
        candidate['armReachMeters'] = reach;
      }
    }
  } else if (lampStyle === 'banker' && baseShape !== 'clamp') {
    const minBankerBaseR = Math.max(0.075, reach * 0.24);
    if (baseR < minBankerBaseR) {
      if (!lockedSet.has('baseRadiusMeters')) {
        baseR = Math.min(0.16, Math.ceil(minBankerBaseR * 200) / 200);
        candidate['baseRadiusMeters'] = baseR;
      } else if (!lockedSet.has('armReachMeters')) {
        reach = Math.max(0.0, Math.floor((baseR / 0.25) * 100) / 100);
        candidate['armReachMeters'] = reach;
      }
    }
  }

  const minFootprintBaseR =
    baseShape === 'clamp'
      ? 0.065
      : lampStyle === 'classic-shade' || lampStyle === 'mushroom-dome'
        ? 0.075
        : 0.055;
  if (baseR < minFootprintBaseR && !lockedSet.has('baseRadiusMeters')) {
    baseR = minFootprintBaseR;
    candidate['baseRadiusMeters'] = baseR;
  }
}

export function repairStoveCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let cooktopType =
    candidate['cooktopType'] === 'electric-coil' ||
    candidate['cooktopType'] === 'induction' ||
    candidate['cooktopType'] === 'hybrid'
      ? candidate['cooktopType']
      : 'gas';
  let burnerCount = typeof candidate['burnerCount'] === 'number' ? Math.round(candidate['burnerCount']) : 4;
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.76;

  if (cooktopType === 'hybrid') {
    if (burnerCount % 2 !== 0 && !lockedSet.has('burnerCount')) {
      burnerCount = 4;
      candidate['burnerCount'] = burnerCount;
    }
    if (width < 0.78) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.8;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('cooktopType')) {
        cooktopType = 'gas';
        candidate['cooktopType'] = cooktopType;
      }
    }
    if (burnerCount % 2 !== 0 && !lockedSet.has('cooktopType')) {
      cooktopType = 'gas';
      candidate['cooktopType'] = cooktopType;
    }
  }

  if (burnerCount === 6 && width < 0.72) {
    if (!lockedSet.has('widthMeters')) {
      width = 0.76;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('burnerCount')) {
      burnerCount = cooktopType === 'hybrid' ? 4 : width >= 0.66 ? 5 : 4;
      candidate['burnerCount'] = burnerCount;
    }
  }

  if (burnerCount === 5 && width < 0.66) {
    if (!lockedSet.has('widthMeters')) {
      width = 0.68;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('burnerCount')) {
      burnerCount = 4;
      candidate['burnerCount'] = burnerCount;
    }
  }
}

export function repairFloorLampCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const lampStyle =
    candidate['lampStyle'] === 'column' ||
    candidate['lampStyle'] === 'tripod' ||
    candidate['lampStyle'] === 'torchiere' ||
    candidate['lampStyle'] === 'pharmacy' ||
    candidate['lampStyle'] === 'tree-multi'
      ? candidate['lampStyle']
      : 'arc';
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.78;
  let baseR = typeof candidate['baseRadiusMeters'] === 'number' ? candidate['baseRadiusMeters'] : 0.19;
  let shadeR = typeof candidate['shadeRadiusMeters'] === 'number' ? candidate['shadeRadiusMeters'] : 0.18;
  let shadeH = typeof candidate['shadeHeightMeters'] === 'number' ? candidate['shadeHeightMeters'] : 0.22;
  let arcReach = typeof candidate['arcReachMeters'] === 'number' ? candidate['arcReachMeters'] : 0.62;

  if (lampStyle === 'torchiere' && !lockedSet.has('shadeShape')) {
    candidate['shadeShape'] = 'uplight-bowl';
  }

  if (shadeH > height * 0.3) {
    if (!lockedSet.has('shadeHeightMeters')) {
      shadeH = Math.max(0.12, Math.floor(height * 0.28 * 50) / 50);
      candidate['shadeHeightMeters'] = shadeH;
    } else if (!lockedSet.has('heightMeters')) {
      height = Math.min(2.25, Math.ceil((shadeH / 0.29) * 50) / 50);
      candidate['heightMeters'] = height;
    }
  }

  if (shadeR > height * 0.25) {
    if (!lockedSet.has('shadeRadiusMeters')) {
      shadeR = Math.max(0.1, Math.floor(height * 0.23 * 100) / 100);
      candidate['shadeRadiusMeters'] = shadeR;
    } else if (!lockedSet.has('heightMeters')) {
      height = Math.min(2.25, Math.ceil((shadeR / 0.24) * 50) / 50);
      candidate['heightMeters'] = height;
    }
  }

  if (lampStyle === 'tree-multi' && shadeR > 0.22 && !lockedSet.has('shadeRadiusMeters')) {
    shadeR = 0.16;
    candidate['shadeRadiusMeters'] = shadeR;
  }

  if (lampStyle === 'arc' || lampStyle === 'pharmacy') {
    if (lampStyle === 'arc' && arcReach > height * 0.65) {
      if (!lockedSet.has('arcReachMeters')) {
        arcReach = Math.max(0.25, Math.floor(height * 0.62 * 50) / 50);
        candidate['arcReachMeters'] = arcReach;
      } else if (!lockedSet.has('heightMeters')) {
        height = Math.min(2.25, Math.ceil((arcReach / 0.63) * 50) / 50);
        candidate['heightMeters'] = height;
      }
    }
    if (lampStyle === 'pharmacy' && arcReach > 0.62 && !lockedSet.has('arcReachMeters')) {
      arcReach = 0.56;
      candidate['arcReachMeters'] = arcReach;
    }
    if (baseR < arcReach * 0.24) {
      if (!lockedSet.has('baseRadiusMeters')) {
        baseR = Math.min(0.34, Math.ceil(arcReach * 0.26 * 100) / 100);
        candidate['baseRadiusMeters'] = baseR;
      } else if (!lockedSet.has('arcReachMeters')) {
        arcReach = Math.max(0.25, Math.floor((baseR / 0.25) * 50) / 50);
        candidate['arcReachMeters'] = arcReach;
      }
    }
  }
}

export function repairTelevisionCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let tvType: TelevisionType =
    candidate['tvType'] === 'crt-box' ||
    candidate['tvType'] === 'vintage-console' ||
    candidate['tvType'] === 'retro-space'
      ? candidate['tvType']
      : 'flat-led';
  let isCrt = isCrtTelevisionType(tvType);
  const diag = typeof candidate['diagonalInches'] === 'number' ? Math.round(candidate['diagonalInches']) : 50;
  const depth = typeof candidate['bodyDepthMeters'] === 'number' ? candidate['bodyDepthMeters'] : 0.05;

  if (isCrt && (candidate['mountStyle'] === 'wall-mount' || candidate['mountStyle'] === 'tripod-easel')) {
    if (!lockedSet.has('mountStyle')) {
      candidate['mountStyle'] = tvType === 'vintage-console' ? 'console-legs' : 'pedestal';
    } else if (!lockedSet.has('tvType')) {
      tvType = 'flat-led';
      candidate['tvType'] = tvType;
      isCrt = false;
    }
  }

  if (isCrt) {
    if (diag > TELEVISION_MAX_CRT_DIAGONAL_INCHES && !lockedSet.has('diagonalInches')) {
      candidate['diagonalInches'] = Math.max(19, Math.min(TELEVISION_MAX_CRT_DIAGONAL_INCHES, diag));
    }
    if (depth < TELEVISION_MIN_CRT_DEPTH_METERS && !lockedSet.has('bodyDepthMeters')) {
      candidate['bodyDepthMeters'] = 0.34;
    }
    if (!lockedSet.has('hasSoundbar')) {
      candidate['hasSoundbar'] = false;
    }
    if (!lockedSet.has('hasBiasLight')) {
      candidate['hasBiasLight'] = false;
    }
  } else {
    if (diag < TELEVISION_MIN_FLAT_DIAGONAL_INCHES && !lockedSet.has('diagonalInches')) {
      candidate['diagonalInches'] = Math.max(TELEVISION_MIN_FLAT_DIAGONAL_INCHES, Math.min(75, diag));
    }
    if (depth > TELEVISION_MAX_FLAT_DEPTH_METERS && !lockedSet.has('bodyDepthMeters')) {
      candidate['bodyDepthMeters'] = 0.05;
    }
    if (!lockedSet.has('hasAntenna')) {
      candidate['hasAntenna'] = false;
    }
  }
}

export function repairLaptopCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let laptopType: LaptopType =
    candidate['laptopType'] === 'gaming' ||
    candidate['laptopType'] === 'retro-chunky' ||
    candidate['laptopType'] === 'rugged-field' ||
    candidate['laptopType'] === 'convertible-2in1'
      ? candidate['laptopType']
      : 'ultrabook';
  let diag = typeof candidate['diagonalInches'] === 'number' ? Math.round(candidate['diagonalInches']) : 15;
  let thickness =
    typeof candidate['baseThicknessMeters'] === 'number' ? candidate['baseThicknessMeters'] : 0.016;
  const lidAngle =
    typeof candidate['lidAngleDegrees'] === 'number' ? Math.round(candidate['lidAngleDegrees']) : 108;

  if (laptopType !== 'convertible-2in1' && lidAngle > LAPTOP_MAX_CLAMSHELL_ANGLE_DEGREES) {
    if (!lockedSet.has('lidAngleDegrees')) {
      candidate['lidAngleDegrees'] = 115;
    } else if (!lockedSet.has('laptopType')) {
      laptopType = 'convertible-2in1';
      candidate['laptopType'] = laptopType;
    }
  }

  if (laptopType === 'retro-chunky' && candidate['hasStylus'] === true) {
    if (!lockedSet.has('hasStylus')) {
      candidate['hasStylus'] = false;
    } else if (!lockedSet.has('laptopType')) {
      laptopType = 'convertible-2in1';
      candidate['laptopType'] = laptopType;
    }
  }

  if (laptopType === 'retro-chunky' && candidate['hasKeyboardBacklight'] === true) {
    if (!lockedSet.has('hasKeyboardBacklight')) {
      candidate['hasKeyboardBacklight'] = false;
    } else if (!lockedSet.has('laptopType')) {
      laptopType = thickness >= LAPTOP_MIN_RUGGED_THICKNESS_METERS ? 'rugged-field' : 'ultrabook';
      candidate['laptopType'] = laptopType;
    }
  }

  if (laptopType === 'retro-chunky' && !lockedSet.has('hasPrivacyShutter')) {
    candidate['hasPrivacyShutter'] = false;
  }

  if (laptopType === 'gaming' && diag < LAPTOP_MIN_GAMING_DIAGONAL_INCHES) {
    if (!lockedSet.has('diagonalInches')) {
      diag = LAPTOP_MIN_GAMING_DIAGONAL_INCHES;
      candidate['diagonalInches'] = diag;
    } else if (!lockedSet.has('laptopType')) {
      laptopType = 'ultrabook';
      candidate['laptopType'] = laptopType;
    }
  }

  if (
    (laptopType === 'ultrabook' || laptopType === 'convertible-2in1') &&
    thickness > LAPTOP_MAX_ULTRABOOK_THICKNESS_METERS
  ) {
    if (!lockedSet.has('baseThicknessMeters')) {
      thickness = 0.016;
      candidate['baseThicknessMeters'] = thickness;
    } else if (!lockedSet.has('laptopType')) {
      laptopType = thickness >= LAPTOP_MIN_RETRO_THICKNESS_METERS ? 'rugged-field' : 'gaming';
      candidate['laptopType'] = laptopType;
    }
  }

  if (laptopType === 'retro-chunky' && thickness < LAPTOP_MIN_RETRO_THICKNESS_METERS) {
    if (!lockedSet.has('baseThicknessMeters')) {
      thickness = 0.032;
      candidate['baseThicknessMeters'] = thickness;
    } else if (!lockedSet.has('laptopType')) {
      laptopType = thickness <= LAPTOP_MAX_ULTRABOOK_THICKNESS_METERS ? 'ultrabook' : 'gaming';
      candidate['laptopType'] = laptopType;
    }
  }

  if (laptopType === 'rugged-field' && thickness < LAPTOP_MIN_RUGGED_THICKNESS_METERS) {
    if (!lockedSet.has('baseThicknessMeters')) {
      thickness = 0.032;
      candidate['baseThicknessMeters'] = thickness;
    } else if (!lockedSet.has('laptopType')) {
      laptopType = thickness <= LAPTOP_MAX_ULTRABOOK_THICKNESS_METERS ? 'ultrabook' : 'gaming';
      candidate['laptopType'] = laptopType;
    }
  }

  if (candidate['keyboardLayout'] === 'full-numpad' && diag < LAPTOP_MIN_NUMPAD_DIAGONAL_INCHES) {
    if (!lockedSet.has('keyboardLayout')) {
      candidate['keyboardLayout'] = 'compact';
    } else if (!lockedSet.has('diagonalInches')) {
      candidate['diagonalInches'] = LAPTOP_MIN_NUMPAD_DIAGONAL_INCHES;
    }
  }
}

export function repairDesktopComputerCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let caseFormat: DesktopCaseFormat =
    candidate['caseFormat'] === 'mini-itx' ||
    candidate['caseFormat'] === 'retro-horizontal' ||
    candidate['caseFormat'] === 'panoramic-cube' ||
    candidate['caseFormat'] === 'workstation-pro'
      ? candidate['caseFormat']
      : 'mid-tower';

  if (caseFormat === 'retro-horizontal' && candidate['hasVerticalGpu'] === true) {
    if (!lockedSet.has('hasVerticalGpu')) {
      candidate['hasVerticalGpu'] = false;
    } else if (!lockedSet.has('caseFormat')) {
      caseFormat = 'mid-tower';
      candidate['caseFormat'] = caseFormat;
    }
  }

  if (caseFormat === 'retro-horizontal') {
    if (!lockedSet.has('hasGlassPanel')) {
      candidate['hasGlassPanel'] = false;
    }
    if (!lockedSet.has('coolingSystem')) {
      candidate['coolingSystem'] = 'air-tower';
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.44;
    if (!lockedSet.has('widthMeters') && curW < 0.36) {
      candidate['widthMeters'] = 0.44;
    }
    const curH = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.15;
    if (!lockedSet.has('heightMeters') && curH > DESKTOP_MAX_RETRO_HEIGHT_METERS) {
      candidate['heightMeters'] = 0.16;
    }
    const curFans = typeof candidate['fanCount'] === 'number' ? candidate['fanCount'] : 0;
    if (!lockedSet.has('fanCount') && curFans > 1) {
      candidate['fanCount'] = 0;
    }
  } else if (caseFormat === 'mini-itx') {
    const curH = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.3;
    if (!lockedSet.has('heightMeters') && curH > DESKTOP_MAX_ITX_HEIGHT_METERS) {
      candidate['heightMeters'] = 0.3;
    }
    const curD = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.34;
    if (!lockedSet.has('depthMeters') && curD > DESKTOP_MAX_ITX_DEPTH_METERS) {
      candidate['depthMeters'] = 0.34;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.19;
    if (!lockedSet.has('widthMeters') && curW > 0.28) {
      candidate['widthMeters'] = 0.21;
    }
    const curFans = typeof candidate['fanCount'] === 'number' ? candidate['fanCount'] : 2;
    if (!lockedSet.has('fanCount') && curFans > DESKTOP_MAX_ITX_FANS) {
      candidate['fanCount'] = DESKTOP_MAX_ITX_FANS;
    }
  } else if (caseFormat === 'panoramic-cube') {
    if (!lockedSet.has('hasGlassPanel')) {
      candidate['hasGlassPanel'] = true;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.28;
    if (!lockedSet.has('widthMeters') && curW < DESKTOP_MIN_PANORAMIC_WIDTH_METERS) {
      candidate['widthMeters'] = 0.29;
    }
    const curH = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.44;
    if (!lockedSet.has('heightMeters') && curH < DESKTOP_MIN_PANORAMIC_HEIGHT_METERS) {
      candidate['heightMeters'] = 0.42;
    }
  } else if (caseFormat === 'workstation-pro') {
    const curH = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.5;
    if (!lockedSet.has('heightMeters') && curH < DESKTOP_MIN_WORKSTATION_HEIGHT_METERS) {
      candidate['heightMeters'] = 0.48;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.22;
    if (!lockedSet.has('widthMeters') && curW > DESKTOP_MAX_WORKSTATION_WIDTH_METERS) {
      candidate['widthMeters'] = 0.22;
    }
  } else {
    const curH = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.47;
    if (!lockedSet.has('heightMeters') && curH < DESKTOP_MIN_TOWER_HEIGHT_METERS) {
      candidate['heightMeters'] = 0.46;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.22;
    if (!lockedSet.has('widthMeters') && curW > DESKTOP_MAX_TOWER_WIDTH_METERS) {
      candidate['widthMeters'] = 0.23;
    }
  }

  if (candidate['hasVerticalGpu'] === true) {
    if (caseFormat !== 'retro-horizontal' && candidate['hasGlassPanel'] === false) {
      if (!lockedSet.has('hasGlassPanel')) {
        candidate['hasGlassPanel'] = true;
      } else if (!lockedSet.has('hasVerticalGpu')) {
        candidate['hasVerticalGpu'] = false;
      }
    }
    const finalW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.22;
    if (caseFormat === 'mini-itx' && finalW < 0.21) {
      if (!lockedSet.has('widthMeters')) {
        candidate['widthMeters'] = 0.21;
      } else if (!lockedSet.has('hasVerticalGpu')) {
        candidate['hasVerticalGpu'] = false;
      }
    }
  }
}

export function repairRadioCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let radioStyle: RadioStyle =
    candidate['radioStyle'] === 'transistor-portable' ||
    candidate['radioStyle'] === 'boombox' ||
    candidate['radioStyle'] === 'midcentury-tabletop' ||
    candidate['radioStyle'] === 'shortwave-receiver'
      ? candidate['radioStyle']
      : 'vintage-cathedral';

  if (radioStyle === 'vintage-cathedral' && candidate['hasEqualizer'] === true) {
    if (!lockedSet.has('hasEqualizer')) {
      candidate['hasEqualizer'] = false;
    } else if (!lockedSet.has('radioStyle')) {
      radioStyle = candidate['speakerCount'] === 2 ? 'boombox' : 'shortwave-receiver';
      candidate['radioStyle'] = radioStyle;
    }
  }

  if (radioStyle === 'boombox') {
    if (!lockedSet.has('speakerCount')) {
      candidate['speakerCount'] = 2;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.54;
    if (!lockedSet.has('widthMeters') && curW < RADIO_MIN_BOOMBOX_WIDTH_METERS) {
      candidate['widthMeters'] = 0.54;
    }
  } else if (radioStyle === 'vintage-cathedral') {
    if (!lockedSet.has('speakerCount')) {
      candidate['speakerCount'] = 1;
    }
    if (!lockedSet.has('hasHandle')) {
      candidate['hasHandle'] = false;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.34;
    if (!lockedSet.has('widthMeters') && curW > 0.46) {
      candidate['widthMeters'] = 0.36;
    }
  } else if (radioStyle === 'midcentury-tabletop') {
    if (!lockedSet.has('hasHandle')) {
      candidate['hasHandle'] = false;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.44;
    if (!lockedSet.has('widthMeters') && curW < RADIO_MIN_MIDCENTURY_WIDTH_METERS) {
      candidate['widthMeters'] = 0.44;
    }
  } else if (radioStyle === 'shortwave-receiver') {
    if (!lockedSet.has('speakerCount')) {
      candidate['speakerCount'] = 1;
    }
    if (!lockedSet.has('hasHandle')) {
      candidate['hasHandle'] = false;
    }
    const curD = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.2;
    if (!lockedSet.has('depthMeters') && curD < RADIO_MIN_SHORTWAVE_DEPTH_METERS) {
      candidate['depthMeters'] = 0.18;
    }
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.38;
    if (!lockedSet.has('widthMeters') && curW < 0.3) {
      candidate['widthMeters'] = 0.36;
    }
  } else {
    const curW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.26;
    if (!lockedSet.has('widthMeters') && curW > RADIO_MAX_PORTABLE_WIDTH_METERS) {
      candidate['widthMeters'] = 0.28;
    }
    const curD = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.1;
    if (!lockedSet.has('depthMeters') && curD > RADIO_MAX_PORTABLE_DEPTH_METERS) {
      candidate['depthMeters'] = 0.1;
    }
  }
}

export function repairKeyboardCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let layout: KeyboardLayout =
    candidate['keyboardLayout'] === 'full-size' ||
    candidate['keyboardLayout'] === 'compact-60' ||
    candidate['keyboardLayout'] === 'retro-ibm' ||
    candidate['keyboardLayout'] === 'ergo-split'
      ? candidate['keyboardLayout']
      : 'tkl';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.36;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.14;

  if (layout === 'full-size' || layout === 'retro-ibm') {
    if (width < KEYBOARD_MIN_FULLSIZE_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.45;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('keyboardLayout')) {
        layout = 'tkl';
        candidate['keyboardLayout'] = layout;
      }
    }
  } else if (layout === 'compact-60') {
    if (width > KEYBOARD_MAX_COMPACT_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.31;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('keyboardLayout')) {
        layout = 'tkl';
        candidate['keyboardLayout'] = layout;
      }
    }
    if (layout === 'compact-60' && depth > KEYBOARD_MAX_COMPACT_DEPTH_METERS) {
      if (!lockedSet.has('depthMeters')) {
        depth = 0.12;
        candidate['depthMeters'] = depth;
      } else if (!lockedSet.has('keyboardLayout')) {
        layout = 'tkl';
        candidate['keyboardLayout'] = layout;
      }
    }
  } else if (layout === 'ergo-split') {
    if (width < KEYBOARD_MIN_ERGO_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.4;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('keyboardLayout')) {
        layout = 'tkl';
        candidate['keyboardLayout'] = layout;
      }
    }
    if (layout === 'ergo-split' && depth < KEYBOARD_MIN_ERGO_DEPTH_METERS) {
      if (!lockedSet.has('depthMeters')) {
        depth = 0.16;
        candidate['depthMeters'] = depth;
      } else if (!lockedSet.has('keyboardLayout')) {
        layout = 'tkl';
        candidate['keyboardLayout'] = layout;
      }
    }
  }

  if (layout === 'retro-ibm' && candidate['hasRotaryEncoder'] === true) {
    if (!lockedSet.has('hasRotaryEncoder')) {
      candidate['hasRotaryEncoder'] = false;
    } else if (!lockedSet.has('keyboardLayout')) {
      layout = 'full-size';
      candidate['keyboardLayout'] = layout;
    }
  }
}

export function repairMouseCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let mouseStyle: MouseStyle =
    candidate['mouseStyle'] === 'gaming-sculpted' ||
    candidate['mouseStyle'] === 'ambidextrous' ||
    candidate['mouseStyle'] === 'retro-beige' ||
    candidate['mouseStyle'] === 'vertical-ergo'
      ? candidate['mouseStyle']
      : 'ergonomic';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.068;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.04;
  let length = typeof candidate['lengthMeters'] === 'number' ? candidate['lengthMeters'] : 0.118;

  if (mouseStyle === 'vertical-ergo') {
    if (height < MOUSE_MIN_VERTICAL_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.072;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('mouseStyle')) {
        mouseStyle = 'ergonomic';
        candidate['mouseStyle'] = mouseStyle;
      }
    }
  } else if (height > MOUSE_MAX_HORIZONTAL_HEIGHT_METERS) {
    if (!lockedSet.has('heightMeters')) {
      height = 0.042;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('mouseStyle')) {
      mouseStyle = 'vertical-ergo';
      candidate['mouseStyle'] = mouseStyle;
    }
  }

  if (length < width * MOUSE_MIN_LENGTH_TO_WIDTH_RATIO) {
    if (!lockedSet.has('lengthMeters')) {
      length = Math.min(0.145, Math.ceil(width * 1.25 * 500) / 500);
      candidate['lengthMeters'] = length;
    }
    if (length < width * MOUSE_MIN_LENGTH_TO_WIDTH_RATIO && !lockedSet.has('widthMeters')) {
      width = Math.max(0.054, Math.floor((length / 1.2) * 500) / 500);
      candidate['widthMeters'] = width;
    }
  }

  if (mouseStyle === 'retro-beige') {
    if (!lockedSet.has('hasSideButtons')) {
      candidate['hasSideButtons'] = false;
    }
    if (!lockedSet.has('isLit')) {
      candidate['isLit'] = false;
    }
    if (!lockedSet.has('hasHoneycombShell')) {
      candidate['hasHoneycombShell'] = false;
    }
    if (!lockedSet.has('hasChargingDock')) {
      candidate['hasChargingDock'] = false;
    }
  }

  if (candidate['hasChargingDock'] === true && candidate['connectionMode'] === 'wired') {
    if (!lockedSet.has('hasChargingDock')) {
      candidate['hasChargingDock'] = false;
    } else if (!lockedSet.has('connectionMode')) {
      candidate['connectionMode'] = 'wireless';
    }
  }
}

export function repairSpeakerCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let speakerStyle: SpeakerStyle =
    candidate['speakerStyle'] === 'bookshelf' ||
    candidate['speakerStyle'] === 'floorstanding-tower' ||
    candidate['speakerStyle'] === 'portable-cylinder' ||
    candidate['speakerStyle'] === 'vintage-hi-fi'
      ? candidate['speakerStyle']
      : 'studio-monitor';
  let driverConfig: SpeakerDriverConfig =
    candidate['driverConfig'] === 'full-range' || candidate['driverConfig'] === '3-way'
      ? candidate['driverConfig']
      : '2-way';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.21;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.34;

  if (speakerStyle === 'portable-cylinder') {
    if (driverConfig !== 'full-range') {
      if (!lockedSet.has('driverConfig')) {
        driverConfig = 'full-range';
        candidate['driverConfig'] = driverConfig;
      } else if (!lockedSet.has('speakerStyle')) {
        speakerStyle = 'bookshelf';
        candidate['speakerStyle'] = speakerStyle;
      }
    }
    if (speakerStyle === 'portable-cylinder' && width > SPEAKER_MAX_PORTABLE_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.14;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('speakerStyle')) {
        speakerStyle = 'vintage-hi-fi';
        candidate['speakerStyle'] = speakerStyle;
      }
    }
  }

  if (speakerStyle === 'floorstanding-tower') {
    if (driverConfig === 'full-range') {
      if (!lockedSet.has('driverConfig')) {
        driverConfig = '3-way';
        candidate['driverConfig'] = driverConfig;
      } else if (!lockedSet.has('speakerStyle')) {
        speakerStyle = 'bookshelf';
        candidate['speakerStyle'] = speakerStyle;
      }
    }
    if (speakerStyle === 'floorstanding-tower' && height < SPEAKER_MIN_TOWER_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.94;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('speakerStyle')) {
        speakerStyle = 'studio-monitor';
        candidate['speakerStyle'] = speakerStyle;
      }
    }
  }

  if (
    (speakerStyle === 'studio-monitor' ||
      speakerStyle === 'bookshelf' ||
      speakerStyle === 'portable-cylinder') &&
    height > SPEAKER_MAX_COMPACT_HEIGHT_METERS
  ) {
    if (!lockedSet.has('heightMeters')) {
      height = speakerStyle === 'portable-cylinder' ? 0.24 : 0.36;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('speakerStyle')) {
      speakerStyle = driverConfig === 'full-range' ? 'vintage-hi-fi' : 'floorstanding-tower';
      candidate['speakerStyle'] = speakerStyle;
    }
  }

  if (driverConfig === '3-way' && height < SPEAKER_MIN_THREE_WAY_HEIGHT_METERS) {
    if (!lockedSet.has('heightMeters')) {
      height = 0.44;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('driverConfig')) {
      driverConfig = '2-way';
      candidate['driverConfig'] = driverConfig;
    }
  }

  const waveguideStyle: SpeakerWaveguideStyle =
    candidate['waveguideStyle'] === 'elliptical-waveguide' ||
    candidate['waveguideStyle'] === 'vintage-horn'
      ? candidate['waveguideStyle']
      : 'flush';

  if (
    (driverConfig === 'full-range' || speakerStyle === 'portable-cylinder') &&
    waveguideStyle !== 'flush'
  ) {
    if (!lockedSet.has('waveguideStyle')) {
      candidate['waveguideStyle'] = 'flush';
    } else if (speakerStyle !== 'portable-cylinder' && !lockedSet.has('driverConfig')) {
      driverConfig = '2-way';
      candidate['driverConfig'] = driverConfig;
    } else if (!lockedSet.has('speakerStyle') && !lockedSet.has('driverConfig')) {
      speakerStyle = height >= SPEAKER_MIN_TOWER_HEIGHT_METERS ? 'floorstanding-tower' : 'bookshelf';
      candidate['speakerStyle'] = speakerStyle;
      driverConfig = '2-way';
      candidate['driverConfig'] = driverConfig;
    }
  }
}

export function repairSmartphoneCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let phoneStyle: SmartphoneStyle =
    candidate['phoneStyle'] === 'feature-phone' ||
    candidate['phoneStyle'] === 'flip-foldable' ||
    candidate['phoneStyle'] === 'rugged-armor' ||
    candidate['phoneStyle'] === 'slider-retro'
      ? candidate['phoneStyle']
      : 'modern-slab';
  let standStyle: SmartphoneStandStyle =
    candidate['standStyle'] === 'kickstand' || candidate['standStyle'] === 'flat'
      ? candidate['standStyle']
      : 'charging-dock';
  let screenInches = typeof candidate['screenInches'] === 'number' ? candidate['screenInches'] : 6.4;
  let thickness = typeof candidate['thicknessMeters'] === 'number' ? candidate['thicknessMeters'] : 0.009;
  let camLayout: SmartphoneCameraLayout =
    candidate['cameraLayout'] === 'single-lens' ||
    candidate['cameraLayout'] === 'dual-vertical' ||
    candidate['cameraLayout'] === 'visor-bar' ||
    candidate['cameraLayout'] === 'circular-island'
      ? candidate['cameraLayout']
      : 'triple-matrix';

  if (phoneStyle === 'flip-foldable' && standStyle === 'charging-dock') {
    if (!lockedSet.has('standStyle')) {
      standStyle = 'flat';
      candidate['standStyle'] = standStyle;
    } else if (!lockedSet.has('phoneStyle')) {
      phoneStyle = 'modern-slab';
      candidate['phoneStyle'] = phoneStyle;
    }
  }

  if (phoneStyle === 'modern-slab' && thickness > SMARTPHONE_MAX_SLIM_THICKNESS_METERS) {
    if (!lockedSet.has('thicknessMeters')) {
      thickness = 0.009;
      candidate['thicknessMeters'] = thickness;
    } else if (!lockedSet.has('phoneStyle')) {
      phoneStyle = 'rugged-armor';
      candidate['phoneStyle'] = phoneStyle;
    }
  }

  if (
    (phoneStyle === 'feature-phone' ||
      phoneStyle === 'rugged-armor' ||
      phoneStyle === 'slider-retro') &&
    thickness < SMARTPHONE_MIN_RETRO_THICKNESS_METERS
  ) {
    if (!lockedSet.has('thicknessMeters')) {
      thickness = 0.016;
      candidate['thicknessMeters'] = thickness;
    } else if (!lockedSet.has('phoneStyle')) {
      phoneStyle = 'modern-slab';
      candidate['phoneStyle'] = phoneStyle;
    }
  }

  if (phoneStyle === 'feature-phone') {
    if (camLayout !== 'single-lens' && camLayout !== 'dual-vertical') {
      if (!lockedSet.has('cameraLayout')) {
        camLayout = 'single-lens';
        candidate['cameraLayout'] = camLayout;
      } else if (!lockedSet.has('phoneStyle')) {
        phoneStyle = 'slider-retro';
        candidate['phoneStyle'] = phoneStyle;
      }
    }
    if (phoneStyle === 'feature-phone' && screenInches > SMARTPHONE_MAX_FEATURE_SCREEN_INCHES) {
      if (!lockedSet.has('screenInches')) {
        screenInches = 3.4;
        candidate['screenInches'] = screenInches;
      } else if (!lockedSet.has('phoneStyle')) {
        phoneStyle = 'slider-retro';
        candidate['phoneStyle'] = phoneStyle;
      }
    }
  }

  if (
    (phoneStyle === 'modern-slab' || phoneStyle === 'flip-foldable') &&
    screenInches < SMARTPHONE_MIN_SMART_SCREEN_INCHES
  ) {
    if (!lockedSet.has('screenInches')) {
      screenInches = 6.2;
      candidate['screenInches'] = screenInches;
    } else if (!lockedSet.has('phoneStyle')) {
      phoneStyle = 'slider-retro';
      candidate['phoneStyle'] = phoneStyle;
    }
  }

  if (
    candidate['hasStylus'] === true &&
    phoneStyle !== 'modern-slab' &&
    phoneStyle !== 'rugged-armor'
  ) {
    if (!lockedSet.has('hasStylus')) {
      candidate['hasStylus'] = false;
    } else if (!lockedSet.has('phoneStyle')) {
      phoneStyle = 'modern-slab';
      candidate['phoneStyle'] = phoneStyle;
    }
  }

  if (candidate['hasMagRing'] === true && phoneStyle !== 'modern-slab') {
    if (!lockedSet.has('hasMagRing')) {
      candidate['hasMagRing'] = false;
    } else if (!lockedSet.has('phoneStyle')) {
      phoneStyle = 'modern-slab';
      candidate['phoneStyle'] = phoneStyle;
    }
  }
}

export function repairTabletCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let tabletStyle: TabletStyle =
    candidate['tabletStyle'] === 'e-reader' ||
    candidate['tabletStyle'] === 'drawing-display' ||
    candidate['tabletStyle'] === 'rugged-field' ||
    candidate['tabletStyle'] === 'vintage-slate'
      ? candidate['tabletStyle']
      : 'pro-slim';
  let diagonal = typeof candidate['diagonalInches'] === 'number' ? candidate['diagonalInches'] : 11;
  let thickness = typeof candidate['thicknessMeters'] === 'number' ? candidate['thicknessMeters'] : 0.007;

  if ((tabletStyle === 'pro-slim' || tabletStyle === 'e-reader') && thickness > TABLET_MAX_SLIM_THICKNESS_METERS) {
    if (!lockedSet.has('thicknessMeters')) {
      thickness = 0.008;
      candidate['thicknessMeters'] = thickness;
    } else if (!lockedSet.has('tabletStyle')) {
      tabletStyle = 'vintage-slate';
      candidate['tabletStyle'] = tabletStyle;
    }
  }

  if ((tabletStyle === 'rugged-field' || tabletStyle === 'vintage-slate') && thickness < TABLET_MIN_HEAVY_THICKNESS_METERS) {
    if (!lockedSet.has('thicknessMeters')) {
      thickness = 0.017;
      candidate['thicknessMeters'] = thickness;
    } else if (!lockedSet.has('tabletStyle')) {
      tabletStyle = 'pro-slim';
      candidate['tabletStyle'] = tabletStyle;
    }
  }

  if (tabletStyle === 'e-reader' && diagonal > TABLET_MAX_EREADER_DIAGONAL_INCHES) {
    if (!lockedSet.has('diagonalInches')) {
      diagonal = 7;
      candidate['diagonalInches'] = diagonal;
    } else if (!lockedSet.has('tabletStyle')) {
      tabletStyle = 'pro-slim';
      candidate['tabletStyle'] = tabletStyle;
    }
  }

  if (tabletStyle === 'drawing-display' && diagonal < TABLET_MIN_DRAWING_DIAGONAL_INCHES) {
    if (!lockedSet.has('diagonalInches')) {
      diagonal = 12;
      candidate['diagonalInches'] = diagonal;
    } else if (!lockedSet.has('tabletStyle')) {
      tabletStyle = 'pro-slim';
      candidate['tabletStyle'] = tabletStyle;
    }
  }

  const orientation: TabletOrientation =
    candidate['orientation'] === 'portrait' ? 'portrait' : 'landscape';
  const standStyle: TabletStandStyle =
    candidate['standStyle'] === 'desk-cradle' ||
    candidate['standStyle'] === 'kickstand' ||
    candidate['standStyle'] === 'flat'
      ? candidate['standStyle']
      : 'folio-easel';

  if (
    candidate['hasKeyboardCover'] === true &&
    (orientation !== 'landscape' ||
      (standStyle !== 'folio-easel' && standStyle !== 'kickstand') ||
      tabletStyle === 'e-reader')
  ) {
    if (!lockedSet.has('hasKeyboardCover')) {
      candidate['hasKeyboardCover'] = false;
    } else {
      if (orientation !== 'landscape' && !lockedSet.has('orientation')) {
        candidate['orientation'] = 'landscape';
      }
      if (standStyle !== 'folio-easel' && standStyle !== 'kickstand' && !lockedSet.has('standStyle')) {
        candidate['standStyle'] = 'folio-easel';
      }
      if (tabletStyle === 'e-reader' && !lockedSet.has('tabletStyle')) {
        tabletStyle = 'pro-slim';
        candidate['tabletStyle'] = tabletStyle;
      }
    }
  }
}

export function repairRouterCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let routerStyle: RouterStyle =
    candidate['routerStyle'] === 'mesh-cylinder' ||
    candidate['routerStyle'] === 'gaming-spider' ||
    candidate['routerStyle'] === 'rackmount-1u' ||
    candidate['routerStyle'] === 'retro-modem'
      ? candidate['routerStyle']
      : 'consumer-desktop';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.24;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.16;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.044;
  let antennas =
    typeof candidate['antennaCount'] === 'number' ? Math.round(candidate['antennaCount']) : 4;

  if (routerStyle === 'mesh-cylinder') {
    if (antennas > 0) {
      if (!lockedSet.has('antennaCount')) {
        antennas = 0;
        candidate['antennaCount'] = 0;
      } else if (!lockedSet.has('routerStyle')) {
        routerStyle = 'consumer-desktop';
        candidate['routerStyle'] = routerStyle;
      }
    }
    if (routerStyle === 'mesh-cylinder' && height < ROUTER_MIN_MESH_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.2;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('routerStyle')) {
        routerStyle = 'consumer-desktop';
        candidate['routerStyle'] = routerStyle;
      }
    }
    if (
      routerStyle === 'mesh-cylinder' &&
      Math.abs(width - depth) > ROUTER_MAX_MESH_FOOTPRINT_DIFF_METERS
    ) {
      if (!lockedSet.has('widthMeters')) {
        width = Math.max(0.1, Math.min(0.28, depth));
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('depthMeters')) {
        depth = Math.max(0.1, Math.min(0.28, width));
        candidate['depthMeters'] = depth;
      }
    }
  }

  if (routerStyle === 'gaming-spider' && antennas < ROUTER_MIN_GAMING_ANTENNAS) {
    if (!lockedSet.has('antennaCount')) {
      antennas = 4;
      candidate['antennaCount'] = antennas;
    } else if (!lockedSet.has('routerStyle')) {
      routerStyle = 'consumer-desktop';
      candidate['routerStyle'] = routerStyle;
    }
  }

  if (routerStyle === 'rackmount-1u') {
    if (width < ROUTER_MIN_RACKMOUNT_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.44;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('routerStyle')) {
        routerStyle = 'consumer-desktop';
        candidate['routerStyle'] = routerStyle;
      }
    }
    if (routerStyle === 'rackmount-1u' && height > ROUTER_MAX_RACKMOUNT_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.044;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('routerStyle')) {
        routerStyle = 'consumer-desktop';
        candidate['routerStyle'] = routerStyle;
      }
    }
  }

  if (routerStyle !== 'mesh-cylinder' && antennas > 2 && width < antennas * 0.032) {
    if (!lockedSet.has('widthMeters')) {
      width = Math.min(0.48, Math.ceil(antennas * 0.035 * 100) / 100);
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('antennaCount')) {
      antennas = Math.max(0, Math.min(6, Math.floor(width / 0.035)));
      candidate['antennaCount'] = antennas;
    }
  }

  if (routerStyle === 'retro-modem' && candidate['hasDisplayScreen'] === true) {
    if (!lockedSet.has('hasDisplayScreen')) {
      candidate['hasDisplayScreen'] = false;
    } else if (!lockedSet.has('routerStyle')) {
      routerStyle = 'consumer-desktop';
      candidate['routerStyle'] = routerStyle;
    }
  }

  if (
    (routerStyle === 'mesh-cylinder' ||
      routerStyle === 'rackmount-1u' ||
      routerStyle === 'retro-modem') &&
    candidate['hasHeatSinkFins'] === true
  ) {
    if (!lockedSet.has('hasHeatSinkFins')) {
      candidate['hasHeatSinkFins'] = false;
    } else if (!lockedSet.has('routerStyle')) {
      routerStyle = 'consumer-desktop';
      candidate['routerStyle'] = routerStyle;
    }
  }
}

export function repairGameConsoleCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let consoleStyle: GameConsoleStyle =
    candidate['consoleStyle'] === 'slim-horizontal' ||
    candidate['consoleStyle'] === 'retro-cartridge' ||
    candidate['consoleStyle'] === 'retro-box' ||
    candidate['consoleStyle'] === 'handheld-docked'
      ? candidate['consoleStyle']
      : 'modern-tower';
  let orientation: GameConsoleOrientation =
    candidate['orientation'] === 'horizontal' ? 'horizontal' : 'vertical';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.11;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.26;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.36;

  if (
    consoleStyle === 'slim-horizontal' ||
    consoleStyle === 'retro-cartridge' ||
    consoleStyle === 'retro-box' ||
    consoleStyle === 'handheld-docked'
  ) {
    if (orientation === 'vertical') {
      if (!lockedSet.has('orientation')) {
        orientation = 'horizontal';
        candidate['orientation'] = orientation;
      } else if (!lockedSet.has('consoleStyle')) {
        consoleStyle = 'modern-tower';
        candidate['consoleStyle'] = consoleStyle;
      }
    }
  }

  if (consoleStyle === 'modern-tower' && orientation === 'vertical') {
    if (height < CONSOLE_MIN_TOWER_VERTICAL_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.34;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('orientation')) {
        orientation = 'horizontal';
        candidate['orientation'] = orientation;
      }
    }
    if (orientation === 'vertical' && width > CONSOLE_MAX_TOWER_VERTICAL_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.12;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('orientation')) {
        orientation = 'horizontal';
        candidate['orientation'] = orientation;
      }
    }
  }

  const isHorizontalDeck =
    consoleStyle === 'retro-cartridge' ||
    consoleStyle === 'retro-box' ||
    consoleStyle === 'slim-horizontal' ||
    (consoleStyle === 'modern-tower' && orientation === 'horizontal');

  if (isHorizontalDeck && consoleStyle !== 'handheld-docked') {
    if (height > CONSOLE_MAX_HORIZONTAL_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.08;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('consoleStyle')) {
        consoleStyle = 'modern-tower';
        orientation = 'vertical';
        candidate['consoleStyle'] = consoleStyle;
        candidate['orientation'] = orientation;
      }
    }
    if (width < CONSOLE_MIN_HORIZONTAL_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.28;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('consoleStyle')) {
        consoleStyle = 'modern-tower';
        orientation = 'vertical';
        candidate['consoleStyle'] = consoleStyle;
        candidate['orientation'] = orientation;
      }
    }
  }

  if (consoleStyle === 'handheld-docked') {
    if (
      height < CONSOLE_HANDHELD_MIN_HEIGHT_METERS ||
      height > CONSOLE_HANDHELD_MAX_HEIGHT_METERS
    ) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.132;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('consoleStyle')) {
        consoleStyle = 'slim-horizontal';
        candidate['consoleStyle'] = consoleStyle;
      }
    }
    if (consoleStyle === 'handheld-docked' && width < CONSOLE_HANDHELD_MIN_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.25;
        candidate['widthMeters'] = width;
      }
    }
    if (consoleStyle === 'handheld-docked' && depth > CONSOLE_HANDHELD_MAX_DEPTH_METERS) {
      if (!lockedSet.has('depthMeters')) {
        depth = 0.08;
        candidate['depthMeters'] = depth;
      }
    }
  }

  if (
    candidate['isDigitalEdition'] === true &&
    consoleStyle !== 'modern-tower' &&
    consoleStyle !== 'slim-horizontal'
  ) {
    if (!lockedSet.has('isDigitalEdition')) {
      candidate['isDigitalEdition'] = false;
    } else if (!lockedSet.has('consoleStyle')) {
      consoleStyle = 'slim-horizontal';
      candidate['consoleStyle'] = consoleStyle;
    }
  }
}

export function repairRemoteControlCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let remoteStyle: RemoteControlStyle =
    candidate['remoteStyle'] === 'tv-standard' ||
    candidate['remoteStyle'] === 'universal-pro' ||
    candidate['remoteStyle'] === 'ac-climate' ||
    candidate['remoteStyle'] === 'retro-clicker'
      ? candidate['remoteStyle']
      : 'streaming-minimal';
  let length = typeof candidate['lengthMeters'] === 'number' ? candidate['lengthMeters'] : 0.15;
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.042;
  let rows = typeof candidate['buttonRows'] === 'number' ? Math.round(candidate['buttonRows']) : 2;
  let hasScreen = candidate['hasScreen'] === true;
  let hasSolarStrip = candidate['hasSolarStrip'] === true;

  if (remoteStyle === 'streaming-minimal' && rows > REMOTE_MAX_STREAMING_ROWS) {
    if (!lockedSet.has('buttonRows')) {
      rows = 2;
      candidate['buttonRows'] = rows;
    } else if (!lockedSet.has('remoteStyle')) {
      remoteStyle = 'tv-standard';
      candidate['remoteStyle'] = remoteStyle;
    }
  }

  if (remoteStyle === 'ac-climate' && !hasScreen) {
    if (!lockedSet.has('hasScreen')) {
      hasScreen = true;
      candidate['hasScreen'] = true;
    } else if (!lockedSet.has('remoteStyle')) {
      remoteStyle = 'tv-standard';
      candidate['remoteStyle'] = remoteStyle;
    }
  }

  if (remoteStyle === 'retro-clicker') {
    if (hasScreen) {
      if (!lockedSet.has('hasScreen')) {
        hasScreen = false;
        candidate['hasScreen'] = false;
      } else if (!lockedSet.has('remoteStyle')) {
        remoteStyle = 'universal-pro';
        candidate['remoteStyle'] = remoteStyle;
      }
    }
    if (remoteStyle === 'retro-clicker' && hasSolarStrip) {
      if (!lockedSet.has('hasSolarStrip')) {
        hasSolarStrip = false;
        candidate['hasSolarStrip'] = false;
      } else if (!lockedSet.has('remoteStyle')) {
        remoteStyle = 'tv-standard';
        candidate['remoteStyle'] = remoteStyle;
      }
    }
    if (remoteStyle === 'retro-clicker' && rows > REMOTE_MAX_RETRO_ROWS) {
      if (!lockedSet.has('buttonRows')) {
        rows = 1;
        candidate['buttonRows'] = rows;
      } else if (!lockedSet.has('remoteStyle')) {
        remoteStyle = 'tv-standard';
        candidate['remoteStyle'] = remoteStyle;
      }
    }
  }

  if (
    candidate['hasShuttleWheel'] === true &&
    (remoteStyle === 'retro-clicker' || remoteStyle === 'ac-climate')
  ) {
    if (!lockedSet.has('hasShuttleWheel')) {
      candidate['hasShuttleWheel'] = false;
    } else if (!lockedSet.has('remoteStyle')) {
      remoteStyle = 'universal-pro';
      candidate['remoteStyle'] = remoteStyle;
    }
  }

  const minLength = Math.max(
    width * REMOTE_MIN_LENGTH_TO_WIDTH_RATIO,
    0.075 + (hasScreen ? 0.036 : 0) + (hasSolarStrip ? 0.016 : 0) + rows * 0.013,
  );
  if (length < minLength) {
    if (!lockedSet.has('lengthMeters')) {
      length = Math.min(0.24, Math.ceil(minLength * 200) / 200);
      candidate['lengthMeters'] = length;
    }
    if (length < minLength && !lockedSet.has('buttonRows')) {
      rows = Math.max(
        1,
        Math.floor(
          (length - 0.075 - (hasScreen ? 0.036 : 0) - (hasSolarStrip ? 0.016 : 0)) / 0.013,
        ),
      );
      candidate['buttonRows'] = rows;
    }
    if (length < minLength && hasSolarStrip && !lockedSet.has('hasSolarStrip')) {
      hasSolarStrip = false;
      candidate['hasSolarStrip'] = false;
    }
    if (length < width * REMOTE_MIN_LENGTH_TO_WIDTH_RATIO && !lockedSet.has('widthMeters')) {
      width = Math.max(0.036, Math.floor((length / REMOTE_MIN_LENGTH_TO_WIDTH_RATIO) * 500) / 500);
      candidate['widthMeters'] = width;
    }
  }
}

export function repairMicrowaveCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let microwaveStyle: MicrowaveStyle =
    candidate['microwaveStyle'] === 'push-button-latch' ||
    candidate['microwaveStyle'] === 'retro-dial' ||
    candidate['microwaveStyle'] === 'built-in-trim' ||
    candidate['microwaveStyle'] === 'compact-solo'
      ? candidate['microwaveStyle']
      : 'countertop-handle';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.5;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.38;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.3;
  const doorAngle =
    typeof candidate['doorOpenDegrees'] === 'number' ? candidate['doorOpenDegrees'] : 0;

  if (width < MICROWAVE_MIN_WIDTH_METERS && !lockedSet.has('widthMeters')) {
    width = MICROWAVE_MIN_WIDTH_METERS;
    candidate['widthMeters'] = width;
  }

  if (depth < MICROWAVE_MIN_DEPTH_METERS && !lockedSet.has('depthMeters')) {
    depth = MICROWAVE_MIN_DEPTH_METERS;
    candidate['depthMeters'] = depth;
  }

  if (microwaveStyle === 'built-in-trim' && width < MICROWAVE_MIN_BUILTIN_WIDTH_METERS) {
    if (!lockedSet.has('widthMeters')) {
      width = 0.58;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('microwaveStyle')) {
      microwaveStyle = 'countertop-handle';
      candidate['microwaveStyle'] = microwaveStyle;
    }
  }

  if (
    candidate['hasGrillRack'] === true &&
    (height < MICROWAVE_MIN_GRILL_HEIGHT_METERS || width < MICROWAVE_MIN_GRILL_WIDTH_METERS)
  ) {
    if (height < MICROWAVE_MIN_GRILL_HEIGHT_METERS && !lockedSet.has('heightMeters')) {
      height = 0.3;
      candidate['heightMeters'] = height;
    }
    if (width < MICROWAVE_MIN_GRILL_WIDTH_METERS && !lockedSet.has('widthMeters')) {
      width = 0.5;
      candidate['widthMeters'] = width;
    }
    if (
      (height < MICROWAVE_MIN_GRILL_HEIGHT_METERS || width < MICROWAVE_MIN_GRILL_WIDTH_METERS) &&
      !lockedSet.has('hasGrillRack')
    ) {
      candidate['hasGrillRack'] = false;
    }
  }

  if (candidate['hasTopVentHood'] === true && microwaveStyle === 'built-in-trim') {
    if (!lockedSet.has('hasTopVentHood')) {
      candidate['hasTopVentHood'] = false;
    } else if (!lockedSet.has('microwaveStyle')) {
      microwaveStyle = 'countertop-handle';
      candidate['microwaveStyle'] = microwaveStyle;
    }
  }

  if (
    (doorAngle < 0 || doorAngle > MICROWAVE_MAX_DOOR_ANGLE_DEGREES) &&
    !lockedSet.has('doorOpenDegrees')
  ) {
    candidate['doorOpenDegrees'] = Math.max(
      0,
      Math.min(MICROWAVE_MAX_DOOR_ANGLE_DEGREES, Math.round(doorAngle)),
    );
  }
}

export function repairWashingMachineCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let washerStyle: WasherStyle =
    candidate['washerStyle'] === 'top-load' ||
    candidate['washerStyle'] === 'washer-dryer-combo' ||
    candidate['washerStyle'] === 'stacked-laundry' ||
    candidate['washerStyle'] === 'retro-wringer' ||
    candidate['washerStyle'] === 'commercial-laundromat' ||
    candidate['washerStyle'] === 'twin-tub'
      ? candidate['washerStyle']
      : 'front-load';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.6;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.6;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.86;
  const doorAngle =
    typeof candidate['doorOpenDegrees'] === 'number' ? candidate['doorOpenDegrees'] : 0;
  const drawerRatio =
    typeof candidate['drawerOpenRatio'] === 'number' ? candidate['drawerOpenRatio'] : 0;

  if (width < WASHER_MIN_WIDTH_METERS && !lockedSet.has('widthMeters')) {
    width = WASHER_MIN_WIDTH_METERS;
    candidate['widthMeters'] = width;
  }
  if (depth < WASHER_MIN_DEPTH_METERS && !lockedSet.has('depthMeters')) {
    depth = WASHER_MIN_DEPTH_METERS;
    candidate['depthMeters'] = depth;
  }

  if (washerStyle === 'twin-tub' && width < WASHER_TWIN_TUB_MIN_WIDTH_METERS) {
    if (!lockedSet.has('widthMeters')) {
      width = 0.74;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('washerStyle')) {
      washerStyle = 'front-load';
      candidate['washerStyle'] = washerStyle;
    }
  }

  if (washerStyle === 'stacked-laundry' && height < WASHER_STACKED_MIN_HEIGHT_METERS) {
    if (!lockedSet.has('heightMeters')) {
      height = 1.7;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('washerStyle')) {
      washerStyle = 'front-load';
      candidate['washerStyle'] = washerStyle;
    }
  } else if (washerStyle !== 'stacked-laundry' && height > WASHER_SINGLE_MAX_HEIGHT_METERS) {
    if (!lockedSet.has('heightMeters')) {
      height = 0.88;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('washerStyle')) {
      washerStyle = 'stacked-laundry';
      candidate['washerStyle'] = washerStyle;
    }
  }

  if (
    candidate['hasPedestal'] === true &&
    washerStyle !== 'front-load' &&
    washerStyle !== 'washer-dryer-combo' &&
    washerStyle !== 'commercial-laundromat'
  ) {
    if (!lockedSet.has('hasPedestal')) {
      candidate['hasPedestal'] = false;
    } else if (!lockedSet.has('washerStyle')) {
      washerStyle = 'front-load';
      candidate['washerStyle'] = washerStyle;
    }
  }

  if (
    drawerRatio > 0 &&
    (washerStyle === 'top-load' || washerStyle === 'retro-wringer' || washerStyle === 'twin-tub')
  ) {
    if (!lockedSet.has('drawerOpenRatio')) {
      candidate['drawerOpenRatio'] = 0;
    } else if (!lockedSet.has('washerStyle')) {
      washerStyle = 'front-load';
      candidate['washerStyle'] = washerStyle;
    }
  }

  if (
    (doorAngle < 0 || doorAngle > WASHER_MAX_DOOR_ANGLE_DEGREES) &&
    !lockedSet.has('doorOpenDegrees')
  ) {
    candidate['doorOpenDegrees'] = Math.max(
      0,
      Math.min(WASHER_MAX_DOOR_ANGLE_DEGREES, Math.round(doorAngle)),
    );
  }
}

export function repairToasterCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let toasterStyle: ToasterStyle =
    candidate['toasterStyle'] === 'four-slot-wide' ||
    candidate['toasterStyle'] === 'long-slot-bagel' ||
    candidate['toasterStyle'] === 'retro-chrome-rounded' ||
    candidate['toasterStyle'] === 'smart-touchscreen'
      ? candidate['toasterStyle']
      : 'two-slot-classic';
  let slotCount = typeof candidate['slotCount'] === 'number' ? candidate['slotCount'] : 2;
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.2;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.28;
  let leverRatio =
    typeof candidate['leverDepressedRatio'] === 'number' ? candidate['leverDepressedRatio'] : 0.2;

  if (toasterStyle === 'four-slot-wide' && slotCount !== 4 && !lockedSet.has('slotCount')) {
    slotCount = 4;
    candidate['slotCount'] = 4;
  }

  if (
    (toasterStyle === 'two-slot-classic' || toasterStyle === 'long-slot-bagel') &&
    slotCount !== 2
  ) {
    if (!lockedSet.has('slotCount')) {
      slotCount = 2;
      candidate['slotCount'] = 2;
    } else if (!lockedSet.has('toasterStyle')) {
      toasterStyle = 'four-slot-wide';
      candidate['toasterStyle'] = toasterStyle;
    }
  }

  if (
    (slotCount === 4 || toasterStyle === 'four-slot-wide') &&
    width < TOASTER_FOUR_SLOT_MIN_WIDTH_METERS
  ) {
    if (!lockedSet.has('widthMeters')) {
      width = 0.32;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('slotCount') && toasterStyle !== 'four-slot-wide') {
      slotCount = 2;
      candidate['slotCount'] = 2;
    } else if (!lockedSet.has('toasterStyle')) {
      toasterStyle = 'two-slot-classic';
      candidate['toasterStyle'] = toasterStyle;
      if (!lockedSet.has('slotCount')) {
        slotCount = 2;
        candidate['slotCount'] = 2;
      }
    }
  }

  if (
    toasterStyle === 'long-slot-bagel' &&
    depth < TOASTER_LONG_SLOT_MIN_DEPTH_METERS
  ) {
    if (!lockedSet.has('depthMeters')) {
      depth = 0.36;
      candidate['depthMeters'] = depth;
    } else if (!lockedSet.has('toasterStyle')) {
      toasterStyle = 'two-slot-classic';
      candidate['toasterStyle'] = toasterStyle;
    }
  }

  if (
    candidate['hasWarmingRack'] === true &&
    candidate['hasToastSlices'] === true &&
    leverRatio < 0.5
  ) {
    if (!lockedSet.has('leverDepressedRatio')) {
      leverRatio = 0.8;
      candidate['leverDepressedRatio'] = leverRatio;
    } else if (!lockedSet.has('hasWarmingRack')) {
      candidate['hasWarmingRack'] = false;
    } else if (!lockedSet.has('hasToastSlices')) {
      candidate['hasToastSlices'] = false;
    }
  }
}

export function repairBlenderCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let blenderStyle: BlenderStyle =
    candidate['blenderStyle'] === 'high-power-pro' ||
    candidate['blenderStyle'] === 'retro-beehive' ||
    candidate['blenderStyle'] === 'personal-cup' ||
    candidate['blenderStyle'] === 'vacuum-quiet-shield'
      ? candidate['blenderStyle']
      : 'classic-tall';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.18;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.18;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.4;

  if (blenderStyle === 'personal-cup') {
    if (height > BLENDER_PERSONAL_MAX_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.32;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('blenderStyle')) {
        blenderStyle = 'classic-tall';
        candidate['blenderStyle'] = blenderStyle;
      }
    }
    if (width > BLENDER_PERSONAL_MAX_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.15;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('blenderStyle')) {
        blenderStyle = 'classic-tall';
        candidate['blenderStyle'] = blenderStyle;
      }
    }
  }

  if (blenderStyle === 'high-power-pro' || blenderStyle === 'vacuum-quiet-shield') {
    if (height < BLENDER_PRO_MIN_HEIGHT_METERS) {
      if (!lockedSet.has('heightMeters')) {
        height = 0.44;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('blenderStyle')) {
        blenderStyle = 'classic-tall';
        candidate['blenderStyle'] = blenderStyle;
      }
    }
    if (width < BLENDER_PRO_MIN_WIDTH_METERS) {
      if (!lockedSet.has('widthMeters')) {
        width = 0.2;
        candidate['widthMeters'] = width;
      } else if (!lockedSet.has('blenderStyle')) {
        blenderStyle = 'classic-tall';
        candidate['blenderStyle'] = blenderStyle;
      }
    }
  }

  if (candidate['hasTamperStick'] === true && blenderStyle !== 'high-power-pro') {
    if (!lockedSet.has('hasTamperStick')) {
      candidate['hasTamperStick'] = false;
    } else if (!lockedSet.has('blenderStyle')) {
      blenderStyle = 'high-power-pro';
      candidate['blenderStyle'] = blenderStyle;
    }
  }

  const minFoot = height * BLENDER_MIN_FOOTPRINT_RATIO;
  if (width < minFoot) {
    if (!lockedSet.has('widthMeters')) {
      width = Math.min(0.26, Math.ceil(minFoot * 100) / 100);
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('heightMeters')) {
      height = Math.max(0.28, Math.floor((width / BLENDER_MIN_FOOTPRINT_RATIO) * 50) / 50);
      candidate['heightMeters'] = height;
    }
  }
  if (depth < height * BLENDER_MIN_FOOTPRINT_RATIO && !lockedSet.has('depthMeters')) {
    depth = Math.min(0.26, Math.ceil(height * BLENDER_MIN_FOOTPRINT_RATIO * 100) / 100);
    candidate['depthMeters'] = depth;
  }
}




