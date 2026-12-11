import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import type {
  ArtisticStyleId,
  AssetLod,
  MeshData,
  VectorTuple,
} from '../../../model/assets/contract';
import type { DesignStyleId } from '../../../model/design-styles/contract';
import {
  isCrtMonitorType,
  type MonitorParameters,
  type MonitorUnitPlacement,
} from '../../../model/families/electronics/monitor';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
} from '../../shared/panel';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import { buildSpunTrumpetBaseMesh } from '../../shared/retro-futurist';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';
import { buildBoxPanel, buildUprightPanel } from './screen-geometry';

export interface StandBuildInput {
  readonly params: MonitorParameters;
  readonly outerWidth: number;
  readonly outerHeight: number;
  readonly rearMountZ: number;
  readonly headCenterY: number;
  readonly placements?: readonly MonitorUnitPlacement[];
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
}

export interface StandGeometryResult {
  readonly standMesh: MeshData;
  readonly hingePivot: VectorTuple;
  readonly groundContacts: readonly VectorTuple[];
  readonly baseFootprint: readonly VectorTuple[];
  readonly wallBackZ: number | null;
}

interface VesaMountTarget {
  readonly index: 1 | 2 | 3;
  readonly role: 'primary' | 'right' | 'left';
  readonly vesa: VectorTuple;
  readonly rearNormal: VectorTuple;
  readonly backNode: VectorTuple;
  readonly yawRad: number;
}

function buildRotatedVesaHead(
  target: VesaMountTarget,
  bevel: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const parts: MeshData[] = [];
  // Flush 100x100 mm VESA mounting plate oriented to match the monitor's exact yaw
  const rawPlate = buildUprightPanel(
    0.104,
    0.104,
    0.015,
    0,
    0,
    -0.013,
    bevel,
    lod,
    style,
    0.01,
  );
  const rotPlate = rotateMeshEulerXYZ(rawPlate, 0, target.yawRad, 0);
  parts.push(translateMesh(rotPlate, target.vesa[0], target.vesa[1], target.vesa[2]));

  // Compact tilt-swivel yoke collar bridging the VESA plate rear to backNode
  const plateBack: VectorTuple = [
    target.vesa[0] + target.rearNormal[0] * 0.008,
    target.vesa[1],
    target.vesa[2] + target.rearNormal[2] * 0.008,
  ];
  parts.push(
    buildStrutMesh({
      start: plateBack,
      end: target.backNode,
      widthMeters: 0.032,
      depthMeters: 0.032,
      isRound: true,
      lod,
      style,
    }),
  );

  // Spherical/cylindrical VESA tilt pivot drum right at backNode
  const radialSegs = Math.max(6, Math.round(resolveCurveSegments(12, lod, style, 6)));
  const knuckle = buildRevolutionSurfaceMesh({
    profile: [
      { y: -0.022, radius: 0.017 },
      { y: 0.022, radius: 0.017 },
    ],
    radialSegments: radialSegs,
    capBottom: true,
    capTop: true,
  });
  parts.push(translateMesh(knuckle, target.backNode[0], target.backNode[1], target.backNode[2]));

  return mergeMeshes(parts);
}

function buildArticulatedArmRig(
  params: MonitorParameters,
  targets: readonly VesaMountTarget[],
  bevel: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): StandGeometryResult {
  const parts: MeshData[] = [];
  const radialSegs = Math.max(8, Math.round(resolveCurveSegments(14, lod, style, 8)));

  let minVesaZ = Infinity;
  let maxVesaY = 0;
  let sumVesaY = 0;
  let minTargetX = Infinity;
  let maxTargetX = -Infinity;
  for (const t of targets) {
    if (t.backNode[2] < minVesaZ) minVesaZ = t.backNode[2];
    if (t.vesa[1] > maxVesaY) maxVesaY = t.vesa[1];
    sumVesaY += t.vesa[1];
    if (t.backNode[0] < minTargetX) minTargetX = t.backNode[0];
    if (t.backNode[0] > maxTargetX) maxTargetX = t.backNode[0];
  }
  const avgVesaY = sumVesaY / Math.max(1, targets.length);
  const primaryTarget = targets[0];
  const isSingle = targets.length === 1;
  const armModel = params.armModel;
  const showCableChannel = (params.hasCableChannel ?? true) && lod < 2;

  // Build every monitor's angled VESA 100x100 mounting plate & tilt knuckle first
  for (const t of targets) {
    parts.push(buildRotatedVesaHead(t, bevel, lod, style));
  }

  if (armModel === 'dual-rail') {
    // Horizontal aluminum crossbar rail + sliding VESA carriages + central heavy C-clamp mast
    const hubZ = minVesaZ - (isSingle ? 0.12 : 0.135);
    const clampW = isSingle ? 0.12 : 0.165;
    const clampD = 0.115;
    const railY = primaryTarget ? primaryTarget.vesa[1] : avgVesaY;

    // Wide heavy C-clamp desk base plate flush on Y = 0
    parts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          shape: 'rounded-rectangle',
          widthMeters: clampW,
          depthMeters: clampD,
          thicknessMeters: 0.022,
          bevelMeters: bevel,
          cornerRadiusMeters: 0.012,
          lod,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        hubZ,
      ),
    );
    // Rear clamp overhang lip detail
    parts.push(
      buildBoxPanel(clampW * 0.72, 0.032, 0.022, 0, 0.024, hubZ - clampD * 0.42, bevel, lod, style, 0.004),
    );

    // Central heavy steel mast rising up to crossbar saddle
    const mastTopY = Math.max(railY + 0.06, maxVesaY * 0.92);
    const mast = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0.02, radius: 0.028 },
        { y: 0.042, radius: 0.022 },
        { y: mastTopY, radius: 0.022 },
        { y: mastTopY + 0.01, radius: 0.017 },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(mast, 0, 0, hubZ));

    // Central crossbar clamping saddle block
    parts.push(
      buildBoxPanel(0.088, 0.068, 0.062, 0, railY, hubZ + 0.006, bevel, lod, style, 0.008),
    );
    if (showCableChannel) {
      // Snap-on vertical rear cable organizer loop on the central mast
      parts.push(
        buildBoxPanel(0.036, 0.044, 0.018, 0, Math.max(0.09, railY * 0.52), hubZ - 0.028, 0, lod, style, 0.004),
      );
    }

    const railBeamZ = hubZ + 0.022;
    if (isSingle && primaryTarget) {
      // Sleek studio crossbar bar + central sliding carriage
      parts.push(
        buildBoxPanel(0.28, 0.034, 0.024, 0, railY, railBeamZ, bevel, lod, style, 0.005),
      );
      parts.push(
        buildStrutMesh({
          start: [0, railY, railBeamZ],
          end: primaryTarget.backNode,
          widthMeters: 0.034,
          depthMeters: 0.03,
          isRound: false,
          lod,
          style,
        }),
      );
    } else {
      // Multi-monitor swept horizontal crossbar rail matching monitor layout span
      const sorted = [...targets].sort((a, b) => a.backNode[0] - b.backNode[0]);
      const centerHub: VectorTuple = [0, railY, railBeamZ];
      const railNodes: VectorTuple[] = [];
      for (const t of sorted) {
        const isCenter = Math.abs(t.backNode[0]) < 0.04;
        const nodeZ = isCenter
          ? railBeamZ
          : Math.min(railBeamZ + 0.055, t.backNode[2] - 0.036);
        railNodes.push([t.backNode[0], railY, nodeZ]);
      }

      // Connect central hub saddle smoothly along swept crossbar wings through every wing carriage
      const leftMost = railNodes[0];
      const rightMost = railNodes[railNodes.length - 1];
      if (leftMost && rightMost) {
        const extendWing = (node: VectorTuple, extraMeters: number): VectorTuple => {
          const dx = node[0] - centerHub[0];
          const dz = node[2] - centerHub[2];
          const len = Math.hypot(dx, dz) || 1;
          return [node[0] + (dx / len) * extraMeters, railY, node[2] + (dz / len) * extraMeters];
        };
        const leftTip = extendWing(leftMost, 0.04);
        const rightTip = extendWing(rightMost, 0.04);
        parts.push(
          buildStrutMesh({
            start: centerHub,
            end: leftTip,
            widthMeters: 0.026,
            depthMeters: 0.038,
            isRound: false,
            lod,
            style,
          }),
        );
        parts.push(
          buildStrutMesh({
            start: centerHub,
            end: rightTip,
            widthMeters: 0.026,
            depthMeters: 0.038,
            isRound: false,
            lod,
            style,
          }),
        );
        // End caps on both tips of crossbar rail
        parts.push(buildBoxPanel(0.018, 0.044, 0.034, leftTip[0], railY, leftTip[2], 0, lod, style, 0.004));
        parts.push(buildBoxPanel(0.018, 0.044, 0.034, rightTip[0], railY, rightTip[2], 0, lod, style, 0.004));
      }

      // Sliding carriage clamp + individual vertical height slider + forward VESA bridge for each monitor
      for (let i = 0; i < sorted.length; i += 1) {
        const t = sorted[i];
        const rn = railNodes[i];
        if (!t || !rn) continue;
        const clampBlock: VectorTuple = [rn[0], railY, rn[2]];
        parts.push(
          buildBoxPanel(0.048, 0.056, 0.046, clampBlock[0], clampBlock[1], clampBlock[2], bevel, lod, style, 0.006),
        );
        if (Math.abs(t.backNode[1] - railY) > 0.008) {
          // Machined vertical micro-height slider post
          parts.push(
            buildStrutMesh({
              start: clampBlock,
              end: [clampBlock[0], t.backNode[1], clampBlock[2]],
              widthMeters: 0.022,
              depthMeters: 0.022,
              isRound: false,
              lod,
              style,
            }),
          );
        }
        parts.push(
          buildStrutMesh({
            start: [clampBlock[0], t.backNode[1], clampBlock[2]],
            end: t.backNode,
            widthMeters: 0.028,
            depthMeters: 0.028,
            isRound: false,
            lod,
            style,
          }),
        );
      }
    }

    const contacts: VectorTuple[] = [
      [-clampW * 0.45, 0, hubZ - clampD * 0.45],
      [clampW * 0.45, 0, hubZ - clampD * 0.45],
      [clampW * 0.45, 0, hubZ + clampD * 0.45],
      [-clampW * 0.45, 0, hubZ + clampD * 0.45],
    ];
    return {
      standMesh: mergeMeshes(parts),
      hingePivot: primaryTarget ? primaryTarget.vesa : [0, avgVesaY, minVesaZ],
      groundContacts: contacts,
      baseFootprint: contacts,
      wallBackZ: null,
    };
  }

  if (armModel === 'pole-articulated') {
    // Tall steel mast + height-matched sliding clamp collars + segmented knuckle arms
    const hubZ = minVesaZ - (isSingle ? 0.145 : 0.165);
    const poleX = isSingle ? 0.06 : 0;
    const clampW = isSingle ? 0.11 : 0.135;
    const clampD = 0.115;
    const poleTopY = maxVesaY + 0.085;

    // Sturdy C-clamp desk base plate flush at Y = 0
    parts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          shape: 'rounded-rectangle',
          widthMeters: clampW,
          depthMeters: clampD,
          thicknessMeters: 0.02,
          bevelMeters: bevel,
          cornerRadiusMeters: 0.012,
          lod,
          style,
          yBottomMeters: 0,
        }),
        poleX,
        0,
        hubZ,
      ),
    );
    // C-clamp rear tightening yoke & screw cap
    parts.push(
      buildBoxPanel(0.055, 0.036, 0.026, poleX, 0.026, hubZ - clampD * 0.42, bevel, lod, style, 0.005),
    );

    // Tall vertical tubular brushed-steel pole
    const pole = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0.018, radius: 0.026 },
        { y: 0.038, radius: 0.02 },
        { y: poleTopY, radius: 0.02 },
        { y: poleTopY + 0.01, radius: 0.016 },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(pole, poleX, 0, hubZ));
    if (showCableChannel) {
      // Mid-pole clip ring & rear channel guide
      parts.push(
        buildBoxPanel(0.048, 0.026, 0.024, poleX, Math.max(0.09, poleTopY * 0.45), hubZ - 0.022, 0, lod, style, 0.005),
      );
    }

    // Individual sliding collar + 2-segment articulated knuckle arm per monitor at exact vesaY
    for (const t of targets) {
      const collarY = t.vesa[1];
      const collar = buildRevolutionSurfaceMesh({
        profile: [
          { y: -0.024, radius: 0.029 },
          { y: 0.024, radius: 0.029 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      });
      parts.push(translateMesh(collar, poleX, collarY, hubZ));

      const isCenterOfThree = targets.length === 3 && t.role === 'primary';
      if (isCenterOfThree) {
        // Direct compact telescoping forward bridge from pole collar to center monitor VESA head
        parts.push(
          buildStrutMesh({
            start: [poleX, collarY, hubZ + 0.02],
            end: t.backNode,
            widthMeters: 0.032,
            depthMeters: 0.028,
            isRound: false,
            lod,
            style,
          }),
        );
      } else {
        // Two-segment articulated knuckle arm: pole collar -> elbow hinge drum -> VESA backNode
        const sideSign = isSingle ? 1 : t.backNode[0] >= poleX ? 1 : -1;
        const elbowX = isSingle
          ? poleX + 0.085
          : poleX + (t.backNode[0] - poleX) * 0.54 + sideSign * 0.025;
        const elbowZ = Math.min(hubZ, t.backNode[2] - 0.035) - (isSingle ? 0.015 : 0.055);
        const elbowPt: VectorTuple = [elbowX, collarY, elbowZ];

        parts.push(
          buildStrutMesh({
            start: [poleX, collarY, hubZ],
            end: elbowPt,
            widthMeters: 0.024,
            depthMeters: 0.032,
            isRound: false,
            lod,
            style,
          }),
        );
        // Cylindrical mid-elbow pivot barrel joint
        const elbowJoint = buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.024, radius: 0.019 },
            { y: 0.024, radius: 0.019 },
          ],
          radialSegments: Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 6))),
          capBottom: true,
          capTop: true,
        });
        parts.push(translateMesh(elbowJoint, elbowPt[0], elbowPt[1], elbowPt[2]));

        parts.push(
          buildStrutMesh({
            start: elbowPt,
            end: t.backNode,
            widthMeters: 0.022,
            depthMeters: 0.028,
            isRound: false,
            lod,
            style,
          }),
        );
      }
    }

    const contacts: VectorTuple[] = [
      [poleX - clampW * 0.45, 0, hubZ - clampD * 0.45],
      [poleX + clampW * 0.45, 0, hubZ - clampD * 0.45],
      [poleX + clampW * 0.45, 0, hubZ + clampD * 0.45],
      [poleX - clampW * 0.45, 0, hubZ + clampD * 0.45],
    ];
    return {
      standMesh: mergeMeshes(parts),
      hingePivot: primaryTarget ? primaryTarget.vesa : [0, avgVesaY, minVesaZ],
      groundContacts: contacts,
      baseFootprint: contacts,
      wallBackZ: null,
    };
  }

  if (armModel === 'heavy-boom') {
    // Heavy-duty industrial twin-strut parallelogram boom arm with reinforced turret base
    const hubZ = minVesaZ - (isSingle ? 0.16 : 0.185);
    const clampW = isSingle ? 0.13 : 0.155;
    const clampD = 0.13;
    const turretTopY = 0.11;

    // Extra-heavy bolted base plate flush at Y = 0
    parts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          shape: 'rounded-rectangle',
          widthMeters: clampW,
          depthMeters: clampD,
          thicknessMeters: 0.026,
          bevelMeters: bevel,
          cornerRadiusMeters: 0.014,
          lod,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        hubZ,
      ),
    );
    // Heavy rotary base drum turret
    const turret = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0.024, radius: 0.042 },
        { y: 0.044, radius: 0.034 },
        { y: turretTopY, radius: 0.034 },
        { y: turretTopY + 0.012, radius: 0.028 },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(turret, 0, 0, hubZ));

    for (let idx = 0; idx < targets.length; idx += 1) {
      const t = targets[idx];
      if (!t) continue;
      const isCenterOfThree = targets.length === 3 && t.role === 'primary';
      const turretY = 0.068 + (targets.length === 3 && !isCenterOfThree ? 0.024 : 0);
      const elbowY = Math.min(t.vesa[1] - 0.055, Math.max(0.105, t.vesa[1] * 0.44));
      const elbowX = isSingle
        ? 0.125
        : isCenterOfThree
          ? 0
          : t.backNode[0] * 0.52;
      const elbowZ = isCenterOfThree
        ? hubZ - 0.025
        : Math.min(hubZ, t.backNode[2] - 0.055) - (isSingle ? 0.025 : 0.065);
      const elbowPt: VectorTuple = [elbowX, elbowY, elbowZ];

      // Heavy cast lower arm link
      parts.push(
        buildStrutMesh({
          start: [0, turretY, hubZ],
          end: elbowPt,
          widthMeters: 0.034,
          depthMeters: 0.036,
          isRound: false,
          lod,
          style,
        }),
      );
      if (showCableChannel) {
        parts.push(
          buildBoxPanel(
            0.032,
            0.022,
            0.028,
            elbowPt[0] * 0.5,
            (turretY + elbowPt[1]) * 0.5 - 0.018,
            (hubZ + elbowPt[2]) * 0.5,
            0,
            lod,
            style,
            0.004,
          ),
        );
      }

      // Industrial bolted elbow knuckle housing
      parts.push(
        buildBoxPanel(0.044, 0.064, 0.044, elbowPt[0], elbowPt[1] + 0.008, elbowPt[2], bevel, lod, style, 0.006),
      );

      // Twin parallel tubular parallelogram boom struts rising to VESA swivel head
      const strutOffsetY = 0.019;
      for (const dy of [-strutOffsetY, strutOffsetY]) {
        parts.push(
          buildStrutMesh({
            start: [elbowPt[0], elbowPt[1] + 0.008 + dy, elbowPt[2]],
            end: [t.backNode[0], t.backNode[1] + dy, t.backNode[2]],
            widthMeters: 0.014,
            depthMeters: 0.014,
            isRound: true,
            lod,
            style,
          }),
        );
      }
      // Mid-span parallelogram tension clamp block
      const midX = (elbowPt[0] + t.backNode[0]) * 0.5;
      const midY = (elbowPt[1] + 0.008 + t.backNode[1]) * 0.5;
      const midZ = (elbowPt[2] + t.backNode[2]) * 0.5;
      parts.push(buildBoxPanel(0.026, 0.056, 0.026, midX, midY, midZ, 0, lod, style, 0.004));

      // Vertical VESA end-yoke tying twin struts cleanly into backNode
      parts.push(
        buildBoxPanel(0.034, 0.06, 0.034, t.backNode[0], t.backNode[1], t.backNode[2], bevel, lod, style, 0.005),
      );
    }

    const contacts: VectorTuple[] = [
      [-clampW * 0.45, 0, hubZ - clampD * 0.45],
      [clampW * 0.45, 0, hubZ - clampD * 0.45],
      [clampW * 0.45, 0, hubZ + clampD * 0.45],
      [-clampW * 0.45, 0, hubZ + clampD * 0.45],
    ];
    return {
      standMesh: mergeMeshes(parts),
      hingePivot: primaryTarget ? primaryTarget.vesa : [0, avgVesaY, minVesaZ],
      groundContacts: contacts,
      baseFootprint: contacts,
      wallBackZ: null,
    };
  }

  // Default articulated arm model: 'gas-spring' — Ergotron LX style pneumatic gas-spring piston arm(s)
  const hubZ = minVesaZ - (isSingle ? 0.15 : 0.175);
  const clampW = isSingle ? 0.115 : 0.14;
  const clampD = 0.115;
  const turretHeight = isSingle ? 0.105 : 0.125;

  // Sculpted die-cast C-clamp desk base flush on Y = 0
  parts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        shape: 'rounded-rectangle',
        widthMeters: clampW,
        depthMeters: clampD,
        thicknessMeters: 0.022,
        bevelMeters: bevel,
        cornerRadiusMeters: 0.015,
        lod,
        style,
        yBottomMeters: 0,
      }),
      0,
      0,
      hubZ,
    ),
  );
  // Central vertical rotary turret hub
  const baseHub = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0.02, radius: 0.036 },
      { y: 0.038, radius: 0.028 },
      { y: turretHeight, radius: 0.028 },
      { y: turretHeight + 0.01, radius: 0.022 },
    ],
    radialSegments: radialSegs,
    capBottom: true,
    capTop: true,
  });
  parts.push(translateMesh(baseHub, 0, 0, hubZ));

  for (const t of targets) {
    const isCenterOfThree = targets.length === 3 && t.role === 'primary';
    const startY = isCenterOfThree ? turretHeight - 0.016 : 0.072;
    const minElbowY = isCenterOfThree ? startY + 0.055 : 0.11;
    const rawElbowY = Math.max(minElbowY, t.vesa[1] * 0.48);
    const elbowY = Math.min(t.vesa[1] - 0.032, rawElbowY);
    const safeElbowY = Math.abs(elbowY - startY) < 0.025 ? startY + 0.045 : elbowY;
    const elbowX = isSingle
      ? 0.125
      : isCenterOfThree
        ? 0
        : t.backNode[0] * 0.56;
    const elbowZ = isCenterOfThree
      ? hubZ - 0.032
      : Math.min(hubZ, t.backNode[2] - 0.045) - (isSingle ? 0.02 : 0.06);
    const elbowPt: VectorTuple = [elbowX, safeElbowY, elbowZ];
    const startPt: VectorTuple = [0, startY, hubZ];
    const lowerDist = Math.hypot(
      elbowPt[0] - startPt[0],
      elbowPt[1] - startPt[1],
      elbowPt[2] - startPt[2],
    );

    if (isCenterOfThree || lowerDist < 0.095) {
      // Straight machined riser arm for center-of-three or compact spans to avoid hairpin tube folds
      parts.push(
        buildStrutMesh({
          start: startPt,
          end: elbowPt,
          widthMeters: 0.034,
          depthMeters: 0.04,
          isRound: false,
          lod,
          style,
        }),
      );
    } else {
      // Sweeping lower cast aluminum arm segment with monotonic mid-node (never folds back on Z)
      const midPt: VectorTuple = [
        elbowX * 0.52,
        (startY + safeElbowY) * 0.5,
        (hubZ + elbowZ) * 0.5 - 0.012,
      ];
      const seg1Len = Math.hypot(
        midPt[0] - startPt[0],
        midPt[1] - startPt[1],
        midPt[2] - startPt[2],
      );
      const seg2Len = Math.hypot(
        elbowPt[0] - midPt[0],
        elbowPt[1] - midPt[1],
        elbowPt[2] - midPt[2],
      );
      const safeBendRadius = Math.min(0.02, seg1Len * 0.3, seg2Len * 0.3);
      const lowerPath = buildFilletedPolyline({
        points: [startPt, midPt, elbowPt],
        bendRadiusMeters: safeBendRadius,
        segmentsPerBend: 3,
      });
      parts.push(
        buildSweepTubeMesh({
          path: lowerPath,
          radiusXMeters: 0.017,
          radiusYMeters: 0.021,
          crossSection: 'rounded-rect',
          capEnds: true,
          lod,
          style,
        }),
      );
    }
    if (showCableChannel) {
      // Under-arm cable routing sleeve tucked along the lower arm
      parts.push(
        buildBoxPanel(
          0.026,
          0.018,
          0.034,
          elbowPt[0] * 0.52,
          (startY + safeElbowY) * 0.5 - 0.02,
          (hubZ + elbowPt[2]) * 0.5 - 0.008,
          0,
          lod,
          style,
          0.004,
        ),
      );
    }

    // Cylindrical swivel elbow barrel with machined top/bottom caps
    const elbowBarrel = buildRevolutionSurfaceMesh({
      profile: [
        { y: -0.028, radius: 0.022 },
        { y: 0.028, radius: 0.022 },
      ],
      radialSegments: Math.max(8, Math.round(resolveCurveSegments(12, lod, style, 6))),
      capBottom: true,
      capTop: true,
    });
    parts.push(translateMesh(elbowBarrel, elbowPt[0], elbowPt[1], elbowPt[2]));

    // Upper sculpted pneumatic gas-spring housing rising from elbow up to VESA head
    parts.push(
      buildStrutMesh({
        start: [elbowPt[0], elbowPt[1] + 0.014, elbowPt[2]],
        end: [t.backNode[0], t.backNode[1] + 0.008, t.backNode[2]],
        widthMeters: 0.028,
        depthMeters: 0.036,
        isRound: false,
        lod,
        style,
      }),
    );
    // Secondary lower hydraulic gas-spring piston cylinder rod underneath the main arm
    parts.push(
      buildStrutMesh({
        start: [elbowPt[0], elbowPt[1] - 0.014, elbowPt[2]],
        end: [t.backNode[0], t.backNode[1] - 0.016, t.backNode[2]],
        widthMeters: 0.012,
        depthMeters: 0.012,
        isRound: true,
        lod,
        style,
      }),
    );
  }

  const contacts: VectorTuple[] = [
    [-clampW * 0.45, 0, hubZ - clampD * 0.45],
    [clampW * 0.45, 0, hubZ - clampD * 0.45],
    [clampW * 0.45, 0, hubZ + clampD * 0.45],
    [-clampW * 0.45, 0, hubZ + clampD * 0.45],
  ];

  // Keep unused variable guard clean for span metrics
  void minTargetX;
  void maxTargetX;

  return {
    standMesh: mergeMeshes(parts),
    hingePivot: primaryTarget ? primaryTarget.vesa : [0, avgVesaY, minVesaZ],
    groundContacts: contacts,
    baseFootprint: contacts,
    wallBackZ: null,
  };
}

/**
 * Builds the selected stand or wall mount geometry, ensuring all desk-resting
 * supports sit strictly flush on Y = 0 and cleanly meet the display rear mount.
 */
export function buildMonitorStandGeometry(input: StandBuildInput): StandGeometryResult {
  const { params, outerWidth, outerHeight, rearMountZ, headCenterY, placements, lod, style } = input;
  const isCrt = isCrtMonitorType(params.displayType);
  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : 0.0025;
  const headBottomY = headCenterY - outerHeight * 0.5;
  const mountY = isCrt ? headBottomY + 0.015 : headCenterY;
  const showCableChannel = (params.hasCableChannel ?? true) && lod < 2;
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
    const activePlacements: readonly VesaMountTarget[] =
      placements && placements.length > 0
        ? placements.map((pl): VesaMountTarget => {
            const standoff = 0.032;
            return {
              index: pl.index,
              role: pl.role,
              vesa: [pl.vesaWorld[0], pl.vesaWorld[1], pl.vesaWorld[2]],
              rearNormal: [pl.rearNormalWorld[0], pl.rearNormalWorld[1], pl.rearNormalWorld[2]],
              backNode: [
                pl.vesaWorld[0] + pl.rearNormalWorld[0] * standoff,
                pl.vesaWorld[1],
                pl.vesaWorld[2] + pl.rearNormalWorld[2] * standoff,
              ],
              yawRad: pl.yawRadians,
            };
          })
        : [
            {
              index: 1,
              role: 'primary',
              vesa: [0, headCenterY, rearMountZ],
              rearNormal: [0, 0, -1],
              backNode: [0, headCenterY, rearMountZ - 0.032],
              yawRad: 0,
            },
          ];

    return buildArticulatedArmRig(params, activePlacements, bevel, lod, style);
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
    if (showCableChannel && !isCrt) {
      // Rear vertical cable routing clip sleeve along the central riser column
      parts.push(
        buildBoxPanel(0.038, 0.048, 0.018, 0, colTopY * 0.44, (rearHubZ + colTopZ) * 0.5 - 0.022, 0, lod, style, 0.004),
      );
    }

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

  if (input.designStyle === 'atompunk') {
    const trumpetH = isCrt ? Math.max(0.042, headBottomY + 0.014) : Math.max(0.032, baseThick * 2.2);
    parts.push(
      translateMesh(
        buildSpunTrumpetBaseMesh({
          bottomRadiusMeters: baseW * 0.48,
          waistRadiusMeters: Math.max(0.024, baseW * 0.14),
          topRadiusMeters: isCrt ? baseW * 0.34 : Math.max(0.032, baseW * 0.19),
          heightMeters: trumpetH,
          lod,
          style,
        }),
        0,
        0,
        baseZ,
      ),
    );
    if (!isCrt) {
      const neckBotZ = baseZ - baseD * 0.18;
      const neckTopZ = rearMountZ - 0.016;
      const colW = Math.min(0.062, Math.max(0.04, outerWidth * 0.09));
      const neckDy = headCenterY - trumpetH * 0.9;
      const neckDz = neckTopZ - neckBotZ;
      const neckIsSteep = Math.abs(neckDy) / Math.max(Math.hypot(neckDy, neckDz), 1e-4) > 0.92;
      parts.push(
        buildStrutMesh({
          start: [0, trumpetH * 0.9, neckBotZ],
          end: [0, headCenterY, neckTopZ],
          widthMeters: neckIsSteep ? 0.022 : colW,
          depthMeters: neckIsSteep ? colW : 0.022,
          isRound: true,
          lod,
          style,
        }),
      );
      parts.push(
        buildUprightPanel(0.1, 0.1, 0.014, 0, headCenterY, rearMountZ - 0.014, bevel, lod, style, 0.014),
      );
    }
  } else {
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
      if (showCableChannel) {
        // Integrated rear cable pass-through collar loop along lower neck column
        parts.push(
          buildBoxPanel(
            0.038,
            0.036,
            0.018,
            0,
            baseThick + (headCenterY - baseThick) * 0.38,
            neckBotZ + (neckTopZ - neckBotZ) * 0.38 - 0.02,
            0,
            lod,
            style,
            0.005,
          ),
        );
      }
    }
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
