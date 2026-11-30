import {
  createMeshBuilder,
  finalizeMesh,
  pushQuad,
  pushTriangle,
  pushVertex,
} from '../../core/geometry/mesh-math';
import type { MeshData } from '../../model/assets/contract';

export interface RadialProfilePoint {
  readonly y: number;
  readonly radius: number;
}

export interface RevolutionSurfaceOptions {
  readonly profile: readonly RadialProfilePoint[];
  readonly radialSegments: number;
  readonly invertNormals?: boolean;
  readonly capBottom?: boolean;
  readonly capTop?: boolean;
  readonly uRepeat?: number;
}

function computeProfileNormals(
  profile: readonly RadialProfilePoint[],
  invert: boolean,
): readonly (readonly [number, number])[] {
  const result: (readonly [number, number])[] = [];
  const sign = invert ? -1 : 1;

  for (let i = 0; i < profile.length; i += 1) {
    const prev = profile[Math.max(0, i - 1)];
    const next = profile[Math.min(profile.length - 1, i + 1)];
    if (!prev || !next) {
      result.push([sign, 0]);
      continue;
    }
    const dy = next.y - prev.y;
    const dr = next.radius - prev.radius;
    // Tangent along increasing y is (dr, dy). Outward normal in (r, y) is (dy, -dr).
    const len = Math.hypot(dy, dr) || 1;
    result.push([(dy / len) * sign, (-dr / len) * sign]);
  }
  return result;
}

export function buildRevolutionSurfaceMesh(options: RevolutionSurfaceOptions): MeshData {
  const {
    profile,
    radialSegments,
    invertNormals = false,
    capBottom = false,
    capTop = false,
    uRepeat = 1,
  } = options;

  const segs = Math.max(6, Math.floor(radialSegments));
  const builder = createMeshBuilder();
  if (profile.length < 2) {
    return finalizeMesh(builder);
  }

  const profileNormals = computeProfileNormals(profile, invertNormals);

  // Arc length for undistorted vertical UV coordinate.
  const arcLengths: number[] = [0];
  let totalArc = 0;
  for (let i = 1; i < profile.length; i += 1) {
    const a = profile[i - 1];
    const b = profile[i];
    if (a && b) {
      totalArc += Math.hypot(b.radius - a.radius, b.y - a.y);
    }
    arcLengths.push(totalArc);
  }
  const invArc = totalArc > 1e-5 ? 1 / totalArc : 1;

  const rings: number[][] = [];
  for (let r = 0; r < profile.length; r += 1) {
    const pt = profile[r];
    const pn = profileNormals[r];
    if (!pt || !pn) continue;
    const row: number[] = [];
    const vCoord = (arcLengths[r] ?? 0) * invArc;

    for (let s = 0; s <= segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const px = pt.radius * cosT;
      const pz = -pt.radius * sinT;
      const nx = pn[0] * cosT;
      const ny = pn[1];
      const nz = -pn[0] * sinT;
      const uCoord = (s / segs) * uRepeat;
      row.push(pushVertex(builder, px, pt.y, pz, nx, ny, nz, uCoord, vCoord));
    }
    rings.push(row);
  }

  for (let r = 0; r < rings.length - 1; r += 1) {
    const lower = rings[r];
    const upper = rings[r + 1];
    if (!lower || !upper) continue;
    for (let s = 0; s < segs; s += 1) {
      const a = lower[s];
      const b = lower[s + 1];
      const c = upper[s + 1];
      const d = upper[s];
      if (a === undefined || b === undefined || c === undefined || d === undefined) continue;
      if (invertNormals) {
        pushQuad(builder, a, d, c, b);
      } else {
        pushQuad(builder, a, b, c, d);
      }
    }
  }

  const first = profile[0];
  const last = profile[profile.length - 1];

  if (capBottom && first && first.radius > 1e-4) {
    const ny = invertNormals ? 1 : -1;
    const center = pushVertex(builder, 0, first.y, 0, 0, ny, 0, 0.5, 0.5);
    const capRing: number[] = [];
    for (let s = 0; s < segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      capRing.push(
        pushVertex(
          builder,
          first.radius * cosT,
          first.y,
          -first.radius * sinT,
          0,
          ny,
          0,
          cosT * 0.5 + 0.5,
          -sinT * 0.5 + 0.5,
        ),
      );
    }
    for (let s = 0; s < segs; s += 1) {
      const p0 = capRing[s];
      const p1 = capRing[(s + 1) % segs];
      if (p0 === undefined || p1 === undefined) continue;
      if (invertNormals) {
        pushTriangle(builder, center, p0, p1);
      } else {
        pushTriangle(builder, center, p1, p0);
      }
    }
  }

  if (capTop && last && last.radius > 1e-4) {
    const ny = invertNormals ? -1 : 1;
    const center = pushVertex(builder, 0, last.y, 0, 0, ny, 0, 0.5, 0.5);
    const capRing: number[] = [];
    for (let s = 0; s < segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      capRing.push(
        pushVertex(
          builder,
          last.radius * cosT,
          last.y,
          -last.radius * sinT,
          0,
          ny,
          0,
          cosT * 0.5 + 0.5,
          -sinT * 0.5 + 0.5,
        ),
      );
    }
    for (let s = 0; s < segs; s += 1) {
      const p0 = capRing[s];
      const p1 = capRing[(s + 1) % segs];
      if (p0 === undefined || p1 === undefined) continue;
      if (invertNormals) {
        pushTriangle(builder, center, p1, p0);
      } else {
        pushTriangle(builder, center, p0, p1);
      }
    }
  }

  return finalizeMesh(builder);
}

export interface HollowVesselRimOptions {
  readonly yMeters: number;
  readonly innerRadiusMeters: number;
  readonly outerRadiusMeters: number;
  readonly radialSegments: number;
  readonly normalY: 1 | -1;
}

export function buildAnnularRimMesh(options: HollowVesselRimOptions): MeshData {
  const { yMeters, innerRadiusMeters, outerRadiusMeters, radialSegments, normalY } = options;
  const segs = Math.max(6, Math.floor(radialSegments));
  const builder = createMeshBuilder();

  const innerRing: number[] = [];
  const outerRing: number[] = [];
  for (let s = 0; s <= segs; s += 1) {
    const theta = (s / segs) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const u = s / segs;
    innerRing.push(
      pushVertex(
        builder,
        innerRadiusMeters * cosT,
        yMeters,
        -innerRadiusMeters * sinT,
        0,
        normalY,
        0,
        u,
        0,
      ),
    );
    outerRing.push(
      pushVertex(
        builder,
        outerRadiusMeters * cosT,
        yMeters,
        -outerRadiusMeters * sinT,
        0,
        normalY,
        0,
        u,
        1,
      ),
    );
  }

  for (let s = 0; s < segs; s += 1) {
    const i0 = innerRing[s];
    const i1 = innerRing[s + 1];
    const o1 = outerRing[s + 1];
    const o0 = outerRing[s];
    if (i0 === undefined || i1 === undefined || o1 === undefined || o0 === undefined) continue;
    if (normalY > 0) {
      // Looking down from +Y: outer->inner counter-clockwise
      pushQuad(builder, o0, o1, i1, i0);
    } else {
      pushQuad(builder, i0, i1, o1, o0);
    }
  }

  return finalizeMesh(builder);
}

export interface ContouredBandOptions {
  readonly yCenterMeters: number;
  readonly widthMeters: number;
  readonly thicknessMeters: number;
  readonly radialSegments: number;
  readonly verticalSamples: number;
  readonly radiusAtY: (yMeters: number) => number;
  readonly bevelMeters: number;
}

export function buildContouredBandMesh(options: ContouredBandOptions): MeshData {
  const {
    yCenterMeters,
    widthMeters,
    thicknessMeters,
    radialSegments,
    verticalSamples,
    radiusAtY,
    bevelMeters,
  } = options;

  const segs = Math.max(8, Math.floor(radialSegments));
  const yMin = yCenterMeters - widthMeters * 0.5;
  const yMax = yCenterMeters + widthMeters * 0.5;
  const safeBevel = Math.min(bevelMeters, thicknessMeters * 0.4, widthMeters * 0.25);

  // Build closed cross-section loop in (radius, y) plane that hugs radiusAtY(y) from below to above:
  // Outer curved face (with top/bottom chamfer) + top & bottom edges + inner contact face slightly embedded by 0.5mm for zero-gap seat.
  const seatOverlap = 0.0008;
  const outerPoints: RadialProfilePoint[] = [];
  const samples = Math.max(2, verticalSamples);

  outerPoints.push({ y: yMin, radius: Math.max(0.01, radiusAtY(yMin) - seatOverlap) });
  outerPoints.push({ y: yMin, radius: radiusAtY(yMin) + thicknessMeters - safeBevel });
  if (safeBevel > 1e-5) {
    outerPoints.push({ y: yMin + safeBevel, radius: radiusAtY(yMin + safeBevel) + thicknessMeters });
  }
  for (let i = 1; i < samples; i += 1) {
    const t = i / samples;
    const y = yMin + safeBevel + t * (widthMeters - safeBevel * 2);
    outerPoints.push({ y, radius: radiusAtY(y) + thicknessMeters });
  }
  if (safeBevel > 1e-5) {
    outerPoints.push({ y: yMax - safeBevel, radius: radiusAtY(yMax - safeBevel) + thicknessMeters });
  }
  outerPoints.push({ y: yMax, radius: radiusAtY(yMax) + thicknessMeters - safeBevel });
  outerPoints.push({ y: yMax, radius: Math.max(0.01, radiusAtY(yMax) - seatOverlap) });

  const builder = createMeshBuilder();

  // Build each segment between consecutive cross-section points with exact per-segment outward face normals
  // so hoops show crisp chamfered metallic edges without shading artifacts.
  for (let p = 0; p < outerPoints.length - 1; p += 1) {
    const a = outerPoints[p];
    const b = outerPoints[p + 1];
    if (!a || !b) continue;
    const dy = b.y - a.y;
    const dr = b.radius - a.radius;
    const segLen = Math.hypot(dy, dr);
    if (segLen < 1e-6) continue;
    const nr = dy / segLen;
    const ny = -dr / segLen;

    const ringA: number[] = [];
    const ringB: number[] = [];
    const v0 = p / (outerPoints.length - 1);
    const v1 = (p + 1) / (outerPoints.length - 1);

    for (let s = 0; s <= segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const u = s / segs;
      const nx = nr * cosT;
      const nz = -nr * sinT;

      ringA.push(pushVertex(builder, a.radius * cosT, a.y, -a.radius * sinT, nx, ny, nz, u, v0));
      ringB.push(pushVertex(builder, b.radius * cosT, b.y, -b.radius * sinT, nx, ny, nz, u, v1));
    }

    for (let s = 0; s < segs; s += 1) {
      const i0 = ringA[s];
      const i1 = ringA[s + 1];
      const i2 = ringB[s + 1];
      const i3 = ringB[s];
      if (i0 !== undefined && i1 !== undefined && i2 !== undefined && i3 !== undefined) {
        pushQuad(builder, i0, i1, i2, i3);
      }
    }
  }

  return finalizeMesh(builder);
}

export interface StaveShellOptions {
  readonly profile: readonly RadialProfilePoint[];
  readonly staveCount: number;
  readonly grooveDepthMeters: number;
  readonly grooveWidthRatio: number;
  readonly radiusJitterPerStave: readonly number[];
}

export function buildCoopedStavesMesh(options: StaveShellOptions): MeshData {
  const {
    profile,
    staveCount,
    grooveDepthMeters,
    grooveWidthRatio,
    radiusJitterPerStave,
  } = options;

  const builder = createMeshBuilder();
  if (profile.length < 2 || staveCount < 3) {
    return finalizeMesh(builder);
  }

  const sectorAngle = (Math.PI * 2) / staveCount;
  const edgeFrac = Math.min(0.22, Math.max(0.04, grooveWidthRatio));
  const profileNormals = computeProfileNormals(profile, false);

  const arcLengths: number[] = [0];
  let totalArc = 0;
  for (let i = 1; i < profile.length; i += 1) {
    const a = profile[i - 1];
    const b = profile[i];
    if (a && b) {
      totalArc += Math.hypot(b.radius - a.radius, b.y - a.y);
    }
    arcLengths.push(totalArc);
  }
  const invArc = totalArc > 1e-5 ? 1 / totalArc : 1;

  // Each stave gets 4 angular columns across its sector:
  // left seam (inset), left shoulder (full), right shoulder (full), right seam (inset).
  const angularOffsets: readonly { frac: number; inset: number; normalTwist: number }[] = [
    { frac: 0.0, inset: grooveDepthMeters, normalTwist: -0.42 },
    { frac: edgeFrac, inset: 0, normalTwist: -0.06 },
    { frac: 1 - edgeFrac, inset: 0, normalTwist: 0.06 },
    { frac: 1.0, inset: grooveDepthMeters, normalTwist: 0.42 },
  ];

  for (let stave = 0; stave < staveCount; stave += 1) {
    const startAngle = stave * sectorAngle;
    const jitter = radiusJitterPerStave[stave] ?? 0;
    const uBase = stave / staveCount;
    const uSpan = 1 / staveCount;

    const rings: number[][] = [];
    for (let r = 0; r < profile.length; r += 1) {
      const pt = profile[r];
      const pn = profileNormals[r];
      if (!pt || !pn) continue;
      const vCoord = (arcLengths[r] ?? 0) * invArc;
      const row: number[] = [];

      for (const col of angularOffsets) {
        const theta = startAngle + col.frac * sectorAngle;
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        // Subtle radial cosmetic variation per stave tapers to 0 at top & bottom rims so lids and floor stay flush.
        const rimFade = Math.sin((r / (profile.length - 1)) * Math.PI);
        const localRadius = Math.max(0.02, pt.radius - col.inset + jitter * rimFade);

        const px = localRadius * cosT;
        const pz = -localRadius * sinT;

        const twistedAngle = theta + col.normalTwist;
        const nx = pn[0] * Math.cos(twistedAngle);
        const ny = pn[1];
        const nz = -pn[0] * Math.sin(twistedAngle);

        const uCoord = uBase + col.frac * uSpan;
        row.push(pushVertex(builder, px, pt.y, pz, nx, ny, nz, uCoord, vCoord));
      }
      rings.push(row);
    }

    for (let r = 0; r < rings.length - 1; r += 1) {
      const lower = rings[r];
      const upper = rings[r + 1];
      if (!lower || !upper) continue;
      for (let c = 0; c < angularOffsets.length - 1; c += 1) {
        const i0 = lower[c];
        const i1 = lower[c + 1];
        const i2 = upper[c + 1];
        const i3 = upper[c];
        if (i0 !== undefined && i1 !== undefined && i2 !== undefined && i3 !== undefined) {
          pushQuad(builder, i0, i1, i2, i3);
        }
      }
    }
  }

  return finalizeMesh(builder);
}

export interface TubularRingOptions {
  readonly yCenterMeters: number;
  readonly majorRadiusMeters: number;
  readonly tubeRadiusMeters: number;
  readonly radialSegments: number;
  readonly tubeSegments: number;
}

export function buildTubularRingMesh(options: TubularRingOptions): MeshData {
  const {
    yCenterMeters,
    majorRadiusMeters,
    tubeRadiusMeters,
    radialSegments,
    tubeSegments,
  } = options;

  const rSegs = Math.max(10, Math.floor(radialSegments));
  const tSegs = Math.max(6, Math.floor(tubeSegments));
  const builder = createMeshBuilder();

  const rings: number[][] = [];
  for (let i = 0; i <= rSegs; i += 1) {
    const theta = (i / rSegs) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const u = i / rSegs;
    const row: number[] = [];

    for (let j = 0; j <= tSegs; j += 1) {
      const phi = (j / tSegs) * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);
      const r = majorRadiusMeters + tubeRadiusMeters * cosP;
      const px = r * cosT;
      const py = yCenterMeters + tubeRadiusMeters * sinP;
      const pz = -r * sinT;
      const nx = cosP * cosT;
      const ny = sinP;
      const nz = -cosP * sinT;
      const v = j / tSegs;
      row.push(pushVertex(builder, px, py, pz, nx, ny, nz, u, v));
    }
    rings.push(row);
  }

  for (let i = 0; i < rSegs; i += 1) {
    const curr = rings[i];
    const next = rings[i + 1];
    if (!curr || !next) continue;
    for (let j = 0; j < tSegs; j += 1) {
      const a = curr[j];
      const b = next[j];
      const c = next[j + 1];
      const d = curr[j + 1];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        pushQuad(builder, a, b, c, d);
      }
    }
  }

  return finalizeMesh(builder);
}
