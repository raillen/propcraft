import type { ParameterValue } from '../../model/assets/contract';
import {
  PARK_BENCH_DEFAULT_PARAMETERS,
  computeParkBenchSlatWidths,
  type ParkBenchParameters,
} from '../../model/families/street/park-bench';

export function repairParkBenchCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const frameStyle =
    candidate['frameStyle'] === 'wood' || candidate['frameStyle'] === 'concrete'
      ? candidate['frameStyle']
      : 'metal';
  let seatDepth =
    typeof candidate['seatDepthMeters'] === 'number' ? candidate['seatDepthMeters'] : 0.45;
  let backHeight =
    typeof candidate['backHeightMeters'] === 'number' ? candidate['backHeightMeters'] : 0.4;
  let seatSlatCount =
    typeof candidate['seatSlatCount'] === 'number' ? candidate['seatSlatCount'] : 5;
  let backSlatCount =
    typeof candidate['backSlatCount'] === 'number' ? candidate['backSlatCount'] : 4;
  let slatGap = typeof candidate['slatGapMeters'] === 'number' ? candidate['slatGapMeters'] : 0.012;

  const buildBenchParams = (): ParkBenchParameters => ({
    ...PARK_BENCH_DEFAULT_PARAMETERS,
    ...(candidate as Partial<ParkBenchParameters>),
    seatDepthMeters: seatDepth,
    backHeightMeters: backHeight,
    seatSlatCount,
    backSlatCount,
    slatGapMeters: slatGap,
    frameStyle,
  });

  if (
    !lockedSet.has('slatGapMeters') &&
    (computeParkBenchSlatWidths(buildBenchParams()).seatSlatWidthMeters < 0.025 ||
      computeParkBenchSlatWidths(buildBenchParams()).backSlatHeightMeters < 0.025)
  ) {
    slatGap = Math.min(slatGap, 0.008);
    candidate['slatGapMeters'] = slatGap;
  }

  while (
    seatSlatCount > 3 &&
    !lockedSet.has('seatSlatCount') &&
    computeParkBenchSlatWidths(buildBenchParams()).seatSlatWidthMeters < 0.025
  ) {
    seatSlatCount -= 1;
    candidate['seatSlatCount'] = seatSlatCount;
  }

  while (
    backSlatCount > 2 &&
    !lockedSet.has('backSlatCount') &&
    computeParkBenchSlatWidths(buildBenchParams()).backSlatHeightMeters < 0.025
  ) {
    backSlatCount -= 1;
    candidate['backSlatCount'] = backSlatCount;
  }

  if (
    !lockedSet.has('seatDepthMeters') &&
    computeParkBenchSlatWidths(buildBenchParams()).seatSlatWidthMeters < 0.025
  ) {
    seatDepth = Math.min(
      0.65,
      Math.ceil((seatSlatCount * 0.026 + (seatSlatCount - 1) * slatGap) * 100) / 100,
    );
    candidate['seatDepthMeters'] = seatDepth;
  }

  if (
    !lockedSet.has('backHeightMeters') &&
    computeParkBenchSlatWidths(buildBenchParams()).backSlatHeightMeters < 0.025
  ) {
    backHeight = Math.min(
      0.65,
      Math.ceil((backSlatCount * 0.026 + (backSlatCount - 1) * slatGap) * 100) / 100,
    );
    candidate['backHeightMeters'] = backHeight;
  }

  if (candidate['hasCenterDivider'] === true) {
    const w = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.6;
    if (w < 1.3) {
      if (!lockedSet.has('widthMeters')) {
        candidate['widthMeters'] = 1.45;
      } else if (!lockedSet.has('hasCenterDivider')) {
        candidate['hasCenterDivider'] = false;
      }
    }
  }

  if (frameStyle === 'concrete') {
    if (!lockedSet.has('frameMaterial')) candidate['frameMaterial'] = 'stone-marble';
    if (!lockedSet.has('frameMetalness')) candidate['frameMetalness'] = 0.0;
  } else if (frameStyle === 'wood') {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && !mat.startsWith('wood-')) {
      candidate['frameMaterial'] = 'wood-dark';
    }
    if (!lockedSet.has('frameMetalness')) candidate['frameMetalness'] = 0.0;
  } else {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && !mat.startsWith('metal-')) {
      candidate['frameMaterial'] = 'metal-iron';
    }
    if (!lockedSet.has('frameMetalness')) candidate['frameMetalness'] = 0.82;
  }
}

export function repairStreetBinCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const variant =
    candidate['variant'] === 'rectangular' || candidate['variant'] === 'mounted'
      ? candidate['variant']
      : 'cylindrical';
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.85;
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.42;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.42;
  let wall =
    typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.015;
  let slotCount = typeof candidate['slotCount'] === 'number' ? candidate['slotCount'] : 1;
  let mountH =
    typeof candidate['mountHeightMeters'] === 'number' ? candidate['mountHeightMeters'] : 0.2;

  if (variant === 'cylindrical') {
    if (!lockedSet.has('depthMeters')) {
      depth = width;
      candidate['depthMeters'] = depth;
    } else if (!lockedSet.has('widthMeters')) {
      width = depth;
      candidate['widthMeters'] = width;
    }
    if (!lockedSet.has('slotCount')) {
      slotCount = 1;
      candidate['slotCount'] = 1;
    }
  } else if (variant === 'mounted') {
    if (!lockedSet.has('slotCount')) {
      slotCount = 1;
      candidate['slotCount'] = 1;
    }
    if (mountH > height - 0.2) {
      if (!lockedSet.has('mountHeightMeters')) {
        mountH = Math.max(0.1, Math.floor((height - 0.22) * 100) / 100);
        candidate['mountHeightMeters'] = mountH;
      } else if (!lockedSet.has('heightMeters')) {
        height = Math.min(1.3, Math.ceil((mountH + 0.24) * 100) / 100);
        candidate['heightMeters'] = height;
      }
    }
  }

  const minPlan = Math.min(width, depth);
  if (!lockedSet.has('wallThicknessMeters') && wall >= minPlan / 4) {
    wall = Math.max(0.004, Math.floor((minPlan / 4 - 0.003) * 1000) / 1000);
    candidate['wallThicknessMeters'] = wall;
  }

  if (variant === 'rectangular') {
    while (
      slotCount > 1 &&
      !lockedSet.has('slotCount') &&
      (width - (slotCount + 1) * wall) / slotCount < 0.12
    ) {
      slotCount -= 1;
      candidate['slotCount'] = slotCount;
    }
    if ((width - (slotCount + 1) * wall) / slotCount < 0.12 && !lockedSet.has('widthMeters')) {
      width = Math.min(0.95, Math.ceil((slotCount * 0.13 + (slotCount + 1) * wall) * 100) / 100);
      candidate['widthMeters'] = width;
    }
  }

  if (!lockedSet.has('metalness')) {
    const mat = candidate['shellMaterial'];
    const isMetal = typeof mat === 'string' && mat.startsWith('metal-');
    candidate['metalness'] =
      mat === 'metal-steel' || mat === 'metal-iron' ? 0.8 : isMetal ? 0.55 : 0.0;
  }
}

export function repairStreetLightCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 4.0;
  let baseR =
    typeof candidate['baseRadiusMeters'] === 'number' ? candidate['baseRadiusMeters'] : 0.18;
  let poleR =
    typeof candidate['poleRadiusMeters'] === 'number' ? candidate['poleRadiusMeters'] : 0.065;
  let armCount = typeof candidate['armCount'] === 'number' ? candidate['armCount'] : 1;
  let armReach =
    typeof candidate['armReachMeters'] === 'number' ? candidate['armReachMeters'] : 0.8;
  let headW =
    typeof candidate['headWidthMeters'] === 'number' ? candidate['headWidthMeters'] : 0.26;

  if (baseR <= poleR + 0.005) {
    if (!lockedSet.has('baseRadiusMeters')) {
      baseR = Math.min(0.45, Math.ceil((poleR + 0.04) * 100) / 100);
      candidate['baseRadiusMeters'] = baseR;
    } else if (!lockedSet.has('poleRadiusMeters')) {
      poleR = Math.max(0.025, Math.floor((baseR - 0.03) * 200) / 200);
      candidate['poleRadiusMeters'] = poleR;
    }
  }

  const armProfile =
    candidate['armProfile'] === 'swan-neck' ||
    candidate['armProfile'] === 'straight' ||
    candidate['armProfile'] === 'post-top'
      ? candidate['armProfile']
      : 'arched';

  if (armProfile === 'post-top') {
    if (!lockedSet.has('armCount')) {
      armCount = 1;
      candidate['armCount'] = 1;
    } else if (armCount > 1 && !lockedSet.has('armProfile')) {
      candidate['armProfile'] = 'arched';
    }
  }

  if (armProfile !== 'post-top' && armReach > height * 0.55) {
    if (!lockedSet.has('armReachMeters')) {
      armReach = Math.max(0.2, Math.floor(height * 0.5 * 20) / 20);
      candidate['armReachMeters'] = armReach;
    } else if (!lockedSet.has('heightMeters')) {
      height = Math.min(10.0, Math.ceil((armReach / 0.5) * 20) / 20);
      candidate['heightMeters'] = height;
    }
  }

  if (armProfile !== 'post-top' && armCount > 1) {
    const minChord = () => headW + 0.04;
    const chord = () => 2 * armReach * Math.sin(Math.PI / armCount);

    if (chord() <= minChord() && !lockedSet.has('armReachMeters')) {
      const neededReach = (minChord() + 0.04) / (2 * Math.sin(Math.PI / armCount));
      const maxReach = Math.min(2.0, height * 0.54);
      if (neededReach <= maxReach) {
        armReach = Math.ceil(neededReach * 20) / 20;
        candidate['armReachMeters'] = armReach;
      }
    }

    if (chord() <= minChord() && !lockedSet.has('headWidthMeters')) {
      const maxHead = Math.floor((chord() - 0.05) * 100) / 100;
      if (maxHead >= 0.12) {
        headW = maxHead;
        candidate['headWidthMeters'] = headW;
      }
    }

    while (armCount > 1 && chord() <= minChord() && !lockedSet.has('armCount')) {
      armCount -= 1;
      candidate['armCount'] = armCount;
    }
  }

  if (!lockedSet.has('poleMetalness')) {
    const mat = candidate['poleMaterial'];
    candidate['poleMetalness'] = typeof mat === 'string' && mat.startsWith('metal-') ? 0.84 : 0.0;
  }
}
