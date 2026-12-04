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
import type { ArtisticStyleId, AssetLod, MeshData } from '../../model/assets/contract';
import { buildStrutMesh } from './panel';
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from './revolution';

export interface LightBulbOptions {
  readonly radiusMeters: number;
  readonly orientation: 'up' | 'down';
  readonly radialSegments: number;
  readonly lod?: AssetLod;
}

export interface LightBulbResult {
  readonly screwBaseMesh: MeshData;
  readonly glassBulbMesh: MeshData;
}

/**
 * Builds an authentic pear-shaped incandescent/LED bulb with a distinct metallic screw base
 * seated at y = 0.
 * - 'up': screw collar at y = 0..0.44R, glowing glass globe extending upward to +2.32R.
 * - 'down': screw collar at y = 0..-0.44R, glowing glass globe hanging downward to -2.32R.
 */
export function buildLightBulbMesh(options: LightBulbOptions): LightBulbResult {
  const { radiusMeters: r, orientation, radialSegments, lod = 0 } = options;
  const segs = lod === 2 ? 6 : Math.max(8, Math.floor(radialSegments));

  const screwBaseUp = buildRevolutionSurfaceMesh({
    profile:
      lod === 2
        ? [
            { y: 0, radius: r * 0.4 },
            { y: r * 0.42, radius: r * 0.4 },
          ]
        : [
            { y: 0, radius: r * 0.34 },
            { y: r * 0.08, radius: r * 0.42 },
            { y: r * 0.28, radius: r * 0.44 },
            { y: r * 0.44, radius: r * 0.4 },
          ],
    radialSegments: lod === 2 ? 6 : Math.max(8, Math.round(segs * 0.75)),
    capBottom: true,
    capTop: true,
  });

  const glassBulbUp = buildRevolutionSurfaceMesh({
    profile:
      lod === 2
        ? [
            { y: r * 0.36, radius: r * 0.42 },
            { y: r * 1.4, radius: r * 1.0 },
            { y: r * 2.25, radius: r * 0.14 },
          ]
        : [
            { y: r * 0.4, radius: r * 0.38 },
            { y: r * 0.72, radius: r * 0.56 },
            { y: r * 1.12, radius: r * 0.92 },
            { y: r * 1.48, radius: r * 1.0 },
            { y: r * 1.86, radius: r * 0.86 },
            { y: r * 2.16, radius: r * 0.5 },
            { y: r * 2.32, radius: r * 0.06 },
          ],
    radialSegments: segs,
    capBottom: true,
    capTop: true,
  });

  if (orientation === 'down') {
    return {
      screwBaseMesh: rotateMeshEulerXYZ(screwBaseUp, Math.PI, 0, 0),
      glassBulbMesh: rotateMeshEulerXYZ(glassBulbUp, Math.PI, 0, 0),
    };
  }

  return {
    screwBaseMesh: screwBaseUp,
    glassBulbMesh: glassBulbUp,
  };
}

export interface ShadeSpiderFitterOptions {
  readonly innerYMeters: number;
  readonly outerYMeters?: number;
  readonly innerCollarRadiusMeters: number;
  readonly outerRimRadiusMeters: number;
  readonly wireRadiusMeters?: number;
  readonly spokeCount?: number;
  readonly includeOuterHoop?: boolean;
  readonly includeInnerRing?: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a physical metallic spider wire fitter (central socket ring + radial spokes +
 * inner shade reinforcement hoop) so open drum, cone, and dome shades are visibly anchored
 * to the lamp stem/socket from every viewing angle (top-down and underside).
 */
export function buildShadeSpiderFitterMesh(options: ShadeSpiderFitterOptions): MeshData {
  const {
    innerYMeters,
    innerCollarRadiusMeters,
    outerRimRadiusMeters,
    lod,
    style,
  } = options;
  const outerY = options.outerYMeters ?? innerYMeters;
  const wireR = options.wireRadiusMeters ?? 0.0026;
  const spokeCount = Math.max(3, Math.floor(options.spokeCount ?? 3));
  const includeOuterHoop = options.includeOuterHoop ?? true;
  const includeInnerRing = options.includeInnerRing ?? true;

  const parts: MeshData[] = [];

  if (includeInnerRing && lod < 2) {
    parts.push(
      buildTubularRingMesh({
        yCenterMeters: innerYMeters,
        majorRadiusMeters: Math.max(0.012, innerCollarRadiusMeters),
        tubeRadiusMeters: Math.max(0.0032, wireR * 1.35),
        radialSegments: 12,
        tubeSegments: 6,
      }),
    );
  }

  const startR = Math.max(0.008, innerCollarRadiusMeters - wireR * 0.5);
  const endR = Math.max(startR + 0.01, outerRimRadiusMeters - wireR * 0.6);

  for (let i = 0; i < spokeCount; i += 1) {
    const angle = (i / spokeCount) * Math.PI * 2 + Math.PI / 6;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    parts.push(
      buildStrutMesh({
        start: [cosA * startR, innerYMeters, -sinA * startR],
        end: [cosA * endR, outerY, -sinA * endR],
        widthMeters: wireR * 2.1,
        isRound: true,
        lod: 2,
        style,
      }),
    );
  }

  if (includeOuterHoop && lod < 2) {
    parts.push(
      buildTubularRingMesh({
        yCenterMeters: outerY,
        majorRadiusMeters: Math.max(0.02, outerRimRadiusMeters - wireR),
        tubeRadiusMeters: wireR,
        radialSegments: lod === 0 ? 16 : 12,
        tubeSegments: 5,
      }),
    );
  }

  return mergeMeshes(parts);
}

export interface BankerArchTroughOptions {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly heightMeters: number;
  readonly wallThicknessMeters: number;
  readonly archSegments: number;
}

export interface BankerArchTroughResult {
  readonly glassShadeMesh: MeshData;
  readonly brassEndCapsMesh: MeshData;
}

/**
 * Builds a true curved barrel-vault emerald/glass banker's lamp hood with outer & inner walls,
 * clean front/back beveled rims, and solid curved brass end-cap plates with side pivot bosses.
 * Local origin [0, 0, 0] sits at the pivot axis center between the two brass end-cap bosses.
 */
export function buildBankerArchTroughMesh(
  options: BankerArchTroughOptions,
): BankerArchTroughResult {
  const { widthMeters, depthMeters, heightMeters, wallThicknessMeters, archSegments } = options;
  const segs = Math.max(6, Math.floor(archSegments));
  const halfW = widthMeters * 0.5;
  const halfD = depthMeters * 0.5;
  const wallT = Math.min(wallThicknessMeters, heightMeters * 0.14, halfD * 0.14);

  // Arch profile spanning phi from -0.58*PI (rear lip, -Z) over 0 (crown, +Y) to +0.58*PI (front lip, +Z)
  const maxPhi = Math.PI * 0.58;
  const crownY = heightMeters * 0.72;
  const outerPts: { y: number; z: number; ny: number; nz: number }[] = [];
  const innerPts: { y: number; z: number; ny: number; nz: number }[] = [];

  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const phi = -maxPhi + t * maxPhi * 2;
    const y = Math.cos(phi) * crownY;
    const z = Math.sin(phi) * halfD;
    // Outward normal for ellipse (y/crownY)^2 + (z/halfD)^2 = 1 is (cos(phi)/crownY, sin(phi)/halfD)
    const rawNy = Math.cos(phi) / Math.max(0.01, crownY);
    const rawNz = Math.sin(phi) / Math.max(0.01, halfD);
    const nLen = Math.hypot(rawNy, rawNz) || 1;
    const ny = rawNy / nLen;
    const nz = rawNz / nLen;

    outerPts.push({ y, z, ny, nz });
    innerPts.push({
      y: y - ny * wallT,
      z: z - nz * wallT,
      ny: -ny,
      nz: -nz,
    });
  }

  const glassBuilder = createMeshBuilder();

  // Outer curved glass wall: quad (x0, p_i), (x0, p_{i+1}), (x1, p_{i+1}), (x1, p_i) has outward normal!
  for (let i = 0; i < segs; i += 1) {
    const p0 = outerPts[i];
    const p1 = outerPts[i + 1];
    if (!p0 || !p1) continue;
    const v0 = i / segs;
    const v1 = (i + 1) / segs;
    const a = pushVertex(glassBuilder, -halfW, p0.y, p0.z, 0, p0.ny, p0.nz, 0, v0);
    const b = pushVertex(glassBuilder, -halfW, p1.y, p1.z, 0, p1.ny, p1.nz, 0, v1);
    const c = pushVertex(glassBuilder, halfW, p1.y, p1.z, 0, p1.ny, p1.nz, 1, v1);
    const d = pushVertex(glassBuilder, halfW, p0.y, p0.z, 0, p0.ny, p0.nz, 1, v0);
    pushQuad(glassBuilder, a, b, c, d);
  }

  // Inner curved glass wall (reversed winding, inward normals)
  for (let i = 0; i < segs; i += 1) {
    const p0 = innerPts[i];
    const p1 = innerPts[i + 1];
    if (!p0 || !p1) continue;
    const v0 = i / segs;
    const v1 = (i + 1) / segs;
    const a = pushVertex(glassBuilder, -halfW, p0.y, p0.z, 0, p0.ny, p0.nz, 0, v0);
    const b = pushVertex(glassBuilder, -halfW, p1.y, p1.z, 0, p1.ny, p1.nz, 0, v1);
    const c = pushVertex(glassBuilder, halfW, p1.y, p1.z, 0, p1.ny, p1.nz, 1, v1);
    const d = pushVertex(glassBuilder, halfW, p0.y, p0.z, 0, p0.ny, p0.nz, 1, v0);
    pushQuad(glassBuilder, a, d, c, b);
  }

  // Rear (-Z) and Front (+Z) glass lip thickness caps
  const rearOuter = outerPts[0];
  const rearInner = innerPts[0];
  if (rearOuter && rearInner) {
    const a = pushVertex(glassBuilder, -halfW, rearOuter.y, rearOuter.z, 0, -1, 0, 0, 0);
    const b = pushVertex(glassBuilder, halfW, rearOuter.y, rearOuter.z, 0, -1, 0, 1, 0);
    const c = pushVertex(glassBuilder, halfW, rearInner.y, rearInner.z, 0, -1, 0, 1, 1);
    const d = pushVertex(glassBuilder, -halfW, rearInner.y, rearInner.z, 0, -1, 0, 0, 1);
    pushQuad(glassBuilder, a, b, c, d);
  }
  const frontOuter = outerPts[segs];
  const frontInner = innerPts[segs];
  if (frontOuter && frontInner) {
    const a = pushVertex(glassBuilder, -halfW, frontInner.y, frontInner.z, 0, -1, 0, 0, 0);
    const b = pushVertex(glassBuilder, halfW, frontInner.y, frontInner.z, 0, -1, 0, 1, 0);
    const c = pushVertex(glassBuilder, halfW, frontOuter.y, frontOuter.z, 0, -1, 0, 1, 1);
    const d = pushVertex(glassBuilder, -halfW, frontOuter.y, frontOuter.z, 0, -1, 0, 0, 1);
    pushQuad(glassBuilder, a, b, c, d);
  }

  // Brass End-Cap Plates at -halfW and +halfW + external side pivot bosses
  const capBuilder = createMeshBuilder();
  const capThick = 0.006;
  const endYCenter = Math.cos(maxPhi) * crownY;

  for (const sx of [-1, 1] as const) {
    const xInnerFace = sx * (halfW - 0.001);
    const xOuterFace = sx * (halfW + capThick);

    // Outer face & inner face of curved brass shield closing the arch end
    const outerHub = pushVertex(capBuilder, xOuterFace, endYCenter, 0, sx, 0, 0, 0.5, 0.5);
    const innerHub = pushVertex(capBuilder, xInnerFace, endYCenter, 0, -sx, 0, 0, 0.5, 0.5);

    const outerRing: number[] = [];
    const innerRing: number[] = [];
    const rimOuterPts: number[] = [];
    const rimInnerPts: number[] = [];

    for (let i = 0; i <= segs; i += 1) {
      const p = outerPts[i];
      if (!p) continue;
      // Slightly overhang glass by 2mm for crisp brass trim lip
      const py = p.y + p.ny * 0.002;
      const pz = p.z + p.nz * 0.002;
      const u = 0.5 + pz / Math.max(0.02, depthMeters);
      const v = 0.5 + py / Math.max(0.02, heightMeters);

      outerRing.push(pushVertex(capBuilder, xOuterFace, py, pz, sx, 0, 0, u, v));
      innerRing.push(pushVertex(capBuilder, xInnerFace, py, pz, -sx, 0, 0, u, v));
      rimOuterPts.push(pushVertex(capBuilder, xOuterFace, py, pz, 0, p.ny, p.nz, i / segs, 1));
      rimInnerPts.push(pushVertex(capBuilder, xInnerFace, py, pz, 0, p.ny, p.nz, i / segs, 0));
    }

    for (let i = 0; i < segs; i += 1) {
      const o0 = outerRing[i];
      const o1 = outerRing[i + 1];
      const i0 = innerRing[i];
      const i1 = innerRing[i + 1];
      const ro0 = rimOuterPts[i];
      const ro1 = rimOuterPts[i + 1];
      const ri0 = rimInnerPts[i];
      const ri1 = rimInnerPts[i + 1];
      if (
        o0 === undefined ||
        o1 === undefined ||
        i0 === undefined ||
        i1 === undefined ||
        ro0 === undefined ||
        ro1 === undefined ||
        ri0 === undefined ||
        ri1 === undefined
      ) {
        continue;
      }

      // Check triangle winding:
      // For sx = +1 (facing +X): vector from hub to p0 is (0, dy0, dz0) with dz0 < 0, to p1 has dz1 > dz0.
      // (p0 - hub) x (p1 - hub) has X component: dy0*dz1 - dz0*dy1.
      // At top (dy > 0, dz0 < 0, dz1 > 0): dy0*dz1 - dz0*dy1 > 0 => (+X) normal!
      if (sx > 0) {
        pushTriangle(capBuilder, outerHub, o0, o1);
        pushTriangle(capBuilder, innerHub, i1, i0);
        // Rim band from xInnerFace to xOuterFace along +X:
        pushQuad(capBuilder, ri0, ri1, ro1, ro0);
      } else {
        pushTriangle(capBuilder, outerHub, o1, o0);
        pushTriangle(capBuilder, innerHub, i0, i1);
        // Rim band from xOuterFace to xInnerFace along +X:
        pushQuad(capBuilder, ro0, ro1, ri1, ri0);
      }
    }

    // Bottom edge strip of the brass end-cap closing the chord between rear lip and front lip
    const pFirst = outerPts[0];
    const pLast = outerPts[segs];
    if (pFirst && pLast) {
      const bf0 = pushVertex(capBuilder, xInnerFace, pFirst.y + pFirst.ny * 0.002, pFirst.z + pFirst.nz * 0.002, 0, -1, 0, 0, 0);
      const bf1 = pushVertex(capBuilder, xOuterFace, pFirst.y + pFirst.ny * 0.002, pFirst.z + pFirst.nz * 0.002, 0, -1, 0, 1, 0);
      const bl1 = pushVertex(capBuilder, xOuterFace, pLast.y + pLast.ny * 0.002, pLast.z + pLast.nz * 0.002, 0, -1, 0, 1, 1);
      const bl0 = pushVertex(capBuilder, xInnerFace, pLast.y + pLast.ny * 0.002, pLast.z + pLast.nz * 0.002, 0, -1, 0, 0, 1);
      if (sx > 0) {
        pushQuad(capBuilder, bf0, bf1, bl1, bl0);
      } else {
        pushQuad(capBuilder, bf0, bl0, bl1, bf1);
      }
    }
  }

  // External brass pivot thumb-knobs protruding outward on -X and +X end-caps
  const knobHalf = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: 0.011 },
      { y: 0.007, radius: 0.012 },
      { y: 0.013, radius: 0.009 },
      { y: 0.017, radius: 0.006 },
    ],
    radialSegments: 10,
    capBottom: true,
    capTop: true,
  });
  const leftKnob = translateMesh(
    rotateMeshEulerXYZ(knobHalf, 0, 0, Math.PI * 0.5),
    -(halfW + capThick - 0.001),
    0.008,
    0,
  );
  const rightKnob = translateMesh(
    rotateMeshEulerXYZ(knobHalf, 0, 0, -Math.PI * 0.5),
    halfW + capThick - 0.001,
    0.008,
    0,
  );

  return {
    glassShadeMesh: finalizeMesh(glassBuilder),
    brassEndCapsMesh: mergeMeshes([finalizeMesh(capBuilder), leftKnob, rightKnob]),
  };
}
