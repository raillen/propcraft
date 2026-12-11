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
import { buildExtrudedPanelMesh } from './panel';
import { buildRevolutionSurfaceMesh } from './revolution';

export type RetroFuturistMaterialRole =
  | 'cream-shell'
  | 'orange-accent'
  | 'orange-fabric'
  | 'chrome-trim'
  | 'aqua-glass'
  | 'amber-glow'
  | 'dark-recess'
  | 'cosmos-screen';

export function createRetroFuturistMaterial(
  role: RetroFuturistMaterialRole,
  template?: Partial<PartMaterialSpec>,
): PartMaterialSpec {
  const baseCommon = {
    grainDirection: template?.grainDirection ?? ('vertical' as const),
    tintSeed: template?.tintSeed ?? 17,
  };

  switch (role) {
    case 'cream-shell':
      return {
        ...baseCommon,
        preset: 'plastic-molded',
        baseColor: '#e6dac4',
        roughness: 0.24,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.03,
        finish: 'satin',
        clearcoat: 0.28,
        clearcoatRoughness: 0.24,
        bumpScaleFactor: 0.14,
        envMapIntensity: 1.05,
      };
    case 'orange-accent':
      return {
        ...baseCommon,
        preset: 'plastic-molded',
        baseColor: '#ca4b16',
        roughness: 0.28,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.04,
        finish: 'satin',
        clearcoat: 0.28,
        clearcoatRoughness: 0.24,
        bumpScaleFactor: 0.14,
        envMapIntensity: 1.05,
      };
    case 'orange-fabric':
      return {
        ...baseCommon,
        preset: 'fabric-woven',
        baseColor: '#c94d1c',
        roughness: 0.86,
        metalness: 0.0,
        textureScale: 2.2,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.07,
        finish: 'matte',
        bumpScaleFactor: 0.55,
      };
    case 'chrome-trim':
      return {
        ...baseCommon,
        preset: 'metal-chrome',
        baseColor: '#ccd3da',
        roughness: 0.16,
        metalness: 0.94,
        textureScale: 1.2,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'gloss',
        bumpScaleFactor: 0.14,
        envMapIntensity: 1.2,
      };
    case 'aqua-glass':
      return {
        ...baseCommon,
        preset: 'glass-clear',
        baseColor: '#88c2bd',
        roughness: 0.08,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'gloss',
        opacity: 0.54,
        clearcoat: 0.35,
        clearcoatRoughness: 0.1,
      };
    case 'amber-glow':
      return {
        ...baseCommon,
        preset: 'display-glass',
        baseColor: '#ffb347',
        roughness: 0.14,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'gloss',
        screenPattern: 'solid-color',
        emissiveIntensity: 1.45,
      };
    case 'dark-recess':
      return {
        ...baseCommon,
        preset: 'metal-iron',
        baseColor: '#1f252d',
        roughness: 0.45,
        metalness: 0.35,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'satin',
      };
    case 'cosmos-screen':
      return {
        ...baseCommon,
        preset: 'display-glass',
        baseColor: '#24586a',
        roughness: 0.12,
        metalness: 0.04,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.02,
        finish: 'gloss',
        screenPattern: 'space-cosmos',
        emissiveIntensity: 0.72,
      };
  }
}

export function harmonizeRetroFuturistMaterial(
  designStyle: DesignStyleId,
  role: RetroFuturistMaterialRole,
  baseMaterial: PartMaterialSpec,
  options?: MaterialHarmonizeOptions,
): PartMaterialSpec {
  if (designStyle !== 'atompunk') {
    let resolved = baseMaterial;
    if (options?.condition) {
      resolved = applyConditionToMaterial(resolved, options.condition);
    }
    if (options?.slotOverride) {
      resolved = applyMaterialSlotOverride(resolved, options.slotOverride);
    }
    return resolved;
  }
  const roleMaterial = createRetroFuturistMaterial(role, baseMaterial);
  return mergeDesignRoleWithUserOverrides(roleMaterial, baseMaterial, options);
}

export interface PillPanelOptions {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly thicknessMeters: number;
  readonly bevelMeters?: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly yBottomMeters?: number;
}

export function buildPillPanelMesh(options: PillPanelOptions): MeshData {
  const { widthMeters, depthMeters, thicknessMeters, lod, style } = options;
  const minSpan = Math.min(widthMeters, depthMeters);
  return buildExtrudedPanelMesh({
    shape: 'rounded-rectangle',
    widthMeters,
    depthMeters,
    thicknessMeters,
    cornerRadiusMeters: minSpan * 0.48,
    bevelMeters: options.bevelMeters ?? Math.min(thicknessMeters * 0.28, minSpan * 0.14),
    lod,
    style,
    yBottomMeters: options.yBottomMeters ?? 0,
  });
}

function buildRoundedRectPathPointsXZ(
  widthMeters: number,
  depthMeters: number,
  cornerRadiusMeters: number,
  cornerSegments: number,
): readonly { x: number; z: number; nx: number; nz: number }[] {
  const hw = Math.max(0.01, widthMeters * 0.5);
  const hd = Math.max(0.01, depthMeters * 0.5);
  const r = Math.max(0.002, Math.min(cornerRadiusMeters, hw * 0.92, hd * 0.92));
  const ix = hw - r;
  const iz = hd - r;
  const corners: readonly { cx: number; cz: number; a0: number }[] = [
    { cx: ix, cz: -iz, a0: 0 },
    { cx: -ix, cz: -iz, a0: Math.PI * 0.5 },
    { cx: -ix, cz: iz, a0: Math.PI },
    { cx: ix, cz: iz, a0: Math.PI * 1.5 },
  ];
  const pts: { x: number; z: number; nx: number; nz: number }[] = [];
  for (const c of corners) {
    for (let s = 0; s <= cornerSegments; s += 1) {
      const ang = c.a0 + (s / cornerSegments) * (Math.PI * 0.5);
      const nx = Math.cos(ang);
      const nz = -Math.sin(ang);
      const x = c.cx + nx * r;
      const z = c.cz + nz * r;
      const prev = pts[pts.length - 1];
      if (prev && Math.hypot(x - prev.x, z - prev.z) < 1e-5) continue;
      pts.push({ x, z, nx, nz });
    }
  }
  return pts;
}

export interface ChromePerimeterBezelOptions {
  readonly widthMeters: number;
  readonly spanMeters: number; // heightMeters for 'xy', depthMeters for 'xz'
  readonly trimThicknessMeters: number; // radial border thickness around opening
  readonly trimDepthMeters: number; // extrusion depth perpendicular to frame plane
  readonly cornerRadiusMeters: number;
  readonly orientation: 'xy' | 'xz';
  readonly profile?: 'rounded' | 'flat' | 'beveled';
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a continuous closed perimeter bezel loop with zero miter gaps or Z-fighting.
 * - orientation='xz': sits in XZ plane from y=0..trimDepthMeters centered at (0, _, 0).
 * - orientation='xy': stands upright in XY plane from z=0..trimDepthMeters centered at (0, 0, _).
 */
export function buildChromePerimeterBezelMesh(
  options: ChromePerimeterBezelOptions,
): MeshData {
  const {
    widthMeters,
    spanMeters,
    trimThicknessMeters,
    trimDepthMeters,
    cornerRadiusMeters,
    orientation,
    lod,
    style,
  } = options;
  const profileKind = options.profile ?? 'rounded';
  const cornerSegs =
    style === 'retro-ps1'
      ? 1
      : lod === 2
        ? 1
        : lod === 1
          ? 3
          : 6;
  const loop = buildRoundedRectPathPointsXZ(
    widthMeters,
    spanMeters,
    cornerRadiusMeters,
    cornerSegs,
  );
  const n = loop.length;
  if (n < 4) {
    return finalizeMesh(createMeshBuilder());
  }

  const outOff = trimThicknessMeters * 0.35;
  const inOff = -trimThicknessMeters * 0.65;
  const y0 = 0;
  const y1 = trimDepthMeters;
  const yMid = trimDepthMeters * 0.5;
  const bevelOff = trimThicknessMeters * 0.14;

  const prof: readonly { rOff: number; y: number; nr: number; ny: number }[] =
    profileKind === 'rounded'
      ? [
          { rOff: outOff * 0.72, y: y0, nr: 0.45, ny: -0.89 },
          { rOff: outOff * 1.15, y: yMid, nr: 1.0, ny: 0 },
          { rOff: outOff * 0.72, y: y1, nr: 0.45, ny: 0.89 },
          { rOff: inOff, y: y1, nr: -0.707, ny: 0.707 },
          { rOff: inOff, y: y0, nr: -0.707, ny: -0.707 },
        ]
      : profileKind === 'beveled'
        ? [
            { rOff: outOff - bevelOff, y: y0, nr: 0.55, ny: -0.83 },
            { rOff: outOff, y: y0 + trimDepthMeters * 0.25, nr: 0.92, ny: -0.38 },
            { rOff: outOff, y: y1 - trimDepthMeters * 0.25, nr: 0.92, ny: 0.38 },
            { rOff: outOff - bevelOff, y: y1, nr: 0.55, ny: 0.83 },
            { rOff: inOff, y: y1, nr: -0.707, ny: 0.707 },
            { rOff: inOff, y: y0, nr: -0.707, ny: -0.707 },
          ]
        : [
            { rOff: outOff, y: y0, nr: 0.707, ny: -0.707 },
            { rOff: outOff, y: y1, nr: 0.707, ny: 0.707 },
            { rOff: inOff, y: y1, nr: -0.707, ny: 0.707 },
            { rOff: inOff, y: y0, nr: -0.707, ny: -0.707 },
          ];

  const profCount = prof.length;
  const b = createMeshBuilder();
  const rings: number[][] = [];
  for (let i = 0; i <= n; i += 1) {
    const pt = loop[i % n];
    if (!pt) continue;
    const u = i / n;
    const row: number[] = [];
    for (let j = 0; j <= profCount; j += 1) {
      const p = prof[j % profCount];
      if (!p) continue;
      const vx = pt.x + pt.nx * p.rOff;
      const vz = pt.z + pt.nz * p.rOff;
      const vnx = pt.nx * p.nr;
      const vnz = pt.nz * p.nr;
      row.push(pushVertex(b, vx, p.y, vz, vnx, p.ny, vnz, u * 4, j / profCount));
    }
    rings.push(row);
  }

  for (let i = 0; i < n; i += 1) {
    const r0 = rings[i];
    const r1 = rings[i + 1];
    if (!r0 || !r1) continue;
    for (let j = 0; j < profCount; j += 1) {
      const a = r0[j];
      const d = r0[j + 1];
      const c = r1[j + 1];
      const e = r1[j];
      if (a !== undefined && d !== undefined && c !== undefined && e !== undefined) {
        pushQuad(b, a, e, c, d);
      }
    }
  }

  const xzMesh = finalizeMesh(b);
  if (orientation === 'xz') {
    return xzMesh;
  }
  // Rotate +PI/2 around X: local (x, y, z) -> (x, -z, y) so XY span sits upright and y=0..depth maps to +Z.
  return rotateMeshEulerXYZ(xzMesh, Math.PI * 0.5, 0, 0);
}

export interface AmberLightClusterOptions {
  readonly orientation: 'vertical' | 'horizontal';
  readonly slotCount?: number;
  readonly slotLengthMeters: number;
  readonly slotWidthMeters: number;
  readonly slotDepthMeters: number;
  readonly spacingMeters?: number;
  readonly withChromeSurround?: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

export interface AmberLightClusterResult {
  readonly darkPocketMesh: MeshData;
  readonly glowLensMesh: MeshData;
  readonly bezelMesh: MeshData | null;
}

/**
 * Builds a Space-Age recessed 3-slot warm-amber louver cluster oriented in the XY plane facing +Z.
 * Pocket rests at z=0 and lenses protrude cleanly forward along +Z so there is zero Z-fighting.
 */
export function buildAmberLightClusterMesh(
  options: AmberLightClusterOptions,
): AmberLightClusterResult {
  const {
    orientation,
    slotLengthMeters,
    slotWidthMeters,
    slotDepthMeters,
    lod,
    style,
  } = options;
  const count = Math.max(1, options.slotCount ?? 3);
  const spacing = options.spacingMeters ?? slotWidthMeters * 2.15;
  const isVerticalSlots = orientation === 'vertical';

  const slotW = isVerticalSlots ? slotWidthMeters : slotLengthMeters;
  const slotH = isVerticalSlots ? slotLengthMeters : slotWidthMeters;

  const spanAxis = (count - 1) * spacing;
  const pocketW = isVerticalSlots ? spanAxis + slotW + slotWidthMeters * 1.4 : slotW + slotWidthMeters * 1.4;
  const pocketH = isVerticalSlots ? slotH + slotWidthMeters * 1.4 : spanAxis + slotH + slotWidthMeters * 1.4;
  const pocketDepth = Math.max(0.002, slotDepthMeters * 0.42);
  const lensDepth = Math.max(0.0025, slotDepthMeters * 0.65);

  // Dark backing pocket oriented upright facing +Z (z in [0, pocketDepth])
  const pocketRaw = buildPillPanelMesh({
    widthMeters: pocketW,
    depthMeters: pocketH,
    thicknessMeters: pocketDepth,
    bevelMeters: Math.min(0.0012, pocketDepth * 0.25),
    lod,
    style,
    yBottomMeters: 0,
  });
  const darkPocketMesh = rotateMeshEulerXYZ(pocketRaw, Math.PI * 0.5, 0, 0);

  const lenses: MeshData[] = [];
  for (let i = 0; i < count; i += 1) {
    const offset = (i - (count - 1) * 0.5) * spacing;
    const lx = isVerticalSlots ? offset : 0;
    const ly = isVerticalSlots ? 0 : offset;
    const pillRaw = buildPillPanelMesh({
      widthMeters: slotW,
      depthMeters: slotH,
      thicknessMeters: lensDepth,
      bevelMeters: Math.min(0.0012, slotWidthMeters * 0.22),
      lod,
      style,
      yBottomMeters: 0,
    });
    const uprightPill = rotateMeshEulerXYZ(pillRaw, Math.PI * 0.5, 0, 0);
    lenses.push(translateMesh(uprightPill, lx, ly, pocketDepth * 0.65));
  }

  let bezelMesh: MeshData | null = null;
  if (options.withChromeSurround && lod === 0) {
    bezelMesh = buildChromePerimeterBezelMesh({
      widthMeters: pocketW,
      spanMeters: pocketH,
      trimThicknessMeters: Math.max(0.003, slotWidthMeters * 0.42),
      trimDepthMeters: pocketDepth * 1.15,
      cornerRadiusMeters: Math.min(pocketW, pocketH) * 0.44,
      orientation: 'xy',
      lod,
      style,
    });
  }

  return {
    darkPocketMesh,
    glowLensMesh: mergeMeshes(lenses),
    bezelMesh,
  };
}

export interface ChromeBallPullOptions {
  readonly ballRadiusMeters: number;
  readonly stemLengthMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Revolved Space-Age spherical chrome pull knob protruding from z=0 toward +Z.
 */
export function buildChromeBallPullMesh(options: ChromeBallPullOptions): MeshData {
  const { ballRadiusMeters: r, stemLengthMeters: stem, lod, style } = options;
  const stemR = Math.max(0.002, r * 0.34);
  const escR = Math.max(0.004, r * 0.72);
  const zBallCenter = stem + r * 0.88;
  const radialSegments = Math.max(6, Math.round(resolveCurveSegments(12, lod, style, 6)));

  const profile: { y: number; radius: number }[] = [
    { y: 0, radius: escR },
    { y: Math.min(0.0025, stem * 0.35), radius: escR * 0.85 },
    { y: stem * 0.4, radius: stemR },
    { y: stem, radius: stemR },
  ];
  const latSteps = lod === 0 ? 7 : 5;
  for (let i = 1; i <= latSteps; i += 1) {
    const phi = -Math.PI * 0.4 + (i / latSteps) * (Math.PI * 0.88);
    const y = zBallCenter + Math.sin(phi) * r;
    const rad = Math.max(0.001, Math.cos(phi) * r);
    profile.push({ y, radius: rad });
  }

  const raw = buildRevolutionSurfaceMesh({
    profile,
    radialSegments,
    capBottom: true,
    capTop: true,
  });
  return rotateMeshEulerXYZ(raw, Math.PI * 0.5, 0, 0);
}

export interface SpunTrumpetBaseOptions {
  readonly bottomRadiusMeters: number;
  readonly waistRadiusMeters: number;
  readonly topRadiusMeters: number;
  readonly heightMeters: number;
  readonly flareRatio?: number;
  readonly yBottomMeters?: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Mid-century spun flared chrome/cream tulip pedestal base grounded strictly at yBottomMeters (default 0).
 */
export function buildSpunTrumpetBaseMesh(options: SpunTrumpetBaseOptions): MeshData {
  const {
    bottomRadiusMeters: rBotBase,
    waistRadiusMeters: rWaist,
    topRadiusMeters: rTop,
    heightMeters: h,
    lod,
    style,
  } = options;
  const flareRatio = Math.max(0.25, Math.min(1.0, options.flareRatio ?? 0.85));
  const rBot = rWaist + (rBotBase - rWaist) * (0.55 + flareRatio * 0.53);
  const y0 = options.yBottomMeters ?? 0;
  const radialSegments = Math.max(10, Math.round(resolveCurveSegments(24, lod, style, 10)));
  const raw = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: rBot },
      { y: Math.min(0.012, h * 0.08), radius: rBot * 0.985 },
      { y: h * 0.16, radius: rBot * (0.64 + flareRatio * 0.1) },
      { y: h * 0.36, radius: Math.max(rWaist * 0.95, rBot * (0.34 + flareRatio * 0.06)) },
      { y: h * 0.62, radius: rWaist * 1.05 },
      { y: h * 0.84, radius: rWaist },
      { y: h * 0.95, radius: (rWaist + rTop) * 0.52 },
      { y: h, radius: rTop },
    ],
    radialSegments,
    capBottom: true,
    capTop: true,
  });
  return y0 === 0 ? raw : translateMesh(raw, 0, y0, 0);
}

export interface TaperedChromeFootOptions {
  readonly topPosition: VectorTuple;
  readonly bottomPosition: VectorTuple;
  readonly topRadiusMeters: number;
  readonly bottomRadiusMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds an atomic splayed tapered cone foot whose bottom ring sits strictly horizontal at bottomPosition[1]
 * (typically Y = 0) so splayed legs rest flush on the floor without tilted clipping.
 */
export function buildTaperedChromeConeFootMesh(options: TaperedChromeFootOptions): MeshData {
  const {
    topPosition,
    bottomPosition,
    topRadiusMeters: rTop,
    bottomRadiusMeters: rBot,
    lod,
    style,
  } = options;
  const segs = Math.max(6, Math.round(resolveCurveSegments(12, lod, style, 6)));
  const b = createMeshBuilder();

  const [bx, by, bz] = bottomPosition;
  const [tx, ty, tz] = topPosition;
  const midY = by + (ty - by) * 0.14;
  const midX = bx + (tx - bx) * 0.08;
  const midZ = bz + (tz - bz) * 0.08;
  const midR = rBot * 1.18;

  const stations: readonly {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly r: number;
  }[] = [
    { x: bx, y: by, z: bz, r: rBot },
    { x: midX, y: midY, z: midZ, r: midR },
    { x: tx, y: ty, z: tz, r: rTop },
  ];

  const rings: number[][] = [];
  for (let s = 0; s < stations.length; s += 1) {
    const st = stations[s];
    if (!st) continue;
    const v = s / (stations.length - 1);
    const row: number[] = [];
    for (let i = 0; i <= segs; i += 1) {
      const ang = (i / segs) * Math.PI * 2;
      const nx = Math.cos(ang);
      const nz = -Math.sin(ang);
      row.push(
        pushVertex(
          b,
          st.x + nx * st.r,
          st.y,
          st.z + nz * st.r,
          nx,
          0.12,
          nz,
          i / segs,
          v,
        ),
      );
    }
    rings.push(row);
  }

  for (let s = 0; s < rings.length - 1; s += 1) {
    const r0 = rings[s];
    const r1 = rings[s + 1];
    if (!r0 || !r1) continue;
    for (let i = 0; i < segs; i += 1) {
      const a = r0[i];
      const e = r0[i + 1];
      const c = r1[i + 1];
      const d = r1[i];
      if (a !== undefined && e !== undefined && c !== undefined && d !== undefined) {
        pushQuad(b, a, e, c, d);
      }
    }
  }

  // Horizontal bottom cap (-Y) flush at by
  const botCenter = pushVertex(b, bx, by, bz, 0, -1, 0, 0.5, 0.5);
  const botCap: number[] = [];
  for (let i = 0; i < segs; i += 1) {
    const ang = (i / segs) * Math.PI * 2;
    botCap.push(
      pushVertex(b, bx + Math.cos(ang) * rBot, by, bz - Math.sin(ang) * rBot, 0, -1, 0, 0.5, 0.5),
    );
  }
  for (let i = 0; i < segs; i += 1) {
    const p0 = botCap[i];
    const p1 = botCap[(i + 1) % segs];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(b, botCenter, p1, p0);
    }
  }

  // Top cap (+Y) at ty
  const topCenter = pushVertex(b, tx, ty, tz, 0, 1, 0, 0.5, 0.5);
  const topCap: number[] = [];
  for (let i = 0; i < segs; i += 1) {
    const ang = (i / segs) * Math.PI * 2;
    topCap.push(
      pushVertex(b, tx + Math.cos(ang) * rTop, ty, tz - Math.sin(ang) * rTop, 0, 1, 0, 0.5, 0.5),
    );
  }
  for (let i = 0; i < segs; i += 1) {
    const p0 = topCap[i];
    const p1 = topCap[(i + 1) % segs];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(b, topCenter, p0, p1);
    }
  }

  return finalizeMesh(b);
}
