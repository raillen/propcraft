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
import {
  CABINET_DEFAULT_PARAMETERS,
  CABINET_GENERATOR_ID,
  CABINET_GENERATOR_VERSION,
  computeCabinetLayoutMetrics,
  type CabinetDoorStyle,
  type CabinetHandleStyle,
  type CabinetParameters,
} from '../../../model/families/furniture/cabinet';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  buildArchPullHandleMesh,
  buildDomedButtonMesh,
  buildLegFerruleMesh,
} from '../../shared/detail-primitives';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildChromeBallPullMesh,
  buildTaperedChromeConeFootMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildRivetedCornerBracketsMesh,
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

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
    bevelMeters: lod === 2 ? 0 : Math.min(bevel, Math.min(w, h, d) * 0.2),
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
  p: CabinetParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
  extra?: Partial<Pick<PartMaterialSpec, 'opacity'>>,
): PartMaterialSpec {
  const desc = getMaterialPresetDescriptor(preset);
  const isMetal = desc.category === 'metal' || preset === 'fantasy-ornate';
  return {
    preset,
    baseColor,
    roughness: clamp(roughness, 0.06, 0.96),
    metalness: isMetal ? clamp(metalness, 0, 1) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: preset === 'metal-oxidized' ? clamp(p.wearRatio * 0.65, 0, 0.7) : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection,
    tintSeed,
    ...extra,
  };
}

function buildRectPoly(
  xMin: number,
  xMax: number,
  zMin: number,
  zMax: number,
  y: number,
): readonly VectorTuple[] {
  return [
    [xMin, y, zMin],
    [xMax, y, zMin],
    [xMax, y, zMax],
    [xMin, y, zMax],
  ];
}

function buildTurnedKnobPullMesh(
  radiusMeters: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  if (lod === 2) {
    return buildBox(
      radiusMeters * 1.6,
      radiusMeters * 1.6,
      0.018,
      0,
      -radiusMeters * 0.8,
      0.009,
      0,
      lod,
      style,
    );
  }
  const radialSegs = resolveCurveSegments(14, lod, style, 6);
  const knobY = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: radiusMeters * 0.72 },
      { y: 0.003, radius: radiusMeters * 0.72 },
      { y: 0.004, radius: radiusMeters * 0.34 },
      { y: 0.011, radius: radiusMeters * 0.32 },
      { y: 0.015, radius: radiusMeters },
      { y: 0.022, radius: radiusMeters * 0.96 },
      { y: 0.025, radius: radiusMeters * 0.42 },
    ],
    radialSegments: radialSegs,
    capBottom: true,
    capTop: true,
  });
  return rotateMeshEulerXYZ(knobY, Math.PI * 0.5, 0, 0);
}

function buildCupPullMesh(
  widthMeters: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const w = Math.max(0.056, Math.min(0.11, widthMeters));
  const h = w * 0.42;
  const d = 0.018;
  return mergeMeshes([
    // Upper arched escutcheon lip
    buildBox(w, 0.006, 0.006, 0, h * 0.35, 0.003, 0.001, lod, style),
    // Hooded cup shell
    buildBox(w * 0.86, h * 0.72, d, 0, -h * 0.36, d * 0.5, 0.004, lod, style),
    // Domed side rivet bosses on LOD0
    ...(lod === 0
      ? [
          translateMesh(
            buildDomedButtonMesh({ radiusMeters: 0.0036, thicknessMeters: 0.003, axis: 'z', lod: 1, style }),
            -w * 0.44,
            0.002,
            0.001,
          ),
          translateMesh(
            buildDomedButtonMesh({ radiusMeters: 0.0036, thicknessMeters: 0.003, axis: 'z', lod: 1, style }),
            w * 0.44,
            0.002,
            0.001,
          ),
        ]
      : []),
  ]);
}

function buildDoorHandleParts(
  handleStyle: CabinetHandleStyle,
  isRetroFuturist: boolean,
  leafW: number,
  doorFaceH: number,
  localHandleX: number,
  doorFaceBottomY: number,
  frontFaceZ: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData[] {
  if (isRetroFuturist && lod < 2) {
    return [
      translateMesh(
        buildChromeBallPullMesh({
          ballRadiusMeters: Math.min(0.015, leafW * 0.08),
          stemLengthMeters: 0.013,
          lod,
          style,
        }),
        localHandleX,
        doorFaceBottomY + doorFaceH * 0.5,
        frontFaceZ,
      ),
    ];
  }

  if (handleStyle === 'knob' || handleStyle === 'cup-pull') {
    const knobY = doorFaceBottomY + clamp(doorFaceH * 0.48, 0.08, doorFaceH - 0.08);
    return [
      translateMesh(
        buildTurnedKnobPullMesh(Math.min(0.015, leafW * 0.075), lod, style),
        localHandleX,
        knobY,
        frontFaceZ,
      ),
    ];
  }

  if (handleStyle === 'edge-pull') {
    const tabH = Math.min(0.14, Math.max(0.06, doorFaceH * 0.14));
    const tabY = doorFaceBottomY + clamp(doorFaceH * 0.44, 0.06, Math.max(0.06, doorFaceH - tabH - 0.06));
    const tabX = localHandleX > 0 ? localHandleX + 0.014 : localHandleX - 0.014;
    return [
      buildBox(0.022, tabH, 0.005, tabX, tabY, frontFaceZ + 0.006, 0.001, lod, style),
      buildBox(0.005, tabH, 0.016, tabX + (localHandleX > 0 ? 0.008 : -0.008), tabY, frontFaceZ + 0.01, 0.001, lod, style),
    ];
  }

  const handleLen = Math.min(0.22, Math.max(0.09, doorFaceH * 0.18));
  const handleBaseY =
    doorFaceBottomY + clamp(doorFaceH * 0.42, 0.06, Math.max(0.06, doorFaceH - handleLen - 0.06));
  if (lod < 2) {
    return [
      translateMesh(
        buildArchPullHandleMesh({
          spanMeters: handleLen,
          projectionMeters: 0.024,
          barRadiusMeters: 0.0052,
          horizontal: false,
          lod,
          style,
        }),
        localHandleX,
        handleBaseY + handleLen * 0.5,
        frontFaceZ,
      ),
    ];
  }
  return [
    buildBox(0.012, handleLen, 0.012, localHandleX, handleBaseY, frontFaceZ + 0.022, 0.002, lod, style),
    buildBox(0.01, 0.01, 0.02, localHandleX, handleBaseY + handleLen * 0.14, frontFaceZ + 0.01, 0, lod, style),
    buildBox(0.01, 0.01, 0.02, localHandleX, handleBaseY + handleLen * 0.86 - 0.01, frontFaceZ + 0.01, 0, lod, style),
  ];
}

function buildDrawerHandleParts(
  handleStyle: CabinetHandleStyle,
  isRetroFuturist: boolean,
  frontTotalW: number,
  faceH: number,
  handleY: number,
  handleZ: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData[] {
  if (isRetroFuturist && lod < 2) {
    const ball = buildChromeBallPullMesh({
      ballRadiusMeters: Math.min(0.014, faceH * 0.14),
      stemLengthMeters: 0.012,
      lod,
      style,
    });
    return frontTotalW >= 0.85
      ? [
          translateMesh(ball, -frontTotalW * 0.25, handleY, handleZ),
          translateMesh(ball, frontTotalW * 0.25, handleY, handleZ),
        ]
      : [translateMesh(ball, 0, handleY, handleZ)];
  }

  if (handleStyle === 'knob') {
    const knob = buildTurnedKnobPullMesh(Math.min(0.014, faceH * 0.14), lod, style);
    return frontTotalW >= 0.85
      ? [
          translateMesh(knob, -frontTotalW * 0.25, handleY, handleZ),
          translateMesh(knob, frontTotalW * 0.25, handleY, handleZ),
        ]
      : [translateMesh(knob, 0, handleY, handleZ)];
  }

  if (handleStyle === 'cup-pull') {
    const cup = buildCupPullMesh(frontTotalW * 0.16, lod, style);
    return frontTotalW >= 0.85
      ? [
          translateMesh(cup, -frontTotalW * 0.24, handleY, handleZ),
          translateMesh(cup, frontTotalW * 0.24, handleY, handleZ),
        ]
      : [translateMesh(cup, 0, handleY, handleZ)];
  }

  if (handleStyle === 'edge-pull') {
    const pullW = Math.min(0.2, frontTotalW * 0.34);
    const topY = handleY + faceH * 0.5 - 0.008;
    return [
      buildBox(pullW, 0.005, 0.02, 0, topY, handleZ + 0.008, 0.001, lod, style),
      buildBox(pullW, 0.014, 0.005, 0, topY - 0.01, handleZ + 0.016, 0.001, lod, style),
    ];
  }

  const handleW = Math.min(0.18, frontTotalW * 0.32);
  if (lod < 2) {
    return [
      translateMesh(
        buildArchPullHandleMesh({
          spanMeters: handleW,
          projectionMeters: 0.024,
          barRadiusMeters: 0.0052,
          horizontal: true,
          lod,
          style,
        }),
        0,
        handleY,
        handleZ,
      ),
    ];
  }
  return [
    buildBox(handleW, 0.012, 0.012, 0, handleY - 0.006, handleZ + 0.022, 0.002, lod, style),
    buildBox(0.01, 0.01, 0.02, -handleW * 0.38, handleY - 0.005, handleZ + 0.01, 0, lod, style),
    buildBox(0.01, 0.01, 0.02, handleW * 0.38, handleY - 0.005, handleZ + 0.01, 0, lod, style),
  ];
}

export function generateCabinetAsset(
  recipe: AssetRecipe<CabinetParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<CabinetParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const builder = createAssemblyBuilder();
  const layout = computeCabinetLayoutMetrics(p);

  const halfW = p.widthMeters * 0.5;
  const halfD = p.depthMeters * 0.5;
  const t = p.panelThicknessMeters;
  const backT = Math.min(0.01, t * 0.45);
  const doorT = Math.min(0.022, t * 0.95);
  const carcassDepth = p.depthMeters - doorT;
  const carcassRearZ = -halfD;
  const carcassFrontZ = halfD - doorT;
  const carcassCenterZ = (carcassRearZ + carcassFrontZ) * 0.5;
  const plinthH = layout.plinthHeightMeters;
  const bevel = lod === 0 ? Math.min(0.004, t * 0.18) : lod === 1 ? 0.002 : 0;

  const doorStyle: CabinetDoorStyle = p.doorStyle ?? 'shaker';
  const baseStyle = p.baseStyle ?? 'toe-kick';
  const handleStyle: CabinetHandleStyle = p.handleStyle ?? 'bar';

  const mainRng = createComponentRng(
    recipe.seed,
    CABINET_GENERATOR_ID,
    CABINET_GENERATOR_VERSION,
    'cabinet.carcass',
  );
  const isRetroFuturist = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const carcassOverride = resolveDesignSlotOverride(recipe, 'carcass');
  const frontsOverride = resolveDesignSlotOverride(recipe, 'fronts');
  const hardwareOverride = resolveDesignSlotOverride(recipe, 'hardware');

  const rawCarcassMat = buildMaterialSpec(
    p.carcassMaterial,
    p.carcassColor,
    p.carcassRoughness,
    p.carcassMaterial.startsWith('metal-') ? 0.65 : 0,
    p,
    'vertical',
    mainRng.nextInt(1, 9999),
  );
  const carcassMat = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawCarcassMat, {
      defaultBaseColor: CABINET_DEFAULT_PARAMETERS.carcassColor,
      defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: CABINET_DEFAULT_PARAMETERS.carcassRoughness,
      ...(isSteampunk ? {} : { condition, ...(carcassOverride ? { slotOverride: carcassOverride } : {}) }),
    }),
    isSteampunk
      ? {
          defaultBaseColor: CABINET_DEFAULT_PARAMETERS.carcassColor,
          defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
          defaultRoughness: CABINET_DEFAULT_PARAMETERS.carcassRoughness,
          condition,
          ...(carcassOverride ? { slotOverride: carcassOverride } : {}),
        }
      : undefined,
  );
  const hwDesc = getMaterialPresetDescriptor(p.hardwareMaterial);
  const rawHardwareMat = buildMaterialSpec(
    p.hardwareMaterial,
    p.hardwareColor,
    hwDesc.defaultRoughness,
    p.hardwareMetalness,
    p,
    'vertical',
    mainRng.nextInt(1, 9999),
  );
  const hardwareMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardwareMat, {
      defaultBaseColor: CABINET_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? {} : { condition, ...(hardwareOverride ? { slotOverride: hardwareOverride } : {}) }),
    }),
    isSteampunk
      ? {
          defaultBaseColor: CABINET_DEFAULT_PARAMETERS.hardwareColor,
          defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
          condition,
          ...(hardwareOverride ? { slotOverride: hardwareOverride } : {}),
        }
      : undefined,
  );
  const glassMat = buildMaterialSpec(
    'glass-clear',
    '#dce9ee',
    0.08,
    0,
    p,
    'vertical',
    mainRng.nextInt(1, 9999),
    { opacity: 0.34 },
  );

  // 1. Hollow carcass (side panels, top, bottom, recessed toe-kick plinth or decorative feet/frame, rear back panel)
  const useRetroConeFeet = isRetroFuturist && plinthH >= 0.04;
  const useSteampunkFeet = isSteampunk && plinthH >= 0.04;
  const useCustomRaisedFeet =
    baseStyle === 'tapered-legs' ||
    baseStyle === 'bun-feet' ||
    baseStyle === 'hairpin' ||
    baseStyle === 'metal-frame';
  const useRaisedFeet = useRetroConeFeet || useSteampunkFeet || useCustomRaisedFeet;
  const sideBottomY = useRaisedFeet ? plinthH : 0;
  const sideHeight = p.heightMeters - sideBottomY;
  const kickInset = Math.min(0.045, carcassDepth * 0.14);
  const carcassParts: MeshData[] = [
    buildBox(t, sideHeight, carcassDepth, -halfW + t * 0.5, sideBottomY, carcassCenterZ, bevel, lod, style),
    buildBox(t, sideHeight, carcassDepth, halfW - t * 0.5, sideBottomY, carcassCenterZ, bevel, lod, style),
    buildBox(layout.innerWidthMeters, t, carcassDepth, 0, plinthH, carcassCenterZ, 0, lod, style),
    buildBox(p.widthMeters, t, p.depthMeters, 0, p.heightMeters - t, 0, bevel, lod, style),
    buildBox(
      layout.innerWidthMeters + 0.008,
      p.heightMeters - plinthH - t,
      backT,
      0,
      plinthH,
      carcassRearZ + backT * 0.5,
      0,
      lod,
      style,
    ),
  ];

  if (!useRaisedFeet) {
    carcassParts.push(
      buildBox(
        layout.innerWidthMeters,
        plinthH,
        t,
        0,
        0,
        carcassFrontZ - kickInset - t * 0.5,
        0,
        lod,
        style,
      ),
      buildBox(
        layout.innerWidthMeters,
        plinthH,
        t,
        0,
        0,
        carcassRearZ + t * 0.5,
        0,
        lod,
        style,
      ),
    );
  }

  // Optional stepped top crown cornice under the top slab
  if (p.hasCrownMolding && lod < 2 && !isRetroFuturist) {
    const crownH = clamp(p.heightMeters * 0.022, 0.018, 0.036);
    const crownY = p.heightMeters - t - crownH;
    const crownD = 0.018;
    carcassParts.push(
      buildBox(p.widthMeters + 0.014, crownH, crownD, 0, crownY, halfD - crownD * 0.5 + 0.004, bevel * 0.6, lod, style),
      buildBox(crownD, crownH, carcassDepth + 0.006, -halfW - 0.004, crownY, carcassCenterZ + 0.003, bevel * 0.6, lod, style),
      buildBox(crownD, crownH, carcassDepth + 0.006, halfW + 0.004, crownY, carcassCenterZ + 0.003, bevel * 0.6, lod, style),
    );
  }

  // Horizontal divider deck between lower drawer zone and upper door zone
  const innerBottomY = plinthH + t;
  const doorZoneBottomY =
    p.drawerCount > 0 ? innerBottomY + layout.drawerZoneHeightMeters + t : innerBottomY;
  if (p.drawerCount > 0) {
    carcassParts.push(
      buildBox(
        layout.innerWidthMeters,
        t,
        carcassDepth - backT,
        0,
        innerBottomY + layout.drawerZoneHeightMeters,
        carcassCenterZ + backT * 0.5,
        0,
        lod,
        style,
      ),
    );
  }

  // Wooden base legs (when tapered-legs or bun-feet in neutral style) become part of carcass unless hardware metal is preferred
  if (!useRetroConeFeet && !useSteampunkFeet && baseStyle === 'tapered-legs') {
    const legTopX = Math.max(0.06, halfW - t * 1.6);
    const legBotX = Math.max(legTopX, halfW - t * 0.85);
    const legFrontZ = carcassFrontZ - Math.max(0.036, t * 1.6);
    const legRearZ = carcassRearZ + Math.max(0.036, t * 1.6);
    const legBotFrontZ = legFrontZ + 0.014;
    const legBotRearZ = legRearZ - 0.014;
    const legTopY = plinthH + 0.006;
    const topR = Math.min(0.025, Math.max(0.015, t * 0.72));
    const botR = topR * 0.48;
    carcassParts.push(
      buildTaperedChromeConeFootMesh({ topPosition: [-legTopX, legTopY, legFrontZ], bottomPosition: [-legBotX, 0, legBotFrontZ], topRadiusMeters: topR, bottomRadiusMeters: botR, lod, style }),
      buildTaperedChromeConeFootMesh({ topPosition: [legTopX, legTopY, legFrontZ], bottomPosition: [legBotX, 0, legBotFrontZ], topRadiusMeters: topR, bottomRadiusMeters: botR, lod, style }),
      buildTaperedChromeConeFootMesh({ topPosition: [-legTopX, legTopY, legRearZ], bottomPosition: [-legBotX, 0, legBotRearZ], topRadiusMeters: topR, bottomRadiusMeters: botR, lod, style }),
      buildTaperedChromeConeFootMesh({ topPosition: [legTopX, legTopY, legRearZ], bottomPosition: [legBotX, 0, legBotRearZ], topRadiusMeters: topR, bottomRadiusMeters: botR, lod, style }),
    );
    // Optional center support leg for wide low credenzas
    if (p.widthMeters >= 1.5) {
      carcassParts.push(
        buildTaperedChromeConeFootMesh({ topPosition: [0, legTopY, legFrontZ], bottomPosition: [0, 0, legBotFrontZ], topRadiusMeters: topR * 0.9, bottomRadiusMeters: botR, lod, style }),
        buildTaperedChromeConeFootMesh({ topPosition: [0, legTopY, legRearZ], bottomPosition: [0, 0, legBotRearZ], topRadiusMeters: topR * 0.9, bottomRadiusMeters: botR, lod, style }),
      );
    }
    // Protective brass leg ferrules on tapered wooden feet at LOD0
    if (lod === 0 && plinthH >= 0.07) {
      const ferruleH = Math.min(0.03, plinthH * 0.24);
      const ferruleR = botR * 1.15;
      const ferrulePositions: [number, number][] = [
        [-legBotX, legBotFrontZ],
        [legBotX, legBotFrontZ],
        [-legBotX, legBotRearZ],
        [legBotX, legBotRearZ],
      ];
      if (p.widthMeters >= 1.5) {
        ferrulePositions.push([0, legBotFrontZ], [0, legBotRearZ]);
      }
      builder.addPart({
        partId: 'cabinet-leg-ferrules',
        parentId: 'carcass',
        label: 'Protective Leg Ferrules',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(
          ferrulePositions.map(([fx, fz]) =>
            buildLegFerruleMesh({
              radiusMeters: ferruleR,
              heightMeters: ferruleH,
              x: fx,
              z: fz,
              yBottomMeters: 0,
              lod: 1,
              style,
            }),
          ),
        ),
      });
    }
  } else if (!useRetroConeFeet && !useSteampunkFeet && baseStyle === 'bun-feet') {
    const footX = Math.max(0.06, halfW - t * 1.65);
    const footFrontZ = carcassFrontZ - Math.max(0.036, t * 1.65);
    const footRearZ = carcassRearZ + Math.max(0.036, t * 1.65);
    const footR = Math.min(0.042, Math.max(0.026, t * 1.45));
    const bun = buildTurnedVictorianFootMesh({
      topRadiusMeters: footR,
      bottomRadiusMeters: footR * 0.78,
      heightMeters: plinthH + 0.004,
      yBottomMeters: 0,
      lod,
      style,
    });
    carcassParts.push(
      translateMesh(bun, -footX, 0, footFrontZ),
      translateMesh(bun, footX, 0, footFrontZ),
      translateMesh(bun, -footX, 0, footRearZ),
      translateMesh(bun, footX, 0, footRearZ),
    );
  }

  builder.addPart({
    partId: 'carcass',
    parentId: null,
    label: 'Cabinet Carcass',
    materialSlot: 'carcass',
    material: carcassMat,
    mesh: mergeMeshes(carcassParts),
  });

  if (useRetroConeFeet) {
    const footTopX = Math.max(0.06, halfW - t * 1.45);
    const footBotX = Math.max(footTopX, halfW - t * 0.75);
    const footFrontZ = carcassFrontZ - Math.max(0.032, t * 1.6);
    const footRearZ = carcassRearZ + Math.max(0.032, t * 1.6);
    const footTopY = plinthH + t * 0.25;
    const footTopR = Math.min(0.024, Math.max(0.013, t * 0.68));
    const footBotR = footTopR * 0.44;
    const feetMeshes: MeshData[] = [
      buildTaperedChromeConeFootMesh({ topPosition: [-footTopX, footTopY, footFrontZ], bottomPosition: [-footBotX, 0, footFrontZ + 0.012], topRadiusMeters: footTopR, bottomRadiusMeters: footBotR, lod, style }),
      buildTaperedChromeConeFootMesh({ topPosition: [footTopX, footTopY, footFrontZ], bottomPosition: [footBotX, 0, footFrontZ + 0.012], topRadiusMeters: footTopR, bottomRadiusMeters: footBotR, lod, style }),
      buildTaperedChromeConeFootMesh({ topPosition: [-footTopX, footTopY, footRearZ], bottomPosition: [-footBotX, 0, footRearZ - 0.012], topRadiusMeters: footTopR, bottomRadiusMeters: footBotR, lod, style }),
      buildTaperedChromeConeFootMesh({ topPosition: [footTopX, footTopY, footRearZ], bottomPosition: [footBotX, 0, footRearZ - 0.012], topRadiusMeters: footTopR, bottomRadiusMeters: footBotR, lod, style }),
    ];
    builder.addPart({
      partId: 'cabinet-feet',
      parentId: 'carcass',
      label: 'Space-Age Splayed Chrome Cone Feet',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(feetMeshes),
    });
  } else if (!useSteampunkFeet && baseStyle === 'hairpin') {
    const footX = Math.max(0.07, halfW - 0.055);
    const footFrontZ = carcassFrontZ - 0.05;
    const footRearZ = carcassRearZ + 0.05;
    const rodW = 0.01;
    const corners: readonly [number, number, number, number][] = [
      [-footX, footFrontZ, -footX - 0.018, footFrontZ + 0.014],
      [footX, footFrontZ, footX + 0.018, footFrontZ + 0.014],
      [-footX, footRearZ, -footX - 0.018, footRearZ - 0.014],
      [footX, footRearZ, footX + 0.018, footRearZ - 0.014],
    ];
    const hairpinMeshes: MeshData[] = [];
    for (const [tx, tz, bx, bz] of corners) {
      hairpinMeshes.push(
        buildStrutMesh({ start: [tx - 0.014, plinthH + 0.004, tz], end: [bx, 0.004, bz], widthMeters: rodW, isRound: true, lod, style }),
        buildStrutMesh({ start: [tx + 0.014, plinthH + 0.004, tz], end: [bx, 0.004, bz], widthMeters: rodW, isRound: true, lod, style }),
        buildBox(0.022, 0.008, 0.022, bx, 0, bz, 0.002, lod, style),
      );
    }
    builder.addPart({
      partId: 'cabinet-feet',
      parentId: 'carcass',
      label: 'Hairpin Steel Legs',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(hairpinMeshes),
    });
  } else if (!useSteampunkFeet && baseStyle === 'metal-frame') {
    const postS = 0.024;
    const frameW = Math.max(0.2, p.widthMeters - 0.016);
    const frameD = Math.max(0.16, carcassDepth - 0.016);
    const lx = -frameW * 0.5 + postS * 0.5;
    const rx = frameW * 0.5 - postS * 0.5;
    const fz = carcassCenterZ + frameD * 0.5 - postS * 0.5;
    const rz = carcassCenterZ - frameD * 0.5 + postS * 0.5;
    const topRailY = plinthH - postS;
    const frameMeshes: MeshData[] = [
      // Four vertical legs touching Y=0
      buildBox(postS, plinthH, postS, lx, 0, fz, 0.002, lod, style),
      buildBox(postS, plinthH, postS, rx, 0, fz, 0.002, lod, style),
      buildBox(postS, plinthH, postS, lx, 0, rz, 0.002, lod, style),
      buildBox(postS, plinthH, postS, rx, 0, rz, 0.002, lod, style),
      // Upper perimeter apron frame supporting carcass
      buildBox(frameW, postS, postS, 0, topRailY, fz, 0.002, lod, style),
      buildBox(frameW, postS, postS, 0, topRailY, rz, 0.002, lod, style),
      buildBox(postS, postS, frameD - postS * 2, lx, topRailY, carcassCenterZ, 0.002, lod, style),
      buildBox(postS, postS, frameD - postS * 2, rx, topRailY, carcassCenterZ, 0.002, lod, style),
    ];
    if (p.widthMeters >= 1.5) {
      frameMeshes.push(
        buildBox(postS, plinthH, postS, 0, 0, fz, 0.002, lod, style),
        buildBox(postS, plinthH, postS, 0, 0, rz, 0.002, lod, style),
      );
    }
    builder.addPart({
      partId: 'cabinet-feet',
      parentId: 'carcass',
      label: 'Perimeter Steel Base Frame',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(frameMeshes),
    });
  }

  if (isRetroFuturist && lod < 2) {
    const bodyH = p.heightMeters - sideBottomY;
    const bezelCenterY = sideBottomY + bodyH * 0.5;
    if (isComponentInstanceEnabled(recipe, 'perimeter-trim', true)) {
      const trimW = Math.max(
        0.005,
        Math.min(0.025, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', Math.max(0.008, t * 0.36))),
      );
      const trimD = Math.max(
        0.005,
        Math.min(0.025, readComponentParamNumber(recipe, 'perimeter-trim', 'depthMeters', 0.01)),
      );
      const trimProfile = readComponentParamString(recipe, 'perimeter-trim', 'profile', 'rounded') as 'flat' | 'rounded' | 'beveled';
      const crownInset = trimW * 0.85;
      const frontBezel = translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: Math.max(0.06, p.widthMeters - crownInset),
          spanMeters: Math.max(0.06, bodyH - crownInset),
          trimThicknessMeters: trimW,
          trimDepthMeters: trimD,
          cornerRadiusMeters: Math.max(0.004, Math.min(0.012, bevel * 2)),
          profile: trimProfile,
          orientation: 'xy',
          lod,
          style,
        }),
        0,
        bezelCenterY,
        carcassFrontZ - 0.003,
      );
      builder.addPart({
        partId: 'carcass-chrome-bezel',
        parentId: 'carcass',
        label: 'Space-Age Chrome Front Bezel',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: frontBezel,
      });
    }

    if (carcassDepth >= 0.22 && bodyH >= 0.45) {
      const slotLen = Math.min(0.085, bodyH * 0.14);
      const podY = sideBottomY + bodyH * 0.72;
      const cluster = buildLightStripComponent({
        orientation: 'vertical',
        slotCount: 3,
        slotLengthMeters: slotLen,
        slotWidthMeters: 0.01,
        slotDepthMeters: 0.007,
        withChromeSurround: true,
        lod,
        style,
      });
      const leftPocket = translateMesh(
        rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, -Math.PI * 0.5, 0),
        -halfW + 0.001,
        podY,
        carcassCenterZ,
      );
      const rightPocket = translateMesh(
        rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI * 0.5, 0),
        halfW - 0.001,
        podY,
        carcassCenterZ,
      );
      const leftGlow = translateMesh(
        rotateMeshEulerXYZ(cluster.glowLensMesh, 0, -Math.PI * 0.5, 0),
        -halfW + 0.001,
        podY,
        carcassCenterZ,
      );
      const rightGlow = translateMesh(
        rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI * 0.5, 0),
        halfW - 0.001,
        podY,
        carcassCenterZ,
      );
      builder.addPart({
        partId: 'carcass-amber-recess',
        parentId: 'carcass',
        label: 'Space-Age Side Louver Pocket',
        materialSlot: 'recess',
        material: createRetroFuturistMaterial('dark-recess'),
        mesh: mergeMeshes([leftPocket, rightPocket]),
      });
      builder.addPart({
        partId: 'carcass-amber-lights',
        parentId: 'carcass',
        label: 'Space-Age Side Amber Glow Louvers',
        materialSlot: 'amber',
        material: createRetroFuturistMaterial('amber-glow'),
        mesh: mergeMeshes([leftGlow, rightGlow]),
      });
    }
  }

  if (useSteampunkFeet) {
    const footX = Math.max(0.06, halfW - t * 1.45);
    const footFrontZ = carcassFrontZ - Math.max(0.032, t * 1.5);
    const footRearZ = carcassRearZ + Math.max(0.032, t * 1.5);
    const footR = Math.min(0.028, Math.max(0.016, t * 0.95));
    const singleFoot = buildTurnedVictorianFootMesh({
      topRadiusMeters: footR,
      bottomRadiusMeters: footR * 0.72,
      heightMeters: plinthH + 0.004,
      yBottomMeters: 0,
      lod,
      style,
    });
    builder.addPart({
      partId: 'cabinet-feet',
      parentId: 'carcass',
      label: 'Turned Victorian Brass Bun Feet',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes([
        translateMesh(singleFoot, -footX, 0, footFrontZ),
        translateMesh(singleFoot, footX, 0, footFrontZ),
        translateMesh(singleFoot, -footX, 0, footRearZ),
        translateMesh(singleFoot, footX, 0, footRearZ),
      ]),
    });
  }

  if (isSteampunk && lod < 2) {
    const bodyH = p.heightMeters - sideBottomY;
    const brassAccents: MeshData[] = [
      translateMesh(
        buildRivetedCornerBracketsMesh({
          widthMeters: p.widthMeters,
          heightMeters: bodyH,
          depthMeters: carcassDepth,
          yBottomMeters: sideBottomY,
          bracketLengthMeters: Math.min(0.11, Math.min(p.widthMeters, bodyH) * 0.14),
          thicknessMeters: 0.005,
        }),
        0,
        0,
        carcassCenterZ,
      ),
    ];

    if (isComponentInstanceEnabled(recipe, 'side-gears', true)) {
      const gearTeeth = Math.max(6, Math.min(48, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10))));
      const gearR = Math.min(0.095, Math.max(0.036, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', Math.min(0.082, Math.max(0.044, Math.min(carcassDepth, bodyH) * 0.16)))));
      const gearThick = Math.max(0.006, Math.min(0.025, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.011)));
      const smallGearR = gearR * 0.62;
      const gearY = sideBottomY + bodyH * 0.62;
      const pairDist = (gearR + smallGearR) * 0.88;
      const bigGear = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: gearThick,
        teethCount: gearTeeth,
        orientation: 'yz',
        lod,
        style,
      });
      const smallGear = buildGearComponent({
        outerRadiusMeters: smallGearR,
        thicknessMeters: gearThick * 0.9,
        teethCount: Math.max(6, Math.round(gearTeeth * 0.7)),
        orientation: 'yz',
        lod,
        style,
      });
      brassAccents.push(
        translateMesh(bigGear, -halfW - 0.006, gearY, carcassCenterZ + pairDist * 0.35),
        translateMesh(smallGear, -halfW - 0.007, gearY + gearR * 0.5, carcassCenterZ - pairDist * 0.45),
      );
    }

    builder.addPart({
      partId: 'carcass-steampunk-brass',
      parentId: 'carcass',
      label: 'Victorian Brass Corner Brackets & Side Gears',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(brassAccents),
    });

    if (carcassDepth >= 0.24 && bodyH >= 0.45) {
      const pipeX = halfW + 0.016;
      const pipeBotY = sideBottomY + bodyH * 0.18;
      const pipeTopY = sideBottomY + bodyH * 0.82;
      const pipeMesh = buildTubeComponent({
        points: [
          [halfW - 0.002, pipeBotY, carcassCenterZ - carcassDepth * 0.16],
          [pipeX, pipeBotY, carcassCenterZ - carcassDepth * 0.16],
          [pipeX, pipeTopY, carcassCenterZ - carcassDepth * 0.16],
          [halfW - 0.002, pipeTopY, carcassCenterZ - carcassDepth * 0.16],
        ],
        pipeRadiusMeters: 0.009,
        addEndCollars: true,
        lod,
        style,
      });
      builder.addPart({
        partId: 'carcass-steampunk-pipe',
        parentId: 'carcass',
        label: 'Burnished Copper Side Steam Pipe',
        materialSlot: 'copper',
        material: createSteampunkMaterial('burnished-copper'),
        mesh: pipeMesh,
      });

      if (isComponentInstanceEnabled(recipe, 'pressure-gauge', true)) {
        const gaugeR = Math.max(0.02, Math.min(0.065, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', Math.min(0.048, carcassDepth * 0.12))));
        const gauge = buildAnalogDialComponent({
          radiusMeters: gaugeR,
          includeStem: true,
          lod,
          style,
        });
        const gaugeY = sideBottomY + bodyH * 0.68;
        const gaugeZ = carcassCenterZ + carcassDepth * 0.18;
        builder.addPart({
          partId: 'carcass-steampunk-gauge-housing',
          parentId: 'carcass',
          label: 'Brass Side Pressure Gauge Housing',
          materialSlot: 'hardware',
          material: hardwareMat,
          mesh: translateMesh(
            rotateMeshEulerXYZ(gauge.housingMesh, 0, Math.PI * 0.5, 0),
            halfW - 0.001,
            gaugeY,
            gaugeZ,
          ),
        });
        builder.addPart({
          partId: 'carcass-steampunk-gauge-dial',
          parentId: 'carcass-steampunk-gauge-housing',
          label: 'Brass Side Pressure Gauge Dial',
          materialSlot: 'gauge',
          material: createSteampunkMaterial('gauge-dial'),
          mesh: translateMesh(
            rotateMeshEulerXYZ(gauge.dialMesh, 0, Math.PI * 0.5, 0),
            halfW - 0.001,
            gaugeY,
            gaugeZ,
          ),
        });
      }
    }
  }

  builder.addSupportSurface({
    id: 'top',
    polygon: buildRectPoly(-halfW, halfW, -halfD, halfD, p.heightMeters),
    normal: [0, 1, 0],
    elevationMeters: p.heightMeters,
  });

  // 2. Internal shelves inside upper door compartment (shelf-0 .. shelf-(N-1))
  const shelfDepth = Math.max(0.08, carcassDepth - backT - 0.014);
  const shelfCenterZ = carcassRearZ + backT + shelfDepth * 0.5;
  for (let s = 0; s < p.shelfCount; s += 1) {
    const shelfY = doorZoneBottomY + layout.shelfGapMeters * (s + 1) + t * s;
    builder.addPart({
      partId: `shelf-${s}`,
      parentId: 'carcass',
      label: `Internal Shelf ${s + 1}`,
      materialSlot: 'carcass',
      material: carcassMat,
      mesh: buildBox(layout.innerWidthMeters - 0.004, t, shelfDepth, 0, shelfY, shelfCenterZ, bevel * 0.5, lod, style),
    });

    builder.addSupportSurface({
      id: `shelf-${s}`,
      polygon: buildRectPoly(
        -halfW + t,
        halfW - t,
        carcassRearZ + backT,
        carcassRearZ + backT + shelfDepth,
        shelfY + t,
      ),
      normal: [0, 1, 0],
      elevationMeters: shelfY + t,
    });
  }

  // 3. Lower sliding drawers (drawer-0 .. drawer-(N-1)) extending smoothly along +Z
  if (p.drawerCount > 0) {
    const maxSlide = Math.max(0.05, (carcassDepth - backT - 0.04) * 0.85);
    const slideZ = clamp(p.drawerExtensionRatio, 0, 0.8) * maxSlide;
    const boxDepth = Math.max(0.1, carcassDepth - backT - 0.032);
    const sideT = 0.014;
    const boxInnerW = Math.max(0.08, layout.innerWidthMeters - 0.024);
    const frontTotalW = p.widthMeters - p.gapMeters * 2;
    const railMeshes: MeshData[] = [];

    for (let d = 0; d < p.drawerCount; d += 1) {
      const drRng = createComponentRng(
        recipe.seed,
        CABINET_GENERATOR_ID,
        CABINET_GENERATOR_VERSION,
        `drawer-${d}`,
      );
      const rawFrontMat = buildMaterialSpec(
        p.frontMaterial,
        p.frontColor,
        p.carcassRoughness,
        p.frontMaterial.startsWith('metal-') ? 0.65 : 0,
        p,
        'horizontal',
        drRng.nextInt(1, 9999),
      );
      const frontMat = harmonizeSteampunkMaterial(
        designStyle,
        p.frontMaterial.startsWith('metal-') ? 'burnished-copper' : 'mahogany-wood',
        harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawFrontMat, {
          defaultBaseColor: CABINET_DEFAULT_PARAMETERS.frontColor,
          defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
          ...(isSteampunk ? {} : { condition, ...(frontsOverride ? { slotOverride: frontsOverride } : {}) }),
        }),
        isSteampunk
          ? {
              defaultBaseColor: CABINET_DEFAULT_PARAMETERS.frontColor,
              defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
              condition,
              ...(frontsOverride ? { slotOverride: frontsOverride } : {}),
            }
          : undefined,
      );

      const drawerBottomY =
        innerBottomY + p.gapMeters + d * (layout.singleDrawerHeightMeters + p.gapMeters);
      const faceH = layout.singleDrawerHeightMeters;
      const boxH = Math.max(0.05, faceH - 0.024);
      const frontZ = carcassFrontZ + doorT * 0.5 + slideZ;
      const boxBackZ = carcassFrontZ - boxDepth + slideZ;
      const boxCenterZ = (carcassFrontZ + boxBackZ) * 0.5;

      const drawerMeshes: MeshData[] = [];
      if (doorStyle === 'shaker' && !isRetroFuturist && lod < 2 && faceH >= 0.14) {
        // Real recessed drawer face panel inside mitered frame
        const railH = clamp(faceH * 0.18, 0.018, 0.036);
        const stileW = clamp(frontTotalW * 0.07, 0.028, 0.054);
        const insetT = doorT * 0.65;
        drawerMeshes.push(
          buildBox(frontTotalW - stileW * 2, faceH - railH * 2, insetT, 0, drawerBottomY + railH, frontZ - (doorT - insetT) * 0.45, 0, lod, style),
          buildBox(stileW, faceH, doorT, -frontTotalW * 0.5 + stileW * 0.5, drawerBottomY, frontZ, bevel * 0.6, lod, style),
          buildBox(stileW, faceH, doorT, frontTotalW * 0.5 - stileW * 0.5, drawerBottomY, frontZ, bevel * 0.6, lod, style),
          buildBox(frontTotalW - stileW * 2, railH, doorT, 0, drawerBottomY, frontZ, bevel * 0.6, lod, style),
          buildBox(frontTotalW - stileW * 2, railH, doorT, 0, drawerBottomY + faceH - railH, frontZ, bevel * 0.6, lod, style),
        );
      } else {
        drawerMeshes.push(buildBox(frontTotalW, faceH, doorT, 0, drawerBottomY, frontZ, bevel, lod, style));
      }

      // Real hollow 4-sided internal drawer box + floor
      drawerMeshes.push(
        buildBox(boxInnerW, 0.012, boxDepth, 0, drawerBottomY + 0.008, boxCenterZ, 0, lod, style),
        buildBox(sideT, boxH, boxDepth, -boxInnerW * 0.5 + sideT * 0.5, drawerBottomY + 0.008, boxCenterZ, 0, lod, style),
        buildBox(sideT, boxH, boxDepth, boxInnerW * 0.5 - sideT * 0.5, drawerBottomY + 0.008, boxCenterZ, 0, lod, style),
        buildBox(boxInnerW - sideT * 2, boxH, sideT, 0, drawerBottomY + 0.008, boxBackZ + sideT * 0.5, 0, lod, style),
      );

      builder.addPart({
        partId: `drawer-${d}`,
        parentId: 'carcass',
        label: `Lower Drawer ${d + 1}`,
        materialSlot: 'fronts',
        material: frontMat,
        pivot: [0, drawerBottomY, frontZ],
        mesh: mergeMeshes(drawerMeshes),
      });

      const handleY = drawerBottomY + faceH * 0.5;
      const handleZ = frontZ + doorT * 0.5;
      const handleMeshes = buildDrawerHandleParts(
        handleStyle,
        isRetroFuturist,
        frontTotalW,
        faceH,
        handleY,
        handleZ,
        lod,
        style,
      );
      builder.addPart({
        partId: `handle-drawer-${d}`,
        parentId: `drawer-${d}`,
        label: `Drawer Handle ${d + 1}`,
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(handleMeshes),
      });

      if (lod <= 1) {
        const railY = drawerBottomY + boxH * 0.4;
        railMeshes.push(
          buildBox(0.008, 0.022, boxDepth * 0.9, -layout.innerWidthMeters * 0.5 + 0.005, railY, carcassCenterZ, 0, lod, style),
          buildBox(0.008, 0.022, boxDepth * 0.9, layout.innerWidthMeters * 0.5 - 0.005, railY, carcassCenterZ, 0, lod, style),
        );
      }
    }

    if (railMeshes.length > 0) {
      builder.addPart({
        partId: 'drawer-runners',
        parentId: 'carcass',
        label: 'Drawer Runner Rails',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(railMeshes),
      });
    }
  }

  // 4. Articulated upper hinged doors (door-0 .. door-(N-1)) with side pivots, real joinery, hinge knuckles & handles
  const doorFaceBottomY =
    p.drawerCount > 0 ? doorZoneBottomY - t * 0.5 + p.gapMeters : plinthH + p.gapMeters;
  const doorFaceTopY = p.heightMeters - t - p.gapMeters;
  const doorFaceH = Math.max(0.14, doorFaceTopY - doorFaceBottomY);
  const doorAngleRad = degreesToRadians(p.doorAngleDegrees);
  const leafW = layout.doorLeafWidthMeters;
  const allHingeMeshes: MeshData[] = [];

  for (let i = 0; i < p.doorCount; i += 1) {
    const doorRng = createComponentRng(
      recipe.seed,
      CABINET_GENERATOR_ID,
      CABINET_GENERATOR_VERSION,
      `door-${i}`,
    );
    const rawDoorMat = buildMaterialSpec(
      p.frontMaterial,
      p.frontColor,
      p.carcassRoughness,
      p.frontMaterial.startsWith('metal-') ? 0.65 : 0,
      p,
      'vertical',
      doorRng.nextInt(1, 9999),
    );
    const doorMat = harmonizeSteampunkMaterial(
      designStyle,
      p.frontMaterial.startsWith('metal-') ? 'burnished-copper' : 'mahogany-wood',
      harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawDoorMat, {
        defaultBaseColor: CABINET_DEFAULT_PARAMETERS.frontColor,
        defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
        ...(isSteampunk ? {} : { condition, ...(frontsOverride ? { slotOverride: frontsOverride } : {}) }),
      }),
      isSteampunk
        ? {
            defaultBaseColor: CABINET_DEFAULT_PARAMETERS.frontColor,
            defaultWear: CABINET_DEFAULT_PARAMETERS.wearRatio,
            condition,
            ...(frontsOverride ? { slotOverride: frontsOverride } : {}),
          }
        : undefined,
    );

    const leafLeftX = -halfW + p.gapMeters + i * (leafW + p.gapMeters);
    const leafRightX = leafLeftX + leafW;
    const hingeOnRight = p.doorCount === 1 ? false : i % 2 === 1;
    const pivotX = hingeOnRight ? leafRightX : leafLeftX;
    const pivotZ = carcassFrontZ + doorT * 0.5;
    const signedAngle = hingeOnRight ? doorAngleRad : -doorAngleRad;
    const localCenterX = hingeOnRight ? -leafW * 0.5 : leafW * 0.5;

    const doorParts: MeshData[] = [];
    let glassPaneMesh: MeshData | null = null;

    if (doorStyle === 'glazed-vitrine' && leafW >= 0.19 && doorFaceH >= 0.24) {
      const stileW = clamp(leafW * 0.16, 0.032, 0.056);
      const railH = clamp(leafW * 0.18, 0.036, 0.068);
      const openingW = Math.max(0.06, leafW - stileW * 2);
      const openingH = Math.max(0.1, doorFaceH - railH * 2);

      // True perimeter frame stiles + rails enclosing open glass window
      doorParts.push(
        buildBox(stileW, doorFaceH, doorT, localCenterX - leafW * 0.5 + stileW * 0.5, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(stileW, doorFaceH, doorT, localCenterX + leafW * 0.5 - stileW * 0.5, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(openingW, railH, doorT, localCenterX, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(openingW, railH, doorT, localCenterX, doorFaceTopY - railH, 0, bevel * 0.7, lod, style),
      );

      // Optional muntin grid bars inside opening
      if (p.hasMullions && lod < 2) {
        const muntinW = 0.011;
        const muntinD = Math.max(0.008, doorT * 0.55);
        const hDivs = doorFaceH >= 1.1 ? 2 : 1;
        for (let r = 1; r <= hDivs; r += 1) {
          const barY = doorFaceBottomY + railH + (openingH * r) / (hDivs + 1) - muntinW * 0.5;
          doorParts.push(buildBox(openingW, muntinW, muntinD, localCenterX, barY, 0, 0.001, lod, style));
        }
        if (openingW >= 0.28) {
          doorParts.push(buildBox(muntinW, openingH, muntinD, localCenterX, doorFaceBottomY + railH, 0, 0.001, lod, style));
        }
      }

      // Separate translucent tempered glass pane centered inside rabbet
      glassPaneMesh = buildBox(openingW + 0.006, openingH + 0.006, 0.004, localCenterX, doorFaceBottomY + railH - 0.003, -doorT * 0.08, 0, lod, style);
    } else if (doorStyle === 'louvered' && !isRetroFuturist && lod < 2 && leafW >= 0.2 && doorFaceH >= 0.28) {
      const stileW = clamp(leafW * 0.15, 0.03, 0.052);
      const railH = clamp(leafW * 0.16, 0.034, 0.056);
      const openingW = Math.max(0.06, leafW - stileW * 2);
      const openingH = Math.max(0.1, doorFaceH - railH * 2);
      const slatPitch = lod === 0 ? 0.026 : 0.04;
      const slatCount = Math.max(3, Math.floor(openingH / slatPitch));
      const actualPitch = openingH / slatCount;

      // Perimeter frame + rear dust backing panel recessed inside louver opening
      doorParts.push(
        buildBox(stileW, doorFaceH, doorT, localCenterX - leafW * 0.5 + stileW * 0.5, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(stileW, doorFaceH, doorT, localCenterX + leafW * 0.5 - stileW * 0.5, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(openingW, railH, doorT, localCenterX, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(openingW, railH, doorT, localCenterX, doorFaceTopY - railH, 0, bevel * 0.7, lod, style),
        buildBox(openingW, openingH, 0.005, localCenterX, doorFaceBottomY + railH, -doorT * 0.35, 0, lod, style),
      );

      // Angled 3D louver slats inside frame opening
      const slatThick = 0.0055;
      const slatDepth = Math.max(0.012, doorT * 0.65);
      for (let ls = 0; ls < slatCount; ls += 1) {
        const sy = doorFaceBottomY + railH + (ls + 0.5) * actualPitch;
        const rawSlat = buildBox(openingW - 0.002, slatThick, slatDepth, 0, -slatThick * 0.5, 0, 0.001, lod, style);
        const tiltedSlat = rotateMeshEulerXYZ(rawSlat, degreesToRadians(-28), 0, 0);
        doorParts.push(translateMesh(tiltedSlat, localCenterX, sy, doorT * 0.06));
      }
    } else if (doorStyle === 'shaker' && !isRetroFuturist && lod < 2 && leafW >= 0.2 && doorFaceH >= 0.3) {
      // Authentic recessed frame-and-panel Shaker door (center panel sits 5mm back from stiles/rails)
      const stileW = clamp(leafW * 0.15, 0.032, 0.054);
      const railH = clamp(leafW * 0.16, 0.036, 0.058);
      const innerW = leafW - stileW * 2;
      const innerH = doorFaceH - railH * 2;
      const panelT = Math.max(0.008, doorT - 0.006);
      const panelCenterZ = -(doorT - panelT) * 0.45;
      doorParts.push(
        buildBox(stileW, doorFaceH, doorT, localCenterX - leafW * 0.5 + stileW * 0.5, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(stileW, doorFaceH, doorT, localCenterX + leafW * 0.5 - stileW * 0.5, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(innerW, railH, doorT, localCenterX, doorFaceBottomY, 0, bevel * 0.7, lod, style),
        buildBox(innerW, railH, doorT, localCenterX, doorFaceTopY - railH, 0, bevel * 0.7, lod, style),
        buildBox(innerW, innerH, panelT, localCenterX, doorFaceBottomY + railH, panelCenterZ, 0, lod, style),
      );
      // Mid-rail on tall shaker doors (>1.15m)
      if (doorFaceH >= 1.15) {
        const midRailH = railH * 0.85;
        doorParts.push(
          buildBox(innerW, midRailH, doorT, localCenterX, doorFaceBottomY + doorFaceH * 0.42, 0, bevel * 0.5, lod, style),
        );
      }
    } else {
      doorParts.push(buildBox(leafW, doorFaceH, doorT, localCenterX, doorFaceBottomY, 0, bevel, lod, style));
    }

    const rotatedDoor = translateMesh(
      rotateMeshEulerXYZ(mergeMeshes(doorParts), 0, signedAngle, 0),
      pivotX,
      0,
      pivotZ,
    );

    builder.addPart({
      partId: `door-${i}`,
      parentId: 'carcass',
      label: `Cabinet Door ${i + 1}`,
      materialSlot: 'fronts',
      material: doorMat,
      pivot: [pivotX, doorFaceBottomY + doorFaceH * 0.5, pivotZ],
      mesh: rotatedDoor,
    });

    if (glassPaneMesh) {
      const rotatedGlass = translateMesh(
        rotateMeshEulerXYZ(glassPaneMesh, 0, signedAngle, 0),
        pivotX,
        0,
        pivotZ,
      );
      builder.addPart({
        partId: `door-glass-${i}`,
        parentId: `door-${i}`,
        label: `Door Glass Pane ${i + 1}`,
        materialSlot: 'hardware',
        material: glassMat,
        mesh: rotatedGlass,
      });
    }

    // Subtle brass/steel hinge barrel knuckles along hinge edge on LOD0
    if (lod === 0 && !isRetroFuturist) {
      const hingeCount = doorFaceH >= 1.2 ? 3 : 2;
      const knuckleSegs = 8;
      for (let h = 0; h < hingeCount; h += 1) {
        const hy =
          hingeCount === 2
            ? doorFaceBottomY + (h === 0 ? 0.08 : doorFaceH - 0.11)
            : doorFaceBottomY + 0.08 + (h / (hingeCount - 1)) * (doorFaceH - 0.19);
        const knuckle = buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: 0.0045 },
            { y: 0.032, radius: 0.0045 },
          ],
          radialSegments: knuckleSegs,
          capBottom: true,
          capTop: true,
        });
        allHingeMeshes.push(translateMesh(knuckle, pivotX, hy, pivotZ + doorT * 0.48));
      }
    }

    // Synchronized handle attached to door leaf
    const handleEdgeInset = Math.min(0.036, leafW * 0.16);
    const localHandleX = hingeOnRight ? -leafW + handleEdgeInset : leafW - handleEdgeInset;
    const frontFaceZ = doorT * 0.5;
    const localHandleParts = buildDoorHandleParts(
      handleStyle,
      isRetroFuturist,
      leafW,
      doorFaceH,
      localHandleX,
      doorFaceBottomY,
      frontFaceZ,
      lod,
      style,
    );

    const rotatedHandle = translateMesh(
      rotateMeshEulerXYZ(mergeMeshes(localHandleParts), 0, signedAngle, 0),
      pivotX,
      0,
      pivotZ,
    );

    builder.addPart({
      partId: `handle-${i}`,
      parentId: `door-${i}`,
      label: `Door Handle ${i + 1}`,
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: rotatedHandle,
    });
  }

  if (allHingeMeshes.length > 0) {
    builder.addPart({
      partId: 'door-hinges',
      parentId: 'carcass',
      label: 'Door Knuckle Hinges',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(allHingeMeshes),
    });
  }

  // Modular lateral & wall-back sockets + ground contacts
  builder.addConnector({
    id: 'linear-left',
    type: 'linear',
    position: [-halfW, p.heightMeters * 0.5, 0],
    rotation: [0, -Math.PI * 0.5, 0],
    normal: [-1, 0, 0],
    compatibleTags: ['cabinet-module', 'linear-furniture'],
  });
  builder.addConnector({
    id: 'linear-right',
    type: 'linear',
    position: [halfW, p.heightMeters * 0.5, 0],
    rotation: [0, Math.PI * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['cabinet-module', 'linear-furniture'],
  });
  builder.addConnector({
    id: 'wall-back',
    type: 'surface',
    position: [0, p.heightMeters * 0.5, -halfD],
    rotation: [0, Math.PI, 0],
    normal: [0, 0, -1],
    compatibleTags: ['wall-flush', 'interior-wall'],
  });

  builder.addGroundContact([-halfW + t * 0.5, 0, carcassRearZ + t]);
  builder.addGroundContact([halfW - t * 0.5, 0, carcassRearZ + t]);
  builder.addGroundContact([-halfW + t * 0.5, 0, carcassFrontZ - t]);
  builder.addGroundContact([halfW - t * 0.5, 0, carcassFrontZ - t]);

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
