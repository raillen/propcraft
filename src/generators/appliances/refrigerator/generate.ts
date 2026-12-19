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
  computeRefrigeratorLayoutMetrics,
  REFRIGERATOR_DEFAULT_PARAMETERS,
  REFRIGERATOR_GENERATOR_ID,
  REFRIGERATOR_GENERATOR_VERSION,
  type RefrigeratorParameters,
} from '../../../model/families/appliances/refrigerator';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPedestalSupportComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
  buildValveComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  applyConditionToMaterial,
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildRivetedCornerBracketsMesh,
  buildTurnedVictorianFootMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildLevelingGlideMesh, buildLouverGrilleMesh } from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from '../../shared/revolution';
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
  p: RefrigeratorParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
  extra?: Partial<Pick<PartMaterialSpec, 'opacity' | 'emissiveIntensity'>>,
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
    rust: 0,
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

interface DoorSpec {
  readonly partId: string;
  readonly label: string;
  readonly handleId: string;
  readonly xLeft: number;
  readonly width: number;
  readonly yBottom: number;
  readonly height: number;
  readonly hingeOnRight: boolean;
  readonly includeDispenser: boolean;
  readonly kind?: 'swing' | 'drawer';
  readonly includeDoorBins?: boolean;
  readonly isFrenchLeft?: boolean;
}

export function generateRefrigeratorAsset(
  recipe: AssetRecipe<RefrigeratorParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<RefrigeratorParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const builder = createAssemblyBuilder();
  const layout = computeRefrigeratorLayoutMetrics(p);

  const halfW = p.widthMeters * 0.5;
  const halfD = p.depthMeters * 0.5;
  const wall = p.wallThicknessMeters;
  const footH = layout.baseFootHeightMeters;
  const doorT = layout.doorThicknessMeters;
  const sealT = 0.012;
  const bodyRearZ = -halfD;
  const bodyFrontZ = halfD - doorT - sealT;
  const bodyDepth = bodyFrontZ - bodyRearZ;
  const bodyCenterZ = (bodyRearZ + bodyFrontZ) * 0.5;
  const bevel = lod === 0 ? 0.008 : lod === 1 ? 0.004 : 0;

  const rng = createComponentRng(
    recipe.seed,
    REFRIGERATOR_GENERATOR_ID,
    REFRIGERATOR_GENERATOR_VERSION,
    'fridge.main',
  );
  const isRetro = designStyle === 'atompunk';
  const isRetroRounded = isRetro || p.cornerStyle === 'retro-rounded';
  const isSteampunk = designStyle === 'steampunk';
  const enamelOverride = resolveDesignSlotOverride(recipe, 'enamel');
  const interiorOverride = resolveDesignSlotOverride(recipe, 'interior');
  const sealOverride = resolveDesignSlotOverride(recipe, 'seal');
  const metalOverride = resolveDesignSlotOverride(recipe, 'metal');

  const baseEnamelMat = buildMaterialSpec(
    p.enamelMaterial,
    p.enamelColor,
    p.enamelRoughness,
    p.enamelMetalness,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const enamelMat = harmonizeSteampunkMaterial(
    designStyle,
    'burnished-copper',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', baseEnamelMat, {
      defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.enamelColor,
      defaultRoughness: REFRIGERATOR_DEFAULT_PARAMETERS.enamelRoughness,
      defaultWear: REFRIGERATOR_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && enamelOverride ? { slotOverride: enamelOverride } : {}),
    }),
    {
      defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.enamelColor,
      defaultRoughness: REFRIGERATOR_DEFAULT_PARAMETERS.enamelRoughness,
      defaultWear: REFRIGERATOR_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && enamelOverride ? { slotOverride: enamelOverride } : {}),
    },
  );
  const doorMat = isRetro
    ? harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', baseEnamelMat, {
        defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.enamelColor,
        defaultRoughness: REFRIGERATOR_DEFAULT_PARAMETERS.enamelRoughness,
        defaultWear: REFRIGERATOR_DEFAULT_PARAMETERS.wearRatio,
        condition,
        ...(enamelOverride ? { slotOverride: enamelOverride } : {}),
      })
    : isSteampunk
      ? enamelMat
      : enamelMat;
  const baseInteriorMat = buildMaterialSpec(
    'plastic-molded',
    p.interiorColor,
    0.26,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const interiorMat: PartMaterialSpec = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(
      designStyle,
      'cream-shell',
      isSteampunk
        ? {
            ...baseInteriorMat,
            preset: 'metal-painted',
            baseColor: '#e4d6bc',
            roughness: 0.34,
            wear: 0.08,
            finish: 'satin',
          }
        : baseInteriorMat,
      {
        defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.interiorColor,
        ...(!isSteampunk ? { condition } : {}),
        ...(!isSteampunk && interiorOverride ? { slotOverride: interiorOverride } : {}),
      },
    ),
    {
      defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.interiorColor,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && interiorOverride ? { slotOverride: interiorOverride } : {}),
    },
  );
  const baseSealMat = buildMaterialSpec(
    'plastic-molded',
    p.sealColor,
    0.78,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const sealMat = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'dark-recess', baseSealMat, {
      defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.sealColor,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && sealOverride ? { slotOverride: sealOverride } : {}),
    }),
    {
      defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.sealColor,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && sealOverride ? { slotOverride: sealOverride } : {}),
    },
  );
  const metalDesc = getMaterialPresetDescriptor(p.metalMaterial);
  const baseMetalMat = buildMaterialSpec(
    p.metalMaterial,
    p.metalColor,
    metalDesc.defaultRoughness,
    metalDesc.defaultMetalness,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const metalMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', baseMetalMat, {
      defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.metalColor,
      defaultWear: REFRIGERATOR_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && metalOverride ? { slotOverride: metalOverride } : {}),
    }),
    {
      defaultBaseColor: REFRIGERATOR_DEFAULT_PARAMETERS.metalColor,
      defaultWear: REFRIGERATOR_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && metalOverride ? { slotOverride: metalOverride } : {}),
    },
  );
  const glassMat = applyConditionToMaterial(
    buildMaterialSpec(
      'glass-clear',
      isSteampunk ? '#d2e2d4' : '#cde7f2',
      0.08,
      0,
      p,
      'horizontal',
      rng.nextInt(1, 9999),
      { opacity: isRetro ? 0.52 : 0.46 },
    ),
    condition,
  );
  const dispenserPanelMat = isRetro
    ? createRetroFuturistMaterial('cosmos-screen')
    : isSteampunk
      ? createSteampunkMaterial('clockwork-screen')
      : buildMaterialSpec(
          'display-glass',
          '#1b222c',
          0.16,
          0,
          p,
          'vertical',
          rng.nextInt(1, 9999),
          { emissiveIntensity: 0.22 },
        );

  // 1. Hollow 5-panel insulated outer shell + leveling feet + lower front toe grille touching Y=0
  const shellH = p.heightMeters - footH;
  const innerBottomY = footH + wall;
  const innerTopY = p.heightMeters - wall;
  const innerH = Math.max(0.2, innerTopY - innerBottomY);
  const innerW = layout.innerWidthMeters;
  const innerDepth = Math.max(0.12, bodyDepth - wall);
  const innerRearZ = bodyRearZ + wall;
  const innerCenterZ = innerRearZ + innerDepth * 0.5;

  const crownShape = isRetroRounded && lod < 2 ? 'rounded-rectangle' : 'rectangle';
  const shellParts: MeshData[] = [
    // Bottom insulated slab
    buildBox(p.widthMeters, wall, bodyDepth, 0, footH, bodyCenterZ, bevel * 0.6, lod, style),
    // Top crown slab (contoured front corners in retro-rounded mode)
    translateMesh(
      buildExtrudedPanelMesh({
        widthMeters: Math.max(0.002, p.widthMeters),
        depthMeters: Math.max(0.002, bodyDepth),
        thicknessMeters: Math.max(0.002, wall),
        shape: crownShape,
        cornerRadiusMeters: Math.min(p.widthMeters, bodyDepth) * 0.08,
        bevelMeters: lod === 2 ? 0 : Math.min(bevel, Math.min(p.widthMeters, wall, bodyDepth) * 0.22),
        lod,
        style: lod === 2 ? 'realistic-pbr' : style,
        yBottomMeters: 0,
      }),
      0,
      innerTopY,
      bodyCenterZ,
    ),
    // Left & right insulated side walls
    buildBox(wall, innerH, bodyDepth, -halfW + wall * 0.5, innerBottomY, bodyCenterZ, bevel * 0.5, lod, style),
    buildBox(wall, innerH, bodyDepth, halfW - wall * 0.5, innerBottomY, bodyCenterZ, bevel * 0.5, lod, style),
    // Rear insulated back wall
    buildBox(innerW, innerH, wall, 0, innerBottomY, bodyRearZ + wall * 0.5, 0, lod, style),
  ];

  // Four rubber leveling feet (or Space-Age flared spun-chrome pedestals) touching Y=0 + lower front compressor ventilation grille
  const footInsetX = Math.min(0.075, p.widthMeters * 0.12);
  const footInsetZ = Math.min(0.075, bodyDepth * 0.14);
  const footParts: MeshData[] = [];
  if (isRetro) {
    const pedBotR = Math.min(0.062, footInsetX * 0.88);
    const pedWaistR = Math.max(0.016, pedBotR * 0.36);
    const pedTopR = Math.max(0.024, pedBotR * 0.56);
    const pedH = footH + 0.008;
    const footCoords: readonly [number, number][] = [
      [-halfW + footInsetX, bodyRearZ + footInsetZ],
      [halfW - footInsetX, bodyRearZ + footInsetZ],
      [-halfW + footInsetX, bodyFrontZ - footInsetZ],
      [halfW - footInsetX, bodyFrontZ - footInsetZ],
    ];
    const footLod: AssetLod = lod === 0 ? 1 : lod;
    for (const [fx, fz] of footCoords) {
      footParts.push(
        translateMesh(
          buildPedestalSupportComponent({
            bottomRadiusMeters: pedBotR,
            waistRadiusMeters: pedWaistR,
            topRadiusMeters: pedTopR,
            heightMeters: pedH,
            lod: footLod,
            style,
          }),
          fx,
          0,
          fz,
        ),
      );
    }
    footParts.push(
      buildBox(p.widthMeters - 0.04, Math.max(0.012, footH * 0.72), 0.022, 0, 0.005, bodyFrontZ + 0.004, 0.004, lod, style),
    );
  } else if (isSteampunk) {
    const footLod: AssetLod = lod === 0 ? 1 : lod;
    const singleFoot = buildTurnedVictorianFootMesh({
      topRadiusMeters: Math.min(0.046, footInsetX * 0.72),
      bottomRadiusMeters: Math.min(0.034, footInsetX * 0.54),
      heightMeters: footH + 0.006,
      yBottomMeters: 0,
      lod: footLod,
      style,
    });
    const footCoords: readonly [number, number][] = [
      [-halfW + footInsetX, bodyRearZ + footInsetZ],
      [halfW - footInsetX, bodyRearZ + footInsetZ],
      [-halfW + footInsetX, bodyFrontZ - footInsetZ],
      [halfW - footInsetX, bodyFrontZ - footInsetZ],
    ];
    for (const [fx, fz] of footCoords) {
      footParts.push(translateMesh(singleFoot, fx, 0, fz));
    }
    footParts.push(
      buildBox(p.widthMeters - 0.04, Math.max(0.012, footH * 0.7), 0.022, 0, 0.004, bodyFrontZ + 0.004, 0.002, lod, 'realistic-pbr'),
    );
  } else {
    const footCoords: readonly [number, number][] = [
      [-halfW + footInsetX, bodyRearZ + footInsetZ],
      [halfW - footInsetX, bodyRearZ + footInsetZ],
      [-halfW + footInsetX, bodyFrontZ - footInsetZ],
      [halfW - footInsetX, bodyFrontZ - footInsetZ],
    ];
    if (lod < 2 && style !== 'retro-ps1') {
      const glide = buildLevelingGlideMesh({
        radiusMeters: 0.032,
        heightMeters: footH,
        lod: 1,
        style,
      });
      for (const [fx, fz] of footCoords) {
        footParts.push(translateMesh(glide, fx, 0, fz));
      }
    } else {
      for (const [fx, fz] of footCoords) {
        footParts.push(buildBox(0.055, footH, 0.055, fx, 0, fz, 0.002, lod, style));
      }
    }
    // Lower front ventilation kick grille
    if (lod === 0 && style !== 'retro-ps1') {
      footParts.push(
        translateMesh(
          buildLouverGrilleMesh({
            widthMeters: p.widthMeters - 0.04,
            heightMeters: Math.max(0.024, footH * 0.85),
            depthMeters: 0.022,
            slatCount: 4,
            horizontal: true,
            lod: 2,
            style,
          }),
          0,
          0.004 + Math.max(0.024, footH * 0.85) * 0.5,
          bodyFrontZ + 0.005,
        ),
      );
    } else {
      footParts.push(
        buildBox(p.widthMeters - 0.03, footH * 0.85, 0.022, 0, 0.004, bodyFrontZ + 0.005, 0.002, lod, style),
      );
    }
  }

  builder.addPart({
    partId: 'shell',
    parentId: null,
    label: 'Insulated Cabinet Shell',
    materialSlot: 'enamel',
    material: enamelMat,
    mesh: mergeMeshes(shellParts),
  });
  builder.addPart({
    partId: 'base-feet',
    parentId: 'shell',
    label: isRetro
      ? 'Space-Age Chrome Pedestal Feet'
      : isSteampunk
        ? 'Turned Victorian Brass Boiler Feet'
        : 'Leveling Feet & Vent Grille',
    materialSlot: isRetro || isSteampunk ? 'metal' : 'seal',
    material: isRetro || isSteampunk ? metalMat : sealMat,
    mesh: mergeMeshes(footParts),
  });

  if (isRetro && lod < 2) {
    const shellTrimT = 0.016;
    const shellBezel = translateMesh(
      buildPerimeterTrimComponent({
        widthMeters: p.widthMeters + 0.004,
        spanMeters: Math.max(0.1, shellH - shellTrimT * 0.7),
        trimThicknessMeters: shellTrimT,
        trimDepthMeters: 0.016,
        cornerRadiusMeters: Math.min(p.widthMeters, shellH) * 0.14,
        orientation: 'xy',
        lod,
        style,
      }),
      0,
      footH + shellH * 0.5,
      bodyFrontZ - 0.012,
    );
    builder.addPart({
      partId: 'shell-chrome-bezel',
      parentId: 'shell',
      label: 'Cabinet Chrome Perimeter Trim',
      materialSlot: 'metal',
      material: metalMat,
      mesh: shellBezel,
    });

    if (isComponentInstanceEnabled(recipe, 'status-lights', true)) {
      const slotCount = Math.round(
        clamp(readComponentParamNumber(recipe, 'status-lights', 'segmentCount', 3), 1, 6),
      );
      const glowStrength = clamp(
        readComponentParamNumber(recipe, 'status-lights', 'emissionStrength', 1.45),
        0.2,
        2.5,
      );
      const glowColor = readComponentParamString(recipe, 'status-lights', 'glowColor', '#ffb347');
      const cluster = buildLightStripComponent({
        orientation: 'vertical',
        slotCount,
        slotLengthMeters: clamp(shellH * 0.16, 0.09, 0.24),
        slotWidthMeters: 0.014,
        slotDepthMeters: 0.012,
        withChromeSurround: lod === 0,
        lod: lod === 0 ? 1 : lod,
        style,
      });
      const louverY = footH + shellH * 0.72;
      const louverZ = bodyCenterZ + bodyDepth * 0.14;
      const recessParts: MeshData[] = [
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, -Math.PI * 0.5, 0), -halfW, louverY, louverZ),
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI * 0.5, 0), halfW, louverY, louverZ),
      ];
      const glowParts: MeshData[] = [
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, -Math.PI * 0.5, 0), -halfW, louverY, louverZ),
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI * 0.5, 0), halfW, louverY, louverZ),
      ];
      builder.addPart({
        partId: 'shell-amber-recess',
        parentId: 'shell',
        label: 'Side Indicator Recess',
        materialSlot: 'seal',
        material: sealMat,
        mesh: mergeMeshes(recessParts),
      });
      builder.addPart({
        partId: 'shell-amber-lights',
        parentId: 'shell',
        label: 'Side Amber Glow Louvers',
        materialSlot: 'emissive',
        material: {
          ...createRetroFuturistMaterial('amber-glow'),
          baseColor: glowColor,
          emissiveIntensity: glowStrength,
        },
        mesh: mergeMeshes(glowParts),
      });
      if (cluster.bezelMesh) {
        builder.addPart({
          partId: 'shell-amber-bezel',
          parentId: 'shell',
          label: 'Side Louver Chrome Surrounds',
          materialSlot: 'metal',
          material: metalMat,
          mesh: mergeMeshes([
            translateMesh(rotateMeshEulerXYZ(cluster.bezelMesh, 0, -Math.PI * 0.5, 0), -halfW, louverY, louverZ),
            translateMesh(rotateMeshEulerXYZ(cluster.bezelMesh, 0, Math.PI * 0.5, 0), halfW, louverY, louverZ),
          ]),
        });
      }
    }
  }

  // Victorian Steampunk riveted brass corner brackets, side condenser pipe, crimson valve wheel & clockwork gears (LOD0/1)
  if (isSteampunk && lod < 2) {
    const detailLod: AssetLod = lod === 0 ? 1 : lod;
    const brassParts: MeshData[] = [
      translateMesh(
        buildRivetedCornerBracketsMesh({
          widthMeters: p.widthMeters,
          heightMeters: shellH,
          depthMeters: bodyDepth,
          yBottomMeters: footH,
          bracketLengthMeters: Math.min(0.14, Math.min(p.widthMeters, shellH) * 0.14),
          thicknessMeters: 0.006,
        }),
        0,
        0,
        bodyCenterZ,
      ),
    ];

    const gearR = clamp(Math.min(bodyDepth * 0.19, shellH * 0.09), 0.055, 0.11);
    const smallR = gearR * 0.62;
    const gearY = footH + shellH * 0.64;
    const pairDist = (gearR + smallR) * 0.88;
    brassParts.push(
      translateMesh(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.014,
          teethCount: 10,
          orientation: 'yz',
          lod: detailLod,
          style,
        }),
        -halfW - 0.008,
        gearY,
        bodyCenterZ + pairDist * 0.35,
      ),
      translateMesh(
        buildGearComponent({
          outerRadiusMeters: smallR,
          thicknessMeters: 0.012,
          teethCount: 8,
          orientation: 'yz',
          lod: detailLod,
          style,
        }),
        -halfW - 0.009,
        gearY + gearR * 0.52,
        bodyCenterZ - pairDist * 0.45,
      ),
    );

    builder.addPart({
      partId: 'shell-steampunk-brass',
      parentId: 'shell',
      label: 'Victorian Brass Corner Brackets & Side Gears',
      materialSlot: 'metal',
      material: metalMat,
      mesh: mergeMeshes(brassParts),
    });

    const pipeR = clamp(
      readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.013),
      0.006,
      0.028,
    );
    const pipeX = halfW + Math.max(0.028, pipeR * 2.2);
    const pipeBotY = footH + shellH * 0.16;
    const pipeTopY = footH + shellH * 0.84;
    if (isComponentInstanceEnabled(recipe, 'steam-conduit', true)) {
      builder.addPart({
        partId: 'shell-steampunk-pipe',
        parentId: 'shell',
        label: 'Burnished Copper Thermal Condenser Pipe',
        materialSlot: 'enamel',
        material: enamelMat,
        mesh: buildTubeComponent({
          points: [
            [halfW - 0.004, pipeBotY, bodyCenterZ - bodyDepth * 0.15],
            [pipeX, pipeBotY, bodyCenterZ - bodyDepth * 0.15],
            [pipeX, pipeTopY, bodyCenterZ - bodyDepth * 0.15],
            [halfW - 0.004, pipeTopY, bodyCenterZ - bodyDepth * 0.15],
          ],
          pipeRadiusMeters: pipeR,
          addEndCollars: false,
          lod: detailLod,
          style,
        }),
      });
    }

    if (isComponentInstanceEnabled(recipe, 'steam-valve', true)) {
      const defaultValveR = clamp(bodyDepth * 0.12, 0.045, 0.075);
      const valveR = clamp(
        readComponentParamNumber(recipe, 'steam-valve', 'wheelRadiusMeters', defaultValveR),
        0.03,
        0.11,
      );
      const spokeCount = Math.round(
        clamp(readComponentParamNumber(recipe, 'steam-valve', 'spokeCount', 4), 3, 8),
      );
      builder.addPart({
        partId: 'shell-steampunk-valve',
        parentId: 'shell',
        label: 'Crimson Steam Pressure Valve Wheel',
        materialSlot: 'valve',
        material: createSteampunkMaterial('valve-crimson'),
        mesh: translateMesh(
          buildValveComponent({
            radiusMeters: valveR,
            spokeCount,
            orientation: 'yz',
            lod: detailLod,
            style,
          }),
          pipeX + 0.016,
          footH + shellH * 0.56,
          bodyCenterZ - bodyDepth * 0.15,
        ),
      });
    }
  }

  // Top surface support
  builder.addSupportSurface({
    id: 'top',
    polygon: buildRectPoly(-halfW, halfW, bodyRearZ, bodyFrontZ, p.heightMeters),
    normal: [0, 1, 0],
    elevationMeters: p.heightMeters,
  });

  // 2. Sanitary white interior cavity liner (inset 2mm inside outer shell walls)
  const linerT = 0.008;
  const interiorParts: MeshData[] = [
    buildBox(innerW, linerT, innerDepth, 0, innerBottomY, innerCenterZ, 0, lod, style),
    buildBox(innerW, linerT, innerDepth, 0, innerTopY - linerT, innerCenterZ, 0, lod, style),
    buildBox(linerT, innerH - linerT * 2, innerDepth, -innerW * 0.5 + linerT * 0.5, innerBottomY + linerT, innerCenterZ, 0, lod, style),
    buildBox(linerT, innerH - linerT * 2, innerDepth, innerW * 0.5 - linerT * 0.5, innerBottomY + linerT, innerCenterZ, 0, lod, style),
    buildBox(innerW - linerT * 2, innerH - linerT * 2, linerT, 0, innerBottomY + linerT, innerRearZ + linerT * 0.5, 0, lod, style),
  ];

  // Compartment divider & zone bounds
  const dividerT = Math.max(0.028, wall * 0.85);
  let fridgeXMin = -innerW * 0.5 + linerT;
  let fridgeXMax = innerW * 0.5 - linerT;
  let fridgeYBottom = innerBottomY + linerT;
  let fridgeYTop = innerTopY - linerT;
  let duplexSplitY = innerTopY;
  let bottomFreezerSplitY = innerBottomY;
  let sbsSplitX = 0;

  if (p.layout === 'duplex') {
    const freezerH = innerH * p.freezerRatio;
    duplexSplitY = innerTopY - freezerH;
    fridgeYTop = duplexSplitY - dividerT * 0.5;
    builder.addPart({
      partId: 'divider',
      parentId: 'shell',
      label: 'Freezer Horizontal Mullion',
      materialSlot: 'enamel',
      material: enamelMat,
      mesh: buildBox(innerW, dividerT, innerDepth + 0.004, 0, duplexSplitY - dividerT * 0.5, innerCenterZ, 0.002, lod, 'realistic-pbr'),
    });
    // One freezer shelf inside top freezer when tall enough
    if (freezerH >= 0.34) {
      interiorParts.push(
        buildBox(innerW - linerT * 2 - 0.008, 0.012, innerDepth - 0.04, 0, duplexSplitY + freezerH * 0.48, innerCenterZ - 0.01, 0, lod, 'realistic-pbr'),
      );
    }
  } else if (p.layout === 'bottom-freezer' || p.layout === 'french-door') {
    const freezerH = innerH * p.freezerRatio;
    bottomFreezerSplitY = innerBottomY + freezerH;
    fridgeYBottom = bottomFreezerSplitY + dividerT * 0.5;
    builder.addPart({
      partId: 'divider',
      parentId: 'shell',
      label: 'Bottom Freezer Horizontal Mullion',
      materialSlot: 'enamel',
      material: enamelMat,
      mesh: buildBox(
        innerW,
        dividerT,
        innerDepth + 0.004,
        0,
        bottomFreezerSplitY - dividerT * 0.5,
        innerCenterZ,
        0.002,
        lod,
        'realistic-pbr',
      ),
    });
    if (freezerH >= 0.24 && lod < 2) {
      interiorParts.push(
        buildBox(
          innerW - linerT * 2 - 0.02,
          0.012,
          innerDepth - 0.055,
          0,
          innerBottomY + freezerH * 0.48,
          innerCenterZ - 0.012,
          0,
          lod,
          'realistic-pbr',
        ),
      );
    }
  } else if (p.layout === 'side-by-side') {
    const freezerInnerW = innerW * p.freezerRatio;
    sbsSplitX = -innerW * 0.5 + freezerInnerW;
    fridgeXMin = sbsSplitX + dividerT * 0.5;
    builder.addPart({
      partId: 'divider',
      parentId: 'shell',
      label: 'Vertical Freezer Mullion',
      materialSlot: 'enamel',
      material: enamelMat,
      mesh: buildBox(dividerT, innerH, innerDepth + 0.004, sbsSplitX, innerBottomY, innerCenterZ, 0.002, lod, 'realistic-pbr'),
    });
    // Add 2 freezer shelves in left freezer bay
    const freezerShelfW = Math.max(0.06, freezerInnerW - dividerT * 0.5 - linerT - 0.01);
    const freezerCx = (-innerW * 0.5 + linerT + sbsSplitX - dividerT * 0.5) * 0.5;
    for (let fs = 1; fs <= 2; fs += 1) {
      const fsy = innerBottomY + innerH * (fs / 3);
      interiorParts.push(
        buildBox(freezerShelfW, 0.012, innerDepth - 0.04, freezerCx, fsy, innerCenterZ - 0.01, 0, lod, style),
      );
    }
  }

  // Reserve front interior depth clearance when interior door bottle bins are enabled
  const doorBinDepth = p.hasDoorBins ? Math.min(0.064, Math.max(0.036, innerDepth * 0.13)) : 0;
  const shelfClearance = p.hasDoorBins ? doorBinDepth + 0.026 : 0.045;

  // Lower vegetable crisper drawer bin inside refrigerator compartment
  const fridgeZoneW = Math.max(0.1, fridgeXMax - fridgeXMin);
  const fridgeZoneCx = (fridgeXMin + fridgeXMax) * 0.5;
  const fridgeZoneH = Math.max(0.2, fridgeYTop - fridgeYBottom);
  const crisperH = Math.min(0.18, fridgeZoneH * 0.18);
  if (crisperH >= 0.08 && lod <= 1) {
    const cw = fridgeZoneW - 0.016;
    const cd = Math.max(0.09, innerDepth - shelfClearance);
    const cz = innerRearZ + linerT + cd * 0.5 + 0.008;
    interiorParts.push(
      buildBox(cw, 0.01, cd, fridgeZoneCx, fridgeYBottom + 0.004, cz, 0, lod, style),
      buildBox(cw, crisperH, 0.012, fridgeZoneCx, fridgeYBottom + 0.004, cz + cd * 0.5 - 0.006, 0.002, lod, style),
      buildBox(0.01, crisperH, cd, fridgeZoneCx - cw * 0.5 + 0.005, fridgeYBottom + 0.004, cz, 0, lod, style),
      buildBox(0.01, crisperH, cd, fridgeZoneCx + cw * 0.5 - 0.005, fridgeYBottom + 0.004, cz, 0, lod, style),
    );
  }

  // Ceiling LED dome housing in main fridge compartment (LOD0)
  if (lod === 0) {
    interiorParts.push(
      buildBox(
        Math.min(0.22, fridgeZoneW * 0.45),
        0.014,
        0.06,
        fridgeZoneCx,
        fridgeYTop - 0.016,
        innerCenterZ + innerDepth * 0.08,
        0.003,
        lod,
        style,
      ),
    );
  }

  builder.addPart({
    partId: 'interior-liner',
    parentId: 'shell',
    label: 'Sanitary Interior Liner',
    materialSlot: 'interior',
    material: interiorMat,
    mesh: mergeMeshes(interiorParts),
  });

  // 3. Tempered glass refrigerator shelves (shelf-0 .. shelf-(N-1)) + front trim rails
  const shelfStartY = fridgeYBottom + (crisperH >= 0.08 ? crisperH + 0.015 : 0);
  const shelfSpanH = Math.max(0.12, fridgeYTop - shelfStartY);
  const shelfStepY = shelfSpanH / (p.shelfCount + 1);
  const shelfDepth = Math.max(0.09, innerDepth - shelfClearance);
  const shelfCenterZ = innerRearZ + linerT + shelfDepth * 0.5;

  for (let s = 0; s < p.shelfCount; s += 1) {
    const sy = shelfStartY + shelfStepY * (s + 1);
    const sw = fridgeZoneW - 0.012;
    builder.addPart({
      partId: `shelf-${s}`,
      parentId: 'shell',
      label: `Glass Shelf ${s + 1}`,
      materialSlot: 'glass',
      material: glassMat,
      mesh: buildBox(sw, 0.01, shelfDepth, fridgeZoneCx, sy, shelfCenterZ, 0.001, lod, 'realistic-pbr'),
    });

    builder.addSupportSurface({
      id: `shelf-${s}`,
      polygon: buildRectPoly(
        fridgeZoneCx - sw * 0.5,
        fridgeZoneCx + sw * 0.5,
        shelfCenterZ - shelfDepth * 0.5,
        shelfCenterZ + shelfDepth * 0.5,
        sy + 0.01,
      ),
      normal: [0, 1, 0],
      elevationMeters: sy + 0.01,
    });
  }

  // 4. Articulated doors (single / duplex / side-by-side / bottom-freezer / french-door)
  const doorGap = 0.008;
  const doorSpecs: DoorSpec[] = [];

  if (p.layout === 'single') {
    doorSpecs.push({
      partId: 'fridge-door',
      label: 'Main Refrigerator Door',
      handleId: 'handle-0',
      xLeft: -halfW,
      width: p.widthMeters,
      yBottom: footH + 0.004,
      height: shellH - 0.004,
      hingeOnRight: true,
      includeDispenser: false,
      kind: 'swing',
      includeDoorBins: p.hasDoorBins,
    });
  } else if (p.layout === 'duplex') {
    const lowerDoorTop = duplexSplitY - doorGap * 0.5;
    const upperDoorBottom = duplexSplitY + doorGap * 0.5;
    doorSpecs.push(
      {
        partId: 'fridge-door',
        label: 'Lower Refrigerator Door',
        handleId: 'handle-0',
        xLeft: -halfW,
        width: p.widthMeters,
        yBottom: footH + 0.004,
        height: Math.max(0.25, lowerDoorTop - (footH + 0.004)),
        hingeOnRight: true,
        includeDispenser: false,
        kind: 'swing',
        includeDoorBins: p.hasDoorBins,
      },
      {
        partId: 'freezer-door',
        label: 'Upper Freezer Door',
        handleId: 'handle-1',
        xLeft: -halfW,
        width: p.widthMeters,
        yBottom: upperDoorBottom,
        height: Math.max(0.18, p.heightMeters - upperDoorBottom),
        hingeOnRight: true,
        includeDispenser: false,
        kind: 'swing',
        includeDoorBins: p.hasDoorBins,
      },
    );
  } else if (p.layout === 'bottom-freezer') {
    const lowerDoorTop = bottomFreezerSplitY - doorGap * 0.5;
    const upperDoorBottom = bottomFreezerSplitY + doorGap * 0.5;
    doorSpecs.push(
      {
        partId: 'fridge-door',
        label: 'Upper Refrigerator Door',
        handleId: 'handle-0',
        xLeft: -halfW,
        width: p.widthMeters,
        yBottom: upperDoorBottom,
        height: Math.max(0.25, p.heightMeters - upperDoorBottom),
        hingeOnRight: true,
        includeDispenser: false,
        kind: 'swing',
        includeDoorBins: p.hasDoorBins,
      },
      {
        partId: 'freezer-door',
        label: 'Lower Freezer Pull Drawer',
        handleId: 'handle-1',
        xLeft: -halfW,
        width: p.widthMeters,
        yBottom: footH + 0.004,
        height: Math.max(0.18, lowerDoorTop - (footH + 0.004)),
        hingeOnRight: true,
        includeDispenser: false,
        kind: 'drawer',
        includeDoorBins: false,
      },
    );
  } else if (p.layout === 'french-door') {
    const lowerDoorTop = bottomFreezerSplitY - doorGap * 0.5;
    const upperDoorBottom = bottomFreezerSplitY + doorGap * 0.5;
    const leafW = layout.frenchDoorLeafWidthMeters;
    const upperH = Math.max(0.25, p.heightMeters - upperDoorBottom);
    doorSpecs.push(
      {
        partId: 'fridge-door',
        label: 'Upper Left French Door',
        handleId: 'handle-0',
        xLeft: -halfW,
        width: leafW,
        yBottom: upperDoorBottom,
        height: upperH,
        hingeOnRight: false,
        includeDispenser: p.hasDispenser,
        kind: 'swing',
        includeDoorBins: p.hasDoorBins,
        isFrenchLeft: true,
      },
      {
        partId: 'fridge-door-right',
        label: 'Upper Right French Door',
        handleId: 'handle-1',
        xLeft: -halfW + leafW + doorGap,
        width: leafW,
        yBottom: upperDoorBottom,
        height: upperH,
        hingeOnRight: true,
        includeDispenser: false,
        kind: 'swing',
        includeDoorBins: p.hasDoorBins,
      },
      {
        partId: 'freezer-door',
        label: 'Lower Freezer Pull Drawer',
        handleId: 'handle-2',
        xLeft: -halfW,
        width: p.widthMeters,
        yBottom: footH + 0.004,
        height: Math.max(0.18, lowerDoorTop - (footH + 0.004)),
        hingeOnRight: true,
        includeDispenser: false,
        kind: 'drawer',
        includeDoorBins: false,
      },
    );
  } else {
    const freezerW = layout.freezerLeafWidthMeters;
    const fridgeW = p.widthMeters - doorGap - freezerW;
    doorSpecs.push(
      {
        partId: 'freezer-door',
        label: 'Left Freezer Door',
        handleId: 'handle-0',
        xLeft: -halfW,
        width: freezerW,
        yBottom: footH + 0.004,
        height: shellH - 0.004,
        hingeOnRight: false,
        includeDispenser: p.hasDispenser,
        kind: 'swing',
        includeDoorBins: p.hasDoorBins,
      },
      {
        partId: 'fridge-door',
        label: 'Right Refrigerator Door',
        handleId: 'handle-1',
        xLeft: -halfW + freezerW + doorGap,
        width: fridgeW,
        yBottom: footH + 0.004,
        height: shellH - 0.004,
        hingeOnRight: true,
        includeDispenser: false,
        kind: 'swing',
        includeDoorBins: p.hasDoorBins,
      },
    );
  }

  const doorAngleRad = degreesToRadians(p.doorAngleDegrees);

  for (const spec of doorSpecs) {
    const isDrawer = spec.kind === 'drawer';
    const pivotZ = bodyFrontZ + sealT;
    const pivotX = isDrawer ? 0 : spec.hingeOnRight ? spec.xLeft + spec.width : spec.xLeft;
    const signedAngle = isDrawer ? 0 : spec.hingeOnRight ? doorAngleRad : -doorAngleRad;
    const drawerSlideZ = isDrawer ? Math.sin(doorAngleRad) * Math.min(0.32, innerDepth * 0.5) : 0;
    const localCx = isDrawer ? 0 : spec.hingeOnRight ? -spec.width * 0.5 : spec.width * 0.5;

    const placeDoorLocalMesh = (mesh: MeshData): MeshData =>
      translateMesh(
        rotateMeshEulerXYZ(mesh, 0, signedAngle, 0),
        pivotX,
        0,
        pivotZ + drawerSlideZ,
      );

    // Insulated beveled front door slab in hinge-local coordinates (rounded corners in retro-rounded)
    const doorSlab =
      isRetroRounded && lod < 2
        ? translateMesh(
            rotateMeshEulerXYZ(
              buildExtrudedPanelMesh({
                widthMeters: Math.max(0.002, spec.width),
                depthMeters: Math.max(0.002, spec.height),
                thicknessMeters: Math.max(0.002, doorT),
                shape: 'rounded-rectangle',
                cornerRadiusMeters: Math.min(spec.width, spec.height) * (isRetro ? 0.14 : 0.1),
                bevelMeters: Math.min(bevel * 1.25, doorT * 0.28),
                lod,
                style,
                yBottomMeters: 0,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
            localCx,
            spec.yBottom + spec.height * 0.5,
            0,
          )
        : buildBox(
            spec.width,
            spec.height,
            doorT,
            localCx,
            spec.yBottom,
            doorT * 0.5,
            bevel * 1.25,
            lod,
            style,
          );

    builder.addPart({
      partId: spec.partId,
      parentId: 'shell',
      label: spec.label,
      materialSlot: 'enamel',
      material: doorMat,
      pivot: [pivotX, spec.yBottom + spec.height * 0.5, pivotZ + drawerSlideZ],
      mesh: placeDoorLocalMesh(doorSlab),
    });

    if (isRetro && lod < 2) {
      const doorTrimT = 0.014;
      const doorBezelLocal = translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: Math.max(0.06, spec.width - doorTrimT * 0.7),
          spanMeters: Math.max(0.06, spec.height - doorTrimT * 0.7),
          trimThicknessMeters: doorTrimT,
          trimDepthMeters: doorT * 0.52,
          cornerRadiusMeters: Math.min(spec.width, spec.height) * 0.14,
          orientation: 'xy',
          lod,
          style,
        }),
        localCx,
        spec.yBottom + spec.height * 0.5,
        doorT * 0.54,
      );
      builder.addPart({
        partId: `${spec.partId}-chrome-bezel`,
        parentId: spec.partId,
        label: `${spec.label} Chrome Trim`,
        materialSlot: 'metal',
        material: metalMat,
        mesh: placeDoorLocalMesh(doorBezelLocal),
      });

      if (
        spec.partId === 'fridge-door' &&
        !spec.includeDispenser &&
        spec.width >= 0.34 &&
        spec.height >= 0.48
      ) {
        const portholeR = clamp(Math.min(spec.width * 0.27, spec.height * 0.15), 0.065, 0.145);
        const portholeY = spec.yBottom + spec.height * 0.62;
        const screenDisc = translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: portholeR * 0.88 },
                { y: 0.008, radius: portholeR * 0.88 },
              ],
              radialSegments: lod === 0 ? 20 : 12,
              capBottom: false,
              capTop: true,
            }),
            Math.PI * 0.5,
            0,
            0,
          ),
          localCx,
          portholeY,
          doorT - 0.001,
        );
        const bezelRing = translateMesh(
          rotateMeshEulerXYZ(
            buildTubularRingMesh({
              yCenterMeters: 0,
              majorRadiusMeters: portholeR * 0.94,
              tubeRadiusMeters: Math.max(0.011, portholeR * 0.13),
              radialSegments: lod === 0 ? 20 : 12,
              tubeSegments: lod === 0 ? 8 : 6,
            }),
            Math.PI * 0.5,
            0,
            0,
          ),
          localCx,
          portholeY,
          doorT + 0.004,
        );
        builder.addPart({
          partId: `${spec.partId}-porthole-screen`,
          parentId: spec.partId,
          label: `${spec.label} Cosmic Porthole`,
          materialSlot: 'display',
          material: createRetroFuturistMaterial('cosmos-screen'),
          mesh: placeDoorLocalMesh(screenDisc),
        });
        builder.addPart({
          partId: `${spec.partId}-porthole-bezel`,
          parentId: spec.partId,
          label: `${spec.label} Porthole Chrome Ring`,
          materialSlot: 'metal',
          material: metalMat,
          mesh: placeDoorLocalMesh(bezelRing),
        });
      }
    }

    if (
      isSteampunk &&
      lod < 2 &&
      isComponentInstanceEnabled(recipe, 'pressure-gauge', true) &&
      spec.partId === 'fridge-door' &&
      !spec.includeDispenser &&
      spec.width >= 0.34 &&
      spec.height >= 0.45
    ) {
      const defaultGaugeR = clamp(Math.min(spec.width * 0.22, spec.height * 0.13), 0.055, 0.115);
      const gaugeR = clamp(
        readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', defaultGaugeR),
        0.025,
        0.135,
      );
      const gaugeY = spec.yBottom + spec.height * 0.64;
      const gauge = buildAnalogDialComponent({
        radiusMeters: gaugeR,
        depthMeters: Math.max(0.022, gaugeR * 0.42),
        includeStem: true,
        lod: lod === 0 ? 1 : lod,
        style,
      });
      builder.addPart({
        partId: `${spec.partId}-steampunk-gauge-housing`,
        parentId: spec.partId,
        label: `${spec.label} Brass Boiler Gauge Housing`,
        materialSlot: 'metal',
        material: metalMat,
        mesh: placeDoorLocalMesh(translateMesh(gauge.housingMesh, localCx, gaugeY, doorT - 0.002)),
      });
      builder.addPart({
        partId: `${spec.partId}-steampunk-gauge-dial`,
        parentId: spec.partId,
        label: `${spec.label} Boiler Pressure Dial`,
        materialSlot: 'display',
        material: createSteampunkMaterial('gauge-dial'),
        mesh: placeDoorLocalMesh(translateMesh(gauge.dialMesh, localCx, gaugeY, doorT - 0.002)),
      });
    }

    // Magnetic rubber perimeter gasket frame seated on back of door (+ French door center flipper mullion)
    const gBorder = 0.018;
    const gInset = 0.012;
    const gw = Math.max(0.06, spec.width - gInset * 2);
    const gh = Math.max(0.06, spec.height - gInset * 2);
    const gasketParts: MeshData[] = [
      buildBox(gw, gBorder, sealT, localCx, spec.yBottom + gInset, -sealT * 0.5, 0, lod, style),
      buildBox(gw, gBorder, sealT, localCx, spec.yBottom + spec.height - gInset - gBorder, -sealT * 0.5, 0, lod, style),
      buildBox(gBorder, gh - gBorder * 2, sealT, localCx - gw * 0.5 + gBorder * 0.5, spec.yBottom + gInset + gBorder, -sealT * 0.5, 0, lod, style),
      buildBox(gBorder, gh - gBorder * 2, sealT, localCx + gw * 0.5 - gBorder * 0.5, spec.yBottom + gInset + gBorder, -sealT * 0.5, 0, lod, style),
    ];
    if (spec.isFrenchLeft && lod < 2) {
      gasketParts.push(
        buildBox(0.018, spec.height - 0.02, sealT + 0.012, spec.width - 0.004, spec.yBottom + 0.01, -sealT * 0.4, 0.002, lod, style),
      );
    }
    builder.addPart({
      partId: `${spec.partId}-seal`,
      parentId: spec.partId,
      label: `${spec.label} Gasket`,
      materialSlot: 'seal',
      material: sealMat,
      mesh: placeDoorLocalMesh(mergeMeshes(gasketParts)),
    });

    // Pull-out freezer bin walls (drawer layout) OR interior door bottle bins (swing door layout)
    if (isDrawer && lod < 2) {
      const binW = Math.max(0.16, innerW - linerT * 2 - 0.024);
      const binD = Math.min(0.28, innerDepth * 0.48);
      const binH = Math.max(0.08, spec.height * 0.56);
      const binBottomY = spec.yBottom + 0.018;
      const binCz = -sealT - binD * 0.5 - 0.006;
      const binParts: MeshData[] = [
        buildBox(binW, 0.01, binD, 0, binBottomY, binCz, 0, lod, style),
        buildBox(0.01, binH, binD, -binW * 0.5 + 0.005, binBottomY, binCz, 0, lod, style),
        buildBox(0.01, binH, binD, binW * 0.5 - 0.005, binBottomY, binCz, 0, lod, style),
        buildBox(binW - 0.02, binH, 0.01, 0, binBottomY, binCz - binD * 0.5 + 0.005, 0, lod, style),
      ];
      builder.addPart({
        partId: `${spec.partId}-drawer-bin`,
        parentId: spec.partId,
        label: 'Freezer Pull-Out Basket',
        materialSlot: 'interior',
        material: interiorMat,
        mesh: placeDoorLocalMesh(mergeMeshes(binParts)),
      });
    } else if (!isDrawer && spec.includeDoorBins && lod < 2) {
      const binW = Math.max(0.08, spec.width - 0.11);
      const binD = doorBinDepth;
      const binCount = spec.height >= 0.85 ? 3 : spec.height >= 0.45 ? 2 : 1;
      const binZ = -sealT - binD * 0.5 - 0.006;
      const binMeshes: MeshData[] = [];
      for (let b = 0; b < binCount; b += 1) {
        const by = spec.yBottom + 0.1 + ((spec.height - 0.22) * (b + 0.5)) / binCount;
        const guardH = 0.044;
        binMeshes.push(
          buildBox(binW, 0.009, binD, localCx, by, binZ, 0.001, lod, style),
          buildBox(binW, guardH, 0.008, localCx, by + 0.009, binZ - binD * 0.5 + 0.004, 0.001, lod, style),
          buildBox(0.008, guardH, binD, localCx - binW * 0.5 + 0.004, by + 0.009, binZ, 0, lod, style),
          buildBox(0.008, guardH, binD, localCx + binW * 0.5 - 0.004, by + 0.009, binZ, 0, lod, style),
        );
      }
      builder.addPart({
        partId: `${spec.partId}-door-bins`,
        parentId: spec.partId,
        label: `${spec.label} Bottle Bins`,
        materialSlot: 'interior',
        material: interiorMat,
        mesh: placeDoorLocalMesh(mergeMeshes(binMeshes)),
      });
    }

    // Door handles transformed rigidly with parent door
    const handleParts: MeshData[] = [];
    if (isDrawer) {
      const drawerBarW = clamp(spec.width * 0.62, 0.18, spec.width - 0.1);
      const drawerBarY = spec.yBottom + spec.height - Math.min(0.055, spec.height * 0.24);
      if (p.handleStyle === 'bar') {
        if (isRetroRounded && lod < 2) {
          const dArcPath = buildFilletedPolyline({
            points: [
              [-drawerBarW * 0.5, drawerBarY, doorT - 0.002],
              [-drawerBarW * 0.5, drawerBarY, doorT + 0.046],
              [drawerBarW * 0.5, drawerBarY, doorT + 0.046],
              [drawerBarW * 0.5, drawerBarY, doorT - 0.002],
            ],
            bendRadiusMeters: 0.015,
            segmentsPerBend: lod === 0 ? 4 : 2,
          });
          handleParts.push(
            buildSweepTubeMesh({
              path: dArcPath,
              radiusXMeters: 0.01,
              crossSection: 'round',
              capEnds: true,
              lod,
              style,
            }),
          );
        } else {
          handleParts.push(
            buildBox(drawerBarW, 0.018, 0.018, 0, drawerBarY - 0.009, doorT + 0.032, 0.003, lod, style),
          );
          if (lod === 0) {
            handleParts.push(
              buildBox(0.016, 0.014, 0.028, -drawerBarW * 0.5 + 0.028, drawerBarY - 0.007, doorT + 0.014, 0.001, lod, style),
              buildBox(0.016, 0.014, 0.028, drawerBarW * 0.5 - 0.028, drawerBarY - 0.007, doorT + 0.014, 0.001, lod, style),
            );
          }
        }
      } else if (p.handleStyle === 'recessed') {
        handleParts.push(
          buildBox(drawerBarW * 0.72, 0.028, 0.008, 0, drawerBarY - 0.014, doorT + 0.003, 0.002, lod, style),
        );
      } else {
        handleParts.push(
          buildBox(spec.width - 0.02, 0.018, 0.01, 0, spec.yBottom + spec.height - 0.022, doorT + 0.004, 0.002, lod, style),
        );
      }
    } else {
      const handleEdgeInset = Math.min(0.048, spec.width * 0.14);
      const localHandleX = spec.hingeOnRight
        ? -spec.width + handleEdgeInset
        : spec.width - handleEdgeInset;
      const handleLen = clamp(spec.height * 0.34, 0.16, 0.58);
      const isUpperFreezer = spec.partId === 'freezer-door' && p.layout === 'duplex';
      const handleBaseY = isUpperFreezer
        ? spec.yBottom + 0.04
        : clamp(spec.yBottom + spec.height * 0.55 - handleLen * 0.5, spec.yBottom + 0.06, spec.yBottom + spec.height - handleLen - 0.05);

      if (p.handleStyle === 'bar') {
        if (isRetroRounded && lod < 2) {
          const arcPath = buildFilletedPolyline({
            points: [
              [localHandleX, handleBaseY, doorT - 0.002],
              [localHandleX, handleBaseY, doorT + 0.048],
              [localHandleX, handleBaseY + handleLen, doorT + 0.048],
              [localHandleX, handleBaseY + handleLen, doorT - 0.002],
            ],
            bendRadiusMeters: 0.016,
            segmentsPerBend: lod === 0 ? 4 : 2,
          });
          handleParts.push(
            buildSweepTubeMesh({
              path: arcPath,
              radiusXMeters: 0.011,
              crossSection: 'round',
              capEnds: true,
              lod,
              style,
            }),
          );
        } else {
          const barThick = 0.018;
          handleParts.push(
            buildBox(barThick, handleLen, barThick, localHandleX, handleBaseY, doorT + 0.032, 0.003, lod, style),
          );
          if (lod === 0) {
            handleParts.push(
              buildBox(0.014, 0.016, 0.028, localHandleX, handleBaseY + 0.025, doorT + 0.014, 0.001, lod, style),
              buildBox(0.014, 0.016, 0.028, localHandleX, handleBaseY + handleLen - 0.041, doorT + 0.014, 0.001, lod, style),
            );
          }
        }
      } else if (p.handleStyle === 'recessed') {
        handleParts.push(
          buildBox(0.032, handleLen * 0.72, 0.008, localHandleX, handleBaseY + handleLen * 0.14, doorT + 0.003, 0.002, lod, style),
        );
      } else {
        // Integrated sleek edge trim strip along opening edge
        const lipX = spec.hingeOnRight ? -spec.width + 0.014 : spec.width - 0.014;
        handleParts.push(
          buildBox(0.018, spec.height - 0.02, 0.01, lipX, spec.yBottom + 0.01, doorT + 0.004, 0.002, lod, style),
        );
      }
    }

    // Heritage chrome script plate on retro-rounded neutral fridge door
    if (!isRetro && p.cornerStyle === 'retro-rounded' && spec.partId === 'fridge-door' && lod === 0 && !spec.includeDispenser) {
      handleParts.push(
        buildBox(Math.min(0.11, spec.width * 0.25), 0.014, 0.005, localCx, spec.yBottom + spec.height * 0.82, doorT + 0.002, 0.002, lod, style),
      );
    }

    builder.addPart({
      partId: spec.handleId,
      parentId: spec.partId,
      label: `${spec.label} Handle`,
      materialSlot: 'metal',
      material: metalMat,
      mesh: placeDoorLocalMesh(mergeMeshes(handleParts)),
    });

    if (lod === 0 && !isDrawer) {
      const hingeOffsetX = spec.hingeOnRight ? -0.014 : 0.014;
      const hingeMeshes: MeshData[] = [
        buildBox(0.022, 0.026, 0.018, hingeOffsetX, spec.yBottom + 0.015, 0, 0.001, lod, style),
        buildBox(0.022, 0.026, 0.018, hingeOffsetX, spec.yBottom + spec.height - 0.041, 0, 0.001, lod, style),
      ];
      builder.addPart({
        partId: `${spec.partId}-hinges`,
        parentId: spec.partId,
        label: `${spec.label} Hinges`,
        materialSlot: 'metal',
        material: metalMat,
        mesh: placeDoorLocalMesh(mergeMeshes(hingeMeshes)),
      });
    }

    // Optional front water/ice dispenser alcove on side-by-side freezer leaf or french-door upper left leaf
    if (spec.includeDispenser) {
      const dispW = Math.min(0.24, spec.width * 0.62);
      const dispH = Math.min(0.32, Math.max(0.22, spec.height * 0.22));
      const dispBottomY = clamp(p.heightMeters * 0.56, spec.yBottom + 0.16, spec.yBottom + spec.height - dispH - 0.1);
      const dispParts: MeshData[] = [
        // Outer dark dispenser bezel frame + recessed cavity backing
        buildBox(dispW, dispH, 0.016, localCx, dispBottomY, doorT + 0.006, 0.003, lod, style),
        // Bottom drip tray ledge
        buildBox(dispW * 0.9, 0.016, 0.036, localCx, dispBottomY + 0.01, doorT + 0.016, 0.002, lod, style),
        // Upper dispenser spout hood
        buildBox(dispW * 0.92, 0.048, 0.026, localCx, dispBottomY + dispH - 0.048, doorT + 0.012, 0.002, lod, style),
      ];
      builder.addPart({
        partId: 'dispenser-alcove',
        parentId: spec.partId,
        label: 'Water & Ice Dispenser',
        materialSlot: 'seal',
        material: sealMat,
        mesh: placeDoorLocalMesh(mergeMeshes(dispParts)),
      });

      // Subtle glowing digital control strip above dispenser
      const panelMesh = placeDoorLocalMesh(
        buildBox(dispW * 0.8, 0.036, 0.008, localCx, dispBottomY + dispH + 0.012, doorT + 0.006, 0.001, lod, style),
      );
      builder.addPart({
        partId: 'dispenser-display',
        parentId: spec.partId,
        label: 'Dispenser LED Display',
        materialSlot: 'glass',
        material: dispenserPanelMat,
        mesh: panelMesh,
      });
    }
  }

  // Rear ventilation clearance connector + floor contacts
  builder.addConnector({
    id: 'wall-back',
    type: 'surface',
    position: [0, p.heightMeters * 0.5, -halfD - 0.05],
    rotation: [0, Math.PI, 0],
    normal: [0, 0, -1],
    compatibleTags: ['appliance-clearance', 'wall-flush'],
  });

  builder.addGroundContact([-halfW + footInsetX, 0, bodyRearZ + footInsetZ]);
  builder.addGroundContact([halfW - footInsetX, 0, bodyRearZ + footInsetZ]);
  builder.addGroundContact([-halfW + footInsetX, 0, bodyFrontZ - footInsetZ]);
  builder.addGroundContact([halfW - footInsetX, 0, bodyFrontZ - footInsetZ]);

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
