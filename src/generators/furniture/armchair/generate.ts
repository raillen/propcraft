import {
  degreesToRadians,
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import {
  ARMCHAIR_DEFAULT_PARAMETERS,
  ARMCHAIR_GENERATOR_ID,
  ARMCHAIR_GENERATOR_VERSION,
  type ArmchairParameters,
} from '../../../model/families/furniture/armchair';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPedestalSupportComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildCushionLoftMesh } from '../../shared/loft';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
  buildTaperedPostMesh,
} from '../../shared/panel';
import {
  buildTaperedChromeConeFootMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

/**
 * Builds a solid, plush curved horseshoe barrel/tub wall sweeping around the back (-Z)
 * and left/right sides (+X/-X) with smooth height taper, rounded upholstered top crown,
 * and strictly outward-facing CCW normals on every face.
 */
function buildCurvedTubWallMesh(options: {
  readonly outerRx: number;
  readonly outerRz: number;
  readonly wallThickness: number;
  readonly yBottom: number;
  readonly backTopY: number;
  readonly armTopY: number;
  readonly arcSegments: number;
}): MeshData {
  const { outerRx, outerRz, wallThickness, yBottom, backTopY, armTopY, arcSegments } = options;
  const innerRx = Math.max(0.08, outerRx - wallThickness);
  const innerRz = Math.max(0.08, outerRz - wallThickness);
  const midRx = (outerRx + innerRx) * 0.5;
  const midRz = (outerRz + innerRz) * 0.5;
  const crownLift = Math.min(0.022, wallThickness * 0.24);

  // Sweep from front-right (startTheta) through back (PI/2 => -Z) to front-left (endTheta)
  // x = cos(theta) * rx, z = -sin(theta) * rz
  const startTheta = -0.14;
  const endTheta = Math.PI + 0.14;

  const evalTopY = (t: number): number => {
    const crown = Math.pow(Math.sin(t * Math.PI), 1.3);
    return armTopY + (backTopY - armTopY) * crown;
  };

  // 5-vertex closed ring cross-section per angular slice (outerBot, outerShoulder, topCrown, innerShoulder, innerBot)
  interface SliceRing {
    readonly pts: readonly VectorTuple[];
    readonly t: number;
  }

  const slices: SliceRing[] = [];
  for (let i = 0; i <= arcSegments; i += 1) {
    const t = i / arcSegments;
    const theta = startTheta + (endTheta - startTheta) * t;
    const ct = Math.cos(theta);
    const st = Math.sin(theta);
    const topY = evalTopY(t);
    const shoulderY = Math.max(yBottom + 0.04, topY - crownLift);

    slices.push({
      t,
      pts: [
        [ct * outerRx, yBottom, -st * outerRz],
        [ct * outerRx, shoulderY, -st * outerRz],
        [ct * midRx, topY, -st * midRz],
        [ct * innerRx, shoulderY, -st * innerRz],
        [ct * innerRx, yBottom, -st * innerRz],
      ],
    });
  }

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const pushQuad = (
    p0: VectorTuple,
    p1: VectorTuple,
    p2: VectorTuple,
    p3: VectorTuple,
    u0: number,
    u1: number,
    v0: number,
    v1: number,
  ): void => {
    const e1x = p1[0] - p0[0];
    const e1y = p1[1] - p0[1];
    const e1z = p1[2] - p0[2];
    const e2x = p2[0] - p0[0];
    const e2y = p2[1] - p0[1];
    const e2z = p2[2] - p0[2];
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    const base = positions.length / 3;
    for (const p of [p0, p1, p2, p3]) {
      positions.push(p[0], p[1], p[2]);
      normals.push(nx, ny, nz);
    }
    uvs.push(u0, v0, u1, v0, u1, v1, u0, v1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };

  // Sweep quads along the arc: as i increases, tangent T = (sliceB - sliceA) goes from +X -> -Z -> -X.
  // For ring edge k -> kNext going outerBot(0)->outerShoulder(1)->topCrown(2)->innerShoulder(3)->innerBot(4)->outerBot(0):
  // (pB_k - pA_k) x (pA_kNext - pA_k) = T x U points strictly OUTWARD on all 5 faces!
  const ringCount = 5;
  for (let i = 0; i < arcSegments; i += 1) {
    const sA = slices[i];
    const sB = slices[i + 1];
    if (!sA || !sB) {
      continue;
    }
    for (let k = 0; k < ringCount; k += 1) {
      const kNext = (k + 1) % ringCount;
      const a0 = sA.pts[k];
      const b0 = sB.pts[k];
      const b1 = sB.pts[kNext];
      const a1 = sA.pts[kNext];
      if (!a0 || !b0 || !b1 || !a1) {
        continue;
      }
      pushQuad(a0, b0, b1, a1, sA.t, sB.t, k / ringCount, (k + 1) / ringCount);
    }
  }

  // Front-right end cap (i = 0, facing +Z): pentagon split into quad + top triangle
  const first = slices[0];
  if (first) {
    const [p0, p1, p2, p3, p4] = first.pts;
    if (p0 && p1 && p2 && p3 && p4) {
      // Lower rectangle (p0 -> p1 -> p3 -> p4) facing +Z
      pushQuad(p0, p1, p3, p4, 0, 1, 0, 0.8);
      // Upper crown triangle (p1 -> p2 -> p3) facing +Z
      const base = positions.length / 3;
      const e1x = p2[0] - p1[0];
      const e1y = p2[1] - p1[1];
      const e1z = p2[2] - p1[2];
      const e2x = p3[0] - p1[0];
      const e2y = p3[1] - p1[1];
      const e2z = p3[2] - p1[2];
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      for (const p of [p1, p2, p3]) {
        positions.push(p[0], p[1], p[2]);
        normals.push(nx, ny, nz);
      }
      uvs.push(0, 0.8, 0.5, 1, 1, 0.8);
      indices.push(base, base + 1, base + 2);
    }
  }

  // Front-left end cap (i = arcSegments, facing +Z): reversed ring winding for +Z outward normal
  const last = slices[arcSegments];
  if (last) {
    const [p0, p1, p2, p3, p4] = last.pts;
    if (p0 && p1 && p2 && p3 && p4) {
      pushQuad(p0, p4, p3, p1, 0, 1, 0, 0.8);
      const base = positions.length / 3;
      const e1x = p3[0] - p1[0];
      const e1y = p3[1] - p1[1];
      const e1z = p3[2] - p1[2];
      const e2x = p2[0] - p1[0];
      const e2y = p2[1] - p1[1];
      const e2z = p2[2] - p1[2];
      let nx = e1y * e2z - e1z * e2y;
      let ny = e1z * e2x - e1x * e2z;
      let nz = e1x * e2y - e1y * e2x;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      for (const p of [p1, p3, p2]) {
        positions.push(p[0], p[1], p[2]);
        normals.push(nx, ny, nz);
      }
      uvs.push(0, 0.8, 1, 0.8, 0.5, 1);
      indices.push(base, base + 1, base + 2);
    }
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint32Array(indices),
  };
}

/**
 * Builds a plush, swept trapezoidal wingback side cheek extending forward from the reclined
 * backrest crown down onto the armrest top with strictly outward CCW normals on all 6 faces.
 */
function buildWingbackCheekMesh(options: {
  readonly sideSign: -1 | 1;
  readonly innerX: number;
  readonly thickness: number;
  readonly zBackTop: number;
  readonly zBackBot: number;
  readonly topY: number;
  readonly bottomY: number;
  readonly topForwardReach: number;
  readonly bottomForwardReach: number;
}): MeshData {
  const {
    sideSign,
    innerX,
    thickness,
    zBackTop,
    zBackBot,
    topY,
    bottomY,
    topForwardReach,
    bottomForwardReach,
  } = options;
  const xIn = sideSign * innerX;
  const xOut = sideSign * (innerX + thickness);
  const x0 = Math.min(xIn, xOut);
  const x1 = Math.max(xIn, xOut);

  const zFrontTop = zBackTop + topForwardReach;
  const zFrontBot = zBackBot + bottomForwardReach;

  const verts: VectorTuple[] = [
    // 0..3: x0 face (-X side)
    [x0, bottomY, zBackBot],
    [x0, bottomY, zFrontBot],
    [x0, topY, zFrontTop],
    [x0, topY, zBackTop],
    // 4..7: x1 face (+X side)
    [x1, bottomY, zBackBot],
    [x1, bottomY, zFrontBot],
    [x1, topY, zFrontTop],
    [x1, topY, zBackTop],
  ];

  // Verified outward CCW quads: (v1 - v0) x (v2 - v0) points strictly outward on all 6 faces!
  const quads: readonly [number, number, number, number][] = [
    [0, 1, 2, 3], // -X face
    [4, 7, 6, 5], // +X face
    [3, 2, 6, 7], // +Y top
    [0, 4, 5, 1], // -Y bottom
    [1, 5, 6, 2], // +Z front
    [0, 3, 7, 4], // -Z back
  ];

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (const [a, b, c, d] of quads) {
    const va = verts[a];
    const vb = verts[b];
    const vc = verts[c];
    const vd = verts[d];
    if (!va || !vb || !vc || !vd) {
      continue;
    }
    const ex1 = vb[0] - va[0];
    const ey1 = vb[1] - va[1];
    const ez1 = vb[2] - va[2];
    const ex2 = vc[0] - va[0];
    const ey2 = vc[1] - va[1];
    const ez2 = vc[2] - va[2];
    let nx = ey1 * ez2 - ez1 * ey2;
    let ny = ez1 * ex2 - ex1 * ez2;
    let nz = ex1 * ey2 - ey1 * ex2;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    const base = positions.length / 3;
    for (const v of [va, vb, vc, vd]) {
      positions.push(v[0], v[1], v[2]);
      normals.push(nx, ny, nz);
    }
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint32Array(indices),
  };
}

export function generateArmchairAsset(
  recipe: AssetRecipe<ArmchairParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<ArmchairParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const lod = recipe.lod;

  const upholSeed = deriveSubSeedInt(recipe.seed, ARMCHAIR_GENERATOR_ID, ARMCHAIR_GENERATOR_VERSION, 'upholstery');
  const frameSeed = deriveSubSeedInt(recipe.seed, ARMCHAIR_GENERATOR_ID, ARMCHAIR_GENERATOR_VERSION, 'frame');
  const accentSeed = deriveSubSeedInt(recipe.seed, ARMCHAIR_GENERATOR_ID, ARMCHAIR_GENERATOR_VERSION, 'accent');

  const rawUpholstery: PartMaterialSpec = {
    preset: params.upholsteryMaterial,
    baseColor: params.upholsteryColor,
    roughness: params.upholsteryMaterial === 'leather-grain' ? Math.min(0.55, params.roughness) : params.roughness,
    metalness: 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: upholSeed,
  };

  const rawFrame: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: params.frameMaterial === 'metal-chrome' ? 0.14 : Math.max(0.28, params.roughness * 0.7),
    metalness:
      params.frameMaterial === 'metal-chrome'
        ? 0.94
        : params.frameMaterial.startsWith('metal-')
          ? 0.82
          : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.8,
    rust: params.frameMaterial.startsWith('metal-') ? params.wearRatio * 0.25 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.frameMaterial === 'metal-chrome' ? 'gloss' : params.finish,
    grainDirection: 'vertical',
    tintSeed: frameSeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: params.accentMaterial,
    baseColor: params.accentColor,
    roughness:
      params.accentMaterial === 'metal-chrome'
        ? 0.14
        : params.accentMaterial === 'fantasy-ornate'
          ? 0.28
          : params.roughness,
    metalness:
      params.accentMaterial === 'metal-chrome'
        ? 0.95
        : params.accentMaterial === 'fantasy-ornate'
          ? 0.88
          : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.6,
    rust: 0.0,
    colorVariation: params.colorVariation * 0.7,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const upholsteryMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-leather',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawUpholstery, {
      defaultBaseColor: ARMCHAIR_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: ARMCHAIR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: ARMCHAIR_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'upholstery'),
    }),
    {
      defaultBaseColor: ARMCHAIR_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: ARMCHAIR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: ARMCHAIR_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'upholstery') : undefined,
    },
  );

  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawFrame, {
      defaultBaseColor: ARMCHAIR_DEFAULT_PARAMETERS.frameColor,
      defaultWear: ARMCHAIR_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: ARMCHAIR_DEFAULT_PARAMETERS.frameColor,
      defaultWear: ARMCHAIR_DEFAULT_PARAMETERS.wearRatio * 0.8,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );

  const accentMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: ARMCHAIR_DEFAULT_PARAMETERS.accentColor,
      defaultWear: ARMCHAIR_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: ARMCHAIR_DEFAULT_PARAMETERS.accentColor,
      defaultWear: ARMCHAIR_DEFAULT_PARAMETERS.wearRatio * 0.6,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const totalW = params.widthMeters;
  const totalD = params.depthMeters;
  const seatH = params.seatHeightMeters;
  const backH = params.backHeightMeters;
  const legH = params.legHeightMeters;
  const reclineRad = degreesToRadians(params.backReclineDegrees);

  const deckH = Math.max(0.06, Math.min(0.11, (seatH - legH) * 0.44));
  const cushionH = Math.max(0.08, seatH - legH - deckH);
  const deckTopY = legH + deckH;

  const upholsteryParts: MeshData[] = [];
  const frameParts: MeshData[] = [];
  const accentParts: MeshData[] = [];

  // 1. Base / Legs Architecture (strictly grounded at Y = 0 and anchored into seat deck at legH)
  const legInsetX = totalW * 0.36;
  const legInsetZ = totalD * 0.34;
  let footExtentX = legInsetX + 0.04;
  let footExtentZ = legInsetZ + 0.04;

  if (params.baseStyle === 'swivel-pedestal') {
    const discR = Math.min(totalW, totalD) * 0.34;
    footExtentX = discR;
    footExtentZ = discR;
    if (designStyle === 'atompunk' && lod < 2) {
      frameParts.push(
        buildPedestalSupportComponent({
          bottomRadiusMeters: discR * 1.05,
          waistRadiusMeters: 0.042,
          topRadiusMeters: discR * 0.56,
          heightMeters: legH + 0.015,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
    } else {
      const pedSegs = lod === 2 ? 8 : Math.max(12, Math.round(resolveCurveSegments(22, lod, style, 10)));
      frameParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: discR },
            { y: 0.014, radius: discR * 0.96 },
            { y: 0.032, radius: discR * 0.58 },
            { y: 0.055, radius: 0.042 },
            { y: legH - 0.015, radius: 0.036 },
            { y: legH + 0.014, radius: discR * 0.48 },
          ],
          radialSegments: pedSegs,
          capBottom: true,
          capTop: true,
        }),
      );
    }
  } else if (params.baseStyle === 'metal-sled') {
    const sledX = totalW * 0.38;
    const frontZ = totalD * 0.36;
    const rearZ = -totalD * 0.36;
    footExtentX = sledX + 0.02;
    footExtentZ = frontZ + 0.02;
    for (const sx of [-1, 1] as const) {
      frameParts.push(
        // Floor runner grounded at Y = 0.011 (radius 0.011 => bottom at Y = 0)
        buildStrutMesh({
          start: [sx * sledX, 0.011, rearZ],
          end: [sx * sledX, 0.011, frontZ],
          widthMeters: 0.022,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
        // Front vertical riser into seat deck
        buildStrutMesh({
          start: [sx * sledX, 0.011, frontZ],
          end: [sx * sledX, legH + 0.015, frontZ - 0.02],
          widthMeters: 0.022,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
        // Rear vertical riser into seat deck
        buildStrutMesh({
          start: [sx * sledX, 0.011, rearZ],
          end: [sx * sledX, legH + 0.015, rearZ + 0.02],
          widthMeters: 0.022,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
    }
    // Under-seat connecting crossbars
    frameParts.push(
      buildStrutMesh({
        start: [-sledX, legH + 0.008, frontZ - 0.02],
        end: [sledX, legH + 0.008, frontZ - 0.02],
        widthMeters: 0.02,
        isRound: true,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [-sledX, legH + 0.008, rearZ + 0.02],
        end: [sledX, legH + 0.008, rearZ + 0.02],
        widthMeters: 0.02,
        isRound: true,
        lod: 2,
        style,
      }),
    );
  } else {
    // 4 legs: tapered-wood or bun-feet
    const splayX = params.baseStyle === 'tapered-wood' ? 0.032 : 0;
    const splayZ = params.baseStyle === 'tapered-wood' ? 0.032 : 0;
    footExtentX = legInsetX + splayX;
    footExtentZ = legInsetZ + splayZ;

    const corners: readonly [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (const [sx, sz] of corners) {
      const topX = sx * legInsetX;
      const topZ = sz * legInsetZ;
      const botX = sx * (legInsetX + splayX);
      const botZ = sz * (legInsetZ + splayZ);

      if (params.baseStyle === 'bun-feet') {
        if (designStyle === 'steampunk' && lod < 2) {
          frameParts.push(
            translateMesh(
              buildTurnedVictorianFootMesh({
                topRadiusMeters: 0.036,
                bottomRadiusMeters: 0.022,
                heightMeters: legH + 0.006,
                lod: 1,
                style,
              }),
              topX,
              0,
              topZ,
            ),
          );
        } else {
          frameParts.push(
            translateMesh(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: 0.022 },
                  { y: legH * 0.25, radius: 0.038 },
                  { y: legH * 0.62, radius: 0.042 },
                  { y: legH * 0.85, radius: 0.032 },
                  { y: legH + 0.008, radius: 0.034 },
                ],
                radialSegments: lod === 2 ? 6 : 12,
                capBottom: true,
                capTop: true,
              }),
              topX,
              0,
              topZ,
            ),
          );
        }
      } else if (designStyle === 'atompunk' && lod < 2) {
        frameParts.push(
          buildTaperedChromeConeFootMesh({
            topPosition: [topX, legH + 0.012, topZ],
            bottomPosition: [botX, 0, botZ],
            topRadiusMeters: 0.024,
            bottomRadiusMeters: 0.011,
            lod: 1,
            style,
          }),
        );
      } else {
        frameParts.push(
          buildTaperedPostMesh({
            bottomCenterX: botX,
            bottomCenterZ: botZ,
            topCenterX: topX,
            topCenterZ: topZ,
            yBottomMeters: 0,
            heightMeters: legH + 0.014,
            bottomWidthMeters: 0.026,
            bottomDepthMeters: 0.026,
            topWidthMeters: 0.042,
            topDepthMeters: 0.042,
            isRound: true,
            lod: lod === 0 ? 1 : lod,
            style,
          }),
        );
      }
    }
  }

  // 2. Seat Deck & Silhouette Body
  const isWoodArms = (params.armchairStyle === 'club' || params.armchairStyle === 'wingback') && params.armStyle === 'wood-frame';
  const armW =
    params.armchairStyle === 'modern-tub'
      ? Math.max(0.085, totalW * 0.12)
      : params.armchairStyle === 'midcentury-shell'
        ? Math.max(0.055, totalW * 0.075)
        : isWoodArms
          ? 0.06
          : Math.max(0.095, Math.min(0.16, totalW * 0.16));

  const innerSeatW = Math.max(0.42, totalW - armW * 2);
  const backThick = Math.max(0.11, Math.min(0.16, totalD * 0.17));
  const seatCushionD = Math.max(0.46, totalD - backThick - 0.03);
  const seatCushionCenterZ = (totalD * 0.5 - seatCushionD * 0.5) - 0.015;
  const backBaseZ = -totalD * 0.5 + backThick * 0.52;

  if (params.armchairStyle === 'modern-tub') {
    const outerRx = totalW * 0.5;
    const outerRz = totalD * 0.5;
    // Solid upholstered oval base deck seated squarely over the base frame
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: totalW * 0.96,
        depthMeters: totalD * 0.94,
        thicknessMeters: deckH,
        shape: 'oval',
        bevelMeters: 0.008,
        lod,
        style,
        yBottomMeters: legH,
      }),
    );

    // Continuous plush horseshoe barrel tub wall resting solidly on the oval deck
    const armTopY = Math.min(backH - 0.1, seatH + 0.22);
    upholsteryParts.push(
      buildCurvedTubWallMesh({
        outerRx,
        outerRz,
        wallThickness: Math.max(0.09, armW),
        yBottom: legH + deckH * 0.35,
        backTopY: backH,
        armTopY,
        arcSegments: lod === 2 ? 10 : lod === 1 ? 18 : 26,
      }),
    );

    // Fitted plush lofted seat cushion sitting cleanly inside the barrel tub
    const effectiveTubWall = Math.max(0.09, armW);
    const tubSeatW = Math.max(0.42, (outerRx - effectiveTubWall) * 2.04);
    const tubSeatD = Math.max(0.44, outerRz * 1.72 - effectiveTubWall);
    upholsteryParts.push(
      translateMesh(
        buildCushionLoftMesh({
          widthMeters: tubSeatW,
          depthMeters: tubSeatD,
          thicknessMeters: cushionH + 0.02,
          crownHeightMeters: 0.028,
          cornerRadiusMeters: Math.min(0.14, tubSeatW * 0.26),
          lod,
          style,
          yBottomMeters: deckTopY - 0.006,
        }),
        0,
        0,
        effectiveTubWall * 0.35,
      ),
    );
  } else if (params.armchairStyle === 'midcentury-shell') {
    // Molded plywood / fiberglass outer lounge shell cradling plush seat & backrest pads!
    const shellThick = 0.022;
    // Lower curved seat shell pan
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: totalW * 0.94,
        depthMeters: totalD * 0.88,
        thicknessMeters: deckH * 0.62,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.08,
        bevelMeters: 0.01,
        lod,
        style,
        yBottomMeters: legH,
      }),
    );
    // Curved rear backrest molded shell panel tilted back at reclineRad
    const backSpanH = backH - deckTopY + 0.06;
    const shellBack = rotateMeshEulerXYZ(
      buildExtrudedPanelMesh({
        widthMeters: totalW * 0.92,
        depthMeters: shellThick * 1.5,
        thicknessMeters: backSpanH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.014,
        bevelMeters: 0.008,
        lod,
        style,
        yBottomMeters: 0,
      }),
      -reclineRad,
      0,
      0,
    );
    frameParts.push(translateMesh(shellBack, 0, deckTopY - 0.03, backBaseZ - 0.02));

    // Left & right sculpted molded shell side cheeks joining seat pan and backrest shell cleanly
    const cheekH = Math.min(0.28, (backH - deckTopY) * 0.56);
    for (const sx of [-1, 1] as const) {
      const cheek = buildExtrudedPanelMesh({
        widthMeters: shellThick * 1.4,
        depthMeters: totalD * 0.72,
        thicknessMeters: cheekH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.01,
        bevelMeters: 0.006,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: deckTopY - 0.01,
      });
      frameParts.push(translateMesh(cheek, sx * (totalW * 0.45), 0, -0.02));
      // Plush padded arm pad atop each shell wing
      upholsteryParts.push(
        translateMesh(
          buildCushionLoftMesh({
            widthMeters: 0.068,
            depthMeters: totalD * 0.52,
            thicknessMeters: 0.042,
            crownHeightMeters: 0.012,
            cornerRadiusMeters: 0.02,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: deckTopY + cheekH - 0.018,
          }),
          sx * (totalW * 0.42),
          0,
          0.02,
        ),
      );
    }

    // Plush inner lofted leather seat cushion
    upholsteryParts.push(
      translateMesh(
        buildCushionLoftMesh({
          widthMeters: totalW * 0.84,
          depthMeters: seatCushionD,
          thicknessMeters: cushionH + 0.025,
          crownHeightMeters: 0.03,
          cornerRadiusMeters: 0.065,
          lod,
          style,
          yBottomMeters: legH + deckH * 0.56,
        }),
        0,
        0,
        seatCushionCenterZ,
      ),
    );

    // Plush inner reclined backrest cushion cradled cleanly inside the molded shell
    const backPadH = Math.max(0.34, backH - seatH + 0.04);
    const backPad = rotateMeshEulerXYZ(
      buildCushionLoftMesh({
        widthMeters: totalW * 0.8,
        depthMeters: backThick * 0.85,
        thicknessMeters: backPadH,
        crownHeightMeters: 0.026,
        cornerRadiusMeters: 0.06,
        lod,
        style,
        yBottomMeters: 0,
      }),
      -reclineRad,
      0,
      0,
    );
    upholsteryParts.push(
      translateMesh(backPad, 0, seatH - 0.025, backBaseZ + shellThick + 0.02),
    );
  } else {
    // Classic Club & Reading Wingback Silhouettes!
    // 2a. Structural seat deck box
    const deckPartsTarget = isWoodArms ? frameParts : upholsteryParts;
    deckPartsTarget.push(
      buildExtrudedPanelMesh({
        widthMeters: isWoodArms ? innerSeatW + 0.06 : totalW,
        depthMeters: totalD * 0.94,
        thicknessMeters: deckH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.024,
        bevelMeters: 0.008,
        lod,
        style,
        yBottomMeters: legH,
      }),
    );

    // 2b. Plush lofted seat cushion
    upholsteryParts.push(
      translateMesh(
        buildCushionLoftMesh({
          widthMeters: innerSeatW + 0.01,
          depthMeters: seatCushionD,
          thicknessMeters: cushionH + 0.012,
          crownHeightMeters: 0.028,
          cornerRadiusMeters: 0.055,
          lod,
          style,
          yBottomMeters: deckTopY - 0.006,
        }),
        0,
        0,
        seatCushionCenterZ + 0.01,
      ),
    );

    // 2c. Reclined backrest body + cushion
    const backSpanH = Math.max(0.36, backH - deckTopY + 0.02);
    const backW = params.armchairStyle === 'wingback' ? innerSeatW + armW * 0.95 : innerSeatW + armW * 1.45;
    const backBody = rotateMeshEulerXYZ(
      buildCushionLoftMesh({
        widthMeters: backW,
        depthMeters: backThick,
        thicknessMeters: backSpanH,
        crownHeightMeters: 0.026,
        cornerRadiusMeters: 0.055,
        lod,
        style,
        yBottomMeters: 0,
      }),
      -reclineRad,
      0,
      0,
    );
    upholsteryParts.push(translateMesh(backBody, 0, deckTopY - 0.015, backBaseZ + 0.015));

    // 2d. Armrests (track, rolled, sloped, or exposed solid wood-frame!)
    const armTopY = Math.min(backH - 0.14, seatH + 0.2);
    const armH = Math.max(0.16, armTopY - deckTopY + 0.02);
    const armCenterX = innerSeatW * 0.5 + armW * 0.5;
    const armDepth = totalD * 0.88;
    const armCenterZ = 0.015;

    for (const sx of [-1, 1] as const) {
      if (isWoodArms) {
        const railX = sx * (innerSeatW * 0.5 + 0.032);
        const frontZ = totalD * 0.36;
        const rearZ = -totalD * 0.34;
        const postBotY = legH + deckH * 0.5;
        const postH = Math.max(0.06, armTopY - 0.02 - postBotY);
        // Horizontal contoured timber armrest cap
        frameParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: 0.058,
              depthMeters: frontZ - rearZ + 0.06,
              thicknessMeters: 0.032,
              shape: 'rounded-rectangle',
              cornerRadiusMeters: 0.016,
              bevelMeters: 0.005,
              lod: lod === 2 ? 2 : 1,
              style,
              yBottomMeters: armTopY - 0.032,
            }),
            railX,
            0,
            (frontZ + rearZ) * 0.5,
          ),
          // Front vertical timber arm post anchored into seat deck
          buildTaperedPostMesh({
            bottomCenterX: railX,
            bottomCenterZ: frontZ - 0.02,
            topCenterX: railX,
            topCenterZ: frontZ - 0.02,
            yBottomMeters: postBotY,
            heightMeters: postH,
            bottomWidthMeters: 0.036,
            bottomDepthMeters: 0.036,
            topWidthMeters: 0.032,
            topDepthMeters: 0.032,
            isRound: false,
            lod: lod === 2 ? 2 : 1,
            style,
          }),
          // Rear vertical timber arm post anchored into seat deck & backrest flank
          buildTaperedPostMesh({
            bottomCenterX: railX,
            bottomCenterZ: rearZ + 0.02,
            topCenterX: railX,
            topCenterZ: rearZ + 0.02,
            yBottomMeters: postBotY,
            heightMeters: postH,
            bottomWidthMeters: 0.036,
            bottomDepthMeters: 0.036,
            topWidthMeters: 0.032,
            topDepthMeters: 0.032,
            isRound: false,
            lod: lod === 2 ? 2 : 1,
            style,
          }),
          // Mid side stretcher rail joining front and rear arm posts
          buildStrutMesh({
            start: [railX, deckTopY + 0.02, rearZ + 0.02],
            end: [railX, deckTopY + 0.02, frontZ - 0.02],
            widthMeters: 0.028,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      } else if (params.armStyle === 'rolled') {
        const rollR = Math.min(0.075, armW * 0.62);
        const bodyH = Math.max(0.1, armH - rollR * 0.85);
        upholsteryParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              widthMeters: armW * 0.86,
              depthMeters: armDepth,
              thicknessMeters: bodyH,
              shape: 'rounded-rectangle',
              cornerRadiusMeters: 0.018,
              bevelMeters: 0.008,
              lod: lod === 2 ? 2 : 1,
              style,
              yBottomMeters: deckTopY - 0.02,
            }),
            sx * armCenterX,
            0,
            armCenterZ,
          ),
          // Cylindrical rolled bolster along top of arm
          translateMesh(
            rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: -armDepth * 0.5, radius: rollR * 0.92 },
                  { y: -armDepth * 0.46, radius: rollR },
                  { y: armDepth * 0.46, radius: rollR },
                  { y: armDepth * 0.5, radius: rollR * 0.92 },
                ],
                radialSegments: lod === 2 ? 6 : 12,
                capBottom: true,
                capTop: true,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
            sx * (armCenterX + 0.012),
            deckTopY + bodyH - 0.015,
            armCenterZ,
          ),
        );
      } else {
        // Track or sloped upholstered arm
        const isSloped = params.armStyle === 'sloped';
        const armMesh = buildExtrudedPanelMesh({
          widthMeters: armW,
          depthMeters: armDepth,
          thicknessMeters: armH,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: isSloped ? 0.026 : 0.016,
          bevelMeters: 0.01,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: deckTopY - 0.02,
        });
        upholsteryParts.push(translateMesh(armMesh, sx * armCenterX, 0, armCenterZ));
      }

      // 2e. Iconic Reading Wingback Side Cheeks locked seamlessly into reclined backrest & arm tops!
      if (params.armchairStyle === 'wingback') {
        const wingTopY = backH - 0.045;
        const wingBotY = armTopY - 0.045;
        const backOriginZ = backBaseZ + 0.015;
        const zBackBot = backOriginZ - Math.sin(reclineRad) * Math.max(0, wingBotY - (deckTopY - 0.015)) - 0.02;
        const zBackTop = backOriginZ - Math.sin(reclineRad) * Math.max(0, wingTopY - (deckTopY - 0.015)) - 0.02;
        upholsteryParts.push(
          buildWingbackCheekMesh({
            sideSign: sx,
            innerX: innerSeatW * 0.5 + 0.004,
            thickness: Math.min(0.088, armW * 0.88),
            zBackTop,
            zBackBot,
            topY: wingTopY,
            bottomY: wingBotY,
            topForwardReach: 0.22,
            bottomForwardReach: 0.3,
          }),
        );
      }
    }
  }

  // 3. Optional Accent Lumbar Pillow resting solidly on the seat cushion against the backrest
  if (params.hasLumbarPillow && lod < 2) {
    const pillowW = Math.min(innerSeatW * 0.78, 0.46);
    const pillowH = 0.22;
    const pillowD = 0.1;
    const pillow = rotateMeshEulerXYZ(
      buildCushionLoftMesh({
        widthMeters: pillowW,
        depthMeters: pillowD,
        thicknessMeters: pillowH,
        crownHeightMeters: 0.022,
        cornerRadiusMeters: 0.04,
        lod: 1,
        style,
        yBottomMeters: 0,
      }),
      -reclineRad * 0.85,
      0,
      0,
    );
    accentParts.push(
      translateMesh(pillow, 0, seatH - 0.008, backBaseZ + backThick * 0.55 + 0.065),
    );
  }

  // 4. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.008, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.011));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: totalW * 0.94,
          spanMeters: totalD * 0.9,
          trimThicknessMeters: trimW,
          trimDepthMeters: Math.max(0.016, trimW * 1.6),
          cornerRadiusMeters: params.armchairStyle === 'modern-tub' ? Math.min(totalW, totalD) * 0.36 : 0.06,
          orientation: 'xz',
          lod: 1,
          style,
        }),
        0,
        legH + deckH * 0.45,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.026,
      slotWidthMeters: 0.007,
      slotDepthMeters: 0.005,
      spacingMeters: 0.012,
      withChromeSurround: false,
      lod: 1,
      style,
    });
    const stripY = legH + deckH * 0.48;
    const stripZ = totalD * 0.47;
    builder.addPart({
      partId: 'atompunk-armchair-pocket',
      parentId: 'armchair-frame',
      label: 'Atompunk Plinth Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-armchair-lenses',
      parentId: 'armchair-frame',
      label: 'Atompunk Plinth Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.05, Math.min(0.095, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.072)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.012,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      const gearX = totalW * 0.5 + 0.006;
      const gearY = deckTopY + 0.06;
      accentParts.push(
        translateMesh(gear, gearX, gearY, -0.04),
        // Axle pin anchoring side gear solidly into the armchair flank
        buildStrutMesh({
          start: [totalW * 0.36, gearY, -0.04],
          end: [gearX + 0.008, gearY, -0.04],
          widthMeters: 0.016,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.022, Math.min(0.036, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.028)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.012,
        includeStem: false,
        lod: 1,
        style,
      });
      const gaugePos: VectorTuple = [totalW * 0.32, legH + deckH * 0.52, totalD * 0.47];
      accentParts.push(translateMesh(gauge.housingMesh, gaugePos[0], gaugePos[1], gaugePos[2]));
      builder.addPart({
        partId: 'steampunk-armchair-gauge-dial',
        parentId: 'armchair-frame',
        label: 'Victorian Plinth Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugePos[0], gaugePos[1], gaugePos[2]),
      });
    }
  }

  builder.addPart({
    partId: 'armchair-frame',
    parentId: null,
    label: 'Armchair Base & Structural Frame',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameParts),
  });

  builder.addPart({
    partId: 'armchair-upholstery',
    parentId: 'armchair-frame',
    label: 'Upholstered Seat, Backrest & Arms',
    materialSlot: 'upholstery',
    material: upholsteryMaterial,
    mesh: mergeMeshes(upholsteryParts),
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'armchair-accent',
      parentId: 'armchair-upholstery',
      label: 'Accent Lumbar Pillow & Trim',
      materialSlot: 'accent',
      material: accentMaterial,
      mesh: mergeMeshes(accentParts),
    });
  }

  // 5. Internal Sockets, Support Surfaces & World Connectors
  builder.addInternalSocket({
    id: 'plinth-front',
    ownerPartId: 'armchair-frame',
    socketType: 'surface',
    position: [0, legH + deckH * 0.5, totalD * 0.47],
    normal: [0, 0, 1],
    compatibleTags: ['light-strip', 'analog-dial', 'perimeter-trim'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank',
    ownerPartId: 'armchair-upholstery',
    socketType: 'socket',
    position: [totalW * 0.5, deckTopY + 0.06, -0.04],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-footExtentX, 0, -footExtentZ],
      [footExtentX, 0, -footExtentZ],
      [footExtentX, 0, footExtentZ],
      [-footExtentX, 0, footExtentZ],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  const seatHalfW = innerSeatW * 0.46;
  const seatHalfD = seatCushionD * 0.44;
  builder.addSupportSurface({
    id: 'seat-top',
    polygon: [
      [-seatHalfW, seatH, seatCushionCenterZ - seatHalfD],
      [seatHalfW, seatH, seatCushionCenterZ - seatHalfD],
      [seatHalfW, seatH, seatCushionCenterZ + seatHalfD],
      [-seatHalfW, seatH, seatCushionCenterZ + seatHalfD],
    ],
    normal: [0, 1, 0],
    elevationMeters: seatH,
  });

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'living-room', 'lounge', 'study'],
  });
  builder.addConnector({
    id: 'seat-mount',
    type: 'surface',
    position: [0, seatH, seatCushionCenterZ],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['seating', 'character-sit'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
