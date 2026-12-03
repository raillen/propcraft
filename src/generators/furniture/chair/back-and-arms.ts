import {
  degreesToRadians,
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
  PartMaterialSpec,
} from '../../../model/assets/contract';
import type { DesignStyleId } from '../../../model/design-styles/contract';
import type { ChairParameters } from '../../../model/families/furniture/chair';
import type { AssemblyBuilder } from '../../shared/assembly';
import { buildCushionLoftMesh, buildCurvedPanelLoftMesh } from '../../shared/loft';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import {
  buildAmberLightClusterMesh,
  createRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

export interface ChairUpperContext {
  readonly params: ChairParameters;
  readonly seatBottomY: number;
  readonly seatTopY: number;
  readonly backPivotY: number;
  readonly backPivotZ: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly designStyle: DesignStyleId;
  readonly frameMaterial: PartMaterialSpec;
  readonly seatMaterial: PartMaterialSpec;
  readonly upholsteryMaterial: PartMaterialSpec;
  readonly hardwareMaterial: PartMaterialSpec;
}

function tiltAndPlaceBackMesh(
  localMesh: MeshData,
  tiltRad: number,
  pivotY: number,
  pivotZ: number,
): MeshData {
  // Negative X rotation tilts +Y backrest rearward toward -Z while keeping +Z front normal tilted gently upward.
  const tilted = rotateMeshEulerXYZ(localMesh, -tiltRad, 0, 0);
  return translateMesh(tilted, 0, pivotY, pivotZ);
}

export function buildChairBackrestAssembly(
  builder: AssemblyBuilder,
  ctx: ChairUpperContext,
): void {
  const {
    params,
    backPivotY,
    backPivotZ,
    lod,
    style,
    frameMaterial,
    seatMaterial,
    upholsteryMaterial,
  } = ctx;

  const tiltRad = degreesToRadians(params.backTiltDegrees);
  const backH = params.backHeightMeters;
  const backW = params.seatWidthMeters * 0.94;
  const isMetal =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';
  const stileW = Math.min(0.036, Math.max(0.018, params.legWidthMeters * 0.82));
  const stileX = backW * 0.5 - stileW * 0.55;
  const localOverlapY = -0.032; // Anchors cleanly inside rear seat frame regardless of tilt angle

  const useCentralSpine =
    params.baseStyle === 'pedestal' &&
    (params.backStyle === 'curved-shell' || params.backStyle === 'gaming-bucket');
  const usesOwnBackSupport =
    params.backStyle === 'open-frame' ||
    params.backStyle === 'sling-canvas' ||
    params.backStyle === 'gaming-bucket';

  if (useCentralSpine && params.backStyle !== 'gaming-bucket') {
    // Sculpted ergonomic J-spine rising from under seat center up behind the lumbar shell
    const spinePath = buildFilletedPolyline({
      points: [
        [0, -0.045, 0.08],
        [0, -0.04, -0.02],
        [0, backH * 0.42, -0.035],
        [0, backH * 0.72, -0.018],
      ],
      bendRadiusMeters: 0.048,
      segmentsPerBend: lod === 2 ? 3 : 5,
    });
    const spineMesh = buildSweepTubeMesh({
      path: spinePath,
      radiusXMeters: 0.022,
      radiusYMeters: 0.012,
      crossSection: 'rounded-rect',
      capEnds: true,
      lod,
      style,
    });
    builder.addPart({
      partId: 'back-support-center',
      parentId: 'seat',
      label: 'Central Backrest Spine',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: tiltAndPlaceBackMesh(spineMesh, tiltRad, backPivotY, backPivotZ),
    });
  } else if (!usesOwnBackSupport) {
    // Twin rear backrest stiles (back-support-left / back-support-right)
    const isCurvedShell = params.backStyle === 'curved-shell';
    const stileTopY = isCurvedShell ? backH * 0.72 : backH - 0.008;
    const effectiveStileX = isCurvedShell ? backW * 0.28 : stileX;
    // Match exact rear surface Z of curved shell at s = effectiveStileX / (backW * 0.5) so uprights sit flush with zero gap
    const shellCurveD = Math.min(0.068, backW * 1.02 * 0.14);
    const sNorm = effectiveStileX / Math.max(backW * 0.51, 0.05);
    const stileZ = isCurvedShell
      ? shellCurveD * sNorm * sNorm - shellCurveD * 0.28 - stileW * 0.45
      : 0;
    const leftStile = buildStrutMesh({
      start: [-effectiveStileX, localOverlapY, stileZ],
      end: [-effectiveStileX, stileTopY, stileZ],
      widthMeters: stileW,
      depthMeters: isMetal ? stileW : stileW * 0.82,
      isRound: isMetal,
      lod,
      style,
    });
    const rightStile = buildStrutMesh({
      start: [effectiveStileX, localOverlapY, stileZ],
      end: [effectiveStileX, stileTopY, stileZ],
      widthMeters: stileW,
      depthMeters: isMetal ? stileW : stileW * 0.82,
      isRound: isMetal,
      lod,
      style,
    });

    builder.addPart({
      partId: 'back-support-left',
      parentId: 'seat',
      label: 'Left Backrest Stile',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: tiltAndPlaceBackMesh(leftStile, tiltRad, backPivotY, backPivotZ),
    });
    builder.addPart({
      partId: 'back-support-right',
      parentId: 'seat',
      label: 'Right Backrest Stile',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: tiltAndPlaceBackMesh(rightStile, tiltRad, backPivotY, backPivotZ),
    });
  }

  // Primary backrest body by style
  const backPanelMeshes: MeshData[] = [];
  let cushionLocalMesh: MeshData | null = null;

  if (params.backStyle === 'slatted') {
    const innerSpanW = Math.max(0.18, stileX * 2 - stileW * 0.4);
    const crestH = Math.min(0.085, Math.max(0.048, backH * 0.2));
    const lowerRailH = Math.min(0.045, Math.max(0.028, backH * 0.1));
    const lowerRailY = Math.max(0.055, backH * 0.16);
    const crestBottomY = backH - crestH;
    const curveD = Math.min(0.036, backW * 0.075);
    const slatThick = Math.min(0.022, Math.max(0.012, stileW * 0.56));

    // Top curved crest rail
    backPanelMeshes.push(
      translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: innerSpanW + stileW * 0.7,
          heightMeters: crestH,
          thicknessMeters: slatThick * 1.15,
          curveDepthMeters: curveD,
          topArchMeters: 0.012,
          lod,
          style,
        }),
        0,
        crestBottomY,
        -curveD * 0.35,
      ),
    );

    if (params.baseStyle === 'folding-x') {
      // Classic boteco folding chair uses 2 horizontal curved lumbar slats
      const midSlatH = Math.min(0.075, Math.max(0.042, (crestBottomY - lowerRailY) * 0.44));
      const midSlatY = lowerRailY + (crestBottomY - lowerRailY - midSlatH) * 0.42;
      backPanelMeshes.push(
        translateMesh(
          buildCurvedPanelLoftMesh({
            widthMeters: innerSpanW + stileW * 0.55,
            heightMeters: midSlatH,
            thicknessMeters: slatThick,
            curveDepthMeters: curveD,
            lod,
            style,
          }),
          0,
          midSlatY,
          -curveD * 0.35,
        ),
      );
    } else {
      // Lower horizontal rail + vertical slats
      backPanelMeshes.push(
        translateMesh(
          buildCurvedPanelLoftMesh({
            widthMeters: innerSpanW + stileW * 0.5,
            heightMeters: lowerRailH,
            thicknessMeters: slatThick,
            curveDepthMeters: curveD * 0.85,
            lod,
            style,
          }),
          0,
          lowerRailY,
          -curveD * 0.3,
        ),
      );

      const slatCount = lod === 2 ? 3 : backW >= 0.48 ? 5 : 4;
      const spanTop = crestBottomY + 0.008;
      const spanBot = lowerRailY + lowerRailH - 0.006;
      const slatW = Math.min(0.046, (innerSpanW / (slatCount * 1.65)));
      if (spanTop > spanBot + 0.02) {
        for (let i = 0; i < slatCount; i += 1) {
          const frac = (i + 1) / (slatCount + 1);
          const s = frac * 2 - 1;
          const sx = s * (innerSpanW * 0.48);
          const sz = curveD * s * s - curveD * 0.32;
          backPanelMeshes.push(
            buildStrutMesh({
              start: [sx, spanBot, sz],
              end: [sx, spanTop, sz],
              widthMeters: slatW,
              depthMeters: slatThick * 0.78,
              isRound: false,
              lod,
              style,
            }),
          );
        }
      }
    }

    if (params.upholstery !== 'none') {
      const padH = Math.max(0.14, (crestBottomY + crestH * 0.7) - (lowerRailY + lowerRailH * 0.4));
      const padW = innerSpanW * 0.88;
      const rawPad = buildCushionLoftMesh({
        widthMeters: padW,
        depthMeters: padH,
        thicknessMeters: 0.026,
        cornerRadiusMeters: 0.032,
        crownHeightMeters: 0.014,
        yBottomMeters: 0,
        lod,
        style,
      });
      // Rotate cushion from XZ plane (+Y up) to XY plane (+Z forward facing sitter)
      const uprightPad = rotateMeshEulerXYZ(rawPad, Math.PI * 0.5, 0, 0);
      cushionLocalMesh = translateMesh(
        uprightPad,
        0,
        lowerRailY + lowerRailH * 0.4 + padH * 0.5,
        0.006,
      );
    }
  } else if (params.backStyle === 'solid') {
    const panelStartY = Math.max(0.05, backH * 0.14);
    const panelH = Math.max(0.14, backH - panelStartY);
    const panelW = stileX * 2 + stileW * 0.25;
    const curveD = Math.min(0.038, panelW * 0.075);
    const panelT = Math.min(0.028, Math.max(0.016, params.seatThicknessMeters * 0.45));

    backPanelMeshes.push(
      translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: panelW,
          heightMeters: panelH,
          thicknessMeters: panelT,
          curveDepthMeters: curveD,
          topArchMeters: 0.014,
          lod,
          style,
        }),
        0,
        panelStartY,
        -curveD * 0.3,
      ),
    );

    if (params.upholstery !== 'none') {
      const rawPad = buildCushionLoftMesh({
        widthMeters: panelW * 0.9,
        depthMeters: panelH * 0.9,
        thicknessMeters: 0.034,
        cornerRadiusMeters: 0.04,
        crownHeightMeters: 0.018,
        yBottomMeters: 0,
        lod,
        style,
      });
      const uprightPad = rotateMeshEulerXYZ(rawPad, Math.PI * 0.5, 0, 0);
      cushionLocalMesh = translateMesh(
        uprightPad,
        0,
        panelStartY + panelH * 0.5,
        panelT * 0.25,
      );
    }
  } else if (params.backStyle === 'curved-shell') {
    const shellStartY = Math.max(0.06, backH * 0.18);
    const shellH = Math.max(0.14, backH - shellStartY);
    const shellW = backW * 1.02;
    const curveD = Math.min(0.068, shellW * 0.14);
    const shellT = Math.min(0.024, Math.max(0.013, params.seatThicknessMeters * 0.35));

    backPanelMeshes.push(
      translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: shellW,
          heightMeters: shellH,
          thicknessMeters: shellT,
          curveDepthMeters: curveD,
          topWidthRatio: 0.93,
          topArchMeters: 0.018,
          lod,
          style,
        }),
        0,
        shellStartY,
        -curveD * 0.28,
      ),
    );

    if (params.upholstery !== 'none') {
      // Ergonomic contoured front upholstery pad following shell curve
      cushionLocalMesh = translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: shellW * 0.9,
          heightMeters: shellH * 0.9,
          thicknessMeters: 0.028,
          curveDepthMeters: curveD * 0.94,
          topWidthRatio: 0.93,
          topArchMeters: 0.016,
          lod,
          style,
        }),
        0,
        shellStartY + shellH * 0.05,
        -curveD * 0.28 + shellT * 0.5 + 0.012,
      );
    }
  } else if (params.backStyle === 'open-frame') {
    // 'open-frame': Continuous swept arched tubular hoop + curved upper lumbar band
    const tubeR = Math.min(0.015, Math.max(0.0085, stileW * 0.45));
    const hoopHalfW = backW * 0.48 - tubeR;
    const archTopY = backH - tubeR;
    const hoopPath = buildFilletedPolyline({
      points: [
        [-hoopHalfW, localOverlapY, 0],
        [-hoopHalfW, archTopY, 0],
        [hoopHalfW, archTopY, 0],
        [hoopHalfW, localOverlapY, 0],
      ],
      bendRadiusMeters: Math.min(0.075, hoopHalfW * 0.45, backH * 0.28),
      segmentsPerBend: lod === 2 ? 3 : 6,
    });
    const hoopMesh = buildSweepTubeMesh({
      path: hoopPath,
      radiusXMeters: tubeR,
      crossSection: 'round',
      capEnds: true,
      lod,
      style,
    });

    // Split semantic registration so left/right support expectations & open-frame read cleanly
    builder.addPart({
      partId: 'back-support-left',
      parentId: 'seat',
      label: 'Arched Backrest Frame Hoop',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: tiltAndPlaceBackMesh(hoopMesh, tiltRad, backPivotY, backPivotZ),
    });

    // Curved lumbar band spanning across upper third of the open hoop
    const bandH = Math.min(0.11, Math.max(0.055, backH * 0.26));
    const bandY = Math.max(backH * 0.52, archTopY - bandH - 0.035);
    const curveD = Math.min(0.04, backW * 0.085);
    backPanelMeshes.push(
      translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: hoopHalfW * 2.02,
          heightMeters: bandH,
          thicknessMeters: Math.max(0.012, tubeR * 1.15),
          curveDepthMeters: curveD,
          topArchMeters: 0.008,
          lod,
          style,
        }),
        0,
        bandY,
        -curveD * 0.25,
      ),
    );

    // Secondary thin decorative lower cross-bar
    if (backH >= 0.34) {
      backPanelMeshes.push(
        buildStrutMesh({
          start: [-hoopHalfW, backH * 0.32, 0],
          end: [hoopHalfW, backH * 0.32, 0],
          widthMeters: tubeR * 1.4,
          isRound: true,
          lod,
          style,
        }),
      );
    }

    if (params.upholstery !== 'none') {
      cushionLocalMesh = translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: hoopHalfW * 1.82,
          heightMeters: bandH * 0.9,
          thicknessMeters: 0.022,
          curveDepthMeters: curveD * 0.9,
          lod,
          style,
        }),
        0,
        bandY + bandH * 0.05,
        -curveD * 0.25 + 0.012,
      );
    }
  } else if (params.backStyle === 'gaming-bucket') {
    // Pro esports high-back racing bucket seat:
    // 1) Heavy-duty mechanical side recline brackets + hidden steel spine anchoring backrest to seat
    const bracketX = params.seatWidthMeters * 0.44;
    const bracketMeshes: MeshData[] = [];
    for (const sx of [-1, 1] as const) {
      const bPath = buildFilletedPolyline({
        points: [
          [sx * bracketX, -0.032, 0.06],
          [sx * bracketX, -0.022, 0.0],
          [sx * (bracketX * 0.96), backH * 0.24, -0.008],
        ],
        bendRadiusMeters: 0.032,
        segmentsPerBend: lod === 2 ? 2 : 4,
      });
      bracketMeshes.push(
        buildSweepTubeMesh({
          path: bPath,
          radiusXMeters: 0.016,
          radiusYMeters: 0.012,
          crossSection: 'rounded-rect',
          capEnds: true,
          lod,
          style,
        }),
      );
    }
    builder.addPart({
      partId: 'back-support-center',
      parentId: 'seat',
      label: 'Racing Recline Hinge Brackets',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: tiltAndPlaceBackMesh(mergeMeshes(bracketMeshes), tiltRad, backPivotY, backPivotZ),
    });

    // 2) Main sculpted racing backrest body (lower torso + upper tapered shoulder/headrest)
    const lowerStartY = 0.025;
    const shoulderY = backH * 0.68;
    const lowerH = Math.max(0.12, shoulderY - lowerStartY);
    const upperH = Math.max(0.08, backH - shoulderY + 0.01);
    const bodyW = params.seatWidthMeters * 0.88;
    const shellT = 0.052;
    const curveD = Math.min(0.052, bodyW * 0.11);

    const bucketMainMeshes: MeshData[] = [];
    const accentBolsterMeshes: MeshData[] = [];

    // Main center padded racing spine (upholsteryMaterial when upholstered, else seatMaterial)
    bucketMainMeshes.push(
      translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: bodyW * 0.76,
          heightMeters: lowerH,
          thicknessMeters: shellT,
          curveDepthMeters: curveD * 0.65,
          topWidthRatio: 1.04,
          lod,
          style,
        }),
        0,
        lowerStartY,
        -curveD * 0.22,
      ),
      // Integrated tapered racing headrest upper section
      translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: bodyW * 0.78,
          heightMeters: upperH,
          thicknessMeters: shellT * 0.92,
          curveDepthMeters: curveD * 0.55,
          topWidthRatio: 0.56,
          topArchMeters: 0.022,
          lod,
          style,
        }),
        0,
        shoulderY - 0.01,
        -curveD * 0.22,
      ),
    );

    // Sculpted angled racing side wing bolsters flanking torso & shoulders (accent color!)
    const wingW = Math.max(0.072, bodyW * 0.21);
    const wingThick = shellT * 1.18;
    const wingH = Math.max(0.16, backH * 0.74);
    for (const sx of [-1, 1] as const) {
      const rawWing = buildCushionLoftMesh({
        widthMeters: wingW,
        depthMeters: wingH,
        thicknessMeters: wingThick,
        cornerRadiusMeters: Math.min(0.032, wingW * 0.42),
        crownHeightMeters: 0.016,
        yBottomMeters: 0,
        lod,
        style,
      });
      // Stand upright facing +Z, then angle inward ±26° around Y to cradle torso/shoulders
      const uprightWing = rotateMeshEulerXYZ(rawWing, Math.PI * 0.5, 0, 0);
      const angledWing = rotateMeshEulerXYZ(uprightWing, 0, -sx * degreesToRadians(26), 0);
      accentBolsterMeshes.push(
        translateMesh(
          angledWing,
          sx * (bodyW * 0.41),
          lowerStartY + wingH * 0.5 + 0.01,
          0.022,
        ),
      );

      // Shoulder racing flare wings near upper torso
      const rawFlare = buildCushionLoftMesh({
        widthMeters: wingW * 0.85,
        depthMeters: Math.max(0.10, backH * 0.24),
        thicknessMeters: wingThick * 0.92,
        cornerRadiusMeters: Math.min(0.028, wingW * 0.38),
        crownHeightMeters: 0.014,
        yBottomMeters: 0,
        lod,
        style,
      });
      const uprightFlare = rotateMeshEulerXYZ(rawFlare, Math.PI * 0.5, 0, 0);
      const angledFlare = rotateMeshEulerXYZ(
        uprightFlare,
        0,
        -sx * degreesToRadians(22),
        -sx * degreesToRadians(10),
      );
      accentBolsterMeshes.push(
        translateMesh(
          angledFlare,
          sx * (bodyW * 0.45),
          backH * 0.64,
          0.02,
        ),
      );
    }

    // Rear solid racing shell backing plate (clean finished back view)
    backPanelMeshes.push(
      ...accentBolsterMeshes,
      translateMesh(
        buildCurvedPanelLoftMesh({
          widthMeters: bodyW * 0.84,
          heightMeters: backH * 0.88,
          thicknessMeters: 0.016,
          curveDepthMeters: curveD * 0.5,
          topWidthRatio: 0.68,
          topArchMeters: 0.018,
          lod,
          style,
        }),
        0,
        lowerStartY + 0.01,
        -shellT * 0.55 - curveD * 0.2,
      ),
    );

    // Racing harness pass-through bezels + ergonomic lumbar & neck pillows when backrest is tall
    const detailAccentMeshes: MeshData[] = [];
    if (backH >= 0.48 && lod < 2) {
      // Twin iconic racing harness cutout grommets near shoulder/neck transition
      const grommetY = backH * 0.74;
      const grommetSpanX = bodyW * 0.16;
      for (const sx of [-1, 1] as const) {
        const bezel = buildExtrudedPanelMesh({
          widthMeters: 0.056,
          depthMeters: 0.082,
          thicknessMeters: shellT + 0.018,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: 0.022,
          bevelMeters: 0.004,
          lod,
          style,
          yBottomMeters: 0,
        });
        const uprightBezel = rotateMeshEulerXYZ(bezel, Math.PI * 0.5, 0, 0);
        detailAccentMeshes.push(
          translateMesh(uprightBezel, sx * grommetSpanX, grommetY, -shellT * 0.52),
        );
      }

      // Ergonomic Lumbar Support Pillow strapped across lower back
      const lumbarW = Math.min(0.32, bodyW * 0.64);
      const lumbarH = Math.min(0.15, backH * 0.2);
      const lumbarRaw = buildCushionLoftMesh({
        widthMeters: lumbarW,
        depthMeters: lumbarH,
        thicknessMeters: 0.048,
        cornerRadiusMeters: 0.045,
        crownHeightMeters: 0.022,
        yBottomMeters: 0,
        lod,
        style,
      });
      const lumbarUpright = rotateMeshEulerXYZ(lumbarRaw, Math.PI * 0.5, 0, 0);
      bucketMainMeshes.push(
        translateMesh(lumbarUpright, 0, lowerStartY + lumbarH * 0.72, shellT * 0.42),
      );

      // Detachable Contoured Headrest / Neck Pillow
      const neckW = Math.min(0.24, bodyW * 0.5);
      const neckH = Math.min(0.115, backH * 0.15);
      const neckRaw = buildCushionLoftMesh({
        widthMeters: neckW,
        depthMeters: neckH,
        thicknessMeters: 0.042,
        cornerRadiusMeters: 0.042,
        crownHeightMeters: 0.02,
        yBottomMeters: 0,
        lod,
        style,
      });
      const neckUpright = rotateMeshEulerXYZ(neckRaw, Math.PI * 0.5, 0, 0);
      bucketMainMeshes.push(
        translateMesh(neckUpright, 0, backH * 0.86, shellT * 0.36),
      );
    }

    if (detailAccentMeshes.length > 0) {
      builder.addPart({
        partId: 'back-racing-grommets',
        parentId: 'back',
        label: 'Racing Harness Grommets',
        materialSlot: 'hardware',
        material: ctx.hardwareMaterial,
        mesh: tiltAndPlaceBackMesh(mergeMeshes(detailAccentMeshes), tiltRad, backPivotY, backPivotZ),
      });
    }

    if (params.upholstery !== 'none') {
      cushionLocalMesh = mergeMeshes(bucketMainMeshes);
    } else {
      backPanelMeshes.push(...bucketMainMeshes);
    }
  } else {
    // 'sling-canvas': Coastal aluminum beach chair inverted-U hoop + taut striped/solid woven canvas sling
    const tubeR = Math.min(0.014, Math.max(0.009, params.legWidthMeters * 0.48));
    const hoopHalfW = params.seatWidthMeters * 0.5 + tubeR * 0.4;
    const archTopY = backH - tubeR;
    const hoopPath = buildFilletedPolyline({
      points: [
        [-hoopHalfW, localOverlapY, 0],
        [-hoopHalfW, archTopY, 0],
        [hoopHalfW, archTopY, 0],
        [hoopHalfW, localOverlapY, 0],
      ],
      bendRadiusMeters: Math.min(0.068, hoopHalfW * 0.34, backH * 0.2),
      segmentsPerBend: lod === 2 ? 3 : 6,
    });
    const hoopMeshes: MeshData[] = [
      buildSweepTubeMesh({
        path: hoopPath,
        radiusXMeters: tubeR,
        crossSection: 'round',
        capEnds: true,
        lod,
        style,
      }),
    ];

    // Iconic rear fold-out beach lay-flat support bar on back of the sling hoop (LOD0/1)
    if (params.baseStyle === 'beach-folding' && lod < 2) {
      const towelBarPath = buildFilletedPolyline({
        points: [
          [-hoopHalfW * 0.94, backH * 0.72, -tubeR * 0.8],
          [-hoopHalfW * 0.94, backH * 0.42, -0.042],
          [hoopHalfW * 0.94, backH * 0.42, -0.042],
          [hoopHalfW * 0.94, backH * 0.72, -tubeR * 0.8],
        ],
        bendRadiusMeters: 0.036,
        segmentsPerBend: lod === 1 ? 3 : 5,
      });
      hoopMeshes.push(
        buildSweepTubeMesh({
          path: towelBarPath,
          radiusXMeters: tubeR * 0.82,
          crossSection: 'round',
          capEnds: true,
          lod,
          style,
        }),
      );
    }

    builder.addPart({
      partId: 'back-support-left',
      parentId: 'seat',
      label: 'Aluminum Sling Backrest Hoop',
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: tiltAndPlaceBackMesh(mergeMeshes(hoopMeshes), tiltRad, backPivotY, backPivotZ),
    });

    // Taut beach canvas sling spanning cleanly inside the aluminum hoop
    const slingW = (hoopHalfW - tubeR * 1.15) * 2;
    const slingStartY = 0.012;
    const slingH = Math.max(0.14, archTopY - slingStartY - tubeR * 0.4);
    const slingThick = 0.009;
    const slingCurveD = Math.min(0.022, slingW * 0.045);

    if (params.upholstery !== 'none') {
      // Classic 5-stripe coastal beach canvas (3 main stripes in upholsteryMaterial + 2 contrast stripes in seatMaterial)
      const stripeCount = 5;
      const stripeW = slingW / stripeCount;
      const primaryStripes: MeshData[] = [];
      const contrastStripes: MeshData[] = [];
      for (let i = 0; i < stripeCount; i += 1) {
        const cx = -slingW * 0.5 + (i + 0.5) * stripeW;
        const sNorm = cx / Math.max(slingW * 0.5, 0.05);
        const zOff = slingCurveD * sNorm * sNorm - slingCurveD * 0.4;
        const strip = buildExtrudedPanelMesh({
          widthMeters: stripeW + 0.001,
          depthMeters: slingH,
          thicknessMeters: slingThick,
          shape: 'rectangle',
          bevelMeters: 0.001,
          lod,
          style,
          yBottomMeters: 0,
        });
        const uprightStrip = rotateMeshEulerXYZ(strip, Math.PI * 0.5, 0, 0);
        const placedStrip = translateMesh(uprightStrip, cx, slingStartY + slingH * 0.5, zOff);
        if (i % 2 === 0) {
          primaryStripes.push(placedStrip);
        } else {
          contrastStripes.push(placedStrip);
        }
      }
      backPanelMeshes.push(...contrastStripes);
      cushionLocalMesh = mergeMeshes(primaryStripes);
    } else {
      backPanelMeshes.push(
        translateMesh(
          buildCurvedPanelLoftMesh({
            widthMeters: slingW,
            heightMeters: slingH,
            thicknessMeters: slingThick,
            curveDepthMeters: slingCurveD,
            lod,
            style,
          }),
          0,
          slingStartY,
          -slingCurveD * 0.35,
        ),
      );
    }
  }

  builder.addPart({
    partId: 'back',
    parentId: 'seat',
    label:
      params.backStyle === 'gaming-bucket'
        ? 'Racing Bucket Wing Bolsters & Shell'
        : params.backStyle === 'sling-canvas'
          ? 'Beach Canvas Sling Backrest'
          : 'Backrest Panel',
    materialSlot: 'back',
    material:
      params.backStyle === 'open-frame' && params.baseStyle === 'folding-x'
        ? frameMaterial
        : ctx.designStyle === 'atompunk' && params.upholstery === 'none'
          ? createRetroFuturistMaterial('orange-accent', seatMaterial)
          : seatMaterial,
    mesh: tiltAndPlaceBackMesh(mergeMeshes(backPanelMeshes), tiltRad, backPivotY, backPivotZ),
  });

  if (cushionLocalMesh) {
    builder.addPart({
      partId: 'back-cushion',
      parentId: 'back',
      label:
        params.backStyle === 'gaming-bucket'
          ? 'Gaming Bucket Cushion & Pillows'
          : params.backStyle === 'sling-canvas'
            ? 'Beach Canvas Primary Stripes'
            : 'Upholstered Back Cushion',
      materialSlot: 'upholstery',
      material: upholsteryMaterial,
      mesh: tiltAndPlaceBackMesh(cushionLocalMesh, tiltRad, backPivotY, backPivotZ),
    });
  }

  // Space-Age rear glowing 3-slot amber indicator louvers & chrome pocket bezel (LOD0/1)
  if (
    ctx.designStyle === 'atompunk' &&
    lod < 2 &&
    (params.backStyle === 'curved-shell' ||
      params.backStyle === 'solid' ||
      params.backStyle === 'slatted' ||
      params.backStyle === 'gaming-bucket')
  ) {
    let rearFaceZ = -0.025;
    let podY = backH * 0.64;
    if (params.backStyle === 'curved-shell') {
      const shellW = backW * 1.02;
      const curveD = Math.min(0.068, shellW * 0.14);
      const shellT = Math.min(0.024, Math.max(0.013, params.seatThicknessMeters * 0.35));
      rearFaceZ = -curveD * 0.28 - shellT * 0.5;
      podY = backH * 0.62;
    } else if (params.backStyle === 'solid') {
      const panelW = stileX * 2 + stileW * 0.25;
      const curveD = Math.min(0.038, panelW * 0.075);
      const panelT = Math.min(0.028, Math.max(0.016, params.seatThicknessMeters * 0.45));
      rearFaceZ = -curveD * 0.3 - panelT * 0.5;
      podY = backH * 0.58;
    } else if (params.backStyle === 'slatted') {
      const curveD = Math.min(0.036, backW * 0.075);
      const slatThick = Math.min(0.022, Math.max(0.012, stileW * 0.56));
      rearFaceZ = -curveD * 0.35 - slatThick * 0.58;
      podY = backH - Math.min(0.085, Math.max(0.048, backH * 0.2)) * 0.5;
    } else if (params.backStyle === 'gaming-bucket') {
      const bodyW = params.seatWidthMeters * 0.88;
      const shellT = 0.052;
      const curveD = Math.min(0.052, bodyW * 0.11);
      rearFaceZ = -shellT * 0.55 - curveD * 0.2 - 0.008;
      podY = backH * 0.68;
    }

    const slotLen = params.backStyle === 'slatted' ? Math.min(0.036, backH * 0.1) : Math.min(0.065, backH * 0.18);
    const cluster = buildAmberLightClusterMesh({
      orientation: 'vertical',
      slotCount: 3,
      slotLengthMeters: slotLen,
      slotWidthMeters: 0.009,
      slotDepthMeters: 0.006,
      withChromeSurround: true,
      lod,
      style,
    });

    const placeRear = (m: MeshData): MeshData =>
      tiltAndPlaceBackMesh(
        translateMesh(rotateMeshEulerXYZ(m, 0, Math.PI, 0), 0, podY, rearFaceZ + 0.0015),
        tiltRad,
        backPivotY,
        backPivotZ,
      );

    builder.addPart({
      partId: 'back-amber-recess',
      parentId: 'back',
      label: 'Space-Age Rear Louver Pocket',
      materialSlot: 'recess',
      material: createRetroFuturistMaterial('dark-recess'),
      mesh: placeRear(cluster.darkPocketMesh),
    });
    builder.addPart({
      partId: 'back-amber-lights',
      parentId: 'back',
      label: 'Space-Age Rear Amber Glow Louvers',
      materialSlot: 'amber',
      material: createRetroFuturistMaterial('amber-glow'),
      mesh: placeRear(cluster.glowLensMesh),
    });
    if (cluster.bezelMesh) {
      builder.addPart({
        partId: 'back-amber-bezel',
        parentId: 'back',
        label: 'Space-Age Rear Louver Chrome Bezel',
        materialSlot: 'hardware',
        material: ctx.hardwareMaterial,
        mesh: placeRear(cluster.bezelMesh),
      });
    }
  }
}

export function buildChairArmrestsAssembly(
  builder: AssemblyBuilder,
  ctx: ChairUpperContext,
): void {
  const {
    params,
    seatBottomY,
    seatTopY,
    backPivotY,
    backPivotZ,
    lod,
    style,
    frameMaterial,
    upholsteryMaterial,
  } = ctx;

  if (!params.hasArms || params.baseStyle === 'folding-x') {
    return;
  }

  const tiltRad = degreesToRadians(params.backTiltDegrees);
  const armTopY = seatTopY + params.armHeightMeters;
  const armPadW = Math.min(0.052, Math.max(0.032, params.seatWidthMeters * 0.085));
  const armPadThick = 0.022;
  // Strictly outside usable sitting area (inner face >= seatWidth/2 + 0.008m)
  const armCenterX = params.seatWidthMeters * 0.5 + 0.008 + armPadW * 0.5;
  const armFrontZ = params.seatDepthMeters * 0.34;
  // Exact Z of tilted backrest at armTopY so arms connect seamlessly into back or side mounts
  const riseFromPivot = Math.max(0.04, armTopY - backPivotY);
  const armRearZ = backPivotZ - riseFromPivot * Math.tan(tiltRad) + 0.008;

  const isSweptTubular =
    params.baseStyle === 'pedestal' || params.baseStyle === 'sled';
  const isBeachArm = params.baseStyle === 'beach-folding';
  const isGamingArm = params.backStyle === 'gaming-bucket' && isSweptTubular;

  for (const side of [
    { id: 'arm-left', label: 'Left Armrest', sx: -1 },
    { id: 'arm-right', label: 'Right Armrest', sx: 1 },
  ] as const) {
    const cx = side.sx * armCenterX;
    const armMeshes: MeshData[] = [];

    if (isBeachArm) {
      // Classic Brazilian coastal beach chair: aluminum riser tubes + contoured flat molded polymer armrest with recline ratchet block
      const tubeR = Math.min(0.013, Math.max(0.009, params.legWidthMeters * 0.46));
      const seatEdgeX = side.sx * (params.seatWidthMeters * 0.5 + tubeR * 0.4);
      const frontPostZ = params.seatDepthMeters * 0.44;
      const rearPostZ = backPivotZ + 0.015;
      const armBarRearZ = Math.min(armRearZ - 0.02, rearPostZ - 0.04);

      // Front & rear aluminum support risers extending cleanly from seat rail up to polymer armrest
      armMeshes.push(
        buildStrutMesh({
          start: [seatEdgeX, seatBottomY + 0.008, frontPostZ],
          end: [seatEdgeX, armTopY - armPadThick * 0.5, frontPostZ - 0.02],
          widthMeters: tubeR * 1.9,
          isRound: true,
          lod,
          style,
        }),
        buildStrutMesh({
          start: [seatEdgeX, seatBottomY + 0.008, rearPostZ],
          end: [seatEdgeX, armTopY - armPadThick * 0.5, armRearZ + 0.01],
          widthMeters: tubeR * 1.85,
          isRound: true,
          lod,
          style,
        }),
      );

      // Contoured flat molded polymer beach armrest paddle (rendered in hardwareMaterial for authentic white/colored plastic contrast!)
      const beachPadLen = Math.max(0.32, frontPostZ + 0.03 - armBarRearZ);
      const beachPadCenterZ = (frontPostZ + 0.03 + armBarRearZ) * 0.5;
      const polymerPad = buildExtrudedPanelMesh({
        widthMeters: armPadW * 1.18,
        depthMeters: beachPadLen,
        thicknessMeters: 0.018,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: armPadW * 0.52,
        bevelMeters: 0.004,
        lod,
        style,
        yBottomMeters: armTopY - 0.018,
      });
      const ratchetBlock = buildExtrudedPanelMesh({
        widthMeters: armPadW * 0.72,
        depthMeters: beachPadLen * 0.42,
        thicknessMeters: 0.018,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.008,
        bevelMeters: 0.002,
        lod,
        style,
        yBottomMeters: armTopY - 0.034,
      });
      builder.addPart({
        partId: `${side.id}-polymer-pad`,
        parentId: side.id,
        label: `${side.label} Polymer Paddle`,
        materialSlot: 'hardware',
        material: ctx.hardwareMaterial,
        mesh: mergeMeshes([
          translateMesh(polymerPad, seatEdgeX, 0, beachPadCenterZ),
          translateMesh(ratchetBlock, seatEdgeX, 0, armBarRearZ + beachPadLen * 0.24),
        ]),
      });
    } else if (isSweptTubular) {
      // Ergonomic cantilevered T-arm (wider 4D sculpted pad on gaming-bucket chairs)
      const tubeR = isGamingArm ? 0.016 : 0.013;
      const seatAnchorX = side.sx * (params.seatWidthMeters * 0.34);
      const padLen = Math.max(
        isGamingArm ? 0.24 : 0.20,
        armFrontZ - Math.max(armRearZ + 0.03, -params.seatDepthMeters * 0.32),
      );
      const padCenterZ = armFrontZ - padLen * 0.5;
      const path = buildFilletedPolyline({
        points: [
          [seatAnchorX, seatBottomY - 0.012, padCenterZ],
          [cx, seatBottomY - 0.012, padCenterZ],
          [cx, armTopY - armPadThick * 0.65, padCenterZ],
        ],
        bendRadiusMeters: 0.044,
        segmentsPerBend: lod === 2 ? 3 : 5,
      });
      armMeshes.push(
        buildSweepTubeMesh({
          path,
          radiusXMeters: tubeR,
          radiusYMeters: tubeR * 1.18,
          crossSection: 'rounded-rect',
          capEnds: true,
          lod,
          style,
        }),
      );

      // Soft ergonomic armrest top pad centered cleanly over the vertical riser
      const padMesh = buildExtrudedPanelMesh({
        widthMeters: armPadW * (isGamingArm ? 1.38 : 1.1),
        depthMeters: padLen,
        thicknessMeters: armPadThick * (isGamingArm ? 1.15 : 1),
        shape: 'rounded-rectangle',
        cornerRadiusMeters: armPadW * 0.44,
        bevelMeters: 0.005,
        lod,
        style,
        yBottomMeters: armTopY - armPadThick * (isGamingArm ? 1.15 : 1),
      });
      armMeshes.push(translateMesh(padMesh, cx, 0, padCenterZ));
    } else {
      // Classic architectural wood, rocking chair, or monoblock plastic armrest with front riser + horizontal top rail joining rear stile
      const isRockerArm = params.baseStyle === 'rocking';
      const effectivePadW = isRockerArm ? armPadW * 1.24 : armPadW;
      const postW = Math.min(0.032, armPadW * 0.68);
      const frontPostZ = params.seatDepthMeters * (isRockerArm ? 0.34 : 0.28);
      const seatAttachX = side.sx * (params.seatWidthMeters * 0.5 - 0.018);

      // Short horizontal bracket anchoring front riser cleanly into side of seat frame
      armMeshes.push(
        buildStrutMesh({
          start: [seatAttachX, seatBottomY + 0.012, frontPostZ],
          end: [cx, seatBottomY + 0.012, frontPostZ],
          widthMeters: postW,
          depthMeters: postW * 0.9,
          isRound: false,
          lod,
          style,
        }),
        // Vertical/gently angled front arm post
        buildStrutMesh({
          start: [cx, seatBottomY + 0.012, frontPostZ],
          end: [cx, armTopY - armPadThick * 0.5, frontPostZ + 0.012],
          widthMeters: postW,
          depthMeters: postW * 0.95,
          isRound: isRockerArm,
          lod,
          style,
        }),
      );

      // Rear connector bridging arm rail cleanly inward to rear backrest stile
      const backStileX = side.sx * (params.seatWidthMeters * 0.44);
      armMeshes.push(
        buildStrutMesh({
          start: [backStileX, armTopY - armPadThick * 0.5, armRearZ],
          end: [cx, armTopY - armPadThick * 0.5, armRearZ],
          widthMeters: postW,
          depthMeters: armPadThick * 0.9,
          isRound: false,
          lod,
          style,
        }),
      );

      // Sculpted horizontal top armrest rail (extended slightly forward on rocking chairs for ergonomic palm grip)
      const effectiveFrontZ = isRockerArm ? armFrontZ + 0.04 : armFrontZ;
      const railLen = Math.max(0.18, effectiveFrontZ - armRearZ);
      const railCenterZ = (effectiveFrontZ + armRearZ) * 0.5;
      const topRail = buildExtrudedPanelMesh({
        widthMeters: effectivePadW,
        depthMeters: railLen,
        thicknessMeters: armPadThick,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: effectivePadW * 0.44,
        bevelMeters: 0.005,
        lod,
        style,
        yBottomMeters: armTopY - armPadThick,
      });
      armMeshes.push(translateMesh(topRail, cx, 0, railCenterZ));
    }

    builder.addPart({
      partId: side.id,
      parentId: 'seat',
      label: side.label,
      materialSlot: 'frame',
      material: frameMaterial,
      mesh: mergeMeshes(armMeshes),
    });

    // Optional soft upholstered arm pad cap on leather/fabric armchairs (LOD0/1)
    if (params.upholstery !== 'none' && !isSweptTubular && !isBeachArm && lod < 2) {
      const capLen = Math.max(0.14, (armFrontZ - armRearZ) * 0.72);
      const capZ = (armFrontZ + armRearZ) * 0.5 + 0.01;
      const padCap = buildCushionLoftMesh({
        widthMeters: armPadW * 0.92,
        depthMeters: capLen,
        thicknessMeters: 0.012,
        cornerRadiusMeters: armPadW * 0.36,
        crownHeightMeters: 0.006,
        yBottomMeters: armTopY - 0.002,
        lod,
        style,
      });
      builder.addPart({
        partId: `${side.id}-pad`,
        parentId: side.id,
        label: `${side.label} Cushion Pad`,
        materialSlot: 'upholstery',
        material: upholsteryMaterial,
        mesh: translateMesh(padCap, cx, 0, capZ),
      });
    }
  }
}
