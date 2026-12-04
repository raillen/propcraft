import {
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushQuad,
  pushTriangle,
  pushVertex,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../model/assets/contract';
import type { DesignStyleId } from '../../model/design-styles/contract';
import { resolveCurveSegments } from './bevel';
import {
  applyConditionToMaterial,
  applyMaterialSlotOverride,
  mergeDesignRoleWithUserOverrides,
  type MaterialHarmonizeOptions,
} from './material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh } from './panel';
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from './revolution';
import { buildFilletedPolyline, buildSweepTubeMesh } from './sweep';

export type SteampunkMaterialRole =
  | 'aged-brass'
  | 'burnished-copper'
  | 'cast-iron'
  | 'mahogany-wood'
  | 'aged-leather'
  | 'edison-glow'
  | 'gauge-dial'
  | 'clockwork-screen'
  | 'alchemical-glass'
  | 'valve-crimson';

export function createSteampunkMaterial(
  role: SteampunkMaterialRole,
  template?: Partial<PartMaterialSpec>,
): PartMaterialSpec {
  const baseCommon = {
    grainDirection: template?.grainDirection ?? ('vertical' as const),
    tintSeed: template?.tintSeed ?? 29,
  };

  switch (role) {
    case 'aged-brass':
      return {
        ...baseCommon,
        preset: 'fantasy-ornate',
        baseColor: '#c49844',
        roughness: 0.3,
        metalness: 0.88,
        textureScale: 1.1,
        wear: 0.14,
        rust: 0.02,
        colorVariation: 0.06,
        finish: 'satin',
        bumpScaleFactor: 1.15,
        envMapIntensity: 1.12,
      };
    case 'burnished-copper':
      return {
        ...baseCommon,
        preset: 'fantasy-ornate',
        baseColor: '#9e4d27',
        roughness: 0.38,
        metalness: 0.78,
        textureScale: 1.15,
        wear: 0.22,
        rust: 0.04,
        colorVariation: 0.09,
        finish: 'satin',
        bumpScaleFactor: 1.15,
        envMapIntensity: 1.08,
      };
    case 'cast-iron':
      return {
        ...baseCommon,
        preset: 'metal-iron',
        baseColor: '#322d2a',
        roughness: 0.48,
        metalness: 0.8,
        textureScale: 1.2,
        wear: 0.2,
        rust: 0.05,
        colorVariation: 0.05,
        finish: 'matte',
        bumpScaleFactor: 1.18,
      };
    case 'mahogany-wood':
      return {
        ...baseCommon,
        preset: 'wood-dark',
        baseColor: '#522c19',
        roughness: 0.48,
        metalness: 0.0,
        textureScale: 1.15,
        wear: 0.15,
        rust: 0.0,
        colorVariation: 0.09,
        finish: 'satin',
      };
    case 'aged-leather':
      return {
        ...baseCommon,
        preset: 'leather-grain',
        baseColor: '#5c2c17',
        roughness: 0.68,
        metalness: 0.0,
        textureScale: 1.5,
        wear: 0.2,
        rust: 0.0,
        colorVariation: 0.09,
        finish: 'matte',
      };
    case 'edison-glow':
      return {
        ...baseCommon,
        preset: 'display-glass',
        baseColor: '#ffa23c',
        roughness: 0.14,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'gloss',
        screenPattern: 'solid-color',
        emissiveIntensity: 1.55,
      };
    case 'gauge-dial':
      return {
        ...baseCommon,
        preset: 'display-glass',
        baseColor: '#ede1c4',
        roughness: 0.18,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.0,
        finish: 'gloss',
        screenPattern: 'pressure-gauge',
        emissiveIntensity: 0.18,
      };
    case 'clockwork-screen':
      return {
        ...baseCommon,
        preset: 'display-glass',
        baseColor: '#236e42',
        roughness: 0.14,
        metalness: 0.04,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'gloss',
        screenPattern: 'steampunk-clockwork',
        emissiveIntensity: 0.82,
      };
    case 'alchemical-glass':
      return {
        ...baseCommon,
        preset: 'glass-clear',
        baseColor: '#cde0d4',
        roughness: 0.08,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'gloss',
        opacity: 0.48,
      };
    case 'valve-crimson':
      return {
        ...baseCommon,
        preset: 'metal-painted',
        baseColor: '#7c251c',
        roughness: 0.42,
        metalness: 0.25,
        textureScale: 1.0,
        wear: 0.22,
        rust: 0.04,
        colorVariation: 0.05,
        finish: 'satin',
      };
  }
}

export function harmonizeSteampunkMaterial(
  designStyle: DesignStyleId,
  role: SteampunkMaterialRole,
  baseMaterial: PartMaterialSpec,
  options?: MaterialHarmonizeOptions,
): PartMaterialSpec {
  if (designStyle !== 'steampunk') {
    let resolved = baseMaterial;
    if (options?.condition) {
      resolved = applyConditionToMaterial(resolved, options.condition);
    }
    if (options?.slotOverride) {
      resolved = applyMaterialSlotOverride(resolved, options.slotOverride);
    }
    return resolved;
  }
  const roleMaterial = createSteampunkMaterial(role, baseMaterial);
  return mergeDesignRoleWithUserOverrides(roleMaterial, baseMaterial, options);
}

export interface BrassGearOptions {
  readonly outerRadiusMeters: number;
  readonly thicknessMeters: number;
  readonly teethCount?: number;
  readonly orientation?: 'xy' | 'xz' | 'yz';
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a manifold toothed Victorian brass clockwork spur gear with raised central hub.
 * Default orientation='xy' lies centered at origin with thickness spanning [-thickness/2, +thickness/2] along Z.
 */
export function buildBrassGearMesh(options: BrassGearOptions): MeshData {
  const { outerRadiusMeters: rOut, thicknessMeters: thick, lod, style } = options;
  const baseTeeth = Math.max(6, Math.min(48, options.teethCount ?? 10));
  const teeth = lod === 0 ? baseTeeth : lod === 1 ? Math.max(6, Math.round(baseTeeth * 0.75)) : 6;
  const rRoot = rOut * 0.8;
  const rHub = rOut * 0.34;
  const halfT = thick * 0.5;

  // Build 4 samples per tooth around XZ perimeter (CCW: +cos, -sin) then rotate to requested orientation.
  const ringPts: { x: number; z: number }[] = [];
  for (let t = 0; t < teeth; t += 1) {
    const a0 = (t / teeth) * Math.PI * 2;
    const a1 = ((t + 0.22) / teeth) * Math.PI * 2;
    const a2 = ((t + 0.5) / teeth) * Math.PI * 2;
    const a3 = ((t + 0.74) / teeth) * Math.PI * 2;
    ringPts.push(
      { x: Math.cos(a0) * rRoot, z: -Math.sin(a0) * rRoot },
      { x: Math.cos(a1) * rOut, z: -Math.sin(a1) * rOut },
      { x: Math.cos(a2) * rOut, z: -Math.sin(a2) * rOut },
      { x: Math.cos(a3) * rRoot, z: -Math.sin(a3) * rRoot },
    );
  }

  const n = ringPts.length;
  const b = createMeshBuilder();

  // Outer perimeter side quads with crisp per-face outward normals
  for (let i = 0; i < n; i += 1) {
    const p0 = ringPts[i];
    const p1 = ringPts[(i + 1) % n];
    if (!p0 || !p1) continue;
    const dx = p1.x - p0.x;
    const dz = p1.z - p0.z;
    const len = Math.hypot(dx, dz) || 1;
    // CCW in XZ -> outward normal is (-dz, 0, dx)
    const nx = -dz / len;
    const nz = dx / len;
    const u0 = i / n;
    const u1 = (i + 1) / n;
    const v0 = pushVertex(b, p0.x, -halfT, p0.z, nx, 0, nz, u0, 0);
    const v1 = pushVertex(b, p1.x, -halfT, p1.z, nx, 0, nz, u1, 0);
    const v2 = pushVertex(b, p1.x, halfT, p1.z, nx, 0, nz, u1, 1);
    const v3 = pushVertex(b, p0.x, halfT, p0.z, nx, 0, nz, u0, 1);
    pushQuad(b, v0, v1, v2, v3);
  }

  // Top (+Y) & bottom (-Y) faces fanning from center to perimeter
  const topCenter = pushVertex(b, 0, halfT, 0, 0, 1, 0, 0.5, 0.5);
  const botCenter = pushVertex(b, 0, -halfT, 0, 0, -1, 0, 0.5, 0.5);
  const topRim: number[] = [];
  const botRim: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const p = ringPts[i];
    if (!p) continue;
    const u = 0.5 + (p.x / (rOut * 2));
    const v = 0.5 + (p.z / (rOut * 2));
    topRim.push(pushVertex(b, p.x, halfT, p.z, 0, 1, 0, u, v));
    botRim.push(pushVertex(b, p.x, -halfT, p.z, 0, -1, 0, u, v));
  }
  for (let i = 0; i < n; i += 1) {
    const t0 = topRim[i];
    const t1 = topRim[(i + 1) % n];
    const b0 = botRim[i];
    const b1 = botRim[(i + 1) % n];
    if (t0 !== undefined && t1 !== undefined) {
      pushTriangle(b, topCenter, t0, t1);
    }
    if (b0 !== undefined && b1 !== undefined) {
      pushTriangle(b, botCenter, b1, b0);
    }
  }

  const parts: MeshData[] = [finalizeMesh(b)];

  // Stepped raised central axle hub + collar boss on both sides (gives strong 3D depth)
  const hubSegs = Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 8)));
  const hubHeight = thick * 1.65;
  parts.push(
    translateMesh(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: rHub * 0.78 },
          { y: hubHeight * 0.14, radius: rHub },
          { y: hubHeight * 0.86, radius: rHub },
          { y: hubHeight, radius: rHub * 0.78 },
        ],
        radialSegments: hubSegs,
        capBottom: true,
        capTop: true,
      }),
      0,
      -hubHeight * 0.5,
      0,
    ),
  );

  // Decorative inner recessed spoke-ring lip on LOD0
  if (lod === 0 && rOut >= 0.03) {
    parts.push(
      buildTubularRingMesh({
        yCenterMeters: halfT * 0.82,
        majorRadiusMeters: rOut * 0.58,
        tubeRadiusMeters: Math.max(0.0022, thick * 0.24),
        radialSegments: hubSegs,
        tubeSegments: 6,
      }),
    );
  }

  const xzGear = mergeMeshes(parts);
  const orientation = options.orientation ?? 'xy';
  if (orientation === 'xz') {
    return xzGear;
  }
  if (orientation === 'yz') {
    return rotateMeshEulerXYZ(xzGear, 0, 0, Math.PI * 0.5);
  }
  return rotateMeshEulerXYZ(xzGear, Math.PI * 0.5, 0, 0);
}

export interface PressureGaugeOptions {
  readonly radiusMeters: number;
  readonly depthMeters?: number;
  readonly includeStem?: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

export interface PressureGaugeResult {
  readonly housingMesh: MeshData;
  readonly dialMesh: MeshData;
}

/**
 * Builds a Victorian circular brass pressure gauge facing +Z with back at z=0.
 * Dial face carries clean 0..1 planar UVs mapped to the procedural 'gauge-dial' texture.
 */
export function buildPressureGaugeMesh(options: PressureGaugeOptions): PressureGaugeResult {
  const { radiusMeters: r, lod, style } = options;
  const depth = options.depthMeters ?? Math.max(0.016, r * 0.45);
  const radialSegs = Math.max(10, Math.round(resolveCurveSegments(18, lod, style, 10)));

  const housingParts: MeshData[] = [
    rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: r * 0.92 },
          { y: depth * 0.18, radius: r },
          { y: depth * 0.82, radius: r },
          { y: depth, radius: r * 1.07 },
          { y: depth * 1.08, radius: r * 0.96 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
      Math.PI * 0.5,
      0,
      0,
    ),
  ];

  // Front raised brass bezel ring around the ivory dial
  if (lod < 2) {
    housingParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildTubularRingMesh({
            yCenterMeters: 0,
            majorRadiusMeters: r * 0.96,
            tubeRadiusMeters: Math.max(0.003, r * 0.11),
            radialSegments: radialSegs,
            tubeSegments: 6,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        0,
        0,
        depth * 1.06,
      ),
    );
  }

  if (options.includeStem) {
    const stemH = r * 0.65;
    housingParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: r * 0.24 },
            { y: stemH * 0.25, radius: r * 0.16 },
            { y: stemH * 0.75, radius: r * 0.16 },
            { y: stemH, radius: r * 0.22 },
          ],
          radialSegments: Math.max(8, Math.round(radialSegs * 0.5)),
          capBottom: true,
          capTop: true,
        }),
        0,
        -r - stemH * 0.85,
        depth * 0.48,
      ),
    );
  }

  // Planar +Z dial face disc with exact 0..1 UVs so the procedural gauge texture maps 1:1
  const dialR = r * 0.88;
  const dialZ = depth * 1.09;
  const db = createMeshBuilder();
  const centerIdx = pushVertex(db, 0, 0, dialZ, 0, 0, 1, 0.5, 0.5);
  const rim: number[] = [];
  for (let i = 0; i < radialSegs; i += 1) {
    const ang = (i / radialSegs) * Math.PI * 2;
    const cx = Math.cos(ang);
    const sy = Math.sin(ang);
    rim.push(
      pushVertex(
        db,
        cx * dialR,
        sy * dialR,
        dialZ,
        0,
        0,
        1,
        0.5 + cx * 0.48,
        0.5 + sy * 0.48,
      ),
    );
  }
  for (let i = 0; i < radialSegs; i += 1) {
    const p0 = rim[i];
    const p1 = rim[(i + 1) % radialSegs];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(db, centerIdx, p0, p1);
    }
  }

  return {
    housingMesh: mergeMeshes(housingParts),
    dialMesh: finalizeMesh(db),
  };
}

export interface ValveWheelOptions {
  readonly radiusMeters: number;
  readonly spokeCount?: number;
  readonly orientation?: 'xy' | 'xz' | 'yz';
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a classic Victorian steam valve handwheel (torus rim + radial spokes + central stem boss).
 */
export function buildValveWheelMesh(options: ValveWheelOptions): MeshData {
  const { radiusMeters: r, lod, style } = options;
  const radialSegs = Math.max(10, Math.round(resolveCurveSegments(16, lod, style, 10)));
  const tubeR = Math.max(0.004, r * 0.13);
  const parts: MeshData[] = [
    buildTubularRingMesh({
      yCenterMeters: 0,
      majorRadiusMeters: r,
      tubeRadiusMeters: tubeR,
      radialSegments: radialSegs,
      tubeSegments: 6,
    }),
  ];

  // Radial spokes connecting central hub to outer handwheel ring
  const requestedSpokes = Math.max(3, Math.min(8, Math.round(options.spokeCount ?? 4)));
  const spokeCount = lod === 2 ? Math.min(3, requestedSpokes) : requestedSpokes;
  for (let i = 0; i < spokeCount; i += 1) {
    const ang = (i / spokeCount) * Math.PI * 2;
    parts.push(
      buildStrutMesh({
        start: [0, 0, 0],
        end: [Math.cos(ang) * r, 0, -Math.sin(ang) * r],
        widthMeters: tubeR * 1.25,
        isRound: true,
        lod: lod === 0 ? 1 : lod,
        style,
      }),
    );
  }

  // Central hub nut
  parts.push(
    translateMesh(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: r * 0.22 },
          { y: tubeR * 2.4, radius: r * 0.22 },
        ],
        radialSegments: 8,
        capBottom: true,
        capTop: true,
      }),
      0,
      -tubeR * 1.2,
      0,
    ),
  );

  const xzWheel = mergeMeshes(parts);
  const orientation = options.orientation ?? 'xz';
  if (orientation === 'xz') return xzWheel;
  if (orientation === 'yz') return rotateMeshEulerXYZ(xzWheel, 0, 0, Math.PI * 0.5);
  return rotateMeshEulerXYZ(xzWheel, Math.PI * 0.5, 0, 0);
}

export interface SteamPipeRunOptions {
  readonly points: readonly VectorTuple[];
  readonly pipeRadiusMeters: number;
  readonly bendRadiusMeters?: number;
  readonly addEndCollars?: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Sweeps a smooth copper/brass steam pipe along a 3D polyline with optional mounting flange collars.
 */
export function buildSteamPipeRunMesh(options: SteamPipeRunOptions): MeshData {
  const { points, pipeRadiusMeters: r, lod, style } = options;
  let minSegLen = Infinity;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (!a || !b) continue;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (len > 1e-6 && len < minSegLen) {
      minSegLen = len;
    }
  }
  const requestedBend = options.bendRadiusMeters ?? Math.max(0.015, r * 2.4);
  const safeBend = Number.isFinite(minSegLen)
    ? Math.min(requestedBend, Math.max(0.002, minSegLen * 0.42))
    : requestedBend;
  const path = buildFilletedPolyline({
    points,
    bendRadiusMeters: safeBend,
    segmentsPerBend: lod === 0 ? 4 : 2,
  });
  const parts: MeshData[] = [
    buildSweepTubeMesh({
      path,
      radiusXMeters: r,
      crossSection: 'round',
      capEnds: true,
      lod: lod === 0 ? 1 : lod,
      style,
    }),
  ];

  if (options.addEndCollars && lod === 0 && points.length >= 2) {
    const first = points[0];
    const last = points[points.length - 1];
    if (first && last) {
      for (const pt of [first, last]) {
        parts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -r * 0.8, radius: r * 1.65 },
                { y: r * 0.8, radius: r * 1.65 },
              ],
              radialSegments: 10,
              capBottom: true,
              capTop: true,
            }),
            pt[0],
            pt[1],
            pt[2],
          ),
        );
      }
    }
  }

  return mergeMeshes(parts);
}

export interface EdisonFilamentTubeOptions {
  readonly radiusMeters: number;
  readonly heightMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

export interface EdisonFilamentTubeResult {
  readonly hardwareMesh: MeshData;
  readonly glowMesh: MeshData;
}

/**
 * Builds an upright Victorian caged Edison incandescent vacuum tube / lantern bulb
 * resting at y=0..heightMeters centered on X=0, Z=0.
 */
export function buildEdisonFilamentTubeMesh(
  options: EdisonFilamentTubeOptions,
): EdisonFilamentTubeResult {
  const { radiusMeters: r, heightMeters: h, lod, style } = options;
  const segs = Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));
  const baseH = h * 0.24;
  const capY = h * 0.88;

  const hardwareParts: MeshData[] = [
    // Knurled brass socket base
    buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: r * 1.18 },
        { y: baseH * 0.35, radius: r * 1.24 },
        { y: baseH * 0.72, radius: r * 1.05 },
        { y: baseH, radius: r * 1.12 },
      ],
      radialSegments: segs,
      capBottom: true,
      capTop: true,
    }),
    // Top brass cap finial
    buildRevolutionSurfaceMesh({
      profile: [
        { y: capY, radius: r * 1.06 },
        { y: h * 0.94, radius: r * 0.78 },
        { y: h, radius: r * 0.25 },
      ],
      radialSegments: segs,
      capBottom: true,
      capTop: true,
    }),
  ];

  // Brass protective cage ribs around the warm filament tube
  if (lod < 2) {
    const ribCount = lod === 0 ? 4 : 2;
    const ribR = r * 1.08;
    for (let i = 0; i < ribCount; i += 1) {
      const ang = (i / ribCount) * Math.PI * 2;
      const rx = Math.cos(ang) * ribR;
      const rz = -Math.sin(ang) * ribR;
      hardwareParts.push(
        buildStrutMesh({
          start: [rx, baseH * 0.85, rz],
          end: [rx, capY + 0.002, rz],
          widthMeters: Math.max(0.003, r * 0.13),
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }
  }

  const glowMesh = buildRevolutionSurfaceMesh({
    profile: [
      { y: baseH * 0.9, radius: r * 0.82 },
      { y: baseH + (capY - baseH) * 0.25, radius: r * 0.92 },
      { y: baseH + (capY - baseH) * 0.75, radius: r * 0.92 },
      { y: capY * 1.01, radius: r * 0.74 },
    ],
    radialSegments: segs,
    capBottom: true,
    capTop: true,
  });

  return {
    hardwareMesh: mergeMeshes(hardwareParts),
    glowMesh,
  };
}

export interface RivetedCornerBracketsOptions {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly depthMeters: number;
  readonly yBottomMeters: number;
  readonly bracketLengthMeters: number;
  readonly thicknessMeters?: number;
  readonly includeBottom?: boolean;
  readonly includeTop?: boolean;
}

/**
 * Places crisp riveted brass L-corner protector plates flush along the corners of a rectangular hull
 * without exceeding [yBottomMeters, yBottomMeters + heightMeters].
 */
export function buildRivetedCornerBracketsMesh(
  options: RivetedCornerBracketsOptions,
): MeshData {
  const {
    widthMeters: w,
    heightMeters: h,
    depthMeters: d,
    yBottomMeters: yBot,
    bracketLengthMeters: len,
  } = options;
  const t = options.thicknessMeters ?? 0.006;
  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const legL = Math.min(len, w * 0.24, h * 0.24, d * 0.24);
  const stripW = Math.min(legL * 0.44, 0.032);
  const parts: MeshData[] = [];

  const yLevels: number[] = [];
  if (options.includeBottom !== false) {
    yLevels.push(yBot);
  }
  if (options.includeTop !== false) {
    yLevels.push(yBot + h - legL);
  }

  const addSimpleBox = (bw: number, bh: number, bd: number, cx: number, yb: number, cz: number): void => {
    parts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: Math.max(0.002, bw),
          depthMeters: Math.max(0.002, bd),
          thicknessMeters: Math.max(0.002, bh),
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style: 'realistic-pbr',
          yBottomMeters: 0,
        }),
        cx,
        yb,
        cz,
      ),
    );
  };

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const edgeX = sx * halfW;
      const edgeZ = sz * halfD;
      for (let li = 0; li < yLevels.length; li += 1) {
        const y0 = yLevels[li];
        if (y0 === undefined) continue;
        const isTop = options.includeTop !== false && li === yLevels.length - 1 && y0 > yBot + 0.001;
        const horizY = isTop ? yBot + h - stripW : yBot;
        // Front/Back face horizontal arm + vertical arm hugging the corner
        addSimpleBox(legL, stripW, t, edgeX - sx * legL * 0.5, horizY, edgeZ + sz * t * 0.5);
        addSimpleBox(stripW, legL, t, edgeX - sx * stripW * 0.5, y0, edgeZ + sz * t * 0.5);
        // Side face horizontal arm + vertical arm
        addSimpleBox(t, stripW, legL, edgeX + sx * t * 0.5, horizY, edgeZ - sz * legL * 0.5);
        addSimpleBox(t, legL, stripW, edgeX + sx * t * 0.5, y0, edgeZ - sz * stripW * 0.5);
      }
    }
  }

  return mergeMeshes(parts);
}

export interface TurnedVictorianFootOptions {
  readonly topRadiusMeters: number;
  readonly bottomRadiusMeters: number;
  readonly heightMeters: number;
  readonly yBottomMeters?: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a turned Victorian brass-ferruled bun/spindle foot grounded strictly at yBottomMeters (default 0).
 */
export function buildTurnedVictorianFootMesh(options: TurnedVictorianFootOptions): MeshData {
  const {
    topRadiusMeters: rTop,
    bottomRadiusMeters: rBot,
    heightMeters: h,
    lod,
    style,
  } = options;
  const y0 = options.yBottomMeters ?? 0;
  const segs = Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));
  const raw = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: rBot },
      { y: h * 0.14, radius: rBot * 1.06 },
      { y: h * 0.34, radius: Math.max(rBot, rTop) * 1.18 },
      { y: h * 0.62, radius: rTop * 0.72 },
      { y: h * 0.84, radius: rTop * 1.04 },
      { y: h, radius: rTop },
    ],
    radialSegments: segs,
    capBottom: true,
    capTop: true,
  });
  return y0 === 0 ? raw : translateMesh(raw, 0, y0, 0);
}
