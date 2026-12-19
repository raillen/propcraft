import {
  degreesToRadians,
  mergeMeshes,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { createComponentRng } from '../../../core/random/prng';
import type {
  AssetLod,
  ArtisticStyleId,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import type { DesignStyleId } from '../../../model/design-styles/contract';
import {
  computeTableLegCenters,
  TABLE_GENERATOR_ID,
  TABLE_GENERATOR_VERSION,
  type TableParameters,
} from '../../../model/families/furniture/table';
import type { AssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  buildLegFerruleMesh,
  buildLevelingGlideMesh,
} from '../../shared/detail-primitives';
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
} from '../../shared/retro-futurist';

export interface TableBaseBuildContext {
  readonly assembly: AssemblyBuilder;
  readonly params: TableParameters;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly designStyle: DesignStyleId;
  readonly seed: string;
  readonly legHeightMeters: number;
  readonly structureMaterial: PartMaterialSpec;
  readonly hardwareMaterial: PartMaterialSpec;
}

const LEG_NAMES: readonly string[] = [
  'leg-front-left',
  'leg-front-right',
  'leg-back-left',
  'leg-back-right',
] as const;

const LEG_LABELS: readonly string[] = [
  'Front Left Leg',
  'Front Right Leg',
  'Back Left Leg',
  'Back Right Leg',
] as const;

function buildFootGlide(
  widthMeters: number,
  heightMeters: number,
  isRound: boolean,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  if (isRound && lod === 0) {
    return buildLevelingGlideMesh({
      radiusMeters: widthMeters * 0.48,
      heightMeters,
      lod: 1,
      style,
    });
  }
  return buildExtrudedPanelMesh({
    widthMeters: widthMeters * 0.92,
    depthMeters: widthMeters * 0.92,
    thicknessMeters: heightMeters,
    shape: isRound ? 'round' : 'rounded-rectangle',
    cornerRadiusMeters: widthMeters * 0.14,
    bevelMeters: Math.min(0.002, heightMeters * 0.25),
    lod,
    style,
    yBottomMeters: 0,
  });
}

function buildFootrestRingAssembly(
  ctx: TableBaseBuildContext,
  baseRadius: number,
  shaftRadius: number,
): void {
  const { assembly, params, lod, style, legHeightMeters, structureMaterial, hardwareMaterial } = ctx;
  if (!params.hasCrossbar || lod >= 2 || legHeightMeters < 0.32) {
    return;
  }

  const ringY = Math.min(legHeightMeters * 0.36, Math.max(0.18, legHeightMeters * 0.29));
  const ringRadius = Math.max(shaftRadius * 2.15, baseRadius * 0.84);
  const tubeRadius = Math.max(0.009, Math.min(0.015, shaftRadius * 0.28));
  const radialSegs = resolveCurveSegments(28, lod, style, 12);
  const tubeSegs = lod === 0 ? 10 : 7;

  const parts: MeshData[] = [
    buildTubularRingMesh({
      yCenterMeters: ringY,
      majorRadiusMeters: ringRadius,
      tubeRadiusMeters: tubeRadius,
      radialSegments: radialSegs,
      tubeSegments: tubeSegs,
    }),
  ];

  // 4 radial spokes anchoring the footrest ring cleanly into the central column
  const spokeCount = 4;
  for (let i = 0; i < spokeCount; i += 1) {
    const theta = (i / spokeCount) * Math.PI * 2 + Math.PI * 0.25;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    parts.push(
      buildStrutMesh({
        start: [cosT * (shaftRadius * 0.65), ringY, -sinT * (shaftRadius * 0.65)],
        end: [cosT * ringRadius, ringY, -sinT * ringRadius],
        widthMeters: tubeRadius * 1.45,
        isRound: true,
        lod,
        style,
      }),
    );
  }

  assembly.addPart({
    partId: 'support-footrest-ring',
    parentId: 'pedestal-column',
    label: 'Tubular Bar Footrest Ring',
    materialSlot: params.hasHardware ? 'hardware' : 'structure',
    material: params.hasHardware ? hardwareMaterial : structureMaterial,
    mesh: mergeMeshes(parts),
  });
}

function buildFourLegsBase(ctx: TableBaseBuildContext): void {
  const {
    assembly,
    params,
    lod,
    style,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  } = ctx;

  const centers = computeTableLegCenters(params);
  const isRound = params.legProfile === 'round';
  const isTapered = params.legProfile === 'tapered';
  const styleThicknessBoost = style === 'cartoon-cozy' ? 1.12 : style === 'stylized-hq' ? 1.06 : 1.0;
  const topWidth = params.legWidthMeters * styleThicknessBoost;
  const bottomWidth = isTapered ? topWidth * params.legTaperRatio : topWidth;
  const glideHeight = params.hasHardware && lod < 2 ? Math.min(0.012, legHeightMeters * 0.03) : 0;
  const isRetroFuturist = ctx.designStyle === 'atompunk';
  const effectiveTilt = isRetroFuturist ? Math.max(params.legTiltDegrees, 5.5) : params.legTiltDegrees;
  const tiltRadians = degreesToRadians(effectiveTilt);
  const splayDistance = Math.tan(tiltRadians) * (legHeightMeters - glideHeight);

  const hardwareMeshes: MeshData[] = [];
  const topLegPositions: (readonly [number, number])[] = [];
  const bottomLegPositions: (readonly [number, number])[] = [];

  for (let i = 0; i < centers.length; i += 1) {
    const center = centers[i];
    const legId = LEG_NAMES[i];
    const legLabel = LEG_LABELS[i];
    if (!center || !legId || !legLabel) continue;

    const [tx, tz] = center;
    const radialDist = Math.hypot(tx, tz) || 1;
    const dirX = tx / radialDist;
    const dirZ = tz / radialDist;
    const bx = tx + dirX * splayDistance;
    const bz = tz + dirZ * splayDistance;

    topLegPositions.push([tx, tz]);
    bottomLegPositions.push([bx, bz]);

    const legMesh = isRetroFuturist
      ? buildTaperedChromeConeFootMesh({
          topPosition: [tx, legHeightMeters, tz],
          bottomPosition: [bx, 0, bz],
          topRadiusMeters: Math.max(0.016, topWidth * 0.56),
          bottomRadiusMeters: Math.max(0.008, topWidth * 0.24),
          lod,
          style,
        })
      : buildTaperedPostMesh({
          bottomWidthMeters: bottomWidth,
          bottomDepthMeters: bottomWidth,
          topWidthMeters: topWidth,
          topDepthMeters: topWidth,
          heightMeters: legHeightMeters - glideHeight,
          bottomCenterX: bx,
          bottomCenterZ: bz,
          topCenterX: tx,
          topCenterZ: tz,
          yBottomMeters: glideHeight,
          isRound,
          lod,
          style,
        });

    assembly.addPart({
      partId: legId,
      parentId: 'tabletop',
      label: legLabel,
      materialSlot: isRetroFuturist ? 'hardware' : 'structure',
      material: isRetroFuturist ? hardwareMaterial : structureMaterial,
      mesh: legMesh,
      pivot: [bx, 0, bz],
    });

    assembly.addGroundContact([bx, 0, bz]);

    if (params.hasHardware && lod < 2) {
      const glide = translateMesh(
        buildFootGlide(bottomWidth, glideHeight, isRound, lod, style),
        bx,
        0,
        bz,
      );
      hardwareMeshes.push(glide);

      // Under-top corner mounting bracket plate
      const plateSize = topWidth * 1.38;
      const plateHeight = Math.min(0.008, legHeightMeters * 0.025);
      const plate = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: plateSize,
          depthMeters: plateSize,
          thicknessMeters: plateHeight,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: plateSize * 0.16,
          bevelMeters: 0.001,
          lod,
          style,
          yBottomMeters: legHeightMeters - plateHeight,
        }),
        tx,
        0,
        tz,
      );
      hardwareMeshes.push(plate);

      // Subtle brass/steel protective cuff ferrule on round wooden legs at LOD0
      if (!isRetroFuturist && lod === 0 && isRound && legHeightMeters >= 0.28) {
        hardwareMeshes.push(
          buildLegFerruleMesh({
            radiusMeters: bottomWidth * 0.54,
            heightMeters: Math.min(0.036, legHeightMeters * 0.06),
            x: bx,
            z: bz,
            yBottomMeters: glideHeight,
            lod: 1,
            style,
          }),
        );
      }
    }
  }

  // Apron rails between adjacent legs under the tabletop.
  if (params.hasApron && topLegPositions.length === 4) {
    const fl = topLegPositions[0];
    const fr = topLegPositions[1];
    const bl = topLegPositions[2];
    const br = topLegPositions[3];
    if (fl && fr && bl && br) {
      const apronHeight = Math.min(
        Math.max(0.045, params.topThicknessMeters * 1.9),
        legHeightMeters * 0.22,
      );
      const apronThickness = Math.max(0.018, topWidth * 0.36);
      const apronBottomY = legHeightMeters - apronHeight;
      const spanX = Math.max(0.04, Math.abs(fr[0] - fl[0]) - topWidth * 0.72);
      const spanZ = Math.max(0.04, Math.abs(fl[1] - bl[1]) - topWidth * 0.72);

      const frontApron = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: spanX,
          depthMeters: apronThickness,
          thicknessMeters: apronHeight,
          shape: 'rectangle',
          bevelMeters: Math.min(0.002, apronThickness * 0.12),
          lod,
          style,
          yBottomMeters: apronBottomY,
        }),
        0,
        0,
        fl[1],
      );

      const backApron = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: spanX,
          depthMeters: apronThickness,
          thicknessMeters: apronHeight,
          shape: 'rectangle',
          bevelMeters: Math.min(0.002, apronThickness * 0.12),
          lod,
          style,
          yBottomMeters: apronBottomY,
        }),
        0,
        0,
        bl[1],
      );

      const leftApron = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: apronThickness,
          depthMeters: spanZ,
          thicknessMeters: apronHeight,
          shape: 'rectangle',
          bevelMeters: Math.min(0.002, apronThickness * 0.12),
          lod,
          style,
          yBottomMeters: apronBottomY,
        }),
        fl[0],
        0,
        0,
      );

      const rightApron = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: apronThickness,
          depthMeters: spanZ,
          thicknessMeters: apronHeight,
          shape: 'rectangle',
          bevelMeters: Math.min(0.002, apronThickness * 0.12),
          lod,
          style,
          yBottomMeters: apronBottomY,
        }),
        fr[0],
        0,
        0,
      );

      assembly.addPart({
        partId: 'apron-front',
        parentId: 'tabletop',
        label: 'Front Apron Rail',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: frontApron,
      });
      assembly.addPart({
        partId: 'apron-back',
        parentId: 'tabletop',
        label: 'Back Apron Rail',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: backApron,
      });
      assembly.addPart({
        partId: 'apron-left',
        parentId: 'tabletop',
        label: 'Left Apron Rail',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: leftApron,
      });
      assembly.addPart({
        partId: 'apron-right',
        parentId: 'tabletop',
        label: 'Right Apron Rail',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: rightApron,
      });
    }
  }

  // Optional H-frame lower crossbar stretcher (skipped on LOD2 to reduce secondary detail).
  if (params.hasCrossbar && lod < 2 && topLegPositions.length === 4 && bottomLegPositions.length === 4) {
    const flTop = topLegPositions[0];
    const frTop = topLegPositions[1];
    const blTop = topLegPositions[2];
    const flBot = bottomLegPositions[0];
    const frBot = bottomLegPositions[1];
    const blBot = bottomLegPositions[2];

    if (flTop && frTop && blTop && flBot && frBot && blBot) {
      const barFrac = 0.24;
      const barY = legHeightMeters * barFrac;
      const barHeight = Math.max(0.024, topWidth * 0.45);
      const barDepth = Math.max(0.022, topWidth * 0.4);

      const leftX = flBot[0] + (flTop[0] - flBot[0]) * barFrac;
      const rightX = frBot[0] + (frTop[0] - frBot[0]) * barFrac;
      const frontZ = flBot[1] + (flTop[1] - flBot[1]) * barFrac;
      const backZ = blBot[1] + (blTop[1] - blBot[1]) * barFrac;

      const sideSpan = Math.max(0.04, Math.abs(frontZ - backZ) - topWidth * 0.45);
      const centerSpan = Math.max(0.04, Math.abs(rightX - leftX));

      const leftSideBar = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: barDepth,
          depthMeters: sideSpan,
          thicknessMeters: barHeight,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod,
          style,
          yBottomMeters: barY,
        }),
        leftX,
        0,
        0,
      );
      const rightSideBar = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: barDepth,
          depthMeters: sideSpan,
          thicknessMeters: barHeight,
          shape: 'rectangle',
          bevelMeters: 0.002,
          lod,
          style,
          yBottomMeters: barY,
        }),
        rightX,
        0,
        0,
      );
      const centralCrossbar = buildExtrudedPanelMesh({
        widthMeters: centerSpan,
        depthMeters: barDepth,
        thicknessMeters: barHeight,
        shape: 'rectangle',
        bevelMeters: 0.002,
        lod,
        style,
        yBottomMeters: barY,
      });

      assembly.addPart({
        partId: 'support-stretcher',
        parentId: 'tabletop',
        label: 'Lower H-Stretcher',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: mergeMeshes([leftSideBar, rightSideBar, centralCrossbar]),
      });
    }
  }

  if (hardwareMeshes.length > 0) {
    assembly.addPart({
      partId: 'hardware-mounts',
      parentId: 'tabletop',
      label: 'Glides & Mounting Brackets',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

function buildPedestalBase(ctx: TableBaseBuildContext): void {
  const {
    assembly,
    params,
    lod,
    style,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  } = ctx;

  const minHalfSpan = Math.min(params.widthMeters, params.depthMeters) * 0.5;
  const baseRadius = Math.max(0.14, Math.min(minHalfSpan * 0.92, minHalfSpan * params.pedestalRadiusRatio));
  const shaftRadius = Math.max(0.038, Math.min(baseRadius * 0.3, 0.085));
  const mountPlateHeight = Math.min(0.022, legHeightMeters * 0.05);
  const columnTopY = legHeightMeters - mountPlateHeight;
  const segs = resolveCurveSegments(32, lod, style, 12);

  const isRetroFuturist = ctx.designStyle === 'atompunk';
  const cozyFlare = style === 'cartoon-cozy' ? 1.15 : 1.0;
  const baseFootH = Math.min(0.045, columnTopY * 0.14);
  const pedestalMesh = isRetroFuturist
    ? buildSpunTrumpetBaseMesh({
        bottomRadiusMeters: baseRadius,
        waistRadiusMeters: Math.max(0.032, shaftRadius * 0.92),
        topRadiusMeters: Math.max(shaftRadius * 2.1, baseRadius * 0.42),
        heightMeters: columnTopY,
        yBottomMeters: 0,
        lod,
        style,
      })
    : buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: baseRadius },
          { y: baseFootH * 0.45, radius: baseRadius * 0.98 },
          { y: baseFootH, radius: baseRadius * 0.72 },
          { y: baseFootH * 1.9, radius: shaftRadius * 1.55 * cozyFlare },
          { y: columnTopY * 0.25, radius: shaftRadius * 1.12 },
          { y: columnTopY * 0.55, radius: shaftRadius * (style === 'stylized-hq' ? 0.92 : 1.0) },
          { y: columnTopY * 0.84, radius: shaftRadius * 1.25 * cozyFlare },
          { y: columnTopY, radius: shaftRadius * 1.75 },
        ],
        radialSegments: segs,
        capBottom: true,
        capTop: true,
        uRepeat: 2,
      });

  assembly.addPart({
    partId: 'pedestal-column',
    parentId: 'tabletop',
    label: isRetroFuturist ? 'Spun-Chrome Tulip Pedestal' : 'Turned Pedestal Base',
    materialSlot: isRetroFuturist ? 'hardware' : 'structure',
    material: isRetroFuturist ? hardwareMaterial : structureMaterial,
    mesh: pedestalMesh,
    pivot: [0, 0, 0],
  });

  // Top mounting spider plate under tabletop
  const spiderWidth = Math.min(params.widthMeters * 0.52, baseRadius * 1.75);
  const spiderDepth = Math.min(params.depthMeters * 0.52, baseRadius * 1.75);
  const spiderMesh = buildExtrudedPanelMesh({
    widthMeters: spiderWidth,
    depthMeters: spiderDepth,
    thicknessMeters: mountPlateHeight,
    shape: params.topShape === 'round' || params.topShape === 'oval' ? 'round' : 'rounded-rectangle',
    cornerRadiusMeters: Math.min(spiderWidth, spiderDepth) * 0.2,
    bevelMeters: Math.min(0.003, mountPlateHeight * 0.2),
    lod,
    style,
    yBottomMeters: columnTopY,
  });

  assembly.addPart({
    partId: 'support-spider-plate',
    parentId: 'pedestal-column',
    label: 'Under-Top Mounting Plate',
    materialSlot: params.hasHardware ? 'hardware' : 'structure',
    material: params.hasHardware ? hardwareMaterial : structureMaterial,
    mesh: spiderMesh,
  });

  // Optional circular tubular bar footrest ring
  buildFootrestRingAssembly(ctx, baseRadius, shaftRadius);

  // Ground contact ring points around the circular foot
  const contactR = baseRadius * 0.92;
  const contacts: readonly VectorTuple[] = [
    [contactR, 0, 0],
    [-contactR, 0, 0],
    [0, 0, contactR],
    [0, 0, -contactR],
  ];
  for (const pt of contacts) {
    assembly.addGroundContact(pt);
  }
}

function buildTrestleBase(ctx: TableBaseBuildContext): void {
  const {
    assembly,
    params,
    lod,
    style,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  } = ctx;

  const trestleX = params.widthMeters * 0.5 - params.legInsetMeters;
  const footDepth = Math.max(0.2, params.depthMeters - params.legInsetMeters * 2);
  const postW = params.legWidthMeters;
  const footHeight = Math.min(0.055, Math.max(0.032, postW * 0.72));
  const bolsterHeight = Math.min(0.052, Math.max(0.03, postW * 0.68));
  const isRound = params.legProfile === 'round';
  const isTapered = params.legProfile === 'tapered';
  const columnHeight = Math.max(0.06, legHeightMeters - footHeight - bolsterHeight);
  const columnSpanZ = footDepth * 0.34;

  const hardwareMeshes: MeshData[] = [];
  const sideEntries: readonly { id: string; label: string; x: number }[] = [
    { id: 'trestle-left', label: 'Left Trestle Frame', x: -trestleX },
    { id: 'trestle-right', label: 'Right Trestle Frame', x: trestleX },
  ];

  for (const side of sideEntries) {
    const footSled = translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: postW * 1.15,
        depthMeters: footDepth,
        thicknessMeters: footHeight,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: postW * 0.25,
        bevelMeters: Math.min(0.004, footHeight * 0.16),
        lod,
        style,
        yBottomMeters: 0,
      }),
      side.x,
      0,
      0,
    );

    const upperBolster = translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: postW * 1.15,
        depthMeters: footDepth * 0.94,
        thicknessMeters: bolsterHeight,
        shape: 'rectangle',
        bevelMeters: Math.min(0.003, bolsterHeight * 0.15),
        lod,
        style,
        yBottomMeters: legHeightMeters - bolsterHeight,
      }),
      side.x,
      0,
      0,
    );

    const frontColumn = buildTaperedPostMesh({
      bottomWidthMeters: isTapered ? postW * params.legTaperRatio : postW,
      bottomDepthMeters: isTapered ? postW * params.legTaperRatio : postW,
      topWidthMeters: postW,
      topDepthMeters: postW,
      heightMeters: columnHeight,
      bottomCenterX: side.x,
      bottomCenterZ: columnSpanZ,
      topCenterX: side.x,
      topCenterZ: columnSpanZ * 0.72,
      yBottomMeters: footHeight,
      isRound,
      lod,
      style,
    });

    const backColumn = buildTaperedPostMesh({
      bottomWidthMeters: isTapered ? postW * params.legTaperRatio : postW,
      bottomDepthMeters: isTapered ? postW * params.legTaperRatio : postW,
      topWidthMeters: postW,
      topDepthMeters: postW,
      heightMeters: columnHeight,
      bottomCenterX: side.x,
      bottomCenterZ: -columnSpanZ,
      topCenterX: side.x,
      topCenterZ: -columnSpanZ * 0.72,
      yBottomMeters: footHeight,
      isRound,
      lod,
      style,
    });

    assembly.addPart({
      partId: side.id,
      parentId: 'tabletop',
      label: side.label,
      materialSlot: 'structure',
      material: structureMaterial,
      mesh: mergeMeshes([footSled, upperBolster, frontColumn, backColumn]),
      pivot: [side.x, 0, 0],
    });

    assembly.addGroundContact([side.x, 0, footDepth * 0.45]);
    assembly.addGroundContact([side.x, 0, -footDepth * 0.45]);

    if (params.hasHardware && lod < 2) {
      const boltSize = Math.max(0.016, postW * 0.36);
      const boltPlate = translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: postW * 1.28,
          depthMeters: boltSize,
          thicknessMeters: boltSize,
          shape: 'rectangle',
          bevelMeters: 0.0015,
          lod,
          style,
          yBottomMeters: legHeightMeters * 0.28,
        }),
        side.x,
        0,
        0,
      );
      hardwareMeshes.push(boltPlate);
    }
  }

  const beamSpan = Math.max(0.08, trestleX * 2 + (params.hasCrossbar ? postW * 1.4 : -postW * 0.2));
  const beamHeight = Math.max(0.04, postW * 0.85);
  const beamDepth = Math.max(0.032, postW * 0.58);
  const beamY = legHeightMeters * 0.26;

  const stretcherBeam = buildExtrudedPanelMesh({
    widthMeters: beamSpan,
    depthMeters: beamDepth,
    thicknessMeters: beamHeight,
    shape: 'rectangle',
    bevelMeters: Math.min(0.003, beamDepth * 0.12),
    lod,
    style,
    yBottomMeters: beamY,
  });

  assembly.addPart({
    partId: 'support-trestle-stretcher',
    parentId: 'tabletop',
    label: 'Trestle Stretcher Beam',
    materialSlot: 'structure',
    material: structureMaterial,
    mesh: stretcherBeam,
  });

  if (hardwareMeshes.length > 0) {
    assembly.addPart({
      partId: 'hardware-trestle-bolts',
      parentId: 'tabletop',
      label: 'Trestle Gussets & Bolts',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

function buildMonoblockPlasticBase(ctx: TableBaseBuildContext): void {
  const {
    assembly,
    params,
    lod,
    style,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  } = ctx;

  // Flush injection-molded hollow perimeter skirt hugging the tabletop contour
  const skirtHeight = Math.min(0.056, Math.max(0.034, legHeightMeters * 0.078));
  if (params.hasApron) {
    const skirtMesh = buildHollowContourSkirtMesh({
      widthMeters: Math.max(0.1, params.widthMeters - params.bevelMeters * 1.1),
      depthMeters: Math.max(0.1, params.depthMeters - params.bevelMeters * 1.1),
      heightMeters: skirtHeight,
      wallThicknessMeters: 0.015,
      shape: params.topShape,
      cornerRadiusMeters:
        params.topShape === 'rounded-rectangle'
          ? Math.max(0.008, params.cornerRadiusMeters - params.bevelMeters * 0.5)
          : 0,
      lod,
      style,
      yBottomMeters: legHeightMeters - skirtHeight,
    });

    assembly.addPart({
      partId: 'apron-monoblock-skirt',
      parentId: 'tabletop',
      label: 'Molded Perimeter Skirt',
      materialSlot: 'structure',
      material: structureMaterial,
      mesh: skirtMesh,
    });
  }

  // 4 splayed, tapered monoblock corner legs with molded upper knee collars
  const centers = computeTableLegCenters(params);
  const topWidth = Math.max(0.036, params.legWidthMeters);
  const bottomWidth = Math.max(0.022, topWidth * params.legTaperRatio);
  const footPlugH = params.hasHardware && lod < 2 ? Math.min(0.01, legHeightMeters * 0.022) : 0;
  const isRetroFuturist = ctx.designStyle === 'atompunk';
  const effectiveTilt = isRetroFuturist ? Math.max(params.legTiltDegrees, 5.5) : Math.max(params.legTiltDegrees, 3.0);
  const tiltRad = degreesToRadians(effectiveTilt);
  const splayDistance = Math.tan(tiltRad) * (legHeightMeters - footPlugH);

  const hardwareMeshes: MeshData[] = [];
  const topCenters: (readonly [number, number])[] = [];

  for (let i = 0; i < centers.length; i += 1) {
    const center = centers[i];
    const legId = LEG_NAMES[i];
    const legLabel = LEG_LABELS[i];
    if (!center || !legId || !legLabel) continue;

    const [tx, tz] = center;
    topCenters.push([tx, tz]);
    const radialDist = Math.hypot(tx, tz) || 1;
    const dirX = tx / radialDist;
    const dirZ = tz / radialDist;
    const bx = tx + dirX * splayDistance;
    const bz = tz + dirZ * splayDistance;

    const legPieces: MeshData[] = [];
    if (isRetroFuturist) {
      legPieces.push(
        buildTaperedChromeConeFootMesh({
          topPosition: [tx, legHeightMeters, tz],
          bottomPosition: [bx, 0, bz],
          topRadiusMeters: Math.max(0.018, topWidth * 0.58),
          bottomRadiusMeters: Math.max(0.009, topWidth * 0.25),
          lod,
          style,
        }),
      );
    } else {
      // Main tapered molded leg shaft
      const shaft = buildTaperedPostMesh({
        bottomWidthMeters: bottomWidth,
        bottomDepthMeters: bottomWidth,
        topWidthMeters: topWidth,
        topDepthMeters: topWidth,
        heightMeters: legHeightMeters - footPlugH,
        bottomCenterX: bx,
        bottomCenterZ: bz,
        topCenterX: tx,
        topCenterZ: tz,
        yBottomMeters: footPlugH,
        isRound: params.topShape === 'round' || params.topShape === 'oval',
        lod,
        style,
      });
      legPieces.push(shaft);

      // Flared injection-molded upper socket gusset blending leg into skirt (LOD0/1)
      if (lod < 2) {
        const collarH = Math.min(0.085, legHeightMeters * 0.14);
        const frac = collarH / Math.max(0.1, legHeightMeters - footPlugH);
        const collarBotX = tx + (bx - tx) * frac;
        const collarBotZ = tz + (bz - tz) * frac;
        const collar = buildTaperedPostMesh({
          bottomWidthMeters: topWidth * 1.06,
          bottomDepthMeters: topWidth * 1.06,
          topWidthMeters: topWidth * 1.34,
          topDepthMeters: topWidth * 1.34,
          heightMeters: collarH,
          bottomCenterX: collarBotX,
          bottomCenterZ: collarBotZ,
          topCenterX: tx,
          topCenterZ: tz,
          yBottomMeters: legHeightMeters - collarH,
          isRound: params.topShape === 'round' || params.topShape === 'oval',
          lod,
          style,
        });
        legPieces.push(collar);
      }
    }

    assembly.addPart({
      partId: legId,
      parentId: 'tabletop',
      label: legLabel,
      materialSlot: isRetroFuturist ? 'hardware' : 'structure',
      material: isRetroFuturist ? hardwareMaterial : structureMaterial,
      mesh: mergeMeshes(legPieces),
      pivot: [bx, 0, bz],
    });

    assembly.addGroundContact([bx, 0, bz]);

    if (params.hasHardware && lod < 2) {
      hardwareMeshes.push(
        translateMesh(
          buildFootGlide(
            bottomWidth * 0.96,
            footPlugH,
            params.topShape === 'round' || params.topShape === 'oval',
            lod,
            style,
          ),
          bx,
          0,
          bz,
        ),
      );
    }
  }

  // Optional molded underside stiffening X-ribs (when hasCrossbar is enabled)
  if (params.hasCrossbar && lod < 2 && topCenters.length === 4) {
    const fl = topCenters[0];
    const fr = topCenters[1];
    const bl = topCenters[2];
    const br = topCenters[3];
    if (fl && fr && bl && br) {
      const ribY = legHeightMeters - Math.min(0.024, skirtHeight * 0.55);
      const ribA = buildStrutMesh({
        start: [fl[0], ribY, fl[1]],
        end: [br[0], ribY, br[1]],
        widthMeters: 0.014,
        depthMeters: 0.028,
        isRound: false,
        lod,
        style,
      });
      const ribB = buildStrutMesh({
        start: [fr[0], ribY, fr[1]],
        end: [bl[0], ribY, bl[1]],
        widthMeters: 0.014,
        depthMeters: 0.028,
        isRound: false,
        lod,
        style,
      });
      assembly.addPart({
        partId: 'support-molded-ribs',
        parentId: 'tabletop',
        label: 'Underside Molded Ribs',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: mergeMeshes([ribA, ribB]),
      });
    }
  }

  // Iconic central umbrella-hole grommet cap on top surface (within 1.5 mm of heightMeters)
  if (params.hasHardware && lod < 2) {
    const capH = 0.0016;
    const umbrellaCap = buildExtrudedPanelMesh({
      widthMeters: 0.056,
      depthMeters: 0.056,
      thicknessMeters: capH + 0.004,
      shape: 'round',
      bevelMeters: 0.001,
      lod,
      style,
      yBottomMeters: params.heightMeters - 0.004,
    });
    hardwareMeshes.push(umbrellaCap);
  }

  if (hardwareMeshes.length > 0) {
    assembly.addPart({
      partId: 'hardware-monoblock-caps',
      parentId: 'tabletop',
      label: 'Umbrella Cap & Foot Plugs',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

function buildFoldingXBase(ctx: TableBaseBuildContext): void {
  const {
    assembly,
    params,
    lod,
    style,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  } = ctx;

  const frameX = params.widthMeters * 0.5 - params.legInsetMeters;
  const halfTopZ = Math.max(0.06, (params.depthMeters - params.legInsetMeters * 2) * 0.5);
  const halfFootZ = halfTopZ * 1.04;
  const barW = Math.max(0.016, Math.min(0.055, params.legWidthMeters));
  const isRound = params.legProfile === 'round';
  const barDepth = isRound ? barW : Math.max(0.014, barW * 0.58);
  const railH = Math.min(0.024, Math.max(0.015, barW * 0.72));
  const capH = params.hasHardware && lod < 2 ? Math.min(0.014, legHeightMeters * 0.022) : 0;
  const topAnchorY = legHeightMeters - railH * 0.45;
  const spanZTotal = halfFootZ + halfTopZ;
  const approxDiagLen = Math.hypot(spanZTotal, Math.max(0.1, topAnchorY));
  // Keep tilted strut cross-section strictly above Y=0 while flat ground shoes rest flush at Y=0.
  const strutDropY = (barW * 0.55) * (spanZTotal / Math.max(0.1, approxDiagLen));
  const strutStartY = Math.max(capH, strutDropY + 0.002);
  const pivotY = strutStartY + (topAnchorY - strutStartY) * 0.5;
  const xOffset = (isRound ? barW : barDepth) * 0.54;

  const hardwareMeshes: MeshData[] = [];
  const railMeshes: MeshData[] = [];

  const sides: readonly { readonly id: string; readonly label: string; readonly sign: -1 | 1 }[] = [
    { id: 'leg-fold-left', label: 'Left Folding X-Frame', sign: -1 },
    { id: 'leg-fold-right', label: 'Right Folding X-Frame', sign: 1 },
  ];

  for (const side of sides) {
    const sx = side.sign * frameX;
    const outerX = sx + side.sign * xOffset;
    const innerX = sx - side.sign * xOffset;

    // Two crossing diagonal scissor bars offset cleanly in X so they articulate around the central pivot
    const diagA = buildStrutMesh({
      start: [outerX, strutStartY, -halfFootZ],
      end: [outerX, topAnchorY, halfTopZ],
      widthMeters: barDepth,
      depthMeters: barW,
      isRound,
      lod,
      style,
    });
    const diagB = buildStrutMesh({
      start: [innerX, strutStartY, halfFootZ],
      end: [innerX, topAnchorY, -halfTopZ],
      widthMeters: barDepth,
      depthMeters: barW,
      isRound,
      lod,
      style,
    });

    const sideMeshes: MeshData[] = [diagA, diagB];
    const footShoeH = strutStartY + 0.004;
    const capWidth = Math.max(0.02, barW * 1.12);
    const shoeA = translateMesh(buildFootGlide(capWidth, footShoeH, isRound, lod, style), outerX, 0, -halfFootZ);
    const shoeB = translateMesh(buildFootGlide(capWidth, footShoeH, isRound, lod, style), innerX, 0, halfFootZ);

    if (params.hasHardware && lod < 2) {
      hardwareMeshes.push(shoeA, shoeB);
    } else {
      sideMeshes.push(shoeA, shoeB);
    }

    assembly.addPart({
      partId: side.id,
      parentId: 'tabletop',
      label: side.label,
      materialSlot: 'structure',
      material: structureMaterial,
      mesh: mergeMeshes(sideMeshes),
      pivot: [sx, pivotY, 0],
    });

    // Under-top folding hinge track rail
    railMeshes.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: Math.max(0.026, barW * 1.45),
          depthMeters: halfTopZ * 2 + barW,
          thicknessMeters: railH,
          shape: 'rectangle',
          bevelMeters: 0.0015,
          lod,
          style,
          yBottomMeters: legHeightMeters - railH,
        }),
        sx,
        0,
        0,
      ),
    );

    assembly.addGroundContact([outerX, 0, -halfFootZ]);
    assembly.addGroundContact([innerX, 0, halfFootZ]);

    if (params.hasHardware && lod < 2) {
      // Central hinge pivot bolt passing cleanly across both crossing struts
      hardwareMeshes.push(
        buildStrutMesh({
          start: [sx - xOffset * 2.1, pivotY, 0],
          end: [sx + xOffset * 2.1, pivotY, 0],
          widthMeters: Math.max(0.01, barW * 0.42),
          isRound: true,
          lod,
          style,
        }),
      );
    }
  }

  // Under-top hinge guide rails
  assembly.addPart({
    partId: 'support-fold-rails',
    parentId: 'tabletop',
    label: 'Folding Hinge Tracks',
    materialSlot: 'structure',
    material: structureMaterial,
    mesh: mergeMeshes(railMeshes),
  });

  // Transverse tie-bars connecting left and right folding scissor frames
  const tieBars: MeshData[] = [];
  const lowerFrac = 0.24;
  const lowerY = capH + (topAnchorY - capH) * lowerFrac;
  const lowerZ = halfFootZ * (1 - lowerFrac * 2);

  tieBars.push(
    buildStrutMesh({
      start: [-(frameX + xOffset), lowerY, -lowerZ],
      end: [frameX + xOffset, lowerY, -lowerZ],
      widthMeters: barDepth * 0.85,
      depthMeters: barW * 0.85,
      isRound,
      lod,
      style,
    }),
  );

  if (params.hasCrossbar && lod < 2) {
    tieBars.push(
      buildStrutMesh({
        start: [-(frameX - xOffset), lowerY, lowerZ],
        end: [frameX - xOffset, lowerY, lowerZ],
        widthMeters: barDepth * 0.85,
        depthMeters: barW * 0.85,
        isRound,
        lod,
        style,
      }),
      // Upper crossbar brace under the hinge track
      buildStrutMesh({
        start: [-frameX, topAnchorY - railH * 0.2, 0],
        end: [frameX, topAnchorY - railH * 0.2, 0],
        widthMeters: barDepth * 0.8,
        depthMeters: barW * 0.8,
        isRound,
        lod,
        style,
      }),
    );
  }

  assembly.addPart({
    partId: 'support-fold-tiebars',
    parentId: 'tabletop',
    label: 'Folding Cross Tie-Bars',
    materialSlot: 'structure',
    material: structureMaterial,
    mesh: mergeMeshes(tieBars),
  });

  if (hardwareMeshes.length > 0) {
    assembly.addPart({
      partId: 'hardware-fold-pivots',
      parentId: 'tabletop',
      label: 'Pivot Bolts & Rubber Feet',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

function buildBistroClawBase(ctx: TableBaseBuildContext): void {
  const {
    assembly,
    params,
    lod,
    style,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  } = ctx;

  const minHalfSpan = Math.min(params.widthMeters, params.depthMeters) * 0.5;
  const baseRadius = Math.max(0.18, Math.min(minHalfSpan * 0.94, minHalfSpan * params.pedestalRadiusRatio));
  const shaftRadius = Math.max(0.026, Math.min(baseRadius * 0.22, 0.052));
  const mountPlateH = Math.min(0.02, legHeightMeters * 0.04);
  const columnTopY = legHeightMeters - mountPlateH;
  const padH = params.hasHardware && lod < 2 ? 0.01 : 0;
  const hubBaseY = Math.min(0.085, legHeightMeters * 0.14);
  const segs = resolveCurveSegments(28, lod, style, 10);

  const isRetroFuturist = ctx.designStyle === 'atompunk';
  const columnMesh = isRetroFuturist
    ? buildSpunTrumpetBaseMesh({
        bottomRadiusMeters: shaftRadius * 1.9,
        waistRadiusMeters: shaftRadius * 0.96,
        topRadiusMeters: shaftRadius * 2.1,
        heightMeters: columnTopY - hubBaseY * 0.55,
        yBottomMeters: hubBaseY * 0.55,
        lod,
        style,
      })
    : buildRevolutionSurfaceMesh({
        profile: [
          { y: hubBaseY * 0.55, radius: shaftRadius * 1.4 },
          { y: hubBaseY, radius: shaftRadius * 1.85 },
          { y: hubBaseY * 1.55, radius: shaftRadius * 1.32 },
          { y: hubBaseY * 2.1, radius: shaftRadius * 1.05 },
          { y: columnTopY * 0.45, radius: shaftRadius * 0.96 },
          { y: columnTopY * 0.82, radius: shaftRadius * 1.04 },
          { y: columnTopY * 0.89, radius: shaftRadius * 1.48 },
          { y: columnTopY * 0.95, radius: shaftRadius * 1.18 },
          { y: columnTopY, radius: shaftRadius * 1.65 },
        ],
        radialSegments: segs,
        capBottom: true,
        capTop: true,
        uRepeat: 2,
      });

  assembly.addPart({
    partId: 'pedestal-column',
    parentId: 'tabletop',
    label: isRetroFuturist ? 'Space-Age Chrome Bistro Column' : 'Cast-Iron Bistro Column',
    materialSlot: isRetroFuturist ? 'hardware' : 'structure',
    material: isRetroFuturist ? hardwareMaterial : structureMaterial,
    mesh: columnMesh,
    pivot: [0, 0, 0],
  });

  // 4 arched cast-iron spider claw feet radiating outward to floor leveling pads
  const hardwareMeshes: MeshData[] = [];
  const clawWidth = Math.max(0.024, shaftRadius * 0.88);
  const clawDepth = Math.max(0.022, shaftRadius * 0.78);
  const archStartY = hubBaseY * 1.25;
  const toeY = padH + clawDepth * 0.65;
  const archMidY = Math.max(toeY + 0.012, hubBaseY * 0.78);

  for (let i = 0; i < 4; i += 1) {
    const theta = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const midR = baseRadius * 0.56;
    const endR = baseRadius;

    const upperArch = buildStrutMesh({
      start: [cosT * (shaftRadius * 0.6), archStartY, -sinT * (shaftRadius * 0.6)],
      end: [cosT * midR, archMidY, -sinT * midR],
      widthMeters: clawWidth * 1.08,
      depthMeters: clawDepth * 1.15,
      isRound: isRetroFuturist,
      lod,
      style,
    });
    const lowerArch = buildStrutMesh({
      start: [cosT * midR, archMidY, -sinT * midR],
      end: [cosT * endR, toeY, -sinT * endR],
      widthMeters: clawWidth * 0.92,
      depthMeters: clawDepth * 0.92,
      isRound: isRetroFuturist,
      lod,
      style,
    });
    const footPad = translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: clawWidth * 1.35,
        depthMeters: clawWidth * 1.35,
        thicknessMeters: Math.max(0.016, toeY - padH),
        shape: 'round',
        bevelMeters: 0.002,
        lod,
        style,
        yBottomMeters: padH,
      }),
      cosT * endR,
      0,
      -sinT * endR,
    );

    assembly.addPart({
      partId: `claw-foot-0${i + 1}`,
      parentId: 'pedestal-column',
      label: `Cast-Iron Claw Foot ${i + 1}`,
      materialSlot: isRetroFuturist ? 'hardware' : 'structure',
      material: isRetroFuturist ? hardwareMaterial : structureMaterial,
      mesh: mergeMeshes([upperArch, lowerArch, footPad]),
      pivot: [cosT * endR, 0, -sinT * endR],
    });

    assembly.addGroundContact([cosT * endR, 0, -sinT * endR]);

    if (params.hasHardware && lod < 2) {
      hardwareMeshes.push(
        translateMesh(
          buildFootGlide(clawWidth * 1.22, padH, true, lod, style),
          cosT * endR,
          0,
          -sinT * endR,
        ),
      );
    }
  }

  // Under-top 4-arm spider mounting cross
  const spiderSpan = Math.min(Math.min(params.widthMeters, params.depthMeters) * 0.62, baseRadius * 1.9);
  const spiderBarW = Math.max(0.028, shaftRadius * 0.95);
  const spiderArmA = buildExtrudedPanelMesh({
    widthMeters: spiderSpan,
    depthMeters: spiderBarW,
    thicknessMeters: mountPlateH,
    shape: 'rounded-rectangle',
    cornerRadiusMeters: spiderBarW * 0.25,
    bevelMeters: 0.002,
    lod,
    style,
    yBottomMeters: columnTopY,
  });
  const spiderArmB = buildExtrudedPanelMesh({
    widthMeters: spiderBarW,
    depthMeters: spiderSpan,
    thicknessMeters: mountPlateH,
    shape: 'rounded-rectangle',
    cornerRadiusMeters: spiderBarW * 0.25,
    bevelMeters: 0.002,
    lod,
    style,
    yBottomMeters: columnTopY,
  });

  assembly.addPart({
    partId: 'support-spider-plate',
    parentId: 'pedestal-column',
    label: 'Cast-Iron Spider Mount',
    materialSlot: 'structure',
    material: structureMaterial,
    mesh: mergeMeshes([spiderArmA, spiderArmB]),
  });

  // Optional circular bar footrest ring (for tall high-top pub / bistro bar tables!)
  buildFootrestRingAssembly(ctx, baseRadius, shaftRadius);

  // Decorative hardware collar ring around pedestal neck + leveling glides
  if (params.hasHardware && lod < 2) {
    hardwareMeshes.push(
      buildTubularRingMesh({
        yCenterMeters: columnTopY * 0.89,
        majorRadiusMeters: shaftRadius * 1.44,
        tubeRadiusMeters: Math.max(0.006, shaftRadius * 0.16),
        radialSegments: resolveCurveSegments(20, lod, style, 10),
        tubeSegments: 6,
      }),
    );
    assembly.addPart({
      partId: 'hardware-bistro-trim',
      parentId: 'pedestal-column',
      label: 'Leveling Glides & Collar Ring',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

function buildHairpinBase(ctx: TableBaseBuildContext): void {
  const {
    assembly,
    params,
    lod,
    style,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  } = ctx;

  const centers = computeTableLegCenters(params);
  const rodDiam = Math.max(0.01, Math.min(0.022, params.legWidthMeters * 0.56));
  const plateH = Math.min(0.008, legHeightMeters * 0.02);
  const footPadH = params.hasHardware && lod < 2 ? 0.008 : 0;
  const effectiveTilt = Math.max(params.legTiltDegrees, 3.5);
  const tiltRad = degreesToRadians(effectiveTilt);
  const splayDistance = Math.tan(tiltRad) * (legHeightMeters - footPadH);
  const prongHalfSpread = Math.max(0.024, Math.min(0.044, params.legWidthMeters * 1.35));

  const hardwareMeshes: MeshData[] = [];
  const topPositions: (readonly [number, number])[] = [];
  const bottomPositions: (readonly [number, number])[] = [];

  for (let i = 0; i < centers.length; i += 1) {
    const center = centers[i];
    const legId = LEG_NAMES[i];
    const legLabel = LEG_LABELS[i];
    if (!center || !legId || !legLabel) continue;

    const [tx, tz] = center;
    const radialDist = Math.hypot(tx, tz) || 1;
    const dirX = tx / radialDist;
    const dirZ = tz / radialDist;
    // Tangent perpendicular to radial vector in XZ for the twin V-rod spread
    const tanX = -dirZ;
    const tanZ = dirX;

    const bx = tx + dirX * splayDistance;
    const bz = tz + dirZ * splayDistance;
    topPositions.push([tx, tz]);
    bottomPositions.push([bx, bz]);

    const rodTopY = legHeightMeters - plateH * 0.5;
    const shoeBaseH = Math.max(footPadH, 0.005);
    const rodBotY = shoeBaseH + rodDiam * 0.58;

    const rodLeft = buildStrutMesh({
      start: [tx + tanX * prongHalfSpread, rodTopY, tz + tanZ * prongHalfSpread],
      end: [bx + tanX * (rodDiam * 0.65), rodBotY, bz + tanZ * (rodDiam * 0.65)],
      widthMeters: rodDiam,
      isRound: true,
      lod,
      style,
    });
    const rodRight = buildStrutMesh({
      start: [tx - tanX * prongHalfSpread, rodTopY, tz - tanZ * prongHalfSpread],
      end: [bx - tanX * (rodDiam * 0.65), rodBotY, bz - tanZ * (rodDiam * 0.65)],
      widthMeters: rodDiam,
      isRound: true,
      lod,
      style,
    });
    // Compact bottom U-loop weld connecting the twin rods cleanly at foot level
    const bottomBend = buildStrutMesh({
      start: [bx + tanX * (rodDiam * 0.7), rodBotY, bz + tanZ * (rodDiam * 0.7)],
      end: [bx - tanX * (rodDiam * 0.7), rodBotY, bz - tanZ * (rodDiam * 0.7)],
      widthMeters: rodDiam * 1.05,
      isRound: true,
      lod,
      style,
    });

    assembly.addPart({
      partId: legId,
      parentId: 'tabletop',
      label: `Hairpin ${legLabel}`,
      materialSlot: 'structure',
      material: structureMaterial,
      mesh: mergeMeshes([rodLeft, rodRight, bottomBend]),
      pivot: [bx, 0, bz],
    });

    assembly.addGroundContact([bx, 0, bz]);

    // Corner mounting steel plates + protective floor caps
    const plateSize = Math.max(0.075, prongHalfSpread * 2.5);
    const mountPlate = translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: plateSize,
        depthMeters: plateSize,
        thicknessMeters: plateH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: plateSize * 0.14,
        bevelMeters: 0.001,
        lod,
        style,
        yBottomMeters: legHeightMeters - plateH,
      }),
      tx,
      0,
      tz,
    );
    const footCapH = shoeBaseH + rodDiam * 0.25;
    if (params.hasHardware && lod < 2) {
      hardwareMeshes.push(
        mountPlate,
        translateMesh(buildFootGlide(rodDiam * 2.2, footCapH, true, lod, style), bx, 0, bz),
      );
    } else {
      // Still anchor the legs cleanly onto the floor when hardware is toggled off
      const minimalFoot = translateMesh(
        buildFootGlide(rodDiam * 1.9, footCapH, true, lod, style),
        bx,
        0,
        bz,
      );
      hardwareMeshes.push(minimalFoot);
    }
  }

  // Optional slim welded angle-iron under-frame apron
  if (params.hasApron && topPositions.length === 4) {
    const fl = topPositions[0];
    const fr = topPositions[1];
    const bl = topPositions[2];
    const br = topPositions[3];
    if (fl && fr && bl && br) {
      const railY = legHeightMeters - plateH - rodDiam * 0.75;
      const frameBars = [
        buildStrutMesh({ start: [fl[0], railY, fl[1]], end: [fr[0], railY, fr[1]], widthMeters: rodDiam * 1.35, isRound: false, lod, style }),
        buildStrutMesh({ start: [bl[0], railY, bl[1]], end: [br[0], railY, br[1]], widthMeters: rodDiam * 1.35, isRound: false, lod, style }),
        buildStrutMesh({ start: [fl[0], railY, fl[1]], end: [bl[0], railY, bl[1]], widthMeters: rodDiam * 1.35, isRound: false, lod, style }),
        buildStrutMesh({ start: [fr[0], railY, fr[1]], end: [br[0], railY, br[1]], widthMeters: rodDiam * 1.35, isRound: false, lod, style }),
      ];
      assembly.addPart({
        partId: 'apron-hairpin-frame',
        parentId: 'tabletop',
        label: 'Welded Steel Perimeter Frame',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: mergeMeshes(frameBars),
      });
    }
  }

  // Optional lower wireframe H-stretcher rod
  if (params.hasCrossbar && lod < 2 && topPositions.length === 4 && bottomPositions.length === 4) {
    const flT = topPositions[0];
    const frT = topPositions[1];
    const blT = topPositions[2];
    const flB = bottomPositions[0];
    const frB = bottomPositions[1];
    const blB = bottomPositions[2];
    if (flT && frT && blT && flB && frB && blB) {
      const frac = 0.25;
      const barY = legHeightMeters * frac;
      const lx = flB[0] + (flT[0] - flB[0]) * frac;
      const rx = frB[0] + (frT[0] - frB[0]) * frac;
      const fz = flB[1] + (flT[1] - flB[1]) * frac;
      const bz = blB[1] + (blT[1] - blB[1]) * frac;
      const stretcherMeshes = [
        buildStrutMesh({ start: [lx, barY, fz], end: [lx, barY, bz], widthMeters: rodDiam, isRound: true, lod, style }),
        buildStrutMesh({ start: [rx, barY, fz], end: [rx, barY, bz], widthMeters: rodDiam, isRound: true, lod, style }),
        buildStrutMesh({ start: [lx, barY, 0], end: [rx, barY, 0], widthMeters: rodDiam, isRound: true, lod, style }),
      ];
      assembly.addPart({
        partId: 'support-hairpin-stretcher',
        parentId: 'tabletop',
        label: 'Steel Rod Stretcher',
        materialSlot: 'structure',
        material: structureMaterial,
        mesh: mergeMeshes(stretcherMeshes),
      });
    }
  }

  if (hardwareMeshes.length > 0) {
    assembly.addPart({
      partId: 'hardware-hairpin-plates',
      parentId: 'tabletop',
      label: 'Corner Plates & Floor Caps',
      materialSlot: params.hasHardware ? 'hardware' : 'structure',
      material: params.hasHardware ? hardwareMaterial : structureMaterial,
      mesh: mergeMeshes(hardwareMeshes),
    });
  }
}

export function buildTableBase(ctx: TableBaseBuildContext): void {
  // Touch sub-seed for deterministic hardware/base identity without altering structural coordinates.
  createComponentRng(ctx.seed, TABLE_GENERATOR_ID, TABLE_GENERATOR_VERSION, 'base.finish');

  switch (ctx.params.baseStyle) {
    case 'four-legs':
      buildFourLegsBase(ctx);
      return;
    case 'pedestal':
      buildPedestalBase(ctx);
      return;
    case 'trestle':
      buildTrestleBase(ctx);
      return;
    case 'monoblock-plastic':
      buildMonoblockPlasticBase(ctx);
      return;
    case 'folding-x':
      buildFoldingXBase(ctx);
      return;
    case 'bistro-claw':
      buildBistroClawBase(ctx);
      return;
    case 'hairpin':
      buildHairpinBase(ctx);
      return;
  }
}
