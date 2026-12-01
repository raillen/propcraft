import {
  mergeMeshes,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
  VectorTuple,
} from '../../../model/assets/contract';
import {
  isCrtMonitorType,
  type MonitorParameters,
} from '../../../model/families/electronics/monitor';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
} from '../../shared/panel';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';
import { buildBoxPanel, buildUprightPanel } from './screen-geometry';

export interface StandBuildInput {
  readonly params: MonitorParameters;
  readonly outerWidth: number;
  readonly outerHeight: number;
  readonly rearMountZ: number;
  readonly headCenterY: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
}

export interface StandGeometryResult {
  readonly standMesh: MeshData;
  readonly hingePivot: VectorTuple;
  readonly groundContacts: readonly VectorTuple[];
  readonly baseFootprint: readonly VectorTuple[];
  readonly wallBackZ: number | null;
}

/**
 * Builds the selected stand or wall mount geometry, ensuring all desk-resting
 * supports sit strictly flush on Y = 0 and cleanly meet the display rear mount.
 */
export function buildMonitorStandGeometry(input: StandBuildInput): StandGeometryResult {
  const { params, outerWidth, outerHeight, rearMountZ, headCenterY, lod, style } = input;
  const isCrt = isCrtMonitorType(params.displayType);
  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : 0.0025;
  const headBottomY = headCenterY - outerHeight * 0.5;
  const mountY = isCrt ? headBottomY + 0.015 : headCenterY;
  const parts: MeshData[] = [];

  if (params.standStyle === 'wall') {
    const plateW = Math.min(outerWidth * 0.42, 0.14);
    const plateH = Math.min(outerHeight * 0.42, 0.14);
    const plateDepth = 0.012;
    const armDepth = 0.022;
    const wallZ = rearMountZ - armDepth - plateDepth;

    // VESA display plate + compact standoff collar + wall anchor plate
    parts.push(
      buildUprightPanel(plateW, plateH, 0.008, 0, headCenterY, rearMountZ - 0.008, bevel, lod, style, 0.008),
    );
    parts.push(
      buildBoxPanel(plateW * 0.52, plateH * 0.48, armDepth, 0, headCenterY, rearMountZ - 0.008 - armDepth * 0.5, bevel, lod, style),
    );
    parts.push(
      buildUprightPanel(plateW * 1.15, plateH * 0.85, plateDepth, 0, headCenterY, wallZ, bevel, lod, style, 0.008),
    );

    return {
      standMesh: mergeMeshes(parts),
      hingePivot: [0, headCenterY, rearMountZ],
      groundContacts: [],
      baseFootprint: [],
      wallBackZ: wallZ,
    };
  }

  if (params.standStyle === 'swivel-tulip') {
    // Iconic Mid-Century Space Age / Philco Predicta / Jetsons flared tulip pedestal + chrome neck + cradle yoke
    const baseR = Math.min(Math.max(outerWidth * 0.34, 0.11), 0.24);
    const stemTopY = Math.max(0.05, headBottomY - 0.006);
    const stemZ = isCrt ? rearMountZ * 0.42 : rearMountZ - 0.02;
    const radialSegs = Math.max(8, Math.round(resolveCurveSegments(24, lod, style, 8)));

    const tulip = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: baseR },
        { y: 0.012, radius: baseR * 0.98 },
        { y: 0.032, radius: baseR * 0.62 },
        { y: Math.min(0.068, stemTopY * 0.55), radius: baseR * 0.26 },
        { y: stemTopY * 0.85, radius: Math.max(0.016, baseR * 0.15) },
        { y: stemTopY, radius: Math.max(0.022, baseR * 0.2) },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(tulip, 0, 0, stemZ));

    if (isCrt) {
      // Sculpted Predicta/Space-Age saddle cradle + rear curved spine arm
      const saddleW = Math.min(outerWidth * 0.52, 0.22);
      parts.push(
        buildBoxPanel(saddleW, 0.018, 0.06, 0, headBottomY - 0.002, stemZ, bevel, lod, style, 0.008),
      );
      parts.push(
        buildStrutMesh({
          start: [0, stemTopY, stemZ],
          end: [0, headCenterY * 0.72, rearMountZ + 0.02],
          widthMeters: 0.024,
          depthMeters: 0.024,
          isRound: true,
          lod,
          style,
        }),
      );
    } else {
      // Curved slender chrome swan neck rising to rear VESA plate
      const neckPath = buildFilletedPolyline({
        points: [
          [0, stemTopY - 0.005, stemZ],
          [0, stemTopY + (headCenterY - stemTopY) * 0.55, rearMountZ - 0.045],
          [0, headCenterY, rearMountZ - 0.032],
          [0, headCenterY, rearMountZ + 0.002],
        ],
        bendRadiusMeters: 0.025,
        segmentsPerBend: 4,
      });
      parts.push(
        buildSweepTubeMesh({
          path: neckPath,
          radiusXMeters: 0.014,
          crossSection: 'round',
          capEnds: true,
          lod,
          style,
        }),
      );
      parts.push(
        buildUprightPanel(0.095, 0.095, 0.012, 0, headCenterY, rearMountZ - 0.012, bevel, lod, style, 0.012),
      );
    }

    const contacts: VectorTuple[] = [
      [baseR, 0, stemZ],
      [-baseR, 0, stemZ],
      [0, 0, stemZ + baseR],
      [0, 0, stemZ - baseR],
    ];
    return {
      standMesh: mergeMeshes(parts),
      hingePivot: [0, isCrt ? headBottomY + 0.01 : headCenterY, isCrt ? stemZ : rearMountZ],
      groundContacts: contacts,
      baseFootprint: [
        [-baseR, 0, stemZ - baseR],
        [baseR, 0, stemZ - baseR],
        [baseR, 0, stemZ + baseR],
        [-baseR, 0, stemZ + baseR],
      ],
      wallBackZ: null,
    };
  }

  if (params.standStyle === 'tripod-atomic') {
    // Mid-Century Jetsons / Sputnik splayed 3-leg tapered tripod with ball feet
    const hubZ = isCrt ? rearMountZ * 0.45 : rearMountZ - 0.02;
    const hubY = Math.max(0.045, headBottomY - 0.015);
    const spreadR = Math.min(Math.max(outerWidth * 0.38, 0.13), 0.28);
    const footR = 0.011;
    const radialSegs = Math.max(6, Math.round(resolveCurveSegments(14, lod, style, 6)));

    // Central atomic hub collar
    const hub = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: 0.028 },
        { y: 0.024, radius: 0.036 },
        { y: 0.042, radius: 0.024 },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(hub, 0, hubY - 0.022, hubZ));

    const contacts: VectorTuple[] = [];
    // 3 splayed legs at 120-degree intervals (two front-lateral, one rear)
    const legAngles = [Math.PI * 0.18, Math.PI * 0.82, -Math.PI * 0.5];
    for (const ang of legAngles) {
      const fx = Math.cos(ang) * spreadR;
      const fz = hubZ + Math.sin(ang) * spreadR;
      parts.push(
        buildStrutMesh({
          start: [fx, footR, fz],
          end: [Math.cos(ang) * 0.018, hubY, hubZ + Math.sin(ang) * 0.018],
          widthMeters: 0.015,
          depthMeters: 0.015,
          isRound: true,
          lod,
          style,
        }),
      );
      // Spherical atomic foot cap grounded strictly at Y = 0
      const foot = buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: footR * 0.65 },
          { y: footR * 0.45, radius: footR },
          { y: footR * 1.15, radius: footR * 0.92 },
          { y: footR * 1.6, radius: footR * 0.45 },
        ],
        radialSegments: Math.max(6, Math.round(resolveCurveSegments(10, lod, style, 6))),
        capBottom: true,
        capTop: true,
      });
      parts.push(translateMesh(foot, fx, 0, fz));
      contacts.push([fx, 0, fz]);
    }

    // Neck connecting hub up to display mount
    parts.push(
      buildStrutMesh({
        start: [0, hubY + 0.01, hubZ],
        end: [0, isCrt ? headBottomY + 0.02 : headCenterY, isCrt ? hubZ : rearMountZ - 0.012],
        widthMeters: 0.022,
        depthMeters: 0.022,
        isRound: true,
        lod,
        style,
      }),
    );
    if (!isCrt) {
      parts.push(
        buildUprightPanel(0.095, 0.095, 0.012, 0, headCenterY, rearMountZ - 0.012, bevel, lod, style, 0.01),
      );
    }

    return {
      standMesh: mergeMeshes(parts),
      hingePivot: [0, isCrt ? headBottomY + 0.01 : headCenterY, isCrt ? hubZ : rearMountZ],
      groundContacts: contacts,
      baseFootprint: contacts,
      wallBackZ: null,
    };
  }

  if (params.standStyle === 'ergonomic-arm') {
    // Articulated studio/developer desk arm (C-clamp base at Y=0 + rear steel pole + elbow arm + VESA bracket)
    const poleZ = rearMountZ - 0.14;
    const poleX = Math.min(outerWidth * 0.24, 0.12);
    const poleTopY = Math.max(headCenterY + 0.06, headBottomY + 0.18);
    const clampW = 0.095;
    const clampD = 0.095;

    // Sturdy weighted desk clamp base plate sitting flush at Y = 0
    const rawClamp = buildExtrudedPanelMesh({
      shape: 'rounded-rectangle',
      widthMeters: clampW,
      depthMeters: clampD,
      thicknessMeters: 0.018,
      bevelMeters: bevel,
      cornerRadiusMeters: 0.012,
      lod,
      style,
      yBottomMeters: 0,
    });
    parts.push(translateMesh(rawClamp, poleX, 0, poleZ));

    // Vertical chrome/steel support pole
    const pole = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0.016, radius: 0.022 },
        { y: 0.032, radius: 0.017 },
        { y: poleTopY, radius: 0.017 },
        { y: poleTopY + 0.008, radius: 0.014 },
      ],
      radialSegments: Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8))),
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(pole, poleX, 0, poleZ));

    // Collar clamp on pole at headCenterY
    const collar = buildRevolutionSurfaceMesh({
      profile: [
        { y: -0.024, radius: 0.025 },
        { y: 0.024, radius: 0.025 },
      ],
      radialSegments: Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8))),
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(collar, poleX, headCenterY, poleZ));

    // Two-segment articulated elbow arm from pole -> elbow -> rear VESA plate
    const elbowX = poleX * 0.55 + 0.05;
    const elbowZ = (poleZ + rearMountZ) * 0.5;
    const armPath = buildFilletedPolyline({
      points: [
        [poleX, headCenterY, poleZ],
        [elbowX, headCenterY, elbowZ],
        [0, headCenterY, rearMountZ - 0.028],
        [0, headCenterY, rearMountZ - 0.006],
      ],
      bendRadiusMeters: 0.018,
      segmentsPerBend: 3,
    });
    parts.push(
      buildSweepTubeMesh({
        path: armPath,
        radiusXMeters: 0.015,
        crossSection: 'round',
        capEnds: true,
        lod,
        style,
      }),
    );

    // VESA 100x100 mount plate
    parts.push(
      buildUprightPanel(0.105, 0.105, 0.014, 0, headCenterY, rearMountZ - 0.014, bevel, lod, style, 0.01),
    );

    const contacts: VectorTuple[] = [
      [poleX - clampW * 0.45, 0, poleZ - clampD * 0.45],
      [poleX + clampW * 0.45, 0, poleZ - clampD * 0.45],
      [poleX + clampW * 0.45, 0, poleZ + clampD * 0.45],
      [poleX - clampW * 0.45, 0, poleZ + clampD * 0.45],
    ];
    return {
      standMesh: mergeMeshes(parts),
      hingePivot: [0, headCenterY, rearMountZ],
      groundContacts: contacts,
      baseFootprint: contacts,
      wallBackZ: null,
    };
  }

  if (params.standStyle === 'desk-console') {
    // Heavy integrated console plinth / rubber-footed CRT desk base (Fallout RobCo / IBM Terminal / Sony PVM)
    const plinthW = outerWidth * 0.86;
    const plinthD = isCrt ? Math.max(0.2, params.bodyDepthMeters * 0.78) : Math.max(0.18, outerWidth * 0.36);
    const plinthZ = isCrt ? -params.bodyDepthMeters * 0.42 : -0.04;
    const footH = 0.012;
    const bodyH = Math.max(0.024, headBottomY - footH + 0.008);

    // Main weighted plinth slab sitting above rubber feet
    parts.push(
      buildBoxPanel(
        plinthW,
        bodyH,
        plinthD,
        0,
        footH + bodyH * 0.5,
        plinthZ,
        bevel,
        lod,
        style,
        0.012,
      ),
    );

    // 4 rubber feet grounded flush at Y = 0
    const fx = plinthW * 0.42;
    const fz = plinthD * 0.4;
    const contacts: VectorTuple[] = [];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = sx * fx;
        const pz = plinthZ + sz * fz;
        parts.push(
          buildBoxPanel(0.036, footH, 0.036, px, footH * 0.5, pz, 0, lod, style, 0.006),
        );
        contacts.push([px, 0, pz]);
      }
    }

    // If used on a flat LCD/curved screen, add a sturdy vertical riser spine up to VESA mount
    if (!isCrt) {
      parts.push(
        buildBoxPanel(
          0.078,
          headCenterY - (footH + bodyH) + 0.03,
          0.034,
          0,
          (footH + bodyH + headCenterY) * 0.5,
          rearMountZ - 0.02,
          bevel,
          lod,
          style,
        ),
      );
      parts.push(
        buildUprightPanel(0.1, 0.1, 0.012, 0, headCenterY, rearMountZ - 0.012, bevel, lod, style, 0.01),
      );
    }

    return {
      standMesh: mergeMeshes(parts),
      hingePivot: [0, isCrt ? headBottomY + 0.015 : headCenterY, isCrt ? plinthZ : rearMountZ],
      groundContacts: contacts,
      baseFootprint: contacts,
      wallBackZ: null,
    };
  }

  if (params.standStyle === 'dual-feet') {
    // Sleek gaming / ultrawide V-splayed dual legs + angled central spine column
    const legSpanX = Math.min(outerWidth * 0.36, 0.34);
    const frontFootZ = Math.min(0.14, Math.max(0.08, outerWidth * 0.14));
    const rearHubZ = Math.min(rearMountZ - 0.045, -0.075);
    const legThick = 0.018;
    const legWidth = 0.032;

    // Left & right splayed aluminum V-legs resting flush on Y = 0
    for (const side of [-1, 1]) {
      parts.push(
        buildStrutMesh({
          start: [0, legThick * 0.5, rearHubZ],
          end: [side * legSpanX, legThick * 0.5, frontFootZ],
          widthMeters: legWidth,
          depthMeters: legThick,
          isRound: false,
          lod,
          style,
        }),
      );
      // Small front rubber foot pad touching Y = 0
      parts.push(
        buildBoxPanel(legWidth * 1.15, 0.008, 0.034, side * legSpanX, 0.004, frontFootZ, 0, lod, style, 0.004),
      );
    }
    // Rear anchor foot hub grounded at Y = 0
    parts.push(
      buildBoxPanel(0.085, 0.022, 0.075, 0, 0.011, rearHubZ, bevel, lod, style, 0.01),
    );

    // Sculpted rear angled riser column up to VESA hinge
    const colTopY = isCrt ? headBottomY + 0.025 : headCenterY;
    const colTopZ = isCrt ? rearMountZ * 0.5 : rearMountZ - 0.018;
    const colDy = colTopY - 0.018;
    const colDz = colTopZ - rearHubZ;
    const colIsSteep = Math.abs(colDy) / Math.max(Math.hypot(colDy, colDz), 1e-4) > 0.92;
    parts.push(
      buildStrutMesh({
        start: [0, 0.018, rearHubZ],
        end: [0, colTopY, colTopZ],
        widthMeters: colIsSteep ? 0.028 : 0.056,
        depthMeters: colIsSteep ? 0.056 : 0.028,
        isRound: false,
        lod,
        style,
      }),
    );
    parts.push(
      buildUprightPanel(0.11, 0.11, 0.014, 0, colTopY, rearMountZ - 0.014, bevel, lod, style, 0.01),
    );

    const contacts: VectorTuple[] = [
      [-legSpanX, 0, frontFootZ],
      [legSpanX, 0, frontFootZ],
      [0, 0, rearHubZ],
    ];
    return {
      standMesh: mergeMeshes(parts),
      hingePivot: [0, colTopY, rearMountZ],
      groundContacts: contacts,
      baseFootprint: contacts,
      wallBackZ: null,
    };
  }

  // Default: 'pedestal' — Classic weighted beveled base plate + angled neck column + VESA hinge
  const baseW = isCrt
    ? Math.min(Math.max(outerWidth * 0.68, 0.24), 0.42)
    : Math.min(Math.max(outerWidth * 0.44, 0.19), 0.38);
  const baseD = isCrt
    ? baseW
    : Math.min(Math.max(outerWidth * 0.34, 0.17), 0.26);
  const baseZ = isCrt ? -params.bodyDepthMeters * 0.34 : Math.min(rearMountZ * 0.45, -0.02);
  const baseThick = isCrt ? 0.028 : 0.014;

  const basePlate = buildExtrudedPanelMesh({
    shape: isCrt ? 'round' : 'rounded-rectangle',
    widthMeters: baseW,
    depthMeters: baseD,
    thicknessMeters: baseThick,
    bevelMeters: bevel,
    cornerRadiusMeters: 0.018,
    lod,
    style,
    yBottomMeters: 0,
  });
  parts.push(translateMesh(basePlate, 0, 0, baseZ));

  if (isCrt) {
    // Classic 90s CRT tilt-swivel bowl collar under the CRT chassis
    const swivelTopY = Math.max(baseThick + 0.024, headBottomY + 0.012);
    const collar = buildRevolutionSurfaceMesh({
      profile: [
        { y: baseThick, radius: baseW * 0.38 },
        { y: (baseThick + swivelTopY) * 0.5, radius: baseW * 0.28 },
        { y: swivelTopY, radius: baseW * 0.39 },
      ],
      radialSegments: Math.max(8, Math.round(resolveCurveSegments(18, lod, style, 8))),
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(collar, 0, 0, baseZ));
  } else {
    // Clean modern angled aluminum neck rising from rear of base plate to VESA mount
    const neckBotZ = baseZ - baseD * 0.26;
    const neckTopZ = rearMountZ - 0.016;
    const colW = Math.min(0.068, Math.max(0.044, outerWidth * 0.095));
    const neckDy = headCenterY - baseThick * 0.85;
    const neckDz = neckTopZ - neckBotZ;
    const neckIsSteep = Math.abs(neckDy) / Math.max(Math.hypot(neckDy, neckDz), 1e-4) > 0.92;
    parts.push(
      buildStrutMesh({
        start: [0, baseThick * 0.85, neckBotZ],
        end: [0, headCenterY, neckTopZ],
        widthMeters: neckIsSteep ? 0.022 : colW,
        depthMeters: neckIsSteep ? colW : 0.022,
        isRound: false,
        lod,
        style,
      }),
    );
    parts.push(
      buildUprightPanel(0.1, 0.1, 0.014, 0, headCenterY, rearMountZ - 0.014, bevel, lod, style, 0.01),
    );
  }

  const halfW = baseW * 0.48;
  const halfD = (isCrt ? baseW : baseD) * 0.48;
  const contacts: VectorTuple[] = [
    [-halfW, 0, baseZ - halfD],
    [halfW, 0, baseZ - halfD],
    [halfW, 0, baseZ + halfD],
    [-halfW, 0, baseZ + halfD],
  ];

  return {
    standMesh: mergeMeshes(parts),
    hingePivot: [0, mountY, isCrt ? baseZ : rearMountZ],
    groundContacts: contacts,
    baseFootprint: contacts,
    wallBackZ: null,
  };
}
