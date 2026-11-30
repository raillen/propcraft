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
  VectorTuple,
} from '../../model/assets/contract';
import { resolveCurveSegments } from './bevel';

export interface FilletedPolylineOptions {
  readonly points: readonly VectorTuple[];
  readonly bendRadiusMeters: number;
  readonly segmentsPerBend: number;
}

function sub3(a: VectorTuple, b: VectorTuple): readonly [number, number, number] {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function len3(v: readonly [number, number, number]): number {
  return Math.hypot(v[0], v[1], v[2]);
}

function normalize3(v: readonly [number, number, number]): readonly [number, number, number] {
  const l = len3(v);
  if (l <= 1e-8) return [0, 1, 0];
  return [v[0] / l, v[1] / l, v[2] / l];
}

function dot3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): readonly [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function rotateAroundAxis(
  vec: readonly [number, number, number],
  axis: readonly [number, number, number],
  angle: number,
): readonly [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const kDotV = dot3(axis, vec);
  const kCrossV = cross3(axis, vec);
  return [
    vec[0] * c + kCrossV[0] * s + axis[0] * kDotV * (1 - c),
    vec[1] * c + kCrossV[1] * s + axis[1] * kDotV * (1 - c),
    vec[2] * c + kCrossV[2] * s + axis[2] * kDotV * (1 - c),
  ];
}

/**
 * Replaces sharp polyline corners with quadratic Bezier fillets clamped safely
 * below 45% of each adjacent segment length to prevent self-intersection.
 */
export function buildFilletedPolyline(options: FilletedPolylineOptions): readonly VectorTuple[] {
  const { points, bendRadiusMeters, segmentsPerBend } = options;
  if (points.length <= 2 || bendRadiusMeters <= 1e-4) {
    return points;
  }

  const segs = Math.max(2, Math.floor(segmentsPerBend));
  const out: VectorTuple[] = [];
  const first = points[0];
  if (first) out.push(first);

  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1];
    const curr = points[i];
    const next = points[i + 1];
    if (!prev || !curr || !next) continue;

    const vIn = sub3(prev, curr);
    const vOut = sub3(next, curr);
    const lenIn = len3(vIn);
    const lenOut = len3(vOut);
    if (lenIn <= 1e-5 || lenOut <= 1e-5) {
      out.push(curr);
      continue;
    }

    const r = Math.min(bendRadiusMeters, lenIn * 0.44, lenOut * 0.44);
    const dIn = normalize3(vIn);
    const dOut = normalize3(vOut);

    // Skip nearly collinear corners
    if (dot3(dIn, dOut) < -0.996) {
      out.push(curr);
      continue;
    }

    const pStart: VectorTuple = [
      curr[0] + dIn[0] * r,
      curr[1] + dIn[1] * r,
      curr[2] + dIn[2] * r,
    ];
    const pEnd: VectorTuple = [
      curr[0] + dOut[0] * r,
      curr[1] + dOut[1] * r,
      curr[2] + dOut[2] * r,
    ];

    for (let s = 0; s <= segs; s += 1) {
      const t = s / segs;
      const omt = 1 - t;
      const px = omt * omt * pStart[0] + 2 * omt * t * curr[0] + t * t * pEnd[0];
      const py = omt * omt * pStart[1] + 2 * omt * t * curr[1] + t * t * pEnd[1];
      const pz = omt * omt * pStart[2] + 2 * omt * t * curr[2] + t * t * pEnd[2];
      const prevOut = out[out.length - 1];
      if (!prevOut || len3(sub3([px, py, pz], prevOut)) > 1e-5) {
        out.push([px, py, pz]);
      }
    }
  }

  const last = points[points.length - 1];
  const prevOut = out[out.length - 1];
  if (last && (!prevOut || len3(sub3(last, prevOut)) > 1e-5)) {
    out.push(last);
  }
  return out;
}

export interface SweepTubeOptions {
  readonly path: readonly VectorTuple[];
  readonly radiusXMeters: number;
  readonly radiusYMeters?: number;
  readonly crossSection?: 'round' | 'rounded-rect';
  readonly capEnds?: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

interface TransportFrame {
  readonly point: VectorTuple;
  readonly tangent: readonly [number, number, number];
  readonly u: readonly [number, number, number];
  readonly v: readonly [number, number, number];
  readonly arcLength: number;
}

function computeParallelTransportFrames(path: readonly VectorTuple[]): readonly TransportFrame[] {
  const frames: TransportFrame[] = [];
  if (path.length < 2) return frames;

  const tangents: (readonly [number, number, number])[] = [];
  for (let i = 0; i < path.length; i += 1) {
    const pPrev = path[Math.max(0, i - 1)];
    const pNext = path[Math.min(path.length - 1, i + 1)];
    if (!pPrev || !pNext) {
      tangents.push([0, 1, 0]);
    } else {
      tangents.push(normalize3(sub3(pNext, pPrev)));
    }
  }

  const t0 = tangents[0] ?? [0, 1, 0];
  const ref: readonly [number, number, number] =
    Math.abs(t0[0]) < 0.85 ? [1, 0, 0] : [0, 1, 0];
  let u = normalize3(cross3(ref, t0));
  let v = cross3(t0, u);
  let arcLength = 0;

  for (let i = 0; i < path.length; i += 1) {
    const pt = path[i];
    const t = tangents[i];
    if (!pt || !t) continue;

    if (i > 0) {
      const prevPt = path[i - 1];
      const prevT = tangents[i - 1];
      if (prevPt) arcLength += len3(sub3(pt, prevPt));
      if (prevT) {
        const axisRaw = cross3(prevT, t);
        const axisLen = len3(axisRaw);
        if (axisLen > 1e-6) {
          const axis: readonly [number, number, number] = [
            axisRaw[0] / axisLen,
            axisRaw[1] / axisLen,
            axisRaw[2] / axisLen,
          ];
          const cosA = Math.max(-1, Math.min(1, dot3(prevT, t)));
          const angle = Math.acos(cosA);
          u = rotateAroundAxis(u, axis, angle);
        }
        // Re-orthogonalize u against t and enforce U x V = T
        const proj = dot3(u, t);
        u = normalize3([u[0] - proj * t[0], u[1] - proj * t[1], u[2] - proj * t[2]]);
        v = cross3(t, u);
      }
    }

    frames.push({ point: pt, tangent: t, u, v, arcLength });
  }

  return frames;
}

/**
 * Sweeps a circular or rounded-rectangle tube along a 3D path using twist-free
 * parallel transport frames (U x V = T) with exact outward CCW winding.
 */
export function buildSweepTubeMesh(options: SweepTubeOptions): MeshData {
  const {
    path,
    radiusXMeters,
    crossSection = 'round',
    capEnds = true,
    lod,
    style,
  } = options;
  const radiusYMeters = options.radiusYMeters ?? radiusXMeters;

  const builder = createMeshBuilder();
  const frames = computeParallelTransportFrames(path);
  if (frames.length < 2) {
    return finalizeMesh(builder);
  }

  const radialSegs =
    crossSection === 'rounded-rect'
      ? Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 8)))
      : resolveCurveSegments(14, lod, style, 6);

  // Build unit cross-section profile (cos, sin) and outward normal directions
  const profilePts: { readonly pu: number; readonly pv: number; readonly nu: number; readonly nv: number }[] = [];
  for (let s = 0; s <= radialSegs; s += 1) {
    const theta = (s / radialSegs) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    if (crossSection === 'rounded-rect') {
      // Superellipse n=4 for crisp bent-steel flat-oval / rounded-bar feel
      const signC = Math.sign(cosT);
      const signS = Math.sign(sinT);
      const pu = signC * Math.pow(Math.abs(cosT), 0.55) * radiusXMeters;
      const pv = signS * Math.pow(Math.abs(sinT), 0.55) * radiusYMeters;
      const nLen = Math.hypot(cosT / Math.max(radiusXMeters, 1e-4), sinT / Math.max(radiusYMeters, 1e-4)) || 1;
      profilePts.push({
        pu,
        pv,
        nu: (cosT / Math.max(radiusXMeters, 1e-4)) / nLen,
        nv: (sinT / Math.max(radiusYMeters, 1e-4)) / nLen,
      });
    } else {
      profilePts.push({
        pu: cosT * radiusXMeters,
        pv: sinT * radiusYMeters,
        nu: cosT,
        nv: sinT,
      });
    }
  }

  const totalArc = Math.max(frames[frames.length - 1]?.arcLength ?? 1, 0.05);
  const rings: number[][] = [];

  for (const frame of frames) {
    const vCoord = frame.arcLength / totalArc;
    const row: number[] = [];
    for (let s = 0; s <= radialSegs; s += 1) {
      const p = profilePts[s];
      if (!p) continue;
      const px = frame.point[0] + frame.u[0] * p.pu + frame.v[0] * p.pv;
      const py = frame.point[1] + frame.u[1] * p.pu + frame.v[1] * p.pv;
      const pz = frame.point[2] + frame.u[2] * p.pu + frame.v[2] * p.pv;
      const nx = frame.u[0] * p.nu + frame.v[0] * p.nv;
      const ny = frame.u[1] * p.nu + frame.v[1] * p.nv;
      const nz = frame.u[2] * p.nu + frame.v[2] * p.nv;
      row.push(pushVertex(builder, px, py, pz, nx, ny, nz, s / radialSegs, vCoord));
    }
    rings.push(row);
  }

  for (let i = 0; i < rings.length - 1; i += 1) {
    const curr = rings[i];
    const next = rings[i + 1];
    if (!curr || !next) continue;
    for (let s = 0; s < radialSegs; s += 1) {
      const a = curr[s];
      const b = curr[s + 1];
      const c = next[s + 1];
      const d = next[s];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        pushQuad(builder, a, b, c, d);
      }
    }
  }

  if (capEnds) {
    const firstFrame = frames[0];
    const lastFrame = frames[frames.length - 1];
    if (firstFrame) {
      const nt: readonly [number, number, number] = [
        -firstFrame.tangent[0],
        -firstFrame.tangent[1],
        -firstFrame.tangent[2],
      ];
      const center = pushVertex(
        builder,
        firstFrame.point[0],
        firstFrame.point[1],
        firstFrame.point[2],
        nt[0],
        nt[1],
        nt[2],
        0.5,
        0.5,
      );
      const capRing: number[] = [];
      for (let s = 0; s < radialSegs; s += 1) {
        const p = profilePts[s];
        if (!p) continue;
        capRing.push(
          pushVertex(
            builder,
            firstFrame.point[0] + firstFrame.u[0] * p.pu + firstFrame.v[0] * p.pv,
            firstFrame.point[1] + firstFrame.u[1] * p.pu + firstFrame.v[1] * p.pv,
            firstFrame.point[2] + firstFrame.u[2] * p.pu + firstFrame.v[2] * p.pv,
            nt[0],
            nt[1],
            nt[2],
            p.nu * 0.5 + 0.5,
            p.nv * 0.5 + 0.5,
          ),
        );
      }
      for (let s = 0; s < radialSegs; s += 1) {
        const p0 = capRing[s];
        const p1 = capRing[(s + 1) % radialSegs];
        if (p0 !== undefined && p1 !== undefined) {
          pushTriangle(builder, center, p1, p0);
        }
      }
    }

    if (lastFrame) {
      const nt = lastFrame.tangent;
      const center = pushVertex(
        builder,
        lastFrame.point[0],
        lastFrame.point[1],
        lastFrame.point[2],
        nt[0],
        nt[1],
        nt[2],
        0.5,
        0.5,
      );
      const capRing: number[] = [];
      for (let s = 0; s < radialSegs; s += 1) {
        const p = profilePts[s];
        if (!p) continue;
        capRing.push(
          pushVertex(
            builder,
            lastFrame.point[0] + lastFrame.u[0] * p.pu + lastFrame.v[0] * p.pv,
            lastFrame.point[1] + lastFrame.u[1] * p.pu + lastFrame.v[1] * p.pv,
            lastFrame.point[2] + lastFrame.u[2] * p.pu + lastFrame.v[2] * p.pv,
            nt[0],
            nt[1],
            nt[2],
            p.nu * 0.5 + 0.5,
            p.nv * 0.5 + 0.5,
          ),
        );
      }
      for (let s = 0; s < radialSegs; s += 1) {
        const p0 = capRing[s];
        const p1 = capRing[(s + 1) % radialSegs];
        if (p0 !== undefined && p1 !== undefined) {
          pushTriangle(builder, center, p0, p1);
        }
      }
    }
  }

  return finalizeMesh(builder);
}
