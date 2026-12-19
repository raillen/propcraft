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
import type { ArtisticStyleId, AssetLod, MeshData } from '../../../model/assets/contract';
import { buildBoxPanel } from '../../electronics/monitor/screen-geometry';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';

export interface CircularCutoutFaceOptions {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly yBottomMeters: number;
  readonly thicknessMeters: number;
  readonly zFrontMeters: number;
  readonly holeCenterX: number;
  readonly holeCenterY: number;
  readonly holeRadiusMeters: number;
  readonly radialSegments: number;
}

/**
 * Projects a ray from (cx, cy) at angle `theta` onto the boundary of the rectangle
 * [xMin, xMax] x [yMin, yMax], returning the exact perimeter intersection point.
 */
function intersectRayWithRect(
  cx: number,
  cy: number,
  cosA: number,
  sinA: number,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
): readonly [number, number] {
  let tMin = Infinity;
  if (cosA > 1e-6) {
    tMin = Math.min(tMin, (xMax - cx) / cosA);
  } else if (cosA < -1e-6) {
    tMin = Math.min(tMin, (xMin - cx) / cosA);
  }
  if (sinA > 1e-6) {
    tMin = Math.min(tMin, (yMax - cy) / sinA);
  } else if (sinA < -1e-6) {
    tMin = Math.min(tMin, (yMin - cy) / sinA);
  }
  const t = Number.isFinite(tMin) ? tMin : 0.01;
  return [cx + cosA * t, cy + sinA * t];
}

/**
 * Builds a watertight rectangular front sheet with a true circular opening cut cleanly
 * through it, guaranteeing zero seam cracks and unobstructed interior visibility.
 */
export function buildCircularCutoutFacePanel(options: CircularCutoutFaceOptions): MeshData {
  const {
    widthMeters,
    heightMeters,
    yBottomMeters,
    thicknessMeters,
    zFrontMeters,
    holeCenterX,
    holeCenterY,
    holeRadiusMeters,
    radialSegments,
  } = options;

  const xMin = -widthMeters * 0.5;
  const xMax = widthMeters * 0.5;
  const yMin = yBottomMeters;
  const yMax = yBottomMeters + heightMeters;
  const zBack = zFrontMeters - thicknessMeters;

  const maxAllowedR = Math.max(
    0.04,
    Math.min(
      holeCenterX - xMin - 0.012,
      xMax - holeCenterX - 0.012,
      holeCenterY - yMin - 0.012,
      yMax - holeCenterY - 0.012,
    ),
  );
  const r = Math.min(holeRadiusMeters, maxAllowedR);

  // Merge evenly spaced angular samples with exact rectangle corner angles so corners are razor-sharp.
  const cornerAngles = [
    Math.atan2(yMax - holeCenterY, xMax - holeCenterX),
    Math.atan2(yMax - holeCenterY, xMin - holeCenterX),
    Math.atan2(yMin - holeCenterY, xMin - holeCenterX),
    Math.atan2(yMin - holeCenterY, xMax - holeCenterX),
  ].map((a) => (a < 0 ? a + Math.PI * 2 : a));

  const segs = Math.max(12, Math.floor(radialSegments));
  const rawAngles: number[] = [];
  for (let i = 0; i < segs; i += 1) {
    rawAngles.push((i / segs) * Math.PI * 2);
  }
  for (const ca of cornerAngles) {
    rawAngles.push(ca);
  }
  rawAngles.sort((a, b) => a - b);

  const angles: number[] = [];
  for (const a of rawAngles) {
    const prev = angles[angles.length - 1];
    if (prev === undefined || a - prev > 0.02) {
      angles.push(a);
    }
  }
  if (angles.length > 2) {
    const first = angles[0] ?? 0;
    const last = angles[angles.length - 1] ?? 0;
    if (Math.PI * 2 - last + first < 0.02) {
      angles.pop();
    }
  }

  const builder = createMeshBuilder();
  const n = angles.length;

  const innerPts: (readonly [number, number])[] = [];
  const outerPts: (readonly [number, number])[] = [];

  for (let i = 0; i < n; i += 1) {
    const ang = angles[i] ?? 0;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    innerPts.push([holeCenterX + ca * r, holeCenterY + sa * r]);
    outerPts.push(intersectRayWithRect(holeCenterX, holeCenterY, ca, sa, xMin, xMax, yMin, yMax));
  }

  const uvX = (x: number): number => (x - xMin) / Math.max(1e-4, widthMeters);
  const uvY = (y: number): number => (y - yMin) / Math.max(1e-4, heightMeters);

  // Front face (+Z), back face (-Z), inner bore wall (pointing radially inward), outer rim edges
  const fIn: number[] = [];
  const fOut: number[] = [];
  const bIn: number[] = [];
  const bOut: number[] = [];

  for (let i = 0; i < n; i += 1) {
    const ip = innerPts[i] ?? [holeCenterX, holeCenterY];
    const op = outerPts[i] ?? [holeCenterX, holeCenterY];
    fIn.push(pushVertex(builder, ip[0], ip[1], zFrontMeters, 0, 0, 1, uvX(ip[0]), uvY(ip[1])));
    fOut.push(pushVertex(builder, op[0], op[1], zFrontMeters, 0, 0, 1, uvX(op[0]), uvY(op[1])));
    bIn.push(pushVertex(builder, ip[0], ip[1], zBack, 0, 0, -1, uvX(ip[0]), uvY(ip[1])));
    bOut.push(pushVertex(builder, op[0], op[1], zBack, 0, 0, -1, uvX(op[0]), uvY(op[1])));
  }

  for (let i = 0; i < n; i += 1) {
    const next = (i + 1) % n;
    const fi0 = fIn[i];
    const fi1 = fIn[next];
    const fo0 = fOut[i];
    const fo1 = fOut[next];
    const bi0 = bIn[i];
    const bi1 = bIn[next];
    const bo0 = bOut[i];
    const bo1 = bOut[next];

    if (
      fi0 !== undefined &&
      fi1 !== undefined &&
      fo0 !== undefined &&
      fo1 !== undefined &&
      bi0 !== undefined &&
      bi1 !== undefined &&
      bo0 !== undefined &&
      bo1 !== undefined
    ) {
      // Front face CCW viewed from +Z: outer(i) -> outer(next) -> inner(next) -> inner(i)
      pushQuad(builder, fo0, fo1, fi1, fi0);
      // Back face CCW viewed from -Z
      pushQuad(builder, bi0, bi1, bo1, bo0);
    }

    // Inner circular aperture wall (normals pointing radially inward toward hole center)
    const ip0 = innerPts[i] ?? [holeCenterX, holeCenterY];
    const ip1 = innerPts[next] ?? [holeCenterX, holeCenterY];
    const a0 = angles[i] ?? 0;
    const a1 = angles[next] ?? 0;
    const nx0 = -Math.cos(a0);
    const ny0 = -Math.sin(a0);
    const nx1 = -Math.cos(a1);
    const ny1 = -Math.sin(a1);
    const v0 = pushVertex(builder, ip0[0], ip0[1], zFrontMeters, nx0, ny0, 0, i / n, 1);
    const v1 = pushVertex(builder, ip1[0], ip1[1], zFrontMeters, nx1, ny1, 0, (i + 1) / n, 1);
    const v2 = pushVertex(builder, ip1[0], ip1[1], zBack, nx1, ny1, 0, (i + 1) / n, 0);
    const v3 = pushVertex(builder, ip0[0], ip0[1], zBack, nx0, ny0, 0, i / n, 0);
    pushQuad(builder, v0, v1, v2, v3);

    // Outer edge wall
    const op0 = outerPts[i] ?? [holeCenterX, holeCenterY];
    const op1 = outerPts[next] ?? [holeCenterX, holeCenterY];
    const edx = op1[0] - op0[0];
    const edy = op1[1] - op0[1];
    const elen = Math.hypot(edx, edy);
    if (elen > 1e-5) {
      // Outward perpendicular for CCW perimeter: (edy, -edx)
      const enx = edy / elen;
      const eny = -edx / elen;
      const isVerticalEdge = Math.abs(enx) > 0.5;
      const uBack = isVerticalEdge ? zBack : op0[0];
      const uFront = isVerticalEdge ? zFrontMeters : op0[0];
      const v0 = isVerticalEdge ? op0[1] : zBack;
      const v1 = isVerticalEdge ? op1[1] : zBack;
      const v2 = isVerticalEdge ? op1[1] : zFrontMeters;
      const v3 = isVerticalEdge ? op0[1] : zFrontMeters;
      const e0 = pushVertex(builder, op0[0], op0[1], zBack, enx, eny, 0, uBack, v0);
      const e1 = pushVertex(builder, op1[0], op1[1], zBack, enx, eny, 0, isVerticalEdge ? zBack : op1[0], v1);
      const e2 = pushVertex(builder, op1[0], op1[1], zFrontMeters, enx, eny, 0, isVerticalEdge ? zFrontMeters : op1[0], v2);
      const e3 = pushVertex(builder, op0[0], op0[1], zFrontMeters, enx, eny, 0, uFront, v3);
      pushQuad(builder, e0, e1, e2, e3);
    }
  }

  return finalizeMesh(builder);
}

/**
 * Builds a chamfered annular ring oriented along the Z axis (front face at +depth/2).
 */
export function buildSculptedBezelRingZ(
  innerR: number,
  outerR: number,
  depth: number,
  bevel: number,
  radialSegments: number,
): MeshData {
  const halfD = depth * 0.5;
  const b = Math.min(bevel, (outerR - innerR) * 0.3, halfD * 0.45);
  const profile =
    b > 0.0008
      ? [
          { y: -halfD, radius: innerR },
          { y: -halfD, radius: outerR - b },
          { y: -halfD + b, radius: outerR },
          { y: halfD - b, radius: outerR },
          { y: halfD, radius: outerR - b },
          { y: halfD, radius: innerR + b },
          { y: halfD - b, radius: innerR },
          { y: -halfD, radius: innerR },
        ]
      : [
          { y: -halfD, radius: innerR },
          { y: -halfD, radius: outerR },
          { y: halfD, radius: outerR },
          { y: halfD, radius: innerR },
          { y: -halfD, radius: innerR },
        ];
  const ringY = buildRevolutionSurfaceMesh({
    profile,
    radialSegments,
    capBottom: false,
    capTop: false,
  });
  return rotateMeshEulerXYZ(ringY, Math.PI * 0.5, 0, 0);
}

/**
 * Builds a realistic pleated accordion EPDM rubber door-boot gasket sealing the cabinet mouth
 * cleanly inward to the stainless steel drum lip.
 */
export function buildPleatedBellowsGasketZ(
  apertureR: number,
  drumR: number,
  depthMeters: number,
  radialSegments: number,
  lod: AssetLod,
): MeshData {
  const outerLip = apertureR + 0.008;
  const midR = (apertureR + drumR) * 0.5;
  const profile =
    lod === 2
      ? [
          { y: -depthMeters, radius: drumR },
          { y: 0, radius: outerLip },
        ]
      : [
          { y: -depthMeters, radius: drumR + 0.002 },
          { y: -depthMeters * 0.78, radius: midR + 0.012 },
          { y: -depthMeters * 0.56, radius: midR - 0.006 },
          { y: -depthMeters * 0.34, radius: midR + 0.011 },
          { y: -depthMeters * 0.12, radius: apertureR - 0.004 },
          { y: 0.004, radius: apertureR + 0.006 },
          { y: 0.002, radius: outerLip },
        ];
  // Invert normals so the rubber pleats face inward toward the front viewer.
  const gasketY = buildRevolutionSurfaceMesh({
    profile,
    radialSegments,
    invertNormals: true,
    capBottom: false,
    capTop: false,
    uRepeat: 2,
  });
  return rotateMeshEulerXYZ(gasketY, Math.PI * 0.5, 0, 0);
}

/**
 * Builds an inward-facing perforated stainless steel horizontal drum with rolled front mouth lip,
 * embossed star-hub rear bulkhead, and 3 sculpted wave lifter baffles.
 */
export function buildPerforatedFrontDrumAssembly(options: {
  readonly centerX: number;
  readonly centerY: number;
  readonly mouthZ: number;
  readonly drumRadius: number;
  readonly drumDepth: number;
  readonly radialSegments: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}): { readonly drumMesh: MeshData; readonly tubHousingMesh: MeshData } {
  const { centerX, centerY, mouthZ, drumRadius, drumDepth, radialSegments, lod, style } = options;
  const drumParts: MeshData[] = [];

  // 1. Inward-facing perforated cylinder wall + rear bulkhead facing +Z (invertNormals: true!)
  const wallY = buildRevolutionSurfaceMesh({
    profile: [
      { y: -drumDepth, radius: drumRadius * 0.96 },
      { y: -drumDepth + 0.014, radius: drumRadius },
      { y: -0.016, radius: drumRadius },
      { y: 0, radius: drumRadius * 0.93 },
    ],
    radialSegments,
    invertNormals: true,
    capBottom: true,
    capTop: false,
    uRepeat: 3,
  });
  drumParts.push(translateMesh(rotateMeshEulerXYZ(wallY, Math.PI * 0.5, 0, 0), centerX, centerY, mouthZ));

  // 2. Rolled gleaming stainless front drum lip
  if (lod < 2) {
    drumParts.push(
      translateMesh(
        buildSculptedBezelRingZ(drumRadius * 0.91, drumRadius * 0.99, 0.016, 0.004, radialSegments),
        centerX,
        centerY,
        mouthZ - 0.006,
      ),
    );
  }

  // 3. Sculpted central spider hub + 3 radial rear reinforcement ribs on the back wall facing +Z
  const backZ = mouthZ - drumDepth + 0.004;
  if (lod < 2) {
    const hubCapY = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: drumRadius * 0.34 },
        { y: 0.014, radius: drumRadius * 0.22 },
        { y: 0.02, radius: drumRadius * 0.12 },
        { y: 0.022, radius: 0.006 },
      ],
      radialSegments: lod === 0 ? 18 : 12,
      capBottom: false,
      capTop: true,
    });
    drumParts.push(translateMesh(rotateMeshEulerXYZ(hubCapY, Math.PI * 0.5, 0, 0), centerX, centerY, backZ));
  }

  // 4. Three sculpted wave lifter paddles mounted flush onto the inner drum wall
  if (lod < 2) {
    const paddleCount = 3;
    const paddleLen = drumDepth * 0.74;
    const paddleH = Math.min(0.036, drumRadius * 0.24);
    const paddleBaseW = Math.min(0.044, drumRadius * 0.28);
    const paddleTopW = paddleBaseW * 0.42;

    for (let i = 0; i < paddleCount; i += 1) {
      const ang = (i / paddleCount) * Math.PI * 2 + 0.52;
      const pb = createMeshBuilder();
      const z0 = -paddleLen * 0.5;
      const z1 = paddleLen * 0.5;
      const hw0 = paddleBaseW * 0.5;
      const hw1 = paddleTopW * 0.5;

      // Tapered trapezoidal lifter ridge pointing radially inward (+Y in local paddle frame)
      // Crest (+Y)
      const cLF = pushVertex(pb, -hw1, paddleH, z1 - 0.018, 0, 1, 0, 0.25, 0.9);
      const cRF = pushVertex(pb, hw1, paddleH, z1 - 0.018, 0, 1, 0, 0.75, 0.9);
      const cRB = pushVertex(pb, hw1, paddleH, z0 + 0.012, 0, 1, 0, 0.75, 0.1);
      const cLB = pushVertex(pb, -hw1, paddleH, z0 + 0.012, 0, 1, 0, 0.25, 0.1);
      pushQuad(pb, cLF, cRF, cRB, cLB);

      // Left flank (-X, +Y)
      const lBF = pushVertex(pb, -hw0, 0, z1, -0.92, 0.39, 0, 0, 1);
      const lTF = pushVertex(pb, -hw1, paddleH, z1 - 0.018, -0.92, 0.39, 0, 0.25, 0.9);
      const lTB = pushVertex(pb, -hw1, paddleH, z0 + 0.012, -0.92, 0.39, 0, 0.25, 0.1);
      const lBB = pushVertex(pb, -hw0, 0, z0, -0.92, 0.39, 0, 0, 0);
      pushQuad(pb, lBF, lTF, lTB, lBB);

      // Right flank (+X, +Y)
      const rBB = pushVertex(pb, hw0, 0, z0, 0.92, 0.39, 0, 1, 0);
      const rTB = pushVertex(pb, hw1, paddleH, z0 + 0.012, 0.92, 0.39, 0, 0.75, 0.1);
      const rTF = pushVertex(pb, hw1, paddleH, z1 - 0.018, 0.92, 0.39, 0, 0.75, 0.9);
      const rBF = pushVertex(pb, hw0, 0, z1, 0.92, 0.39, 0, 1, 1);
      pushQuad(pb, rBB, rTB, rTF, rBF);

      // Front sloped nose (+Z, +Y)
      const fBL = pushVertex(pb, -hw0, 0, z1, 0, 0.45, 0.89, 0, 0);
      const fBR = pushVertex(pb, hw0, 0, z1, 0, 0.45, 0.89, 1, 0);
      const fTR = pushVertex(pb, hw1, paddleH, z1 - 0.018, 0, 0.45, 0.89, 0.75, 1);
      const fTL = pushVertex(pb, -hw1, paddleH, z1 - 0.018, 0, 0.45, 0.89, 0.25, 1);
      pushQuad(pb, fBL, fBR, fTR, fTL);

      // Rear sloped tail (-Z, +Y)
      const bBR = pushVertex(pb, hw0, 0, z0, 0, 0.45, -0.89, 0, 0);
      const bBL = pushVertex(pb, -hw0, 0, z0, 0, 0.45, -0.89, 1, 0);
      const bTL = pushVertex(pb, -hw1, paddleH, z0 + 0.012, 0, 0.45, -0.89, 0.75, 1);
      const bTR = pushVertex(pb, hw1, paddleH, z0 + 0.012, 0, 0.45, -0.89, 0.25, 1);
      pushQuad(pb, bBR, bBL, bTL, bTR);

      // Local +Y points inward toward center (0,0), so place at radius `drumRadius` and rotate by ang - PI/2
      const localPaddle = translateMesh(finalizeMesh(pb), 0, -drumRadius + 0.002, 0);
      const rotated = rotateMeshEulerXYZ(localPaddle, 0, 0, ang - Math.PI * 0.5);
      drumParts.push(translateMesh(rotated, centerX, centerY, mouthZ - drumDepth * 0.52));

      if (lod === 0) {
        // Subtle radial rear spider rib connecting hub to lifter base
        const ribLen = drumRadius * 0.68;
        const rib = rotateMeshEulerXYZ(
          buildBoxPanel(ribLen, 0.016, 0.012, ribLen * 0.5, 0, 0, 0, 2, style),
          0,
          0,
          ang,
        );
        drumParts.push(translateMesh(rib, centerX, centerY, backZ + 0.006));
      }
    }
  }

  // Dark outer tub enclosure slightly larger than drum (inward-facing so no gaps ever leak light!)
  const tubY = buildRevolutionSurfaceMesh({
    profile: [
      { y: -drumDepth - 0.018, radius: drumRadius + 0.016 },
      { y: 0.006, radius: drumRadius + 0.016 },
    ],
    radialSegments: Math.max(10, Math.floor(radialSegments * 0.75)),
    invertNormals: true,
    capBottom: true,
    capTop: false,
  });
  const tubHousingMesh = translateMesh(
    rotateMeshEulerXYZ(tubY, Math.PI * 0.5, 0, 0),
    centerX,
    centerY,
    mouthZ,
  );

  return {
    drumMesh: mergeMeshes(drumParts),
    tubHousingMesh,
  };
}

/**
 * Builds the iconic thick, concave curved porthole glass bowl that projects inward toward the drum
 * (both front-facing viewer side AND back-facing inner thickness side for complete optical realism).
 */
export function buildConcavePortholeGlassBowlZ(options: {
  readonly outerRadius: number;
  readonly bowlDepthMeters: number;
  readonly frontOffsetZ: number;
  readonly radialSegments: number;
  readonly includeOuterCoverLens: boolean;
  readonly lod: AssetLod;
}): MeshData {
  const {
    outerRadius,
    bowlDepthMeters,
    frontOffsetZ,
    radialSegments,
    includeOuterCoverLens,
    lod,
  } = options;
  const parts: MeshData[] = [];

  // Concave bowl dipping from front rim (+frontOffsetZ) inward to (frontOffsetZ - bowlDepthMeters).
  // With invertNormals: true and +90deg X rotation, capBottom normal (+Y -> +Z) faces the viewer!
  const zBack = frontOffsetZ - bowlDepthMeters;
  const innerFlatR = outerRadius * 0.6;
  const frontProfile =
    lod === 2
      ? [
          { y: zBack, radius: innerFlatR },
          { y: frontOffsetZ, radius: outerRadius },
        ]
      : [
          { y: zBack, radius: innerFlatR },
          { y: zBack + bowlDepthMeters * 0.16, radius: outerRadius * 0.72 },
          { y: zBack + bowlDepthMeters * 0.44, radius: outerRadius * 0.85 },
          { y: zBack + bowlDepthMeters * 0.76, radius: outerRadius * 0.95 },
          { y: frontOffsetZ, radius: outerRadius },
        ];

  const viewerBowlY = buildRevolutionSurfaceMesh({
    profile: frontProfile,
    radialSegments,
    invertNormals: true,
    capBottom: true,
    capTop: false,
  });
  parts.push(rotateMeshEulerXYZ(viewerBowlY, Math.PI * 0.5, 0, 0));

  // Optional crisp outer flush cover pane for full-cover smoked acrylic doors (gentle convex crown)
  if (includeOuterCoverLens && lod < 2) {
    const outerCoverY = buildRevolutionSurfaceMesh({
      profile: [
        { y: frontOffsetZ + 0.008, radius: outerRadius * 1.06 },
        { y: frontOffsetZ + 0.015, radius: outerRadius * 0.72 },
        { y: frontOffsetZ + 0.018, radius: 0.005 },
      ],
      radialSegments,
      invertNormals: false,
      capBottom: false,
      capTop: true,
    });
    parts.push(rotateMeshEulerXYZ(outerCoverY, Math.PI * 0.5, 0, 0));
  }

  return mergeMeshes(parts);
}

/**
 * Builds a front-facing (+Z) display panel with exact normalized [0..1] x [0..1] UV coordinates
 * on its front face so 512px LED console textures never crop, repeat, or shift.
 */
export function buildNormalizedFrontScreenPanel(
  widthMeters: number,
  heightMeters: number,
  depthMeters: number,
  centerX: number,
  centerY: number,
  centerZ: number,
): MeshData {
  const hw = widthMeters * 0.5;
  const hh = heightMeters * 0.5;
  const hd = depthMeters * 0.5;
  const x0 = centerX - hw;
  const x1 = centerX + hw;
  const y0 = centerY - hh;
  const y1 = centerY + hh;
  const z0 = centerZ - hd;
  const z1 = centerZ + hd;

  const b = createMeshBuilder();

  // Front face (+Z) with exact [0..1] UVs (v=1 at top, v=0 at bottom for Three.js flipY=true CanvasTexture)
  const f0 = pushVertex(b, x0, y0, z1, 0, 0, 1, 0, 0);
  const f1 = pushVertex(b, x1, y0, z1, 0, 0, 1, 1, 0);
  const f2 = pushVertex(b, x1, y1, z1, 0, 0, 1, 1, 1);
  const f3 = pushVertex(b, x0, y1, z1, 0, 0, 1, 0, 1);
  pushQuad(b, f0, f1, f2, f3);

  // Subtle dark perimeter bezel sides (sample edge pixels cleanly)
  const t0 = pushVertex(b, x0, y1, z1, 0, 1, 0, 0.02, 0.98);
  const t1 = pushVertex(b, x1, y1, z1, 0, 1, 0, 0.98, 0.98);
  const t2 = pushVertex(b, x1, y1, z0, 0, 1, 0, 0.98, 0.99);
  const t3 = pushVertex(b, x0, y1, z0, 0, 1, 0, 0.02, 0.99);
  pushQuad(b, t0, t1, t2, t3);

  const b0 = pushVertex(b, x0, y0, z0, 0, -1, 0, 0.02, 0.01);
  const b1 = pushVertex(b, x1, y0, z0, 0, -1, 0, 0.98, 0.01);
  const b2 = pushVertex(b, x1, y0, z1, 0, -1, 0, 0.98, 0.02);
  const b3 = pushVertex(b, x0, y0, z1, 0, -1, 0, 0.02, 0.02);
  pushQuad(b, b0, b1, b2, b3);

  const l0 = pushVertex(b, x0, y0, z0, -1, 0, 0, 0.01, 0.02);
  const l1 = pushVertex(b, x0, y0, z1, -1, 0, 0, 0.02, 0.02);
  const l2 = pushVertex(b, x0, y1, z1, -1, 0, 0, 0.02, 0.98);
  const l3 = pushVertex(b, x0, y1, z0, -1, 0, 0, 0.01, 0.98);
  pushQuad(b, l0, l1, l2, l3);

  const r0 = pushVertex(b, x1, y0, z1, 1, 0, 0, 0.98, 0.02);
  const r1 = pushVertex(b, x1, y0, z0, 1, 0, 0, 0.99, 0.02);
  const r2 = pushVertex(b, x1, y1, z0, 1, 0, 0, 0.99, 0.98);
  const r3 = pushVertex(b, x1, y1, z1, 1, 0, 0, 0.98, 0.98);
  pushQuad(b, r0, r1, r2, r3);

  return finalizeMesh(b);
}

/**
 * Builds ultra-smooth hydro-formed concentric anti-vibration side emboss ribs on cabinet walls.
 * Uses continuous cosine-wave elevation with gentle slopes so specular highlights remain silky
 * on both glossy enamel paint and brushed stainless steel without faceted triangles.
 */
export function buildSideAntiVibrationEmboss(
  sideSign: -1 | 1,
  wallX: number,
  centerY: number,
  centerZ: number,
  radiusMeters: number,
  lod: AssetLod,
  reliefMeters = 0.0022,
): MeshData {
  const segs = lod === 0 ? 32 : 16;
  // Smooth continuous concentric wave (outer ring + inner ring) blending tangentially into flat wall (y = 0)
  const samples = 9;
  const rMin = radiusMeters * 0.44;
  const rMax = radiusMeters;
  const profile: { readonly y: number; readonly radius: number }[] = [];

  for (let i = 0; i <= samples; i += 1) {
    const t = i / samples; // 0 at outer edge (rMax), 1 at inner edge (rMin)
    const r = rMax - t * (rMax - rMin);
    // Two soft raised cosine humps separated by a gentle valley, zero value & zero slope at both ends
    const envelope = Math.sin(t * Math.PI);
    const wave = 0.5 - 0.5 * Math.cos(t * Math.PI * 4);
    const y = reliefMeters * envelope * envelope * (0.35 + 0.65 * wave);
    profile.push({ y, radius: r });
  }

  const embossY = buildRevolutionSurfaceMesh({
    profile,
    radialSegments: segs,
    capBottom: false,
    capTop: false,
  });
  // Rotate around Z by -sideSign * PI/2 so +Y points outward along sideSign * X
  const oriented = rotateMeshEulerXYZ(embossY, 0, 0, -sideSign * Math.PI * 0.5);
  return translateMesh(oriented, wallX, centerY, centerZ);
}

/**
 * Builds realistic rear appliance plumbing: cold (blue) & hot (red) threaded water inlet valves,
 * corrugated U-loop drain hose clipped to the rear backplate, and power cord strain-relief gland.
 */
export function buildRearPlumbingAssembly(options: {
  readonly widthMeters: number;
  readonly cabinetBotY: number;
  readonly cabinetH: number;
  readonly backZ: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}): {
  readonly hardwareMesh: MeshData;
  readonly coldValveMesh: MeshData;
  readonly hotValveMesh: MeshData;
} {
  const { widthMeters, cabinetBotY, cabinetH, backZ, lod, style } = options;
  const hwParts: MeshData[] = [];

  const valveY = cabinetBotY + cabinetH * 0.84;
  const coldX = -widthMeters * 0.24;
  const hotX = -widthMeters * 0.14;

  const makeValve = (vx: number): MeshData =>
    translateMesh(
      rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.016 },
            { y: 0.012, radius: 0.014 },
            { y: 0.014, radius: 0.011 },
            { y: 0.032, radius: 0.011 },
          ],
          radialSegments: lod === 2 ? 6 : 12,
          capBottom: false,
          capTop: true,
        }),
        -Math.PI * 0.5,
        0,
        0,
      ),
      vx,
      valveY,
      backZ,
    );

  const coldValveMesh = makeValve(coldX);
  const hotValveMesh = makeValve(hotX);

  // Rear galvanized service access hatch plate
  hwParts.push(
    buildBoxPanel(
      widthMeters * 0.62,
      Math.min(0.42, cabinetH * 0.48),
      0.008,
      0,
      cabinetBotY + cabinetH * 0.44,
      backZ - 0.003,
      0.002,
      2,
      style,
    ),
  );

  // Corrugated drain hose routed in classic rear U-loop clipped to back panel
  if (lod < 2) {
    const hoseX = widthMeters * 0.24;
    const hosePath = buildFilletedPolyline({
      points: [
        [hoseX, cabinetBotY + 0.08, backZ - 0.004],
        [hoseX, cabinetBotY + 0.08, backZ - 0.034],
        [hoseX, cabinetBotY + Math.min(0.68, cabinetH * 0.78), backZ - 0.034],
        [hoseX - 0.075, cabinetBotY + Math.min(0.68, cabinetH * 0.78), backZ - 0.034],
        [hoseX - 0.075, cabinetBotY + 0.24, backZ - 0.032],
      ],
      bendRadiusMeters: 0.028,
      segmentsPerBend: lod === 0 ? 4 : 2,
    });
    hwParts.push(
      buildSweepTubeMesh({
        path: hosePath,
        radiusXMeters: 0.012,
        crossSection: 'round',
        capEnds: true,
        lod: lod === 0 ? 1 : 2,
        style,
      }),
    );

    // Hose retainer clip brackets
    for (const cy of [cabinetBotY + 0.34, cabinetBotY + Math.min(0.6, cabinetH * 0.68)] as const) {
      hwParts.push(buildBoxPanel(0.034, 0.018, 0.028, hoseX, cy, backZ - 0.016, 0, 2, style));
    }

    // Power cord exit gland
    hwParts.push(
      buildBoxPanel(0.024, 0.024, 0.02, -widthMeters * 0.3, cabinetBotY + 0.14, backZ - 0.01, 0, 2, style),
    );
  }

  return {
    hardwareMesh: mergeMeshes(hwParts),
    coldValveMesh,
    hotValveMesh,
  };
}

/**
 * Builds a vertical perforated stainless wash drum + sculpted helical central agitator for top-load / retro / twin-tub.
 */
export function buildVerticalAgitatorDrum(options: {
  readonly centerX: number;
  readonly centerZ: number;
  readonly bottomY: number;
  readonly topY: number;
  readonly radius: number;
  readonly includeAgitator: boolean;
  readonly radialSegments: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}): MeshData {
  const { centerX, centerZ, bottomY, topY, radius, includeAgitator, radialSegments, lod, style } = options;
  const parts: MeshData[] = [];

  // Inward-facing perforated vertical drum wall + bottom floor facing +Y
  parts.push(
    translateMesh(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: bottomY, radius: radius * 0.93 },
          { y: bottomY + 0.02, radius },
          { y: topY - 0.018, radius },
          { y: topY, radius: radius * 0.94 },
        ],
        radialSegments,
        invertNormals: true,
        capBottom: true,
        capTop: false,
        uRepeat: 3,
      }),
      centerX,
      0,
      centerZ,
    ),
  );

  // Rolled top rim balance ring
  if (lod < 2) {
    parts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: topY - 0.012, radius: radius * 0.91 },
            { y: topY + 0.004, radius: radius * 0.94 },
            { y: topY + 0.004, radius: radius * 1.03 },
            { y: topY - 0.012, radius: radius * 1.03 },
          ],
          radialSegments,
          capBottom: false,
          capTop: false,
        }),
        centerX,
        0,
        centerZ,
      ),
    );
  }

  if (includeAgitator) {
    const agiTopY = topY - 0.05;
    // Central tapered agitator post + softener dispenser cap at top
    parts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: bottomY + 0.004, radius: radius * 0.34 },
            { y: bottomY + 0.055, radius: radius * 0.19 },
            { y: agiTopY - 0.035, radius: radius * 0.12 },
            { y: agiTopY, radius: radius * 0.15 },
            { y: agiTopY + 0.012, radius: radius * 0.08 },
          ],
          radialSegments: lod === 2 ? 8 : 16,
          capBottom: false,
          capTop: true,
        }),
        centerX,
        0,
        centerZ,
      ),
    );

    // 3 curved helical vertical agitator vanes
    if (lod < 2) {
      const vaneH = Math.max(0.14, agiTopY - bottomY - 0.05);
      for (let i = 0; i < 3; i += 1) {
        const ang = (i / 3) * Math.PI * 2;
        const vane = rotateMeshEulerXYZ(
          buildBoxPanel(radius * 0.24, vaneH, 0.01, radius * 0.18, bottomY + 0.04 + vaneH * 0.5, 0, 0.002, 2, style),
          0,
          ang,
          0.08,
        );
        parts.push(translateMesh(vane, centerX, 0, centerZ));
      }
    }
  } else if (lod < 2) {
    // Low-profile wave pulsator disc for twin-tub wash basin
    parts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: bottomY + 0.004, radius: radius * 0.62 },
            { y: bottomY + 0.022, radius: radius * 0.54 },
            { y: bottomY + 0.032, radius: radius * 0.16 },
          ],
          radialSegments: 16,
          capBottom: false,
          capTop: true,
        }),
        centerX,
        0,
        centerZ,
      ),
    );
    for (let i = 0; i < 4; i += 1) {
      const ang = (i / 4) * Math.PI * 2;
      const fin = rotateMeshEulerXYZ(
        buildBoxPanel(radius * 0.52, 0.018, 0.016, radius * 0.28, bottomY + 0.02, 0, 0, 2, style),
        0,
        ang,
        0,
      );
      parts.push(translateMesh(fin, centerX, 0, centerZ));
    }
  }

  return mergeMeshes(parts);
}

/**
 * Builds a clean flat rectangular glass pane with crisp beveled thickness for top-load / twin-tub lids.
 */
export function buildTopLidGlassPane(
  width: number,
  depth: number,
  thickness: number,
  centerX: number,
  centerY: number,
  centerZ: number,
): MeshData {
  const b = createMeshBuilder();
  const hw = width * 0.5;
  const hd = depth * 0.5;
  const ht = thickness * 0.5;

  // Top face (+Y)
  const t0 = pushVertex(b, centerX - hw, centerY + ht, centerZ - hd, 0, 1, 0, 0, 0);
  const t1 = pushVertex(b, centerX - hw, centerY + ht, centerZ + hd, 0, 1, 0, 0, 1);
  const t2 = pushVertex(b, centerX + hw, centerY + ht, centerZ + hd, 0, 1, 0, 1, 1);
  const t3 = pushVertex(b, centerX + hw, centerY + ht, centerZ - hd, 0, 1, 0, 1, 0);
  pushQuad(b, t0, t1, t2, t3);

  // Bottom face (-Y)
  const b0 = pushVertex(b, centerX - hw, centerY - ht, centerZ - hd, 0, -1, 0, 0, 0);
  const b1 = pushVertex(b, centerX + hw, centerY - ht, centerZ - hd, 0, -1, 0, 1, 0);
  const b2 = pushVertex(b, centerX + hw, centerY - ht, centerZ + hd, 0, -1, 0, 1, 1);
  const b3 = pushVertex(b, centerX - hw, centerY - ht, centerZ + hd, 0, -1, 0, 0, 1);
  pushQuad(b, b0, b1, b2, b3);

  // Edge skirt so lid glass has physical thickness when opened
  const s0 = pushVertex(b, centerX - hw, centerY - ht, centerZ + hd, 0, 0, 1, 0, 0);
  const s1 = pushVertex(b, centerX + hw, centerY - ht, centerZ + hd, 0, 0, 1, 1, 0);
  const s2 = pushVertex(b, centerX + hw, centerY + ht, centerZ + hd, 0, 0, 1, 1, 1);
  const s3 = pushVertex(b, centerX - hw, centerY + ht, centerZ + hd, 0, 0, 1, 0, 1);
  pushTriangle(b, s0, s1, s2);
  pushTriangle(b, s0, s2, s3);

  return finalizeMesh(b);
}
