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
import { resolveCurveSegments } from './bevel';

export interface CushionLoftOptions {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly thicknessMeters: number;
  readonly cornerRadiusMeters: number;
  readonly crownHeightMeters: number;
  readonly yBottomMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

interface LoopPt {
  readonly x: number;
  readonly z: number;
  readonly nx: number;
  readonly nz: number;
  readonly arc: number;
}

function buildRoundedLoop(
  widthMeters: number,
  depthMeters: number,
  cornerRadiusMeters: number,
  cornerSegs: number,
): readonly LoopPt[] {
  const halfW = widthMeters * 0.5;
  const halfD = depthMeters * 0.5;
  const r = Math.max(0.006, Math.min(cornerRadiusMeters, halfW * 0.92, halfD * 0.92));
  const ix = halfW - r;
  const iz = halfD - r;

  const corners: readonly { cx: number; cz: number; startAngle: number }[] = [
    { cx: ix, cz: -iz, startAngle: 0 },
    { cx: -ix, cz: -iz, startAngle: Math.PI * 0.5 },
    { cx: -ix, cz: iz, startAngle: Math.PI },
    { cx: ix, cz: iz, startAngle: Math.PI * 1.5 },
  ];

  const out: LoopPt[] = [];
  let arc = 0;
  for (const c of corners) {
    for (let s = 0; s <= cornerSegs; s += 1) {
      const angle = c.startAngle + (s / cornerSegs) * (Math.PI * 0.5);
      const nx = Math.cos(angle);
      const nz = -Math.sin(angle);
      const x = c.cx + nx * r;
      const z = c.cz + nz * r;
      const prev = out[out.length - 1];
      if (prev && Math.hypot(x - prev.x, z - prev.z) < 1e-5) {
        continue;
      }
      if (prev) arc += Math.hypot(x - prev.x, z - prev.z);
      out.push({ x, z, nx, nz, arc });
    }
  }
  return out;
}

/**
 * Lofts an upholstered pillowed cushion with a flat seated base, gently rounded
 * side bolster profile, and domed top crown that simplifies cleanly across LOD0->LOD2.
 */
export function buildCushionLoftMesh(options: CushionLoftOptions): MeshData {
  const {
    widthMeters,
    depthMeters,
    thicknessMeters,
    cornerRadiusMeters,
    crownHeightMeters,
    yBottomMeters,
    lod,
    style,
  } = options;

  const isPs1 = style === 'retro-ps1';
  const cornerSegs = isPs1
    ? lod === 2
      ? 1
      : 2
    : Math.max(2, Math.round(resolveCurveSegments(5, lod, style, 2)));
  const loop = buildRoundedLoop(widthMeters, depthMeters, cornerRadiusMeters, cornerSegs);
  const count = loop.length;
  const builder = createMeshBuilder();
  if (count < 3 || thicknessMeters <= 1e-4) {
    return finalizeMesh(builder);
  }

  const maxCrown = Math.min(crownHeightMeters, thicknessMeters * 0.45);
  const effectiveCornerR = Math.max(
    0.006,
    Math.min(cornerRadiusMeters, widthMeters * 0.46, depthMeters * 0.46),
  );
  const sideInset = Math.min(
    thicknessMeters * 0.28,
    Math.min(widthMeters, depthMeters) * 0.08,
    effectiveCornerR * 0.85,
  );

  // Loft profile stations along side wall: (yFrac, radialInset, normalRadial, normalY)
  const sideStations: readonly {
    readonly yFrac: number;
    readonly inset: number;
    readonly nr: number;
    readonly ny: number;
  }[] =
    lod === 2 || isPs1
      ? [
          { yFrac: 0.0, inset: sideInset * 0.45, nr: 0.78, ny: -0.62 },
          { yFrac: 0.45, inset: 0, nr: 1, ny: 0 },
          { yFrac: 1.0, inset: sideInset, nr: 0.45, ny: 0.89 },
        ]
      : lod === 1
        ? [
            { yFrac: 0.0, inset: sideInset * 0.55, nr: 0.72, ny: -0.69 },
            { yFrac: 0.22, inset: sideInset * 0.08, nr: 0.96, ny: -0.28 },
            { yFrac: 0.55, inset: 0, nr: 1, ny: 0.05 },
            { yFrac: 0.85, inset: sideInset * 0.36, nr: 0.78, ny: 0.62 },
            { yFrac: 1.0, inset: sideInset, nr: 0.34, ny: 0.94 },
          ]
        : [
            { yFrac: 0.0, inset: sideInset * 0.6, nr: 0.65, ny: -0.76 },
            { yFrac: 0.14, inset: sideInset * 0.16, nr: 0.92, ny: -0.39 },
            { yFrac: 0.36, inset: 0, nr: 1, ny: -0.04 },
            { yFrac: 0.62, inset: sideInset * 0.04, nr: 0.98, ny: 0.2 },
            { yFrac: 0.82, inset: sideInset * 0.34, nr: 0.76, ny: 0.65 },
            { yFrac: 0.94, inset: sideInset * 0.7, nr: 0.46, ny: 0.89 },
            { yFrac: 1.0, inset: sideInset * 1.05, nr: 0.22, ny: 0.97 },
          ];

  let totalPerim = 0;
  for (let i = 0; i < count; i += 1) {
    const a = loop[i];
    const b = loop[(i + 1) % count];
    if (a && b) totalPerim += Math.hypot(b.x - a.x, b.z - a.z);
  }
  const invPerim = 1 / Math.max(totalPerim, 0.1);
  const invW = 1 / Math.max(widthMeters, 0.05);
  const invD = 1 / Math.max(depthMeters, 0.05);

  const sideRings: number[][] = [];
  for (const st of sideStations) {
    const y = yBottomMeters + st.yFrac * thicknessMeters;
    const row: number[] = [];
    for (let i = 0; i <= count; i += 1) {
      const pt = loop[i % count];
      if (!pt) continue;
      const px = pt.x - pt.nx * st.inset;
      const pz = pt.z - pt.nz * st.inset;
      const u = i === count ? 1 : pt.arc * invPerim;
      row.push(
        pushVertex(builder, px, y, pz, pt.nx * st.nr, st.ny, pt.nz * st.nr, u, st.yFrac),
      );
    }
    sideRings.push(row);
  }

  for (let r = 0; r < sideRings.length - 1; r += 1) {
    const lower = sideRings[r];
    const upper = sideRings[r + 1];
    if (!lower || !upper) continue;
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

  // Domed top crown using concentric loft rings from outer rim toward center
  const topBaseY = yBottomMeters + thicknessMeters;
  const lastStation = sideStations[sideStations.length - 1];
  const outerInset = lastStation ? lastStation.inset : sideInset;
  const crownRingScales: readonly number[] =
    lod === 2 || isPs1 ? [1.0] : lod === 1 ? [1.0, 0.55] : [1.0, 0.72, 0.4];

  const topRings: number[][] = [];
  for (const scale of crownRingScales) {
    const domeLift = maxCrown * (1 - scale * scale);
    const y = topBaseY + domeLift;
    const slopeTilt = (maxCrown * 2 * scale) / Math.max(Math.min(widthMeters, depthMeters) * 0.5, 0.1);
    const row: number[] = [];
    for (let i = 0; i < count; i += 1) {
      const pt = loop[i];
      if (!pt) continue;
      const px = (pt.x - pt.nx * outerInset) * scale;
      const pz = (pt.z - pt.nz * outerInset) * scale;
      row.push(
        pushVertex(
          builder,
          px,
          y,
          pz,
          pt.nx * slopeTilt,
          1,
          pt.nz * slopeTilt,
          px * invW + 0.5,
          pz * invD + 0.5,
        ),
      );
    }
    topRings.push(row);
  }

  for (let r = 0; r < topRings.length - 1; r += 1) {
    const outer = topRings[r];
    const inner = topRings[r + 1];
    if (!outer || !inner) continue;
    for (let i = 0; i < count; i += 1) {
      const a = outer[i];
      const b = outer[(i + 1) % count];
      const c = inner[(i + 1) % count];
      const d = inner[i];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        pushQuad(builder, a, b, c, d);
      }
    }
  }

  const innermost = topRings[topRings.length - 1];
  const topCenter = pushVertex(builder, 0, topBaseY + maxCrown, 0, 0, 1, 0, 0.5, 0.5);
  if (innermost) {
    for (let i = 0; i < count; i += 1) {
      const p0 = innermost[i];
      const p1 = innermost[(i + 1) % count];
      if (p0 !== undefined && p1 !== undefined) {
        pushTriangle(builder, topCenter, p0, p1);
      }
    }
  }

  // Flat seated bottom cap (-Y normal)
  const firstStation = sideStations[0];
  const botInset = firstStation ? firstStation.inset : 0;
  const botCenter = pushVertex(builder, 0, yBottomMeters, 0, 0, -1, 0, 0.5, 0.5);
  const botRing: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const pt = loop[i];
    if (!pt) continue;
    const px = pt.x - pt.nx * botInset;
    const pz = pt.z - pt.nz * botInset;
    botRing.push(pushVertex(builder, px, yBottomMeters, pz, 0, -1, 0, px * invW + 0.5, pz * invD + 0.5));
  }
  for (let i = 0; i < count; i += 1) {
    const p0 = botRing[i];
    const p1 = botRing[(i + 1) % count];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(builder, botCenter, p1, p0);
    }
  }

  return finalizeMesh(builder);
}

export interface CurvedPanelLoftOptions {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly thicknessMeters: number;
  readonly curveDepthMeters: number;
  readonly topWidthRatio?: number;
  readonly topArchMeters?: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds an ergonomic horizontally curved backrest shell centered on X=0,
 * spanning Y in [0, heightMeters], with outer side edges curving forward toward +Z
 * by curveDepthMeters so the sitter's back is naturally cradled.
 */
export function buildCurvedPanelLoftMesh(options: CurvedPanelLoftOptions): MeshData {
  const {
    widthMeters,
    heightMeters,
    thicknessMeters,
    curveDepthMeters,
    topWidthRatio = 1.0,
    topArchMeters = 0.0,
    lod,
    style,
  } = options;

  const uSegs = Math.max(4, Math.round(resolveCurveSegments(14, lod, style, 6)));
  const vSegs = Math.max(2, Math.round(resolveCurveSegments(6, lod, style, 2)));
  const halfT = thicknessMeters * 0.5;
  const builder = createMeshBuilder();

  interface SurfaceSample {
    readonly fx: number;
    readonly fy: number;
    readonly fz: number;
    readonly bx: number;
    readonly by: number;
    readonly bz: number;
    readonly nx: number;
    readonly ny: number;
    readonly nz: number;
    readonly u: number;
    readonly v: number;
  }

  const grid: SurfaceSample[][] = [];

  for (let iv = 0; iv <= vSegs; iv += 1) {
    const v = iv / vSegs;
    const localWidth = widthMeters * (1 + (topWidthRatio - 1) * v);
    const halfW = localWidth * 0.5;
    const row: SurfaceSample[] = [];

    for (let iu = 0; iu <= uSegs; iu += 1) {
      const u = iu / uSegs;
      const s = u * 2 - 1; // -1 (left -X) to +1 (right +X)
      const x = s * halfW;
      // Gentle lumbar curve forward toward +Z at edges
      const zMid = curveDepthMeters * s * s;
      // Optional soft top arch crown (only lifts upper edge smoothly)
      const archLift = topArchMeters * v * (1 - s * s);
      const y = v * heightMeters + archLift;

      // Tangent along +u is (dx/ds, 0, dz/ds) = (halfW, 0, 2 * curveDepth * s)
      // Front outward normal (+Z side) = (+vTangent) x (+uTangent) = (0,1,0) x (halfW,0,2*c*s) = (2*c*s, 0, -halfW)?
      // Wait: check sign! At s=0, front faces +Z -> (0, 0, +1).
      // (dx, 0, dz) x (0, 1, 0) = (-dz, 0, +dx) -> at s=0 gives (0, 0, +halfW)! YES!
      const dzds = 2 * curveDepthMeters * s;
      const nLen = Math.hypot(dzds, halfW) || 1;
      const nx = -dzds / nLen;
      const nz = halfW / nLen;

      // Subtle pillow thickness taper at edges in LOD0/1 for organic look (flat faceted in LOD2 & PS1)
      const edgeTaper = lod === 2 || style === 'retro-ps1' ? 1 : 0.82 + 0.18 * (1 - s * s * 0.65);
      const localHalfT = halfT * edgeTaper;

      row.push({
        fx: x + nx * localHalfT,
        fy: y,
        fz: zMid + nz * localHalfT,
        bx: x - nx * localHalfT,
        by: y,
        bz: zMid - nz * localHalfT,
        nx,
        ny: 0,
        nz,
        u,
        v,
      });
    }
    grid.push(row);
  }

  // Front face (+Z normal)
  const frontGrid: number[][] = [];
  for (let iv = 0; iv <= vSegs; iv += 1) {
    const srcRow = grid[iv];
    if (!srcRow) continue;
    const row: number[] = [];
    for (let iu = 0; iu <= uSegs; iu += 1) {
      const p = srcRow[iu];
      if (!p) continue;
      row.push(pushVertex(builder, p.fx, p.fy, p.fz, p.nx, p.ny, p.nz, p.u, p.v));
    }
    frontGrid.push(row);
  }
  for (let iv = 0; iv < vSegs; iv += 1) {
    const r0 = frontGrid[iv];
    const r1 = frontGrid[iv + 1];
    if (!r0 || !r1) continue;
    for (let iu = 0; iu < uSegs; iu += 1) {
      const a = r0[iu];
      const b = r0[iu + 1];
      const c = r1[iu + 1];
      const d = r1[iu];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        // (b-a) along +X, (d-a) along +Y => +X x +Y = +Z (outward front!)
        pushQuad(builder, a, b, c, d);
      }
    }
  }

  // Back face (-Z normal)
  const backGrid: number[][] = [];
  for (let iv = 0; iv <= vSegs; iv += 1) {
    const srcRow = grid[iv];
    if (!srcRow) continue;
    const row: number[] = [];
    for (let iu = 0; iu <= uSegs; iu += 1) {
      const p = srcRow[iu];
      if (!p) continue;
      row.push(pushVertex(builder, p.bx, p.by, p.bz, -p.nx, -p.ny, -p.nz, 1 - p.u, p.v));
    }
    backGrid.push(row);
  }
  for (let iv = 0; iv < vSegs; iv += 1) {
    const r0 = backGrid[iv];
    const r1 = backGrid[iv + 1];
    if (!r0 || !r1) continue;
    for (let iu = 0; iu < uSegs; iu += 1) {
      const a = r0[iu];
      const b = r0[iu + 1];
      const c = r1[iu + 1];
      const d = r1[iu];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        // Reversed winding for -Z outward normal
        pushQuad(builder, a, d, c, b);
      }
    }
  }

  // Closed perimeter rim strips (top +Y, bottom -Y, left -X, right +X)
  const topRow = grid[vSegs];
  if (topRow) {
    for (let iu = 0; iu < uSegs; iu += 1) {
      const p0 = topRow[iu];
      const p1 = topRow[iu + 1];
      if (!p0 || !p1) continue;
      const i0 = pushVertex(builder, p0.fx, p0.fy, p0.fz, 0, 1, 0, p0.u, 0);
      const i1 = pushVertex(builder, p1.fx, p1.fy, p1.fz, 0, 1, 0, p1.u, 0);
      const i2 = pushVertex(builder, p1.bx, p1.by, p1.bz, 0, 1, 0, p1.u, 1);
      const i3 = pushVertex(builder, p0.bx, p0.by, p0.bz, 0, 1, 0, p0.u, 1);
      // (i1-i0)=+X, (i3-i0)=-Z => +X x -Z = +Y!
      pushQuad(builder, i0, i1, i2, i3);
    }
  }

  const botRow = grid[0];
  if (botRow) {
    for (let iu = 0; iu < uSegs; iu += 1) {
      const p0 = botRow[iu];
      const p1 = botRow[iu + 1];
      if (!p0 || !p1) continue;
      const i0 = pushVertex(builder, p0.fx, p0.fy, p0.fz, 0, -1, 0, p0.u, 0);
      const i1 = pushVertex(builder, p1.fx, p1.fy, p1.fz, 0, -1, 0, p1.u, 0);
      const i2 = pushVertex(builder, p1.bx, p1.by, p1.bz, 0, -1, 0, p1.u, 1);
      const i3 = pushVertex(builder, p0.bx, p0.by, p0.bz, 0, -1, 0, p0.u, 1);
      pushQuad(builder, i0, i3, i2, i1);
    }
  }

  // Left rim (-X outward)
  for (let iv = 0; iv < vSegs; iv += 1) {
    const p0 = grid[iv]?.[0];
    const p1 = grid[iv + 1]?.[0];
    if (!p0 || !p1) continue;
    const i0 = pushVertex(builder, p0.bx, p0.by, p0.bz, -1, 0, 0, 0, p0.v);
    const i1 = pushVertex(builder, p0.fx, p0.fy, p0.fz, -1, 0, 0, 1, p0.v);
    const i2 = pushVertex(builder, p1.fx, p1.fy, p1.fz, -1, 0, 0, 1, p1.v);
    const i3 = pushVertex(builder, p1.bx, p1.by, p1.bz, -1, 0, 0, 0, p1.v);
    // (i1-i0)=+Z, (i3-i0)=+Y => +Z x +Y = -X!
    pushQuad(builder, i0, i1, i2, i3);
  }

  // Right rim (+X outward)
  for (let iv = 0; iv < vSegs; iv += 1) {
    const p0 = grid[iv]?.[uSegs];
    const p1 = grid[iv + 1]?.[uSegs];
    if (!p0 || !p1) continue;
    const i0 = pushVertex(builder, p0.fx, p0.fy, p0.fz, 1, 0, 0, 0, p0.v);
    const i1 = pushVertex(builder, p0.bx, p0.by, p0.bz, 1, 0, 0, 1, p0.v);
    const i2 = pushVertex(builder, p1.bx, p1.by, p1.bz, 1, 0, 0, 1, p1.v);
    const i3 = pushVertex(builder, p1.fx, p1.fy, p1.fz, 1, 0, 0, 0, p1.v);
    // (i1-i0)=-Z, (i3-i0)=+Y => -Z x +Y = +X!
    pushQuad(builder, i0, i1, i2, i3);
  }

  return finalizeMesh(builder);
}
