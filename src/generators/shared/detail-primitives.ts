import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
} from '../../model/assets/contract';
import { resolveCurveSegments } from './bevel';
import { buildExtrudedPanelMesh, buildStrutMesh, buildTaperedPostMesh } from './panel';
import { buildRevolutionSurfaceMesh, type RadialProfilePoint } from './revolution';

export interface MoldedFrameOptions {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly borderWidthMeters: number;
  readonly depthMeters: number;
  readonly bevelMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a vertical rectangular trim/Shaker frame in the XY plane centered at X=0, Y=0,
 * protruding along +Z from z=0 to z=depthMeters.
 */
export function buildVerticalFrameMesh(options: MoldedFrameOptions): MeshData {
  const {
    widthMeters,
    heightMeters,
    borderWidthMeters,
    depthMeters,
    bevelMeters,
    lod,
    style,
  } = options;

  const border = Math.min(borderWidthMeters, widthMeters * 0.32, heightMeters * 0.32);
  const innerH = Math.max(0.004, heightMeters - border * 2);
  const halfW = widthMeters * 0.5;
  const halfH = heightMeters * 0.5;
  const safeBevel = Math.min(bevelMeters, border * 0.32, depthMeters * 0.35);

  const buildStrip = (w: number, h: number): MeshData => {
    const flat = buildExtrudedPanelMesh({
      widthMeters: w,
      depthMeters: h,
      thicknessMeters: depthMeters,
      shape: 'rectangle',
      bevelMeters: safeBevel,
      lod,
      style,
      yBottomMeters: 0,
    });
    // Rotate panel so thickness (+Y) aligns along +Z and depth (Z) aligns along Y.
    return rotateMeshEulerXYZ(flat, Math.PI * 0.5, 0, 0);
  };

  const topRail = translateMesh(buildStrip(widthMeters, border), 0, halfH - border * 0.5, 0);
  const bottomRail = translateMesh(buildStrip(widthMeters, border), 0, -halfH + border * 0.5, 0);
  const leftStile = translateMesh(buildStrip(border, innerH), -halfW + border * 0.5, 0, 0);
  const rightStile = translateMesh(buildStrip(border, innerH), halfW - border * 0.5, 0, 0);

  return mergeMeshes([topRail, bottomRail, leftStile, rightStile]);
}

export interface SteppedPlinthOrCrownOptions {
  readonly widthMeters: number;
  readonly depthMeters: number;
  readonly totalHeightMeters: number;
  readonly stepOutMeters: number;
  readonly yBottomMeters: number;
  readonly invertProfile?: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a 2-tier stepped crown cornice (wider at top) or base plinth (wider at bottom)
 * without violating footprint tolerances when stepOutMeters is kept subtle.
 */
export function buildSteppedMoldingMesh(options: SteppedPlinthOrCrownOptions): MeshData {
  const {
    widthMeters,
    depthMeters,
    totalHeightMeters,
    stepOutMeters,
    yBottomMeters,
    invertProfile = false,
    lod,
    style,
  } = options;

  const lowerH = totalHeightMeters * 0.45;
  const upperH = totalHeightMeters - lowerH;
  const lowerW = invertProfile ? widthMeters + stepOutMeters * 2 : widthMeters;
  const lowerD = invertProfile ? depthMeters + stepOutMeters * 2 : depthMeters;
  const upperW = invertProfile ? widthMeters : widthMeters + stepOutMeters * 2;
  const upperD = invertProfile ? depthMeters : depthMeters + stepOutMeters * 2;
  const bevel = Math.min(0.004, lowerH * 0.35, upperH * 0.35);

  const lower = buildExtrudedPanelMesh({
    widthMeters: lowerW,
    depthMeters: lowerD,
    thicknessMeters: lowerH,
    shape: 'rectangle',
    bevelMeters: bevel,
    lod,
    style,
    yBottomMeters,
  });
  const upper = buildExtrudedPanelMesh({
    widthMeters: upperW,
    depthMeters: upperD,
    thicknessMeters: upperH,
    shape: 'rectangle',
    bevelMeters: bevel,
    lod,
    style,
    yBottomMeters: yBottomMeters + lowerH,
  });

  return mergeMeshes([lower, upper]);
}

export interface TurnedKnobOptions {
  readonly radiusMeters: number;
  readonly lengthMeters: number;
  readonly axis: 'y' | 'z' | '-z' | 'x' | '-x';
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly fluted?: boolean;
}

/**
 * Builds a sculpted turned drawer knob, rotary dial, or tactile control bezel.
 * Base sits at origin and protrudes along the requested axis by lengthMeters.
 */
export function buildTurnedKnobMesh(options: TurnedKnobOptions): MeshData {
  const { radiusMeters, lengthMeters, axis, lod, style, fluted = false } = options;
  const radialSegs = resolveCurveSegments(fluted ? 16 : 14, lod, style, 6);

  const profile: readonly RadialProfilePoint[] = fluted
    ? [
        { y: 0, radius: radiusMeters * 0.82 },
        { y: lengthMeters * 0.16, radius: radiusMeters * 0.86 },
        { y: lengthMeters * 0.34, radius: radiusMeters * 0.98 },
        { y: lengthMeters * 0.82, radius: radiusMeters * 1.0 },
        { y: lengthMeters * 0.94, radius: radiusMeters * 0.9 },
        { y: lengthMeters, radius: radiusMeters * 0.76 },
      ]
    : [
        { y: 0, radius: radiusMeters * 0.56 },
        { y: lengthMeters * 0.24, radius: radiusMeters * 0.52 },
        { y: lengthMeters * 0.52, radius: radiusMeters * 0.82 },
        { y: lengthMeters * 0.74, radius: radiusMeters * 1.0 },
        { y: lengthMeters * 0.9, radius: radiusMeters * 0.88 },
        { y: lengthMeters, radius: radiusMeters * 0.62 },
      ];

  const mesh = buildRevolutionSurfaceMesh({
    profile,
    radialSegments: radialSegs,
    capBottom: true,
    capTop: true,
  });

  if (axis === 'y') return mesh;
  if (axis === 'z') return rotateMeshEulerXYZ(mesh, Math.PI * 0.5, 0, 0);
  if (axis === '-z') return rotateMeshEulerXYZ(mesh, -Math.PI * 0.5, 0, 0);
  if (axis === 'x') return rotateMeshEulerXYZ(mesh, 0, 0, -Math.PI * 0.5);
  return rotateMeshEulerXYZ(mesh, 0, 0, Math.PI * 0.5);
}

export interface ArchPullHandleOptions {
  readonly spanMeters: number;
  readonly projectionMeters: number;
  readonly barRadiusMeters: number;
  readonly horizontal: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a clean architectural D-pull handle centered at X=0, Y=0, protruding along +Z.
 */
export function buildArchPullHandleMesh(options: ArchPullHandleOptions): MeshData {
  const { spanMeters, projectionMeters, barRadiusMeters, horizontal, lod, style } = options;
  const halfSpan = spanMeters * 0.5;
  const diameter = barRadiusMeters * 2;
  const standoffDiam = diameter * 0.92;
  const rosetteDiam = diameter * 1.65;

  const pA: readonly [number, number, number] = horizontal ? [-halfSpan, 0, 0] : [0, -halfSpan, 0];
  const pB: readonly [number, number, number] = horizontal ? [halfSpan, 0, 0] : [0, halfSpan, 0];
  const pAOut: readonly [number, number, number] = horizontal
    ? [-halfSpan, 0, projectionMeters]
    : [0, -halfSpan, projectionMeters];
  const pBOut: readonly [number, number, number] = horizontal
    ? [halfSpan, 0, projectionMeters]
    : [0, halfSpan, projectionMeters];

  const parts: MeshData[] = [
    buildStrutMesh({
      start: pA,
      end: pAOut,
      widthMeters: standoffDiam,
      isRound: true,
      lod,
      style,
    }),
    buildStrutMesh({
      start: pB,
      end: pBOut,
      widthMeters: standoffDiam,
      isRound: true,
      lod,
      style,
    }),
    buildStrutMesh({
      start: pAOut,
      end: pBOut,
      widthMeters: diameter,
      isRound: true,
      lod,
      style,
    }),
  ];

  if (lod === 0) {
    const baseDepth = Math.min(0.004, projectionMeters * 0.25);
    parts.push(
      buildStrutMesh({
        start: pA,
        end: [pA[0], pA[1], baseDepth],
        widthMeters: rosetteDiam,
        isRound: true,
        lod,
        style,
      }),
      buildStrutMesh({
        start: pB,
        end: [pB[0], pB[1], baseDepth],
        widthMeters: rosetteDiam,
        isRound: true,
        lod,
        style,
      }),
    );
  }

  return mergeMeshes(parts);
}

export interface LouverGrilleOptions {
  readonly widthMeters: number;
  readonly heightMeters: number;
  readonly depthMeters: number;
  readonly slatCount: number;
  readonly horizontal: boolean;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds an array of beveled cooling louvers / acoustic grille slats centered at X=0, Y=0,
 * extending from z=0 to z=depthMeters.
 */
export function buildLouverGrilleMesh(options: LouverGrilleOptions): MeshData {
  const { widthMeters, heightMeters, depthMeters, slatCount, horizontal, lod, style } = options;
  const count = Math.max(2, Math.floor(slatCount));
  const meshes: MeshData[] = [];

  if (horizontal) {
    const pitch = heightMeters / count;
    const slatH = Math.max(0.002, pitch * 0.44);
    for (let i = 0; i < count; i += 1) {
      const y = -heightMeters * 0.5 + pitch * (i + 0.5);
      const slat = buildExtrudedPanelMesh({
        widthMeters,
        depthMeters: slatH,
        thicknessMeters: depthMeters,
        shape: 'rectangle',
        bevelMeters: Math.min(0.001, slatH * 0.2),
        lod,
        style,
        yBottomMeters: 0,
      });
      meshes.push(translateMesh(rotateMeshEulerXYZ(slat, Math.PI * 0.5, 0, 0), 0, y, 0));
    }
  } else {
    const pitch = widthMeters / count;
    const slatW = Math.max(0.002, pitch * 0.44);
    for (let i = 0; i < count; i += 1) {
      const x = -widthMeters * 0.5 + pitch * (i + 0.5);
      const slat = buildExtrudedPanelMesh({
        widthMeters: slatW,
        depthMeters: heightMeters,
        thicknessMeters: depthMeters,
        shape: 'rectangle',
        bevelMeters: Math.min(0.001, slatW * 0.2),
        lod,
        style,
        yBottomMeters: 0,
      });
      meshes.push(translateMesh(rotateMeshEulerXYZ(slat, Math.PI * 0.5, 0, 0), x, 0, 0));
    }
  }

  return mergeMeshes(meshes);
}

export interface LegFerruleOptions {
  readonly radiusMeters: number;
  readonly heightMeters: number;
  readonly x: number;
  readonly z: number;
  readonly yBottomMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a tapered brass/rubber floor ferrule or protective cap around a leg tip.
 */
export function buildLegFerruleMesh(options: LegFerruleOptions): MeshData {
  const { radiusMeters, heightMeters, x, z, yBottomMeters, lod, style } = options;
  return buildTaperedPostMesh({
    bottomWidthMeters: radiusMeters * 1.92,
    bottomDepthMeters: radiusMeters * 1.92,
    topWidthMeters: radiusMeters * 2.08,
    topDepthMeters: radiusMeters * 2.08,
    heightMeters,
    bottomCenterX: x,
    bottomCenterZ: z,
    topCenterX: x,
    topCenterZ: z,
    yBottomMeters,
    isRound: true,
    lod,
    style,
  });
}

export interface TuftButtonOptions {
  readonly radiusMeters: number;
  readonly thicknessMeters: number;
  readonly axis: 'y' | 'z';
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a domed upholstery tuft button or rivet cap centered at the origin.
 */
export function buildDomedButtonMesh(options: TuftButtonOptions): MeshData {
  const { radiusMeters, thicknessMeters, axis, lod, style } = options;
  const segs = resolveCurveSegments(10, lod, style, 6);
  const profile: readonly RadialProfilePoint[] = [
    { y: 0, radius: radiusMeters * 0.92 },
    { y: thicknessMeters * 0.45, radius: radiusMeters },
    { y: thicknessMeters * 0.82, radius: radiusMeters * 0.78 },
    { y: thicknessMeters, radius: radiusMeters * 0.35 },
  ];
  const mesh = buildRevolutionSurfaceMesh({
    profile,
    radialSegments: segs,
    capBottom: true,
    capTop: true,
  });
  return axis === 'z' ? rotateMeshEulerXYZ(mesh, Math.PI * 0.5, 0, 0) : mesh;
}

export interface GrommetRingOptions {
  readonly outerRadiusMeters: number;
  readonly thicknessMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a recessed circular desk cable grommet or cord strain-relief collar sitting on Y=0.
 */
export function buildCableGrommetMesh(options: GrommetRingOptions): MeshData {
  const { outerRadiusMeters, thicknessMeters, lod, style } = options;
  const segs = resolveCurveSegments(14, lod, style, 8);
  const profile: readonly RadialProfilePoint[] = [
    { y: 0, radius: outerRadiusMeters },
    { y: thicknessMeters * 0.55, radius: outerRadiusMeters * 0.96 },
    { y: thicknessMeters * 0.85, radius: outerRadiusMeters * 0.84 },
    { y: thicknessMeters, radius: outerRadiusMeters * 0.72 },
  ];
  return buildRevolutionSurfaceMesh({
    profile,
    radialSegments: segs,
    capBottom: true,
    capTop: true,
  });
}

export interface LevelingGlideOptions {
  readonly radiusMeters: number;
  readonly heightMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

/**
 * Builds a chamfered cylindrical floor leveling glide pad sitting cleanly on Y=0.
 */
export function buildLevelingGlideMesh(options: LevelingGlideOptions): MeshData {
  const { radiusMeters, heightMeters, lod, style } = options;
  const segs = resolveCurveSegments(12, lod, style, 6);
  const profile: readonly RadialProfilePoint[] = [
    { y: 0, radius: radiusMeters * 0.96 },
    { y: heightMeters * 0.55, radius: radiusMeters },
    { y: heightMeters * 0.85, radius: radiusMeters * 0.92 },
    { y: heightMeters, radius: radiusMeters * 0.78 },
  ];
  return buildRevolutionSurfaceMesh({
    profile,
    radialSegments: segs,
    capBottom: true,
    capTop: true,
  });
}
