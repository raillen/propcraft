import {
  createMeshBuilder,
  degreesToRadians,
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
  VectorTuple,
} from '../../../model/assets/contract';
import type { SofaParameters } from '../../../model/families/furniture/sofa';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildCushionLoftMesh } from '../../shared/loft';
import { buildExtrudedPanelMesh, buildTaperedPostMesh } from '../../shared/panel';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import { buildTurnedVictorianFootMesh } from '../../shared/steampunk';

export interface SofaFrameBuildContext {
  readonly params: SofaParameters;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly totalW: number;
  readonly mainD: number;
  readonly halfW: number;
  readonly halfD: number;
  readonly armW: number;
  readonly hasArms: boolean;
  readonly usableW: number;
  readonly bayCount: number;
  readonly bayW: number;
  readonly legH: number;
  readonly seatH: number;
  readonly backH: number;
  readonly deckH: number;
  readonly deckBottomY: number;
  readonly deckTopY: number;
  readonly cushionThick: number;
  readonly cushionCrown: number;
  readonly seatTopY: number;
  readonly backFrameThick: number;
  readonly seatDepthUsable: number;
  readonly seatCenterZ: number;
}

export interface SofaSpecializedFrameResult {
  readonly deckParts: MeshData[];
  readonly baseParts: MeshData[];
  readonly backFrameParts: MeshData[];
  readonly seatCushionParts: MeshData[];
  readonly backCushionParts: MeshData[];
  readonly armParts: MeshData[];
  readonly hardwareParts: MeshData[];
  readonly armTopY: number;
  readonly effectiveSeatTopY: number;
  readonly deckUsesFrameMaterial: boolean;
  readonly backFrameUsesFrameMaterial: boolean;
  readonly armsUseFrameMaterial: boolean;
}

/**
 * Orients a mesh authored along +Y (y in [0, len]) so +Y points along (end - start)
 * using a strictly right-handed orthonormal frame (det = +1) that preserves winding.
 */
export function orientYAxisMesh(
  mesh: MeshData,
  start: VectorTuple,
  end: VectorTuple,
): MeshData {
  const dx = end[0] - start[0];
  const dy = end[1] - start[1];
  const dz = end[2] - start[2];
  const len = Math.hypot(dx, dy, dz);
  if (len <= 1e-6) {
    return translateMesh(mesh, start[0], start[1], start[2]);
  }
  const vx = dx / len;
  const vy = dy / len;
  const vz = dz / len;

  const refX = Math.abs(vy) < 0.94 ? 0 : 1;
  const refY = Math.abs(vy) < 0.94 ? 1 : 0;
  const refZ = 0;

  // U = normalize(ref x V)
  const uxRaw = refY * vz - refZ * vy;
  const uyRaw = refZ * vx - refX * vz;
  const uzRaw = refX * vy - refY * vx;
  const uLen = Math.hypot(uxRaw, uyRaw, uzRaw) || 1;
  const ux = uxRaw / uLen;
  const uy = uyRaw / uLen;
  const uz = uzRaw / uLen;

  // W = U x V (guarantees det([U, V, W]) = +1)
  const wx = uy * vz - uz * vy;
  const wy = uz * vx - ux * vz;
  const wz = ux * vy - uy * vx;

  const positions = new Float32Array(mesh.positions.length);
  const normals = new Float32Array(mesh.normals.length);

  for (let i = 0; i < mesh.positions.length; i += 3) {
    const px = mesh.positions[i] ?? 0;
    const py = mesh.positions[i + 1] ?? 0;
    const pz = mesh.positions[i + 2] ?? 0;
    positions[i] = start[0] + ux * px + vx * py + wx * pz;
    positions[i + 1] = start[1] + uy * px + vy * py + wy * pz;
    positions[i + 2] = start[2] + uz * px + vz * py + wz * pz;

    const nx = mesh.normals[i] ?? 0;
    const ny = mesh.normals[i + 1] ?? 1;
    const nz = mesh.normals[i + 2] ?? 0;
    normals[i] = ux * nx + vx * ny + wx * nz;
    normals[i + 1] = uy * nx + vy * ny + wy * nz;
    normals[i + 2] = uz * nx + vz * ny + wz * nz;
  }

  return {
    positions,
    normals,
    uvs: new Float32Array(mesh.uvs),
    indices: new Uint32Array(mesh.indices),
  };
}

/**
 * Single continuous beveled trapezoidal prism for sloped armrests.
 * Eliminates the stacked overlapping boxes that caused Z-fighting on sloped arms.
 */
export function buildSlopedArmPrismMesh(options: {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly rearHeightMeters: number;
  readonly frontHeightMeters: number;
  readonly yBottomMeters: number;
}): MeshData {
  const { widthMeters, depthMeters, rearHeightMeters, frontHeightMeters, yBottomMeters } = options;
  const xL = -widthMeters * 0.5;
  const xR = widthMeters * 0.5;
  const zB = -depthMeters * 0.5;
  const zF = depthMeters * 0.5;
  const y0 = yBottomMeters;
  const yRear = y0 + Math.max(0.06, rearHeightMeters);
  const yFront = y0 + Math.max(0.05, frontHeightMeters);
  const noseR = Math.min(0.032, (yFront - y0) * 0.25, depthMeters * 0.08);
  const backChamfer = Math.min(0.018, (yRear - y0) * 0.14);

  const profile: readonly (readonly [number, number])[] = [
    [zB, y0],
    [zF, y0],
    [zF, yFront - noseR],
    [zF - noseR, yFront],
    [zB + backChamfer, yRear],
    [zB, yRear - backChamfer],
  ];

  const mb = createMeshBuilder();
  const n = profile.length;

  // -X side cap (forward fan gives outward -X normal)
  const leftStart = mb.positions.length / 3;
  for (let i = 0; i < n; i += 1) {
    const pt = profile[i] ?? [0, 0];
    pushVertex(mb, xL, pt[1], pt[0], -1, 0, 0, (pt[0] - zB) / depthMeters, pt[1] - y0);
  }
  for (let i = 1; i < n - 1; i += 1) {
    pushTriangle(mb, leftStart, leftStart + i, leftStart + i + 1);
  }

  // +X side cap (reverse fan gives outward +X normal)
  const rightStart = mb.positions.length / 3;
  for (let i = 0; i < n; i += 1) {
    const pt = profile[i] ?? [0, 0];
    pushVertex(mb, xR, pt[1], pt[0], 1, 0, 0, (pt[0] - zB) / depthMeters, pt[1] - y0);
  }
  for (let i = 1; i < n - 1; i += 1) {
    pushTriangle(mb, rightStart, rightStart + i + 1, rightStart + i);
  }

  // Perimeter quads along X (winding verified: (b-a) x (c-a) = w * (0, -dz, +dy))
  for (let i = 0; i < n; i += 1) {
    const p0 = profile[i] ?? [0, 0];
    const p1 = profile[(i + 1) % n] ?? [0, 0];
    const dz = p1[0] - p0[0];
    const dy = p1[1] - p0[1];
    const segLen = Math.hypot(dz, dy);
    if (segLen <= 1e-6) continue;
    const ny = -dz / segLen;
    const nz = dy / segLen;

    const a = pushVertex(mb, xL, p0[1], p0[0], 0, ny, nz, 0, 0);
    const b = pushVertex(mb, xR, p0[1], p0[0], 0, ny, nz, widthMeters, 0);
    const c = pushVertex(mb, xR, p1[1], p1[0], 0, ny, nz, widthMeters, segLen);
    const d = pushVertex(mb, xL, p1[1], p1[0], 0, ny, nz, 0, segLen);
    pushQuad(mb, a, b, c, d);
  }

  return finalizeMesh(mb);
}

/**
 * Natural segmented bamboo culm pole with raised node rings along its length.
 */
export function buildBambooPoleMesh(options: {
  readonly start: VectorTuple;
  readonly end: VectorTuple;
  readonly radiusMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly withNodes?: boolean;
  readonly nodeSpacingMeters?: number;
}): MeshData {
  const { start, end, radiusMeters, lod, style, withNodes = true, nodeSpacingMeters = 0.24 } =
    options;
  const len = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
  if (len <= 0.004) {
    return finalizeMesh(createMeshBuilder());
  }

  const radialSegments = !withNodes
    ? 6
    : lod === 0
      ? Math.max(8, Math.round(resolveCurveSegments(9, lod, style, 8)))
      : lod === 1
        ? 7
        : 6;

  if (!withNodes) {
    const raw = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: radiusMeters },
        { y: len, radius: radiusMeters },
      ],
      radialSegments,
      capBottom: lod === 0,
      capTop: lod === 0,
    });
    return orientYAxisMesh(raw, start, end);
  }

  const profile: { y: number; radius: number }[] = [
    { y: 0, radius: radiusMeters * 0.94 },
    { y: Math.min(0.012, len * 0.15), radius: radiusMeters },
  ];

  if (lod === 0 && len > nodeSpacingMeters * 0.85) {
    const nodeCount = Math.min(5, Math.max(1, Math.floor(len / nodeSpacingMeters)));
    const step = len / (nodeCount + 1);
    const nodeHalf = Math.min(0.008, step * 0.12);
    const nodeBoost = radiusMeters * 1.11;
    for (let i = 1; i <= nodeCount; i += 1) {
      const ny = step * i;
      profile.push(
        { y: ny - nodeHalf * 1.5, radius: radiusMeters * 0.99 },
        { y: ny - nodeHalf * 0.4, radius: nodeBoost },
        { y: ny + nodeHalf * 0.4, radius: nodeBoost },
        { y: ny + nodeHalf * 1.5, radius: radiusMeters * 0.99 },
      );
    }
  }

  profile.push(
    { y: Math.max(len - 0.012, len * 0.85), radius: radiusMeters },
    { y: len, radius: radiusMeters * 0.94 },
  );

  const raw = buildRevolutionSurfaceMesh({
    profile,
    radialSegments,
    capBottom: true,
    capTop: true,
  });

  return orientYAxisMesh(raw, start, end);
}

/**
 * Hand-tied dark rattan lashing collar wrapping a bamboo joint.
 */
export function buildRattanLashingMesh(options: {
  readonly center: VectorTuple;
  readonly axis: 'x' | 'y' | 'z';
  readonly radiusMeters: number;
  readonly widthMeters: number;
  readonly lod: AssetLod;
}): MeshData {
  const { center, axis, radiusMeters, widthMeters, lod } = options;
  const radialSegments = lod === 0 ? 8 : 6;
  const half = widthMeters * 0.5;
  const raw = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: radiusMeters * 0.92 },
      { y: widthMeters * 0.25, radius: radiusMeters },
      { y: widthMeters * 0.75, radius: radiusMeters },
      { y: widthMeters, radius: radiusMeters * 0.92 },
    ],
    radialSegments,
    capBottom: true,
    capTop: true,
  });

  if (axis === 'x') {
    return orientYAxisMesh(
      raw,
      [center[0] - half, center[1], center[2]],
      [center[0] + half, center[1], center[2]],
    );
  }
  if (axis === 'z') {
    return orientYAxisMesh(
      raw,
      [center[0], center[1], center[2] - half],
      [center[0], center[1], center[2] + half],
    );
  }
  return translateMesh(raw, center[0], center[1] - half, center[2]);
}

/**
 * Classic lathe-turned solid wood baluster corner post grounded at Y=0,
 * with squared mortise joinery blocks at the seat rail and top arm joint.
 */
export function buildTurnedBalusterPostMesh(options: {
  readonly deckBottomY: number;
  readonly deckTopY: number;
  readonly postTopY: number;
  readonly postWidthMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}): MeshData {
  const { deckBottomY, deckTopY, postTopY, postWidthMeters, lod, style } = options;
  const parts: MeshData[] = [];
  const halfW = postWidthMeters * 0.5;
  const radialSegments =
    lod === 0
      ? Math.max(10, Math.round(resolveCurveSegments(12, lod, style, 10)))
      : lod === 1
        ? 7
        : 6;

  // Lower turned baluster leg from Y=0 to deckBottomY
  const legH = Math.max(0.06, deckBottomY);
  const rMax = halfW * 0.96;
  const lowerProfile =
    lod < 2
      ? [
          { y: 0, radius: rMax * 0.54 },
          { y: legH * 0.08, radius: rMax * 0.68 },
          { y: legH * 0.18, radius: rMax * 0.44 },
          { y: legH * 0.34, radius: rMax * 0.88 },
          { y: legH * 0.48, radius: rMax * 0.5 },
          { y: legH * 0.68, radius: rMax * 0.96 },
          { y: legH * 0.84, radius: rMax * 0.72 },
          { y: legH, radius: rMax * 0.92 },
        ]
      : [
          { y: 0, radius: rMax * 0.58 },
          { y: legH * 0.55, radius: rMax * 0.86 },
          { y: legH, radius: rMax * 0.92 },
        ];

  parts.push(
    buildRevolutionSurfaceMesh({
      profile: lowerProfile,
      radialSegments,
      capBottom: true,
      capTop: true,
    }),
  );

  // Squared rail joinery block across [deckBottomY, deckTopY + 0.03]
  const blockH = Math.max(0.05, deckTopY - deckBottomY + 0.03);
  parts.push(
    buildExtrudedPanelMesh({
      widthMeters: postWidthMeters,
      depthMeters: postWidthMeters,
      thicknessMeters: blockH,
      shape: 'rectangle',
      bevelMeters: lod === 0 ? 0.003 : 0,
      lod,
      style,
      yBottomMeters: deckBottomY,
    }),
  );

  // Upper turned baluster column rising to armrest plank
  const upperStart = deckTopY + 0.03;
  const capH = 0.045;
  const upperSpan = Math.max(0.04, postTopY - capH - upperStart);
  if (upperSpan > 0.04) {
    const upperProfile =
      lod < 2
        ? [
            { y: 0, radius: rMax * 0.86 },
            { y: upperSpan * 0.14, radius: rMax * 0.56 },
            { y: upperSpan * 0.38, radius: rMax * 0.96 },
            { y: upperSpan * 0.62, radius: rMax * 0.92 },
            { y: upperSpan * 0.82, radius: rMax * 0.54 },
            { y: upperSpan, radius: rMax * 0.88 },
          ]
        : [
            { y: 0, radius: rMax * 0.84 },
            { y: upperSpan * 0.5, radius: rMax * 0.92 },
            { y: upperSpan, radius: rMax * 0.84 },
          ];
    parts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: upperProfile,
          radialSegments,
          capBottom: true,
          capTop: true,
        }),
        0,
        upperStart,
        0,
      ),
    );
  }

  // Top squared capital block directly under the flat armrest plank
  parts.push(
    buildExtrudedPanelMesh({
      widthMeters: postWidthMeters,
      depthMeters: postWidthMeters,
      thicknessMeters: capH,
      shape: 'rectangle',
      bevelMeters: lod === 0 ? 0.003 : 0,
      lod,
      style,
      yBottomMeters: Math.max(upperStart, postTopY - capH),
    }),
  );

  return mergeMeshes(parts);
}

/**
 * Places a decorative corner throw pillow strictly ON TOP of the seat cushion,
 * strictly IN FRONT of the backrest front surface, and strictly INSIDE the armrest.
 */
export function buildCornerThrowPillowMesh(options: {
  readonly side: -1 | 1;
  readonly seatTopY: number;
  readonly backFrontZ: number;
  readonly armClearX: number;
  readonly maxFrontZ: number;
  readonly pillowSizeMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}): MeshData {
  const {
    side,
    seatTopY,
    backFrontZ,
    armClearX,
    maxFrontZ,
    pillowSizeMeters,
    lod,
    style,
  } = options;

  const throwRaw = buildCushionLoftMesh({
    widthMeters: pillowSizeMeters,
    depthMeters: pillowSizeMeters * 0.96,
    thicknessMeters: 0.082,
    cornerRadiusMeters: Math.min(0.052, pillowSizeMeters * 0.17),
    crownHeightMeters: 0.022,
    yBottomMeters: 0,
    lod: lod === 0 ? 1 : lod,
    style,
  });

  // 74 deg pitch leans slightly back; 28 deg yaw turns gently inward from the corner
  const oriented = rotateMeshEulerXYZ(
    throwRaw,
    degreesToRadians(74),
    side * degreesToRadians(-28),
    0,
  );
  const throwX = side * Math.max(0.06, armClearX - pillowSizeMeters * 0.52 - 0.018);
  const throwZ = Math.min(maxFrontZ - pillowSizeMeters * 0.42, backFrontZ + 0.095);
  const throwY = seatTopY + pillowSizeMeters * 0.46;

  return translateMesh(oriented, throwX, throwY, throwZ);
}

function buildSmallButtonMesh(radiusMeters: number, depthMeters: number, radialSegments: number): MeshData {
  return buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: radiusMeters },
      { y: depthMeters * 0.6, radius: radiusMeters * 0.94 },
      { y: depthMeters, radius: radiusMeters * 0.38 },
    ],
    radialSegments,
    capBottom: true,
    capTop: true,
  });
}

/**
 * 1. Classic Chesterfield architecture:
 * Equal-height wrap-around scrolled backrest & flared rolled scroll arms,
 * deep diamond button tufting across back, inner arms & front apron,
 * brass nailhead stud trim outlining the scrolled arm fronts & deck rail,
 * plump leather seat cushions, and turned bun feet.
 */
export function buildChesterfieldFrame(ctx: SofaFrameBuildContext): SofaSpecializedFrameResult {
  const {
    params,
    lod,
    style,
    totalW,
    mainD,
    halfW,
    halfD,
    bayCount,
    legH,
    backH,
    deckH,
    deckBottomY,
    deckTopY,
    cushionThick,
    cushionCrown,
    seatTopY,
    backFrameThick,
    seatDepthUsable,
    seatCenterZ,
  } = ctx;

  const armW = Math.max(0.18, ctx.armW);
  const innerHalfW = Math.max(0.32, halfW - armW);
  const innerW = innerHalfW * 2;
  const scrollR = Math.min(armW * 0.52, 0.125);
  const armTopY = backH;

  const deckParts: MeshData[] = [];
  const baseParts: MeshData[] = [];
  const backFrameParts: MeshData[] = [];
  const seatCushionParts: MeshData[] = [];
  const backCushionParts: MeshData[] = [];
  const armParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  // 1. Recessed mahogany plinth rail strictly below deck + turned bun feet grounded at Y=0
  const railH = Math.min(0.024, legH * 0.25);
  baseParts.push(
    buildExtrudedPanelMesh({
      widthMeters: totalW - 0.05,
      depthMeters: mainD - 0.05,
      thicknessMeters: railH,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: 0.024,
      bevelMeters: 0.004,
      lod,
      style,
      yBottomMeters: Math.max(0.01, deckBottomY - railH),
    }),
  );

  const legInsetX = Math.min(0.12, armW * 0.55);
  const legInsetZ = Math.min(0.11, mainD * 0.13);
  const legCoords: [number, number][] = [
    [-halfW + legInsetX, -halfD + legInsetZ],
    [halfW - legInsetX, -halfD + legInsetZ],
    [-halfW + legInsetX, halfD - legInsetZ],
    [halfW - legInsetX, halfD - legInsetZ],
  ];
  if (totalW >= 2.2) {
    legCoords.push([0, -halfD + legInsetZ], [0, halfD - legInsetZ]);
  }
  const footTopR = Math.min(0.044, legH * 0.42);
  const footBotR = Math.min(0.024, footTopR * 0.56);
  const bunFoot = buildTurnedVictorianFootMesh({
    topRadiusMeters: footTopR,
    bottomRadiusMeters: footBotR,
    heightMeters: deckBottomY + 0.002,
    yBottomMeters: 0,
    lod,
    style,
  });
  for (const [lx, lz] of legCoords) {
    baseParts.push(translateMesh(bunFoot, lx, 0, lz));
  }

  // 2. Upholstered front/side deck apron (full depth, clean beveled profile)
  deckParts.push(
    buildExtrudedPanelMesh({
      widthMeters: totalW - 0.04,
      depthMeters: mainD - 0.02,
      thicknessMeters: deckH,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: 0.028,
      bevelMeters: Math.min(0.012, deckH * 0.14),
      lod,
      style,
      yBottomMeters: deckBottomY,
    }),
  );

  // Lower front apron leather tufting buttons (classic Chesterfield base row)
  if (lod < 2) {
    const btnSegs = lod === 0 ? 7 : 6;
    const frontBtn = rotateMeshEulerXYZ(buildSmallButtonMesh(0.01, 0.009, btnSegs), Math.PI * 0.5, 0, 0);
    const apronCols = Math.max(5, bayCount * 3 + 1);
    const apronSpan = innerW - 0.14;
    for (let c = 0; c < apronCols; c += 1) {
      const bx = -apronSpan * 0.5 + (c / Math.max(1, apronCols - 1)) * apronSpan;
      hardwareParts.push(translateMesh(frontBtn, bx, deckBottomY + deckH * 0.5, halfD - 0.011));
    }
  }

  // 3. Equal-height wrap-around rear shell + thick rolled top crest rail
  const backShellH = Math.max(0.18, armTopY - scrollR * 1.15 - deckTopY);
  const rearZ = -halfD + backFrameThick * 0.5 + 0.012;
  backFrameParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: totalW - 0.08,
        depthMeters: backFrameThick,
        thicknessMeters: backShellH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.024,
        bevelMeters: 0.01,
        lod,
        style,
        yBottomMeters: deckTopY,
      }),
      0,
      0,
      rearZ,
    ),
  );

  // Continuous horizontal cylindrical backrest crest roll matching scroll arms
  const rollSegs = lod === 0 ? 14 : lod === 1 ? 9 : 6;
  const crestLen = innerW + scrollR * 0.4;
  const crestRollRaw = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: scrollR * 0.88 },
      { y: 0.02, radius: scrollR },
      { y: crestLen - 0.02, radius: scrollR },
      { y: crestLen, radius: scrollR * 0.88 },
    ],
    radialSegments: rollSegs,
    capBottom: true,
    capTop: true,
  });
  backFrameParts.push(
    orientYAxisMesh(
      crestRollRaw,
      [-crestLen * 0.5, armTopY - scrollR, rearZ + 0.025],
      [crestLen * 0.5, armTopY - scrollR, rearZ + 0.025],
    ),
  );

  // 4. Deep diamond button-tufted backrest cushion + tufted inner arm pads
  const backClearH = Math.max(0.28, armTopY - scrollR * 0.15 - seatTopY);
  const backRestZ = -halfD + backFrameThick + 0.048;
  const bolsterThick = 0.14;
  const bolsterCrown = 0.028;
  const backAngleRad = degreesToRadians(83);
  const backCenterY = seatTopY + backClearH * 0.48;
  const rawBack = buildCushionLoftMesh({
    widthMeters: innerW - 0.01,
    depthMeters: backClearH,
    thicknessMeters: bolsterThick,
    cornerRadiusMeters: 0.052,
    crownHeightMeters: bolsterCrown,
    yBottomMeters: 0,
    lod,
    style,
  });
  backCushionParts.push(
    translateMesh(
      rotateMeshEulerXYZ(rawBack, backAngleRad, 0, 0),
      0,
      backCenterY,
      backRestZ,
    ),
  );

  // Deep diamond tufting buttons across backrest (3 staggered rows at LOD0, 2 at LOD1)
  if (lod < 2) {
    const btnSegs = lod === 0 ? 7 : 6;
    const tuftBtn = rotateMeshEulerXYZ(buildSmallButtonMesh(0.012, 0.011, btnSegs), Math.PI * 0.5, 0, 0);
    const tuftRows = lod === 0 ? 3 : 2;
    const baseCols = bayCount * 3 + 2;
    const sinA = Math.sin(backAngleRad);
    const cosA = Math.cos(backAngleRad);
    for (let r = 0; r < tuftRows; r += 1) {
      const rowFrac = tuftRows === 3 ? 0.22 + r * 0.27 : 0.3 + r * 0.36;
      const ty = seatTopY + backClearH * rowFrac;
      const zLocal = -(ty - backCenterY) / sinA;
      const colCount = r % 2 === 0 ? baseCols : baseCols - 1;
      const xSpan = innerW - 0.2;
      for (let c = 0; c < colCount; c += 1) {
        const uNorm = colCount > 1 ? (c / (colCount - 1)) * 2 - 1 : 0;
        const tx = uNorm * (xSpan * 0.5);
        // Parabolic crown drop toward edges so center and edge buttons both sit flush on the cushion surface
        const crownFactor = Math.max(0.25, 1 - 0.62 * uNorm * uNorm);
        const surfaceThickness = bolsterThick + bolsterCrown * crownFactor;
        const tz = backRestZ + surfaceThickness * sinA + zLocal * cosA + 0.002;
        hardwareParts.push(translateMesh(tuftBtn, tx, ty, tz));
      }
    }
  }

  // 5. Flared rolled Chesterfield scroll arms (strictly above deckTopY, zero overlap)
  const armDepth = mainD - backFrameThick - 0.024;
  const armCenterZ = (-halfD + backFrameThick + 0.018 + halfD - 0.008) * 0.5;
  const armPillarW = armW * 0.72;
  const armPillarH = Math.max(0.14, armTopY - scrollR * 1.45 - deckTopY);
  const scrollLen = mainD - 0.03;

  const scrollCylinder = rotateMeshEulerXYZ(
    buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: scrollR * 0.86 },
        { y: 0.022, radius: scrollR },
        { y: scrollLen - 0.022, radius: scrollR },
        { y: scrollLen, radius: scrollR * 0.86 },
      ],
      radialSegments: rollSegs,
      capBottom: true,
      capTop: true,
    }),
    Math.PI * 0.5,
    0,
    0,
  );

  for (const sx of [-1, 1] as const) {
    const pillarCenterX = sx * (innerHalfW + armPillarW * 0.5);
    const scrollCenterX = sx * (halfW - scrollR * 0.62);
    const scrollCenterY = armTopY - scrollR;

    // Lower curved arm pillar
    armParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: armPillarW,
          depthMeters: armDepth,
          thicknessMeters: armPillarH,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.024,
          bevelMeters: 0.01,
          lod,
          style,
          yBottomMeters: deckTopY,
        }),
        pillarCenterX,
        0,
        armCenterZ,
      ),
    );

    // Flared spiral scroll roll overhanging outward at the crest
    armParts.push(
      translateMesh(scrollCylinder, scrollCenterX, scrollCenterY, -scrollLen * 0.5),
    );

    // Inner padded arm bolster tucked cleanly inside the scroll
    const innerPadH = Math.max(0.16, armTopY - scrollR * 0.8 - seatTopY);
    const innerPadRaw = buildCushionLoftMesh({
      widthMeters: Math.max(0.28, seatDepthUsable - 0.08),
      depthMeters: innerPadH,
      thicknessMeters: 0.06,
      cornerRadiusMeters: 0.03,
      crownHeightMeters: 0.014,
      yBottomMeters: 0,
      lod: lod === 0 ? 1 : lod,
      style,
    });
    const innerPadRotated = rotateMeshEulerXYZ(
      innerPadRaw,
      degreesToRadians(88),
      sx * degreesToRadians(-90),
      0,
    );
    armParts.push(
      translateMesh(
        innerPadRotated,
        sx * (innerHalfW + 0.012),
        seatTopY + innerPadH * 0.45,
        seatCenterZ + 0.03,
      ),
    );

    // Brass nailhead stud trim outlining front arm edge + spiral scroll curve (LOD0 only)
    if (lod === 0) {
      const studMesh = rotateMeshEulerXYZ(buildSmallButtonMesh(0.0065, 0.006, 6), Math.PI * 0.5, 0, 0);
      const frontStudZ = halfD - 0.009;
      // Vertical stud line up the front face of the arm pillar
      const vertCount = 8;
      const studXVert = sx * (halfW - armW * 0.24);
      for (let i = 0; i < vertCount; i += 1) {
        const sy = deckBottomY + 0.02 + (i / (vertCount - 1)) * (scrollCenterY - scrollR * 0.72 - deckBottomY - 0.02);
        hardwareParts.push(translateMesh(studMesh, studXVert, sy, frontStudZ));
      }
      // Curved arc of brass studs wrapping around the front scroll
      const arcCount = 9;
      for (let i = 0; i < arcCount; i += 1) {
        const theta = degreesToRadians(-105 + (i / (arcCount - 1)) * 235);
        const arcX = scrollCenterX + sx * Math.cos(theta) * (scrollR * 0.84);
        const arcY = scrollCenterY + Math.sin(theta) * (scrollR * 0.84);
        hardwareParts.push(translateMesh(studMesh, arcX, arcY, frontStudZ + 0.002));
      }
    }
  }

  // Horizontal brass nailhead line across top of lower front deck apron (LOD0 only)
  if (lod === 0) {
    const studMesh = rotateMeshEulerXYZ(buildSmallButtonMesh(0.0055, 0.005, 6), Math.PI * 0.5, 0, 0);
    const horizCount = Math.max(18, Math.round(innerW * 14));
    for (let i = 0; i < horizCount; i += 1) {
      const hx = -innerHalfW + 0.02 + (i / Math.max(1, horizCount - 1)) * (innerW - 0.04);
      hardwareParts.push(translateMesh(studMesh, hx, deckTopY - 0.012, halfD - 0.009));
    }
  }

  // 6. Plump leather seat cushions nestled between scrolled arms
  if (params.seatStyle === 'bench-single') {
    const cWidth = Math.max(0.42, innerW - 0.016);
    const cDepth = Math.max(0.42, seatDepthUsable - 0.03);
    const cMesh = buildCushionLoftMesh({
      widthMeters: cWidth,
      depthMeters: cDepth,
      thicknessMeters: cushionThick * 1.06,
      cornerRadiusMeters: Math.min(0.068, cWidth * 0.14),
      crownHeightMeters: Math.max(0.022, cushionCrown * 1.25),
      yBottomMeters: deckTopY - 0.003,
      lod,
      style,
    });
    seatCushionParts.push(translateMesh(cMesh, 0, 0, seatCenterZ + 0.01));
  } else {
    const cBayW = innerW / bayCount;
    for (let i = 0; i < bayCount; i += 1) {
      const cx = -innerHalfW + (i + 0.5) * cBayW;
      const cWidth = Math.max(0.36, cBayW - 0.016);
      const cDepth = Math.max(0.42, seatDepthUsable - 0.03);
      const cMesh = buildCushionLoftMesh({
        widthMeters: cWidth,
        depthMeters: cDepth,
        thicknessMeters: cushionThick * 1.06,
        cornerRadiusMeters: Math.min(0.068, cWidth * 0.14),
        crownHeightMeters: Math.max(0.022, cushionCrown * 1.25),
        yBottomMeters: deckTopY - 0.003,
        lod,
        style,
      });
      seatCushionParts.push(translateMesh(cMesh, cx, 0, seatCenterZ + 0.01));
    }
  }

  return {
    deckParts,
    baseParts,
    backFrameParts,
    seatCushionParts,
    backCushionParts,
    armParts,
    hardwareParts,
    armTopY,
    effectiveSeatTopY: seatTopY,
    deckUsesFrameMaterial: false,
    backFrameUsesFrameMaterial: false,
    armsUseFrameMaterial: false,
  };
}

/**
 * 2. Classic Turned-Wood Frame Sofa:
 * Exposed solid timber rails, 4 prominent turned baluster corner posts rising
 * from Y=0 to open flat wooden armrests, horizontal side stretchers, slatted open
 * timber back frame, and tall linen cushions each with a centered tuft button.
 */
export function buildWoodFrameSofa(ctx: SofaFrameBuildContext): SofaSpecializedFrameResult {
  const {
    params,
    lod,
    style,
    totalW,
    mainD,
    halfW,
    halfD,
    usableW,
    bayCount,
    bayW,
    legH,
    backH,
    deckH,
    deckBottomY,
    deckTopY,
    cushionThick,
    cushionCrown,
    seatTopY,
    seatDepthUsable,
    seatCenterZ,
  } = ctx;

  const armW = Math.max(0.085, Math.min(0.14, ctx.armW));
  const postW = Math.min(0.072, armW * 0.72);
  const armPlankThick = 0.032;
  const armTopY = Math.min(backH - 0.16, seatTopY + 0.2);
  const postTopY = armTopY - armPlankThick;
  const innerHalfW = halfW - armW * 0.85;
  const innerW = innerHalfW * 2;
  const railThick = 0.036;

  const deckParts: MeshData[] = [];
  const baseParts: MeshData[] = [];
  const backFrameParts: MeshData[] = [];
  const seatCushionParts: MeshData[] = [];
  const backCushionParts: MeshData[] = [];
  const armParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  // 1. Four tall turned baluster corner posts grounded at Y=0 (+ mid support legs if wide)
  const postX = halfW - armW * 0.5;
  const postZFront = halfD - postW * 0.5 - 0.015;
  const postZRear = -halfD + postW * 0.5 + 0.015;
  const balusterPost = buildTurnedBalusterPostMesh({
    deckBottomY,
    deckTopY,
    postTopY,
    postWidthMeters: postW,
    lod,
    style,
  });

  for (const sx of [-1, 1] as const) {
    baseParts.push(
      translateMesh(balusterPost, sx * postX, 0, postZFront),
      translateMesh(balusterPost, sx * postX, 0, postZRear),
    );
  }

  if (totalW >= 1.9) {
    const midFoot = buildTurnedVictorianFootMesh({
      topRadiusMeters: postW * 0.42,
      bottomRadiusMeters: postW * 0.24,
      heightMeters: deckBottomY + 0.004,
      yBottomMeters: 0,
      lod,
      style,
    });
    baseParts.push(
      translateMesh(midFoot, 0, 0, postZFront),
      translateMesh(midFoot, 0, 0, postZRear),
    );
  }

  // 2. Exposed wooden perimeter apron rails + inner seat support slats (zero Z-fighting with posts)
  const frontRailSpan = Math.max(0.4, postX * 2 - postW);
  const sideRailSpan = Math.max(0.3, postZFront - postZRear - postW);
  const railBevel = lod === 0 ? 0.004 : 0;

  // Front and rear apron rails
  for (const rz of [postZFront, postZRear]) {
    deckParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: frontRailSpan,
          depthMeters: railThick,
          thicknessMeters: deckH,
          shape: 'rectangle',
          bevelMeters: railBevel,
          lod,
          style,
          yBottomMeters: deckBottomY,
        }),
        0,
        0,
        rz,
      ),
    );
  }
  // Left and right side apron rails
  for (const sx of [-1, 1] as const) {
    deckParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: railThick,
          depthMeters: sideRailSpan,
          thicknessMeters: deckH,
          shape: 'rectangle',
          bevelMeters: railBevel,
          lod,
          style,
          yBottomMeters: deckBottomY,
        }),
        sx * postX,
        0,
        0,
      ),
    );
  }

  // Horizontal inner timber slats supporting the seat cushions (or exposed slatted bench when hasCushions=false)
  const seatSlatCount = lod === 0 ? 9 : lod === 1 ? 6 : 4;
  const slatDepth = (sideRailSpan - 0.04) / seatSlatCount;
  for (let i = 0; i < seatSlatCount; i += 1) {
    const sz = -sideRailSpan * 0.5 + 0.02 + (i + 0.5) * slatDepth;
    deckParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: frontRailSpan - 0.01,
          depthMeters: Math.max(0.035, slatDepth * 0.62),
          thicknessMeters: 0.022,
          shape: 'rectangle',
          bevelMeters: 0,
          lod,
          style,
          yBottomMeters: deckTopY - 0.026,
        }),
        0,
        0,
        sz,
      ),
    );
  }

  // 3. Open flat wooden armrests + horizontal mid side stretchers
  const armPlankDepth = mainD + 0.03;
  const midRailH = 0.052;
  const midRailY = deckTopY + (postTopY - deckTopY - midRailH) * 0.45;
  for (const sx of [-1, 1] as const) {
    // Flat open wooden armrest plank resting squarely atop both posts
    armParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: armW,
          depthMeters: armPlankDepth,
          thicknessMeters: armPlankThick,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.014,
          bevelMeters: lod === 0 ? 0.004 : 0,
          lod,
          style,
          yBottomMeters: postTopY,
        }),
        sx * postX,
        0,
        0,
      ),
    );

    // Mid-height open side stretcher rail connecting front & rear posts
    armParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.028,
          depthMeters: sideRailSpan,
          thicknessMeters: midRailH,
          shape: 'rectangle',
          bevelMeters: railBevel,
          lod,
          style,
          yBottomMeters: midRailY,
        }),
        sx * postX,
        0,
        0,
      ),
    );
  }

  // 4. Open solid timber rear backrest frame (upper crest rail + vertical timber slats)
  const backRailTopY = backH - 0.075;
  const backPostH = Math.max(0.18, backRailTopY - postTopY);
  for (const sx of [-1, 1] as const) {
    backFrameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: postW * 0.78,
          depthMeters: postW * 0.78,
          thicknessMeters: backPostH,
          shape: 'rectangle',
          bevelMeters: railBevel,
          lod,
          style,
          yBottomMeters: postTopY + 0.002,
        }),
        sx * (postX - 0.006),
        0,
        postZRear,
      ),
    );
  }
  backFrameParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: frontRailSpan + postW * 0.8,
        depthMeters: 0.036,
        thicknessMeters: 0.056,
        shape: 'rectangle',
        bevelMeters: railBevel,
        lod,
        style,
        yBottomMeters: backRailTopY - 0.056,
      }),
      0,
      0,
      postZRear,
    ),
  );

  const backSlatCount = lod === 0 ? 11 : lod === 1 ? 7 : 4;
  const backSlatH = Math.max(0.14, backRailTopY - 0.056 - deckTopY);
  for (let i = 0; i < backSlatCount; i += 1) {
    const frac = (i + 0.5) / backSlatCount;
    const bx = -frontRailSpan * 0.46 + frac * (frontRailSpan * 0.92);
    backFrameParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.032,
          depthMeters: 0.022,
          thicknessMeters: backSlatH,
          shape: 'rectangle',
          bevelMeters: 0,
          lod,
          style,
          yBottomMeters: deckTopY,
        }),
        bx,
        0,
        postZRear,
      ),
    );
  }

  // 5. Cushions with single centered button tuft on each backrest pillow (when hasCushions)
  const effectiveSeatTopY = params.hasCushions ? seatTopY : deckTopY;
  if (params.hasCushions) {
    const cBayW = innerW / bayCount;
    const seatDepth = Math.max(0.45, mainD - 0.12);
    if (params.seatStyle === 'bench-single') {
      const cWidth = Math.max(0.42, innerW - 0.012);
      seatCushionParts.push(
        translateMesh(
          buildCushionLoftMesh({
            widthMeters: cWidth,
            depthMeters: seatDepth,
            thicknessMeters: cushionThick,
            cornerRadiusMeters: Math.min(0.055, cWidth * 0.13),
            crownHeightMeters: cushionCrown * 1.1,
            yBottomMeters: deckTopY - 0.002,
            lod,
            style,
          }),
          0,
          0,
          0.02,
        ),
      );
    } else {
      for (let i = 0; i < bayCount; i += 1) {
        const cx = -innerHalfW + (i + 0.5) * cBayW;
        const cWidth = Math.max(0.36, cBayW - 0.012);
        seatCushionParts.push(
          translateMesh(
            buildCushionLoftMesh({
              widthMeters: cWidth,
              depthMeters: seatDepth,
              thicknessMeters: cushionThick,
              cornerRadiusMeters: Math.min(0.055, cWidth * 0.13),
              crownHeightMeters: cushionCrown * 1.1,
              yBottomMeters: deckTopY - 0.002,
              lod,
              style,
            }),
            cx,
            0,
            0.02,
          ),
        );
      }
    }

    const backClearH = Math.max(0.32, backH - seatTopY + 0.03);
    const backRestZ = postZRear + 0.072;
    const backThick = 0.135;
    const btnMesh =
      lod < 2
        ? rotateMeshEulerXYZ(buildSmallButtonMesh(0.016, 0.012, lod === 0 ? 8 : 6), Math.PI * 0.5, 0, 0)
        : null;

    for (let i = 0; i < bayCount; i += 1) {
      const bx = -innerHalfW + (i + 0.5) * cBayW;
      const pillowW = Math.max(0.36, cBayW - 0.012);
      const pillow = buildCushionLoftMesh({
        widthMeters: pillowW,
        depthMeters: backClearH,
        thicknessMeters: backThick,
        cornerRadiusMeters: Math.min(0.052, pillowW * 0.12),
        crownHeightMeters: 0.026,
        yBottomMeters: 0,
        lod,
        style,
      });
      backCushionParts.push(
        translateMesh(
          rotateMeshEulerXYZ(pillow, degreesToRadians(79), 0, 0),
          bx,
          seatTopY + backClearH * 0.46,
          backRestZ,
        ),
      );

      if (btnMesh) {
        hardwareParts.push(
          translateMesh(btnMesh, bx, seatTopY + backClearH * 0.42, backRestZ + backThick + 0.02),
        );
      }
    }

    if (params.hasThrowPillows && lod < 2) {
      const backFrontZ = backRestZ + (backThick + 0.026) * Math.sin(degreesToRadians(79)) + 0.018;
      const pillowSize = Math.min(0.31, backClearH * 0.72);
      for (const sx of [-1, 1] as const) {
        backCushionParts.push(
          buildCornerThrowPillowMesh({
            side: sx,
            seatTopY,
            backFrontZ,
            armClearX: innerHalfW,
            maxFrontZ: halfD - 0.04,
            pillowSizeMeters: pillowSize,
            lod,
            style,
          }),
        );
      }
    }
  }

  void legH;
  void usableW;
  void bayW;
  void seatDepthUsable;
  void seatCenterZ;

  return {
    deckParts,
    baseParts,
    backFrameParts,
    seatCushionParts,
    backCushionParts,
    armParts,
    hardwareParts,
    armTopY,
    effectiveSeatTopY,
    deckUsesFrameMaterial: true,
    backFrameUsesFrameMaterial: true,
    armsUseFrameMaterial: true,
  };
}

/**
 * 3. Slatted Wood Futon Sofa:
 * Vertical wooden slat front apron, closed curved-top vertical slatted side arm panels,
 * splayed tapered wooden legs, continuous tufted futon seat mattress + reclined tufted
 * futon backrest, cylindrical side bolsters, and optional accent throw pillow.
 */
export function buildWoodSlattedSofa(ctx: SofaFrameBuildContext): SofaSpecializedFrameResult {
  const {
    params,
    lod,
    style,
    totalW,
    mainD,
    halfW,
    halfD,
    bayCount,
    legH,
    backH,
    deckH,
    deckBottomY,
    deckTopY,
    cushionThick,
    cushionCrown,
    seatTopY,
  } = ctx;

  const sideWallThick = 0.036;
  const innerHalfW = halfW - sideWallThick - 0.008;
  const innerW = innerHalfW * 2;
  const armTopY = Math.min(backH - 0.2, seatTopY + 0.16);

  const deckParts: MeshData[] = [];
  const baseParts: MeshData[] = [];
  const backFrameParts: MeshData[] = [];
  const seatCushionParts: MeshData[] = [];
  const backCushionParts: MeshData[] = [];
  const armParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  // 1. Splayed chamfered square tapered legs strictly grounded at Y=0
  const legInsetX = sideWallThick + 0.025;
  const legInsetZ = 0.085;
  const legTopY = deckBottomY + 0.004;
  const legCoords: [number, number][] = [
    [-halfW + legInsetX, -halfD + legInsetZ],
    [halfW - legInsetX, -halfD + legInsetZ],
    [-halfW + legInsetX, halfD - legInsetZ],
    [halfW - legInsetX, halfD - legInsetZ],
  ];
  if (totalW >= 2.1) {
    legCoords.push([0, -halfD + legInsetZ], [0, halfD - legInsetZ]);
  }
  for (const [lx, lz] of legCoords) {
    const splayX = lx === 0 ? 0 : Math.sign(lx) * 0.012;
    const splayZ = Math.sign(lz) * 0.014;
    baseParts.push(
      buildTaperedPostMesh({
        bottomWidthMeters: 0.028,
        bottomDepthMeters: 0.032,
        topWidthMeters: 0.048,
        topDepthMeters: 0.056,
        heightMeters: legTopY,
        bottomCenterX: lx + splayX,
        bottomCenterZ: lz + splayZ,
        topCenterX: lx,
        topCenterZ: lz,
        yBottomMeters: 0,
        isRound: false,
        lod,
        style,
      }),
    );
  }

  // 2. Inner deck box (recessed behind vertical front slats so every slat catches crisp shadow)
  const frontSlatThick = 0.018;
  deckParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: innerW - 0.006,
        depthMeters: mainD - frontSlatThick - 0.02,
        thicknessMeters: deckH - 0.006,
        shape: 'rectangle',
        bevelMeters: 0,
        lod,
        style,
        yBottomMeters: deckBottomY + 0.003,
      }),
      0,
      0,
      -frontSlatThick * 0.5,
    ),
  );

  // Vertical wooden slat front apron (lean 12-tri sharp slats at LOD0/1, solid panel at LOD2)
  const frontSlatZ = halfD - frontSlatThick * 0.5 - 0.004;
  if (lod < 2) {
    const frontSlatCount = lod === 0 ? Math.min(34, Math.max(20, Math.round(innerW * 16))) : 14;
    const pitch = innerW / frontSlatCount;
    const slatW = Math.max(0.024, pitch * 0.84);
    for (let i = 0; i < frontSlatCount; i += 1) {
      const sx = -innerHalfW + (i + 0.5) * pitch;
      deckParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: slatW,
            depthMeters: frontSlatThick,
            thicknessMeters: deckH,
            shape: 'rectangle',
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: deckBottomY,
          }),
          sx,
          0,
          frontSlatZ,
        ),
      );
    }
  } else {
    deckParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: innerW,
          depthMeters: frontSlatThick,
          thicknessMeters: deckH,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: deckBottomY,
        }),
        0,
        0,
        frontSlatZ,
      ),
    );
  }

  // 3. Closed curved-top vertical slatted wood side panels (exact match to Image 9!)
  const sideBottomY = deckBottomY - 0.018;
  const sideMaxH = armTopY - sideBottomY;
  const curveRadius = Math.min(0.11, sideMaxH * 0.32);

  for (const sx of [-1, 1] as const) {
    const sideCenterX = sx * (halfW - sideWallThick * 0.5);

    // Thin inner horizontal backing plate so panel is completely solid with zero light leaks
    armParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.014,
          depthMeters: mainD - curveRadius * 0.85,
          thicknessMeters: sideMaxH - 0.024,
          shape: 'rectangle',
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: sideBottomY + 0.012,
        }),
        sx * (halfW - sideWallThick + 0.007),
        0,
        -curveRadius * 0.35,
      ),
    );

    if (lod < 2) {
      const sideSlatCount = lod === 0 ? 16 : 9;
      const pitchZ = mainD / sideSlatCount;
      const slatD = Math.max(0.024, pitchZ * 0.85);
      for (let i = 0; i < sideSlatCount; i += 1) {
        const zCenter = -halfD + (i + 0.5) * pitchZ;
        // Quarter-round shoulder drop at the front-top corner (+halfD)
        const distFromFront = halfD - zCenter;
        let topDrop = 0;
        if (distFromFront < curveRadius) {
          const dx = curveRadius - distFromFront;
          const arcY = Math.sqrt(Math.max(0, curveRadius * curveRadius - dx * dx));
          topDrop = curveRadius - arcY;
        }
        const slatH = Math.max(deckH, sideMaxH - topDrop);
        armParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: sideWallThick - 0.012,
              depthMeters: slatD,
              thicknessMeters: slatH,
              shape: 'rectangle',
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: sideBottomY,
            }),
            sideCenterX + sx * 0.005,
            0,
            zCenter,
          ),
        );
      }

      // Exposed small stainless furniture screw heads at front/rear lower corners (LOD0)
      if (lod === 0) {
        const boltMesh = rotateMeshEulerXYZ(
          buildSmallButtonMesh(0.0055, 0.004, 6),
          0,
          0,
          sx * -Math.PI * 0.5,
        );
        hardwareParts.push(
          translateMesh(boltMesh, sx * (halfW + 0.001), deckBottomY + 0.03, halfD - 0.06),
          translateMesh(boltMesh, sx * (halfW + 0.001), deckBottomY + 0.03, -halfD + 0.06),
        );
      }
    } else {
      // Lean sloped/beveled solid side panel at LOD2
      armParts.push(
        translateMesh(
          buildSlopedArmPrismMesh({
            widthMeters: sideWallThick,
            depthMeters: mainD,
            rearHeightMeters: sideMaxH,
            frontHeightMeters: sideMaxH - curveRadius * 0.35,
            yBottomMeters: sideBottomY,
          }),
          sideCenterX,
          0,
          0,
        ),
      );
    }
  }

  // 4. Reclined wooden futon rear backrest support frame (peeks cleanly behind the backrest)
  const rearSupportH = Math.max(0.24, backH - 0.14 - deckTopY);
  const rearFrameZ = -halfD + 0.045;
  backFrameParts.push(
    translateMesh(
      rotateMeshEulerXYZ(
        buildExtrudedPanelMesh({
          widthMeters: innerW - 0.01,
          depthMeters: 0.032,
          thicknessMeters: rearSupportH,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.014,
          bevelMeters: 0.003,
          lod,
          style,
          yBottomMeters: 0,
        }),
        degreesToRadians(-14),
        0,
        0,
      ),
      0,
      deckTopY,
      rearFrameZ,
    ),
  );

  // 5. Continuous plush tufted futon seat mattress + reclined tufted futon backrest
  const futonSeatThick = Math.max(0.13, cushionThick * 1.18);
  const futonSeatCrown = Math.max(0.024, cushionCrown * 1.3);
  const futonSeatDepth = mainD - 0.16;
  const futonSeatTopY = deckTopY + futonSeatThick + futonSeatCrown;

  seatCushionParts.push(
    translateMesh(
      buildCushionLoftMesh({
        widthMeters: innerW - 0.014,
        depthMeters: futonSeatDepth,
        thicknessMeters: futonSeatThick,
        cornerRadiusMeters: 0.055,
        crownHeightMeters: futonSeatCrown,
        yBottomMeters: deckTopY - 0.002,
        lod,
        style,
      }),
      0,
      0,
      0.065,
    ),
  );

  const futonBackH = Math.max(0.38, backH - futonSeatTopY + 0.08);
  const futonBackThick = 0.135;
  const futonBackZ = -halfD + 0.11;
  const futonBackRaw = buildCushionLoftMesh({
    widthMeters: innerW - 0.016,
    depthMeters: futonBackH,
    thicknessMeters: futonBackThick,
    cornerRadiusMeters: 0.055,
    crownHeightMeters: 0.026,
    yBottomMeters: 0,
    lod,
    style,
  });
  backCushionParts.push(
    translateMesh(
      rotateMeshEulerXYZ(futonBackRaw, degreesToRadians(73), 0, 0),
      0,
      futonSeatTopY + futonBackH * 0.43,
      futonBackZ,
    ),
  );

  // Subtle futon tuft buttons across seat & reclined backrest (LOD0/1)
  if (lod < 2) {
    const btnSegs = lod === 0 ? 7 : 6;
    const flatBtn = buildSmallButtonMesh(0.012, 0.008, btnSegs);
    const backBtn = rotateMeshEulerXYZ(flatBtn, degreesToRadians(73), 0, 0);
    const cols = Math.max(4, bayCount * 2);
    const spanX = innerW - 0.34;
    for (let c = 0; c < cols; c += 1) {
      const tx = -spanX * 0.5 + (c / Math.max(1, cols - 1)) * spanX;
      // Seat mattress tufts
      seatCushionParts.push(translateMesh(flatBtn, tx, futonSeatTopY - 0.004, 0.12));
      // Backrest tufts (2 rows)
      backCushionParts.push(
        translateMesh(backBtn, tx, futonSeatTopY + futonBackH * 0.32, futonBackZ + futonBackThick + 0.025),
        translateMesh(backBtn, tx, futonSeatTopY + futonBackH * 0.64, futonBackZ + futonBackThick - 0.01),
      );
    }
  }

  // 6. Signature cylindrical side bolster pillows resting cleanly on the futon mattress along the slatted arms
  const bolsterR = 0.072;
  const bolsterLen = Math.min(0.52, futonSeatDepth * 0.72);
  const bolsterSegs = lod === 0 ? 12 : lod === 1 ? 8 : 6;
  const bolsterRaw = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: bolsterR * 0.74 },
      { y: 0.024, radius: bolsterR },
      { y: bolsterLen - 0.024, radius: bolsterR },
      { y: bolsterLen, radius: bolsterR * 0.74 },
    ],
    radialSegments: bolsterSegs,
    capBottom: true,
    capTop: true,
  });
  const bolsterAlongZ = rotateMeshEulerXYZ(bolsterRaw, Math.PI * 0.5, 0, 0);
  const bolsterZStart = futonBackZ + futonBackThick + 0.055;
  for (const sx of [-1, 1] as const) {
    backCushionParts.push(
      translateMesh(
        bolsterAlongZ,
        sx * (innerHalfW - bolsterR - 0.014),
        futonSeatTopY + bolsterR * 0.92,
        Math.min(halfD - bolsterLen - 0.06, bolsterZStart),
      ),
    );
  }

  // Optional single decorative accent throw pillow cleanly in front of futon backrest
  if (params.hasThrowPillows && lod < 2) {
    const backFrontZ = futonBackZ + (futonBackThick + 0.026) * Math.sin(degreesToRadians(73)) + 0.025;
    backCushionParts.push(
      buildCornerThrowPillowMesh({
        side: -1,
        seatTopY: futonSeatTopY,
        backFrontZ,
        armClearX: innerHalfW - bolsterR * 1.9,
        maxFrontZ: halfD - 0.05,
        pillowSizeMeters: Math.min(0.32, futonBackH * 0.68),
        lod,
        style,
      }),
    );
  }

  void legH;

  return {
    deckParts,
    baseParts,
    backFrameParts,
    seatCushionParts,
    backCushionParts,
    armParts,
    hardwareParts,
    armTopY,
    effectiveSeatTopY: futonSeatTopY,
    deckUsesFrameMaterial: true,
    backFrameUsesFrameMaterial: true,
    armsUseFrameMaterial: true,
  };
}

/**
 * 4. Natural Bamboo Sofa:
 * Supports BOTH cushioned tropical bamboo lounge (hasCushions=true, Image 5)
 * AND bare artisanal curved-slat bamboo bench (hasCushions=false, Image 6),
 * complete with segmented bamboo culm nodes and dark rattan joint lashings.
 */
export function buildBambooSofa(ctx: SofaFrameBuildContext): SofaSpecializedFrameResult {
  const {
    params,
    lod,
    style,
    totalW,
    mainD,
    halfW,
    halfD,
    bayCount,
    legH,
    backH,
    deckTopY,
    cushionThick,
    cushionCrown,
    seatTopY,
  } = ctx;

  const culmR = 0.025;
  const railR = 0.022;
  const slatR = 0.0115;
  const lashingR = culmR * 1.24;
  const lashingW = 0.044;

  const postX = halfW - culmR * 1.2;
  const frontZ = halfD - culmR * 1.4;
  const rearSeatZ = -halfD + 0.12;
  const rearTopZ = -halfD + culmR * 1.4;
  const lowerStretchY = Math.max(0.06, legH * 0.62);
  const seatRailY = deckTopY - railR;
  const armTopY = params.hasCushions
    ? Math.min(backH - 0.14, seatTopY + 0.2)
    : Math.min(backH - 0.22, deckTopY + 0.24);
  const frontArmY = params.armStyle === 'sloped' ? armTopY - 0.06 : armTopY;
  const innerHalfW = postX - culmR - 0.01;
  const innerW = innerHalfW * 2;

  const deckParts: MeshData[] = [];
  const baseParts: MeshData[] = [];
  const backFrameParts: MeshData[] = [];
  const seatCushionParts: MeshData[] = [];
  const backCushionParts: MeshData[] = [];
  const armParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  const addLashing = (center: VectorTuple, axis: 'x' | 'y' | 'z'): void => {
    if (lod < 2) {
      hardwareParts.push(
        buildRattanLashingMesh({
          center,
          axis,
          radiusMeters: lashingR,
          widthMeters: lashingW,
          lod,
        }),
      );
    }
  };

  // 1. Primary bamboo legs & lower perimeter stretcher rails (grounded strictly at Y=0)
  for (const sx of [-1, 1] as const) {
    const px = sx * postX;
    // Front bamboo leg rising continuously from Y=0 to frontArmY
    baseParts.push(
      buildBambooPoleMesh({
        start: [px, 0, frontZ],
        end: [px, frontArmY, frontZ],
        radiusMeters: culmR,
        lod,
        style,
      }),
    );
    // Rear bamboo leg rising from Y=0 to seat rail, then continuing smoothly up the reclined backrest
    baseParts.push(
      buildBambooPoleMesh({
        start: [px, 0, rearSeatZ],
        end: [px, seatRailY, rearSeatZ],
        radiusMeters: culmR,
        lod,
        style,
      }),
    );
    // Lower side stretcher pole
    baseParts.push(
      buildBambooPoleMesh({
        start: [px, lowerStretchY, rearSeatZ],
        end: [px, lowerStretchY, frontZ],
        radiusMeters: railR,
        lod,
        style,
      }),
    );

    addLashing([px, lowerStretchY, frontZ], 'y');
    addLashing([px, seatRailY, frontZ], 'y');
    addLashing([px, frontArmY - 0.01, frontZ], 'y');
    addLashing([px, lowerStretchY, rearSeatZ], 'y');
    addLashing([px, seatRailY, rearSeatZ], 'y');
  }

  // Lower front & rear horizontal perimeter bamboo stretchers
  baseParts.push(
    buildBambooPoleMesh({
      start: [-postX, lowerStretchY, frontZ],
      end: [postX, lowerStretchY, frontZ],
      radiusMeters: railR,
      lod,
      style,
    }),
    buildBambooPoleMesh({
      start: [-postX, lowerStretchY, rearSeatZ],
      end: [postX, lowerStretchY, rearSeatZ],
      radiusMeters: railR,
      lod,
      style,
    }),
  );

  // Intermediate vertical front/rear bamboo support stanchions (like Image 6)
  const midStanchionCount = params.hasCushions ? (totalW >= 1.9 ? 1 : 0) : 2;
  for (let i = 0; i < midStanchionCount; i += 1) {
    const frac = (i + 1) / (midStanchionCount + 1);
    const mx = -postX + frac * (postX * 2);
    baseParts.push(
      buildBambooPoleMesh({
        start: [mx, lowerStretchY, frontZ],
        end: [mx, seatRailY, frontZ],
        radiusMeters: railR * 0.85,
        lod,
        style,
        withNodes: false,
      }),
      buildBambooPoleMesh({
        start: [mx, lowerStretchY, rearSeatZ],
        end: [mx, seatRailY, rearSeatZ],
        radiusMeters: railR * 0.85,
        lod,
        style,
        withNodes: false,
      }),
    );
    addLashing([mx, seatRailY, frontZ], 'x');
    addLashing([mx, lowerStretchY, frontZ], 'x');
  }

  // 2. Bamboo seat deck rails, vertical apron gallery, and slatted bamboo seat surface
  deckParts.push(
    buildBambooPoleMesh({
      start: [-postX, seatRailY, frontZ],
      end: [postX, seatRailY, frontZ],
      radiusMeters: culmR,
      lod,
      style,
    }),
    buildBambooPoleMesh({
      start: [-postX, seatRailY, rearSeatZ],
      end: [postX, seatRailY, rearSeatZ],
      radiusMeters: culmR,
      lod,
      style,
    }),
    // Central under-seat support beam
    buildBambooPoleMesh({
      start: [-postX, seatRailY - 0.02, (frontZ + rearSeatZ) * 0.5],
      end: [postX, seatRailY - 0.02, (frontZ + rearSeatZ) * 0.5],
      radiusMeters: railR * 0.85,
      lod,
      style,
    }),
  );

  // Side seat deck rails
  for (const sx of [-1, 1] as const) {
    deckParts.push(
      buildBambooPoleMesh({
        start: [sx * postX, seatRailY, rearSeatZ],
        end: [sx * postX, seatRailY, frontZ],
        radiusMeters: railR,
        lod,
        style,
      }),
    );
  }

  // Vertical bamboo apron spindles (Signature front gallery from Image 5!)
  if (params.hasCushions) {
    const apronSpindles = lod === 0 ? Math.min(24, Math.max(14, Math.round(innerW * 11))) : lod === 1 ? 11 : 6;
    for (let i = 0; i < apronSpindles; i += 1) {
      const frac = (i + 0.5) / apronSpindles;
      const sx = -innerHalfW + frac * innerW;
      deckParts.push(
        buildBambooPoleMesh({
          start: [sx, lowerStretchY + 0.008, frontZ],
          end: [sx, seatRailY - 0.008, frontZ],
          radiusMeters: slatR,
          lod,
          style,
          withNodes: false,
        }),
      );
    }
  }

  // Front-to-back bamboo seat slats (ergonomic gentle scoop when bare artisanal bench like Image 6!)
  const seatSlatCount = lod === 0 ? Math.min(22, Math.max(14, Math.round(innerW * 12))) : lod === 1 ? 11 : 6;
  const midSeatZ = (frontZ + rearSeatZ) * 0.5;
  const scoopDip = params.hasCushions ? 0 : 0.032;
  for (let i = 0; i < seatSlatCount; i += 1) {
    const frac = (i + 0.5) / seatSlatCount;
    const sx = -innerHalfW + frac * innerW;
    if (scoopDip > 0 && lod < 2) {
      // Two-segment gently curved ergonomic bamboo bench slat
      deckParts.push(
        buildBambooPoleMesh({
          start: [sx, seatRailY + 0.01, frontZ],
          end: [sx, seatRailY - scoopDip, midSeatZ],
          radiusMeters: slatR,
          lod,
          style,
          withNodes: false,
        }),
        buildBambooPoleMesh({
          start: [sx, seatRailY - scoopDip, midSeatZ],
          end: [sx, seatRailY + 0.015, rearSeatZ],
          radiusMeters: slatR,
          lod,
          style,
          withNodes: false,
        }),
      );
    } else {
      deckParts.push(
        buildBambooPoleMesh({
          start: [sx, seatRailY + 0.008, frontZ],
          end: [sx, seatRailY + 0.008, rearSeatZ],
          radiusMeters: slatR,
          lod,
          style,
          withNodes: false,
        }),
      );
    }
  }

  // 3. Reclined bamboo backrest frame + vertical bamboo backrest spindles (Images 5 & 6)
  for (const sx of [-1, 1] as const) {
    const px = sx * postX;
    backFrameParts.push(
      buildBambooPoleMesh({
        start: [px, seatRailY, rearSeatZ],
        end: [px, backH, rearTopZ],
        radiusMeters: culmR,
        lod,
        style,
      }),
    );
    addLashing([px, backH - 0.01, rearTopZ], 'y');
  }
  // Top & mid backrest horizontal bamboo crest rails
  backFrameParts.push(
    buildBambooPoleMesh({
      start: [-postX, backH, rearTopZ],
      end: [postX, backH, rearTopZ],
      radiusMeters: culmR,
      lod,
      style,
    }),
    buildBambooPoleMesh({
      start: [-postX, seatRailY + (backH - seatRailY) * 0.32, rearSeatZ + (rearTopZ - rearSeatZ) * 0.32],
      end: [postX, seatRailY + (backH - seatRailY) * 0.32, rearSeatZ + (rearTopZ - rearSeatZ) * 0.32],
      radiusMeters: railR * 0.85,
      lod,
      style,
    }),
  );

  // Reclined vertical bamboo backrest spindles
  const backSpindleCount = lod === 0 ? Math.min(22, Math.max(14, Math.round(innerW * 11))) : lod === 1 ? 11 : 6;
  for (let i = 0; i < backSpindleCount; i += 1) {
    const frac = (i + 0.5) / backSpindleCount;
    const bx = -innerHalfW + frac * innerW;
    backFrameParts.push(
      buildBambooPoleMesh({
        start: [bx, seatRailY + 0.01, rearSeatZ],
        end: [bx, backH - 0.006, rearTopZ],
        radiusMeters: slatR,
        lod,
        style,
        withNodes: false,
      }),
    );
  }

  // 4. Bamboo armrests (horizontal rail for tropical lounge Image 5; sloped ergonomic rail + diagonal brace for artisanal bench Image 6)
  const rearArmFrac = Math.min(0.75, Math.max(0.2, (armTopY - seatRailY) / Math.max(0.15, backH - seatRailY)));
  const rearArmZ = rearSeatZ + (rearTopZ - rearSeatZ) * rearArmFrac;
  for (const sx of [-1, 1] as const) {
    const px = sx * postX;
    // Main top bamboo armrest pole
    armParts.push(
      buildBambooPoleMesh({
        start: [px, frontArmY, frontZ],
        end: [px, armTopY, rearArmZ],
        radiusMeters: culmR,
        lod,
        style,
      }),
    );
    addLashing([px, armTopY, rearArmZ], 'y');

    if (params.hasCushions) {
      // Vertical side bamboo spindles under horizontal armrest (Image 5)
      const sideSpindles = lod === 0 ? 7 : lod === 1 ? 4 : 2;
      for (let i = 0; i < sideSpindles; i += 1) {
        const t = (i + 1) / (sideSpindles + 1);
        const sz = frontZ + t * (rearArmZ - frontZ);
        const topY = frontArmY + t * (armTopY - frontArmY);
        armParts.push(
          buildBambooPoleMesh({
            start: [px, lowerStretchY + 0.008, sz],
            end: [px, topY - 0.008, sz],
            radiusMeters: slatR,
            lod,
            style,
            withNodes: false,
          }),
        );
      }
    } else {
      // Diagonal artisanal side cross-brace struts (Image 6)
      armParts.push(
        buildBambooPoleMesh({
          start: [px, lowerStretchY, frontZ],
          end: [px, armTopY - 0.02, rearArmZ],
          radiusMeters: railR * 0.8,
          lod,
          style,
          withNodes: false,
        }),
        buildBambooPoleMesh({
          start: [px, seatRailY, rearSeatZ],
          end: [px, frontArmY - 0.04, frontZ],
          radiusMeters: railR * 0.75,
          lod,
          style,
          withNodes: false,
        }),
      );
    }
  }

  // 5. Cushions when hasCushions === true (Image 5: continuous tailored bench mattress + loose back cushions + accent pillows)
  const effectiveSeatTopY = params.hasCushions ? seatTopY : deckTopY;
  if (params.hasCushions) {
    const mattressThick = Math.max(0.095, cushionThick * 0.92);
    const mattressCrown = Math.min(0.02, cushionCrown);
    const mattressDepth = Math.max(0.45, frontZ - rearSeatZ - 0.02);
    const mattressTopY = deckTopY + mattressThick + mattressCrown;

    seatCushionParts.push(
      translateMesh(
        buildCushionLoftMesh({
          widthMeters: innerW - 0.016,
          depthMeters: mattressDepth,
          thicknessMeters: mattressThick,
          cornerRadiusMeters: 0.04,
          crownHeightMeters: mattressCrown,
          yBottomMeters: deckTopY - 0.002,
          lod,
          style,
        }),
        0,
        0,
        (frontZ + rearSeatZ) * 0.5,
      ),
    );

    const backClearH = Math.max(0.3, backH - mattressTopY + 0.03);
    const backRestZ = rearSeatZ + 0.055;
    const backThick = 0.125;
    const cBayW = (innerW - 0.04) / bayCount;
    for (let i = 0; i < bayCount; i += 1) {
      const bx = -(innerW - 0.04) * 0.5 + (i + 0.5) * cBayW;
      const pillowW = Math.max(0.34, cBayW - 0.016);
      const pillow = buildCushionLoftMesh({
        widthMeters: pillowW,
        depthMeters: backClearH,
        thicknessMeters: backThick,
        cornerRadiusMeters: Math.min(0.055, pillowW * 0.14),
        crownHeightMeters: 0.026,
        yBottomMeters: 0,
        lod,
        style,
      });
      backCushionParts.push(
        translateMesh(
          rotateMeshEulerXYZ(pillow, degreesToRadians(75), 0, 0),
          bx,
          mattressTopY + backClearH * 0.45,
          backRestZ,
        ),
      );
    }

    if (params.hasThrowPillows && lod < 2) {
      const backFrontZ = backRestZ + (backThick + 0.026) * Math.sin(degreesToRadians(75)) + 0.022;
      const pillowSize = Math.min(0.32, backClearH * 0.78);
      for (const sx of [-1, 1] as const) {
        backCushionParts.push(
          buildCornerThrowPillowMesh({
            side: sx,
            seatTopY: mattressTopY,
            backFrontZ,
            armClearX: innerHalfW,
            maxFrontZ: frontZ - 0.04,
            pillowSizeMeters: pillowSize,
            lod,
            style,
          }),
        );
      }
    }
  }

  void mainD;

  return {
    deckParts,
    baseParts,
    backFrameParts,
    seatCushionParts,
    backCushionParts,
    armParts,
    hardwareParts,
    armTopY,
    effectiveSeatTopY,
    deckUsesFrameMaterial: true,
    backFrameUsesFrameMaterial: true,
    armsUseFrameMaterial: true,
  };
}
