import {
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushQuad,
  pushTriangle,
  pushVertex,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
} from '../../../model/assets/contract';
import type { MonitorParameters } from '../../../model/families/electronics/monitor';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildDomedButtonMesh, buildLouverGrilleMesh } from '../../shared/detail-primitives';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
  type PanelContourKind,
} from '../../shared/panel';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

export interface DisplayHeadGeometry {
  readonly bodyMesh: MeshData;
  readonly bezelMesh: MeshData;
  readonly screenMesh: MeshData;
  readonly accentMesh: MeshData | null;
  readonly rearMountZ: number;
  readonly outerWidth: number;
  readonly outerHeight: number;
  readonly bottomLocalY: number;
  readonly topLocalY: number;
  readonly frontScreenZ: number;
}

/**
 * Helper to build an upright rectangular box centered at (cx, cy, cz) with size (sx, sy, sz).
 * Built using buildExtrudedPanelMesh (horizontal slab rotated or upright) for clean bevels
 * and zero winding ambiguity across all 4 artistic styles.
 */
export function buildBoxPanel(
  widthX: number,
  heightY: number,
  depthZ: number,
  cx: number,
  cy: number,
  cz: number,
  bevelMeters: number,
  lod: AssetLod,
  style: ArtisticStyleId,
  cornerRadius = 0,
): MeshData {
  const shape: PanelContourKind = cornerRadius > 0.001 ? 'rounded-rectangle' : 'rectangle';
  const raw = buildExtrudedPanelMesh({
    shape,
    widthMeters: Math.max(0.002, widthX),
    depthMeters: Math.max(0.002, depthZ),
    thicknessMeters: Math.max(0.002, heightY),
    bevelMeters,
    cornerRadiusMeters: cornerRadius,
    lod,
    style,
    yBottomMeters: -heightY * 0.5,
  });
  return translateMesh(raw, cx, cy, cz);
}

/**
 * Builds an upright rounded-front rectangle panel oriented in the XY plane
 * (extruded along Z from zBack to zFront).
 */
export function buildUprightPanel(
  widthX: number,
  heightY: number,
  depthZ: number,
  cx: number,
  cy: number,
  zBack: number,
  bevelMeters: number,
  lod: AssetLod,
  style: ArtisticStyleId,
  cornerRadius = 0,
): MeshData {
  const shape: PanelContourKind = cornerRadius > 0.001 ? 'rounded-rectangle' : 'rectangle';
  const raw = buildExtrudedPanelMesh({
    shape,
    widthMeters: Math.max(0.002, widthX),
    depthMeters: Math.max(0.002, heightY),
    thicknessMeters: Math.max(0.002, depthZ),
    bevelMeters,
    cornerRadiusMeters: cornerRadius,
    lod,
    style,
    yBottomMeters: 0,
  });
  // rotateMeshEulerXYZ(+PI/2, 0, 0): local (x, y, z) -> (x, -z, y); so y in [0, depthZ] maps to +Z in [0, depthZ]
  const upright = rotateMeshEulerXYZ(raw, Math.PI * 0.5, 0, 0);
  return translateMesh(upright, cx, cy, zBack);
}

/**
 * Builds a flat forward-facing (+Z) display screen mesh centered at (cx, cy, zFront)
 * with exact [0, 1] x [0, 1] UVs (top-left = (0, 1), bottom-right = (1, 0) for CanvasTexture).
 */
export function buildFlatScreenPlane(
  width: number,
  height: number,
  cx: number,
  cy: number,
  zFront: number,
): MeshData {
  const b = createMeshBuilder();
  const hw = width * 0.5;
  const hh = height * 0.5;
  const i0 = pushVertex(b, cx - hw, cy - hh, zFront, 0, 0, 1, 0, 0);
  const i1 = pushVertex(b, cx + hw, cy - hh, zFront, 0, 0, 1, 1, 0);
  const i2 = pushVertex(b, cx + hw, cy + hh, zFront, 0, 0, 1, 1, 1);
  const i3 = pushVertex(b, cx - hw, cy + hh, zFront, 0, 0, 1, 0, 1);
  pushQuad(b, i0, i1, i2, i3);
  return finalizeMesh(b);
}

/**
 * Builds a convex CRT glass dome (spherical pillow for classic/retro/atompunk CRTs,
 * or cylindrical horizontal arc for Sony Trinitron broadcast PVM monitors).
 * Center of the screen sits at (cx, cy), edge anchors at zEdge, apex bulges to zEdge + bulgeMeters.
 */
export function buildConvexCrtScreenMesh(
  width: number,
  height: number,
  cx: number,
  cy: number,
  zEdge: number,
  bulgeMeters: number,
  cylindricalOnly: boolean,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const uSegs = Math.max(4, Math.round(resolveCurveSegments(14, lod, style, 6)));
  const vSegs = cylindricalOnly
    ? 2
    : Math.max(4, Math.round(resolveCurveSegments(10, lod, style, 4)));
  const hw = width * 0.5;
  const hh = height * 0.5;
  const b = createMeshBuilder();

  const grid: number[][] = [];
  for (let iv = 0; iv <= vSegs; iv += 1) {
    const v = iv / vSegs;
    const sv = v * 2 - 1; // -1..+1
    const row: number[] = [];
    for (let iu = 0; iu <= uSegs; iu += 1) {
      const u = iu / uSegs;
      const su = u * 2 - 1; // -1..+1
      const x = cx + su * hw;
      const y = cy + sv * hh;
      const fx = Math.max(0, 1 - su * su * 0.92);
      const fy = cylindricalOnly ? 1 : Math.max(0, 1 - sv * sv * 0.92);
      const z = zEdge + bulgeMeters * fx * fy;

      const dzdx = (bulgeMeters * fy * (-1.84 * su)) / Math.max(hw, 0.02);
      const dzdy = cylindricalOnly
        ? 0
        : (bulgeMeters * fx * (-1.84 * sv)) / Math.max(hh, 0.02);
      const nLen = Math.hypot(-dzdx, -dzdy, 1) || 1;
      row.push(pushVertex(b, x, y, z, -dzdx / nLen, -dzdy / nLen, 1 / nLen, u, v));
    }
    grid.push(row);
  }

  for (let iv = 0; iv < vSegs; iv += 1) {
    const r0 = grid[iv];
    const r1 = grid[iv + 1];
    if (!r0 || !r1) continue;
    for (let iu = 0; iu < uSegs; iu += 1) {
      const i0 = r0[iu];
      const i1 = r0[iu + 1];
      const i2 = r1[iu + 1];
      const i3 = r1[iu];
      if (i0 !== undefined && i1 !== undefined && i2 !== undefined && i3 !== undefined) {
        pushQuad(b, i0, i1, i2, i3);
      }
    }
  }
  return finalizeMesh(b);
}

/**
 * Builds a 4-rail solid bezel frame around an inner rectangular cutout (screenW x screenH)
 * from zBack to zFront so the screen sits inside a real recessed aperture without Z-fighting.
 */
export function buildBezelFrameRails(
  screenW: number,
  screenH: number,
  sideBezel: number,
  topBezel: number,
  bottomBezel: number,
  cx: number,
  cy: number,
  zBack: number,
  depthZ: number,
  bevel: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const outerW = screenW + sideBezel * 2;
  const parts: MeshData[] = [
    // Top rail spanning full outer width
    buildUprightPanel(
      outerW,
      topBezel,
      depthZ,
      cx,
      cy + screenH * 0.5 + topBezel * 0.5,
      zBack,
      bevel,
      lod,
      style,
    ),
    // Bottom chin rail spanning full outer width
    buildUprightPanel(
      outerW,
      bottomBezel,
      depthZ,
      cx,
      cy - screenH * 0.5 - bottomBezel * 0.5,
      zBack,
      bevel,
      lod,
      style,
    ),
    // Left stile between top and bottom rails
    buildUprightPanel(
      sideBezel,
      screenH + 0.001,
      depthZ,
      cx - screenW * 0.5 - sideBezel * 0.5,
      cy,
      zBack,
      bevel,
      lod,
      style,
    ),
    // Right stile between top and bottom rails
    buildUprightPanel(
      sideBezel,
      screenH + 0.001,
      depthZ,
      cx + screenW * 0.5 + sideBezel * 0.5,
      cy,
      zBack,
      bevel,
      lod,
      style,
    ),
  ];
  return mergeMeshes(parts);
}

/**
 * Builds a closed manifold bezel aperture frame with rounded outer corners and optional
 * rounded inner aperture corners, bridging outer (outerW x outerH centered at (cx, outerCenterY))
 * to inner screen opening (screenW x screenH centered at (cx, screenCenterY)).
 */
export function buildRoundedBezelFrame(options: {
  readonly screenW: number;
  readonly screenH: number;
  readonly outerW: number;
  readonly outerH: number;
  readonly cx: number;
  readonly screenCenterY: number;
  readonly outerCenterY: number;
  readonly outerCornerR: number;
  readonly innerCornerR: number;
  readonly zBack: number;
  readonly depthZ: number;
  readonly bevel: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}): MeshData {
  const {
    screenW,
    screenH,
    outerW,
    outerH,
    cx,
    screenCenterY,
    outerCenterY,
    outerCornerR,
    innerCornerR,
    zBack,
    depthZ,
    bevel,
    lod,
    style,
  } = options;

  const isPs1 = style === 'retro-ps1';
  const cornerSegs = isPs1 ? 1 : lod === 2 ? 1 : lod === 1 ? 3 : 6;
  const zFront = zBack + depthZ;
  const minMargin = Math.min(
    (outerW - screenW) * 0.5,
    (outerH - screenH) * 0.5 - Math.abs(outerCenterY - screenCenterY),
  );
  const safeBevel =
    lod === 2 || isPs1 ? 0 : Math.max(0, Math.min(bevel, depthZ * 0.35, minMargin * 0.45));
  const zBevel = zFront - safeBevel;

  const sampleLoop = (
    w: number,
    h: number,
    cy: number,
    reqR: number,
  ): readonly { x: number; y: number; nx: number; ny: number }[] => {
    const hw = w * 0.5;
    const hh = h * 0.5;
    const r = Math.max(0.001, Math.min(reqR, hw * 0.48, hh * 0.48));
    const ix = hw - r;
    const iy = hh - r;
    const corners: readonly { qx: number; qy: number; a0: number }[] = [
      { qx: cx + ix, qy: cy + iy, a0: 0 },
      { qx: cx - ix, qy: cy + iy, a0: Math.PI * 0.5 },
      { qx: cx - ix, qy: cy - iy, a0: Math.PI },
      { qx: cx + ix, qy: cy - iy, a0: Math.PI * 1.5 },
    ];
    const pts: { x: number; y: number; nx: number; ny: number }[] = [];
    for (const c of corners) {
      for (let s = 0; s <= cornerSegs; s += 1) {
        const ang = c.a0 + (s / cornerSegs) * (Math.PI * 0.5);
        const nx = Math.cos(ang);
        const ny = Math.sin(ang);
        pts.push({ x: c.qx + nx * r, y: c.qy + ny * r, nx, ny });
      }
    }
    return pts;
  };

  const outerLoop = sampleLoop(outerW, outerH, outerCenterY, outerCornerR);
  const innerLoop = sampleLoop(screenW, screenH, screenCenterY, innerCornerR);
  const n = outerLoop.length;
  const b = createMeshBuilder();

  const outerBack: number[] = [];
  const outerBevel: number[] = [];
  const outerFront: number[] = [];
  const innerFront: number[] = [];
  const innerBack: number[] = [];

  for (let i = 0; i < n; i += 1) {
    const oPt = outerLoop[i];
    const iPt = innerLoop[i];
    if (!oPt || !iPt) continue;
    const u = i / n;
    outerBack.push(pushVertex(b, oPt.x, oPt.y, zBack, oPt.nx, oPt.ny, -0.35, u, 0));
    outerBevel.push(pushVertex(b, oPt.x, oPt.y, zBevel, oPt.nx, oPt.ny, 0.25, u, 0.8));
    outerFront.push(
      pushVertex(
        b,
        oPt.x - oPt.nx * safeBevel,
        oPt.y - oPt.ny * safeBevel,
        zFront,
        0,
        0,
        1,
        u,
        1,
      ),
    );
    innerFront.push(pushVertex(b, iPt.x, iPt.y, zFront, 0, 0, 1, u, 0));
    innerBack.push(pushVertex(b, iPt.x, iPt.y, zBack, -iPt.nx, -iPt.ny, -0.35, u, 1));
  }

  for (let i = 0; i < n; i += 1) {
    const j = (i + 1) % n;
    const ob0 = outerBack[i];
    const ob1 = outerBack[j];
    const om0 = outerBevel[i];
    const om1 = outerBevel[j];
    const of0 = outerFront[i];
    const of1 = outerFront[j];
    const if0 = innerFront[i];
    const if1 = innerFront[j];
    const ib0 = innerBack[i];
    const ib1 = innerBack[j];
    if (
      ob0 === undefined ||
      ob1 === undefined ||
      om0 === undefined ||
      om1 === undefined ||
      of0 === undefined ||
      of1 === undefined ||
      if0 === undefined ||
      if1 === undefined ||
      ib0 === undefined ||
      ib1 === undefined
    ) {
      continue;
    }
    // Outer side wall (+nx, +ny)
    pushQuad(b, ob0, ob1, om1, om0);
    // Optional front outer bevel chamfer
    if (safeBevel > 1e-5) {
      pushQuad(b, om0, om1, of1, of0);
    }
    // Front face (+Z)
    pushQuad(b, of0, of1, if1, if0);
    // Inner screen aperture recess wall (-nx, -ny)
    pushQuad(b, if0, if1, ib1, ib0);
    // Back face (-Z)
    pushQuad(b, ob0, ib0, ib1, ob1);
  }

  return finalizeMesh(b);
}

/**
 * Builds a 3-sided glare-shield hood (top brow + left & right tapered cheeks)
 * extending forward toward +Z from the front bezel face.
 */
function buildGlareShieldHood(
  outerW: number,
  outerH: number,
  centerY: number,
  zStart: number,
  hoodDepth: number,
  wallT: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : Math.min(0.002, wallT * 0.25);
  const topY = centerY + outerH * 0.5 - wallT * 0.5;
  const cheekH = outerH * 0.72;
  const cheekCenterY = centerY + outerH * 0.5 - cheekH * 0.5;
  const parts: MeshData[] = [
    buildBoxPanel(outerW, wallT, hoodDepth, 0, topY, zStart + hoodDepth * 0.5, bevel, lod, style),
    buildBoxPanel(
      wallT,
      cheekH,
      hoodDepth * 0.88,
      -outerW * 0.5 + wallT * 0.5,
      cheekCenterY,
      zStart + hoodDepth * 0.44,
      bevel,
      lod,
      style,
    ),
    buildBoxPanel(
      wallT,
      cheekH,
      hoodDepth * 0.88,
      outerW * 0.5 - wallT * 0.5,
      cheekCenterY,
      zStart + hoodDepth * 0.44,
      bevel,
      lod,
      style,
    ),
  ];
  return mergeMeshes(parts);
}

/**
 * Builds a multi-station lofted closed CRT rear shell tapering smoothly from the front
 * housing perimeter back to the narrower cathode-ray tube tail box.
 */
export interface LoftStation {
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly centerY: number;
  readonly cornerR: number;
}

export function buildLoftedCrtShell(
  stations: readonly LoftStation[],
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const b = createMeshBuilder();
  const isPs1 = style === 'retro-ps1';
  const cornerSegs = isPs1 ? 1 : lod === 2 ? 1 : lod === 1 ? 3 : 6;

  const buildStationLoop = (st: LoftStation): readonly { x: number; y: number; nx: number; ny: number }[] => {
    const hw = st.width * 0.5;
    const hh = st.height * 0.5;
    const r = Math.max(0.003, Math.min(st.cornerR, hw * 0.45, hh * 0.45));
    const ix = hw - r;
    const iy = hh - r;
    const corners: readonly { cx: number; cy: number; a0: number }[] = [
      { cx: ix, cy: st.centerY + iy, a0: 0 },
      { cx: -ix, cy: st.centerY + iy, a0: Math.PI * 0.5 },
      { cx: -ix, cy: st.centerY - iy, a0: Math.PI },
      { cx: ix, cy: st.centerY - iy, a0: Math.PI * 1.5 },
    ];
    const pts: { x: number; y: number; nx: number; ny: number }[] = [];
    for (const c of corners) {
      for (let s = 0; s <= cornerSegs; s += 1) {
        const ang = c.a0 + (s / cornerSegs) * (Math.PI * 0.5);
        const nx = Math.cos(ang);
        const ny = Math.sin(ang);
        const x = c.cx + nx * r;
        const y = c.cy + ny * r;
        const prev = pts[pts.length - 1];
        if (prev && Math.hypot(x - prev.x, y - prev.y) < 1e-5) continue;
        pts.push({ x, y, nx, ny });
      }
    }
    return pts;
  };

  const loops = stations.map(buildStationLoop);
  const ringCount = loops[0]?.length ?? 0;
  if (ringCount < 4 || stations.length < 2) {
    return finalizeMesh(b);
  }

  const ringIndices: number[][] = [];
  for (let sIdx = 0; sIdx < stations.length; sIdx += 1) {
    const st = stations[sIdx];
    const lp = loops[sIdx];
    if (!st || !lp) continue;
    const vCoord = sIdx / (stations.length - 1);
    const row: number[] = [];
    for (let i = 0; i <= ringCount; i += 1) {
      const pt = lp[i % ringCount];
      if (!pt) continue;
      row.push(pushVertex(b, pt.x, pt.y, st.z, pt.nx, pt.ny, 0, i / ringCount, vCoord));
    }
    ringIndices.push(row);
  }

  // Note: stations go from front (larger z) to back (smaller z).
  // Loop winds CCW in XY (right -> top -> left -> bottom).
  // Moving along ring (+i) is CCW tangent; moving from front to back is -Z.
  // (CCW tangent) x (-Z) points OUTWARD! Let's check: at right side (nx=+1, ny=0),
  // CCW tangent = (0, +1, 0), back vector = (0, 0, -1): (0,1,0) x (0,0,-1) = (-1,0,0) -> inward!
  // So (back vector) x (CCW tangent) = (0,0,-1) x (0,1,0) = (+1,0,0) -> OUTWARD!
  // Therefore quad order (front[i], back[i], back[i+1], front[i+1]) has outward normal!
  for (let sIdx = 0; sIdx < ringIndices.length - 1; sIdx += 1) {
    const frontRow = ringIndices[sIdx];
    const backRow = ringIndices[sIdx + 1];
    if (!frontRow || !backRow) continue;
    for (let i = 0; i < ringCount; i += 1) {
      const f0 = frontRow[i];
      const f1 = frontRow[i + 1];
      const b0 = backRow[i];
      const b1 = backRow[i + 1];
      if (f0 !== undefined && f1 !== undefined && b0 !== undefined && b1 !== undefined) {
        pushQuad(b, f0, b0, b1, f1);
      }
    }
  }

  // Cap front (+Z normal) so interior never leaks
  const firstSt = stations[0];
  const firstLoop = loops[0];
  if (firstSt && firstLoop) {
    const cFront = pushVertex(b, 0, firstSt.centerY, firstSt.z, 0, 0, 1, 0.5, 0.5);
    const capRing: number[] = [];
    for (const pt of firstLoop) {
      capRing.push(
        pushVertex(
          b,
          pt.x,
          pt.y,
          firstSt.z,
          0,
          0,
          1,
          pt.x / Math.max(firstSt.width, 0.05) + 0.5,
          (pt.y - firstSt.centerY) / Math.max(firstSt.height, 0.05) + 0.5,
        ),
      );
    }
    for (let i = 0; i < capRing.length; i += 1) {
      const p0 = capRing[i];
      const p1 = capRing[(i + 1) % capRing.length];
      if (p0 !== undefined && p1 !== undefined) {
        pushTriangle(b, cFront, p0, p1);
      }
    }
  }

  // Cap back (-Z normal)
  const lastSt = stations[stations.length - 1];
  const lastLoop = loops[loops.length - 1];
  if (lastSt && lastLoop) {
    const cBack = pushVertex(b, 0, lastSt.centerY, lastSt.z, 0, 0, -1, 0.5, 0.5);
    const capRing: number[] = [];
    for (const pt of lastLoop) {
      capRing.push(
        pushVertex(
          b,
          pt.x,
          pt.y,
          lastSt.z,
          0,
          0,
          -1,
          0.5 - pt.x / Math.max(lastSt.width, 0.05),
          (pt.y - lastSt.centerY) / Math.max(lastSt.height, 0.05) + 0.5,
        ),
      );
    }
    for (let i = 0; i < capRing.length; i += 1) {
      const p0 = capRing[i];
      const p1 = capRing[(i + 1) % capRing.length];
      if (p0 !== undefined && p1 !== undefined) {
        pushTriangle(b, cBack, p1, p0);
      }
    }
  }

  return finalizeMesh(b);
}

/**
 * Builds a small cylindrical rotary dial / knob protruding along +Z.
 */
function buildFrontKnob(
  cx: number,
  cy: number,
  zBase: number,
  radius: number,
  length: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const raw = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: radius * 1.15 },
      { y: length * 0.2, radius: radius * 1.15 },
      { y: length * 0.25, radius },
      { y: length * 0.9, radius: radius * 0.95 },
      { y: length, radius: radius * 0.82 },
    ],
    radialSegments: Math.max(6, Math.round(resolveCurveSegments(12, lod, style, 6))),
    capBottom: true,
    capTop: true,
  });
  const rotated = rotateMeshEulerXYZ(raw, Math.PI * 0.5, 0, 0);
  return translateMesh(rotated, cx, cy, zBase);
}

/**
 * Builds an optional top-mounted display accessory (webcam clip or overhead monitor light bar)
 * anchored cleanly onto the upper frame perimeter without intersecting glare-shield hoods.
 */
function buildTopAccessoryGeometry(
  p: MonitorParameters,
  outerW: number,
  topY: number,
  topZFront: number,
  topZBack: number,
  bodyParts: MeshData[],
  accentParts: MeshData[],
  lod: AssetLod,
  style: ArtisticStyleId,
): void {
  const accessory = p.topAccessory ?? 'none';
  if (accessory === 'none' || p.hasHood) return;

  const isCrt =
    p.displayType === 'crt' ||
    p.displayType === 'retro-terminal' ||
    p.displayType === 'retro-futurist' ||
    p.displayType === 'broadcast-pvm';
  if (accessory === 'light-bar' && isCrt) return;

  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : 0.0015;
  const clipSpanZ = Math.max(0.022, Math.min(0.068, topZFront - topZBack + 0.016));
  const clipCenterZ = (topZFront + topZBack) * 0.5;

  if (accessory === 'webcam') {
    // Weighted rear saddle clip straddling top frame
    bodyParts.push(
      buildBoxPanel(0.032, 0.014, clipSpanZ, 0, topY + 0.004, clipCenterZ, bevel, lod, style, 0.003),
    );
    // Compact front optical webcam bar resting atop front top bezel
    const camW = Math.min(0.088, outerW * 0.24);
    const camZ = topZFront + 0.008;
    const camY = topY + 0.013;
    bodyParts.push(
      buildBoxPanel(camW, 0.02, 0.022, 0, camY, camZ, bevel, lod, style, 0.005),
    );
    if (lod < 2) {
      // Centered lens bezel ring + tiny status dot
      accentParts.push(
        buildFrontKnob(0, camY, camZ + 0.01, 0.0068, 0.004, lod, style),
        buildBoxPanel(0.005, 0.0025, 0.002, camW * 0.28, camY, camZ + 0.011, 0, lod, style),
      );
    }
    return;
  }

  // 'light-bar': asymmetrical monitor light bar with rear counterweight clamp
  const barLen = Math.min(0.46, Math.max(0.28, outerW * 0.54));
  const clampD = Math.max(0.028, Math.min(0.064, topZFront - topZBack + 0.02));
  const clampZ = topZFront - clampD * 0.5 + 0.008;
  bodyParts.push(
    buildBoxPanel(0.044, 0.022, clampD, 0, topY + 0.008, clampZ, bevel, lod, style, 0.004),
    buildBoxPanel(0.036, 0.012, 0.022, 0, topY + 0.017, topZFront + 0.012, bevel, lod, style, 0.003),
  );
  const radialSegs = lod === 2 ? 6 : Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 6)));
  const rawBar = buildRevolutionSurfaceMesh({
    profile: [
      { y: -barLen * 0.5, radius: 0.0095 },
      { y: -barLen * 0.46, radius: 0.011 },
      { y: barLen * 0.46, radius: 0.011 },
      { y: barLen * 0.5, radius: 0.0095 },
    ],
    radialSegments: radialSegs,
    capBottom: true,
    capTop: true,
  });
  const barY = topY + 0.022;
  const barZ = topZFront + 0.021;
  bodyParts.push(translateMesh(rotateMeshEulerXYZ(rawBar, 0, 0, Math.PI * 0.5), 0, barY, barZ));
  if (lod < 2) {
    // Downward optical diffuser strip and end trim rings
    accentParts.push(
      buildBoxPanel(barLen * 0.9, 0.004, 0.012, 0, barY - 0.009, barZ, 0, lod, style),
    );
  }
}

/**
 * 1. Flat LCD & Ultra-Thin Frameless OLED display head.
 */
export function buildFlatDisplayHead(
  p: MonitorParameters,
  screenW: number,
  screenH: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): DisplayHeadGeometry {
  const isUltraThin = p.displayType === 'ultra-thin';
  const sideBezel = p.bezelMeters;
  const topBezel = p.bezelMeters;
  const bottomBezel = isUltraThin ? Math.max(p.bezelMeters * 1.6, 0.011) : Math.max(p.bezelMeters * 1.85, 0.018);

  const outerW = screenW + sideBezel * 2;
  const outerH = screenH + topBezel + bottomBezel;
  // Center the active screen slightly above geometric center to account for bottom chin
  const screenCenterY = (bottomBezel - topBezel) * 0.5;

  const totalDepth = isUltraThin ? Math.min(0.024, Math.max(0.014, p.bodyDepthMeters)) : Math.max(0.024, p.bodyDepthMeters);
  const frontLipDepth = isUltraThin ? 0.004 : Math.min(0.008, totalDepth * 0.22);
  const bladeDepth = isUltraThin ? 0.007 : totalDepth * 0.58;
  const backPackDepth = Math.max(0.006, totalDepth - bladeDepth);

  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : isUltraThin ? 0.0015 : 0.003;
  const cornerR = style === 'retro-ps1' ? 0 : isUltraThin ? 0.006 : 0.01;

  const bodyParts: MeshData[] = [];
  // Main outer backplate behind screen & bezel (z in [-bladeDepth, 0])
  bodyParts.push(
    buildUprightPanel(outerW, outerH, bladeDepth, 0, 0, -bladeDepth, bevel, lod, style, cornerR),
  );

  // Tapered rear electronics pack (compact lower half for ultra-thin OLED, centered block for LCD)
  if (isUltraThin) {
    const packH = outerH * 0.44;
    const packW = outerW * 0.72;
    const packY = -outerH * 0.5 + packH * 0.5 + 0.008;
    bodyParts.push(
      buildUprightPanel(
        packW,
        packH,
        backPackDepth,
        0,
        packY,
        -bladeDepth - backPackDepth,
        bevel,
        lod,
        style,
        0.012,
      ),
    );
  } else {
    const packW = outerW * 0.78;
    const packH = outerH * 0.74;
    bodyParts.push(
      buildUprightPanel(
        packW,
        packH,
        backPackDepth,
        0,
        0,
        -bladeDepth - backPackDepth,
        bevel,
        lod,
        style,
        0.018,
      ),
    );
  }

  // Rear cooling vent louver grille & VESA mounting bosses at LOD0/1
  if (lod < 2 && style !== 'retro-ps1') {
    const ventW = outerW * 0.42;
    const ventY = isUltraThin ? -outerH * 0.08 : outerH * 0.25;
    const ventZ = isUltraThin ? -bladeDepth - backPackDepth : -bladeDepth - backPackDepth;
    const louver = buildLouverGrilleMesh({
      widthMeters: ventW,
      heightMeters: 0.028,
      depthMeters: 0.003,
      slatCount: lod === 0 ? 5 : 3,
      horizontal: true,
      lod: 2,
      style,
    });
    bodyParts.push(
      translateMesh(rotateMeshEulerXYZ(louver, 0, Math.PI, 0), 0, ventY, ventZ),
    );
    if (lod === 0) {
      const vesaBoss = rotateMeshEulerXYZ(
        buildDomedButtonMesh({
          radiusMeters: 0.0055,
          thicknessMeters: 0.0032,
          axis: 'z',
          lod: 2,
          style,
        }),
        0,
        Math.PI,
        0,
      );
      const vesaCenterY = isUltraThin ? -outerH * 0.5 + outerH * 0.22 + 0.008 : 0;
      const vesaHalf = Math.min(0.05, outerW * 0.14, outerH * 0.14);
      for (const sx of [-1, 1] as const) {
        for (const sy of [-1, 1] as const) {
          bodyParts.push(
            translateMesh(vesaBoss, sx * vesaHalf, vesaCenterY + sy * vesaHalf, ventZ + 0.0005),
          );
        }
      }
      // 5-way rear OSD tactile joystick nub on lower-right rear corner
      bodyParts.push(
        translateMesh(
          vesaBoss,
          outerW * 0.28,
          isUltraThin ? -outerH * 0.36 : -outerH * 0.26,
          ventZ + 0.0005,
        ),
      );
    }
  }

  // Front bezel aperture frame (z in [0, frontLipDepth])
  const bezelParts: MeshData[] = [
    buildBezelFrameRails(
      screenW,
      screenH,
      sideBezel,
      topBezel,
      bottomBezel,
      0,
      screenCenterY,
      0,
      frontLipDepth,
      lod === 2 || style === 'retro-ps1' ? 0 : 0.0015,
      lod,
      style,
    ),
  ];

  if (p.hasHood) {
    const hoodDepth = Math.min(0.16, Math.max(0.08, screenW * 0.24));
    bezelParts.push(buildGlareShieldHood(outerW, outerH, 0, frontLipDepth, hoodDepth, 0.006, lod, style));
  }

  // Screen glass recessed cleanly inside bezel aperture (z = +0.002 m, proud of backplate z=0, recessed behind bezel lip)
  const screenZ = Math.min(frontLipDepth * 0.45, 0.0025);
  const screenMesh = buildFlatScreenPlane(screenW, screenH, 0, screenCenterY, screenZ);

  // Subtle power indicator pill on lower-right chin (LOD0/1) + optional top accessory
  const accentParts: MeshData[] = [];
  if (lod < 2) {
    const ledX = outerW * 0.5 - Math.max(0.025, sideBezel + 0.018);
    const ledY = -outerH * 0.5 + bottomBezel * 0.48;
    accentParts.push(
      buildBoxPanel(0.008, 0.003, 0.0025, ledX, ledY, frontLipDepth + 0.001, 0, lod, style),
    );
  }
  buildTopAccessoryGeometry(
    p,
    outerW,
    outerH * 0.5,
    frontLipDepth,
    -bladeDepth,
    bodyParts,
    accentParts,
    lod,
    style,
  );

  return {
    bodyMesh: mergeMeshes(bodyParts),
    bezelMesh: mergeMeshes(bezelParts),
    screenMesh,
    accentMesh: accentParts.length > 0 ? mergeMeshes(accentParts) : null,
    rearMountZ: -bladeDepth - backPackDepth,
    outerWidth: outerW,
    outerHeight: outerH,
    bottomLocalY: -outerH * 0.5,
    topLocalY: outerH * 0.5,
    frontScreenZ: screenZ,
  };
}

/**
 * 2. Curved Widescreen / Ultrawide circular-arc display head.
 * Chord strictly equals screenWidth; arc bends edges forward toward +Z around circle center (0, 0, +R).
 */
export function buildCurvedDisplayHead(
  p: MonitorParameters,
  screenW: number,
  screenH: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): DisplayHeadGeometry {
  const sideBezel = p.bezelMeters;
  const topBezel = p.bezelMeters;
  const bottomBezel = Math.max(p.bezelMeters * 1.9, 0.016);
  const outerW = screenW + sideBezel * 2;
  const outerH = screenH + topBezel + bottomBezel;
  const screenCenterY = (bottomBezel - topBezel) * 0.5;

  // Enforce chord <= 2*R safely
  const radius = Math.max(outerW * 0.52, p.curvatureRadiusMeters);
  const maxAngle = Math.asin(Math.min(0.95, (outerW * 0.5) / radius));
  const screenAngle = Math.asin(Math.min(0.92, (screenW * 0.5) / radius));
  const uSegs = Math.max(6, Math.round(resolveCurveSegments(20, lod, style, 8)));

  const bodyThick = Math.max(0.018, Math.min(0.055, p.bodyDepthMeters * 0.72));
  const bezelLip = 0.006;

  // Helper to sample circular arc centered at z = +R, where center (theta=0) has z = 0,
  // and edges bend forward toward +Z: x = R*sin(t), z = R*(1 - cos(t))
  const buildArcStrip = (
    halfAng: number,
    yBot: number,
    yTop: number,
    rFront: number,
    rBack: number,
  ): MeshData => {
    const b = createMeshBuilder();
    const frontPts: { x: number; z: number; nx: number; nz: number }[] = [];
    const backPts: { x: number; z: number; nx: number; nz: number }[] = [];

    for (let i = 0; i <= uSegs; i += 1) {
      const u = i / uSegs;
      const t = (u * 2 - 1) * halfAng;
      const sinT = Math.sin(t);
      const cosT = Math.cos(t);
      // Outward front normal points toward circle center (0, 0, +R) => (-sinT, 0, +cosT)
      const nx = -sinT;
      const nz = cosT;
      frontPts.push({ x: rFront * sinT, z: radius - rFront * cosT, nx, nz });
      backPts.push({ x: rBack * sinT, z: radius - rBack * cosT, nx: -nx, nz: -nz });
    }

    // Front face (+Z inward radial)
    for (let i = 0; i < uSegs; i += 1) {
      const p0 = frontPts[i];
      const p1 = frontPts[i + 1];
      if (!p0 || !p1) continue;
      const u0 = i / uSegs;
      const u1 = (i + 1) / uSegs;
      const v0 = pushVertex(b, p0.x, yBot, p0.z, p0.nx, 0, p0.nz, u0, 0);
      const v1 = pushVertex(b, p1.x, yBot, p1.z, p1.nx, 0, p1.nz, u1, 0);
      const v2 = pushVertex(b, p1.x, yTop, p1.z, p1.nx, 0, p1.nz, u1, 1);
      const v3 = pushVertex(b, p0.x, yTop, p0.z, p0.nx, 0, p0.nz, u0, 1);
      pushQuad(b, v0, v1, v2, v3);
    }

    // Back face (-Z outward radial)
    for (let i = 0; i < uSegs; i += 1) {
      const p0 = backPts[i];
      const p1 = backPts[i + 1];
      if (!p0 || !p1) continue;
      const u0 = i / uSegs;
      const u1 = (i + 1) / uSegs;
      const v0 = pushVertex(b, p0.x, yBot, p0.z, p0.nx, 0, p0.nz, 1 - u0, 0);
      const v1 = pushVertex(b, p1.x, yBot, p1.z, p1.nx, 0, p1.nz, 1 - u1, 0);
      const v2 = pushVertex(b, p1.x, yTop, p1.z, p1.nx, 0, p1.nz, 1 - u1, 1);
      const v3 = pushVertex(b, p0.x, yTop, p0.z, p0.nx, 0, p0.nz, 1 - u0, 1);
      pushQuad(b, v0, v3, v2, v1);
    }

    // Top cap (+Y) & bottom cap (-Y)
    for (let i = 0; i < uSegs; i += 1) {
      const f0 = frontPts[i];
      const f1 = frontPts[i + 1];
      const k0 = backPts[i];
      const k1 = backPts[i + 1];
      if (!f0 || !f1 || !k0 || !k1) continue;
      const u0 = i / uSegs;
      const u1 = (i + 1) / uSegs;
      const t0 = pushVertex(b, f0.x, yTop, f0.z, 0, 1, 0, u0, 0);
      const t1 = pushVertex(b, f1.x, yTop, f1.z, 0, 1, 0, u1, 0);
      const t2 = pushVertex(b, k1.x, yTop, k1.z, 0, 1, 0, u1, 1);
      const t3 = pushVertex(b, k0.x, yTop, k0.z, 0, 1, 0, u0, 1);
      pushQuad(b, t0, t1, t2, t3);

      const b0 = pushVertex(b, f0.x, yBot, f0.z, 0, -1, 0, u0, 0);
      const b1 = pushVertex(b, f1.x, yBot, f1.z, 0, -1, 0, u1, 0);
      const b2 = pushVertex(b, k1.x, yBot, k1.z, 0, -1, 0, u1, 1);
      const b3 = pushVertex(b, k0.x, yBot, k0.z, 0, -1, 0, u0, 1);
      pushQuad(b, b0, b3, b2, b1);
    }

    // Left end cap (-X tangent) & right end cap (+X tangent)
    const fL = frontPts[0];
    const kL = backPts[0];
    if (fL && kL) {
      const lnx = -Math.cos(-halfAng);
      const lnz = -Math.sin(-halfAng);
      const l0 = pushVertex(b, kL.x, yBot, kL.z, lnx, 0, lnz, 0, 0);
      const l1 = pushVertex(b, fL.x, yBot, fL.z, lnx, 0, lnz, 1, 0);
      const l2 = pushVertex(b, fL.x, yTop, fL.z, lnx, 0, lnz, 1, 1);
      const l3 = pushVertex(b, kL.x, yTop, kL.z, lnx, 0, lnz, 0, 1);
      pushQuad(b, l0, l1, l2, l3);
    }

    const fR = frontPts[uSegs];
    const kR = backPts[uSegs];
    if (fR && kR) {
      const rnx = Math.cos(halfAng);
      const rnz = Math.sin(halfAng);
      const r0 = pushVertex(b, fR.x, yBot, fR.z, rnx, 0, rnz, 0, 0);
      const r1 = pushVertex(b, kR.x, yBot, kR.z, rnx, 0, rnz, 1, 0);
      const r2 = pushVertex(b, kR.x, yTop, kR.z, rnx, 0, rnz, 1, 1);
      const r3 = pushVertex(b, fR.x, yTop, fR.z, rnx, 0, rnz, 0, 1);
      pushQuad(b, r0, r1, r2, r3);
    }

    return finalizeMesh(b);
  };

  // Main curved rear chassis (front surface at r = radius, back surface at r = radius + bodyThick)
  const bodyParts: MeshData[] = [
    buildArcStrip(maxAngle, -outerH * 0.5, outerH * 0.5, radius, radius + bodyThick),
  ];

  // Central sculpted rear spine / VESA electronics hub
  const hubDepth = Math.max(0.012, p.bodyDepthMeters - bodyThick);
  bodyParts.push(
    buildUprightPanel(
      Math.min(outerW * 0.34, 0.26),
      outerH * 0.68,
      hubDepth + 0.008,
      0,
      0,
      -bodyThick - hubDepth,
      lod === 2 || style === 'retro-ps1' ? 0 : 0.004,
      lod,
      style,
      0.014,
    ),
  );
  if (lod === 0 && style !== 'retro-ps1') {
    const vesaBoss = rotateMeshEulerXYZ(
      buildDomedButtonMesh({
        radiusMeters: 0.0055,
        thicknessMeters: 0.0032,
        axis: 'z',
        lod: 2,
        style,
      }),
      0,
      Math.PI,
      0,
    );
    const vesaHalf = Math.min(0.05, outerW * 0.11, outerH * 0.14);
    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        bodyParts.push(
          translateMesh(vesaBoss, sx * vesaHalf, sy * vesaHalf, -bodyThick - hubDepth + 0.0005),
        );
      }
    }
  }

  // Curved bezel perimeter rails sitting strictly in front of radius (r in [radius - bezelLip, radius])
  const screenBotY = screenCenterY - screenH * 0.5;
  const screenTopY = screenCenterY + screenH * 0.5;
  const rBezelFront = radius - bezelLip;
  const bezelParts: MeshData[] = [
    // Top curved rail
    buildArcStrip(maxAngle, screenTopY, outerH * 0.5, rBezelFront, radius),
    // Bottom curved chin rail
    buildArcStrip(maxAngle, -outerH * 0.5, screenBotY, rBezelFront, radius),
  ];
  // Left & right curved vertical side stiles
  const buildSideStile = (angStart: number, angEnd: number): MeshData => {
    const b = createMeshBuilder();
    const p0f = { x: rBezelFront * Math.sin(angStart), z: radius - rBezelFront * Math.cos(angStart) };
    const p1f = { x: rBezelFront * Math.sin(angEnd), z: radius - rBezelFront * Math.cos(angEnd) };
    const p0b = { x: radius * Math.sin(angStart), z: radius - radius * Math.cos(angStart) };
    const p1b = { x: radius * Math.sin(angEnd), z: radius - radius * Math.cos(angEnd) };
    const midA = (angStart + angEnd) * 0.5;
    const nx = -Math.sin(midA);
    const nz = Math.cos(midA);
    // Front face
    const f0 = pushVertex(b, p0f.x, screenBotY, p0f.z, nx, 0, nz, 0, 0);
    const f1 = pushVertex(b, p1f.x, screenBotY, p1f.z, nx, 0, nz, 1, 0);
    const f2 = pushVertex(b, p1f.x, screenTopY, p1f.z, nx, 0, nz, 1, 1);
    const f3 = pushVertex(b, p0f.x, screenTopY, p0f.z, nx, 0, nz, 0, 1);
    pushQuad(b, f0, f1, f2, f3);
    // Inner face toward screen & outer edge face
    const sideNx = angEnd < 0 ? 1 : -1;
    const iPtF = angEnd < 0 ? p1f : p0f;
    const iPtB = angEnd < 0 ? p1b : p0b;
    const oPtF = angEnd < 0 ? p0f : p1f;
    const oPtB = angEnd < 0 ? p0b : p1b;
    if (angEnd < 0) {
      // Left stile: inner faces +X, outer faces -X
      pushQuad(
        b,
        pushVertex(b, iPtF.x, screenBotY, iPtF.z, sideNx, 0, 0, 0, 0),
        pushVertex(b, iPtB.x, screenBotY, iPtB.z, sideNx, 0, 0, 1, 0),
        pushVertex(b, iPtB.x, screenTopY, iPtB.z, sideNx, 0, 0, 1, 1),
        pushVertex(b, iPtF.x, screenTopY, iPtF.z, sideNx, 0, 0, 0, 1),
      );
      pushQuad(
        b,
        pushVertex(b, oPtB.x, screenBotY, oPtB.z, -sideNx, 0, 0, 0, 0),
        pushVertex(b, oPtF.x, screenBotY, oPtF.z, -sideNx, 0, 0, 1, 0),
        pushVertex(b, oPtF.x, screenTopY, oPtF.z, -sideNx, 0, 0, 1, 1),
        pushVertex(b, oPtB.x, screenTopY, oPtB.z, -sideNx, 0, 0, 0, 1),
      );
    } else {
      // Right stile: inner faces -X, outer faces +X
      pushQuad(
        b,
        pushVertex(b, iPtB.x, screenBotY, iPtB.z, sideNx, 0, 0, 0, 0),
        pushVertex(b, iPtF.x, screenBotY, iPtF.z, sideNx, 0, 0, 1, 0),
        pushVertex(b, iPtF.x, screenTopY, iPtF.z, sideNx, 0, 0, 1, 1),
        pushVertex(b, iPtB.x, screenTopY, iPtB.z, sideNx, 0, 0, 0, 1),
      );
      pushQuad(
        b,
        pushVertex(b, oPtF.x, screenBotY, oPtF.z, -sideNx, 0, 0, 0, 0),
        pushVertex(b, oPtB.x, screenBotY, oPtB.z, -sideNx, 0, 0, 1, 0),
        pushVertex(b, oPtB.x, screenTopY, oPtB.z, -sideNx, 0, 0, 1, 1),
        pushVertex(b, oPtF.x, screenTopY, oPtF.z, -sideNx, 0, 0, 0, 1),
      );
    }
    return finalizeMesh(b);
  };
  bezelParts.push(buildSideStile(-maxAngle, -screenAngle));
  bezelParts.push(buildSideStile(screenAngle, maxAngle));

  // Curved screen mesh cleanly positioned at r = radius - 0.0025 m (strictly between chassis r=radius and bezel r=radius-0.006)
  const rScreen = radius - 0.0025;
  const screenBuilder = createMeshBuilder();
  for (let i = 0; i < uSegs; i += 1) {
    const u0 = i / uSegs;
    const u1 = (i + 1) / uSegs;
    const t0 = (u0 * 2 - 1) * screenAngle;
    const t1 = (u1 * 2 - 1) * screenAngle;
    const x0 = rScreen * Math.sin(t0);
    const z0 = radius - rScreen * Math.cos(t0);
    const x1 = rScreen * Math.sin(t1);
    const z1 = radius - rScreen * Math.cos(t1);
    const nx0 = -Math.sin(t0);
    const nz0 = Math.cos(t0);
    const nx1 = -Math.sin(t1);
    const nz1 = Math.cos(t1);
    const v0 = pushVertex(screenBuilder, x0, screenBotY, z0, nx0, 0, nz0, u0, 0);
    const v1 = pushVertex(screenBuilder, x1, screenBotY, z1, nx1, 0, nz1, u1, 0);
    const v2 = pushVertex(screenBuilder, x1, screenTopY, z1, nx1, 0, nz1, u1, 1);
    const v3 = pushVertex(screenBuilder, x0, screenTopY, z0, nx0, 0, nz0, u0, 1);
    pushQuad(screenBuilder, v0, v1, v2, v3);
  }

  const accentParts: MeshData[] = [];
  if (lod < 2) {
    const ledX = outerW * 0.5 - Math.max(0.028, sideBezel + 0.02);
    const ledY = -outerH * 0.5 + bottomBezel * 0.45;
    const ledAng = Math.asin(Math.min(0.9, ledX / radius));
    const ledZ = radius - (radius - bezelLip) * Math.cos(ledAng) + 0.001;
    accentParts.push(
      buildBoxPanel(0.008, 0.003, 0.0025, ledX, ledY, ledZ, 0, lod, style),
    );
  }
  buildTopAccessoryGeometry(
    p,
    outerW,
    outerH * 0.5,
    bezelLip,
    -bodyThick,
    bodyParts,
    accentParts,
    lod,
    style,
  );

  return {
    bodyMesh: mergeMeshes(bodyParts),
    bezelMesh: mergeMeshes(bezelParts),
    screenMesh: finalizeMesh(screenBuilder),
    accentMesh: accentParts.length > 0 ? mergeMeshes(accentParts) : null,
    rearMountZ: -bodyThick - hubDepth,
    outerWidth: outerW,
    outerHeight: outerH,
    bottomLocalY: -outerH * 0.5,
    topLocalY: outerH * 0.5,
    frontScreenZ: 0.0025,
  };
}

/**
 * 3. CRT Family display heads:
 *    - 'crt' (Classic 90s beige office CRT)
 *    - 'retro-terminal' (70s/80s IBM/VT100 green/amber phosphor desktop terminal)
 *    - 'retro-futurist' (Fallout Atompunk / Jetsons / Philco Predicta pod)
 *    - 'broadcast-pvm' (Sony PVM/BVM rack-style studio broadcast CRT)
 */
export function buildCrtDisplayHead(
  p: MonitorParameters,
  screenW: number,
  screenH: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): DisplayHeadGeometry {
  const isTerminal = p.displayType === 'retro-terminal';
  const isRetroFuturist = p.displayType === 'retro-futurist';
  const isPvm = p.displayType === 'broadcast-pvm';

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
  const screenCenterY = (bottomBezel - topBezel) * 0.5;
  const depth = Math.max(0.18, p.bodyDepthMeters);
  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : 0.003;

  const bodyParts: MeshData[] = [];
  const bezelParts: MeshData[] = [];
  const accentParts: MeshData[] = [];

  // Multi-station lofted rear CRT housing (z in [-depth, 0])
  if (isPvm) {
    // Rugged boxy rack-mountable Sony PVM steel enclosure with slight rear step
    bodyParts.push(
      buildLoftedCrtShell(
        [
          { z: 0, width: outerW, height: outerH, centerY: 0, cornerR: 0.012 },
          { z: -depth * 0.86, width: outerW * 0.99, height: outerH * 0.99, centerY: 0, cornerR: 0.012 },
          { z: -depth, width: outerW * 0.92, height: outerH * 0.92, centerY: 0, cornerR: 0.01 },
        ],
        lod,
        style,
      ),
    );
  } else if (isRetroFuturist) {
    // Sculpted atomic pod / Fallout cowling: rounded pod front tapering into streamlined dome tail
    const podCorner = Math.min(outerW, outerH) * 0.16;
    bodyParts.push(
      buildLoftedCrtShell(
        [
          { z: 0, width: outerW, height: outerH, centerY: 0, cornerR: podCorner },
          { z: -depth * 0.24, width: outerW * 1.03, height: outerH * 1.02, centerY: 0.004, cornerR: podCorner * 1.1 },
          { z: -depth * 0.62, width: outerW * 0.78, height: outerH * 0.78, centerY: 0.012, cornerR: podCorner * 1.05 },
          { z: -depth * 0.92, width: outerW * 0.48, height: outerH * 0.5, centerY: 0.015, cornerR: podCorner * 0.85 },
          { z: -depth, width: outerW * 0.36, height: outerH * 0.38, centerY: 0.015, cornerR: podCorner * 0.65 },
        ],
        lod,
        style,
      ),
    );
  } else if (isTerminal) {
    // Classic 1970s/80s IBM 3270 / VT100 deep wedge CRT shell with wider base deck
    bodyParts.push(
      buildLoftedCrtShell(
        [
          { z: 0, width: outerW, height: outerH, centerY: 0, cornerR: 0.026 },
          { z: -depth * 0.35, width: outerW * 0.96, height: outerH * 0.93, centerY: -0.008, cornerR: 0.024 },
          { z: -depth * 0.76, width: outerW * 0.76, height: outerH * 0.74, centerY: -0.015, cornerR: 0.02 },
          { z: -depth, width: outerW * 0.62, height: outerH * 0.6, centerY: -0.018, cornerR: 0.016 },
        ],
        lod,
        style,
      ),
    );
  } else {
    // Classic 90s office CRT: front bezel collar + stepped middle collar + tapered electron-gun rear box
    bodyParts.push(
      buildLoftedCrtShell(
        [
          { z: 0, width: outerW, height: outerH, centerY: 0, cornerR: 0.022 },
          { z: -depth * 0.22, width: outerW * 0.95, height: outerH * 0.94, centerY: 0, cornerR: 0.022 },
          { z: -depth * 0.36, width: outerW * 0.82, height: outerH * 0.8, centerY: 0.008, cornerR: 0.02 },
          { z: -depth * 0.82, width: outerW * 0.62, height: outerH * 0.62, centerY: 0.012, cornerR: 0.018 },
          { z: -depth, width: outerW * 0.54, height: outerH * 0.54, centerY: 0.012, cornerR: 0.016 },
        ],
        lod,
        style,
      ),
    );
  }

  // Front sculpted bezel aperture (z in [0, bezelDepth])
  const bezelDepth = isPvm ? 0.022 : isRetroFuturist ? 0.028 : 0.024;
  bezelParts.push(
    buildBezelFrameRails(
      screenW,
      screenH,
      sideBezel,
      topBezel,
      bottomBezel,
      0,
      screenCenterY,
      0,
      bezelDepth,
      bevel,
      lod,
      style,
    ),
  );

  // Convex CRT glass screen emerging smoothly from inside the bezel aperture
  const glassEdgeZ = 0.004;
  const bulge = isPvm
    ? Math.min(0.014, screenW * 0.042)
    : isRetroFuturist
      ? Math.min(0.036, screenW * 0.11)
      : Math.min(0.026, screenW * 0.082);
  const screenMesh = buildConvexCrtScreenMesh(
    screenW + 0.003,
    screenH + 0.003,
    0,
    screenCenterY,
    glassEdgeZ,
    bulge,
    isPvm,
    lod,
    style,
  );

  // Archetype-specific hardware details (reduced cleanly at LOD2)
  if (lod < 2) {
    const chinY = -outerH * 0.5 + bottomBezel * 0.5;
    if (isPvm) {
      // Sony PVM: twin front tubular chrome grab handles mounted along outer bezel rails + 5 calibration dials + tally LED bar
      const handleInsetX = outerW * 0.5 - sideBezel * 0.32;
      const handleH = outerH * 0.6;
      const handleOut = 0.036;
      for (const side of [-1, 1]) {
        const hx = side * handleInsetX;
        const path = buildFilletedPolyline({
          points: [
            [hx, -handleH * 0.44, bezelDepth - 0.004],
            [hx, -handleH * 0.44, bezelDepth + handleOut],
            [hx, handleH * 0.44, bezelDepth + handleOut],
            [hx, handleH * 0.44, bezelDepth - 0.004],
          ],
          bendRadiusMeters: 0.011,
          segmentsPerBend: 3,
        });
        accentParts.push(
          buildSweepTubeMesh({
            path,
            radiusXMeters: 0.0052,
            crossSection: 'round',
            capEnds: true,
            lod,
            style,
          }),
        );
      }
      // 5 front calibration rotary knobs across bottom deck
      for (let k = 0; k < 5; k += 1) {
        const kx = -outerW * 0.32 + k * (outerW * 0.115);
        accentParts.push(buildFrontKnob(kx, chinY, bezelDepth, 0.0082, 0.014, lod, style));
      }
      // Power rocker switch on right of bottom deck
      accentParts.push(
        buildBoxPanel(0.022, 0.015, 0.009, outerW * 0.32, chinY, bezelDepth + 0.004, 0, lod, style),
      );
      // Tally status bar on top bezel center
      accentParts.push(
        buildBoxPanel(0.032, 0.007, 0.005, 0, outerH * 0.5 - topBezel * 0.5, bezelDepth + 0.002, 0, lod, style),
      );
    } else if (isRetroFuturist) {
      // Atompunk / Space-Age details: side cooling fins tightly anchored into the wide front cowling (z in [-0.26*depth, -0.04*depth])
      const finCount = lod === 0 ? 4 : 2;
      const finLengthZ = depth * 0.24;
      const finCenterZ = -depth * 0.16;
      for (const side of [-1, 1]) {
        for (let f = 0; f < finCount; f += 1) {
          const fy = -outerH * 0.2 + f * (outerH * 0.14);
          accentParts.push(
            buildBoxPanel(
              0.024,
              0.0075,
              finLengthZ,
              side * (outerW * 0.5 - 0.001),
              fy,
              finCenterZ,
              0,
              lod,
              style,
            ),
          );
        }
      }
      // Tactile rotary dials + toggle switches on lower chin
      accentParts.push(buildFrontKnob(-outerW * 0.3, chinY, bezelDepth, 0.0125, 0.016, lod, style));
      accentParts.push(buildFrontKnob(-outerW * 0.16, chinY, bezelDepth, 0.0105, 0.014, lod, style));
      // 3 industrial toggle switches on lower right
      for (let t = 0; t < 3; t += 1) {
        const tx = outerW * 0.14 + t * 0.028;
        accentParts.push(
          buildStrutMesh({
            start: [tx, chinY - 0.002, bezelDepth],
            end: [tx, chinY + 0.006, bezelDepth + 0.018],
            widthMeters: 0.004,
            depthMeters: 0.004,
            isRound: true,
            lod,
            style,
          }),
        );
      }
      // Top retrofuturist chrome crest fin hugging the wide front top contour
      if (!p.hasHood) {
        accentParts.push(
          buildBoxPanel(
            0.01,
            0.022,
            depth * 0.28,
            0,
            outerH * 0.5 + 0.007,
            -depth * 0.16,
            0.001,
            lod,
            style,
          ),
        );
      }
    } else if (isTerminal) {
      // Vintage Phosphor Terminal: front louver grille on left + 2 rotary dials on right
      for (let v = 0; v < 5; v += 1) {
        const vx = -outerW * 0.34 + v * 0.016;
        bezelParts.push(
          buildBoxPanel(0.006, bottomBezel * 0.48, 0.006, vx, chinY, bezelDepth + 0.002, 0, lod, style),
        );
      }
      accentParts.push(buildFrontKnob(outerW * 0.18, chinY, bezelDepth, 0.01, 0.014, lod, style));
      accentParts.push(buildFrontKnob(outerW * 0.3, chinY, bezelDepth, 0.01, 0.014, lod, style));
    } else {
      // Classic 90s CRT: power square button + 3 OSD control buttons + top cooling louvers seated flush on front collar
      accentParts.push(
        buildBoxPanel(0.018, 0.014, 0.007, outerW * 0.34, chinY, bezelDepth + 0.003, 0, lod, style),
      );
      for (let bIdx = 0; bIdx < 3; bIdx += 1) {
        accentParts.push(
          buildBoxPanel(
            0.012,
            0.007,
            0.005,
            -outerW * 0.08 + bIdx * 0.022,
            chinY,
            bezelDepth + 0.002,
            0,
            lod,
            style,
          ),
        );
      }
      // Top ventilation louver bars anchored strictly on the front wide collar (z in [-0.20*depth, -0.04*depth])
      for (let v = 0; v < 4; v += 1) {
        const tFrac = (v + 1) / 5;
        const vz = -depth * (0.035 + tFrac * 0.16);
        // Shell top tapers linearly from 0.5*outerH at z=0 to 0.47*outerH at z=-0.22*depth
        const shellTopY = outerH * (0.5 - 0.03 * (Math.abs(vz) / (depth * 0.22)));
        bodyParts.push(
          buildBoxPanel(
            outerW * 0.58,
            0.005,
            0.008,
            0,
            shellTopY,
            vz,
            0,
            lod,
            style,
          ),
        );
      }
    }
  }

  if (p.hasHood) {
    const hoodDepth = isRetroFuturist
      ? Math.min(0.13, Math.max(0.072, outerW * 0.22))
      : Math.min(0.14, Math.max(0.078, outerW * 0.24));
    // On PVM broadcast monitors, inset the sun hood cleanly inside the twin outer chrome rack handles
    const hoodW = isPvm ? Math.max(screenW + 0.016, outerW - sideBezel * 1.15) : outerW;
    const hoodH = isPvm ? screenH + topBezel * 1.45 : outerH;
    const hoodCenterY = isPvm ? screenCenterY + topBezel * 0.2 : 0;
    bezelParts.push(
      buildGlareShieldHood(
        hoodW,
        hoodH,
        hoodCenterY,
        bezelDepth,
        hoodDepth,
        isRetroFuturist ? 0.011 : 0.007,
        lod,
        style,
      ),
    );
  }

  buildTopAccessoryGeometry(
    p,
    outerW,
    outerH * 0.5,
    bezelDepth,
    -depth * 0.16,
    bodyParts,
    accentParts,
    lod,
    style,
  );

  return {
    bodyMesh: mergeMeshes(bodyParts),
    bezelMesh: mergeMeshes(bezelParts),
    screenMesh,
    accentMesh: accentParts.length > 0 ? mergeMeshes(accentParts) : null,
    rearMountZ: -depth * 0.52,
    outerWidth: outerW,
    outerHeight: outerH,
    bottomLocalY: -outerH * 0.5,
    topLocalY: outerH * 0.5,
    frontScreenZ: glassEdgeZ + bulge,
  };
}
