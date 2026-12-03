import type { ParameterValue } from '../../model/assets/contract';
import {
  computeCrateUsableWallHeight,
  type CrateLidStyle,
} from '../../model/families/containers/crate';

export function repairBarrelCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const variant = candidate['variant'];
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.82;
  const endR = typeof candidate['endRadiusMeters'] === 'number' ? candidate['endRadiusMeters'] : 0.24;

  if (variant === 'metal') {
    if (!lockedSet.has('profileCurve')) {
      candidate['profileCurve'] = 'industrial-drum';
    }
    if (!lockedSet.has('bulgeRatio')) {
      candidate['bulgeRatio'] = Math.min(
        1.06,
        typeof candidate['bulgeRatio'] === 'number' ? candidate['bulgeRatio'] : 1.03,
      );
    }
    if (!lockedSet.has('bodyMaterial')) {
      const mat = candidate['bodyMaterial'];
      if (typeof mat === 'string' && !mat.startsWith('metal-')) {
        candidate['bodyMaterial'] = 'metal-steel';
      }
    }
  } else if (variant === 'wood') {
    if (!lockedSet.has('bodyMaterial')) {
      const mat = candidate['bodyMaterial'];
      if (typeof mat === 'string' && !mat.startsWith('wood-')) {
        candidate['bodyMaterial'] = 'wood-rustic';
      }
    }
    if (!lockedSet.has('profileCurve') && candidate['profileCurve'] === 'industrial-drum') {
      candidate['profileCurve'] = 'classic-sine';
    }
  }

  if (!lockedSet.has('wallThicknessMeters')) {
    const curWall =
      typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.022;
    const maxWall = Math.min(endR * 0.28, height * 0.15);
    if (curWall >= maxWall) {
      candidate['wallThicknessMeters'] = Math.max(0.008, Math.floor(maxWall * 1000) / 1000);
    }
  }

  const bandCount = typeof candidate['bandCount'] === 'number' ? candidate['bandCount'] : 3;
  const bandW =
    typeof candidate['bandWidthMeters'] === 'number' ? candidate['bandWidthMeters'] : 0.036;
  if (bandCount > 0 && bandCount * bandW >= height * 0.62) {
    if (!lockedSet.has('bandWidthMeters')) {
      const maxBandW = Math.max(0.012, Math.floor(((height * 0.58) / bandCount) * 500) / 500);
      candidate['bandWidthMeters'] = maxBandW;
    } else if (!lockedSet.has('bandCount')) {
      candidate['bandCount'] = Math.max(0, Math.floor((height * 0.58) / bandW));
    }
  }
}

export function repairCrateCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const variant = candidate['variant'];
  const width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.55;
  const depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.4;
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.35;
  const lidStyle: CrateLidStyle =
    candidate['lidStyle'] === 'closed' || candidate['lidStyle'] === 'hinged'
      ? candidate['lidStyle']
      : 'open';

  if (variant === 'cardboard' && !lockedSet.has('hasReinforcements')) {
    candidate['hasReinforcements'] = false;
  }

  if (variant === 'cardboard') {
    if (!lockedSet.has('bodyMaterial')) candidate['bodyMaterial'] = 'cardboard-kraft';
    if (!lockedSet.has('trimMaterial')) candidate['trimMaterial'] = 'plastic-molded';
    if (!lockedSet.has('bodyRoughness')) candidate['bodyRoughness'] = 0.88;
    if (!lockedSet.has('wallThicknessMeters')) {
      const curWall =
        typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.008;
      candidate['wallThicknessMeters'] = Math.min(0.012, Math.max(0.005, curWall));
    }
  } else if (variant === 'plastic') {
    if (!lockedSet.has('bodyMaterial')) candidate['bodyMaterial'] = 'plastic-molded';
    if (!lockedSet.has('trimMaterial')) candidate['trimMaterial'] = 'plastic-molded';
    if (!lockedSet.has('hardwareMaterial')) candidate['hardwareMaterial'] = 'plastic-molded';
    if (!lockedSet.has('hardwareMetalness')) candidate['hardwareMetalness'] = 0.0;
    if (!lockedSet.has('bodyRoughness')) {
      const curR = typeof candidate['bodyRoughness'] === 'number' ? candidate['bodyRoughness'] : 0.36;
      candidate['bodyRoughness'] = Math.min(0.48, Math.max(0.24, curR));
    }
  } else if (variant === 'wood') {
    const mat = candidate['bodyMaterial'];
    if (
      !lockedSet.has('bodyMaterial') &&
      typeof mat === 'string' &&
      !mat.startsWith('wood-') &&
      mat !== 'stylized-craft'
    ) {
      candidate['bodyMaterial'] = 'wood-rustic';
    }
  }

  const minDim = Math.min(width, depth, height);
  const maxWall = Math.max(0.005, Math.floor((minDim / 3 - 0.002) * 1000) / 1000);
  const curWall =
    typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.018;
  if (!lockedSet.has('wallThicknessMeters') && curWall > maxWall) {
    candidate['wallThicknessMeters'] = Math.max(0.005, maxWall);
  }

  if (variant === 'wood') {
    const safeWall =
      typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : curWall;
    const usableWallH = computeCrateUsableWallHeight(height, safeWall, lidStyle);
    let slatCount = typeof candidate['slatCount'] === 'number' ? candidate['slatCount'] : 4;
    let slatGap = typeof candidate['slatGapMeters'] === 'number' ? candidate['slatGapMeters'] : 0.004;

    const slatHeightOf = (count: number, gap: number): number =>
      (usableWallH - Math.max(0, count - 1) * gap) / Math.max(1, count);

    if (slatHeightOf(slatCount, slatGap) < 0.015) {
      if (!lockedSet.has('slatGapMeters')) {
        slatGap = 0.002;
        candidate['slatGapMeters'] = slatGap;
      }
      if (slatHeightOf(slatCount, slatGap) < 0.015 && !lockedSet.has('slatCount')) {
        const maxSlats = Math.max(2, Math.floor((usableWallH + slatGap) / (0.016 + slatGap)));
        slatCount = Math.min(slatCount, Math.max(2, maxSlats));
        candidate['slatCount'] = slatCount;
      }
    }
  }
}

export function repairBottleCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.28;
  let bodyR =
    typeof candidate['bodyRadiusMeters'] === 'number' ? candidate['bodyRadiusMeters'] : 0.045;

  const maxBodyR = Math.max(0.015, Math.floor((height * 0.44) * 1000) / 1000);
  if (!lockedSet.has('bodyRadiusMeters') && bodyR >= maxBodyR) {
    bodyR = Math.min(0.12, maxBodyR);
    candidate['bodyRadiusMeters'] = bodyR;
  }

  let neckR =
    typeof candidate['neckRadiusMeters'] === 'number' ? candidate['neckRadiusMeters'] : 0.012;
  const maxNeckR = Math.max(0.005, Math.floor((bodyR * 0.68) * 1000) / 1000);
  if (!lockedSet.has('neckRadiusMeters') && neckR >= maxNeckR) {
    neckR = Math.min(0.04, maxNeckR);
    candidate['neckRadiusMeters'] = neckR;
  }

  const wallT =
    typeof candidate['wallThicknessMeters'] === 'number' ? candidate['wallThicknessMeters'] : 0.0025;
  const maxWallT = Math.max(0.001, Math.floor((neckR * 0.44) * 2000) / 2000);
  if (!lockedSet.has('wallThicknessMeters') && wallT >= maxWallT) {
    candidate['wallThicknessMeters'] = Math.min(0.008, maxWallT);
  }

  if (!lockedSet.has('bodyRoughness')) {
    const mat = candidate['material'];
    if (mat === 'glass') {
      candidate['bodyRoughness'] = 0.08;
    } else if (mat === 'plastic') {
      candidate['bodyRoughness'] = 0.22;
    }
  }
}
