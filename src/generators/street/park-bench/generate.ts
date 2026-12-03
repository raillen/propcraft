import {
  degreesToRadians,
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { createComponentRng } from '../../../core/random/prng';
import {
  getMaterialPresetDescriptor,
  type ArtisticStyleId,
  type AssetLod,
  type AssetRecipe,
  type AssetResult,
  type Diagnostic,
  type MaterialPresetId,
  type MeshData,
  type PartMaterialSpec,
  type VectorTuple,
} from '../../../model/assets/contract';
import type { DesignStyleId } from '../../../model/design-styles/contract';
import {
  computeParkBenchSlatWidths,
  PARK_BENCH_DEFAULT_PARAMETERS,
  PARK_BENCH_GENERATOR_ID,
  PARK_BENCH_GENERATOR_VERSION,
  type ParkBenchParameters,
} from '../../../model/families/street/park-bench';
import {
  buildGearComponent,
  buildLightStripComponent,
  buildPedestalSupportComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildTurnedVictorianFootMesh,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildBox(
  w: number,
  h: number,
  d: number,
  cx: number,
  yBottom: number,
  cz: number,
  bevel: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const effectiveStyle: ArtisticStyleId = lod === 2 ? 'realistic-pbr' : style;
  const raw = buildExtrudedPanelMesh({
    widthMeters: Math.max(0.002, w),
    depthMeters: Math.max(0.002, d),
    thicknessMeters: Math.max(0.002, h),
    shape: 'rectangle',
    bevelMeters: lod === 2 ? 0 : Math.min(bevel, Math.min(w, h, d) * 0.22),
    lod,
    style: effectiveStyle,
    yBottomMeters: 0,
  });
  return translateMesh(raw, cx, yBottom, cz);
}

function buildMaterialSpec(
  preset: MaterialPresetId,
  baseColor: string,
  roughness: number,
  metalness: number,
  p: ParkBenchParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
): PartMaterialSpec {
  const desc = getMaterialPresetDescriptor(preset);
  const isMetal = desc.category === 'metal' || preset === 'fantasy-ornate';
  return {
    preset,
    baseColor,
    roughness: clamp(roughness, 0.12, 0.96),
    metalness: isMetal ? clamp(metalness, 0, 1) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: preset === 'metal-oxidized' ? clamp(p.wearRatio * 0.7, 0, 0.75) : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection,
    tintSeed,
  };
}

function buildSideFrameMesh(
  xPos: number,
  p: ParkBenchParameters,
  slatThick: number,
  tiltRad: number,
  seatFrontZ: number,
  seatRearZ: number,
  isOuter: boolean,
  lod: AssetLod,
  style: ArtisticStyleId,
  designStyle: DesignStyleId,
): { readonly frame: MeshData; readonly arm: MeshData | null } {
  const seatUnderY = p.seatHeightMeters - slatThick;
  const backTopY = seatUnderY + Math.cos(tiltRad) * (p.backHeightMeters + 0.06);
  const backTopZ = seatRearZ - Math.sin(tiltRad) * (p.backHeightMeters + 0.06);
  const backMidY = seatUnderY + Math.cos(tiltRad) * (p.backHeightMeters * 0.45);
  const backMidZ = seatRearZ - Math.sin(tiltRad) * (p.backHeightMeters * 0.45);

  if (p.frameStyle === 'metal') {
    const tubeR = lod === 2 ? 0.017 : 0.018;
    const legFrontZ = seatFrontZ - 0.04;
    const legRearZ = seatRearZ + 0.025;
    const footFlare = 0.032;
    const padH = 0.012;
    const parts: MeshData[] = [];

    // Main swept cast-iron side leg + seat carrier + reclined backrest upright
    const spinePath = buildFilletedPolyline({
      points: [
        [xPos, padH, legFrontZ + footFlare],
        [xPos, seatUnderY - tubeR * 0.6, legFrontZ],
        [xPos, seatUnderY - tubeR * 0.6, seatRearZ - 0.01],
        [xPos, backTopY - 0.02, backTopZ],
      ],
      bendRadiusMeters: 0.055,
      segmentsPerBend: lod === 0 ? 5 : 3,
    });
    parts.push(
      buildSweepTubeMesh({
        path: spinePath,
        radiusXMeters: tubeR,
        radiusYMeters: tubeR * 1.15,
        crossSection: 'rounded-rect',
        lod,
        style,
      }),
    );

    // Rear angled leg meeting seat rear & splayed back to floor
    const rearLegPath = buildFilletedPolyline({
      points: [
        [xPos, seatUnderY - tubeR * 0.6, seatRearZ - 0.005],
        [xPos, seatUnderY * 0.5, legRearZ - 0.02],
        [xPos, padH, legRearZ - footFlare * 1.4],
      ],
      bendRadiusMeters: 0.045,
      segmentsPerBend: lod === 0 ? 4 : 2,
    });
    parts.push(
      buildSweepTubeMesh({
        path: rearLegPath,
        radiusXMeters: tubeR,
        radiusYMeters: tubeR * 1.1,
        crossSection: 'rounded-rect',
        lod,
        style,
      }),
    );

    // Horizontal lower leg cross-strut tying front and rear legs
    const tieY = seatUnderY * 0.36;
    parts.push(
      buildStrutMesh({
        start: [xPos, tieY, legFrontZ + 0.01],
        end: [xPos, tieY, legRearZ - 0.02],
        widthMeters: tubeR * 0.62 * 2,
        isRound: true,
        lod,
        style,
      }),
    );

    // Cast-iron ground anchor footpads (or flared Space-Age chrome foot discs) flush on Y=0
    if (designStyle === 'atompunk' && lod < 2) {
      const discH = padH * 1.4;
      const discLod: AssetLod = lod === 0 ? 1 : lod;
      parts.push(
        translateMesh(
          buildPedestalSupportComponent({
            bottomRadiusMeters: 0.042,
            waistRadiusMeters: 0.02,
            topRadiusMeters: 0.024,
            heightMeters: discH,
            lod: discLod,
            style,
          }),
          xPos,
          0,
          legFrontZ + footFlare,
        ),
        translateMesh(
          buildPedestalSupportComponent({
            bottomRadiusMeters: 0.042,
            waistRadiusMeters: 0.02,
            topRadiusMeters: 0.024,
            heightMeters: discH,
            lod: discLod,
            style,
          }),
          xPos,
          0,
          legRearZ - footFlare * 1.4,
        ),
      );
    } else if (designStyle === 'steampunk' && lod < 2) {
      const footLod: AssetLod = lod === 0 ? 1 : lod;
      const footMesh = buildTurnedVictorianFootMesh({
        topRadiusMeters: 0.026,
        bottomRadiusMeters: 0.036,
        heightMeters: padH * 1.6,
        yBottomMeters: 0,
        lod: footLod,
        style,
      });
      parts.push(
        translateMesh(footMesh, xPos, 0, legFrontZ + footFlare),
        translateMesh(footMesh, xPos, 0, legRearZ - footFlare * 1.4),
      );
    } else {
      parts.push(
        buildBox(0.068, padH, 0.082, xPos, 0, legFrontZ + footFlare, 0.002, lod, style),
        buildBox(0.068, padH, 0.082, xPos, 0, legRearZ - footFlare * 1.4, 0.002, lod, style),
      );
    }

    let armMesh: MeshData | null = null;
    if (isOuter && p.hasArms) {
      const armTopY = p.seatHeightMeters + Math.min(0.21, Math.max(0.15, p.backHeightMeters * 0.45));
      const armPath = buildFilletedPolyline({
        points: [
          [xPos, seatUnderY, legFrontZ + 0.015],
          [xPos, armTopY, legFrontZ + 0.015],
          [xPos, armTopY, backMidZ + 0.01],
          [xPos, backMidY, backMidZ],
        ],
        bendRadiusMeters: 0.045,
        segmentsPerBend: lod === 0 ? 4 : 2,
      });
      armMesh = buildSweepTubeMesh({
        path: armPath,
        radiusXMeters: tubeR * 0.85,
        radiusYMeters: tubeR * 1.05,
        crossSection: 'rounded-rect',
        lod,
        style,
      });
    }

    return { frame: mergeMeshes(parts), arm: armMesh };
  }

  if (p.frameStyle === 'wood') {
    const postW = 0.055;
    const postD = 0.058;
    const legFrontZ = seatFrontZ - postD * 0.7;
    const legRearZ = seatRearZ + postD * 0.6;
    const bevel = lod === 0 ? 0.004 : 0.002;
    const parts: MeshData[] = [];

    // Front & rear sturdy timber legs touching Y=0
    parts.push(buildBox(postW, seatUnderY, postD, xPos, 0, legFrontZ, bevel, lod, style));
    parts.push(buildBox(postW, seatUnderY, postD, xPos, 0, legRearZ, bevel, lod, style));

    // Seat bearer beam spanning front-to-back under slats
    const bearerD = p.seatDepthMeters + 0.02;
    parts.push(
      buildBox(
        postW * 0.92,
        0.052,
        bearerD,
        xPos,
        seatUnderY - 0.052,
        (seatFrontZ + seatRearZ) * 0.5,
        bevel,
        lod,
        style,
      ),
    );

    // Lower side stretcher
    parts.push(
      buildBox(
        postW * 0.75,
        0.042,
        Math.max(0.08, legFrontZ - legRearZ),
        xPos,
        seatUnderY * 0.3,
        (legFrontZ + legRearZ) * 0.5,
        bevel * 0.6,
        lod,
        style,
      ),
    );

    // Inclined timber backrest upright
    const backBeamLen = p.backHeightMeters + 0.09;
    const rawBackPost = buildBox(postW * 0.9, backBeamLen, postD * 0.86, 0, -0.04, 0, bevel, lod, style);
    const tiltedBack = translateMesh(
      rotateMeshEulerXYZ(rawBackPost, -tiltRad, 0, 0),
      xPos,
      seatUnderY,
      seatRearZ - postD * 0.2,
    );
    parts.push(tiltedBack);

    let armMesh: MeshData | null = null;
    if (isOuter && p.hasArms) {
      const armTopY = p.seatHeightMeters + Math.min(0.21, Math.max(0.15, p.backHeightMeters * 0.45));
      const armH = armTopY - p.seatHeightMeters + slatThick;
      const armParts: MeshData[] = [
        buildBox(postW * 0.85, armH, postD * 0.85, xPos, seatUnderY, legFrontZ, bevel, lod, style),
        buildBox(
          postW * 1.15,
          0.036,
          Math.max(0.16, legFrontZ - backMidZ + 0.05),
          xPos,
          armTopY - 0.018,
          (legFrontZ + backMidZ) * 0.5,
          bevel,
          lod,
          style,
        ),
      ];
      armMesh = mergeMeshes(armParts);
    }

    return { frame: mergeMeshes(parts), arm: armMesh };
  }

  // Concrete architectural monolith piers
  const pierW = 0.095;
  const pierD = p.seatDepthMeters + 0.04;
  const pierZ = (seatFrontZ + seatRearZ) * 0.5;
  const bevel = lod === 0 ? 0.008 : 0.004;
  const parts: MeshData[] = [];

  // Stepped solid concrete plinth base + main pier body flush at Y=0
  parts.push(buildBox(pierW * 1.14, 0.05, pierD * 1.04, xPos, 0, pierZ, bevel, lod, style));
  parts.push(buildBox(pierW, Math.max(0.05, seatUnderY - 0.045), pierD, xPos, 0.045, pierZ, bevel, lod, style));

  // Heavy angled backrest cheek/stanchion cast onto rear of pier
  const backStanchionLen = p.backHeightMeters + 0.06;
  const rawStanchion = buildBox(pierW * 0.72, backStanchionLen, 0.062, 0, -0.02, 0, bevel * 0.7, lod, style);
  parts.push(
    translateMesh(
      rotateMeshEulerXYZ(rawStanchion, -tiltRad, 0, 0),
      xPos,
      seatUnderY,
      seatRearZ - 0.015,
    ),
  );

  let armMesh: MeshData | null = null;
  if (isOuter && p.hasArms) {
    const armTopY = p.seatHeightMeters + Math.min(0.19, Math.max(0.14, p.backHeightMeters * 0.4));
    armMesh = buildBox(
      pierW * 0.82,
      armTopY - seatUnderY,
      pierD * 0.88,
      xPos,
      seatUnderY,
      pierZ - 0.01,
      bevel,
      lod,
      style,
    );
  }

  return { frame: mergeMeshes(parts), arm: armMesh };
}

export function generateParkBenchAsset(
  recipe: AssetRecipe<ParkBenchParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<ParkBenchParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const builder = createAssemblyBuilder();

  const slatMetrics = computeParkBenchSlatWidths(p);
  const tiltRad = degreesToRadians(p.backTiltDegrees);
  const slatThick = 0.026;
  const bevel = lod === 0 ? 0.004 : lod === 1 ? 0.002 : 0;

  const seatFrontZ = p.seatDepthMeters * 0.5;
  const seatRearZ = -p.seatDepthMeters * 0.5;
  const seatBottomY = p.seatHeightMeters - slatThick;

  const frameInset = p.frameStyle === 'concrete' ? 0.12 : 0.11;
  const leftX = -p.widthMeters * 0.5 + frameInset;
  const rightX = p.widthMeters * 0.5 - frameInset;

  const frameRng = createComponentRng(
    recipe.seed,
    PARK_BENCH_GENERATOR_ID,
    PARK_BENCH_GENERATOR_VERSION,
    'bench.frame',
  );
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const frameOverride = resolveDesignSlotOverride(recipe, 'frame');
  const hwOverride = resolveDesignSlotOverride(recipe, 'hardware');
  const slatsOverride = resolveDesignSlotOverride(recipe, 'slats');

  const baseFrameMat = buildMaterialSpec(
    p.frameMaterial,
    p.frameColor,
    p.frameStyle === 'concrete' ? 0.82 : p.frameStyle === 'wood' ? p.slatRoughness : 0.44,
    p.frameStyle === 'metal' ? p.frameMetalness : 0,
    p,
    'vertical',
    frameRng.nextInt(1, 9999),
  );
  const frameMat = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', baseFrameMat, {
      defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.frameColor,
      defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && frameOverride ? { slotOverride: frameOverride } : {}),
    }),
    {
      defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.frameColor,
      defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && frameOverride ? { slotOverride: frameOverride } : {}),
    },
  );

  const hwDesc = getMaterialPresetDescriptor(p.hardwareMaterial);
  const baseHardwareMat = buildMaterialSpec(
    p.hardwareMaterial,
    p.hardwareColor,
    hwDesc.defaultRoughness,
    hwDesc.defaultMetalness,
    p,
    'horizontal',
    frameRng.nextInt(1, 9999),
  );
  const hardwareMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', baseHardwareMat, {
      defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && hwOverride ? { slotOverride: hwOverride } : {}),
    }),
    {
      defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && hwOverride ? { slotOverride: hwOverride } : {}),
    },
  );

  // Side frames + optional arms + center support for wide benches (>1.80 m)
  const leftRes = buildSideFrameMesh(leftX, p, slatThick, tiltRad, seatFrontZ, seatRearZ, true, lod, style, designStyle);
  const rightRes = buildSideFrameMesh(rightX, p, slatThick, tiltRad, seatFrontZ, seatRearZ, true, lod, style, designStyle);

  builder.addPart({
    partId: 'frame-left',
    parentId: null,
    label: 'Left Side Frame',
    materialSlot: 'frame',
    material: frameMat,
    mesh: leftRes.frame,
  });
  builder.addPart({
    partId: 'frame-right',
    parentId: null,
    label: 'Right Side Frame',
    materialSlot: 'frame',
    material: frameMat,
    mesh: rightRes.frame,
  });

  if (leftRes.arm) {
    builder.addPart({
      partId: 'arm-left',
      parentId: 'frame-left',
      label: 'Left Armrest',
      materialSlot: 'frame',
      material: frameMat,
      mesh: leftRes.arm,
    });
  }
  if (rightRes.arm) {
    builder.addPart({
      partId: 'arm-right',
      parentId: 'frame-right',
      label: 'Right Armrest',
      materialSlot: 'frame',
      material: frameMat,
      mesh: rightRes.arm,
    });
  }

  const supportXs: number[] = [leftX, rightX];
  if (slatMetrics.hasCenterSupport) {
    const centerRes = buildSideFrameMesh(0, p, slatThick, tiltRad, seatFrontZ, seatRearZ, false, lod, style, designStyle);
    builder.addPart({
      partId: 'frame-center',
      parentId: null,
      label: 'Center Support Frame',
      materialSlot: 'frame',
      material: frameMat,
      mesh: centerRes.frame,
    });
    supportXs.push(0);
  }

  // Under-seat diagonal tie bar connecting side frames for visual & structural unity
  if (p.frameStyle === 'metal' || p.frameStyle === 'wood') {
    const braceR = p.frameStyle === 'metal' ? 0.011 : 0.018;
    const tieY = seatBottomY - 0.032;
    const tieMeshes: MeshData[] = [
      buildStrutMesh({
        start: [leftX, tieY, 0],
        end: [rightX, tieY, 0],
        widthMeters: braceR * 2,
        isRound: true,
        lod,
        style,
      }),
    ];
    if (lod <= 1 && p.frameStyle === 'metal') {
      tieMeshes.push(
        buildStrutMesh({
          start: [leftX, seatBottomY * 0.36, seatRearZ + 0.01],
          end: [0, tieY, 0],
          widthMeters: braceR * 0.8 * 2,
          isRound: true,
          lod,
          style,
        }),
        buildStrutMesh({
          start: [rightX, seatBottomY * 0.36, seatRearZ + 0.01],
          end: [0, tieY, 0],
          widthMeters: braceR * 0.8 * 2,
          isRound: true,
          lod,
          style,
        }),
      );
    }
    builder.addPart({
      partId: 'under-seat-brace',
      parentId: null,
      label: 'Under-Seat Cross Brace',
      materialSlot: 'frame',
      material: frameMat,
      mesh: mergeMeshes(tieMeshes),
    });
  }

  // Horizontal seat slats (seat-slat-0 .. seat-slat-(N-1))
  const boltMeshes: MeshData[] = [];
  for (let i = 0; i < p.seatSlatCount; i += 1) {
    const slatRng = createComponentRng(
      recipe.seed,
      PARK_BENCH_GENERATOR_ID,
      PARK_BENCH_GENERATOR_VERSION,
      `seat-slat-${i}`,
    );
    const baseSlatMat = buildMaterialSpec(
      p.slatMaterial,
      p.slatColor,
      p.slatRoughness,
      p.slatMaterial.startsWith('metal-') ? p.frameMetalness : 0,
      p,
      'horizontal',
      slatRng.nextInt(1, 9999),
    );
    const isFrontSeatBorder = i === p.seatSlatCount - 1;
    const slatMat = harmonizeSteampunkMaterial(
      designStyle,
      'mahogany-wood',
      harmonizeRetroFuturistMaterial(
        designStyle,
        isFrontSeatBorder ? 'cream-shell' : 'orange-accent',
        baseSlatMat,
        {
          defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.slatColor,
          defaultRoughness: PARK_BENCH_DEFAULT_PARAMETERS.slatRoughness,
          defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
          ...(!isSteampunk ? { condition } : {}),
          ...(!isSteampunk && slatsOverride ? { slotOverride: slatsOverride } : {}),
        },
      ),
      {
        defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.slatColor,
        defaultRoughness: PARK_BENCH_DEFAULT_PARAMETERS.slatRoughness,
        defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
        ...(isSteampunk ? { condition } : {}),
        ...(isSteampunk && slatsOverride ? { slotOverride: slatsOverride } : {}),
      },
    );
    const zCenter =
      seatRearZ +
      slatMetrics.seatSlatWidthMeters * 0.5 +
      i * (slatMetrics.seatSlatWidthMeters + p.slatGapMeters);
    // Subtle waterfall drop on the front-most slat
    const isFront = i === p.seatSlatCount - 1;
    const dropY = isFront ? -0.005 : 0;

    builder.addPart({
      partId: `seat-slat-${i}`,
      parentId: null,
      label: `Seat Slat ${i + 1}`,
      materialSlot: 'slats',
      material: slatMat,
      mesh: buildBox(
        p.widthMeters,
        slatThick,
        slatMetrics.seatSlatWidthMeters,
        0,
        seatBottomY + dropY,
        zCenter,
        bevel,
        lod,
        style,
      ),
    });

    if (lod === 0) {
      for (const sx of supportXs) {
        boltMeshes.push(buildBox(0.012, 0.004, 0.012, sx, p.seatHeightMeters + dropY, zCenter, 0, lod, style));
      }
    }
  }

  // Reclined backrest slats (back-slat-0 .. back-slat-(N-1)) aligned to the tilted backrest plane
  const backStartOffset = 0.05;
  for (let i = 0; i < p.backSlatCount; i += 1) {
    const slatRng = createComponentRng(
      recipe.seed,
      PARK_BENCH_GENERATOR_ID,
      PARK_BENCH_GENERATOR_VERSION,
      `back-slat-${i}`,
    );
    const baseBackSlatMat = buildMaterialSpec(
      p.slatMaterial,
      p.slatColor,
      p.slatRoughness,
      p.slatMaterial.startsWith('metal-') ? p.frameMetalness : 0,
      p,
      'horizontal',
      slatRng.nextInt(1, 9999),
    );
    const isTopBackBorder = i === p.backSlatCount - 1;
    const slatMat = harmonizeSteampunkMaterial(
      designStyle,
      'mahogany-wood',
      harmonizeRetroFuturistMaterial(
        designStyle,
        isTopBackBorder ? 'cream-shell' : 'orange-accent',
        baseBackSlatMat,
        {
          defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.slatColor,
          defaultRoughness: PARK_BENCH_DEFAULT_PARAMETERS.slatRoughness,
          defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
          ...(!isSteampunk ? { condition } : {}),
          ...(!isSteampunk && slatsOverride ? { slotOverride: slatsOverride } : {}),
        },
      ),
      {
        defaultBaseColor: PARK_BENCH_DEFAULT_PARAMETERS.slatColor,
        defaultRoughness: PARK_BENCH_DEFAULT_PARAMETERS.slatRoughness,
        defaultWear: PARK_BENCH_DEFAULT_PARAMETERS.wearRatio,
        ...(isSteampunk ? { condition } : {}),
        ...(isSteampunk && slatsOverride ? { slotOverride: slatsOverride } : {}),
      },
    );
    const localY =
      backStartOffset +
      slatMetrics.backSlatHeightMeters * 0.5 +
      i * (slatMetrics.backSlatHeightMeters + p.slatGapMeters);

    const rawBackSlat = buildBox(
      p.widthMeters,
      slatMetrics.backSlatHeightMeters,
      slatThick,
      0,
      -slatMetrics.backSlatHeightMeters * 0.5,
      slatThick * 0.5 + 0.014,
      bevel,
      lod,
      style,
    );
    const positioned = translateMesh(
      rotateMeshEulerXYZ(translateMesh(rawBackSlat, 0, localY, 0), -tiltRad, 0, 0),
      0,
      seatBottomY,
      seatRearZ - 0.01,
    );

    builder.addPart({
      partId: `back-slat-${i}`,
      parentId: null,
      label: `Backrest Slat ${i + 1}`,
      materialSlot: 'slats',
      material: slatMat,
      mesh: positioned,
    });
  }

  if (boltMeshes.length > 0) {
    builder.addPart({
      partId: 'carriage-bolts',
      parentId: null,
      label: 'Carriage Bolts',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(boltMeshes),
    });
  }

  if (isRetro && lod < 2 && isComponentInstanceEnabled(recipe, 'perimeter-trim', true)) {
    const outerHalfX =
      p.frameStyle === 'concrete' ? 0.045 : p.frameStyle === 'wood' ? 0.024 : 0.016;
    const trimWidth = clamp(
      readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.012),
      0.006,
      0.022,
    );
    const trimDepth = clamp(
      readComponentParamNumber(recipe, 'perimeter-trim', 'depthMeters', 0.008),
      0.004,
      0.018,
    );
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.068,
      slotWidthMeters: clamp(trimWidth * 0.72, 0.006, 0.014),
      slotDepthMeters: trimDepth,
      withChromeSurround: false,
      lod,
      style,
    });
    const podY = seatBottomY - 0.016;
    const podZ = (seatFrontZ + seatRearZ) * 0.5;
    builder.addPart({
      partId: 'frame-amber-recess',
      parentId: 'frame-left',
      label: 'Side Indicator Recess',
      materialSlot: 'hardware',
      material: createRetroFuturistMaterial('dark-recess'),
      mesh: mergeMeshes([
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, -Math.PI * 0.5, 0), leftX - outerHalfX, podY, podZ),
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI * 0.5, 0), rightX + outerHalfX, podY, podZ),
      ]),
    });
    builder.addPart({
      partId: 'frame-amber-lights',
      parentId: 'frame-left',
      label: 'Side Amber Glow Louvers',
      materialSlot: 'emissive',
      material: createRetroFuturistMaterial('amber-glow'),
      mesh: mergeMeshes([
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, -Math.PI * 0.5, 0), leftX - outerHalfX, podY, podZ),
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI * 0.5, 0), rightX + outerHalfX, podY, podZ),
      ]),
    });
  }

  // Victorian Steampunk outer side-frame interlocking brass clockwork gears (LOD0/1, budget-friendly)
  if (isSteampunk && lod < 2 && isComponentInstanceEnabled(recipe, 'side-gears', true)) {
    const detailLod: AssetLod = lod === 0 ? 1 : lod;
    const outerHalfX =
      p.frameStyle === 'concrete' ? 0.052 : p.frameStyle === 'wood' ? 0.032 : 0.022;
    const gearR = clamp(
      readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.072),
      0.035,
      0.11,
    );
    const gearT = clamp(
      readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.012),
      0.006,
      0.024,
    );
    const teethCount = Math.round(
      clamp(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10), 6, 36),
    );
    const smallR = gearR * 0.62;
    const gearY = seatBottomY - 0.065;
    const podZ = (seatFrontZ + seatRearZ) * 0.5;
    const pairDist = (gearR + smallR) * 0.88;
    const bigGear = buildGearComponent({
      outerRadiusMeters: gearR,
      thicknessMeters: gearT,
      teethCount,
      orientation: 'yz',
      lod: detailLod,
      style,
    });
    const smallGear = buildGearComponent({
      outerRadiusMeters: smallR,
      thicknessMeters: Math.max(0.006, gearT * 0.85),
      teethCount: Math.max(6, Math.round(teethCount * 0.8)),
      orientation: 'yz',
      lod: detailLod,
      style,
    });
    builder.addPart({
      partId: 'frame-steampunk-gears',
      parentId: 'frame-left',
      label: 'Victorian Brass Side Frame Gears',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes([
        translateMesh(bigGear, leftX - outerHalfX, gearY, podZ + pairDist * 0.36),
        translateMesh(smallGear, leftX - outerHalfX - 0.002, gearY + gearR * 0.42, podZ - pairDist * 0.48),
        translateMesh(bigGear, rightX + outerHalfX, gearY, podZ + pairDist * 0.36),
        translateMesh(smallGear, rightX + outerHalfX + 0.002, gearY + gearR * 0.42, podZ - pairDist * 0.48),
      ]),
    });
  }

  // Support surface & floor anchor sockets
  const halfSeatW = p.widthMeters * 0.5 - (p.hasArms ? 0.13 : 0.02);
  const seatPoly: readonly VectorTuple[] = [
    [-halfSeatW, p.seatHeightMeters, seatRearZ],
    [halfSeatW, p.seatHeightMeters, seatRearZ],
    [halfSeatW, p.seatHeightMeters, seatFrontZ],
    [-halfSeatW, p.seatHeightMeters, seatFrontZ],
  ];
  builder.addSupportSurface({
    id: 'seat',
    polygon: seatPoly,
    normal: [0, 1, 0],
    elevationMeters: p.seatHeightMeters,
  });

  builder.addConnector({
    id: 'floor-anchor-left',
    type: 'socket',
    position: [leftX, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['ground-anchor', 'street-furniture'],
  });
  builder.addConnector({
    id: 'floor-anchor-right',
    type: 'socket',
    position: [rightX, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['ground-anchor', 'street-furniture'],
  });

  for (const sx of supportXs) {
    builder.addGroundContact([sx, 0, seatFrontZ - 0.02]);
    builder.addGroundContact([sx, 0, seatRearZ + 0.02]);
  }

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
