import type { ParameterValue } from '../../model/assets/contract';
import {
  CABINET_DEFAULT_PARAMETERS,
  computeCabinetLayoutMetrics,
  type CabinetParameters,
} from '../../model/families/furniture/cabinet';
import {
  SHELF_DEFAULT_PARAMETERS,
  computeShelfLayoutMetrics,
  type ShelfParameters,
} from '../../model/families/furniture/shelf';
import {
  computeDeskKneeClearanceWidth,
  hasDeskPedestal,
} from '../../model/families/furniture/desk';
import {
  DRESSER_DRAWER_GAP_METERS,
  DRESSER_MIN_DRAWER_FACE_WIDTH_METERS,
  DRESSER_PANEL_THICKNESS_METERS,
  DRESSER_TOP_OVERHANG_METERS,
  DRESSER_TOP_THICKNESS_METERS,
  computeDresserDrawerFaceHeightMeters,
  computeDresserDrawerFaceWidthMeters,
  resolveDresserRowCount,
  type DresserStyle,
} from '../../model/families/furniture/dresser';
import {
  OTTOMAN_MIN_BENCH_WIDTH_METERS,
  OTTOMAN_MIN_BODY_HEIGHT_METERS,
  OTTOMAN_MIN_CHEST_DEPTH_METERS,
  OTTOMAN_MIN_CHEST_WIDTH_METERS,
  type OttomanStyle,
} from '../../model/families/furniture/ottoman';
import {
  COUNTER_MIN_RECEPTION_HEIGHT_METERS,
  COUNTER_MIN_SHELF_GAP_METERS,
  computeCounterShelfGapMeters,
  type CounterStyle,
} from '../../model/families/furniture/counter';
import {
  WARDROBE_RACK_MIN_DOUBLE_RAIL_DEPTH_METERS,
  WARDROBE_RACK_MIN_DOUBLE_RAIL_HEIGHT_METERS,
  WARDROBE_RACK_MIN_HANGER_PITCH_METERS,
  WARDROBE_RACK_MIN_LADDER_WIDTH_METERS,
  type WardrobeRackStyle,
} from '../../model/families/furniture/wardrobe-rack';

export function normalizeTablePatch(
  nextParams: Record<string, ParameterValue>,
  patchParams: Partial<Record<string, ParameterValue>>,
  lockedSet: ReadonlySet<string>,
): void {
  const nextShape = nextParams['topShape'];
  if (nextShape !== 'round' && nextShape !== 'square') {
    return;
  }

  const widthPatched = patchParams['widthMeters'] !== undefined;
  const depthPatched = patchParams['depthMeters'] !== undefined;

  if (widthPatched && !depthPatched && !lockedSet.has('depthMeters')) {
    const nextWidth = nextParams['widthMeters'];
    if (typeof nextWidth === 'number') {
      nextParams['depthMeters'] = nextWidth;
    }
    return;
  }

  if (depthPatched && !widthPatched && !lockedSet.has('widthMeters')) {
    const nextDepth = nextParams['depthMeters'];
    if (typeof nextDepth === 'number') {
      nextParams['widthMeters'] = nextDepth;
    }
    return;
  }

  if (!widthPatched && !depthPatched) {
    const currentWidth = nextParams['widthMeters'];
    const currentDepth = nextParams['depthMeters'];
    if (typeof currentWidth === 'number' && !lockedSet.has('depthMeters')) {
      nextParams['depthMeters'] = currentWidth;
    } else if (typeof currentDepth === 'number' && !lockedSet.has('widthMeters')) {
      nextParams['widthMeters'] = currentDepth;
    }
  }
}

export function repairTableCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const shape = candidate['topShape'];
  const width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.4;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.85;

  if (shape === 'round' || shape === 'square') {
    if (!lockedSet.has('depthMeters')) {
      const clampedSquare = Math.min(1.55, Math.max(0.45, width));
      if (!lockedSet.has('widthMeters')) {
        candidate['widthMeters'] = clampedSquare;
      }
      const resolvedWidth =
        typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : clampedSquare;
      candidate['depthMeters'] = resolvedWidth;
      depth = resolvedWidth;
    } else if (!lockedSet.has('widthMeters')) {
      candidate['widthMeters'] = depth;
    }
  }

  const finalW = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : width;
  const finalD = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : depth;
  const height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.75;
  const topThick =
    typeof candidate['topThicknessMeters'] === 'number' ? candidate['topThicknessMeters'] : 0.036;

  if (!lockedSet.has('topThicknessMeters') && topThick > height - 0.2) {
    candidate['topThicknessMeters'] = Math.max(0.018, Math.round((height - 0.22) * 1000) / 1000);
  }

  const safeTopThick =
    typeof candidate['topThicknessMeters'] === 'number' ? candidate['topThicknessMeters'] : topThick;
  const bevel = typeof candidate['bevelMeters'] === 'number' ? candidate['bevelMeters'] : 0.006;
  if (!lockedSet.has('bevelMeters') && bevel > safeTopThick * 0.42) {
    candidate['bevelMeters'] = Math.floor(safeTopThick * 0.4 * 1000) / 1000;
  }

  if (shape === 'rounded-rectangle' && !lockedSet.has('cornerRadiusMeters')) {
    const maxR = Math.min(finalW, finalD) * 0.42;
    const curR =
      typeof candidate['cornerRadiusMeters'] === 'number' ? candidate['cornerRadiusMeters'] : 0.06;
    if (curR > maxR) {
      candidate['cornerRadiusMeters'] = Math.max(0.01, Math.floor(maxR * 200) / 200);
    }
  }

  const baseStyle = candidate['baseStyle'];
  const isPedestalLike = baseStyle === 'pedestal' || baseStyle === 'bistro-claw';
  const isSideFrame = baseStyle === 'trestle' || baseStyle === 'folding-x';

  if (baseStyle === 'folding-x' && !lockedSet.has('legWidthMeters')) {
    const curW = typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.028;
    candidate['legWidthMeters'] = Math.min(0.044, Math.max(0.018, curW));
  } else if (baseStyle === 'hairpin' && !lockedSet.has('legWidthMeters')) {
    const curW = typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.022;
    candidate['legWidthMeters'] = Math.min(0.032, Math.max(0.016, curW));
  }

  const legW = typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.06;
  const safeBevel = typeof candidate['bevelMeters'] === 'number' ? candidate['bevelMeters'] : bevel;
  if (!isPedestalLike && !lockedSet.has('legInsetMeters')) {
    const minInset = legW * 0.5 + safeBevel + 0.015;
    const maxInset = Math.min(0.24, Math.min(finalW, finalD) * 0.32 - legW * 0.5);
    const curInset =
      typeof candidate['legInsetMeters'] === 'number' ? candidate['legInsetMeters'] : 0.09;
    const targetInset = Math.max(minInset, Math.min(Math.max(minInset, maxInset), curInset));
    candidate['legInsetMeters'] = Math.round(targetInset * 200) / 200;
  }

  if (isSideFrame && (shape === 'round' || shape === 'oval') && !lockedSet.has('legInsetMeters')) {
    const minSpan = Math.min(finalW, finalD);
    candidate['legInsetMeters'] = Math.min(
      0.24,
      Math.max(0.12, Math.round(minSpan * 0.24 * 200) / 200),
    );
  }

  if (baseStyle === 'monoblock-plastic') {
    if (!lockedSet.has('topMaterial')) {
      candidate['topMaterial'] = 'plastic-molded';
    }
    if (!lockedSet.has('structureMaterial')) {
      candidate['structureMaterial'] = 'plastic-molded';
    }
  }

  if (!lockedSet.has('structureMetalness')) {
    const mat = candidate['structureMaterial'];
    const isMetal = typeof mat === 'string' && (mat.startsWith('metal-') || mat === 'fantasy-ornate');
    candidate['structureMetalness'] = mat === 'metal-chrome' ? 0.95 : isMetal ? 0.8 : 0.0;
  }
}

export function repairChairCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const baseStyle = candidate['baseStyle'];
  let seatW = typeof candidate['seatWidthMeters'] === 'number' ? candidate['seatWidthMeters'] : 0.45;
  const seatD = typeof candidate['seatDepthMeters'] === 'number' ? candidate['seatDepthMeters'] : 0.43;
  let seatH = typeof candidate['seatHeightMeters'] === 'number' ? candidate['seatHeightMeters'] : 0.46;
  const seatT =
    typeof candidate['seatThicknessMeters'] === 'number' ? candidate['seatThicknessMeters'] : 0.05;
  let backH = typeof candidate['backHeightMeters'] === 'number' ? candidate['backHeightMeters'] : 0.42;

  if (baseStyle === 'beach-folding' && !lockedSet.has('seatHeightMeters')) {
    seatH = Math.min(0.42, Math.max(0.31, seatH));
    candidate['seatHeightMeters'] = Math.round(seatH * 100) / 100;
  } else if (baseStyle === 'rocking' && !lockedSet.has('seatHeightMeters')) {
    seatH = Math.min(0.49, Math.max(0.38, seatH));
    candidate['seatHeightMeters'] = Math.round(seatH * 100) / 100;
  } else if (baseStyle !== 'pedestal' && seatH > 0.56 && !lockedSet.has('seatHeightMeters')) {
    seatH = Math.min(0.52, seatH);
    candidate['seatHeightMeters'] = Math.round(seatH * 100) / 100;
  }

  if (baseStyle === 'beach-folding' && !lockedSet.has('seatThicknessMeters')) {
    candidate['seatThicknessMeters'] = Math.min(0.03, Math.max(0.02, seatT));
  }

  const curSeatT =
    typeof candidate['seatThicknessMeters'] === 'number' ? candidate['seatThicknessMeters'] : seatT;
  const maxSeatT = Math.min(0.12, Math.min(seatH * 0.36, seatH - 0.2));
  if (!lockedSet.has('seatThicknessMeters') && curSeatT > maxSeatT) {
    candidate['seatThicknessMeters'] = Math.max(0.02, Math.floor(maxSeatT * 200) / 200);
  }

  if (candidate['backStyle'] === 'gaming-bucket' && backH < 0.58 && !lockedSet.has('backHeightMeters')) {
    backH = 0.72;
    candidate['backHeightMeters'] = backH;
  }

  if (candidate['hasArms'] === true) {
    if (baseStyle === 'folding-x' && !lockedSet.has('hasArms')) {
      candidate['hasArms'] = false;
    } else if (seatW < 0.39) {
      if (!lockedSet.has('seatWidthMeters')) {
        seatW = 0.42;
        candidate['seatWidthMeters'] = seatW;
      } else if (!lockedSet.has('hasArms')) {
        candidate['hasArms'] = false;
      }
    }
  }

  if (candidate['hasArms'] === true) {
    const curArmH =
      typeof candidate['armHeightMeters'] === 'number' ? candidate['armHeightMeters'] : 0.2;
    if (curArmH >= backH - 0.03) {
      if (!lockedSet.has('armHeightMeters') && backH - 0.04 >= 0.12) {
        candidate['armHeightMeters'] = Math.floor((backH - 0.04) * 100) / 100;
      } else if (!lockedSet.has('backHeightMeters')) {
        backH = Math.min(0.85, Math.max(curArmH + 0.06, 0.3));
        candidate['backHeightMeters'] = Math.round(backH * 100) / 100;
      } else if (!lockedSet.has('hasArms')) {
        candidate['hasArms'] = false;
      }
    }
  }

  if (baseStyle !== 'pedestal' && !lockedSet.has('legWidthMeters')) {
    const curLegW =
      typeof candidate['legWidthMeters'] === 'number' ? candidate['legWidthMeters'] : 0.036;
    const isSlenderTube =
      baseStyle === 'folding-x' || baseStyle === 'sled' || baseStyle === 'beach-folding';
    const maxLegW = Math.min(
      isSlenderTube ? 0.028 : 0.056,
      Math.min(seatW, seatD) / 2.8,
    );
    candidate['legWidthMeters'] = Math.max(
      0.018,
      Math.floor(Math.min(curLegW, maxLegW) * 500) / 500,
    );
  }

  if (baseStyle === 'monoblock-plastic') {
    if (!lockedSet.has('frameMaterial')) candidate['frameMaterial'] = 'plastic-molded';
    if (!lockedSet.has('seatMaterial')) candidate['seatMaterial'] = 'plastic-molded';
    if (!lockedSet.has('upholstery')) candidate['upholstery'] = 'none';
  }

  if (!lockedSet.has('frameMetalness')) {
    const mat = candidate['frameMaterial'];
    const isMetal = typeof mat === 'string' && (mat.startsWith('metal-') || mat === 'fantasy-ornate');
    candidate['frameMetalness'] = mat === 'metal-chrome' ? 0.95 : isMetal ? 0.8 : 0.0;
  }
}

export function repairShelfCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const frameStyle = candidate['frameStyle'] === 'industrial' ? 'industrial' : 'panel';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.9;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.8;
  let panelT =
    typeof candidate['panelThicknessMeters'] === 'number' ? candidate['panelThicknessMeters'] : 0.025;
  let baseClearance =
    typeof candidate['baseClearanceMeters'] === 'number' ? candidate['baseClearanceMeters'] : 0.05;
  let shelfCount = typeof candidate['shelfCount'] === 'number' ? candidate['shelfCount'] : 5;
  let columnCount = typeof candidate['columnCount'] === 'number' ? candidate['columnCount'] : 1;

  if (baseClearance > height * 0.4 && !lockedSet.has('baseClearanceMeters')) {
    baseClearance = Math.max(0, Math.floor(height * 0.35 * 100) / 100);
    candidate['baseClearanceMeters'] = baseClearance;
  }

  const snapShelf = (): ShelfParameters => ({
    ...SHELF_DEFAULT_PARAMETERS,
    ...(candidate as Partial<ShelfParameters>),
    widthMeters: width,
    heightMeters: height,
    panelThicknessMeters: panelT,
    baseClearanceMeters: baseClearance,
    shelfCount,
    columnCount,
    frameStyle,
  });

  let metrics = computeShelfLayoutMetrics(snapShelf());

  if (metrics.verticalGapMeters < 0.12 && !lockedSet.has('baseClearanceMeters') && baseClearance > 0.04) {
    baseClearance = 0.04;
    candidate['baseClearanceMeters'] = baseClearance;
    metrics = computeShelfLayoutMetrics(snapShelf());
  }

  if (metrics.verticalGapMeters < 0.12 && !lockedSet.has('panelThicknessMeters')) {
    panelT = Math.min(panelT, 0.018);
    candidate['panelThicknessMeters'] = panelT;
  }

  while (
    shelfCount > 2 &&
    !lockedSet.has('shelfCount') &&
    computeShelfLayoutMetrics(snapShelf()).verticalGapMeters < 0.12
  ) {
    shelfCount -= 1;
    candidate['shelfCount'] = shelfCount;
  }

  if (
    !lockedSet.has('heightMeters') &&
    computeShelfLayoutMetrics(snapShelf()).verticalGapMeters < 0.12
  ) {
    height = Math.min(
      2.8,
      Math.ceil((baseClearance + shelfCount * panelT + Math.max(1, shelfCount - 1) * 0.13) * 100) /
        100,
    );
    candidate['heightMeters'] = height;
  }

  while (
    columnCount > 1 &&
    !lockedSet.has('columnCount') &&
    computeShelfLayoutMetrics(snapShelf()).nicheWidthMeters < 0.12
  ) {
    columnCount -= 1;
    candidate['columnCount'] = columnCount;
  }

  if (
    !lockedSet.has('widthMeters') &&
    computeShelfLayoutMetrics(snapShelf()).nicheWidthMeters < 0.12
  ) {
    const upT = computeShelfLayoutMetrics({
      ...SHELF_DEFAULT_PARAMETERS,
      ...(candidate as Partial<ShelfParameters>),
      panelThicknessMeters: panelT,
      frameStyle,
    }).uprightThicknessMeters;
    width = Math.min(2.4, Math.ceil((columnCount * 0.13 + (columnCount + 1) * upT) * 100) / 100);
    candidate['widthMeters'] = width;
  }

  if (frameStyle === 'industrial') {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && !mat.startsWith('metal-')) {
      candidate['frameMaterial'] = 'metal-iron';
    }
    if (!lockedSet.has('frameMetalness')) {
      candidate['frameMetalness'] = 0.82;
    }
  } else {
    const mat = candidate['frameMaterial'];
    if (!lockedSet.has('frameMaterial') && typeof mat === 'string' && mat.startsWith('metal-')) {
      candidate['frameMaterial'] = 'wood-light';
    }
    if (!lockedSet.has('frameMetalness')) {
      const fMat = candidate['frameMaterial'];
      candidate['frameMetalness'] = typeof fMat === 'string' && fMat.startsWith('metal-') ? 0.7 : 0.0;
    }
  }
}

export function repairCabinetCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.2;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.8;
  const depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.55;
  let panelT =
    typeof candidate['panelThicknessMeters'] === 'number' ? candidate['panelThicknessMeters'] : 0.022;
  let doorCount = typeof candidate['doorCount'] === 'number' ? candidate['doorCount'] : 2;
  let drawerCount = typeof candidate['drawerCount'] === 'number' ? candidate['drawerCount'] : 0;
  let shelfCount = typeof candidate['shelfCount'] === 'number' ? candidate['shelfCount'] : 2;
  const gap = typeof candidate['gapMeters'] === 'number' ? candidate['gapMeters'] : 0.003;
  const doorStyle = typeof candidate['doorStyle'] === 'string' ? candidate['doorStyle'] : 'shaker';
  const baseStyle = typeof candidate['baseStyle'] === 'string' ? candidate['baseStyle'] : 'toe-kick';

  const maxPanelT = Math.max(0.015, Math.floor((Math.min(width, depth) * 0.21) * 1000) / 1000);
  if (!lockedSet.has('panelThicknessMeters') && panelT * 2 >= Math.min(width, depth) * 0.45) {
    panelT = maxPanelT;
    candidate['panelThicknessMeters'] = panelT;
  }

  const minDoorWidth = doorStyle === 'glazed-vitrine' ? 0.2 : 0.15;

  while (
    doorCount > 1 &&
    !lockedSet.has('doorCount') &&
    (width - (doorCount + 1) * gap) / doorCount < minDoorWidth
  ) {
    doorCount -= 1;
    candidate['doorCount'] = doorCount;
  }

  if ((width - (doorCount + 1) * gap) / doorCount < minDoorWidth && !lockedSet.has('widthMeters')) {
    width = Math.min(
      2.4,
      Math.ceil((doorCount * (minDoorWidth + 0.01) + (doorCount + 1) * gap) * 100) / 100,
    );
    candidate['widthMeters'] = width;
  }

  const snapParams = (): CabinetParameters => ({
    ...CABINET_DEFAULT_PARAMETERS,
    ...(candidate as Partial<CabinetParameters>),
    widthMeters: width,
    heightMeters: height,
    depthMeters: depth,
    panelThicknessMeters: panelT,
    doorCount,
    drawerCount,
    shelfCount,
    gapMeters: gap,
    doorStyle: doorStyle as CabinetParameters['doorStyle'],
    baseStyle: (candidate['baseStyle'] as CabinetParameters['baseStyle']) ?? baseStyle,
  });

  while (
    drawerCount > 0 &&
    !lockedSet.has('drawerCount') &&
    computeCabinetLayoutMetrics(snapParams()).singleDrawerHeightMeters < 0.1
  ) {
    drawerCount -= 1;
    candidate['drawerCount'] = drawerCount;
  }

  while (
    shelfCount > 0 &&
    !lockedSet.has('shelfCount') &&
    computeCabinetLayoutMetrics(snapParams()).shelfGapMeters < 0.12
  ) {
    shelfCount -= 1;
    candidate['shelfCount'] = shelfCount;
  }

  if (
    !lockedSet.has('baseStyle') &&
    ((drawerCount > 0 && computeCabinetLayoutMetrics(snapParams()).singleDrawerHeightMeters < 0.1) ||
      (shelfCount > 0 && computeCabinetLayoutMetrics(snapParams()).shelfGapMeters < 0.12))
  ) {
    candidate['baseStyle'] = 'toe-kick';
  }

  if (!lockedSet.has('heightMeters')) {
    const layout = computeCabinetLayoutMetrics(snapParams());
    if (
      (drawerCount > 0 && layout.singleDrawerHeightMeters < 0.1) ||
      (shelfCount > 0 && layout.shelfGapMeters < 0.12)
    ) {
      height = Math.min(2.4, Math.max(height, 1.4));
      candidate['heightMeters'] = height;
    }
  }

  if (!lockedSet.has('hardwareMetalness')) {
    const mat = candidate['hardwareMaterial'];
    const isMetal = typeof mat === 'string' && (mat.startsWith('metal-') || mat === 'fantasy-ornate');
    candidate['hardwareMetalness'] = mat === 'metal-chrome' ? 0.92 : isMetal ? 0.84 : 0.0;
  }
}

export function repairSofaCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let frameStyle =
    candidate['frameStyle'] === 'chesterfield' ||
    candidate['frameStyle'] === 'wood-frame' ||
    candidate['frameStyle'] === 'wood-slatted' ||
    candidate['frameStyle'] === 'bamboo'
      ? candidate['frameStyle']
      : 'upholstered';
  let armStyle = typeof candidate['armStyle'] === 'string' ? candidate['armStyle'] : 'track';
  if (armStyle === 'tuxedo' && frameStyle !== 'upholstered') {
    if (!lockedSet.has('armStyle')) {
      armStyle = frameStyle === 'chesterfield' ? 'rolled' : 'track';
      candidate['armStyle'] = armStyle;
    } else if (!lockedSet.has('frameStyle')) {
      frameStyle = 'upholstered';
      candidate['frameStyle'] = frameStyle;
    }
  }
  if (frameStyle !== 'upholstered' && !lockedSet.has('layout')) {
    candidate['layout'] = 'standard';
  }
  const layout =
    frameStyle === 'upholstered' &&
    (candidate['layout'] === 'chaise-left' ||
      candidate['layout'] === 'chaise-right' ||
      candidate['layout'] === 'sectional-l')
      ? candidate['layout']
      : 'standard';
  if (frameStyle !== 'bamboo' && frameStyle !== 'wood-frame' && !lockedSet.has('hasCushions')) {
    candidate['hasCushions'] = true;
  }
  let seatCount = typeof candidate['seatCount'] === 'number' ? Math.round(candidate['seatCount']) : 3;
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 2.1;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.9;
  let seatH = typeof candidate['seatHeightMeters'] === 'number' ? candidate['seatHeightMeters'] : 0.44;
  let backH = typeof candidate['backHeightMeters'] === 'number' ? candidate['backHeightMeters'] : 0.82;
  let legH = typeof candidate['legHeightMeters'] === 'number' ? candidate['legHeightMeters'] : 0.14;
  let armW = armStyle === 'armless' ? 0 : typeof candidate['armWidthMeters'] === 'number' ? candidate['armWidthMeters'] : 0.15;

  if (seatH < legH + 0.14) {
    if (!lockedSet.has('legHeightMeters')) {
      legH = Math.max(0.04, Math.floor((seatH - 0.15) * 100) / 100);
      candidate['legHeightMeters'] = legH;
    } else if (!lockedSet.has('seatHeightMeters')) {
      seatH = Math.min(0.52, Math.ceil((legH + 0.15) * 100) / 100);
      candidate['seatHeightMeters'] = seatH;
    }
  }

  if (backH < seatH + 0.24) {
    if (!lockedSet.has('backHeightMeters')) {
      backH = Math.min(1.05, Math.ceil((seatH + 0.26) * 50) / 50);
      candidate['backHeightMeters'] = backH;
    } else if (!lockedSet.has('seatHeightMeters')) {
      seatH = Math.max(0.36, Math.floor((backH - 0.25) * 100) / 100);
      candidate['seatHeightMeters'] = seatH;
    }
  }

  if (armStyle !== 'armless' && (width - 2 * armW) / seatCount < 0.44 && !lockedSet.has('armWidthMeters')) {
    const maxArmW = Math.floor(((width - seatCount * 0.44) / 2) * 100) / 100;
    if (maxArmW >= 0.08) {
      armW = Math.min(0.28, maxArmW);
      candidate['armWidthMeters'] = armW;
    }
  }

  while (seatCount > 2 && !lockedSet.has('seatCount') && (width - 2 * armW) / seatCount < 0.44) {
    seatCount -= 1;
    candidate['seatCount'] = seatCount;
  }

  if ((width - 2 * armW) / seatCount < 0.44 && !lockedSet.has('widthMeters')) {
    width = Math.min(3.2, Math.ceil((seatCount * 0.46 + 2 * armW) * 20) / 20);
    candidate['widthMeters'] = width;
  }

  if (layout !== 'standard') {
    const curChaise =
      typeof candidate['chaiseLengthMeters'] === 'number' ? candidate['chaiseLengthMeters'] : 1.55;
    if (curChaise < depth + 0.25) {
      if (!lockedSet.has('chaiseLengthMeters')) {
        candidate['chaiseLengthMeters'] = Math.min(2.0, Math.ceil((depth + 0.3) * 20) / 20);
      } else if (!lockedSet.has('depthMeters')) {
        depth = Math.max(0.75, Math.floor((curChaise - 0.26) * 50) / 50);
        candidate['depthMeters'] = depth;
      }
    }
  }
}

export function repairBedCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let layout =
    candidate['bedLayout'] === 'single' ||
    candidate['bedLayout'] === 'bunk' ||
    candidate['bedLayout'] === 'platform' ||
    candidate['bedLayout'] === 'canopy'
      ? candidate['bedLayout']
      : 'double';
  const headboardStyle =
    typeof candidate['headboardStyle'] === 'string' ? candidate['headboardStyle'] : 'panel';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.6;
  let bedH = typeof candidate['bedHeightMeters'] === 'number' ? candidate['bedHeightMeters'] : 0.34;
  let legH = typeof candidate['legHeightMeters'] === 'number' ? candidate['legHeightMeters'] : 0.16;
  let mattressT =
    typeof candidate['mattressThicknessMeters'] === 'number'
      ? candidate['mattressThicknessMeters']
      : 0.22;
  let headboardH =
    typeof candidate['headboardHeightMeters'] === 'number'
      ? candidate['headboardHeightMeters']
      : 1.08;
  let bunkH = typeof candidate['bunkHeightMeters'] === 'number' ? candidate['bunkHeightMeters'] : 1.38;
  let canopyH =
    typeof candidate['canopyHeightMeters'] === 'number' ? candidate['canopyHeightMeters'] : 2.08;
  let hasStorageDrawers = candidate['hasStorageDrawers'] === true;
  let pillowCount =
    typeof candidate['pillowCount'] === 'number' ? Math.round(candidate['pillowCount']) : 2;

  if (layout === 'single' && !lockedSet.has('widthMeters') && width > 1.25) {
    width = 1.0;
    candidate['widthMeters'] = width;
  } else if (layout === 'bunk' && !lockedSet.has('widthMeters') && width > 1.35) {
    width = 1.0;
    candidate['widthMeters'] = width;
  } else if ((layout === 'double' || layout === 'canopy') && !lockedSet.has('widthMeters') && width < 1.35) {
    width = 1.55;
    candidate['widthMeters'] = width;
  }

  if (layout === 'platform' && !lockedSet.has('bedHeightMeters') && bedH > 0.34) {
    bedH = 0.24;
    candidate['bedHeightMeters'] = bedH;
  }

  if (hasStorageDrawers && (layout === 'platform' || layout === 'bunk')) {
    if (!lockedSet.has('hasStorageDrawers')) {
      hasStorageDrawers = false;
      candidate['hasStorageDrawers'] = false;
    } else if (!lockedSet.has('bedLayout')) {
      layout = 'double';
      candidate['bedLayout'] = 'double';
    }
  }

  if (hasStorageDrawers && layout !== 'platform' && layout !== 'bunk') {
    if (!lockedSet.has('legHeightMeters') && legH > 0.12) {
      legH = 0.1;
      candidate['legHeightMeters'] = legH;
    }
    const minDrawerBedH = Math.max(0.36, legH + 0.22);
    if (bedH < minDrawerBedH) {
      if (!lockedSet.has('bedHeightMeters')) {
        bedH = Math.min(0.56, Math.ceil(minDrawerBedH * 50) / 50);
        candidate['bedHeightMeters'] = bedH;
      } else if (!lockedSet.has('legHeightMeters') && bedH >= 0.36) {
        legH = Math.max(0.04, Math.floor((bedH - 0.22) * 50) / 50);
        candidate['legHeightMeters'] = legH;
      } else if (!lockedSet.has('hasStorageDrawers')) {
        hasStorageDrawers = false;
        candidate['hasStorageDrawers'] = false;
      }
    }
  }

  if (layout !== 'platform' && bedH < legH + 0.08) {
    if (!lockedSet.has('legHeightMeters')) {
      legH = Math.max(0.04, Math.floor((bedH - 0.09) * 50) / 50);
      candidate['legHeightMeters'] = legH;
    } else if (!lockedSet.has('bedHeightMeters')) {
      bedH = Math.min(0.56, Math.ceil((legH + 0.09) * 50) / 50);
      candidate['bedHeightMeters'] = bedH;
    }
  }

  const mattressTopY = bedH + mattressT;
  if (headboardStyle !== 'none' && headboardH < mattressTopY + 0.14) {
    if (!lockedSet.has('headboardHeightMeters')) {
      headboardH = Math.min(1.55, Math.ceil((mattressTopY + 0.18) * 50) / 50);
      candidate['headboardHeightMeters'] = headboardH;
    } else if (!lockedSet.has('mattressThicknessMeters')) {
      mattressT = Math.max(0.12, Math.floor((headboardH - bedH - 0.15) * 50) / 50);
      candidate['mattressThicknessMeters'] = mattressT;
    }
  }

  const updatedTopY = bedH + mattressT;
  if (layout === 'bunk' && bunkH < updatedTopY + 0.62) {
    if (!lockedSet.has('bunkHeightMeters')) {
      bunkH = Math.min(1.65, Math.ceil((updatedTopY + 0.66) * 50) / 50);
      candidate['bunkHeightMeters'] = bunkH;
    } else if (!lockedSet.has('bedHeightMeters')) {
      bedH = Math.max(0.18, Math.floor((bunkH - mattressT - 0.64) * 50) / 50);
      candidate['bedHeightMeters'] = bedH;
    }
  }

  if (layout === 'canopy' && canopyH < updatedTopY + 1.25) {
    if (!lockedSet.has('canopyHeightMeters')) {
      canopyH = Math.min(2.28, Math.ceil((updatedTopY + 1.26) * 50) / 50);
      candidate['canopyHeightMeters'] = canopyH;
    } else if (!lockedSet.has('bedHeightMeters')) {
      bedH = Math.max(0.18, Math.floor((canopyH - mattressT - 1.26) * 50) / 50);
      candidate['bedHeightMeters'] = bedH;
    }
  }

  while (pillowCount > 1 && !lockedSet.has('pillowCount') && width / pillowCount < 0.36) {
    pillowCount -= 1;
    candidate['pillowCount'] = pillowCount;
  }
  if (width / pillowCount < 0.36 && !lockedSet.has('widthMeters')) {
    width = Math.min(2.2, Math.ceil((pillowCount * 0.38) * 20) / 20);
    candidate['widthMeters'] = width;
  }
}

export function repairDeskCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let deskStyle = typeof candidate['deskStyle'] === 'string' ? candidate['deskStyle'] : 'pedestal-right';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.4;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.68;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.75;
  let topT =
    typeof candidate['topThicknessMeters'] === 'number' ? candidate['topThicknessMeters'] : 0.032;
  let bevel = typeof candidate['bevelMeters'] === 'number' ? candidate['bevelMeters'] : 0.004;
  let pedW =
    typeof candidate['pedestalWidthMeters'] === 'number' ? candidate['pedestalWidthMeters'] : 0.4;
  let returnLen =
    typeof candidate['returnLengthMeters'] === 'number' ? candidate['returnLengthMeters'] : 1.25;

  if (deskStyle !== 'standing-sit-stand' && height > 0.86) {
    if (!lockedSet.has('heightMeters')) {
      height = 0.76;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('deskStyle')) {
      deskStyle = 'standing-sit-stand';
      candidate['deskStyle'] = deskStyle;
    }
  }

  if (height - topT < 0.58) {
    if (!lockedSet.has('heightMeters')) {
      const maxH = deskStyle === 'standing-sit-stand' ? 1.18 : 0.85;
      height = Math.min(maxH, Math.ceil((topT + 0.6) * 100) / 100);
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('topThicknessMeters')) {
      topT = Math.max(0.02, Math.floor((height - 0.59) * 250) / 250);
      candidate['topThicknessMeters'] = topT;
    }
  }

  if (bevel > topT * 0.42 && !lockedSet.has('bevelMeters')) {
    bevel = Math.max(0.0, Math.floor(topT * 0.4 * 500) / 500);
    candidate['bevelMeters'] = bevel;
  }

  if (computeDeskKneeClearanceWidth(deskStyle, width, pedW) < 0.5) {
    if (hasDeskPedestal(deskStyle) && !lockedSet.has('pedestalWidthMeters')) {
      const maxPedW =
        deskStyle === 'double-pedestal'
          ? (width - 0.56) * 0.5
          : width - 0.6;
      if (maxPedW >= 0.3) {
        pedW = Math.min(0.52, Math.floor(maxPedW * 50) / 50);
        candidate['pedestalWidthMeters'] = pedW;
      }
    }
    if (computeDeskKneeClearanceWidth(deskStyle, width, pedW) < 0.5 && !lockedSet.has('widthMeters')) {
      const neededW =
        deskStyle === 'double-pedestal'
          ? pedW * 2 + 0.56
          : hasDeskPedestal(deskStyle)
            ? pedW + 0.62
            : 0.9;
      width = Math.min(2.2, Math.ceil(neededW * 20) / 20);
      candidate['widthMeters'] = width;
    }
  }

  if (deskStyle === 'l-shaped' && returnLen < depth + 0.25) {
    if (!lockedSet.has('returnLengthMeters')) {
      returnLen = Math.min(1.75, Math.ceil((depth + 0.3) * 20) / 20);
      candidate['returnLengthMeters'] = returnLen;
    } else if (!lockedSet.has('depthMeters')) {
      depth = Math.max(0.5, Math.floor((returnLen - 0.26) * 50) / 50);
      candidate['depthMeters'] = depth;
    }
  }

  if (candidate['hasHutch'] === true && (deskStyle === 'l-shaped' || deskStyle === 'standing-sit-stand')) {
    if (!lockedSet.has('hasHutch')) {
      candidate['hasHutch'] = false;
    } else if (!lockedSet.has('deskStyle')) {
      deskStyle = 'pedestal-right';
      candidate['deskStyle'] = deskStyle;
    }
  }

  if (candidate['hasHutch'] === true && width < 1.0) {
    if (!lockedSet.has('widthMeters')) {
      width = 1.2;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('hasHutch')) {
      candidate['hasHutch'] = false;
    }
  }
}

export function repairStoolCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const style = typeof candidate['stoolStyle'] === 'string' ? candidate['stoolStyle'] : 'four-legs';
  let seatH = typeof candidate['seatHeightMeters'] === 'number' ? candidate['seatHeightMeters'] : 0.72;
  let seatD = typeof candidate['seatDiameterMeters'] === 'number' ? candidate['seatDiameterMeters'] : 0.36;
  let seatT = typeof candidate['seatThicknessMeters'] === 'number' ? candidate['seatThicknessMeters'] : 0.04;
  let footRatio =
    typeof candidate['footrestHeightRatio'] === 'number' ? candidate['footrestHeightRatio'] : 0.32;

  if (style === 'drafting-screw' && candidate['seatShape'] === 'saddle' && !lockedSet.has('seatShape')) {
    candidate['seatShape'] = 'round';
  }

  if (candidate['seatShape'] === 'tractor' && seatD < 0.34) {
    if (!lockedSet.has('seatDiameterMeters')) {
      seatD = 0.38;
      candidate['seatDiameterMeters'] = seatD;
    } else if (!lockedSet.has('seatShape')) {
      candidate['seatShape'] = 'round';
    }
  }

  if (seatT > seatH * 0.25) {
    if (!lockedSet.has('seatThicknessMeters')) {
      seatT = Math.max(0.025, Math.floor(seatH * 0.22 * 200) / 200);
      candidate['seatThicknessMeters'] = seatT;
    } else if (!lockedSet.has('seatHeightMeters')) {
      seatH = Math.min(0.86, Math.ceil((seatT / 0.22) * 50) / 50);
      candidate['seatHeightMeters'] = seatH;
    }
  }

  if (candidate['hasFootrest'] !== false) {
    const legSpan = Math.max(0.24, seatH - seatT);
    const minRatio = Math.min(0.44, Math.max(0.22, Math.ceil((0.095 / legSpan) * 50) / 50));
    const maxRatio = Math.max(minRatio, Math.min(0.46, Math.floor(((legSpan - 0.17) / legSpan) * 50) / 50));
    if ((footRatio < minRatio || footRatio > maxRatio) && !lockedSet.has('footrestHeightRatio')) {
      footRatio = Math.max(minRatio, Math.min(maxRatio, footRatio));
      candidate['footrestHeightRatio'] = footRatio;
    }
    if (legSpan - legSpan * footRatio < 0.16 && !lockedSet.has('seatHeightMeters')) {
      seatH = Math.min(0.86, Math.max(seatH, 0.54));
      candidate['seatHeightMeters'] = seatH;
    }
  }

  if (candidate['hasLowBack'] === true && seatD < 0.31) {
    if (!lockedSet.has('seatDiameterMeters')) {
      seatD = 0.34;
      candidate['seatDiameterMeters'] = seatD;
    } else if (!lockedSet.has('hasLowBack')) {
      candidate['hasLowBack'] = false;
    }
  }
}

export function repairArmchairCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const style = typeof candidate['armchairStyle'] === 'string' ? candidate['armchairStyle'] : 'club';
  const base = typeof candidate['baseStyle'] === 'string' ? candidate['baseStyle'] : 'tapered-wood';
  let seatH = typeof candidate['seatHeightMeters'] === 'number' ? candidate['seatHeightMeters'] : 0.44;
  let backH = typeof candidate['backHeightMeters'] === 'number' ? candidate['backHeightMeters'] : 0.86;
  let legH = typeof candidate['legHeightMeters'] === 'number' ? candidate['legHeightMeters'] : 0.16;

  if (base === 'bun-feet' && legH > 0.14 && !lockedSet.has('legHeightMeters')) {
    legH = 0.1;
    candidate['legHeightMeters'] = legH;
  }

  if (seatH < legH + 0.15) {
    if (!lockedSet.has('legHeightMeters')) {
      legH = Math.max(0.06, Math.floor((seatH - 0.16) * 100) / 100);
      candidate['legHeightMeters'] = legH;
    } else if (!lockedSet.has('seatHeightMeters')) {
      seatH = Math.min(0.5, Math.ceil((legH + 0.16) * 100) / 100);
      candidate['seatHeightMeters'] = seatH;
    }
  }

  const minBackH = Math.max(
    seatH + 0.3,
    style === 'wingback' ? 0.96 : style === 'egg-pod' ? 0.98 : 0.74,
  );
  if (backH < minBackH) {
    if (!lockedSet.has('backHeightMeters')) {
      backH = Math.min(1.14, Math.ceil(minBackH * 50) / 50);
      candidate['backHeightMeters'] = backH;
    } else if (!lockedSet.has('seatHeightMeters')) {
      seatH = Math.max(0.36, Math.floor((backH - 0.3) * 100) / 100);
      candidate['seatHeightMeters'] = seatH;
    }
  }
}

export function repairNightstandCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  let style = typeof candidate['nightstandStyle'] === 'string' ? candidate['nightstandStyle'] : 'cubby-drawer';
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.56;
  let legH =
    style === 'wall-floating'
      ? 0
      : typeof candidate['legHeightMeters'] === 'number'
        ? candidate['legHeightMeters']
        : 0.16;
  let drawers = typeof candidate['drawerCount'] === 'number' ? Math.round(candidate['drawerCount']) : 1;
  let hasLowerShelf = candidate['hasLowerShelf'] === true;

  if (style === 'wall-floating') {
    if (height > 0.4 && !lockedSet.has('heightMeters')) {
      height = 0.28;
      candidate['heightMeters'] = height;
    }
  } else if (height < 0.38 && !lockedSet.has('heightMeters')) {
    height = 0.48;
    candidate['heightMeters'] = height;
  }

  if (style === 'plinth-modern' && legH > 0.11 && !lockedSet.has('legHeightMeters')) {
    legH = 0.06;
    candidate['legHeightMeters'] = legH;
  }

  if (style === 'metal-frame' && drawers > 2) {
    if (!lockedSet.has('drawerCount')) {
      drawers = 2;
      candidate['drawerCount'] = drawers;
    } else if (!lockedSet.has('nightstandStyle')) {
      style = 'drawers-legs';
      candidate['nightstandStyle'] = style;
    }
  }

  if ((style === 'wall-floating' || style === 'plinth-modern') && hasLowerShelf) {
    if (!lockedSet.has('hasLowerShelf')) {
      hasLowerShelf = false;
      candidate['hasLowerShelf'] = false;
    } else if (!lockedSet.has('nightstandStyle')) {
      style = 'drawers-legs';
      candidate['nightstandStyle'] = style;
      legH = typeof candidate['legHeightMeters'] === 'number' ? candidate['legHeightMeters'] : 0.16;
    }
  }

  if (hasLowerShelf && legH < 0.12) {
    if (!lockedSet.has('legHeightMeters') && style !== 'plinth-modern' && style !== 'wall-floating') {
      legH = 0.15;
      candidate['legHeightMeters'] = legH;
    } else if (!lockedSet.has('hasLowerShelf')) {
      hasLowerShelf = false;
      candidate['hasLowerShelf'] = false;
    }
  }

  const cubbyReserve = style === 'cubby-drawer' ? 0.14 : 0;
  const computePerDrawer = (): number => (height - legH - 0.04 - cubbyReserve) / Math.max(1, drawers);

  while (drawers > 1 && !lockedSet.has('drawerCount') && computePerDrawer() < 0.1) {
    drawers -= 1;
    candidate['drawerCount'] = drawers;
  }

  if (computePerDrawer() < 0.1 && style !== 'wall-floating' && !lockedSet.has('legHeightMeters')) {
    const minLeg = hasLowerShelf ? 0.12 : 0.05;
    legH = Math.max(minLeg, Math.min(legH, 0.12));
    candidate['legHeightMeters'] = legH;
  }

  if (computePerDrawer() < 0.1 && !lockedSet.has('heightMeters')) {
    const needed = legH + 0.04 + cubbyReserve + drawers * 0.11;
    const maxH = style === 'wall-floating' ? 0.4 : 0.72;
    height = Math.min(maxH, Math.ceil(needed * 50) / 50);
    candidate['heightMeters'] = height;
  }
}

export function repairDresserCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const rawStyle = candidate['dresserStyle'];
  let style: DresserStyle =
    rawStyle === 'double-column' || rawStyle === 'split-top' || rawStyle === 'triple-column'
      ? rawStyle
      : 'single-column';
  const baseStyle =
    typeof candidate['baseStyle'] === 'string' ? candidate['baseStyle'] : 'tapered-legs';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.1;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.86;
  let legH = typeof candidate['legHeightMeters'] === 'number' ? candidate['legHeightMeters'] : 0.12;
  let drawers = typeof candidate['drawerCount'] === 'number' ? Math.round(candidate['drawerCount']) : 4;
  const hasMirror = candidate['hasMirror'] === true;

  if (computeDresserDrawerFaceWidthMeters(width, style) < DRESSER_MIN_DRAWER_FACE_WIDTH_METERS) {
    if (!lockedSet.has('widthMeters')) {
      const cols = style === 'triple-column' ? 3 : 2;
      const minW =
        DRESSER_MIN_DRAWER_FACE_WIDTH_METERS * cols +
        DRESSER_TOP_OVERHANG_METERS * 2 +
        DRESSER_PANEL_THICKNESS_METERS * (cols + 1) +
        DRESSER_DRAWER_GAP_METERS * 2 * cols +
        0.02;
      width = Math.min(2.0, Math.ceil(minW * 50) / 50);
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('dresserStyle')) {
      style = 'single-column';
      candidate['dresserStyle'] = style;
    }
  }

  const minFaceH = 0.12;
  const faceHeight = (): number =>
    computeDresserDrawerFaceHeightMeters(height, legH, resolveDresserRowCount(style, drawers));

  if (!lockedSet.has('drawerCount')) {
    if (style === 'triple-column' && drawers % 3 !== 0) {
      drawers = drawers <= 4 ? 3 : drawers <= 7 ? 6 : 9;
      candidate['drawerCount'] = drawers;
    } else if (style === 'double-column' && drawers % 2 !== 0) {
      drawers = drawers >= 5 ? drawers - 1 : drawers + 1;
      candidate['drawerCount'] = drawers;
    }
    if (style === 'split-top' && drawers < 3) {
      drawers = 3;
      candidate['drawerCount'] = drawers;
    }

    const minDrawers = style === 'triple-column' ? 3 : style === 'double-column' ? 4 : 3;
    const stepDrawers = style === 'triple-column' ? 3 : style === 'double-column' ? 2 : 1;
    while (drawers - stepDrawers >= minDrawers && faceHeight() < minFaceH) {
      drawers -= stepDrawers;
      candidate['drawerCount'] = drawers;
    }
  }

  if (baseStyle === 'recessed-plinth' && legH > 0.11 && !lockedSet.has('legHeightMeters')) {
    legH = 0.08;
    candidate['legHeightMeters'] = legH;
  }

  if (hasMirror && height > 1.08) {
    if (!lockedSet.has('heightMeters')) {
      const targetH = 1.04;
      const rows = resolveDresserRowCount(style, drawers);
      if (computeDresserDrawerFaceHeightMeters(targetH, legH, rows) >= minFaceH) {
        height = targetH;
        candidate['heightMeters'] = height;
      } else if (!lockedSet.has('hasMirror')) {
        candidate['hasMirror'] = false;
      }
    } else if (!lockedSet.has('hasMirror')) {
      candidate['hasMirror'] = false;
    }
  }

  if (faceHeight() < minFaceH && !lockedSet.has('legHeightMeters')) {
    legH = 0.04;
    candidate['legHeightMeters'] = legH;
  }

  if (faceHeight() < minFaceH && !lockedSet.has('heightMeters')) {
    const rows = resolveDresserRowCount(style, drawers);
    const needed =
      legH +
      DRESSER_TOP_THICKNESS_METERS +
      DRESSER_PANEL_THICKNESS_METERS +
      rows * minFaceH +
      DRESSER_DRAWER_GAP_METERS * (rows + 1);
    const maxH = candidate['hasMirror'] === true ? 1.08 : 1.4;
    height = Math.min(maxH, Math.ceil(needed * 50) / 50);
    candidate['heightMeters'] = height;
  }
}

export function repairOttomanCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const rawStyle = candidate['ottomanStyle'];
  const style: OttomanStyle =
    rawStyle === 'round' || rawStyle === 'storage-chest' || rawStyle === 'bench-long'
      ? rawStyle
      : 'cube';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 0.6;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.6;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.42;
  let legH = typeof candidate['legHeightMeters'] === 'number' ? candidate['legHeightMeters'] : 0.1;
  const lidOpen = typeof candidate['lidOpenDegrees'] === 'number' ? candidate['lidOpenDegrees'] : 0;

  if (style === 'round' && !lockedSet.has('depthMeters') && Math.abs(width - depth) > 0.005) {
    depth = width;
    candidate['depthMeters'] = depth;
  }

  if (style === 'storage-chest') {
    if (width < OTTOMAN_MIN_CHEST_WIDTH_METERS && !lockedSet.has('widthMeters')) {
      width = OTTOMAN_MIN_CHEST_WIDTH_METERS;
      candidate['widthMeters'] = width;
    }
    if (depth < OTTOMAN_MIN_CHEST_DEPTH_METERS && !lockedSet.has('depthMeters')) {
      depth = OTTOMAN_MIN_CHEST_DEPTH_METERS;
      candidate['depthMeters'] = depth;
    }
  }

  if (style === 'bench-long') {
    const requiredW = Math.max(OTTOMAN_MIN_BENCH_WIDTH_METERS, depth + 0.26);
    if (width < requiredW && !lockedSet.has('widthMeters')) {
      width = Math.min(1.45, Math.ceil(requiredW * 50) / 50);
      candidate['widthMeters'] = width;
    }
    if (width < depth + 0.25 && !lockedSet.has('depthMeters')) {
      depth = Math.max(0.4, Math.floor((width - 0.26) * 50) / 50);
      candidate['depthMeters'] = depth;
    }
  }

  if (candidate['hasServingTray'] === true && style === 'storage-chest' && lidOpen > 1) {
    if (!lockedSet.has('hasServingTray')) {
      candidate['hasServingTray'] = false;
    } else if (!lockedSet.has('lidOpenDegrees')) {
      candidate['lidOpenDegrees'] = 0;
    }
  }

  // Keep a safety margin above the semantic minimum so rounding never lands below it.
  const minBodyH = OTTOMAN_MIN_BODY_HEIGHT_METERS + 0.02;
  if (height - legH < minBodyH && !lockedSet.has('legHeightMeters')) {
    legH = 0.04;
    candidate['legHeightMeters'] = legH;
  }
  if (height - legH < minBodyH && !lockedSet.has('heightMeters')) {
    height = Math.min(0.6, Math.ceil((legH + minBodyH) * 50) / 50);
    candidate['heightMeters'] = height;
  }
}

export function repairCounterCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const rawStyle = candidate['counterStyle'];
  let style: CounterStyle =
    rawStyle === 'bar' ||
    rawStyle === 'reception' ||
    rawStyle === 'l-corner' ||
    rawStyle === 'waterfall-island'
      ? rawStyle
      : 'kitchen';
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.6;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 0.92;
  let returnLen =
    typeof candidate['returnLengthMeters'] === 'number' ? candidate['returnLengthMeters'] : 1.2;
  let topT =
    typeof candidate['topThicknessMeters'] === 'number' ? candidate['topThicknessMeters'] : 0.04;
  let overhang =
    typeof candidate['topOverhangMeters'] === 'number' ? candidate['topOverhangMeters'] : 0.06;
  let toeKickH =
    typeof candidate['toeKickHeightMeters'] === 'number' ? candidate['toeKickHeightMeters'] : 0.1;
  let shelfCount =
    typeof candidate['shelfCount'] === 'number' ? Math.round(candidate['shelfCount']) : 2;
  let hasDrawerBank = candidate['hasDrawerBank'] === true;

  if (overhang > depth * 0.45) {
    if (!lockedSet.has('topOverhangMeters')) {
      overhang = Math.max(0.02, Math.floor(depth * 0.42 * 100) / 100);
      candidate['topOverhangMeters'] = overhang;
    } else if (!lockedSet.has('depthMeters')) {
      depth = Math.min(0.95, Math.ceil((overhang / 0.43) * 20) / 20);
      candidate['depthMeters'] = depth;
    }
  }

  if (style === 'reception' && height < COUNTER_MIN_RECEPTION_HEIGHT_METERS) {
    if (!lockedSet.has('heightMeters')) {
      height = 0.98;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('counterStyle')) {
      style = 'kitchen';
      candidate['counterStyle'] = style;
    }
  }

  if (style === 'reception' && !lockedSet.has('hasFootRail')) {
    candidate['hasFootRail'] = false;
  }

  if (style === 'reception' && candidate['hasSneezeGuard'] === true) {
    if (!lockedSet.has('hasSneezeGuard')) {
      candidate['hasSneezeGuard'] = false;
    } else if (!lockedSet.has('counterStyle')) {
      style = 'bar';
      candidate['counterStyle'] = style;
    }
  }

  if (style === 'l-corner' && returnLen < depth + 0.3) {
    if (!lockedSet.has('returnLengthMeters')) {
      returnLen = Math.min(1.8, Math.ceil((depth + 0.32) * 20) / 20);
      candidate['returnLengthMeters'] = returnLen;
    } else if (!lockedSet.has('depthMeters')) {
      depth = Math.max(0.45, Math.floor((returnLen - 0.31) * 20) / 20);
      candidate['depthMeters'] = depth;
    }
  }

  const gap = (): number =>
    computeCounterShelfGapMeters(style, height, toeKickH, topT, shelfCount, hasDrawerBank);

  while (shelfCount > 1 && !lockedSet.has('shelfCount') && gap() < COUNTER_MIN_SHELF_GAP_METERS) {
    shelfCount -= 1;
    candidate['shelfCount'] = shelfCount;
  }

  if (gap() < COUNTER_MIN_SHELF_GAP_METERS && hasDrawerBank && !lockedSet.has('hasDrawerBank')) {
    hasDrawerBank = false;
    candidate['hasDrawerBank'] = false;
  }

  if (gap() < COUNTER_MIN_SHELF_GAP_METERS && !lockedSet.has('toeKickHeightMeters')) {
    toeKickH = 0.06;
    candidate['toeKickHeightMeters'] = toeKickH;
  }

  if (gap() < COUNTER_MIN_SHELF_GAP_METERS && !lockedSet.has('topThicknessMeters')) {
    topT = 0.025;
    candidate['topThicknessMeters'] = topT;
  }

  if (gap() < COUNTER_MIN_SHELF_GAP_METERS && !lockedSet.has('heightMeters') && style !== 'reception') {
    height = Math.min(1.2, Math.max(height, 1.04));
    candidate['heightMeters'] = height;
  }
}

export function repairWardrobeRackCandidate(
  candidate: Record<string, ParameterValue>,
  lockedSet: ReadonlySet<string>,
): void {
  const rawStyle = candidate['rackStyle'];
  let style: WardrobeRackStyle =
    rawStyle === 'double-rail' ||
    rawStyle === 'a-frame' ||
    rawStyle === 'boutique-arch' ||
    rawStyle === 'side-ladder-shelf'
      ? rawStyle
      : 'single-rail';
  let width = typeof candidate['widthMeters'] === 'number' ? candidate['widthMeters'] : 1.1;
  let depth = typeof candidate['depthMeters'] === 'number' ? candidate['depthMeters'] : 0.48;
  let height = typeof candidate['heightMeters'] === 'number' ? candidate['heightMeters'] : 1.58;
  let hangers =
    typeof candidate['hangerCount'] === 'number' ? Math.round(candidate['hangerCount']) : 3;
  const hasShelf = candidate['hasBottomShelf'] !== false;

  if (style === 'side-ladder-shelf' && width < WARDROBE_RACK_MIN_LADDER_WIDTH_METERS) {
    if (!lockedSet.has('widthMeters')) {
      width = WARDROBE_RACK_MIN_LADDER_WIDTH_METERS;
      candidate['widthMeters'] = width;
    } else if (!lockedSet.has('rackStyle')) {
      style = 'single-rail';
      candidate['rackStyle'] = style;
    }
  }

  if (candidate['hasTopShelf'] === true && (style === 'a-frame' || style === 'boutique-arch')) {
    if (!lockedSet.has('hasTopShelf')) {
      candidate['hasTopShelf'] = false;
    } else if (!lockedSet.has('rackStyle')) {
      style = 'single-rail';
      candidate['rackStyle'] = style;
    }
  }

  if (style === 'double-rail' && depth < WARDROBE_RACK_MIN_DOUBLE_RAIL_DEPTH_METERS) {
    if (!lockedSet.has('depthMeters')) {
      depth = 0.46;
      candidate['depthMeters'] = depth;
    } else if (!lockedSet.has('rackStyle')) {
      style = 'single-rail';
      candidate['rackStyle'] = style;
    }
  }

  if (
    style === 'double-rail' &&
    hasShelf &&
    height < WARDROBE_RACK_MIN_DOUBLE_RAIL_HEIGHT_METERS
  ) {
    if (!lockedSet.has('heightMeters')) {
      height = 1.45;
      candidate['heightMeters'] = height;
    } else if (!lockedSet.has('hasBottomShelf')) {
      candidate['hasBottomShelf'] = false;
    }
  }

  const hangerPitch = (): number => {
    const railSpanW =
      style === 'side-ladder-shelf'
        ? Math.max(0.24, width * 0.62 - 0.1)
        : Math.max(0.2, width - 0.14);
    return railSpanW / Math.max(1, hangers);
  };
  while (
    hangers > 0 &&
    !lockedSet.has('hangerCount') &&
    hangerPitch() < WARDROBE_RACK_MIN_HANGER_PITCH_METERS
  ) {
    hangers -= 1;
    candidate['hangerCount'] = hangers;
  }

  if (
    hangers > 0 &&
    hangerPitch() < WARDROBE_RACK_MIN_HANGER_PITCH_METERS &&
    !lockedSet.has('widthMeters')
  ) {
    const requiredSpan = hangers * (WARDROBE_RACK_MIN_HANGER_PITCH_METERS + 0.005);
    const neededW =
      style === 'side-ladder-shelf'
        ? (requiredSpan + 0.1) / 0.62
        : requiredSpan + 0.14;
    width = Math.min(1.8, Math.ceil(neededW * 20) / 20);
    candidate['widthMeters'] = width;
  }
}



