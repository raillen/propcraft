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
}

export function repairRefrigeratorCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const layout =
    candidate['layout'] === 'single' || candidate['layout'] === 'side-by-side'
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

  if (!lockedSet.has('wallThicknessMeters') && wall * 2 >= Math.min(width, depth) * 0.45) {
    wall = Math.max(0.025, Math.floor((Math.min(width, depth) * 0.21) * 200) / 200);
    candidate['wallThicknessMeters'] = wall;
  }

  if (layout !== 'side-by-side' && hasDispenser && !lockedSet.has('hasDispenser')) {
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
    candidate['lampStyle'] === 'banker'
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

  if (lampStyle === 'articulated-architect') {
    if (reach > height * 0.85) {
      if (!lockedSet.has('armReachMeters')) {
        reach = Math.max(0.08, Math.floor(height * 0.8 * 100) / 100);
        candidate['armReachMeters'] = reach;
      } else if (!lockedSet.has('heightMeters')) {
        height = Math.min(0.78, Math.ceil((reach / 0.82) * 100) / 100);
        candidate['heightMeters'] = height;
      }
    }
    if (baseR < reach * 0.24) {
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
  let burnerCount = typeof candidate['burnerCount'] === 'number' ? Math.round(candidate['burnerCount']) : 4;
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.76;

  if (burnerCount === 6 && width < 0.72) {
    if (!lockedSet.has('widthMeters')) {
      width = 0.76;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('burnerCount')) {
      burnerCount = width >= 0.66 ? 5 : 4;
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
    candidate['lampStyle'] === 'torchiere'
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

  if (lampStyle === 'arc') {
    if (arcReach > height * 0.65) {
      if (!lockedSet.has('arcReachMeters')) {
        arcReach = Math.max(0.25, Math.floor(height * 0.62 * 50) / 50);
        candidate['arcReachMeters'] = arcReach;
      } else if (!lockedSet.has('heightMeters')) {
        height = Math.min(2.25, Math.ceil((arcReach / 0.63) * 50) / 50);
        candidate['heightMeters'] = height;
      }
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


