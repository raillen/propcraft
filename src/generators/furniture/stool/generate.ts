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
  STOOL_DEFAULT_PARAMETERS,
  STOOL_GENERATOR_ID,
  STOOL_GENERATOR_VERSION,
  type StoolParameters,
} from '../../../model/families/furniture/stool';
import {
  buildGearComponent,
  buildLightStripComponent,
  buildPedestalSupportComponent,
  buildPerimeterTrimComponent,
  buildValveComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildLegFerruleMesh, buildTurnedKnobMesh } from '../../shared/detail-primitives';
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
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildRevolutionSurfaceMesh,
  buildTubularRingMesh,
} from '../../shared/revolution';
import {
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

/**
 * Builds an ergonomic curved wooden saddle seat with a subtle concave dip across X
 * and gently rounded front/back bullnose edges.
 */
function buildSaddleSeatMesh(
  widthMeters: number,
  depthMeters: number,
  thicknessMeters: number,
  yBottomMeters: number,
  lod: 0 | 1 | 2,
): MeshData {
  const segX = lod === 2 ? 6 : lod === 1 ? 10 : 14;
  const segZ = lod === 2 ? 4 : 6;
  const halfW = widthMeters * 0.5;
  const halfD = depthMeters * 0.5;
  const dipDepth = Math.min(0.018, thicknessMeters * 0.36);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const evalTopY = (nx: number, nz: number): number => {
    const scoopX = (1 - nx * nx) * dipDepth;
    const edgeRollZ = nz * nz * Math.min(0.008, thicknessMeters * 0.18);
    return yBottomMeters + thicknessMeters - scoopX - edgeRollZ;
  };

  const evalBotY = (nx: number): number => {
    const wingLift = nx * nx * dipDepth * 0.45;
    return yBottomMeters + wingLift;
  };

  const ringCols = segX + 1;
  const ringRows = segZ + 1;

  // Top surface vertices (0 .. ringCols*ringRows - 1)
  for (let iz = 0; iz <= segZ; iz += 1) {
    const tz = iz / segZ;
    const nz = tz * 2 - 1;
    const z = nz * halfD;
    for (let ix = 0; ix <= segX; ix += 1) {
      const tx = ix / segX;
      const nx = tx * 2 - 1;
      const x = nx * halfW;
      positions.push(x, evalTopY(nx, nz), z);
      uvs.push(tx, tz);
    }
  }

  // Bottom surface vertices
  const botOffset = ringCols * ringRows;
  for (let iz = 0; iz <= segZ; iz += 1) {
    const tz = iz / segZ;
    const nz = tz * 2 - 1;
    const z = nz * halfD;
    for (let ix = 0; ix <= segX; ix += 1) {
      const tx = ix / segX;
      const nx = tx * 2 - 1;
      const x = nx * halfW;
      positions.push(x, evalBotY(nx), z);
      uvs.push(tx, tz);
    }
  }

  // Top faces (+Y normal)
  for (let iz = 0; iz < segZ; iz += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = iz * ringCols + ix;
      const b = a + 1;
      const c = a + ringCols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  // Bottom faces (-Y normal)
  for (let iz = 0; iz < segZ; iz += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = botOffset + iz * ringCols + ix;
      const b = a + 1;
      const c = a + ringCols;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  // Perimeter stitch walls (front +Z, back -Z, left -X, right +X)
  for (let ix = 0; ix < segX; ix += 1) {
    // Back (-Z, iz = 0)
    const t0 = ix;
    const t1 = ix + 1;
    const b0 = botOffset + ix;
    const b1 = botOffset + ix + 1;
    indices.push(t0, t1, b0, t1, b1, b0);

    // Front (+Z, iz = segZ)
    const ft0 = segZ * ringCols + ix;
    const ft1 = ft0 + 1;
    const fb0 = botOffset + segZ * ringCols + ix;
    const fb1 = fb0 + 1;
    indices.push(ft0, fb0, ft1, ft1, fb0, fb1);
  }

  for (let iz = 0; iz < segZ; iz += 1) {
    // Left (-X, ix = 0)
    const lt0 = iz * ringCols;
    const lt1 = (iz + 1) * ringCols;
    const lb0 = botOffset + lt0;
    const lb1 = botOffset + lt1;
    indices.push(lt0, lb0, lt1, lt1, lb0, lb1);

    // Right (+X, ix = segX)
    const rt0 = iz * ringCols + segX;
    const rt1 = (iz + 1) * ringCols + segX;
    const rb0 = botOffset + rt0;
    const rb1 = botOffset + rt1;
    indices.push(rt0, rt1, rb0, rt1, rb1, rb0);
  }

  const normals = new Array<number>(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] ?? 0;
    const ib = indices[i + 1] ?? 0;
    const ic = indices[i + 2] ?? 0;
    const ax = positions[ia * 3] ?? 0;
    const ay = positions[ia * 3 + 1] ?? 0;
    const az = positions[ia * 3 + 2] ?? 0;
    const bx = positions[ib * 3] ?? 0;
    const by = positions[ib * 3 + 1] ?? 0;
    const bz = positions[ib * 3 + 2] ?? 0;
    const cx = positions[ic * 3] ?? 0;
    const cy = positions[ic * 3 + 1] ?? 0;
    const cz = positions[ic * 3 + 2] ?? 0;
    const ex1 = bx - ax;
    const ey1 = by - ay;
    const ez1 = bz - az;
    const ex2 = cx - ax;
    const ey2 = cy - ay;
    const ez2 = cz - az;
    const nx = ey1 * ez2 - ez1 * ey2;
    const ny = ez1 * ex2 - ex1 * ez2;
    const nz = ex1 * ey2 - ey1 * ex2;
    for (const idx of [ia, ib, ic]) {
      normals[idx * 3] = (normals[idx * 3] ?? 0) + nx;
      normals[idx * 3 + 1] = (normals[idx * 3 + 1] ?? 0) + ny;
      normals[idx * 3 + 2] = (normals[idx * 3 + 2] ?? 0) + nz;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const nx = normals[i] ?? 0;
    const ny = normals[i + 1] ?? 1;
    const nz = normals[i + 2] ?? 0;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i] = nx / len;
    normals[i + 1] = ny / len;
    normals[i + 2] = nz / len;
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint32Array(indices),
  };
}

/**
 * Builds an ergonomic stamped/cast tractor bucket seat with dual thigh dish cavities,
 * central pommel ridge, and raised rear cantle with strictly outward CCW normals.
 */
function buildTractorSeatMesh(
  widthMeters: number,
  depthMeters: number,
  thicknessMeters: number,
  yBottomMeters: number,
  lod: 0 | 1 | 2,
): MeshData {
  const segX = lod === 2 ? 6 : lod === 1 ? 10 : 12;
  const segZ = lod === 2 ? 4 : 6;
  const halfW = widthMeters * 0.5;
  const halfD = depthMeters * 0.5;
  const dishDepth = Math.min(0.022, thicknessMeters * 0.42);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const evalLocalZ = (nx: number, nz: number): number => {
    // Heart/kidney contour pull-in on rear & front notch
    const frontPinch = nz > 0 ? Math.exp(-nx * nx * 6) * 0.08 * halfD : 0;
    const edgeRound = (1 - Math.exp(-(1 - nx * nx) * 3)) * 0.08;
    return nz * halfD * (1 - edgeRound * 0.4) - frontPinch;
  };

  const evalTopY = (nx: number, nz: number): number => {
    const leftDish = Math.exp(-((nx + 0.45) * (nx + 0.45) * 7 + nz * nz * 3.5)) * dishDepth;
    const rightDish = Math.exp(-((nx - 0.45) * (nx - 0.45) * 7 + nz * nz * 3.5)) * dishDepth;
    const rearCantle = nz < -0.3 ? Math.pow((-nz - 0.3) / 0.7, 1.4) * dishDepth * 0.65 : 0;
    const lipBevel = (nx * nx + nz * nz > 0.82) ? 0.004 : 0;
    return yBottomMeters + thicknessMeters - leftDish - rightDish + rearCantle - lipBevel;
  };

  const evalBotY = (nx: number, nz: number): number => {
    const underCurve = (nx * nx + nz * nz * 0.5) * dishDepth * 0.45;
    return yBottomMeters + underCurve;
  };

  const ringCols = segX + 1;
  const ringRows = segZ + 1;

  for (let iz = 0; iz <= segZ; iz += 1) {
    const tz = iz / segZ;
    const nz = tz * 2 - 1;
    for (let ix = 0; ix <= segX; ix += 1) {
      const tx = ix / segX;
      const nx = tx * 2 - 1;
      positions.push(nx * halfW, evalTopY(nx, nz), evalLocalZ(nx, nz));
      uvs.push(tx, tz);
    }
  }

  const botOffset = ringCols * ringRows;
  for (let iz = 0; iz <= segZ; iz += 1) {
    const tz = iz / segZ;
    const nz = tz * 2 - 1;
    for (let ix = 0; ix <= segX; ix += 1) {
      const tx = ix / segX;
      const nx = tx * 2 - 1;
      positions.push(nx * halfW, evalBotY(nx, nz), evalLocalZ(nx, nz));
      uvs.push(tx, tz);
    }
  }

  for (let iz = 0; iz < segZ; iz += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = iz * ringCols + ix;
      const b = a + 1;
      const c = a + ringCols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  for (let iz = 0; iz < segZ; iz += 1) {
    for (let ix = 0; ix < segX; ix += 1) {
      const a = botOffset + iz * ringCols + ix;
      const b = a + 1;
      const c = a + ringCols;
      const d = c + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  for (let ix = 0; ix < segX; ix += 1) {
    const t0 = ix;
    const t1 = ix + 1;
    const b0 = botOffset + ix;
    const b1 = botOffset + ix + 1;
    indices.push(t0, t1, b0, t1, b1, b0);

    const ft0 = segZ * ringCols + ix;
    const ft1 = ft0 + 1;
    const fb0 = botOffset + segZ * ringCols + ix;
    const fb1 = fb0 + 1;
    indices.push(ft0, fb0, ft1, ft1, fb0, fb1);
  }

  for (let iz = 0; iz < segZ; iz += 1) {
    const lt0 = iz * ringCols;
    const lt1 = (iz + 1) * ringCols;
    const lb0 = botOffset + lt0;
    const lb1 = botOffset + lt1;
    indices.push(lt0, lb0, lt1, lt1, lb0, lb1);

    const rt0 = iz * ringCols + segX;
    const rt1 = (iz + 1) * ringCols + segX;
    const rb0 = botOffset + rt0;
    const rb1 = botOffset + rt1;
    indices.push(rt0, rt1, rb0, rt1, rb1, rb0);
  }

  const normals = new Array<number>(positions.length).fill(0);
  for (let i = 0; i < indices.length; i += 3) {
    const ia = indices[i] ?? 0;
    const ib = indices[i + 1] ?? 0;
    const ic = indices[i + 2] ?? 0;
    const ax = positions[ia * 3] ?? 0;
    const ay = positions[ia * 3 + 1] ?? 0;
    const az = positions[ia * 3 + 2] ?? 0;
    const bx = positions[ib * 3] ?? 0;
    const by = positions[ib * 3 + 1] ?? 0;
    const bz = positions[ib * 3 + 2] ?? 0;
    const cx = positions[ic * 3] ?? 0;
    const cy = positions[ic * 3 + 1] ?? 0;
    const cz = positions[ic * 3 + 2] ?? 0;
    const ex1 = bx - ax;
    const ey1 = by - ay;
    const ez1 = bz - az;
    const ex2 = cx - ax;
    const ey2 = cy - ay;
    const ez2 = cz - az;
    const nx = ey1 * ez2 - ez1 * ey2;
    const ny = ez1 * ex2 - ex1 * ez2;
    const nz = ex1 * ey2 - ey1 * ex2;
    for (const idx of [ia, ib, ic]) {
      normals[idx * 3] = (normals[idx * 3] ?? 0) + nx;
      normals[idx * 3 + 1] = (normals[idx * 3 + 1] ?? 0) + ny;
      normals[idx * 3 + 2] = (normals[idx * 3 + 2] ?? 0) + nz;
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const nx = normals[i] ?? 0;
    const ny = normals[i + 1] ?? 1;
    const nz = normals[i + 2] ?? 0;
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i] = nx / len;
    normals[i + 1] = ny / len;
    normals[i + 2] = nz / len;
  }

  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(normals),
    uvs: new Float32Array(uvs),
    indices: new Uint32Array(indices),
  };
}

export function generateStoolAsset(
  recipe: AssetRecipe<StoolParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<StoolParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const lod = recipe.lod;

  const seatSeed = deriveSubSeedInt(recipe.seed, STOOL_GENERATOR_ID, STOOL_GENERATOR_VERSION, 'seat');
  const frameSeed = deriveSubSeedInt(recipe.seed, STOOL_GENERATOR_ID, STOOL_GENERATOR_VERSION, 'frame');
  const hwSeed = deriveSubSeedInt(recipe.seed, STOOL_GENERATOR_ID, STOOL_GENERATOR_VERSION, 'hardware');

  const rawSeat: PartMaterialSpec = {
    preset: params.seatMaterial,
    baseColor: params.seatColor,
    roughness: params.roughness,
    metalness: params.seatMaterial.startsWith('metal-') ? 0.8 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.seatMaterial.startsWith('metal-') ? params.wearRatio * 0.25 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: seatSeed,
  };

  const rawFrame: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: params.frameMaterial === 'metal-chrome' ? 0.14 : params.roughness,
    metalness:
      params.frameMaterial === 'metal-chrome'
        ? 0.94
        : params.frameMaterial.startsWith('metal-')
          ? 0.82
          : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.frameMaterial.startsWith('metal-') ? params.wearRatio * 0.3 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: frameSeed,
  };

  const rawHardware: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness: params.hardwareMaterial === 'metal-chrome' ? 0.14 : Math.max(0.18, params.roughness * 0.72),
    metalness: params.hardwareMaterial === 'metal-chrome' ? 0.95 : 0.86,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.7,
    rust: params.wearRatio * 0.2,
    colorVariation: params.colorVariation * 0.5,
    finish: params.hardwareMaterial === 'metal-chrome' ? 'gloss' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: hwSeed,
  };

  const seatMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-leather',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawSeat, {
      defaultBaseColor: STOOL_DEFAULT_PARAMETERS.seatColor,
      defaultWear: STOOL_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: STOOL_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'seat'),
    }),
    {
      defaultBaseColor: STOOL_DEFAULT_PARAMETERS.seatColor,
      defaultWear: STOOL_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: STOOL_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'seat') : undefined,
    },
  );

  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawFrame, {
      defaultBaseColor: STOOL_DEFAULT_PARAMETERS.frameColor,
      defaultWear: STOOL_DEFAULT_PARAMETERS.wearRatio,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: STOOL_DEFAULT_PARAMETERS.frameColor,
      defaultWear: STOOL_DEFAULT_PARAMETERS.wearRatio,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );

  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardware, {
      defaultBaseColor: STOOL_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: STOOL_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: STOOL_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: STOOL_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const seatH = params.seatHeightMeters;
  const seatD = params.seatDiameterMeters;
  const seatR = seatD * 0.5;
  const seatT = params.seatThicknessMeters;
  const seatBotY = seatH - seatT;
  const radialSegs = lod === 2 ? 6 : Math.max(10, Math.round(resolveCurveSegments(22, lod, style, 10)));

  const seatParts: MeshData[] = [];
  const frameParts: MeshData[] = [];
  const hardwareParts: MeshData[] = [];

  // 1. Seat Geometry
  if (params.seatShape === 'square') {
    seatParts.push(
      buildExtrudedPanelMesh({
        widthMeters: seatD,
        depthMeters: seatD,
        thicknessMeters: seatT,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: Math.min(0.055, seatD * 0.16),
        bevelMeters: Math.min(0.008, seatT * 0.25),
        lod,
        style,
        yBottomMeters: seatBotY,
      }),
    );
  } else if (params.seatShape === 'saddle') {
    seatParts.push(
      buildSaddleSeatMesh(seatD * 1.08, seatD * 0.78, seatT, seatBotY, lod),
    );
  } else if (params.seatShape === 'tractor') {
    seatParts.push(
      buildTractorSeatMesh(seatD * 1.12, seatD * 0.88, seatT, seatBotY, lod),
    );
  } else if (params.seatShape === 'cushioned-drum') {
    const drumBot = seatBotY + Math.min(0.014, seatT * 0.22);
    const drumH = seatH - drumBot;
    seatParts.push(
      buildRevolutionSurfaceMesh({
        profile:
          lod === 2
            ? [
                { y: seatBotY, radius: seatR },
                { y: seatH, radius: seatR * 0.94 },
              ]
            : [
                { y: drumBot, radius: seatR * 0.96 },
                { y: drumBot + drumH * 0.16, radius: seatR },
                { y: drumBot + drumH * 0.76, radius: seatR },
                { y: drumBot + drumH * 0.92, radius: seatR * 0.92 },
                { y: seatH, radius: seatR * 0.68 },
              ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );
    // Metallic chrome/brass lower diner piping collar around the drum base
    if (lod < 2) {
      hardwareParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: seatBotY, radius: seatR * 0.92 },
            { y: seatBotY + 0.004, radius: seatR * 0.98 },
            { y: drumBot + 0.004, radius: seatR * 0.985 },
            { y: drumBot + 0.006, radius: seatR * 0.94 },
          ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
      );
    }
  } else {
    // Classic turned round seat with bullnose rim
    const bevelH = Math.min(0.01, seatT * 0.28);
    seatParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: seatBotY, radius: seatR * 0.94 },
          { y: seatBotY + bevelH, radius: seatR },
          { y: seatH - bevelH, radius: seatR },
          { y: seatH, radius: seatR * 0.93 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );
  }

  // 2. Structural Base Architecture (strictly grounded at Y = 0)
  const splayRad = degreesToRadians(params.legSplayDegrees);
  const footY = Math.max(0.09, Math.min(seatBotY - 0.14, seatBotY * params.footrestHeightRatio));
  const footFrac = footY / Math.max(0.08, seatBotY);
  let footExtent = seatR * 1.1;
  let hubPos: VectorTuple = [0, seatBotY * 0.52, 0];

  if (params.stoolStyle === 'pedestal-swivel') {
    const baseR = Math.max(seatR * 1.04, 0.18);
    const baseH = 0.036;
    const colR = 0.024;
    footExtent = baseR * 0.92;
    hubPos = [0, seatBotY * 0.56, 0];

    if (designStyle === 'atompunk' && lod < 2) {
      frameParts.push(
        buildPedestalSupportComponent({
          bottomRadiusMeters: baseR * 1.04,
          waistRadiusMeters: colR * 1.25,
          topRadiusMeters: seatR * 0.45,
          heightMeters: seatBotY + 0.006,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
    } else {
      // Heavy spun disc base + hydraulic column + under-seat swivel plate
      frameParts.push(
        buildRevolutionSurfaceMesh({
          profile:
            lod === 2
              ? [
                  { y: 0, radius: baseR },
                  { y: baseH, radius: colR * 1.4 },
                  { y: seatBotY + 0.006, radius: colR * 1.2 },
                ]
              : [
                  { y: 0, radius: baseR },
                  { y: baseH * 0.35, radius: baseR * 0.97 },
                  { y: baseH * 0.72, radius: baseR * 0.78 },
                  { y: baseH, radius: colR * 1.85 },
                  { y: baseH + 0.03, radius: colR * 1.15 },
                  { y: seatBotY - 0.02, radius: colR },
                  { y: seatBotY + 0.006, radius: seatR * 0.42 },
                ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
      );
    }

    // Swivel collar ring & pneumatic height adjustment lever under seat
    if (lod < 2) {
      hardwareParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: seatBotY - 0.038, radius: colR * 1.55 },
            { y: seatBotY - 0.012, radius: colR * 1.48 },
          ],
          radialSegments: lod === 0 ? 16 : 10,
          capBottom: true,
          capTop: true,
        }),
      );
      if (lod === 0) {
        // Pneumatic lift paddle lever + rubber floor trim lip at base edge
        const leverEndX = Math.min(seatR * 0.92, 0.16);
        hardwareParts.push(
          buildStrutMesh({
            start: [colR * 1.2, seatBotY - 0.024, 0],
            end: [leverEndX, seatBotY - 0.032, 0],
            widthMeters: 0.008,
            isRound: true,
            lod: 1,
            style,
          }),
          translateMesh(
            buildTurnedKnobMesh({
              radiusMeters: 0.012,
              lengthMeters: 0.026,
              axis: 'x',
              lod: 1,
              style,
            }),
            leverEndX - 0.004,
            seatBotY - 0.032,
            0,
          ),
          buildTubularRingMesh({
            yCenterMeters: 0.005,
            majorRadiusMeters: baseR * 0.985,
            tubeRadiusMeters: 0.005,
            radialSegments: 22,
            tubeSegments: 6,
          }),
        );
      }
    }

    if (params.hasFootrest) {
      const ringR = Math.max(seatR * 0.88, baseR * 0.82);
      if (params.footrestStyle === 'stretchers') {
        hardwareParts.push(
          buildStrutMesh({
            start: [-ringR, footY, 0],
            end: [ringR, footY, 0],
            widthMeters: 0.016,
            isRound: lod < 2,
            lod: lod === 0 ? 1 : 2,
            style,
          }),
          buildStrutMesh({
            start: [0, footY, -ringR],
            end: [0, footY, ringR],
            widthMeters: 0.016,
            isRound: lod < 2,
            lod: lod === 0 ? 1 : 2,
            style,
          }),
        );
      } else {
        const ringYs =
          params.footrestStyle === 'double-ring' ? [footY, footY - 0.034] : [footY];
        for (const ry of ringYs) {
          hardwareParts.push(
            buildTubularRingMesh({
              yCenterMeters: ry,
              majorRadiusMeters: ringR,
              tubeRadiusMeters: 0.0085,
              radialSegments: lod === 2 ? 6 : lod === 1 ? 14 : 24,
              tubeSegments: lod === 2 ? 4 : lod === 1 ? 6 : 8,
            }),
          );
        }
        hardwareParts.push(
          buildStrutMesh({
            start: [-ringR, footY, 0],
            end: [ringR, footY, 0],
            widthMeters: 0.013,
            isRound: lod < 2,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [0, footY, -ringR],
            end: [0, footY, ringR],
            widthMeters: 0.013,
            isRound: lod < 2,
            lod: 2,
            style,
          }),
        );
      }
    }
  } else if (params.stoolStyle === 'drafting-screw') {
    // Classic industrial adjustable workshop screw stool:
    // 4 splayed iron legs rising to central cast hub + circular bracing ring + central threaded spindle!
    const hubY = Math.max(0.24, seatBotY * 0.62);
    const topR = 0.045;
    const splayExtra = Math.tan(splayRad) * hubY;
    const botR = Math.max(seatR * 0.95, topR + splayExtra + 0.12);
    footExtent = botR * 0.92;
    hubPos = [0, hubY, 0];

    // Central cast hub sleeve
    frameParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: hubY - 0.055, radius: 0.028 },
          { y: hubY - 0.03, radius: 0.042 },
          { y: hubY + 0.025, radius: 0.042 },
          { y: hubY + 0.045, radius: 0.03 },
        ],
        radialSegments: lod === 2 ? 6 : 12,
        capBottom: true,
        capTop: true,
      }),
    );

    // Central steel threaded spindle rod rising cleanly from hub into under-seat flange
    const spindleProfile: { y: number; radius: number }[] = [{ y: hubY - 0.08, radius: 0.016 }];
    const threadRibs = lod === 2 ? 2 : 7;
    const spanTop = seatBotY - 0.01;
    const spanStart = hubY + 0.04;
    for (let i = 0; i <= threadRibs; i += 1) {
      const y = spanStart + ((spanTop - spanStart) * i) / threadRibs;
      spindleProfile.push({ y, radius: i % 2 === 0 ? 0.017 : 0.014 });
    }
    spindleProfile.push({ y: seatBotY + 0.005, radius: seatR * 0.36 });
    hardwareParts.push(
      buildRevolutionSurfaceMesh({
        profile: spindleProfile,
        radialSegments: lod === 2 ? 6 : 10,
        capBottom: true,
        capTop: true,
      }),
    );

    // 4 splayed iron legs grounded at Y = 0
    const legTopPts: VectorTuple[] = [];
    const legBotPts: VectorTuple[] = [];
    for (let i = 0; i < 4; i += 1) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const topPt: VectorTuple = [ca * topR, hubY, sa * topR];
      const botPt: VectorTuple = [ca * botR, 0, sa * botR];
      legTopPts.push(topPt);
      legBotPts.push(botPt);
      frameParts.push(
        buildTaperedPostMesh({
          bottomCenterX: botPt[0],
          bottomCenterZ: botPt[2],
          topCenterX: topPt[0],
          topCenterZ: topPt[2],
          yBottomMeters: 0,
          heightMeters: hubY,
          bottomWidthMeters: 0.022,
          bottomDepthMeters: 0.022,
          topWidthMeters: 0.028,
          topDepthMeters: 0.028,
          isRound: true,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      );
      if (lod < 2) {
        hardwareParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.017 },
                { y: 0.012, radius: 0.014 },
              ],
              radialSegments: 8,
              capBottom: true,
              capTop: true,
            }),
            botPt[0],
            0,
            botPt[2],
          ),
        );
      }
    }

    if (params.hasFootrest) {
      const ringY = Math.min(hubY - 0.06, Math.max(0.1, footY));
      const t = ringY / Math.max(0.08, hubY);
      const ringR = botR + (topR - botR) * t;
      if (params.footrestStyle === 'stretchers') {
        for (let i = 0; i < 4; i += 1) {
          const ang0 = (i * Math.PI) / 2 + Math.PI / 4;
          const ang1 = ((i + 1) * Math.PI) / 2 + Math.PI / 4;
          hardwareParts.push(
            buildStrutMesh({
              start: [Math.cos(ang0) * ringR, ringY, Math.sin(ang0) * ringR],
              end: [Math.cos(ang1) * ringR, ringY, Math.sin(ang1) * ringR],
              widthMeters: 0.015,
              isRound: true,
              lod: 2,
              style,
            }),
          );
        }
      } else {
        const ringYs =
          params.footrestStyle === 'double-ring' ? [ringY, Math.max(0.06, ringY - 0.032)] : [ringY];
        for (const ry of ringYs) {
          const rt = ry / Math.max(0.08, hubY);
          const rr = Math.max(0.05, botR + (topR - botR) * rt - 0.006);
          hardwareParts.push(
            buildTubularRingMesh({
              yCenterMeters: ry,
              majorRadiusMeters: rr,
              tubeRadiusMeters: 0.008,
              radialSegments: lod === 2 ? 6 : 12,
              tubeSegments: lod === 2 ? 4 : 5,
            }),
          );
        }
      }
    }
  } else if (params.stoolStyle === 'cantilever-sled') {
    const sledX = seatR * 0.84;
    const frontFloorZ = seatR * 0.78;
    const rearZ = -seatR * 0.86;
    const underSeatFrontZ = seatR * 0.58;
    const underSeatRearZ = -seatR * 0.64;
    const tubeR = 0.012;
    const underSeatY = seatBotY - tubeR;
    footExtent = Math.max(sledX + tubeR, seatR * 0.9);
    hubPos = [0, footY, underSeatRearZ];

    for (const sx of [-1, 1] as const) {
      // Swept tubular C-frame sled runner grounded strictly at Y = tubeR (so Ymin === 0)
      const runnerPath = buildFilletedPolyline({
        points: [
          [sx * sledX, tubeR, frontFloorZ],
          [sx * sledX, tubeR, rearZ],
          [sx * sledX, underSeatY, underSeatRearZ],
          [sx * sledX, underSeatY, underSeatFrontZ],
        ],
        bendRadiusMeters: 0.055,
        segmentsPerBend: lod === 2 ? 2 : 3,
      });
      frameParts.push(
        buildSweepTubeMesh({
          path: runnerPath,
          radiusXMeters: tubeR,
          capEnds: true,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
      );
    }
    // Under-seat mounting frame crossbars & rear floor brace
    frameParts.push(
      buildStrutMesh({
        start: [-sledX, underSeatY, underSeatFrontZ],
        end: [sledX, underSeatY, underSeatFrontZ],
        widthMeters: tubeR * 1.9,
        isRound: true,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [-sledX, underSeatY, underSeatRearZ],
        end: [sledX, underSeatY, underSeatRearZ],
        widthMeters: tubeR * 1.9,
        isRound: true,
        lod: 2,
        style,
      }),
      buildStrutMesh({
        start: [-sledX, tubeR, rearZ],
        end: [sledX, tubeR, rearZ],
        widthMeters: tubeR * 1.8,
        isRound: true,
        lod: 2,
        style,
      }),
    );
    // Integrated front cantilever footrest bar projecting forward from the rear risers
    if (params.hasFootrest) {
      const footFracRear = footY / Math.max(0.08, underSeatY);
      const riserZAtFoot = rearZ + (underSeatRearZ - rearZ) * footFracRear;
      const footFrontZ = seatR * 0.68;
      for (const sx of [-1, 1] as const) {
        hardwareParts.push(
          buildStrutMesh({
            start: [sx * sledX, footY, riserZAtFoot],
            end: [sx * sledX, footY, footFrontZ],
            widthMeters: 0.018,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
      hardwareParts.push(
        buildStrutMesh({
          start: [-sledX, footY, footFrontZ],
          end: [sledX, footY, footFrontZ],
          widthMeters: 0.02,
          isRound: true,
          lod: 2,
          style,
        }),
      );
      if (params.footrestStyle === 'double-ring' && lod < 2) {
        hardwareParts.push(
          buildStrutMesh({
            start: [-sledX, footY - 0.032, footFrontZ - 0.04],
            end: [sledX, footY - 0.032, footFrontZ - 0.04],
            widthMeters: 0.016,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
    }
  } else if (params.stoolStyle === 'three-legs') {
    const topR = seatR * 0.64;
    const splayExtra = Math.tan(splayRad) * seatBotY;
    const botR = Math.min(seatR * 1.45, topR + Math.max(0.035, splayExtra));
    footExtent = botR * 0.92;
    hubPos = [0, footY, 0];

    // Under-seat mounting triangular plate
    frameParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: seatBotY - 0.024, radius: topR * 1.05 },
          { y: seatBotY + 0.004, radius: topR * 1.1 },
        ],
        radialSegments: lod === 2 ? 6 : 12,
        capBottom: true,
        capTop: true,
      }),
    );

    const footPts: VectorTuple[] = [];
    for (let i = 0; i < 3; i += 1) {
      const ang = (i * Math.PI * 2) / 3 - Math.PI / 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const topPt: VectorTuple = [ca * topR, seatBotY - 0.01, sa * topR];
      const botPt: VectorTuple = [ca * botR, 0, sa * botR];
      frameParts.push(
        buildTaperedPostMesh({
          bottomCenterX: botPt[0],
          bottomCenterZ: botPt[2],
          topCenterX: topPt[0],
          topCenterZ: topPt[2],
          yBottomMeters: 0,
          heightMeters: topPt[1],
          bottomWidthMeters: 0.026,
          bottomDepthMeters: 0.026,
          topWidthMeters: 0.036,
          topDepthMeters: 0.036,
          isRound: true,
          lod,
          style,
        }),
      );
      if (lod === 0) {
        hardwareParts.push(
          buildLegFerruleMesh({
            radiusMeters: 0.0145,
            heightMeters: 0.034,
            x: botPt[0],
            z: botPt[2],
            yBottomMeters: 0,
            lod: 1,
            style,
          }),
        );
      }
      const rAtFoot = botR + (topR - botR) * footFrac;
      footPts.push([ca * rAtFoot, footY, sa * rAtFoot]);
    }

    if (params.hasFootrest && footPts.length === 3) {
      for (let i = 0; i < 3; i += 1) {
        const a = footPts[i];
        const b = footPts[(i + 1) % 3];
        if (a && b) {
          hardwareParts.push(
            buildStrutMesh({
              start: a,
              end: b,
              widthMeters: 0.016,
              isRound: true,
              lod: 2,
              style,
            }),
          );
        }
      }
    }
  } else {
    // Classic four-legs stool
    const halfTopX = params.seatShape === 'saddle' ? seatD * 0.36 : seatR * 0.62;
    const halfTopZ = params.seatShape === 'saddle' ? seatD * 0.28 : seatR * 0.62;
    const splayDelta = Math.tan(splayRad) * seatBotY;
    const halfBotX = halfTopX + splayDelta;
    const halfBotZ = halfTopZ + splayDelta;
    footExtent = Math.max(halfBotX, halfBotZ);
    hubPos = [0, footY, 0];

    // Under-seat box apron connecting all 4 leg tops cleanly
    const apronH = Math.min(0.045, seatBotY * 0.14);
    frameParts.push(
      buildExtrudedPanelMesh({
        widthMeters: halfTopX * 2,
        depthMeters: halfTopZ * 2,
        thicknessMeters: apronH,
        shape: 'rectangle',
        bevelMeters: 0.002,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: seatBotY - apronH + 0.004,
      }),
    );

    const corners: readonly [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    const footPts: VectorTuple[] = [];
    for (const [sx, sz] of corners) {
      const topPt: VectorTuple = [sx * halfTopX, seatBotY - 0.006, sz * halfTopZ];
      const botPt: VectorTuple = [sx * halfBotX, 0, sz * halfBotZ];
      const isRoundLeg = params.seatShape !== 'square' && params.seatShape !== 'saddle';
      frameParts.push(
        buildTaperedPostMesh({
          bottomCenterX: botPt[0],
          bottomCenterZ: botPt[2],
          topCenterX: topPt[0],
          topCenterZ: topPt[2],
          yBottomMeters: 0,
          heightMeters: topPt[1],
          bottomWidthMeters: 0.025,
          bottomDepthMeters: 0.025,
          topWidthMeters: 0.035,
          topDepthMeters: 0.035,
          isRound: isRoundLeg,
          lod,
          style,
        }),
      );
      if (lod === 0 && isRoundLeg) {
        hardwareParts.push(
          buildLegFerruleMesh({
            radiusMeters: 0.014,
            heightMeters: 0.032,
            x: botPt[0],
            z: botPt[2],
            yBottomMeters: 0,
            lod: 1,
            style,
          }),
        );
      }
      const fx = sx * (halfBotX + (halfTopX - halfBotX) * footFrac);
      const fz = sz * (halfBotZ + (halfTopZ - halfBotZ) * footFrac);
      footPts.push([fx, footY, fz]);
    }

    if (params.hasFootrest && footPts.length === 4) {
      if (params.footrestStyle === 'ring' || params.footrestStyle === 'double-ring') {
        const ringYs =
          params.footrestStyle === 'double-ring' ? [footY, Math.max(0.06, footY - 0.032)] : [footY];
        for (const ry of ringYs) {
          const rFrac = ry / Math.max(0.08, seatBotY - 0.006);
          const rx = halfBotX + (halfTopX - halfBotX) * rFrac;
          const rz = halfBotZ + (halfTopZ - halfBotZ) * rFrac;
          // Inset ring into the inner half of the splayed legs so the tube never clips outside the leg flanks.
          const ringR = Math.max(0.06, Math.hypot(rx, rz) - 0.0095);
          hardwareParts.push(
            buildTubularRingMesh({
              yCenterMeters: ry,
              majorRadiusMeters: ringR,
              tubeRadiusMeters: 0.008,
              radialSegments: lod === 2 ? 6 : lod === 1 ? 14 : 24,
              tubeSegments: lod === 2 ? 4 : lod === 1 ? 6 : 8,
            }),
          );
        }
      } else {
        for (let i = 0; i < 4; i += 1) {
          const a = footPts[i];
          const b = footPts[(i + 1) % 4];
          if (a && b) {
            hardwareParts.push(
              buildStrutMesh({
                start: a,
                end: b,
                widthMeters: 0.016,
                isRound: params.seatShape === 'round' || params.seatShape === 'cushioned-drum',
                lod: 2,
                style,
              }),
            );
          }
        }
      }
    }
  }

  // 3. Optional Low Lumbar Backrest (bolted solidly to rear under-seat frame!)
  if (params.hasLowBack) {
    const backH = 0.2;
    const backSpanX = seatD * 0.34;
    const rearAnchorZ = -(seatR * 0.72);
    const backTopZ = -(seatR * 0.96);
    const backTopY = seatH + backH;

    for (const sx of [-1, 1] as const) {
      // Lower horizontal bracket under seat
      hardwareParts.push(
        buildStrutMesh({
          start: [sx * backSpanX * 0.72, seatBotY - 0.012, rearAnchorZ * 0.45],
          end: [sx * backSpanX * 0.85, seatBotY - 0.012, backTopZ + 0.015],
          widthMeters: 0.016,
          isRound: lod < 2,
          lod: 2,
          style,
        }),
        // Rear inclined vertical backrest upright rising straight into the lumbar rail
        buildStrutMesh({
          start: [sx * backSpanX * 0.85, seatBotY - 0.012, backTopZ + 0.015],
          end: [sx * backSpanX * 0.88, backTopY - 0.035, backTopZ - 0.018],
          widthMeters: 0.016,
          isRound: lod < 2,
          lod: 2,
          style,
        }),
      );
    }

    // Contoured lumbar panel resting solidly on both uprights
    const lumbarPanel = rotateMeshEulerXYZ(
      buildExtrudedPanelMesh({
        widthMeters: seatD * 0.9,
        depthMeters: 0.026,
        thicknessMeters: 0.095,
        shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
        cornerRadiusMeters: 0.01,
        bevelMeters: lod === 2 ? 0 : 0.004,
        lod: lod === 2 ? 2 : 1,
        style,
        yBottomMeters: -0.0475,
      }),
      degreesToRadians(-10),
      0,
      0,
    );
    seatParts.push(translateMesh(lumbarPanel, 0, backTopY - 0.042, backTopZ - 0.018));
  }

  // 4. V2 Design Style Modular Components (compact lod: 1 for <= 4,000 tris budget)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.008, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.01));
    hardwareParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: seatD * 0.98,
          spanMeters: seatD * 0.98,
          trimThicknessMeters: trimW,
          trimDepthMeters: Math.max(0.014, trimW * 1.5),
          cornerRadiusMeters: params.seatShape === 'square' ? 0.04 : seatD * 0.44,
          orientation: 'xz',
          lod: 1,
          style,
        }),
        0,
        seatBotY + seatT * 0.42,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.018,
      slotWidthMeters: 0.005,
      slotDepthMeters: 0.004,
      spacingMeters: 0.01,
      withChromeSurround: false,
      lod: 1,
      style,
    });
    const stripY = seatBotY + seatT * 0.5;
    const stripZ = seatR + 0.002;
    builder.addPart({
      partId: 'atompunk-stool-pocket',
      parentId: 'stool-seat',
      label: 'Atompunk Seat Indicator Pocket',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: hwSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-stool-lenses',
      parentId: 'stool-seat',
      label: 'Atompunk Seat Indicator Lenses',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: hwSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.032, Math.min(0.058, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.046)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.01,
          teethCount: 8,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      const gearAnchorX = params.stoolStyle === 'pedestal-swivel' || params.stoolStyle === 'drafting-screw'
        ? 0.042
        : seatR * 0.62;
      const gearY = params.stoolStyle === 'drafting-screw' ? hubPos[1] : seatBotY - 0.025;
      hardwareParts.push(
        translateMesh(gear, gearAnchorX, gearY, 0),
        // Solid horizontal brass axle pinning gear into central hub/apron
        buildStrutMesh({
          start: [0, gearY, 0],
          end: [gearAnchorX + 0.008, gearY, 0],
          widthMeters: 0.012,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    const valveEnabled = isComponentInstanceEnabled(recipe, 'steam-valve', true);
    if (valveEnabled) {
      const valveR = Math.max(0.034, Math.min(0.06, readComponentParamNumber(recipe, 'steam-valve', 'radiusMeters', 0.045)));
      const valve = rotateMeshEulerXYZ(
        buildValveComponent({
          radiusMeters: valveR,
          spokeCount: 4,
          lod: 1,
          style,
        }),
        Math.PI * 0.5,
        0,
        0,
      );
      const valveY = params.stoolStyle === 'drafting-screw' ? hubPos[1] : seatBotY - 0.028;
      const valveZ = params.stoolStyle === 'drafting-screw' || params.stoolStyle === 'pedestal-swivel'
        ? 0.056
        : seatR * 0.68;
      hardwareParts.push(
        translateMesh(valve, 0, valveY, valveZ),
        buildStrutMesh({
          start: [0, valveY, 0],
          end: [0, valveY, valveZ + 0.006],
          widthMeters: 0.012,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }
  }

  builder.addPart({
    partId: 'stool-frame',
    parentId: null,
    label: 'Stool Base & Frame',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameParts),
  });

  builder.addPart({
    partId: 'stool-seat',
    parentId: 'stool-frame',
    label: 'Stool Seat',
    materialSlot: 'seat',
    material: seatMaterial,
    mesh: mergeMeshes(seatParts),
  });

  if (hardwareParts.length > 0) {
    builder.addPart({
      partId: 'stool-hardware',
      parentId: 'stool-frame',
      label: 'Footrest, Spindle & Hardware',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareParts),
    });
  }

  // 5. Support Surfaces, Sockets & World Connectors
  builder.addInternalSocket({
    id: 'seat-rim',
    ownerPartId: 'stool-seat',
    socketType: 'surface',
    position: [0, seatBotY + seatT * 0.5, seatR],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'frame-hub',
    ownerPartId: 'stool-frame',
    socketType: 'socket',
    position: hubPos,
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'valve'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-footExtent, 0, -footExtent],
      [footExtent, 0, -footExtent],
      [footExtent, 0, footExtent],
      [-footExtent, 0, footExtent],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  const seatSpan = seatR * 0.85;
  builder.addSupportSurface({
    id: 'seat-top',
    polygon: [
      [-seatSpan, seatH, -seatSpan],
      [seatSpan, seatH, -seatSpan],
      [seatSpan, seatH, seatSpan],
      [-seatSpan, seatH, seatSpan],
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
    compatibleTags: ['floor', 'interior', 'bar', 'kitchen'],
  });
  builder.addConnector({
    id: 'seat-mount',
    type: 'surface',
    position: [0, seatH, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['seating', 'character-sit'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
