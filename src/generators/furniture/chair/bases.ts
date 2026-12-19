import {
  degreesToRadians,
  mergeMeshes,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import type { DesignStyleId } from '../../../model/design-styles/contract';
import type { ChairParameters } from '../../../model/families/furniture/chair';
import type { AssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildLevelingGlideMesh } from '../../shared/detail-primitives';
import {
  buildExtrudedPanelMesh,
  buildHollowContourSkirtMesh,
  buildStrutMesh,
  buildTaperedPostMesh,
} from '../../shared/panel';
import {
  buildRevolutionSurfaceMesh,
  buildTubularRingMesh,
} from '../../shared/revolution';
import {
  buildSpunTrumpetBaseMesh,
  buildTaperedChromeConeFootMesh,
  createRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

export interface ChairBaseContext {
  readonly params: ChairParameters;
  readonly seatBottomY: number;
  readonly seatCornerRadius: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly designStyle: DesignStyleId;
  readonly useAtompunkPedestal?: boolean;
  readonly pedestalFlareRatio?: number;
  readonly frameMaterial: PartMaterialSpec;
  readonly seatMaterial: PartMaterialSpec;
  readonly hardwareMaterial: PartMaterialSpec;
}

function buildFootGlide(
  cx: number,
  cz: number,
  widthMeters: number,
  heightMeters: number,
  isRound: boolean,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  if (isRound && lod === 0) {
    return translateMesh(
      buildLevelingGlideMesh({
        radiusMeters: widthMeters * 0.52,
        heightMeters,
        lod: 1,
        style,
      }),
      cx,
      0,
      cz,
    );
  }
  return buildTaperedPostMesh({
    bottomWidthMeters: widthMeters,
    bottomDepthMeters: widthMeters,
    topWidthMeters: widthMeters * 0.96,
    topDepthMeters: widthMeters * 0.96,
    heightMeters,
    bottomCenterX: cx,
    bottomCenterZ: cz,
    topCenterX: cx,
    topCenterZ: cz,
    yBottomMeters: 0,
    isRound,
    lod,
    style,
  });
}

function buildFourLegsBase(builder: AssemblyBuilder, ctx: ChairBaseContext): void {
  const { params, seatBottomY, lod, style, frameMaterial, hardwareMaterial } = ctx;
  const isMetal =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';
  const isRound = isMetal;
  const legW = params.legWidthMeters;
  const footScale = isMetal ? 0.85 : 0.72;
  const footW = legW * footScale;
  const glideH = params.hasHardware && lod < 2 ? 0.008 : 0;

  const insetX = Math.min(params.seatWidthMeters * 0.14, Math.max(legW * 0.72, 0.032));
  const insetZ = Math.min(params.seatDepthMeters * 0.14, Math.max(legW * 0.72, 0.032));
  const topX = params.seatWidthMeters * 0.5 - insetX;
  const topZ = params.seatDepthMeters * 0.5 - insetZ;

  const isRetroFuturist = ctx.designStyle === 'atompunk';
  const effectiveGlideH = isRetroFuturist ? 0 : glideH;
  const tiltRad = degreesToRadians(isRetroFuturist ? Math.max(5.5, params.legTiltDegrees) : params.legTiltDegrees);
  const splayDist = Math.min(0.085, Math.tan(tiltRad) * (seatBottomY - effectiveGlideH));

  const legs: readonly {
    readonly id: string;
    readonly label: string;
    readonly sx: number;
    readonly sz: number;
  }[] = [
    { id: 'base-leg-fl', label: 'Front-Left Leg', sx: -1, sz: 1 },
    { id: 'base-leg-fr', label: 'Front-Right Leg', sx: 1, sz: 1 },
    { id: 'base-leg-bl', label: 'Rear-Left Leg', sx: -1, sz: -1 },
    { id: 'base-leg-br', label: 'Rear-Right Leg', sx: 1, sz: -1 },
  ];

  const legMeshes: MeshData[] = [];
  const glideMeshes: MeshData[] = [];

  for (const leg of legs) {
    const tx = leg.sx * topX;
    const tz = leg.sz * topZ;
    // Front legs splay slightly less backward/forward than rear legs for realistic dining stance
    const bx = tx + leg.sx * splayDist * 0.78;
    const bz = tz + leg.sz * splayDist * (leg.sz < 0 ? 1.05 : 0.65);

    legMeshes.push(
      isRetroFuturist
        ? buildTaperedChromeConeFootMesh({
            topPosition: [tx, seatBottomY + 0.004, tz],
            bottomPosition: [bx, 0, bz],
            topRadiusMeters: Math.max(0.014, legW * 0.56),
            bottomRadiusMeters: Math.max(0.007, legW * 0.24),
            lod,
            style,
          })
        : buildTaperedPostMesh({
            bottomWidthMeters: footW,
            bottomDepthMeters: footW,
            topWidthMeters: legW,
            topDepthMeters: legW,
            heightMeters: seatBottomY - effectiveGlideH + 0.006,
            bottomCenterX: bx,
            bottomCenterZ: bz,
            topCenterX: tx,
            topCenterZ: tz,
            yBottomMeters: effectiveGlideH,
            isRound,
            lod,
            style,
          }),
    );

    if (effectiveGlideH > 0) {
      glideMeshes.push(buildFootGlide(bx, bz, footW * 1.04, effectiveGlideH, isRound, lod, style));
    }
    builder.addGroundContact([bx, 0, bz]);
  }

  // Under-seat perimeter apron box frame connecting all 4 leg tops cleanly
  const apronH = Math.min(0.048, Math.max(0.024, seatBottomY * 0.11));
  const apronT = Math.min(0.022, legW * 0.62);
  const apronY = seatBottomY - apronH * 0.5;
  legMeshes.push(
    buildStrutMesh({
      start: [-topX, apronY, topZ],
      end: [topX, apronY, topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [-topX, apronY, -topZ],
      end: [topX, apronY, -topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [-topX, apronY, -topZ],
      end: [-topX, apronY, topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [topX, apronY, -topZ],
      end: [topX, apronY, topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
  );

  // Under-seat corner mortise / angle tie gussets when hardware is enabled at LOD0
  if (params.hasHardware && lod === 0) {
    const gussetS = Math.min(0.036, Math.max(0.02, legW * 0.9));
    for (const leg of legs) {
      const gx = leg.sx * (topX - gussetS * 0.45);
      const gz = leg.sz * (topZ - gussetS * 0.45);
      glideMeshes.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: gussetS,
            depthMeters: gussetS,
            thicknessMeters: 0.006,
            shape: 'rectangle',
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: seatBottomY - 0.006,
          }),
          gx,
          0,
          gz,
        ),
      );
    }
  }

  // Optional lower H-stretcher bracing rails
  if (params.hasStretcher) {
    const braceFrac = 0.28;
    const braceY = glideH + (seatBottomY - glideH) * braceFrac;
    const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
    const fx = lerp(topX + splayDist * 0.78, topX, braceFrac);
    const fzFront = lerp(topZ + splayDist * 0.65, topZ, braceFrac);
    const fzBack = lerp(-(topZ + splayDist * 1.05), -topZ, braceFrac);
    const railD = Math.max(0.014, legW * 0.52);

    // Side rails (front-to-back) + central cross-stretcher
    legMeshes.push(
      buildStrutMesh({
        start: [-fx, braceY, fzBack],
        end: [-fx, braceY, fzFront],
        widthMeters: railD,
        depthMeters: railD * 1.15,
        isRound,
        lod,
        style,
      }),
      buildStrutMesh({
        start: [fx, braceY, fzBack],
        end: [fx, braceY, fzFront],
        widthMeters: railD,
        depthMeters: railD * 1.15,
        isRound,
        lod,
        style,
      }),
      buildStrutMesh({
        start: [-fx, braceY, (fzFront + fzBack) * 0.5],
        end: [fx, braceY, (fzFront + fzBack) * 0.5],
        widthMeters: railD,
        depthMeters: railD * 1.15,
        isRound,
        lod,
        style,
      }),
    );
  }

  builder.addPart({
    partId: 'base',
    parentId: 'seat',
    label: 'Four-Leg Frame Base',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(legMeshes),
  });

  if (glideMeshes.length > 0) {
    builder.addPart({
      partId: 'hardware-glides',
      parentId: 'base',
      label: 'Floor Glides',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(glideMeshes),
    });
  }
}

function buildSledBase(builder: AssemblyBuilder, ctx: ChairBaseContext): void {
  const { params, seatBottomY, lod, style, frameMaterial, hardwareMaterial } = ctx;
  const tubeR = Math.min(0.017, Math.max(0.0085, params.legWidthMeters * 0.45));
  const glidePadH = params.hasHardware && lod < 2 ? 0.005 : 0;
  const runnerCenterY = tubeR + glidePadH;
  const topY = Math.max(runnerCenterY + tubeR * 2.4, seatBottomY - tubeR * 0.85);

  const halfSpanX = params.seatWidthMeters * 0.5 - Math.max(0.028, tubeR * 2.2);
  const frontZ = params.seatDepthMeters * 0.44;
  const backZ = -params.seatDepthMeters * 0.44;
  const floorFrontZ = frontZ + 0.025;
  const floorBackZ = backZ - 0.035;
  const bendR = Math.min(0.048, (topY - runnerCenterY) * 0.28, (floorFrontZ - floorBackZ) * 0.2);
  const bendSegs = lod === 2 ? 3 : lod === 1 ? 4 : 6;

  const sledMeshes: MeshData[] = [];
  const glideMeshes: MeshData[] = [];

  for (const sx of [-1, 1] as const) {
    const x = sx * halfSpanX;
    // Closed-loop tubular sled runner: front-under-seat -> front riser -> floor runner -> rear riser -> rear-under-seat
    const controlPts: readonly VectorTuple[] = [
      [x, topY, backZ * 0.86],
      [x, topY, frontZ],
      [x, runnerCenterY, floorFrontZ],
      [x, runnerCenterY, floorBackZ],
      [x, topY, backZ],
      [x, topY, backZ * 0.78],
    ];
    const smoothPath = buildFilletedPolyline({
      points: controlPts,
      bendRadiusMeters: bendR,
      segmentsPerBend: bendSegs,
    });
    sledMeshes.push(
      buildSweepTubeMesh({
        path: smoothPath,
        radiusXMeters: tubeR,
        crossSection: 'round',
        capEnds: true,
        lod,
        style,
      }),
    );

    builder.addGroundContact([x, 0, floorFrontZ - bendR]);
    builder.addGroundContact([x, 0, floorBackZ + bendR]);

    if (glidePadH > 0) {
      for (const gz of [floorFrontZ - bendR - 0.02, floorBackZ + bendR + 0.02]) {
        glideMeshes.push(
          buildExtrudedPanelMesh({
            widthMeters: tubeR * 2.35,
            depthMeters: 0.042,
            thicknessMeters: glidePadH + tubeR * 0.55,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.008,
            bevelMeters: 0.001,
            lod,
            style,
            yBottomMeters: 0,
          }),
        );
        const lastIdx = glideMeshes.length - 1;
        const lastMesh = glideMeshes[lastIdx];
        if (lastMesh) {
          glideMeshes[lastIdx] = translateMesh(lastMesh, x, 0, gz);
        }
      }
    }
  }

  // Front & rear under-seat horizontal cross-rails + rear floor stabilizer bar
  const crossR = tubeR * 0.9;
  sledMeshes.push(
    buildStrutMesh({
      start: [-halfSpanX, topY, frontZ * 0.55],
      end: [halfSpanX, topY, frontZ * 0.55],
      widthMeters: crossR * 2,
      isRound: true,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [-halfSpanX, topY, backZ * 0.58],
      end: [halfSpanX, topY, backZ * 0.58],
      widthMeters: crossR * 2,
      isRound: true,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [-halfSpanX, runnerCenterY, floorBackZ + bendR * 0.6],
      end: [halfSpanX, runnerCenterY, floorBackZ + bendR * 0.6],
      widthMeters: crossR * 1.9,
      isRound: true,
      lod,
      style,
    }),
  );

  builder.addPart({
    partId: 'base',
    parentId: 'seat',
    label: 'Tubular Sled Frame Base',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(sledMeshes),
  });

  if (glideMeshes.length > 0) {
    builder.addPart({
      partId: 'hardware-glides',
      parentId: 'base',
      label: 'Sled Floor Glides',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(glideMeshes),
    });
  }
}

function buildPedestalBase(builder: AssemblyBuilder, ctx: ChairBaseContext): void {
  const { params, seatBottomY, lod, style, frameMaterial, hardwareMaterial } = ctx;
  const isBarStool = params.seatHeightMeters >= 0.56;
  const segs = resolveCurveSegments(28, lod, style, 12);

  const baseMeshes: MeshData[] = [];
  const hardwareMeshes: MeshData[] = [];
  const accentStripeMeshes: MeshData[] = [];

  if (isBarStool) {
    // Weighted circular trumpet/flange pub stool pedestal + optional circular brass footrest ring
    const baseRadius = Math.min(0.24, Math.max(0.175, Math.min(params.seatWidthMeters, params.seatDepthMeters) * 0.48));
    const colRadius = 0.028;
    const underMountH = 0.022;

    baseMeshes.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: baseRadius },
          { y: 0.012, radius: baseRadius * 0.98 },
          { y: 0.028, radius: baseRadius * 0.72 },
          { y: 0.055, radius: colRadius * 1.45 },
          { y: 0.09, radius: colRadius * 1.05 },
          { y: seatBottomY - underMountH - 0.02, radius: colRadius },
          { y: seatBottomY - underMountH, radius: colRadius * 1.6 },
          { y: seatBottomY + 0.004, radius: Math.min(params.seatWidthMeters * 0.28, 0.11) },
        ],
        radialSegments: segs,
        capBottom: true,
        capTop: true,
      }),
    );

    if (params.hasStretcher) {
      const ringY = Math.max(0.18, Math.min(seatBottomY - 0.18, seatBottomY * 0.36));
      const ringR = Math.min(baseRadius * 0.88, Math.max(0.145, params.seatWidthMeters * 0.38));
      const tubeR = 0.011;

      const ringMesh = buildTubularRingMesh({
        yCenterMeters: ringY,
        majorRadiusMeters: ringR,
        tubeRadiusMeters: tubeR,
        radialSegments: resolveCurveSegments(28, lod, style, 12),
        tubeSegments: lod === 2 ? 6 : 10,
      });
      const spokeMeshes: MeshData[] = [ringMesh];
      for (let i = 0; i < 4; i += 1) {
        const theta = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        spokeMeshes.push(
          buildStrutMesh({
            start: [Math.cos(theta) * (colRadius * 0.8), ringY, -Math.sin(theta) * (colRadius * 0.8)],
            end: [Math.cos(theta) * (ringR - tubeR * 0.3), ringY, -Math.sin(theta) * (ringR - tubeR * 0.3)],
            widthMeters: tubeR * 1.45,
            isRound: true,
            lod,
            style,
          }),
        );
      }

      builder.addPart({
        partId: 'base-footrest-ring',
        parentId: 'base',
        label: 'Circular Footrest Ring',
        materialSlot: 'hardware',
        material: hardwareMaterial,
        mesh: mergeMeshes(spokeMeshes),
      });
    }

    if (params.hasHardware && lod < 2) {
      // Decorative collar ring on column
      hardwareMeshes.push(
        buildTubularRingMesh({
          yCenterMeters: seatBottomY - underMountH - 0.045,
          majorRadiusMeters: colRadius * 1.18,
          tubeRadiusMeters: 0.006,
          radialSegments: resolveCurveSegments(20, lod, style, 10),
          tubeSegments: 6,
        }),
      );
    }

    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      builder.addGroundContact([Math.cos(a) * baseRadius, 0, Math.sin(a) * baseRadius]);
    }
  } else if (ctx.designStyle === 'atompunk' && ctx.useAtompunkPedestal !== false) {
    // Mid-century Space-Age spun chrome flared tulip pedestal grounded strictly at Y=0
    const baseRadius = Math.min(
      0.24,
      Math.max(0.18, Math.min(params.seatWidthMeters, params.seatDepthMeters) * 0.48),
    );
    const mechH = 0.026;
    const trumpetTopY = Math.max(0.12, seatBottomY - mechH * 0.75);
    baseMeshes.push(
      buildSpunTrumpetBaseMesh({
        bottomRadiusMeters: baseRadius,
        waistRadiusMeters: 0.032,
        topRadiusMeters: Math.min(0.11, params.seatWidthMeters * 0.25),
        heightMeters: trumpetTopY,
        ...(ctx.pedestalFlareRatio !== undefined ? { flareRatio: ctx.pedestalFlareRatio } : {}),
        yBottomMeters: 0,
        lod,
        style,
      }),
      buildExtrudedPanelMesh({
        widthMeters: Math.min(params.seatWidthMeters * 0.42, 0.17),
        depthMeters: Math.min(params.seatDepthMeters * 0.44, 0.19),
        thicknessMeters: mechH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.02,
        bevelMeters: 0.004,
        lod,
        style,
        yBottomMeters: seatBottomY - mechH,
      }),
    );

    if (lod === 0) {
      // Subtle burnt-tangerine mid-century waist collar ring at LOD0
      accentStripeMeshes.push(
        buildTubularRingMesh({
          yCenterMeters: trumpetTopY * 0.84,
          majorRadiusMeters: 0.038,
          tubeRadiusMeters: 0.0075,
          radialSegments: resolveCurveSegments(22, lod, style, 10),
          tubeSegments: 8,
        }),
      );
    }

    if (params.hasStretcher && lod < 2) {
      const ringY = Math.max(0.12, trumpetTopY * 0.42);
      const ringR = Math.min(baseRadius * 0.78, 0.16);
      hardwareMeshes.push(
        buildTubularRingMesh({
          yCenterMeters: ringY,
          majorRadiusMeters: ringR,
          tubeRadiusMeters: 0.0085,
          radialSegments: resolveCurveSegments(22, lod, style, 10),
          tubeSegments: 6,
        }),
      );
    }

    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      builder.addGroundContact([Math.cos(a) * baseRadius, 0, Math.sin(a) * baseRadius]);
    }
  } else {
    // 5-star studio/office swivel pedestal with gas-lift cylinder, swept cast arms, and 5 twin-wheel casters/glides
    const casterH = 0.048;
    const hubBottomY = casterH + 0.016;
    const hubTopY = hubBottomY + 0.055;
    const starRadius = Math.min(0.32, Math.max(0.24, Math.max(params.seatWidthMeters, params.seatDepthMeters) * 0.56));
    const mechH = 0.052;
    const mechBottomY = Math.max(hubTopY + 0.05, seatBottomY - mechH);

    // Central pneumatic gas-lift cylinder & hub
    baseMeshes.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: hubBottomY, radius: 0.036 },
          { y: hubTopY, radius: 0.032 },
          { y: hubTopY + 0.005, radius: 0.026 },
          { y: mechBottomY * 0.62 + hubTopY * 0.38, radius: 0.025 },
          { y: mechBottomY * 0.62 + hubTopY * 0.38 + 0.004, radius: 0.017 },
          { y: mechBottomY + 0.01, radius: 0.017 },
        ],
        radialSegments: segs,
        capBottom: true,
        capTop: true,
      }),
    );

    // Under-seat tilt/swivel mechanism box
    const mechW = Math.min(params.seatWidthMeters * 0.42, 0.17);
    const mechD = Math.min(params.seatDepthMeters * 0.44, 0.19);
    baseMeshes.push(
      buildExtrudedPanelMesh({
        widthMeters: mechW,
        depthMeters: mechD,
        thicknessMeters: mechH + 0.006,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.016,
        bevelMeters: 0.004,
        lod,
        style,
        yBottomMeters: mechBottomY,
      }),
    );

    // 5-star radial swept arms + grounded caster assemblies
    const armCount = 5;
    for (let i = 0; i < armCount; i += 1) {
      const theta = (i / armCount) * Math.PI * 2 + Math.PI * 0.1;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const armPath = buildFilletedPolyline({
        points: [
          [cosT * 0.025, hubBottomY + 0.036, -sinT * 0.025],
          [cosT * (starRadius * 0.56), hubBottomY + 0.024, -sinT * (starRadius * 0.56)],
          [cosT * starRadius, casterH + 0.016, -sinT * starRadius],
        ],
        bendRadiusMeters: 0.035,
        segmentsPerBend: lod === 2 ? 2 : 4,
      });
      baseMeshes.push(
        buildSweepTubeMesh({
          path: armPath,
          radiusXMeters: 0.015,
          radiusYMeters: 0.018,
          crossSection: 'rounded-rect',
          capEnds: true,
          lod,
          style,
        }),
      );

      // Grounded caster wheel / glide socket sitting strictly at Y = 0
      const tipX = cosT * starRadius;
      const tipZ = -sinT * starRadius;
      const casterMesh = buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: 0.016 },
          { y: 0.008, radius: 0.022 },
          { y: 0.03, radius: 0.022 },
          { y: 0.038, radius: 0.014 },
          { y: casterH + 0.014, radius: 0.01 },
        ],
        radialSegments: resolveCurveSegments(14, lod, style, 8),
        capBottom: true,
        capTop: true,
      });
      const placedCaster = translateMesh(casterMesh, tipX, 0, tipZ);
      if (params.hasHardware && lod < 2) {
        hardwareMeshes.push(placedCaster);
      } else {
        baseMeshes.push(placedCaster);
      }

      // Sporty racing wheel spoke accent stripe on gaming-bucket chairs (LOD0/1)
      if (params.backStyle === 'gaming-bucket' && params.hasHardware && lod < 2) {
        const spokeStripe = buildStrutMesh({
          start: [cosT * 0.055, hubBottomY + 0.046, -sinT * 0.055],
          end: [cosT * (starRadius * 0.88), casterH + 0.034, -sinT * (starRadius * 0.88)],
          widthMeters: 0.011,
          depthMeters: 0.006,
          isRound: false,
          lod,
          style,
        });
        accentStripeMeshes.push(spokeStripe);
      }
      builder.addGroundContact([tipX, 0, tipZ]);
    }

    // Pneumatic height adjustment lever on right side under seat (LOD0/1)
    if (params.hasHardware && lod < 2) {
      const leverY = mechBottomY + mechH * 0.4;
      hardwareMeshes.push(
        buildStrutMesh({
          start: [mechW * 0.45, leverY, 0.02],
          end: [params.seatWidthMeters * 0.46, leverY - 0.012, 0.04],
          widthMeters: 0.009,
          isRound: true,
          lod,
          style,
        }),
      );
      const paddle = buildExtrudedPanelMesh({
        widthMeters: 0.055,
        depthMeters: 0.028,
        thicknessMeters: 0.009,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.008,
        bevelMeters: 0.002,
        lod,
        style,
        yBottomMeters: leverY - 0.017,
      });
      hardwareMeshes.push(translateMesh(paddle, params.seatWidthMeters * 0.46, 0, 0.04));
    }

    if (params.hasStretcher) {
      const ringY = hubTopY + (mechBottomY - hubTopY) * 0.42;
      const ringR = Math.min(starRadius * 0.72, 0.19);
      const ring = buildTubularRingMesh({
        yCenterMeters: ringY,
        majorRadiusMeters: ringR,
        tubeRadiusMeters: 0.009,
        radialSegments: resolveCurveSegments(24, lod, style, 10),
        tubeSegments: lod === 2 ? 6 : 8,
      });
      hardwareMeshes.push(ring);
    }
  }

  builder.addPart({
    partId: 'base',
    parentId: 'seat',
    label: isBarStool ? 'Bar Pedestal Base' : 'Swivel 5-Star Pedestal',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(baseMeshes),
  });

  if (hardwareMeshes.length > 0) {
    builder.addPart({
      partId: 'hardware-pedestal',
      parentId: 'base',
      label: 'Pedestal Hardware & Casters',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }

  if (accentStripeMeshes.length > 0) {
    builder.addPart({
      partId: 'base-gaming-stripes',
      parentId: 'base',
      label: ctx.designStyle === 'atompunk' ? 'Space-Age Accent Collar' : 'Gaming Base Accent Stripes',
      materialSlot: 'seat',
      material:
        ctx.designStyle === 'atompunk'
          ? createRetroFuturistMaterial('orange-accent')
          : ctx.seatMaterial,
      mesh: mergeMeshes(accentStripeMeshes),
    });
  }
}

function buildMonoblockPlasticBase(builder: AssemblyBuilder, ctx: ChairBaseContext): void {
  const { params, seatBottomY, seatCornerRadius, lod, style, frameMaterial, hardwareMaterial } = ctx;
  const skirtH = Math.min(0.052, Math.max(0.028, seatBottomY * 0.12));
  const skirtBottomY = seatBottomY - skirtH;
  const footPlugH = params.hasHardware && lod < 2 ? 0.008 : 0;

  const baseMeshes: MeshData[] = [];
  const plugMeshes: MeshData[] = [];

  // Hollow molded polypropylene perimeter skirt seamlessly hugging seat underside
  baseMeshes.push(
    buildHollowContourSkirtMesh({
      widthMeters: params.seatWidthMeters - 0.004,
      depthMeters: params.seatDepthMeters - 0.004,
      heightMeters: skirtH + 0.004,
      wallThicknessMeters: 0.016,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: Math.max(0.024, seatCornerRadius),
      lod,
      style,
      yBottomMeters: skirtBottomY,
    }),
  );

  // Four molded splayed tapered legs with upper collar flares
  const legW = Math.max(0.028, params.legWidthMeters);
  const footW = legW * 0.64;
  const insetX = Math.max(legW * 0.68, 0.032);
  const insetZ = Math.max(legW * 0.68, 0.032);
  const topX = params.seatWidthMeters * 0.5 - insetX;
  const topZ = params.seatDepthMeters * 0.5 - insetZ;

  const isRetroFuturist = ctx.designStyle === 'atompunk';
  const effectiveFootPlugH = isRetroFuturist ? 0 : footPlugH;
  const tiltRad = degreesToRadians(isRetroFuturist ? Math.max(5.5, params.legTiltDegrees) : Math.max(4, params.legTiltDegrees));
  const splay = Math.min(0.08, Math.tan(tiltRad) * (seatBottomY - effectiveFootPlugH));

  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      const tx = sx * topX;
      const tz = sz * topZ;
      const bx = tx + sx * splay * 0.85;
      const bz = tz + sz * splay * (sz < 0 ? 1.15 : 0.72);

      baseMeshes.push(
        isRetroFuturist
          ? buildTaperedChromeConeFootMesh({
              topPosition: [tx, seatBottomY + 0.004, tz],
              bottomPosition: [bx, 0, bz],
              topRadiusMeters: Math.max(0.015, legW * 0.56),
              bottomRadiusMeters: Math.max(0.008, legW * 0.25),
              lod,
              style,
            })
          : buildTaperedPostMesh({
              bottomWidthMeters: footW,
              bottomDepthMeters: footW,
              topWidthMeters: legW * 1.15,
              topDepthMeters: legW * 1.15,
              heightMeters: seatBottomY - effectiveFootPlugH + 0.004,
              bottomCenterX: bx,
              bottomCenterZ: bz,
              topCenterX: tx,
              topCenterZ: tz,
              yBottomMeters: effectiveFootPlugH,
              isRound: false,
              lod,
              style,
            }),
      );

      if (effectiveFootPlugH > 0) {
        plugMeshes.push(buildFootGlide(bx, bz, footW * 1.04, effectiveFootPlugH, false, lod, style));
      }
      builder.addGroundContact([bx, 0, bz]);
    }
  }

  builder.addPart({
    partId: 'base',
    parentId: 'seat',
    label: 'Monoblock Molded Skirt & Legs',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(baseMeshes),
  });

  if (plugMeshes.length > 0) {
    builder.addPart({
      partId: 'hardware-glides',
      parentId: 'base',
      label: 'Anti-Slip Foot Plugs',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(plugMeshes),
    });
  }
}

function buildFoldingXBase(builder: AssemblyBuilder, ctx: ChairBaseContext): void {
  const { params, seatBottomY, lod, style, frameMaterial, hardwareMaterial } = ctx;
  const isMetal =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';
  const barW = Math.min(0.032, Math.max(0.016, params.legWidthMeters));
  const barD = isMetal ? barW : barW * 0.62;
  const footShoeH = 0.01;
  // Clearance so tilted leg bar end-cap corners never dip below Y=0
  const strutDropY = footShoeH + barW * 0.42;

  const sideX = params.seatWidthMeters * 0.5 - Math.max(0.022, barW * 0.8);
  const legOffsetX = barD * 0.58;
  const frontTopZ = params.seatDepthMeters * 0.36;
  const backTopZ = -params.seatDepthMeters * 0.38;
  const frontFloorZ = params.seatDepthMeters * 0.46;
  const backFloorZ = -params.seatDepthMeters * 0.48;

  const frameMeshes: MeshData[] = [];
  const hardwareMeshes: MeshData[] = [];

  for (const sx of [-1, 1] as const) {
    const outerX = sx * sideX;
    const innerX = sx * (sideX - legOffsetX * 2);

    // Outer leg: runs from rear floor up to front seat underside (classic scissor leg A)
    frameMeshes.push(
      buildStrutMesh({
        start: [outerX, strutDropY, backFloorZ],
        end: [outerX, seatBottomY + 0.004, frontTopZ],
        widthMeters: barW,
        depthMeters: barD,
        isRound: isMetal,
        lod,
        style,
      }),
    );

    // Inner leg: runs from front floor up to rear seat underside (scissor leg B, rises into backrest!)
    frameMeshes.push(
      buildStrutMesh({
        start: [innerX, strutDropY, frontFloorZ],
        end: [innerX, seatBottomY + 0.004, backTopZ],
        widthMeters: barW,
        depthMeters: barD,
        isRound: isMetal,
        lod,
        style,
      }),
    );

    // Flat floor shoes flush at Y = 0
    const shoeFront = buildFootGlide(innerX, frontFloorZ, barW * 1.15, strutDropY + 0.004, isMetal, lod, style);
    const shoeBack = buildFootGlide(outerX, backFloorZ, barW * 1.15, strutDropY + 0.004, isMetal, lod, style);
    if (params.hasHardware && lod < 2) {
      hardwareMeshes.push(shoeFront, shoeBack);
    } else {
      frameMeshes.push(shoeFront, shoeBack);
    }

    builder.addGroundContact([innerX, 0, frontFloorZ]);
    builder.addGroundContact([outerX, 0, backFloorZ]);

    // Central steel pivot bolt uniting crossing scissor legs
    if (params.hasHardware && lod < 2) {
      const crossY = (strutDropY + seatBottomY) * 0.5;
      const crossZ = (frontFloorZ + backTopZ + backFloorZ + frontTopZ) * 0.25;
      hardwareMeshes.push(
        buildStrutMesh({
          start: [outerX + sx * (barD * 0.72), crossY, crossZ],
          end: [innerX - sx * (barD * 0.72), crossY, crossZ],
          widthMeters: Math.max(0.01, barW * 0.46),
          isRound: true,
          lod,
          style,
        }),
      );
    }
  }

  // Under-seat hinge rail & optional lower tie-bars
  const tieY = strutDropY + (seatBottomY - strutDropY) * 0.24;
  const innerSpan = sideX - legOffsetX * 2;
  const frontTieZ = frontFloorZ + (backTopZ - frontFloorZ) * 0.24;
  const backTieZ = backFloorZ + (frontTopZ - backFloorZ) * 0.24;

  frameMeshes.push(
    buildStrutMesh({
      start: [-sideX, seatBottomY - barW * 0.35, frontTopZ],
      end: [sideX, seatBottomY - barW * 0.35, frontTopZ],
      widthMeters: barW * 0.85,
      isRound: isMetal,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [-innerSpan, seatBottomY - barW * 0.35, backTopZ],
      end: [innerSpan, seatBottomY - barW * 0.35, backTopZ],
      widthMeters: barW * 0.85,
      isRound: isMetal,
      lod,
      style,
    }),
  );

  if (params.hasStretcher) {
    frameMeshes.push(
      buildStrutMesh({
        start: [-innerSpan, tieY, frontTieZ],
        end: [innerSpan, tieY, frontTieZ],
        widthMeters: barW * 0.78,
        isRound: isMetal,
        lod,
        style,
      }),
      buildStrutMesh({
        start: [-sideX, tieY, backTieZ],
        end: [sideX, tieY, backTieZ],
        widthMeters: barW * 0.78,
        isRound: isMetal,
        lod,
        style,
      }),
    );
  }

  builder.addPart({
    partId: 'base',
    parentId: 'seat',
    label: 'Folding X-Frame Base',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameMeshes),
  });

  if (hardwareMeshes.length > 0) {
    builder.addPart({
      partId: 'hardware-pivots',
      parentId: 'base',
      label: 'Folding Pivots & Foot Caps',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

function buildRockingBase(builder: AssemblyBuilder, ctx: ChairBaseContext): void {
  const { params, seatBottomY, lod, style, frameMaterial, hardwareMaterial } = ctx;
  const isMetal =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';
  const legW = params.legWidthMeters;
  const footW = legW * (isMetal ? 0.88 : 0.78);

  const runnerH = Math.min(0.044, Math.max(0.026, legW * 1.12));
  const runnerW = Math.min(0.036, Math.max(0.022, legW * 0.92));
  const runnerHalfLen = Math.max(0.39, params.seatDepthMeters * 0.88);
  const arcRadius = Math.max(1.22, runnerHalfLen * 3.05);

  const runnerBottomY = (z: number): number =>
    arcRadius - Math.sqrt(Math.max(0.01, arcRadius * arcRadius - z * z));
  const runnerCenterY = (z: number): number => runnerBottomY(z) + runnerH * 0.5;

  const insetX = Math.min(params.seatWidthMeters * 0.14, Math.max(legW * 0.7, 0.032));
  const insetZ = Math.min(params.seatDepthMeters * 0.15, Math.max(legW * 0.7, 0.036));
  const topX = params.seatWidthMeters * 0.5 - insetX;
  const topZ = params.seatDepthMeters * 0.5 - insetZ;

  const tiltRad = degreesToRadians(params.legTiltDegrees);
  const splayX = Math.min(0.065, Math.tan(tiltRad) * seatBottomY * 0.65);
  const runnerX = topX + splayX;
  const legFrontZ = Math.min(runnerHalfLen * 0.64, topZ + 0.032);
  const legBackZ = -Math.min(runnerHalfLen * 0.68, topZ + 0.048);

  const frameMeshes: MeshData[] = [];
  const hardwareMeshes: MeshData[] = [];

  // Two gracefully curved wooden/steel rocker runners touching Y = 0 strictly at z = 0
  const arcSteps = lod === 2 ? 12 : lod === 1 ? 18 : 26;
  for (const sx of [-1, 1] as const) {
    const x = sx * runnerX;
    const path: VectorTuple[] = [];
    for (let i = 0; i <= arcSteps; i += 1) {
      const frac = i / arcSteps;
      const z = -runnerHalfLen + frac * runnerHalfLen * 2;
      path.push([x, runnerCenterY(z), z]);
    }
    // In YZ plane: parallel-transport U is vertical (runner height), V is lateral X (runner width)
    frameMeshes.push(
      buildSweepTubeMesh({
        path,
        radiusXMeters: runnerH * 0.5,
        radiusYMeters: runnerW * 0.5,
        crossSection: 'rounded-rect',
        capEnds: true,
        lod,
        style,
      }),
    );

    builder.addGroundContact([x, 0, 0]);

    // Front and rear legs anchoring from the seat underside solidly into the curved rocker runner
    for (const [tz, bz] of [
      [topZ, legFrontZ],
      [-topZ, legBackZ],
    ] as const) {
      const joinY = runnerCenterY(bz) - runnerH * 0.15;
      frameMeshes.push(
        buildTaperedPostMesh({
          bottomWidthMeters: footW,
          bottomDepthMeters: footW,
          topWidthMeters: legW,
          topDepthMeters: legW,
          heightMeters: seatBottomY - joinY + 0.006,
          bottomCenterX: x,
          bottomCenterZ: bz,
          topCenterX: sx * topX,
          topCenterZ: tz,
          yBottomMeters: joinY,
          isRound: isMetal,
          lod,
          style,
        }),
      );

      // Decorative mortise bolt/collar pin at rocker joint (LOD0/1)
      if (params.hasHardware && lod < 2) {
        hardwareMeshes.push(
          buildStrutMesh({
            start: [x - runnerW * 0.56, runnerCenterY(bz), bz],
            end: [x + runnerW * 0.56, runnerCenterY(bz), bz],
            widthMeters: Math.max(0.008, legW * 0.25),
            isRound: true,
            lod,
            style,
          }),
        );
      }
    }
  }

  // Under-seat perimeter apron frame connecting all 4 leg tops
  const apronH = Math.min(0.048, Math.max(0.024, seatBottomY * 0.11));
  const apronT = Math.min(0.022, legW * 0.62);
  const apronY = seatBottomY - apronH * 0.5;
  frameMeshes.push(
    buildStrutMesh({
      start: [-topX, apronY, topZ],
      end: [topX, apronY, topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [-topX, apronY, -topZ],
      end: [topX, apronY, -topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [-topX, apronY, -topZ],
      end: [-topX, apronY, topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
    buildStrutMesh({
      start: [topX, apronY, -topZ],
      end: [topX, apronY, topZ],
      widthMeters: apronT,
      depthMeters: apronH,
      isRound: false,
      lod,
      style,
    }),
  );

  // Classic double cross-stretchers + side rails tying the rocking base rigidly together
  if (params.hasStretcher) {
    const braceFrac = 0.34;
    const frontBaseY = runnerCenterY(legFrontZ);
    const backBaseY = runnerCenterY(legBackZ);
    const braceY = Math.max(frontBaseY, backBaseY) + (seatBottomY - Math.max(frontBaseY, backBaseY)) * braceFrac;
    const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
    const bx = lerp(runnerX, topX, braceFrac);
    const bzFront = lerp(legFrontZ, topZ, braceFrac);
    const bzBack = lerp(legBackZ, -topZ, braceFrac);
    const railD = Math.max(0.015, legW * 0.52);

    frameMeshes.push(
      buildStrutMesh({
        start: [-bx, braceY, bzFront],
        end: [bx, braceY, bzFront],
        widthMeters: railD,
        isRound: true,
        lod,
        style,
      }),
      buildStrutMesh({
        start: [-bx, braceY, bzBack],
        end: [bx, braceY, bzBack],
        widthMeters: railD,
        isRound: true,
        lod,
        style,
      }),
      buildStrutMesh({
        start: [-bx, braceY, bzBack],
        end: [-bx, braceY, bzFront],
        widthMeters: railD,
        isRound: true,
        lod,
        style,
      }),
      buildStrutMesh({
        start: [bx, braceY, bzBack],
        end: [bx, braceY, bzFront],
        widthMeters: railD,
        isRound: true,
        lod,
        style,
      }),
    );
  }

  builder.addPart({
    partId: 'base',
    parentId: 'seat',
    label: 'Curved Rocking Base',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameMeshes),
  });

  if (hardwareMeshes.length > 0) {
    builder.addPart({
      partId: 'hardware-rocker-pins',
      parentId: 'base',
      label: 'Rocker Joint Pins',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

function buildBeachFoldingBase(builder: AssemblyBuilder, ctx: ChairBaseContext): void {
  const { params, seatBottomY, lod, style, frameMaterial, hardwareMaterial } = ctx;
  const tubeR = Math.min(0.014, Math.max(0.009, params.legWidthMeters * 0.48));
  const glidePadH = params.hasHardware && lod < 2 ? 0.005 : 0;
  const floorTubeY = tubeR + glidePadH;
  const seatRailY = Math.max(floorTubeY + tubeR * 2.5, seatBottomY + params.seatThicknessMeters * 0.35);

  const halfSpanX = params.seatWidthMeters * 0.5 + tubeR * 0.4;
  const frontRailZ = params.seatDepthMeters * 0.48;
  const backRailZ = -params.seatDepthMeters * 0.46;
  const frontFloorZ = frontRailZ + 0.045;
  const backFloorZ = backRailZ - 0.055;
  const bendR = Math.min(0.046, (seatRailY - floorTubeY) * 0.28, halfSpanX * 0.35);
  const bendSegs = lod === 2 ? 3 : lod === 1 ? 4 : 6;

  const frameMeshes: MeshData[] = [];
  const hardwareMeshes: MeshData[] = [];

  // Front aluminum folding U-leg loop resting cleanly on the sand/floor
  const frontUPath = buildFilletedPolyline({
    points: [
      [-halfSpanX, seatRailY, frontRailZ - 0.02],
      [-halfSpanX, floorTubeY, frontFloorZ],
      [halfSpanX, floorTubeY, frontFloorZ],
      [halfSpanX, seatRailY, frontRailZ - 0.02],
    ],
    bendRadiusMeters: bendR,
    segmentsPerBend: bendSegs,
  });
  frameMeshes.push(
    buildSweepTubeMesh({
      path: frontUPath,
      radiusXMeters: tubeR,
      crossSection: 'round',
      capEnds: true,
      lod,
      style,
    }),
  );

  // Rear aluminum folding U-leg loop angled outward for coastal stability
  const rearX = halfSpanX - tubeR * 1.45;
  const rearUPath = buildFilletedPolyline({
    points: [
      [-rearX, seatRailY, backRailZ + 0.02],
      [-rearX, floorTubeY, backFloorZ],
      [rearX, floorTubeY, backFloorZ],
      [rearX, seatRailY, backRailZ + 0.02],
    ],
    bendRadiusMeters: bendR,
    segmentsPerBend: bendSegs,
  });
  frameMeshes.push(
    buildSweepTubeMesh({
      path: rearUPath,
      radiusXMeters: tubeR,
      crossSection: 'round',
      capEnds: true,
      lod,
      style,
    }),
  );

  // Continuous horizontal aluminum seat perimeter tubes (front knee bar + left/right side rails + rear hinge bar)
  const seatFramePath = buildFilletedPolyline({
    points: [
      [-halfSpanX, seatRailY, backRailZ],
      [-halfSpanX, seatRailY, frontRailZ],
      [halfSpanX, seatRailY, frontRailZ],
      [halfSpanX, seatRailY, backRailZ],
    ],
    bendRadiusMeters: 0.032,
    segmentsPerBend: bendSegs,
  });
  frameMeshes.push(
    buildSweepTubeMesh({
      path: seatFramePath,
      radiusXMeters: tubeR * 1.04,
      crossSection: 'round',
      capEnds: true,
      lod,
      style,
    }),
    // Rear canvas anchor crossbar
    buildStrutMesh({
      start: [-halfSpanX, seatRailY, backRailZ],
      end: [halfSpanX, seatRailY, backRailZ],
      widthMeters: tubeR * 1.9,
      isRound: true,
      lod,
      style,
    }),
  );

  // Diagonal aluminum folding link struts connecting rear legs to front seat frame
  for (const sx of [-1, 1] as const) {
    frameMeshes.push(
      buildStrutMesh({
        start: [sx * rearX, floorTubeY + (seatRailY - floorTubeY) * 0.42, backFloorZ + (backRailZ - backFloorZ) * 0.42],
        end: [sx * halfSpanX, seatRailY, frontRailZ * 0.35],
        widthMeters: tubeR * 1.45,
        isRound: true,
        lod,
        style,
      }),
    );

    // Pivot rivets at seat hinge junctions (LOD0/1)
    if (params.hasHardware && lod < 2) {
      for (const pz of [frontRailZ - 0.02, backRailZ + 0.02]) {
        hardwareMeshes.push(
          buildStrutMesh({
            start: [sx * (halfSpanX + tubeR * 1.25), seatRailY, pz],
            end: [sx * (rearX - tubeR * 1.25), seatRailY, pz],
            widthMeters: tubeR * 0.9,
            isRound: true,
            lod,
            style,
          }),
        );
      }
    }
  }

  // 4 Anti-slip molded corner floor glides clipped onto front & rear U-bars strictly at Y = 0
  for (const [gxSpan, gz] of [
    [halfSpanX - bendR - 0.015, frontFloorZ],
    [rearX - bendR - 0.015, backFloorZ],
  ] as const) {
    for (const sx of [-1, 1] as const) {
      const gx = sx * gxSpan;
      builder.addGroundContact([gx, 0, gz]);
      if (glidePadH > 0) {
        const glide = buildExtrudedPanelMesh({
          widthMeters: 0.042,
          depthMeters: tubeR * 2.45,
          thicknessMeters: glidePadH + tubeR * 0.65,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.008,
          bevelMeters: 0.001,
          lod,
          style,
          yBottomMeters: 0,
        });
        hardwareMeshes.push(translateMesh(glide, gx, 0, gz));
      }
    }
  }

  builder.addPart({
    partId: 'base',
    parentId: 'seat',
    label: 'Aluminum Folding Beach Frame',
    materialSlot: 'frame',
    material: frameMaterial,
    mesh: mergeMeshes(frameMeshes),
  });

  if (hardwareMeshes.length > 0) {
    builder.addPart({
      partId: 'hardware-beach-glides',
      parentId: 'base',
      label: 'Beach Frame Glides & Rivets',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

export function buildChairBaseAssembly(
  builder: AssemblyBuilder,
  ctx: ChairBaseContext,
): void {
  switch (ctx.params.baseStyle) {
    case 'four-legs':
      buildFourLegsBase(builder, ctx);
      break;
    case 'sled':
      buildSledBase(builder, ctx);
      break;
    case 'pedestal':
      buildPedestalBase(builder, ctx);
      break;
    case 'monoblock-plastic':
      buildMonoblockPlasticBase(builder, ctx);
      break;
    case 'folding-x':
      buildFoldingXBase(builder, ctx);
      break;
    case 'rocking':
      buildRockingBase(builder, ctx);
      break;
    case 'beach-folding':
      buildBeachFoldingBase(builder, ctx);
      break;
  }
}
