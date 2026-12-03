import {
  createMeshBuilder,
  finalizeMesh,
  pushQuad,
  pushTriangle,
  pushVertex,
} from '../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
} from '../../model/assets/contract';
import type { DesignStyleId } from '../../model/design-styles/contract';
import { resolveBevelProfile, resolveCurveSegments } from './bevel';

export type PanelContourKind =
  | 'rectangle'
  | 'square'
  | 'rounded-rectangle'
  | 'round'
  | 'oval';

export interface PanelContourPoint {
  readonly x: number;
  readonly z: number;
  readonly nx: number;
  readonly nz: number;
  readonly arcLength: number;
}

export interface ExtrudedPanelOptions {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly thicknessMeters: number;
  readonly shape: PanelContourKind;
  readonly cornerRadiusMeters?: number;
  readonly bevelMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly yBottomMeters?: number;
}

function buildContourLoop(
  widthMeters: number,
  depthMeters: number,
  shape: PanelContourKind,
  cornerRadiusMeters: number,
  lod: AssetLod,
  style: ArtisticStyleId,
  designStyle?: DesignStyleId,
): readonly PanelContourPoint[] {
  const halfW = widthMeters / 2;
  const halfD = depthMeters / 2;
  const rawPoints: { x: number; z: number; nx: number; nz: number }[] = [];

  if (shape === 'round' || shape === 'oval') {
    const segments = resolveCurveSegments(44, lod, style, 14);
    for (let i = 0; i < segments; i += 1) {
      const theta = (i / segments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const x = halfW * cosT;
      const z = -halfD * sinT;
      const nxRaw = cosT / Math.max(halfW, 1e-4);
      const nzRaw = -sinT / Math.max(halfD, 1e-4);
      const len = Math.hypot(nxRaw, nzRaw) || 1;
      rawPoints.push({ x, z, nx: nxRaw / len, nz: nzRaw / len });
    }
  } else if (shape === 'rounded-rectangle' && cornerRadiusMeters > 1e-4) {
    const r = Math.min(cornerRadiusMeters, halfW * 0.96, halfD * 0.96);
    const cornerSegs = Math.max(2, Math.round(resolveCurveSegments(7, lod, style, 2)));
    const ix = halfW - r;
    const iz = halfD - r;

    // 4 quadrants ordered CCW in XZ when viewed from +Y (x = +cos, z = -sin):
    // Q1 (+X, -Z): angle 0..PI/2
    // Q2 (-X, -Z): angle PI/2..PI
    // Q3 (-X, +Z): angle PI..3PI/2
    // Q4 (+X, +Z): angle 3PI/2..2PI
    const corners: readonly { cx: number; cz: number; startAngle: number }[] = [
      { cx: ix, cz: -iz, startAngle: 0 },
      { cx: -ix, cz: -iz, startAngle: Math.PI * 0.5 },
      { cx: -ix, cz: iz, startAngle: Math.PI },
      { cx: ix, cz: iz, startAngle: Math.PI * 1.5 },
    ];

    for (const corner of corners) {
      for (let s = 0; s <= cornerSegs; s += 1) {
        const angle = corner.startAngle + (s / cornerSegs) * (Math.PI * 0.5);
        const nx = Math.cos(angle);
        const nz = -Math.sin(angle);
        rawPoints.push({
          x: corner.cx + nx * r,
          z: corner.cz + nz * r,
          nx,
          nz,
        });
      }
    }
  } else {
    // Crisp rectangle / square with subtle corner chamfer in cartoon-cozy, stylized-hq, or atompunk
    const minHalf = Math.min(halfW, halfD);
    const cozyCorner =
      designStyle === 'atompunk' && style !== 'retro-ps1'
        ? minHalf >= 0.04
          ? minHalf * 0.16
          : minHalf >= 0.024
            ? minHalf * 0.07
            : 0
        : style === 'cartoon-cozy'
          ? minHalf * 0.08
          : style === 'stylized-hq'
            ? minHalf * 0.025
            : 0;
    if (cozyCorner > 0.002) {
      return buildContourLoop(
        widthMeters,
        depthMeters,
        'rounded-rectangle',
        cozyCorner,
        lod,
        style,
        designStyle,
      );
    }
    const diag = Math.SQRT1_2;
    // Duplicate corners slightly inset? No: 4 clean mitered corners with exact edge normals via bevel rings
    rawPoints.push(
      { x: halfW, z: halfD, nx: diag, nz: diag },
      { x: halfW, z: -halfD, nx: diag, nz: -diag },
      { x: -halfW, z: -halfD, nx: -diag, nz: -diag },
      { x: -halfW, z: halfD, nx: -diag, nz: diag },
    );
  }

  // Deduplicate near-identical consecutive points and compute cumulative perimeter arcLength.
  const filtered: PanelContourPoint[] = [];
  let arcLength = 0;
  for (let i = 0; i < rawPoints.length; i += 1) {
    const pt = rawPoints[i];
    if (!pt) continue;
    const prev = filtered[filtered.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.z - prev.z) < 1e-5) {
      continue;
    }
    if (prev) {
      arcLength += Math.hypot(pt.x - prev.x, pt.z - prev.z);
    }
    filtered.push({ ...pt, arcLength });
  }

  return filtered;
}

function insetContourPoint(
  pt: PanelContourPoint,
  insetMeters: number,
  isSharpRect: boolean,
): readonly [number, number] {
  if (insetMeters <= 1e-7) {
    return [pt.x, pt.z];
  }
  // For 45-degree rectangle miter normals, scale inset by sqrt(2) so each edge retreats evenly by insetMeters.
  const scale = isSharpRect ? Math.SQRT2 : 1;
  const x = pt.x - pt.nx * insetMeters * scale;
  const z = pt.z - pt.nz * insetMeters * scale;
  return [x, z];
}

export function buildExtrudedPanelMesh(options: ExtrudedPanelOptions): MeshData {
  const {
    widthMeters,
    depthMeters,
    thicknessMeters,
    shape,
    bevelMeters,
    lod,
    style,
    designStyle,
  } = options;
  const cornerRadiusMeters = options.cornerRadiusMeters ?? 0;
  const yBottom = options.yBottomMeters ?? 0;

  const isSharpRect =
    (shape === 'rectangle' || shape === 'square') &&
    style === 'realistic-pbr' &&
    designStyle !== 'atompunk';

  const contour = buildContourLoop(
    widthMeters,
    depthMeters,
    shape,
    cornerRadiusMeters,
    lod,
    style,
    designStyle,
  );
  const count = contour.length;

  const minHalfSpan = Math.min(widthMeters, depthMeters) * 0.5;
  const cozyCorner =
    shape === 'rectangle' || shape === 'square'
      ? designStyle === 'atompunk' && style !== 'retro-ps1'
        ? minHalfSpan >= 0.04
          ? minHalfSpan * 0.16
          : minHalfSpan >= 0.024
            ? minHalfSpan * 0.07
            : 0
        : style === 'cartoon-cozy'
          ? minHalfSpan * 0.08
          : style === 'stylized-hq'
            ? minHalfSpan * 0.025
            : 0
      : 0;
  const activeCornerRadius =
    shape === 'rounded-rectangle' && cornerRadiusMeters > 1e-4
      ? Math.min(cornerRadiusMeters, minHalfSpan * 0.96)
      : cozyCorner > 0.002
        ? cozyCorner
        : 0;

  // Prevent corner arcs from inverting when radial bevel inset exceeds corner arc radius.
  const safeBevelHalfSpan =
    activeCornerRadius > 0
      ? Math.min(minHalfSpan, activeCornerRadius * 0.82 / 0.35)
      : minHalfSpan;

  const bevel = resolveBevelProfile({
    requestedBevelMeters: bevelMeters,
    thicknessMeters,
    minHalfSpanMeters: safeBevelHalfSpan,
    lod,
    style,
    ...(designStyle !== undefined ? { designStyle } : {}),
  });

  const builder = createMeshBuilder();
  const rings = bevel.ringOffsets;

  // Build perimeter perimeter-side rings with UV mapped continuously along perimeter & vertical height.
  const ringVertexIndices: number[][] = [];
  let totalPerimeter = 0;
  for (let i = 0; i < count; i += 1) {
    const a = contour[i];
    const b = contour[(i + 1) % count];
    if (a && b) {
      totalPerimeter += Math.hypot(b.x - a.x, b.z - a.z);
    }
  }
  const uvPerimScale = Math.max(totalPerimeter, 0.1);

  for (let r = 0; r < rings.length; r += 1) {
    const sample = rings[r];
    if (!sample) continue;
    const row: number[] = [];
    const vCoord = sample.verticalOffset / Math.max(thicknessMeters, 0.01);

    if (isSharpRect) {
      // Split vertices per edge for crisp box normals on sharp rectangular panels.
      for (let i = 0; i < count; i += 1) {
        const a = contour[i];
        const b = contour[(i + 1) % count];
        if (!a || !b) continue;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const edgeLen = Math.hypot(dx, dz) || 1;
        // Outward edge normal for CCW contour in XZ (x right, z towards viewer): (-dz, dx) normalized.
        const enx = -dz / edgeLen;
        const enz = dx / edgeLen;
        const nx = enx * sample.normalRadial;
        const ny = sample.normalY;
        const nz = enz * sample.normalRadial;

        const [ax, az] = insetContourPoint(a, sample.radialInset, true);
        const [bx, bz] = insetContourPoint(b, sample.radialInset, true);
        const u0 = a.arcLength / uvPerimScale;
        const u1 = (a.arcLength + edgeLen) / uvPerimScale;

        row.push(
          pushVertex(builder, ax, yBottom + sample.verticalOffset, az, nx, ny, nz, u0, vCoord),
          pushVertex(builder, bx, yBottom + sample.verticalOffset, bz, nx, ny, nz, u1, vCoord),
        );
      }
    } else {
      for (let i = 0; i <= count; i += 1) {
        const pt = contour[i % count];
        if (!pt) continue;
        const [px, pz] = insetContourPoint(pt, sample.radialInset, false);
        const nx = pt.nx * sample.normalRadial;
        const ny = sample.normalY;
        const nz = pt.nz * sample.normalRadial;
        const uCoord = i === count ? 1 : pt.arcLength / uvPerimScale;
        row.push(
          pushVertex(builder, px, yBottom + sample.verticalOffset, pz, nx, ny, nz, uCoord, vCoord),
        );
      }
    }

    ringVertexIndices.push(row);
  }

  // Connect consecutive bevel rings.
  for (let r = 0; r < ringVertexIndices.length - 1; r += 1) {
    const lower = ringVertexIndices[r];
    const upper = ringVertexIndices[r + 1];
    if (!lower || !upper) continue;

    if (isSharpRect) {
      for (let e = 0; e < count; e += 1) {
        const a = lower[e * 2];
        const b = lower[e * 2 + 1];
        const c = upper[e * 2 + 1];
        const d = upper[e * 2];
        if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
          pushQuad(builder, a, b, c, d);
        }
      }
    } else {
      for (let i = 0; i < count; i += 1) {
        const a = lower[i];
        const b = lower[i + 1];
        const c = upper[i + 1];
        const d = upper[i];
        if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
          pushQuad(builder, a, b, c, d);
        }
      }
    }
  }

  // Top & Bottom planar caps with clean world-space planar UVs (wood grain oriented along X width).
  const firstSample = rings[0];
  const lastSample = rings[rings.length - 1];
  const bottomInset = firstSample ? firstSample.radialInset : 0;
  const topInset = lastSample ? lastSample.radialInset : 0;
  const yTop = yBottom + thicknessMeters;

  const invW = 1 / Math.max(widthMeters, 0.05);
  const invD = 1 / Math.max(depthMeters, 0.05);

  // Top cap (+Y normal)
  const topCenter = pushVertex(builder, 0, yTop, 0, 0, 1, 0, 0.5, 0.5);
  const topPerimeter: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const pt = contour[i];
    if (!pt) continue;
    const [px, pz] = insetContourPoint(pt, topInset, isSharpRect);
    topPerimeter.push(
      pushVertex(builder, px, yTop, pz, 0, 1, 0, px * invW + 0.5, pz * invD + 0.5),
    );
  }
  for (let i = 0; i < count; i += 1) {
    const p0 = topPerimeter[i];
    const p1 = topPerimeter[(i + 1) % count];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(builder, topCenter, p0, p1);
    }
  }

  // Bottom cap (-Y normal)
  const bottomCenter = pushVertex(builder, 0, yBottom, 0, 0, -1, 0, 0.5, 0.5);
  const bottomPerimeter: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const pt = contour[i];
    if (!pt) continue;
    const [px, pz] = insetContourPoint(pt, bottomInset, isSharpRect);
    bottomPerimeter.push(
      pushVertex(builder, px, yBottom, pz, 0, -1, 0, px * invW + 0.5, pz * invD + 0.5),
    );
  }
  for (let i = 0; i < count; i += 1) {
    const p0 = bottomPerimeter[i];
    const p1 = bottomPerimeter[(i + 1) % count];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(builder, bottomCenter, p1, p0);
    }
  }

  return finalizeMesh(builder);
}

export interface TaperedPostOptions {
  readonly bottomWidthMeters: number;
  readonly bottomDepthMeters: number;
  readonly topWidthMeters: number;
  readonly topDepthMeters: number;
  readonly heightMeters: number;
  readonly bottomCenterX: number;
  readonly bottomCenterZ: number;
  readonly topCenterX: number;
  readonly topCenterZ: number;
  readonly yBottomMeters: number;
  readonly isRound: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

export function buildTaperedPostMesh(options: TaperedPostOptions): MeshData {
  const {
    bottomWidthMeters,
    bottomDepthMeters,
    topWidthMeters,
    topDepthMeters,
    heightMeters,
    bottomCenterX,
    bottomCenterZ,
    topCenterX,
    topCenterZ,
    yBottomMeters,
    isRound,
    lod,
    style,
  } = options;

  const yTop = yBottomMeters + heightMeters;
  const builder = createMeshBuilder();

  if (isRound) {
    const segs = resolveCurveSegments(20, lod, style, 8);
    const botRx = bottomWidthMeters * 0.5;
    const botRz = bottomDepthMeters * 0.5;
    const topRx = topWidthMeters * 0.5;
    const topRz = topDepthMeters * 0.5;

    const botRing: number[] = [];
    const topRing: number[] = [];
    for (let i = 0; i <= segs; i += 1) {
      const theta = (i / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const bx = bottomCenterX + botRx * cosT;
      const bz = bottomCenterZ - botRz * sinT;
      const tx = topCenterX + topRx * cosT;
      const tz = topCenterZ - topRz * sinT;
      // Approximate normal accounting for taper slope
      const dr = botRx - topRx;
      const slopeLen = Math.hypot(heightMeters, dr) || 1;
      const ny = dr / slopeLen;
      const nr = heightMeters / slopeLen;
      const nx = cosT * nr;
      const nz = -sinT * nr;
      const u = i / segs;

      botRing.push(pushVertex(builder, bx, yBottomMeters, bz, nx, ny, nz, u, 0));
      topRing.push(pushVertex(builder, tx, yTop, tz, nx, ny, nz, u, 1));
    }

    for (let i = 0; i < segs; i += 1) {
      const a = botRing[i];
      const b = botRing[i + 1];
      const c = topRing[i + 1];
      const d = topRing[i];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        pushQuad(builder, a, b, c, d);
      }
    }

    // Caps
    const topCenter = pushVertex(builder, topCenterX, yTop, topCenterZ, 0, 1, 0, 0.5, 0.5);
    const botCenter = pushVertex(builder, bottomCenterX, yBottomMeters, bottomCenterZ, 0, -1, 0, 0.5, 0.5);
    const topCapRing: number[] = [];
    const botCapRing: number[] = [];
    for (let i = 0; i < segs; i += 1) {
      const theta = (i / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      topCapRing.push(
        pushVertex(
          builder,
          topCenterX + topRx * cosT,
          yTop,
          topCenterZ - topRz * sinT,
          0,
          1,
          0,
          cosT * 0.5 + 0.5,
          -sinT * 0.5 + 0.5,
        ),
      );
      botCapRing.push(
        pushVertex(
          builder,
          bottomCenterX + botRx * cosT,
          yBottomMeters,
          bottomCenterZ - botRz * sinT,
          0,
          -1,
          0,
          cosT * 0.5 + 0.5,
          -sinT * 0.5 + 0.5,
        ),
      );
    }
    for (let i = 0; i < segs; i += 1) {
      const t0 = topCapRing[i];
      const t1 = topCapRing[(i + 1) % segs];
      const b0 = botCapRing[i];
      const b1 = botCapRing[(i + 1) % segs];
      if (t0 !== undefined && t1 !== undefined) pushTriangle(builder, topCenter, t0, t1);
      if (b0 !== undefined && b1 !== undefined) pushTriangle(builder, botCenter, b1, b0);
    }
    return finalizeMesh(builder);
  }

  // Rectangular / tapered-square post with flat-shaded faces and exact face normals.
  const bW = bottomWidthMeters * 0.5;
  const bD = bottomDepthMeters * 0.5;
  const tW = topWidthMeters * 0.5;
  const tD = topDepthMeters * 0.5;

  // 4 corners CCW in XZ when viewed from +Y:
  const botCorners: readonly (readonly [number, number])[] = [
    [bottomCenterX + bW, bottomCenterZ + bD],
    [bottomCenterX + bW, bottomCenterZ - bD],
    [bottomCenterX - bW, bottomCenterZ - bD],
    [bottomCenterX - bW, bottomCenterZ + bD],
  ];
  const topCorners: readonly (readonly [number, number])[] = [
    [topCenterX + tW, topCenterZ + tD],
    [topCenterX + tW, topCenterZ - tD],
    [topCenterX - tW, topCenterZ - tD],
    [topCenterX - tW, topCenterZ + tD],
  ];

  for (let face = 0; face < 4; face += 1) {
    const b0 = botCorners[face];
    const b1 = botCorners[(face + 1) % 4];
    const t1 = topCorners[(face + 1) % 4];
    const t0 = topCorners[face];
    if (!b0 || !b1 || !t1 || !t0) continue;

    // Face normal from cross product (b1 - b0) x (t0 - b0)
    const ux = b1[0] - b0[0];
    const uy = 0;
    const uz = b1[1] - b0[1];
    const vx = t0[0] - b0[0];
    const vy = heightMeters;
    const vz = t0[1] - b0[1];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;

    const i0 = pushVertex(builder, b0[0], yBottomMeters, b0[1], nx, ny, nz, 0, 0);
    const i1 = pushVertex(builder, b1[0], yBottomMeters, b1[1], nx, ny, nz, 1, 0);
    const i2 = pushVertex(builder, t1[0], yTop, t1[1], nx, ny, nz, 1, 1);
    const i3 = pushVertex(builder, t0[0], yTop, t0[1], nx, ny, nz, 0, 1);
    pushQuad(builder, i0, i1, i2, i3);
  }

  // Top cap (+Y)
  const [tc0, tc1, tc2, tc3] = topCorners;
  if (tc0 && tc1 && tc2 && tc3) {
    const ti0 = pushVertex(builder, tc0[0], yTop, tc0[1], 0, 1, 0, 1, 1);
    const ti1 = pushVertex(builder, tc1[0], yTop, tc1[1], 0, 1, 0, 1, 0);
    const ti2 = pushVertex(builder, tc2[0], yTop, tc2[1], 0, 1, 0, 0, 0);
    const ti3 = pushVertex(builder, tc3[0], yTop, tc3[1], 0, 1, 0, 0, 1);
    pushQuad(builder, ti0, ti1, ti2, ti3);
  }

  // Bottom cap (-Y)
  const [bc0, bc1, bc2, bc3] = botCorners;
  if (bc0 && bc1 && bc2 && bc3) {
    const bi0 = pushVertex(builder, bc0[0], yBottomMeters, bc0[1], 0, -1, 0, 1, 1);
    const bi1 = pushVertex(builder, bc1[0], yBottomMeters, bc1[1], 0, -1, 0, 1, 0);
    const bi2 = pushVertex(builder, bc2[0], yBottomMeters, bc2[1], 0, -1, 0, 0, 0);
    const bi3 = pushVertex(builder, bc3[0], yBottomMeters, bc3[1], 0, -1, 0, 0, 1);
    pushQuad(builder, bi0, bi3, bi2, bi1);
  }

  return finalizeMesh(builder);
}

export interface HollowContourSkirtOptions {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly wallThicknessMeters: number;
  readonly shape: PanelContourKind;
  readonly cornerRadiusMeters?: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
  readonly yBottomMeters: number;
}

export function buildHollowContourSkirtMesh(options: HollowContourSkirtOptions): MeshData {
  const {
    widthMeters,
    depthMeters,
    heightMeters,
    wallThicknessMeters,
    shape,
    lod,
    style,
    designStyle,
    yBottomMeters,
  } = options;
  const cornerRadiusMeters = options.cornerRadiusMeters ?? 0;
  const yTop = yBottomMeters + heightMeters;
  const isSharpRect =
    (shape === 'rectangle' || shape === 'square') &&
    style === 'realistic-pbr' &&
    designStyle !== 'atompunk';

  const contour = buildContourLoop(
    widthMeters,
    depthMeters,
    shape,
    cornerRadiusMeters,
    lod,
    style,
    designStyle,
  );
  const count = contour.length;
  const builder = createMeshBuilder();
  if (count < 3 || heightMeters <= 1e-4) {
    return finalizeMesh(builder);
  }

  const safeWall = Math.min(wallThicknessMeters, Math.min(widthMeters, depthMeters) * 0.22);

  let totalPerimeter = 0;
  for (let i = 0; i < count; i += 1) {
    const a = contour[i];
    const b = contour[(i + 1) % count];
    if (a && b) totalPerimeter += Math.hypot(b.x - a.x, b.z - a.z);
  }
  const invPerim = 1 / Math.max(totalPerimeter, 0.1);

  for (let i = 0; i < count; i += 1) {
    const a = contour[i];
    const b = contour[(i + 1) % count];
    if (!a || !b) continue;

    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dz) || 1;
    const enx = -dz / segLen;
    const enz = dx / segLen;
    const u0 = a.arcLength * invPerim;
    const u1 = (a.arcLength + segLen) * invPerim;

    const [axIn, azIn] = insetContourPoint(a, safeWall, isSharpRect);
    const [bxIn, bzIn] = insetContourPoint(b, safeWall, isSharpRect);

    // Outer wall face
    const o0 = pushVertex(builder, a.x, yBottomMeters, a.z, isSharpRect ? enx : a.nx, 0, isSharpRect ? enz : a.nz, u0, 0);
    const o1 = pushVertex(builder, b.x, yBottomMeters, b.z, isSharpRect ? enx : b.nx, 0, isSharpRect ? enz : b.nz, u1, 0);
    const o2 = pushVertex(builder, b.x, yTop, b.z, isSharpRect ? enx : b.nx, 0, isSharpRect ? enz : b.nz, u1, 1);
    const o3 = pushVertex(builder, a.x, yTop, a.z, isSharpRect ? enx : a.nx, 0, isSharpRect ? enz : a.nz, u0, 1);
    pushQuad(builder, o0, o1, o2, o3);

    // Inner wall face (inward normals)
    const i0 = pushVertex(builder, axIn, yBottomMeters, azIn, isSharpRect ? -enx : -a.nx, 0, isSharpRect ? -enz : -a.nz, u0, 0);
    const i1 = pushVertex(builder, bxIn, yBottomMeters, bzIn, isSharpRect ? -enx : -b.nx, 0, isSharpRect ? -enz : -b.nz, u1, 0);
    const i2 = pushVertex(builder, bxIn, yTop, bzIn, isSharpRect ? -enx : -b.nx, 0, isSharpRect ? -enz : -b.nz, u1, 1);
    const i3 = pushVertex(builder, axIn, yTop, azIn, isSharpRect ? -enx : -a.nx, 0, isSharpRect ? -enz : -a.nz, u0, 1);
    pushQuad(builder, i1, i0, i3, i2);

    // Bottom rolled lip face (-Y)
    const b0 = pushVertex(builder, a.x, yBottomMeters, a.z, 0, -1, 0, u0, 0);
    const b1 = pushVertex(builder, b.x, yBottomMeters, b.z, 0, -1, 0, u1, 0);
    const b2 = pushVertex(builder, bxIn, yBottomMeters, bzIn, 0, -1, 0, u1, 1);
    const b3 = pushVertex(builder, axIn, yBottomMeters, azIn, 0, -1, 0, u0, 1);
    pushQuad(builder, b0, b3, b2, b1);

    // Top closing strip (+Y)
    const t0 = pushVertex(builder, a.x, yTop, a.z, 0, 1, 0, u0, 0);
    const t1 = pushVertex(builder, b.x, yTop, b.z, 0, 1, 0, u1, 0);
    const t2 = pushVertex(builder, bxIn, yTop, bzIn, 0, 1, 0, u1, 1);
    const t3 = pushVertex(builder, axIn, yTop, azIn, 0, 1, 0, u0, 1);
    pushQuad(builder, t0, t1, t2, t3);
  }

  return finalizeMesh(builder);
}

export interface StrutSegmentOptions {
  readonly start: readonly [number, number, number];
  readonly end: readonly [number, number, number];
  readonly widthMeters: number;
  readonly depthMeters?: number;
  readonly isRound: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

export function buildStrutMesh(options: StrutSegmentOptions): MeshData {
  const { start, end, widthMeters, isRound, lod, style } = options;
  const depthMeters = options.depthMeters ?? widthMeters;

  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const dz = end[2] - start[2];
  const len = Math.hypot(dx, dy, dz);
  const builder = createMeshBuilder();
  if (len <= 1e-5) {
    return finalizeMesh(builder);
  }

  // Axis unit vector T from start -> end
  const tx = dx / len;
  const ty = dy / len;
  const tz = dz / len;

  // Choose stable reference up vector not parallel to T
  const refX = Math.abs(ty) > 0.92 ? 1 : 0;
  const refY = Math.abs(ty) > 0.92 ? 0 : 1;
  const refZ = 0;

  // Right vector U = normalize(T x ref)
  let ux = ty * refZ - tz * refY;
  let uy = tz * refX - tx * refZ;
  let uz = tx * refY - ty * refX;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;

  // Up vector V = U x T
  const vx = uy * tz - uz * ty;
  const vy = uz * tx - ux * tz;
  const vz = ux * ty - uy * tx;

  const rx = widthMeters * 0.5;
  const ry = depthMeters * 0.5;

  if (isRound) {
    const segs = resolveCurveSegments(14, lod, style, 6);
    const startRing: number[] = [];
    const endRing: number[] = [];
    for (let i = 0; i <= segs; i += 1) {
      const theta = (i / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const ox = ux * (rx * cosT) + vx * (ry * sinT);
      const oy = uy * (rx * cosT) + vy * (ry * sinT);
      const oz = uz * (rx * cosT) + vz * (ry * sinT);
      const nx = ux * cosT + vx * sinT;
      const ny = uy * cosT + vy * sinT;
      const nz = uz * cosT + vz * sinT;
      const u = i / segs;

      startRing.push(
        pushVertex(builder, start[0] + ox, start[1] + oy, start[2] + oz, nx, ny, nz, u, 0),
      );
      endRing.push(
        pushVertex(builder, end[0] + ox, end[1] + oy, end[2] + oz, nx, ny, nz, u, 1),
      );
    }

    for (let i = 0; i < segs; i += 1) {
      const a = startRing[i];
      const b = startRing[i + 1];
      const c = endRing[i + 1];
      const d = endRing[i];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        pushQuad(builder, a, d, c, b);
      }
    }

    // End caps
    const sCenter = pushVertex(builder, start[0], start[1], start[2], -tx, -ty, -tz, 0.5, 0.5);
    const eCenter = pushVertex(builder, end[0], end[1], end[2], tx, ty, tz, 0.5, 0.5);
    const sCap: number[] = [];
    const eCap: number[] = [];
    for (let i = 0; i < segs; i += 1) {
      const theta = (i / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const ox = ux * (rx * cosT) + vx * (ry * sinT);
      const oy = uy * (rx * cosT) + vy * (ry * sinT);
      const oz = uz * (rx * cosT) + vz * (ry * sinT);
      sCap.push(pushVertex(builder, start[0] + ox, start[1] + oy, start[2] + oz, -tx, -ty, -tz, cosT * 0.5 + 0.5, sinT * 0.5 + 0.5));
      eCap.push(pushVertex(builder, end[0] + ox, end[1] + oy, end[2] + oz, tx, ty, tz, cosT * 0.5 + 0.5, sinT * 0.5 + 0.5));
    }
    for (let i = 0; i < segs; i += 1) {
      const s0 = sCap[i];
      const s1 = sCap[(i + 1) % segs];
      const e0 = eCap[i];
      const e1 = eCap[(i + 1) % segs];
      if (s0 !== undefined && s1 !== undefined) pushTriangle(builder, sCenter, s0, s1);
      if (e0 !== undefined && e1 !== undefined) pushTriangle(builder, eCenter, e1, e0);
    }

    return finalizeMesh(builder);
  }

  // Rectangular bar cross-section with crisp flat face normals
  const cornerSigns: readonly (readonly [number, number])[] = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ];
  const faceNormalSigns: readonly (readonly [number, number])[] = [
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, 0],
  ];

  const offsetAt = (su: number, sv: number): readonly [number, number, number] => [
    ux * (rx * su) + vx * (ry * sv),
    uy * (rx * su) + vy * (ry * sv),
    uz * (rx * su) + vz * (ry * sv),
  ];

  for (let f = 0; f < 4; f += 1) {
    const c0 = cornerSigns[f];
    const c1 = cornerSigns[(f + 1) % 4];
    const fn = faceNormalSigns[f];
    if (!c0 || !c1 || !fn) continue;
    const o0 = offsetAt(c0[0], c0[1]);
    const o1 = offsetAt(c1[0], c1[1]);
    const nx = ux * fn[0] + vx * fn[1];
    const ny = uy * fn[0] + vy * fn[1];
    const nz = uz * fn[0] + vz * fn[1];

    const i0 = pushVertex(builder, start[0] + o0[0], start[1] + o0[1], start[2] + o0[2], nx, ny, nz, 0, 0);
    const i1 = pushVertex(builder, start[0] + o1[0], start[1] + o1[1], start[2] + o1[2], nx, ny, nz, 1, 0);
    const i2 = pushVertex(builder, end[0] + o1[0], end[1] + o1[1], end[2] + o1[2], nx, ny, nz, 1, 1);
    const i3 = pushVertex(builder, end[0] + o0[0], end[1] + o0[1], end[2] + o0[2], nx, ny, nz, 0, 1);
    pushQuad(builder, i0, i3, i2, i1);
  }

  // Start & end rectangular caps
  const sPts = cornerSigns.map(([su, sv]) => {
    const o = offsetAt(su, sv);
    return pushVertex(builder, start[0] + o[0], start[1] + o[1], start[2] + o[2], -tx, -ty, -tz, su > 0 ? 1 : 0, sv > 0 ? 1 : 0);
  });
  const ePts = cornerSigns.map(([su, sv]) => {
    const o = offsetAt(su, sv);
    return pushVertex(builder, end[0] + o[0], end[1] + o[1], end[2] + o[2], tx, ty, tz, su > 0 ? 1 : 0, sv > 0 ? 1 : 0);
  });
  if (sPts[0] !== undefined && sPts[1] !== undefined && sPts[2] !== undefined && sPts[3] !== undefined) {
    pushQuad(builder, sPts[0], sPts[1], sPts[2], sPts[3]);
  }
  if (ePts[0] !== undefined && ePts[1] !== undefined && ePts[2] !== undefined && ePts[3] !== undefined) {
    pushQuad(builder, ePts[0], ePts[3], ePts[2], ePts[1]);
  }

  return finalizeMesh(builder);
}
