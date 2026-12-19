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
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetLod,
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
} from '../../../model/assets/contract';
import {
  MOUSE_DEFAULT_PARAMETERS,
  MOUSE_GENERATOR_ID,
  MOUSE_GENERATOR_VERSION,
  type MouseParameters,
  type MouseStyle,
} from '../../../model/families/electronics/mouse';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildTubeComponent,
} from '../../components';
import { buildBoxPanel } from '../monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildCableGrommetMesh,
  buildDomedButtonMesh,
} from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from '../../shared/revolution';
import {
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createMouseMaterials(recipe: AssetRecipe<MouseParameters>): {
  readonly shell: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly wheel: PartMaterialSpec;
  readonly led: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const shellSeed = deriveSubSeedInt(recipe.seed, MOUSE_GENERATOR_ID, MOUSE_GENERATOR_VERSION, 'shell');
  const accentSeed = deriveSubSeedInt(recipe.seed, MOUSE_GENERATOR_ID, MOUSE_GENERATOR_VERSION, 'accent');
  const wheelSeed = deriveSubSeedInt(recipe.seed, MOUSE_GENERATOR_ID, MOUSE_GENERATOR_VERSION, 'wheel');
  const ledSeed = deriveSubSeedInt(recipe.seed, MOUSE_GENERATOR_ID, MOUSE_GENERATOR_VERSION, 'led');

  const rawShell: PartMaterialSpec = {
    preset: p.shellMaterial,
    baseColor: p.shellColor,
    roughness: p.shellMaterial.startsWith('metal-') ? Math.max(0.2, p.roughness * 0.78) : p.roughness,
    metalness: p.shellMaterial.startsWith('metal-') ? 0.82 : 0.0,
    textureScale: p.textureScale * 1.8,
    wear: p.wearRatio,
    rust: p.shellMaterial.startsWith('metal-') ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: shellSeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'metal-chrome'
        ? 0.14
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? Math.max(0.22, p.roughness * 0.72)
          : Math.min(0.88, p.roughness * 1.25),
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.85
          : 0.0,
    textureScale: p.textureScale * 1.3,
    wear: p.wearRatio * 0.65,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.1 : 0.0,
    colorVariation: p.colorVariation * 0.5,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const rawWheel: PartMaterialSpec = {
    preset: p.wheelMaterial,
    baseColor: p.wheelColor,
    roughness: p.wheelMaterial === 'metal-chrome' ? 0.14 : Math.max(0.22, p.roughness * 0.7),
    metalness:
      p.wheelMaterial === 'metal-chrome'
        ? 0.95
        : p.wheelMaterial.startsWith('metal-') || p.wheelMaterial === 'fantasy-ornate'
          ? 0.88
          : 0.05,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.4,
    rust: 0,
    colorVariation: p.colorVariation * 0.3,
    finish: p.wheelMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: wheelSeed,
  };

  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isLit ? '#2dd4bf' : '#1b2028',
    roughness: 0.2,
    metalness: 0.05,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isLit ? 'phosphor-amber' : 'off',
    emissiveIntensity: p.isLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const shell = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawShell, {
      defaultBaseColor: MOUSE_DEFAULT_PARAMETERS.shellColor,
      defaultWear: MOUSE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: MOUSE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'shell'),
    }),
    {
      defaultBaseColor: MOUSE_DEFAULT_PARAMETERS.shellColor,
      defaultWear: MOUSE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: MOUSE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'shell') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawAccent, {
      defaultBaseColor: MOUSE_DEFAULT_PARAMETERS.accentColor,
      defaultWear: MOUSE_DEFAULT_PARAMETERS.wearRatio * 0.65,
      defaultRoughness: MOUSE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: MOUSE_DEFAULT_PARAMETERS.accentColor,
      defaultWear: MOUSE_DEFAULT_PARAMETERS.wearRatio * 0.65,
      defaultRoughness: MOUSE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const wheel = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawWheel, {
      defaultBaseColor: MOUSE_DEFAULT_PARAMETERS.wheelColor,
      defaultWear: MOUSE_DEFAULT_PARAMETERS.wearRatio * 0.4,
      defaultRoughness: MOUSE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'wheel'),
    }),
    {
      defaultBaseColor: MOUSE_DEFAULT_PARAMETERS.wheelColor,
      defaultWear: MOUSE_DEFAULT_PARAMETERS.wearRatio * 0.4,
      defaultRoughness: MOUSE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'wheel') : undefined,
    },
  );

  const led = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawLed, {
    defaultBaseColor: p.isLit ? '#2dd4bf' : '#1b2028',
    defaultWear: 0,
    defaultRoughness: 0.2,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { shell, accent, wheel, led };
}

function evaluateMouseSurfacePoint(
  mouseStyle: MouseStyle,
  width: number,
  height: number,
  length: number,
  yBottom: number,
  u: number,
  v: number,
  recessHoneycomb: boolean = false,
): { readonly x: number; readonly y: number; readonly z: number } {
  const isErgo = mouseStyle === 'ergonomic';
  const isGaming = mouseStyle === 'gaming-sculpted';
  const isRetro = mouseStyle === 'retro-beige';
  const isVertical = mouseStyle === 'vertical-ergo';

  const halfW = width * 0.5;
  const halfL = length * 0.5;
  const bodyH = Math.max(0.018, height - yBottom);
  const z = -halfL + v * length;

  const clampedV = Math.max(0, Math.min(1, v));
  let wFactor =
    0.16 + 0.84 * Math.pow(Math.max(0, Math.sin(Math.PI * (0.03 + 0.94 * clampedV))), isRetro ? 0.52 : 0.72);
  if (isGaming && clampedV > 0.6) {
    wFactor *= 1 - 0.1 * ((clampedV - 0.6) / 0.4);
  }

  let hFactor = isRetro
    ? 0.34 + 0.66 * Math.sin(Math.PI * (0.04 + 0.92 * clampedV))
    : clampedV < 0.42
      ? 0.12 + 0.88 * Math.pow(Math.max(0, Math.sin((clampedV / 0.42) * Math.PI * 0.5)), 0.78)
      : 0.09 + 0.91 * Math.pow(Math.max(0, Math.cos(((clampedV - 0.42) / 0.58) * Math.PI * 0.5)), 0.85);
  if (isGaming && clampedV > 0.58) {
    hFactor *= 0.88;
  }

  const theta = Math.PI * (1 - u);
  let localX = Math.cos(theta) * halfW * wFactor;
  let localY = yBottom + Math.pow(Math.sin(theta), isRetro ? 0.62 : 0.85) * bodyH * hFactor;

  if (isErgo) {
    const tiltShift = Math.sin(theta) * width * 0.08;
    localX -= tiltShift;
    if (u < 0.25 && v > 0.25 && v < 0.75) {
      localX -= (0.25 - u) * width * 0.32 * Math.sin(((v - 0.25) / 0.5) * Math.PI);
    }
  } else if (isVertical) {
    const ridgeBias = Math.sin(theta) * width * 0.24;
    localX -= ridgeBias;
    localY = yBottom + Math.pow(Math.sin(theta), 0.72) * bodyH * hFactor * (u < 0.45 ? 0.92 : 1.04);
  }

  if (recessHoneycomb && u > 0.22 && u < 0.78 && v > 0.09 && v < 0.46) {
    const uBlend = Math.sin(((u - 0.22) / 0.56) * Math.PI);
    const vBlend = Math.sin(((v - 0.09) / 0.37) * Math.PI);
    localY = Math.max(yBottom + 0.004, localY - 0.0038 * uBlend * vBlend);
  }

  return { x: localX, y: localY, z };
}

/**
 * Multi-station sculpted ergonomic mouse loft hull with flat closed bottom above PTFE skates
 * and clean outward-facing CCW triangulation across all 5 mouse architectures.
 */
function buildMouseLoftHull(
  mouseStyle: MouseStyle,
  width: number,
  height: number,
  length: number,
  yBottom: number,
  lod: AssetLod,
  recessHoneycomb: boolean = false,
): MeshData {
  const b = createMeshBuilder();
  const zSegs = lod === 2 ? 4 : lod === 1 ? 8 : 14;
  const uSegs = lod === 2 ? 4 : lod === 1 ? 8 : 12;
  const halfL = length * 0.5;

  interface SamplePt {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly u: number;
    readonly v: number;
  }

  const grid: SamplePt[][] = [];

  for (let iz = 0; iz <= zSegs; iz += 1) {
    const v = iz / zSegs;
    const row: SamplePt[] = [];
    for (let iu = 0; iu <= uSegs; iu += 1) {
      const u = iu / uSegs;
      const pt = evaluateMouseSurfacePoint(mouseStyle, width, height, length, yBottom, u, v, recessHoneycomb);
      row.push({ x: pt.x, y: pt.y, z: pt.z, u, v });
    }
    grid.push(row);
  }

  // Push upper dome strips (outward normals)
  const vIdGrid: number[][] = [];
  for (let iz = 0; iz <= zSegs; iz += 1) {
    const src = grid[iz];
    if (!src) continue;
    const rowIds: number[] = [];
    for (let iu = 0; iu <= uSegs; iu += 1) {
      const pt = src[iu];
      if (!pt) continue;
      // Approximate smooth outward normal from base center
      const nxRaw = pt.x;
      const nyRaw = Math.max(0.004, pt.y - yBottom);
      const nLen = Math.hypot(nxRaw, nyRaw) || 1;
      rowIds.push(pushVertex(b, pt.x, pt.y, pt.z, nxRaw / nLen, nyRaw / nLen, 0, pt.u, pt.v));
    }
    vIdGrid.push(rowIds);
  }

  for (let iz = 0; iz < zSegs; iz += 1) {
    const r0 = vIdGrid[iz];
    const r1 = vIdGrid[iz + 1];
    if (!r0 || !r1) continue;
    for (let iu = 0; iu < uSegs; iu += 1) {
      const a = r0[iu];
      const c = r1[iu + 1];
      const bPt = r1[iu];
      const d = r0[iu + 1];
      if (a !== undefined && bPt !== undefined && c !== undefined && d !== undefined) {
        pushQuad(b, a, bPt, c, d);
      }
    }
  }

  // Flat underside belly (-Y outward normal)
  const botLeftIds: number[] = [];
  const botRightIds: number[] = [];
  for (let iz = 0; iz <= zSegs; iz += 1) {
    const src = grid[iz];
    const leftPt = src?.[0];
    const rightPt = src?.[uSegs];
    if (!leftPt || !rightPt) continue;
    botLeftIds.push(pushVertex(b, leftPt.x, yBottom, leftPt.z, 0, -1, 0, 0, leftPt.v));
    botRightIds.push(pushVertex(b, rightPt.x, yBottom, rightPt.z, 0, -1, 0, 1, rightPt.v));
  }
  for (let iz = 0; iz < zSegs; iz += 1) {
    const a = botLeftIds[iz];
    const bPt = botRightIds[iz];
    const c = botRightIds[iz + 1];
    const d = botLeftIds[iz + 1];
    if (a !== undefined && bPt !== undefined && c !== undefined && d !== undefined) {
      // (+X) x (+Z) = -Y
      pushQuad(b, a, bPt, c, d);
    }
  }

  // Rear (-Z) and Front (+Z) closed caps
  const rearRow = grid[0];
  if (rearRow) {
    const mid = rearRow[Math.floor(uSegs / 2)];
    const rcx = mid?.x ?? 0;
    const rcy = yBottom + (mid ? (mid.y - yBottom) * 0.45 : 0.004);
    const rearCenter = pushVertex(b, rcx, rcy, -halfL, 0, 0, -1, 0.5, 0.5);
    const ring = rearRow.map((pt) => pushVertex(b, pt.x, pt.y, pt.z, 0, 0, -1, pt.u, 0.5));
    for (let iu = 0; iu < uSegs; iu += 1) {
      const p0 = ring[iu];
      const p1 = ring[iu + 1];
      if (p0 !== undefined && p1 !== undefined) {
        pushTriangle(b, rearCenter, p0, p1);
      }
    }
    const pLast = ring[uSegs];
    const pFirst = ring[0];
    if (pLast !== undefined && pFirst !== undefined) {
      pushTriangle(b, rearCenter, pLast, pFirst);
    }
  }

  const frontRow = grid[zSegs];
  if (frontRow) {
    const mid = frontRow[Math.floor(uSegs / 2)];
    const fcx = mid?.x ?? 0;
    const fcy = yBottom + (mid ? (mid.y - yBottom) * 0.45 : 0.004);
    const frontCenter = pushVertex(b, fcx, fcy, halfL, 0, 0, 1, 0.5, 0.5);
    const ring = frontRow.map((pt) => pushVertex(b, pt.x, pt.y, pt.z, 0, 0, 1, pt.u, 0.5));
    for (let iu = 0; iu < uSegs; iu += 1) {
      const p0 = ring[iu];
      const p1 = ring[iu + 1];
      if (p0 !== undefined && p1 !== undefined) {
        pushTriangle(b, frontCenter, p1, p0);
      }
    }
    const pLast = ring[uSegs];
    const pFirst = ring[0];
    if (pLast !== undefined && pFirst !== undefined) {
      pushTriangle(b, frontCenter, pFirst, pLast);
    }
  }

  return finalizeMesh(b);
}

export function generateMouseAsset(recipe: AssetRecipe<MouseParameters>): AssetResult<MouseParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const mouseStyle = params.mouseStyle;
  const isRetro = mouseStyle === 'retro-beige';
  const isVertical = mouseStyle === 'vertical-ergo';
  const isGaming = mouseStyle === 'gaming-sculpted';
  const isAmbi = mouseStyle === 'ambidextrous';

  const width = params.widthMeters;
  const height = params.heightMeters;
  const length = params.lengthMeters;
  const hw = width * 0.5;
  const hl = length * 0.5;
  const skateH = 0.002;

  const shellParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const wheelParts: MeshData[] = [];
  const ledParts: MeshData[] = [];
  const builder = createAssemblyBuilder();

  const materials = createMouseMaterials(recipe);
  const accentSeed = deriveSubSeedInt(recipe.seed, MOUSE_GENERATOR_ID, MOUSE_GENERATOR_VERSION, 'accent');

  const useHoneycomb = params.hasHoneycombShell && !isRetro && lod < 2;
  const useDock = params.hasChargingDock && params.connectionMode === 'wireless' && !isRetro;

  // 1. Grounded PTFE Skates / Glides at Y = 0
  accentParts.push(
    buildBoxPanel(width * 0.54, skateH, 0.012, 0, skateH * 0.5, hl * 0.58, 0, 2, 'retro-ps1'),
    buildBoxPanel(width * 0.62, skateH, 0.014, 0, skateH * 0.5, -hl * 0.55, 0, 2, 'retro-ps1'),
  );
  if (lod === 0) {
    accentParts.push(
      translateMesh(
        buildTubularRingMesh({
          yCenterMeters: 0,
          majorRadiusMeters: Math.min(0.009, hw * 0.28),
          tubeRadiusMeters: 0.001,
          radialSegments: 10,
          tubeSegments: 4,
        }),
        0,
        skateH * 0.5,
        hl * 0.06,
      ),
    );
    if (style !== 'retro-ps1') {
      wheelParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildDomedButtonMesh({
              radiusMeters: Math.min(0.0042, hw * 0.14),
              thicknessMeters: 0.0014,
              axis: 'y',
              lod: 2,
              style,
            }),
            Math.PI,
            0,
            0,
          ),
          0,
          skateH * 0.9,
          hl * 0.06,
        ),
      );
    }
  }

  // 2. Sculpted Loft Main Hull (+ optional ultralight dorsal honeycomb exoskeleton cage)
  shellParts.push(buildMouseLoftHull(mouseStyle, width, height, length, skateH, lod, useHoneycomb));

  if (useHoneycomb) {
    const bayMinU = 0.25;
    const bayMaxU = 0.75;
    const ribVStations = lod === 0 ? [0.15, 0.24, 0.33, 0.41] : [0.19, 0.36];
    const uSubSamples = lod === 0 ? [0.25, 0.375, 0.5, 0.625, 0.75] : [0.25, 0.5, 0.75];
    for (const rv of ribVStations) {
      for (let i = 0; i < uSubSamples.length - 1; i += 1) {
        const ua = uSubSamples[i];
        const ub = uSubSamples[i + 1];
        if (ua === undefined || ub === undefined) continue;
        const pA = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, ua, rv, false);
        const pB = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, ub, rv, false);
        const segLen = Math.hypot(pB.x - pA.x, pB.y - pA.y);
        const roll = Math.atan2(pB.y - pA.y, pB.x - pA.x);
        shellParts.push(
          translateMesh(
            rotateMeshEulerXYZ(buildBoxPanel(segLen + 0.001, 0.002, 0.0024, 0, 0, 0, 0, 2, 'retro-ps1'), 0, 0, roll),
            (pA.x + pB.x) * 0.5,
            (pA.y + pB.y) * 0.5 - 0.0005,
            (pA.z + pB.z) * 0.5,
          ),
        );
      }
    }
    const ribUStations = lod === 0 ? [0.34, 0.5, 0.66] : [0.5];
    const vSubSamples = lod === 0 ? [0.10, 0.19, 0.28, 0.37, 0.45] : [0.11, 0.28, 0.45];
    for (const ru of ribUStations) {
      for (let i = 0; i < vSubSamples.length - 1; i += 1) {
        const va = vSubSamples[i];
        const vb = vSubSamples[i + 1];
        if (va === undefined || vb === undefined) continue;
        const pA = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, ru, va, false);
        const pB = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, ru, vb, false);
        const segLen = Math.hypot(pB.z - pA.z, pB.y - pA.y);
        const segPitch = -Math.atan2(pB.y - pA.y, Math.max(0.001, pB.z - pA.z));
        shellParts.push(
          translateMesh(
            rotateMeshEulerXYZ(buildBoxPanel(0.0024, 0.002, segLen + 0.001, 0, 0, 0, 0, 2, 'retro-ps1'), segPitch, 0, 0),
            (pA.x + pB.x) * 0.5,
            (pA.y + pB.y) * 0.5 - 0.0005,
            (pA.z + pB.z) * 0.5,
          ),
        );
      }
    }
    const coreSurf = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.5, 0.28, true);
    accentParts.push(
      buildBoxPanel(
        (bayMaxU - bayMinU) * width * 0.55,
        0.002,
        length * 0.22,
        coreSurf.x,
        coreSurf.y - 0.0004,
        coreSurf.z,
        0,
        2,
        'retro-ps1',
      ),
    );
  }

  // Shared surface sample points along dorsal / click channel
  const wheelU = isVertical ? 0.68 : 0.5;
  const wheelV = 0.72;
  const wheelSurf = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, wheelU, wheelV);
  const grooveRear = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, wheelU, 0.58);
  const grooveFront = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, wheelU, 0.88);
  const slopePitch = -Math.atan2(grooveFront.y - grooveRear.y, Math.max(0.004, grooveFront.z - grooveRear.z));
  const palmCrown = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.5, 0.4, useHoneycomb);

  // 3. Split Button Seam / Trigger Paddles & Grips
  if (lod < 2) {
    if (isRetro) {
      // Classic 3-button horizontal key caps nested onto front dorsal slope
      const btnW = (width * 0.74 - 0.006) / 3;
      for (let bIdx = -1; bIdx <= 1; bIdx += 1) {
        const capSurf = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.5 + bIdx * 0.16, 0.72);
        const capMesh = rotateMeshEulerXYZ(
          buildBoxPanel(btnW, 0.0035, length * 0.24, 0, 0, 0, 0, 2, 'retro-ps1'),
          slopePitch,
          0,
          0,
        );
        shellParts.push(translateMesh(capMesh, bIdx * (btnW + 0.0025), capSurf.y - 0.0005, capSurf.z));
      }
    } else if (!isAmbi) {
      // Sculpted recessed center divider groove tangent to the real hull contour
      const grooveLen = Math.hypot(grooveFront.z - grooveRear.z, grooveFront.y - grooveRear.y);
      const grooveMidX = (grooveRear.x + grooveFront.x) * 0.5;
      const grooveMidY = (grooveRear.y + grooveFront.y) * 0.5 - (isVertical ? 0.001 : 0.0008);
      const grooveMidZ = (grooveRear.z + grooveFront.z) * 0.5;
      const seamMesh = rotateMeshEulerXYZ(
        buildBoxPanel(0.0032, 0.0028, grooveLen, 0, 0, 0, 0, 2, 'retro-ps1'),
        slopePitch,
        0,
        isVertical ? -0.45 : 0,
      );
      accentParts.push(translateMesh(seamMesh, grooveMidX, grooveMidY, grooveMidZ));

      if (isGaming) {
        // Dual tucked low-flank rubberized side grip inlays flush on the waist contour
        const gripULeft = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.05, 0.46);
        const gripURight = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.95, 0.46);
        accentParts.push(
          buildBoxPanel(0.004, 0.006, length * 0.24, gripULeft.x + 0.001, skateH + 0.006, gripULeft.z, 0, 2, 'retro-ps1'),
          buildBoxPanel(0.004, 0.006, length * 0.24, gripURight.x - 0.001, skateH + 0.006, gripURight.z, 0, 2, 'retro-ps1'),
        );
      }
    }
  }

  // 4. Scroll Wheel (embedded inside dorsal trigger slot + flush DPI switch behind it)
  if (params.hasScrollWheel) {
    const wheelR = isVertical ? 0.0085 : 0.0092;
    const wheelW = 0.0058;
    const wheelX = isVertical ? wheelSurf.x - 0.002 : wheelSurf.x;
    const wheelY = wheelSurf.y - wheelR * 0.36;
    const wheelZ = wheelSurf.z;

    const tireMesh = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -wheelW * 0.5, radius: wheelR * 0.92 },
          { y: -wheelW * 0.35, radius: wheelR },
          { y: wheelW * 0.35, radius: wheelR },
          { y: wheelW * 0.5, radius: wheelR * 0.92 },
        ],
        radialSegments: lod === 2 ? 6 : lod === 1 ? 10 : 14,
        capBottom: true,
        capTop: true,
      }),
      0,
      0,
      Math.PI * 0.5,
    );
    wheelParts.push(
      translateMesh(
        isVertical ? rotateMeshEulerXYZ(tireMesh, 0, 0, -0.52) : tireMesh,
        wheelX,
        wheelY,
        wheelZ,
      ),
    );
    if (lod === 0) {
      const notchCount = 6;
      for (let k = 0; k < notchCount; k += 1) {
        const ang = (k / notchCount) * Math.PI * 2;
        const rib = rotateMeshEulerXYZ(
          buildBoxPanel(wheelW * 0.78, 0.0014, 0.0018, 0, Math.cos(ang) * wheelR, Math.sin(ang) * wheelR, 0, 2, 'retro-ps1'),
          ang,
          0,
          0,
        );
        wheelParts.push(translateMesh(isVertical ? rotateMeshEulerXYZ(rib, 0, 0, -0.52) : rib, wheelX, wheelY, wheelZ));
      }
    }

    if (lod < 2) {
      const dpiSurf = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, wheelU, 0.58);
      const dpiMesh = rotateMeshEulerXYZ(
        buildBoxPanel(0.004, 0.0024, 0.0065, 0, 0, 0, 0, 2, 'retro-ps1'),
        slopePitch * 0.75,
        0,
        isVertical ? -0.45 : 0,
      );
      accentParts.push(translateMesh(dpiMesh, dpiSurf.x, dpiSurf.y + 0.0005, dpiSurf.z));
    }
  }

  // 5. Optional Side Thumb Buttons (nested directly onto left waist contour)
  if (params.hasSideButtons && !isRetro && lod < 2) {
    const flankFront = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.14, 0.58);
    const flankRear = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.14, 0.44);
    for (const pt of [flankFront, flankRear] as const) {
      accentParts.push(
        buildBoxPanel(0.004, 0.0048, 0.011, pt.x + 0.0008, pt.y - 0.001, pt.z, 0, 2, 'retro-ps1'),
      );
    }
  }

  // 6. Optional DPI / Heel Underglow Lighting
  if (params.isLit && !isRetro && lod < 2) {
    if (isGaming) {
      ledParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildTubularRingMesh({
              yCenterMeters: 0,
              majorRadiusMeters: hw * 0.58,
              tubeRadiusMeters: 0.0018,
              radialSegments: 12,
              tubeSegments: 5,
            }),
            0.14,
            0,
            0,
          ),
          0,
          skateH + 0.0045,
          -hl * 0.54,
        ),
      );
    } else {
      ledParts.push(
        buildBoxPanel(0.0038, 0.0012, 0.0055, palmCrown.x, palmCrown.y - 0.0002, palmCrown.z, 0, 2, 'retro-ps1'),
      );
    }
  }

  // 7. Connection Mode: Wired Braided Cord or Wireless Front USB Port
  if (params.connectionMode === 'wired') {
    const bootZ = hl - 0.002;
    const bootY = skateH + 0.0042;
    accentParts.push(
      lod < 2 && style !== 'retro-ps1'
        ? translateMesh(
            rotateMeshEulerXYZ(
              buildCableGrommetMesh({
                outerRadiusMeters: 0.0048,
                thicknessMeters: 0.012,
                lod: 2,
                style,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
            0,
            bootY,
            bootZ - 0.002,
          )
        : buildBoxPanel(0.008, 0.007, 0.012, 0, bootY, bootZ + 0.003, 0, 2, 'retro-ps1'),
    );
    if (lod === 2) {
      accentParts.push(
        buildBoxPanel(0.004, 0.004, 0.06, 0, 0.003, bootZ + 0.036, 0, 2, 'retro-ps1'),
      );
    } else {
      const cordPath = buildFilletedPolyline({
        points: [
          [0, bootY, bootZ + 0.006],
          [0, 0.0035, bootZ + 0.026],
          [0.014, 0.0035, bootZ + 0.054],
          [-0.01, 0.0035, bootZ + 0.088],
        ],
        bendRadiusMeters: 0.009,
        segmentsPerBend: lod === 0 ? 3 : 1,
      });
      accentParts.push(
        buildSweepTubeMesh({
          path: cordPath,
          radiusXMeters: 0.0022,
          crossSection: 'round',
          capEnds: true,
          lod: lod === 0 ? 1 : 2,
          style,
        }),
      );
    }
  } else if (lod < 2) {
    accentParts.push(
      buildBoxPanel(0.009, 0.0024, 0.0025, 0, skateH + 0.0018, hl - 0.0018, 0, 2, 'retro-ps1'),
    );
  }

  // Shared dock transform (used for both mouse body parts and V2 mouse-mounted parts)
  const dockPitch = -0.24; // nose up toward +Z
  const dockLiftY = 0.0135 + hl * Math.sin(-dockPitch) * 0.44;
  const dockShiftZ = -0.004;
  const mountMouse = (m: MeshData): MeshData =>
    useDock ? translateMesh(rotateMeshEulerXYZ(m, dockPitch, 0, 0), 0, dockLiftY, dockShiftZ) : m;

  // 8. V2 Design Style Components (Atompunk & Steampunk) seated flush onto palmCrown
  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.005,
      slotWidthMeters: 0.0025,
      slotDepthMeters: 0.002,
      spacingMeters: 0.003,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const sy = palmCrown.y + 0.0005;
    const sz = palmCrown.z;
    builder.addPart({
      partId: 'atompunk-mouse-pocket',
      parentId: 'mouse-shell',
      label: 'Atompunk Mouse Telemetry Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: mountMouse(translateMesh(cluster.darkPocketMesh, palmCrown.x, sy, sz)),
    });
    builder.addPart({
      partId: 'atompunk-mouse-lenses',
      parentId: 'mouse-shell',
      label: 'Atompunk Mouse Amber Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: mountMouse(translateMesh(cluster.glowLensMesh, palmCrown.x, sy, sz)),
    });
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const rightFlank = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.94, 0.44);
      const gearR = Math.max(0.008, Math.min(0.011, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.025) * 0.4));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.003,
          teethCount: 8,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, rightFlank.x + 0.001, rightFlank.y + 0.004, rightFlank.z));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.007, Math.min(0.0095, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018) * 0.48));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.004,
        includeStem: false,
        lod: 1,
        style,
      });
      const gy = palmCrown.y + 0.0005;
      const gz = palmCrown.z;
      accentParts.push(translateMesh(rotateMeshEulerXYZ(gauge.housingMesh, -Math.PI * 0.5, 0, 0), palmCrown.x, gy, gz));
      builder.addPart({
        partId: 'steampunk-mouse-gauge-dial',
        parentId: 'mouse-shell',
        label: 'Victorian Optical Pressure Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: mountMouse(translateMesh(rotateMeshEulerXYZ(gauge.dialMesh, -Math.PI * 0.5, 0, 0), palmCrown.x, gy, gz)),
      });
    }

    const tubeEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (tubeEnabled && lod === 0) {
      const p0 = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.08, 0.28);
      const p1 = evaluateMouseSurfacePoint(mouseStyle, width, height, length, skateH, 0.08, 0.62);
      const pipeR = Math.max(0.002, Math.min(0.0028, readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.006) * 0.4));
      accentParts.push(
        buildTubeComponent({
          points: [
            [p0.x + 0.003, skateH + 0.008, p0.z],
            [p0.x - 0.002, skateH + 0.011, p0.z + 0.008],
            [p1.x - 0.002, skateH + 0.011, p1.z - 0.008],
            [p1.x + 0.003, skateH + 0.008, p1.z],
          ],
          pipeRadiusMeters: pipeR,
          addEndCollars: false,
          lod: 2,
          style,
        }),
      );
    }
  }

  // 9. Optional Angled Magnetic Wireless Charging Dock (lifts & tilts mouse at ~14 deg on grounded dock cradle)
  if (useDock) {
    for (let i = 0; i < shellParts.length; i += 1) {
      const m = shellParts[i];
      if (m) shellParts[i] = mountMouse(m);
    }
    for (let i = 0; i < accentParts.length; i += 1) {
      const m = accentParts[i];
      if (m) accentParts[i] = mountMouse(m);
    }
    for (let i = 0; i < wheelParts.length; i += 1) {
      const m = wheelParts[i];
      if (m) wheelParts[i] = mountMouse(m);
    }
    for (let i = 0; i < ledParts.length; i += 1) {
      const m = ledParts[i];
      if (m) ledParts[i] = mountMouse(m);
    }

    const dockW = Math.max(0.068, width * 0.96);
    const dockD = Math.max(0.072, length * 0.62);
    const dockH = 0.01;
    const dockX = 0;
    const dockZ = dockShiftZ - hl * 0.14;
    const cradlePitch = dockPitch * 0.8;
    const cradleDrop = dockH * 0.5 * Math.cos(cradlePitch) + dockD * 0.5 * Math.sin(Math.abs(cradlePitch));
    accentParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildBoxPanel(dockW, dockH, dockD, 0, 0, 0, 0, 2, style),
          cradlePitch,
          0,
          0,
        ),
        dockX,
        0.001 + cradleDrop,
        dockZ,
      ),
      buildBoxPanel(dockW * 0.94, 0.005, dockD * 0.88, dockX, 0.0025, dockZ, 0, 2, style),
    );
    if (lod < 2) {
      // Gold/metal pogo contact pins + dock underglow bar
      if (lod === 0 && style !== 'retro-ps1') {
        for (const px of [-0.006, 0.006] as const) {
          wheelParts.push(
            translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.0018,
                thicknessMeters: 0.0038,
                axis: 'y',
                lod: 2,
                style,
              }),
              px,
              0.001 + cradleDrop + dockH * 0.32,
              dockZ - dockD * 0.18,
            ),
          );
        }
      } else {
        wheelParts.push(
          buildBoxPanel(0.003, 0.004, 0.003, -0.006, 0.001 + cradleDrop + dockH * 0.5, dockZ - dockD * 0.18, 0, 2, 'retro-ps1'),
          buildBoxPanel(0.003, 0.004, 0.003, 0.006, 0.001 + cradleDrop + dockH * 0.5, dockZ - dockD * 0.18, 0, 2, 'retro-ps1'),
        );
      }
      if (params.isLit) {
        ledParts.push(
          buildBoxPanel(dockW * 0.72, 0.0025, 0.003, dockX, 0.0035, dockZ + dockD * 0.44, 0, 2, 'retro-ps1'),
        );
      }
    }
  }

  builder.addPart({
    partId: 'mouse-shell',
    parentId: null,
    label: 'Ergonomic Mouse Shell',
    materialSlot: 'shell',
    material: materials.shell,
    mesh: mergeMeshes(shellParts),
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'mouse-skates-and-trim',
      parentId: 'mouse-shell',
      label: 'PTFE Skates, Buttons & Cable',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (wheelParts.length > 0) {
    builder.addPart({
      partId: 'mouse-scroll-wheel',
      parentId: 'mouse-shell',
      label: 'Knurled Scroll Wheel',
      materialSlot: 'wheel',
      material: materials.wheel,
      mesh: mergeMeshes(wheelParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'mouse-lighting',
      parentId: 'mouse-shell',
      label: 'DPI & Accent LEDs',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'mouse-shell',
    socketType: 'surface',
    position: [0, skateH + (height - skateH), -hl * 0.2],
    normal: [0, 1, 0],
    compatibleTags: ['light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'mouse-shell',
    socketType: 'socket',
    position: [hw, skateH + (height - skateH) * 0.45, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'tube'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-hw, 0, -hl],
      [hw, 0, -hl],
      [hw, 0, hl],
      [-hw, 0, hl],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['desk', 'mousepad', 'tabletop'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
