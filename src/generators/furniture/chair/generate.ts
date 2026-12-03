import {
  degreesToRadians,
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import {
  CHAIR_DEFAULT_PARAMETERS,
  CHAIR_GENERATOR_ID,
  CHAIR_GENERATOR_VERSION,
  type ChairParameters,
} from '../../../model/families/furniture/chair';
import {
  buildGearComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildCushionLoftMesh } from '../../shared/loft';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  readDesignParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildHollowContourSkirtMesh,
} from '../../shared/panel';
import { harmonizeRetroFuturistMaterial } from '../../shared/retro-futurist';
import { harmonizeSteampunkMaterial } from '../../shared/steampunk';
import {
  buildChairArmrestsAssembly,
  buildChairBackrestAssembly,
} from './back-and-arms';
import { buildChairBaseAssembly } from './bases';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

export function generateChairAsset(
  recipe: AssetRecipe<ChairParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<ChairParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;

  // Deterministic isolated sub-seeds: upholstery & material tweaks never perturb structural topology.
  const seatSeed = deriveSubSeedInt(recipe.seed, CHAIR_GENERATOR_ID, CHAIR_GENERATOR_VERSION, 'seat-material');
  const frameSeed = deriveSubSeedInt(recipe.seed, CHAIR_GENERATOR_ID, CHAIR_GENERATOR_VERSION, 'frame-material');
  const upholsterySeed = deriveSubSeedInt(recipe.seed, CHAIR_GENERATOR_ID, CHAIR_GENERATOR_VERSION, 'upholstery-detail');
  const hardwareSeed = deriveSubSeedInt(recipe.seed, CHAIR_GENERATOR_ID, CHAIR_GENERATOR_VERSION, 'hardware-material');

  const isMetalSeat = params.seatMaterial.startsWith('metal-');
  const isMetalFrame =
    params.frameMaterial.startsWith('metal-') || params.frameMaterial === 'fantasy-ornate';

  const rawSeatMaterial: PartMaterialSpec = {
    preset: params.seatMaterial,
    baseColor: params.seatColor,
    roughness:
      params.seatMaterial === 'fabric-woven'
        ? 0.88
        : params.seatMaterial === 'leather-grain'
          ? 0.56
          : params.roughness,
    metalness:
      params.seatMaterial === 'metal-chrome'
        ? 0.95
        : isMetalSeat
          ? Math.max(0.38, params.frameMetalness)
          : 0,
    textureScale:
      params.seatMaterial === 'fabric-woven'
        ? params.textureScale * 2.2
        : params.textureScale,
    wear: params.wearRatio,
    rust: params.seatMaterial === 'metal-iron' && params.wearRatio > 0.45 ? params.wearRatio * 0.2 : 0,
    colorVariation: params.colorVariation,
    finish: params.seatMaterial === 'fabric-woven' ? 'matte' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: seatSeed,
  };

  const rawFrameMaterial: PartMaterialSpec = {
    preset: params.frameMaterial,
    baseColor: params.frameColor,
    roughness: params.roughness,
    metalness:
      params.frameMaterial === 'metal-chrome'
        ? 0.95
        : isMetalFrame
          ? Math.max(0.38, params.frameMetalness)
          : 0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.frameMaterial === 'metal-iron' && params.wearRatio > 0.45 ? params.wearRatio * 0.25 : 0,
    colorVariation: params.colorVariation * 0.7,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: frameSeed,
  };

  const rawUpholsteryMaterial: PartMaterialSpec = {
    preset: params.upholstery === 'leather' ? 'leather-grain' : 'fabric-woven',
    baseColor: params.upholsteryColor,
    roughness: params.upholstery === 'leather' ? 0.58 : 0.88,
    metalness: 0,
    textureScale: params.textureScale * (params.upholstery === 'fabric' ? 2.2 : 1.4),
    wear: params.wearRatio * 0.65,
    rust: 0,
    colorVariation: params.colorVariation,
    finish: params.upholstery === 'leather' ? 'satin' : 'matte',
    grainDirection: 'horizontal',
    tintSeed: upholsterySeed,
  };

  const rawHardwareMaterial: PartMaterialSpec = {
    preset: params.hardwareMaterial,
    baseColor: params.hardwareColor,
    roughness:
      params.hardwareMaterial === 'metal-chrome'
        ? 0.14
        : params.hardwareMaterial === 'plastic-molded'
          ? 0.36
          : 0.32,
    metalness: params.hardwareMaterial === 'plastic-molded' ? 0.0 : 0.88,
    textureScale: 1.0,
    wear: params.wearRatio * 0.5,
    rust: 0,
    colorVariation: 0.04,
    finish: params.hardwareMaterial === 'metal-chrome' ? 'gloss' : 'satin',
    grainDirection: 'horizontal',
    tintSeed: hardwareSeed,
  };

  const seatMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawSeatMaterial, {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.seatColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: CHAIR_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'seat'),
    }),
    {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.seatColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: CHAIR_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'seat') : undefined,
    },
  );
  const frameMaterial = harmonizeSteampunkMaterial(
    designStyle,
    isMetalFrame ? 'cast-iron' : 'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawFrameMaterial, {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.frameColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: CHAIR_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'frame'),
    }),
    {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.frameColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: CHAIR_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'frame') : undefined,
    },
  );
  const upholsteryMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-leather',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-fabric', rawUpholsteryMaterial, {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio * 0.65,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'upholstery'),
    }),
    {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.upholsteryColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio * 0.65,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'upholstery') : undefined,
    },
  );
  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardwareMaterial, {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'hardware'),
    }),
    {
      defaultBaseColor: CHAIR_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: CHAIR_DEFAULT_PARAMETERS.wearRatio * 0.5,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride:
        designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'hardware') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const isBeachSlingSeat = params.baseStyle === 'beach-folding';
  const hasUpholstery = params.upholstery !== 'none';
  const cushionFrac = hasUpholstery && !isBeachSlingSeat ? 0.56 : 0;
  const seatPanThick = hasUpholstery && !isBeachSlingSeat
    ? Math.max(0.016, params.seatThicknessMeters * (1 - cushionFrac))
    : isBeachSlingSeat
      ? Math.min(0.014, params.seatThicknessMeters)
      : params.seatThicknessMeters;
  const cushionThick = hasUpholstery && !isBeachSlingSeat
    ? Math.max(0.014, params.seatThicknessMeters - seatPanThick)
    : 0;
  const cushionCrown = hasUpholstery && !isBeachSlingSeat ? Math.min(0.016, cushionThick * 0.42) : 0;

  const seatBottomY = params.seatHeightMeters - params.seatThicknessMeters;
  const seatPanTopY = seatBottomY + seatPanThick;
  const seatTopY = params.seatHeightMeters + cushionCrown;
  const streamlineProfile = readDesignParamString(recipe, 'streamlineProfile', 'soft-capsule');
  const streamlineRadiusBoost =
    designStyle === 'atompunk'
      ? streamlineProfile === 'teardrop'
        ? 1.45
        : streamlineProfile === 'flattened-oval'
          ? 1.85
          : 1.15
      : 1.0;
  const seatCornerRadius = Math.min(
    params.seatWidthMeters * 0.28,
    params.seatDepthMeters * 0.28,
    (params.baseStyle === 'monoblock-plastic' ? 0.055 : 0.042) * streamlineRadiusBoost,
  );
  const seatBevel = Math.min(0.008, seatPanThick * 0.32);

  // 1. Structural seat panel (or coastal 5-stripe woven sling seat on beach-folding chairs)
  if (isBeachSlingSeat && hasUpholstery) {
    const slingW = params.seatWidthMeters * 0.96;
    const slingD = params.seatDepthMeters * 0.94;
    const stripeCount = 5;
    const stripeW = slingW / stripeCount;
    const contrastStripes: MeshData[] = [];
    const primaryStripes: MeshData[] = [];
    const slingY = seatBottomY + params.seatThicknessMeters * 0.32;
    for (let i = 0; i < stripeCount; i += 1) {
      const cx = -slingW * 0.5 + (i + 0.5) * stripeW;
      const strip = buildExtrudedPanelMesh({
        widthMeters: stripeW + 0.001,
        depthMeters: slingD,
        thicknessMeters: 0.01,
        shape: 'rectangle',
        bevelMeters: 0.001,
        lod,
        style,
        yBottomMeters: slingY,
      });
      const placed = translateMesh(strip, cx, 0, 0);
      if (i % 2 === 0) {
        primaryStripes.push(placed);
      } else {
        contrastStripes.push(placed);
      }
    }

    builder.addPart({
      partId: 'seat',
      parentId: null,
      label: 'Beach Canvas Sling Seat',
      materialSlot: 'seat',
      material: seatMaterial,
      mesh: mergeMeshes(contrastStripes),
      pivot: [0, seatBottomY, 0],
    });
    builder.addPart({
      partId: 'seat-cushion',
      parentId: 'seat',
      label: 'Beach Canvas Primary Stripes',
      materialSlot: 'upholstery',
      material: upholsteryMaterial,
      mesh: mergeMeshes(primaryStripes),
    });
  } else {
    const seatMesh = buildExtrudedPanelMesh({
      widthMeters: params.seatWidthMeters,
      depthMeters: params.seatDepthMeters,
      thicknessMeters: seatPanThick,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: seatCornerRadius,
      bevelMeters: seatBevel,
      lod,
      style,
      yBottomMeters: seatBottomY,
    });

    builder.addPart({
      partId: 'seat',
      parentId: null,
      label: 'Chair Seat Panel',
      materialSlot: params.backStyle === 'gaming-bucket' && hasUpholstery ? 'frame' : 'seat',
      material: params.backStyle === 'gaming-bucket' && hasUpholstery ? frameMaterial : seatMaterial,
      mesh: seatMesh,
      pivot: [0, seatBottomY, 0],
    });
  }

  // Space-Age brushed-chrome continuous rim bezel hugging the seat shell (active component: seat-perimeter-trim)
  const trimEnabled = isComponentInstanceEnabled(
    recipe,
    'seat-perimeter-trim',
    designStyle === 'atompunk',
  );
  if (designStyle === 'atompunk' && trimEnabled && !isBeachSlingSeat && lod < 2) {
    const trimWidth = readComponentParamNumber(recipe, 'seat-perimeter-trim', 'widthMeters', 0.012);
    const trimDepthParam = readComponentParamNumber(recipe, 'seat-perimeter-trim', 'depthMeters', 0.008);
    const trimProfileRaw = readComponentParamString(recipe, 'seat-perimeter-trim', 'profile', 'rounded');
    const trimProfile =
      trimProfileRaw === 'flat' || trimProfileRaw === 'beveled' ? trimProfileRaw : 'rounded';
    const rimDepth = Math.max(trimDepthParam, seatPanThick * 0.65);
    const rimBezel = buildPerimeterTrimComponent({
      widthMeters: params.seatWidthMeters + 0.002,
      spanMeters: params.seatDepthMeters + 0.002,
      trimThicknessMeters: Math.max(0.004, trimWidth * 0.55),
      trimDepthMeters: rimDepth,
      cornerRadiusMeters: seatCornerRadius,
      orientation: 'xz',
      profile: trimProfile,
      lod,
      style,
    });
    builder.addPart({
      partId: 'seat-chrome-rim',
      parentId: 'seat',
      label: 'Space-Age Chrome Seat Bezel',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: translateMesh(rimBezel, 0, seatBottomY + (seatPanThick - rimDepth) * 0.5, 0),
    });
  }

  // Victorian Steampunk brass seat rim + paired interlocking side clockwork gears (active component: side-gears)
  const sideGearsEnabled = isComponentInstanceEnabled(
    recipe,
    'side-gears',
    designStyle === 'steampunk',
  );
  const mechanismTheme = readDesignParamString(recipe, 'mechanismTheme', 'steam');
  if (designStyle === 'steampunk' && !isBeachSlingSeat && lod < 2) {
    const brassParts: MeshData[] = [];
    const bandH = Math.max(0.01, seatPanThick * (mechanismTheme === 'workshop' ? 0.85 : 0.7));
    brassParts.push(
      buildHollowContourSkirtMesh({
        widthMeters: params.seatWidthMeters + 0.004,
        depthMeters: params.seatDepthMeters + 0.004,
        heightMeters: bandH,
        wallThicknessMeters: 0.004,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: seatCornerRadius,
        lod,
        style,
        yBottomMeters: seatBottomY + (seatPanThick - bandH) * 0.5,
      }),
    );

    if (sideGearsEnabled) {
      const requestedR = readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.065);
      const requestedTeeth = Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 14));
      const requestedThick = readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.016);
      const themeScale = mechanismTheme === 'salon' ? 0.8 : mechanismTheme === 'workshop' ? 1.12 : 1.0;
      const largeR = Math.min(
        params.hasArms ? 0.08 : 0.095,
        Math.max(0.025, requestedR * themeScale),
      );
      const smallR = largeR * 0.62;
      const gearThick = Math.max(0.006, Math.min(0.036, requestedThick));
      const flankX = params.seatWidthMeters * 0.5 + gearThick * 0.48;
      const mainGear = buildGearComponent({
        outerRadiusMeters: largeR,
        thicknessMeters: gearThick,
        teethCount: requestedTeeth,
        orientation: 'yz',
        lod,
        style,
      });
      const mateGear = buildGearComponent({
        outerRadiusMeters: smallR,
        thicknessMeters: gearThick * 0.9,
        teethCount: Math.max(8, Math.round(requestedTeeth * 0.72)),
        orientation: 'yz',
        lod,
        style,
      });
      const centerY = Math.max(largeR + 0.03, seatBottomY + seatPanThick * 0.35);
      const pairDist = (largeR + smallR) * 0.88;
      const zShift = params.hasArms ? -params.seatDepthMeters * 0.11 : 0;
      for (const sx of [-1, 1] as const) {
        brassParts.push(
          translateMesh(mainGear, sx * flankX, centerY, zShift + pairDist * 0.24),
          translateMesh(mateGear, sx * (flankX + 0.002), centerY + largeR * 0.32, zShift - pairDist * 0.68),
        );
      }
    }

    builder.addPart({
      partId: 'seat-steampunk-clockwork',
      parentId: 'seat',
      label: sideGearsEnabled
        ? 'Victorian Brass Seat Rim & Interlocking Side Gears'
        : 'Victorian Brass Seat Rim',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(brassParts),
    });
  }

  // Stamped sheet-metal under-lip on folding metal bar chairs
  if (params.baseStyle === 'folding-x' && isMetalSeat && lod < 2) {
    const lipH = 0.016;
    const lipMesh = buildHollowContourSkirtMesh({
      widthMeters: params.seatWidthMeters - 0.004,
      depthMeters: params.seatDepthMeters - 0.004,
      heightMeters: lipH,
      wallThicknessMeters: 0.008,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: Math.max(0.016, seatCornerRadius - 0.002),
      lod,
      style,
      yBottomMeters: seatBottomY - lipH + 0.002,
    });
    builder.addPart({
      partId: 'seat-stamped-lip',
      parentId: 'seat',
      label: 'Stamped Metal Seat Lip',
      materialSlot: 'seat',
      material: seatMaterial,
      mesh: lipMesh,
    });
  }

  // 2. Upholstered lofted seat cushion (fabric / leather) + racing side bolsters for gaming-bucket
  if (hasUpholstery && !isBeachSlingSeat) {
    const isGamingBucket = params.backStyle === 'gaming-bucket';
    const cushionW = params.seatWidthMeters * (isGamingBucket ? 0.78 : 0.985);
    const cushionD = params.seatDepthMeters * 0.985;
    const cushionMesh = buildCushionLoftMesh({
      widthMeters: cushionW,
      depthMeters: cushionD,
      thicknessMeters: cushionThick,
      cornerRadiusMeters: Math.max(0.024, seatCornerRadius * 0.95),
      crownHeightMeters: cushionCrown,
      yBottomMeters: seatPanTopY - 0.002,
      lod,
      style,
    });
    builder.addPart({
      partId: 'seat-cushion',
      parentId: 'seat',
      label: params.upholstery === 'leather' ? 'Leather Seat Cushion' : 'Fabric Seat Cushion',
      materialSlot: 'upholstery',
      material: upholsteryMaterial,
      mesh: cushionMesh,
    });

    // Sculpted angled racing thigh side bolsters on gaming-bucket chairs
    if (isGamingBucket) {
      const bolsterW = Math.max(0.072, params.seatWidthMeters * 0.165);
      const bolsterD = params.seatDepthMeters * 0.95;
      const bolsterMeshes: MeshData[] = [];
      for (const sx of [-1, 1] as const) {
        const rawBolster = buildCushionLoftMesh({
          widthMeters: bolsterW,
          depthMeters: bolsterD,
          thicknessMeters: cushionThick * 1.38,
          cornerRadiusMeters: Math.min(0.032, bolsterW * 0.42),
          crownHeightMeters: 0.016,
          yBottomMeters: 0,
          lod,
          style,
        });
        // Tilt outer racing bolster inward toward thigh (+Z roll on left, -Z roll on right)
        const tilted = rotateMeshEulerXYZ(rawBolster, 0, 0, sx * degreesToRadians(18));
        bolsterMeshes.push(
          translateMesh(
            tilted,
            sx * (params.seatWidthMeters * 0.425),
            seatPanTopY + 0.002,
            0,
          ),
        );
      }
      builder.addPart({
        partId: 'seat-racing-bolsters',
        parentId: 'seat',
        label: 'Racing Bucket Seat Bolsters',
        materialSlot: 'seat',
        material: seatMaterial,
        mesh: mergeMeshes(bolsterMeshes),
      });
    }

    // Subtle perimeter piping / seam welt on LOD0 when hardware/details enabled (removed in LOD1/LOD2 per spec)
    if (params.hasHardware && lod === 0 && !isGamingBucket) {
      const weltMesh = buildHollowContourSkirtMesh({
        widthMeters: cushionW + 0.002,
        depthMeters: cushionD + 0.002,
        heightMeters: 0.006,
        wallThicknessMeters: 0.005,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: Math.max(0.024, seatCornerRadius * 0.95),
        lod,
        style,
        yBottomMeters: seatPanTopY + cushionThick * 0.45,
      });
      builder.addPart({
        partId: 'hardware-seat-piping',
        parentId: 'seat-cushion',
        label: 'Cushion Perimeter Piping',
        materialSlot: 'upholstery',
        material: upholsteryMaterial,
        mesh: weltMesh,
      });
    }
  }

  // 3. Structural Base (four-legs, sled, pedestal, monoblock-plastic, folding-x, rocking, beach-folding)
  const useAtompunkPedestal = isComponentInstanceEnabled(
    recipe,
    'pedestal',
    designStyle === 'atompunk',
  );
  const pedestalFlareRatio = readComponentParamNumber(recipe, 'pedestal', 'flareRatio', 0.85);
  buildChairBaseAssembly(builder, {
    params,
    seatBottomY,
    seatCornerRadius,
    lod,
    style,
    designStyle,
    useAtompunkPedestal,
    pedestalFlareRatio,
    frameMaterial,
    seatMaterial,
    hardwareMaterial,
  });

  // 4. Tilted Backrest & Optional Armrests
  const backAttachInset = Math.min(0.032, params.seatDepthMeters * 0.075);
  const backPivotY = seatBottomY + seatPanThick * 0.65;
  const backPivotZ = -params.seatDepthMeters * 0.5 + backAttachInset;

  const upperCtx = {
    params,
    seatBottomY,
    seatTopY,
    backPivotY,
    backPivotZ,
    lod,
    style,
    designStyle,
    frameMaterial,
    seatMaterial,
    upholsteryMaterial,
    hardwareMaterial,
  };

  buildChairBackrestAssembly(builder, upperCtx);
  buildChairArmrestsAssembly(builder, upperCtx);

  // Internal sockets for modular components
  builder.addInternalSocket({
    id: 'seat-perimeter',
    ownerPartId: 'seat',
    socketType: 'edge',
    position: [0, seatBottomY + seatPanThick * 0.5, 0],
    normal: [0, 1, 0],
    compatibleTags: ['perimeter-trim'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'seat-bottom',
    ownerPartId: 'seat',
    socketType: 'socket',
    position: [0, seatBottomY, 0],
    normal: [0, -1, 0],
    usableRadiusMeters: Math.min(params.seatWidthMeters, params.seatDepthMeters) * 0.35,
    compatibleTags: ['pedestal-support'],
    isRequired: true,
  });
  builder.addInternalSocket({
    id: 'seat-flanks',
    ownerPartId: 'seat',
    socketType: 'surface',
    position: [params.seatWidthMeters * 0.5, seatBottomY + seatPanThick * 0.35, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  // 5. Support surface ('seat') & canonical connectors ('floor-base', 'seat-under', 'back-mount', 'arm-left/right')
  const halfSeatW = params.seatWidthMeters * 0.46;
  const halfSeatD = params.seatDepthMeters * 0.44;
  const seatPolygon: readonly VectorTuple[] = [
    [-halfSeatW, seatTopY, -halfSeatD],
    [halfSeatW, seatTopY, -halfSeatD],
    [halfSeatW, seatTopY, halfSeatD],
    [-halfSeatW, seatTopY, halfSeatD],
  ];

  builder.addSupportSurface({
    id: 'seat',
    polygon: seatPolygon,
    normal: [0, 1, 0],
    elevationMeters: seatTopY,
  });

  builder.addConnector({
    id: 'floor-base',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'ground', 'interior-surface'],
  });

  builder.addConnector({
    id: 'seat-under',
    type: 'socket',
    position: [0, seatBottomY, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['chair-base', 'pedestal-mount'],
    radiusMeters: Math.min(params.seatWidthMeters, params.seatDepthMeters) * 0.35,
  });

  builder.addConnector({
    id: 'back-mount',
    type: 'socket',
    position: [0, backPivotY, backPivotZ],
    rotation: [0, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['chair-back', 'lumbar-mount'],
  });

  const armSocketY = seatTopY + (params.hasArms ? params.armHeightMeters : 0.18);
  const armSocketX = params.seatWidthMeters * 0.5 + 0.025;
  builder.addConnector({
    id: 'arm-left',
    type: 'socket',
    position: [-armSocketX, armSocketY, 0],
    rotation: [0, 0, 0],
    normal: [-1, 0, 0],
    compatibleTags: ['chair-arm', 'arm-mount'],
  });
  builder.addConnector({
    id: 'arm-right',
    type: 'socket',
    position: [armSocketX, armSocketY, 0],
    rotation: [0, 0, 0],
    normal: [1, 0, 0],
    compatibleTags: ['chair-arm', 'arm-mount'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
