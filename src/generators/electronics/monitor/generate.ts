import {
  computeMeshBounds,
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
} from '../../../model/assets/contract';
import {
  computeMonitorDisplayDimensions,
  computeMultiMonitorLayout,
  isCrtMonitorType,
  MONITOR_DEFAULT_PARAMETERS,
  type MonitorOrientation,
  type MonitorParameters,
  type MonitorUnitPlacement,
} from '../../../model/families/electronics/monitor';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildEdisonFilamentTubeMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import {
  buildCrtDisplayHead,
  buildCurvedDisplayHead,
  buildFlatDisplayHead,
  type DisplayHeadGeometry,
} from './screen-geometry';
import { buildMonitorStandGeometry } from './stand-geometry';

function rotateAroundXAnchor(
  mesh: MeshData,
  angleRad: number,
  pivotY: number,
  pivotZ: number,
): MeshData {
  if (Math.abs(angleRad) < 1e-5) {
    return mesh;
  }
  const shifted = translateMesh(mesh, 0, -pivotY, -pivotZ);
  const rotated = rotateMeshEulerXYZ(shifted, angleRad, 0, 0);
  return translateMesh(rotated, 0, pivotY, pivotZ);
}

function buildDisplayHeadForOrientation(
  p: MonitorParameters,
  orientation: MonitorOrientation,
  lod: AssetRecipe<MonitorParameters>['lod'],
  style: AssetRecipe<MonitorParameters>['artisticStyle'],
): DisplayHeadGeometry {
  const dims = computeMonitorDisplayDimensions(p.diagonalInches, p.aspectRatio, orientation);
  if (p.displayType === 'curved') {
    return buildCurvedDisplayHead(p, dims.screenWidthMeters, dims.screenHeightMeters, lod, style);
  }
  if (isCrtMonitorType(p.displayType)) {
    return buildCrtDisplayHead(p, dims.screenWidthMeters, dims.screenHeightMeters, lod, style);
  }
  return buildFlatDisplayHead(p, dims.screenWidthMeters, dims.screenHeightMeters, lod, style);
}

function transformArmHeadMesh(
  raw: MeshData,
  headRearMountZ: number,
  placement: MonitorUnitPlacement,
): MeshData {
  // Tilt cleanly around the monitor's own local VESA hinge (0, 0, headRearMountZ)
  let mesh = raw;
  if (Math.abs(placement.tiltRadians) >= 1e-5) {
    const shifted = translateMesh(mesh, 0, 0, -headRearMountZ);
    const tilted = rotateMeshEulerXYZ(shifted, placement.tiltRadians, 0, 0);
    mesh = translateMesh(tilted, 0, 0, headRearMountZ);
  }
  // Yaw around vertical Y axis in world orientation
  if (Math.abs(placement.yawRadians) >= 1e-5) {
    mesh = rotateMeshEulerXYZ(mesh, 0, placement.yawRadians, 0);
  }
  return translateMesh(mesh, placement.centerX, placement.centerY, placement.centerZ);
}

function resolveScreenBaseColor(p: MonitorParameters): string {
  switch (p.screenState) {
    case 'phosphor-green':
      return '#22e064';
    case 'phosphor-amber':
      return '#f5a028';
    case 'retro-radar':
      return '#2ee098';
    case 'broadcast-bars':
      return '#c4cbd4';
    case 'generic-ui':
      return '#2b4464';
    case 'solid-color':
      return p.screenColor;
    case 'off':
    default:
      return p.screenColor || '#141a22';
  }
}

function resolveScreenEmissive(p: MonitorParameters): number {
  switch (p.screenState) {
    case 'off':
      return 0;
    case 'phosphor-green':
    case 'phosphor-amber':
    case 'retro-radar':
      return 0.78;
    case 'broadcast-bars':
      return 0.56;
    case 'generic-ui':
      return 0.48;
    case 'solid-color':
      return 0.32;
    default:
      return 0;
  }
}

function createMonitorMaterials(
  recipe: AssetRecipe<MonitorParameters>,
): {
  readonly body: PartMaterialSpec;
  readonly bezel: PartMaterialSpec;
  readonly display: PartMaterialSpec;
  readonly stand: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const isCrt = isCrtMonitorType(p.displayType);

  const isMetalBody =
    p.bodyMaterial.startsWith('metal-') || p.bodyMaterial === 'fantasy-ornate';
  const isMetalBezel =
    p.bezelMaterial.startsWith('metal-') || p.bezelMaterial === 'fantasy-ornate';
  const isMetalStand =
    p.standMaterial.startsWith('metal-') || p.standMaterial === 'fantasy-ornate';

  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const useCosmosScreen =
    isRetro && (p.screenState === 'off' || p.screenState === 'generic-ui');
  const useClockworkScreen =
    isSteampunk &&
    (p.screenState === 'off' || p.screenState === 'generic-ui' || p.screenState === 'phosphor-green');

  const bodyRaw: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyRoughness,
    metalness: isMetalBody ? (p.bodyMaterial === 'metal-steel' ? 0.78 : 0.45) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial === 'metal-oxidized' ? Math.min(0.6, p.wearRatio * 0.85) : p.wearRatio * 0.12,
    colorVariation: 0.04,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.body'),
  };
  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', bodyRaw, {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: MONITOR_DEFAULT_PARAMETERS.bodyRoughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: MONITOR_DEFAULT_PARAMETERS.bodyRoughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const bezelRaw: PartMaterialSpec = {
    preset: p.bezelMaterial,
    baseColor: p.bezelColor,
    roughness: Math.min(0.88, p.bodyRoughness + 0.04),
    metalness: isMetalBezel ? 0.52 : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.7,
    rust: 0,
    colorVariation: 0.02,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.bezel'),
  };
  const bezel = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', bezelRaw, {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.bezelColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'bezel'),
    }),
    {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.bezelColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio * 0.7,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'bezel') : undefined,
    },
  );

  const display: PartMaterialSpec = useCosmosScreen
    ? createRetroFuturistMaterial('cosmos-screen', {
        tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.display'),
      })
    : useClockworkScreen
      ? createSteampunkMaterial('clockwork-screen', {
          tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.display'),
        })
      : {
          preset: 'display-glass',
          baseColor: resolveScreenBaseColor(p),
          roughness: isCrt ? 0.1 : 0.2,
          metalness: 0.04,
          textureScale: 1.0,
          wear: 0,
          rust: 0,
          colorVariation: 0,
          finish: 'gloss',
          grainDirection: 'horizontal',
          tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.display'),
          screenPattern: p.screenState,
          emissiveIntensity: resolveScreenEmissive(p),
        };

  const standRaw: PartMaterialSpec = {
    preset: p.standMaterial,
    baseColor: p.standColor,
    roughness: Math.max(0.14, p.bodyRoughness - (isMetalStand ? 0.14 : 0)),
    metalness: isMetalStand ? p.standMetalness : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.55,
    rust: p.standMaterial === 'metal-oxidized' ? p.wearRatio * 0.45 : 0,
    colorVariation: 0.02,
    finish: isMetalStand && p.standMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'vertical',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.stand'),
  };
  const stand = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', standRaw, {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.standColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio * 0.55,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'stand'),
    }),
    {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.standColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio * 0.55,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'stand') : undefined,
    },
  );

  const accentRaw: PartMaterialSpec = {
    preset: p.standMaterial === 'plastic-molded' ? 'metal-iron' : p.standMaterial,
    baseColor: p.displayType === 'broadcast-pvm' ? '#c8d0d8' : p.standColor,
    roughness: 0.28,
    metalness: p.displayType === 'crt' ? 0.15 : 0.82,
    textureScale: 1.0,
    wear: p.wearRatio * 0.4,
    rust: 0,
    colorVariation: 0,
    finish: 'satin',
    grainDirection: 'horizontal',
    tintSeed: deriveSubSeedInt(recipe.seed, recipe.generatorId, recipe.generatorVersion, 'monitor.mat.accent'),
  };
  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', accentRaw, {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.standColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio * 0.4,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'stand'),
    }),
    {
      defaultBaseColor: MONITOR_DEFAULT_PARAMETERS.standColor,
      defaultWear: MONITOR_DEFAULT_PARAMETERS.wearRatio * 0.4,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'stand') : undefined,
    },
  );

  return { body, bezel, display, stand, accent };
}

export function generateMonitorAsset(
  recipe: AssetRecipe<MonitorParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<MonitorParameters> {
  const startTime = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const materials = createMonitorMaterials(recipe);
  const assembly = createAssemblyBuilder();

  if (p.standStyle === 'ergonomic-arm') {
    const rawPlacements = computeMultiMonitorLayout(p);
    const adjustedPlacements: MonitorUnitPlacement[] = [];
    const builtUnits: {
      readonly placement: MonitorUnitPlacement;
      readonly head: DisplayHeadGeometry;
      bodyMesh: MeshData;
      bezelMesh: MeshData;
      screenMesh: MeshData;
      accentMesh: MeshData | null;
    }[] = [];

    for (const pl of rawPlacements) {
      const head = buildDisplayHeadForOrientation(p, pl.orientation, lod, style);
      let bodyMesh = transformArmHeadMesh(head.bodyMesh, head.rearMountZ, pl);
      let bezelMesh = transformArmHeadMesh(head.bezelMesh, head.rearMountZ, pl);
      let screenMesh = transformArmHeadMesh(head.screenMesh, head.rearMountZ, pl);
      let accentMesh = head.accentMesh
        ? transformArmHeadMesh(head.accentMesh, head.rearMountZ, pl)
        : null;

      // Guarantee zero desk-floor penetration on every screen even at extreme tilt or tall portrait heights
      const headBounds = computeMeshBounds(bezelMesh);
      const bodyBounds = computeMeshBounds(bodyMesh);
      const minHeadY = Math.min(headBounds.min[1], bodyBounds.min[1]);
      let finalPl = pl;
      if (minHeadY < 0.006) {
        const liftDelta = 0.008 - minHeadY;
        bodyMesh = translateMesh(bodyMesh, 0, liftDelta, 0);
        bezelMesh = translateMesh(bezelMesh, 0, liftDelta, 0);
        screenMesh = translateMesh(screenMesh, 0, liftDelta, 0);
        if (accentMesh) {
          accentMesh = translateMesh(accentMesh, 0, liftDelta, 0);
        }
        finalPl = {
          ...pl,
          centerY: pl.centerY + liftDelta,
          vesaWorld: [pl.vesaWorld[0], pl.vesaWorld[1] + liftDelta, pl.vesaWorld[2]],
        };
      }

      adjustedPlacements.push(finalPl);
      builtUnits.push({
        placement: finalPl,
        head,
        bodyMesh,
        bezelMesh,
        screenMesh,
        accentMesh,
      });
    }

    const primaryUnit = builtUnits[0];
    if (!primaryUnit) {
      return assembly.build(recipe, extraDiagnostics, performance.now() - startTime);
    }

    const stand = buildMonitorStandGeometry({
      params: p,
      outerWidth: primaryUnit.head.outerWidth,
      outerHeight: primaryUnit.head.outerHeight,
      rearMountZ: primaryUnit.head.rearMountZ,
      headCenterY: primaryUnit.placement.centerY,
      placements: adjustedPlacements,
      lod,
      style,
      designStyle,
    });

    for (const unit of builtUnits) {
      const idx = unit.placement.index;
      const suffix = idx === 1 ? '' : `.${idx}`;
      const labelPrefix = builtUnits.length === 1 ? '' : `Monitor ${idx} `;
      const chassisId = `monitor.chassis${suffix}`;

      assembly.addPart({
        partId: chassisId,
        parentId: idx === 1 ? null : 'monitor.stand',
        label: `${labelPrefix}Chassis`,
        materialSlot: 'body',
        material: materials.body,
        mesh: unit.bodyMesh,
      });
      assembly.addPart({
        partId: `monitor.bezel${suffix}`,
        parentId: chassisId,
        label: `${labelPrefix}Front Bezel`,
        materialSlot: 'bezel',
        material: materials.bezel,
        mesh: unit.bezelMesh,
      });
      assembly.addPart({
        partId: `monitor.display${suffix}`,
        parentId: chassisId,
        label: `${labelPrefix}Display Screen`,
        materialSlot: 'display',
        material: materials.display,
        mesh: unit.screenMesh,
      });
      if (unit.accentMesh) {
        assembly.addPart({
          partId: `monitor.controls${suffix}`,
          parentId: chassisId,
          label: `${labelPrefix}Controls & Trim`,
          materialSlot: 'stand',
          material: materials.accent,
          mesh: unit.accentMesh,
        });
      }

      const sinY = Math.sin(unit.placement.yawRadians);
      const cosY = Math.cos(unit.placement.yawRadians);
      const tiltSin = Math.sin(degreesToRadians(p.tiltDegrees));
      const tiltCos = Math.cos(degreesToRadians(p.tiltDegrees));
      const screenFrontPos: [number, number, number] = [
        unit.placement.centerX + unit.head.frontScreenZ * sinY,
        unit.placement.centerY,
        unit.placement.centerZ + unit.head.frontScreenZ * cosY,
      ];

      assembly.addConnector({
        id: idx === 1 ? 'vesa-conceptual' : `vesa-conceptual-${idx}`,
        type: 'socket',
        position: [
          unit.placement.vesaWorld[0],
          unit.placement.vesaWorld[1],
          unit.placement.vesaWorld[2],
        ],
        rotation: [unit.placement.tiltRadians, unit.placement.yawRadians, 0],
        normal: [
          unit.placement.rearNormalWorld[0],
          unit.placement.rearNormalWorld[1],
          unit.placement.rearNormalWorld[2],
        ],
        compatibleTags: ['vesa-100', 'monitor-arm', 'wall-mount'],
        radiusMeters: 0.05,
      });
      assembly.addConnector({
        id: idx === 1 ? 'screen-front' : `screen-front-${idx}`,
        type: 'surface',
        position: screenFrontPos,
        rotation: [unit.placement.tiltRadians, unit.placement.yawRadians, 0],
        normal: [tiltCos * sinY, tiltSin, tiltCos * cosY],
        compatibleTags: ['screen-view', 'decal-target'],
      });
    }

    assembly.addPart({
      partId: 'monitor.stand',
      parentId: null,
      label: builtUnits.length > 1 ? `Articulated Arm Rig (${builtUnits.length}x)` : 'Articulated Desk Arm',
      materialSlot: 'stand',
      material: materials.stand,
      mesh: stand.standMesh,
    });

    assembly.addConnector({
      id: 'stand-mount',
      type: 'socket',
      position: stand.hingePivot,
      rotation: [primaryUnit.placement.tiltRadians, primaryUnit.placement.yawRadians, 0],
      normal: [
        primaryUnit.placement.rearNormalWorld[0],
        primaryUnit.placement.rearNormalWorld[1],
        primaryUnit.placement.rearNormalWorld[2],
      ],
      compatibleTags: ['monitor-stand', 'vesa-arm'],
      radiusMeters: 0.05,
    });

    if (stand.baseFootprint.length >= 3) {
      assembly.addSupportSurface({
        id: 'desk-footprint',
        polygon: stand.baseFootprint,
        normal: [0, -1, 0],
        elevationMeters: 0,
      });
    }
    for (const pt of stand.groundContacts) {
      assembly.addGroundContact(pt);
    }

    return assembly.build(recipe, extraDiagnostics, performance.now() - startTime);
  }

  // Standard single-monitor path for pedestal, dual-feet, swivel-tulip, tripod-atomic, desk-console, and wall mounts
  const isCrt = isCrtMonitorType(p.displayType);
  const head = buildDisplayHeadForOrientation(p, p.orientation, lod, style);

  const tiltRad = -degreesToRadians(p.tiltDegrees);
  const tiltDrop =
    Math.abs(Math.sin(tiltRad)) * (head.outerHeight * 0.5 + (isCrt ? p.bodyDepthMeters * 0.35 : 0.02));
  const requestedClearance = p.standStyle === 'wall' ? 0.05 : p.standHeightMeters;
  const effectiveClearance =
    p.standStyle === 'wall'
      ? head.outerHeight * 0.5
      : Math.max(requestedClearance, tiltDrop + 0.018);
  const headCenterY =
    p.standStyle === 'wall'
      ? head.outerHeight * 0.5
      : effectiveClearance + head.outerHeight * 0.5;

  const stand = buildMonitorStandGeometry({
    params: p,
    outerWidth: head.outerWidth,
    outerHeight: head.outerHeight,
    rearMountZ: head.rearMountZ,
    headCenterY,
    lod,
    style,
    designStyle,
  });

  const placeHeadMesh = (raw: MeshData): MeshData => {
    const lifted = translateMesh(raw, 0, headCenterY, 0);
    return rotateAroundXAnchor(lifted, tiltRad, stand.hingePivot[1], stand.hingePivot[2]);
  };

  let bodyMesh = placeHeadMesh(head.bodyMesh);
  let bezelMesh = placeHeadMesh(head.bezelMesh);
  let screenMesh = placeHeadMesh(head.screenMesh);
  let accentMesh = head.accentMesh ? placeHeadMesh(head.accentMesh) : null;
  let amberRecessMesh: MeshData | null = null;
  let amberGlowMesh: MeshData | null = null;
  let amberBezelMesh: MeshData | null = null;
  let atompunkPerimeterTrimMesh: MeshData | null = null;
  let steampunkBrassMesh: MeshData | null = null;
  let steampunkCopperMesh: MeshData | null = null;
  let steampunkGlowMesh: MeshData | null = null;
  let steampunkDialMesh: MeshData | null = null;

  const statusLightsEnabled = isComponentInstanceEnabled(
    recipe,
    'status-lights',
    designStyle === 'atompunk',
  );
  const statusSegmentCount = Math.round(
    readComponentParamNumber(recipe, 'status-lights', 'segmentCount', 3),
  );
  const statusEmission = readComponentParamNumber(
    recipe,
    'status-lights',
    'emissionStrength',
    1.45,
  );
  const statusGlowColor = readComponentParamString(
    recipe,
    'status-lights',
    'glowColor',
    '#ffb347',
  );

  if (designStyle === 'atompunk' && statusLightsEnabled && lod < 2 && isCrt && p.bodyDepthMeters >= 0.18) {
    const slotLen = Math.min(0.085, head.outerHeight * 0.24);
    const cluster = buildLightStripComponent({
      orientation: 'vertical',
      slotCount: statusSegmentCount,
      slotLengthMeters: slotLen,
      slotWidthMeters: 0.0085,
      slotDepthMeters: 0.007,
      withChromeSurround: lod === 0,
      lod,
      style,
    });
    const flankX = head.outerWidth * 0.5 - 0.002;
    const flankZ = -Math.max(0.05, p.bodyDepthMeters * 0.12);
    amberRecessMesh = placeHeadMesh(
      mergeMeshes([
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, -Math.PI * 0.5, 0), -flankX, 0, flankZ),
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI * 0.5, 0), flankX, 0, flankZ),
      ]),
    );
    amberGlowMesh = placeHeadMesh(
      mergeMeshes([
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, -Math.PI * 0.5, 0), -flankX, 0, flankZ),
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI * 0.5, 0), flankX, 0, flankZ),
      ]),
    );
    if (cluster.bezelMesh) {
      amberBezelMesh = placeHeadMesh(
        mergeMeshes([
          translateMesh(rotateMeshEulerXYZ(cluster.bezelMesh, 0, -Math.PI * 0.5, 0), -flankX, 0, flankZ),
          translateMesh(rotateMeshEulerXYZ(cluster.bezelMesh, 0, Math.PI * 0.5, 0), flankX, 0, flankZ),
        ]),
      );
    }
  }

  const bezelTrimEnabled = isComponentInstanceEnabled(
    recipe,
    'bezel-trim',
    designStyle === 'atompunk',
  );
  if (designStyle === 'atompunk' && bezelTrimEnabled && lod < 2) {
    const trimWidth = readComponentParamNumber(recipe, 'bezel-trim', 'widthMeters', 0.014);
    const trimDepth = readComponentParamNumber(recipe, 'bezel-trim', 'depthMeters', 0.008);
    const trimProfileRaw = readComponentParamString(recipe, 'bezel-trim', 'profile', 'rounded');
    const trimProfile =
      trimProfileRaw === 'flat' || trimProfileRaw === 'beveled' ? trimProfileRaw : 'rounded';
    const frontRim = buildPerimeterTrimComponent({
      widthMeters: head.outerWidth + 0.002,
      spanMeters: head.outerHeight + 0.002,
      trimThicknessMeters: Math.max(0.004, trimWidth * 0.65),
      trimDepthMeters: Math.max(0.004, trimDepth),
      cornerRadiusMeters: Math.min(head.outerWidth, head.outerHeight) * 0.14,
      orientation: 'xy',
      profile: trimProfile,
      lod,
      style,
    });
    atompunkPerimeterTrimMesh = placeHeadMesh(
      translateMesh(frontRim, 0, 0, head.frontScreenZ - Math.max(0.004, trimDepth) * 0.8),
    );
  }

  // Victorian Steampunk Difference Engine details: twin glowing Edison vacuum tubes, copper pipe arch, pressure gauge & side gears
  if (designStyle === 'steampunk' && lod < 2) {
    const topY = head.outerHeight * 0.5 - 0.004;
    const halfHeadW = head.outerWidth * 0.5;
    const tubeR = Math.min(0.022, Math.max(0.013, head.outerWidth * 0.044));
    const tubeH = Math.min(0.11, Math.max(0.068, head.outerHeight * 0.24));
    const tubeZ = Math.max(head.rearMountZ + 0.03, -Math.min(0.055, p.bodyDepthMeters * 0.22));
    const tube1 = buildEdisonFilamentTubeMesh({
      radiusMeters: tubeR,
      heightMeters: tubeH,
      lod,
      style,
    });
    const tubeX1 = halfHeadW * 0.54;
    const tubeX2 = halfHeadW * 0.78;

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    const conduitEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);

    const brassParts: MeshData[] = [
      translateMesh(tube1.hardwareMesh, tubeX1, topY, tubeZ),
      translateMesh(tube1.hardwareMesh, tubeX2, topY, tubeZ),
    ];

    if (gaugeEnabled) {
      const requestedGaugeR = readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.036);
      const gaugeR = Math.min(0.065, Math.max(0.02, requestedGaugeR));
      const gauge = buildAnalogDialComponent({
        radiusMeters: gaugeR,
        includeStem: true,
        lod,
        style,
      });
      const gaugeX = halfHeadW + gaugeR * 0.85;
      const gaugeY = -head.outerHeight * 0.14;
      const gaugeZ = Math.min(head.frontScreenZ - 0.018, 0);
      brassParts.push(translateMesh(gauge.housingMesh, gaugeX, gaugeY, gaugeZ));
      steampunkDialMesh = placeHeadMesh(translateMesh(gauge.dialMesh, gaugeX, gaugeY, gaugeZ));
    }

    if (gearsEnabled) {
      const requestedR = readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.055);
      const requestedTeeth = Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 14));
      const requestedThick = readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.014);
      const gearR = Math.min(0.068, Math.max(0.025, requestedR));
      const smallR = gearR * 0.62;
      const gearZ = isCrt ? -Math.min(0.08, p.bodyDepthMeters * 0.24) : head.rearMountZ * 0.45;
      const pairDist = (gearR + smallR) * 0.88;
      brassParts.push(
        translateMesh(
          buildGearComponent({
            outerRadiusMeters: gearR,
            thicknessMeters: requestedThick,
            teethCount: requestedTeeth,
            orientation: 'yz',
            lod,
            style,
          }),
          -halfHeadW - 0.006,
          head.outerHeight * 0.08,
          gearZ,
        ),
        translateMesh(
          buildGearComponent({
            outerRadiusMeters: smallR,
            thicknessMeters: requestedThick * 0.88,
            teethCount: Math.max(8, Math.round(requestedTeeth * 0.72)),
            orientation: 'yz',
            lod,
            style,
          }),
          -halfHeadW - 0.007,
          head.outerHeight * 0.08 - pairDist * 0.68,
          gearZ + pairDist * 0.48,
        ),
      );
    }

    if (conduitEnabled) {
      const pipeTopY = topY + tubeH * 0.78;
      const requestedPipeR = readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.012);
      const copperMesh = buildTubeComponent({
        points: [
          [-halfHeadW * 0.72, topY - 0.004, tubeZ],
          [-halfHeadW * 0.72, pipeTopY, tubeZ],
          [tubeX1 - tubeR * 1.4, pipeTopY, tubeZ],
          [tubeX1 - tubeR * 1.4, topY - 0.004, tubeZ],
        ],
        pipeRadiusMeters: Math.max(0.006, Math.min(0.024, requestedPipeR)),
        addEndCollars: true,
        lod,
        style,
      });
      steampunkCopperMesh = placeHeadMesh(copperMesh);
    }

    const glowParts: MeshData[] = [
      translateMesh(tube1.glowMesh, tubeX1, topY, tubeZ),
      translateMesh(tube1.glowMesh, tubeX2, topY, tubeZ),
    ];

    steampunkBrassMesh = placeHeadMesh(mergeMeshes(brassParts));
    steampunkGlowMesh = placeHeadMesh(mergeMeshes(glowParts));
  }

  const standMesh = stand.standMesh;

  if (p.standStyle !== 'wall') {
    const headBounds = computeMeshBounds(bezelMesh);
    const bodyBounds = computeMeshBounds(bodyMesh);
    const minHeadY = Math.min(headBounds.min[1], bodyBounds.min[1]);
    if (minHeadY < 0.006) {
      const liftDelta = 0.008 - minHeadY;
      bodyMesh = translateMesh(bodyMesh, 0, liftDelta, 0);
      bezelMesh = translateMesh(bezelMesh, 0, liftDelta, 0);
      screenMesh = translateMesh(screenMesh, 0, liftDelta, 0);
      if (accentMesh) {
        accentMesh = translateMesh(accentMesh, 0, liftDelta, 0);
      }
      if (amberRecessMesh) {
        amberRecessMesh = translateMesh(amberRecessMesh, 0, liftDelta, 0);
      }
      if (amberGlowMesh) {
        amberGlowMesh = translateMesh(amberGlowMesh, 0, liftDelta, 0);
      }
      if (amberBezelMesh) {
        amberBezelMesh = translateMesh(amberBezelMesh, 0, liftDelta, 0);
      }
      if (atompunkPerimeterTrimMesh) {
        atompunkPerimeterTrimMesh = translateMesh(atompunkPerimeterTrimMesh, 0, liftDelta, 0);
      }
      if (steampunkBrassMesh) {
        steampunkBrassMesh = translateMesh(steampunkBrassMesh, 0, liftDelta, 0);
      }
      if (steampunkCopperMesh) {
        steampunkCopperMesh = translateMesh(steampunkCopperMesh, 0, liftDelta, 0);
      }
      if (steampunkGlowMesh) {
        steampunkGlowMesh = translateMesh(steampunkGlowMesh, 0, liftDelta, 0);
      }
      if (steampunkDialMesh) {
        steampunkDialMesh = translateMesh(steampunkDialMesh, 0, liftDelta, 0);
      }
    }
  }

  assembly.addPart({
    partId: 'monitor.chassis',
    parentId: null,
    label: 'Monitor Chassis',
    materialSlot: 'body',
    material: materials.body,
    mesh: bodyMesh,
  });
  assembly.addPart({
    partId: 'monitor.bezel',
    parentId: 'monitor.chassis',
    label: 'Front Bezel',
    materialSlot: 'bezel',
    material: materials.bezel,
    mesh: bezelMesh,
  });
  assembly.addPart({
    partId: 'monitor.display',
    parentId: 'monitor.chassis',
    label: 'Display Screen',
    materialSlot: 'display',
    material: materials.display,
    mesh: screenMesh,
  });
  assembly.addPart({
    partId: 'monitor.stand',
    parentId: null,
    label: p.standStyle === 'wall' ? 'Wall VESA Bracket' : 'Monitor Stand',
    materialSlot: 'stand',
    material: materials.stand,
    mesh: standMesh,
  });

  if (accentMesh) {
    assembly.addPart({
      partId: 'monitor.controls',
      parentId: 'monitor.chassis',
      label: 'Controls & Trim',
      materialSlot: 'stand',
      material: materials.accent,
      mesh: accentMesh,
    });
  }
  if (atompunkPerimeterTrimMesh) {
    assembly.addPart({
      partId: 'monitor.bezel-trim',
      parentId: 'monitor.chassis',
      label: 'Chrome Bezel Perimeter Trim',
      materialSlot: 'stand',
      material: materials.stand,
      mesh: atompunkPerimeterTrimMesh,
    });
  }
  if (amberRecessMesh && amberGlowMesh) {
    assembly.addPart({
      partId: 'monitor.amber-recess',
      parentId: 'monitor.chassis',
      label: 'Side Louver Recess',
      materialSlot: 'bezel',
      material: createRetroFuturistMaterial('dark-recess'),
      mesh: amberRecessMesh,
    });
    assembly.addPart({
      partId: 'monitor.amber-lights',
      parentId: 'monitor.chassis',
      label: 'Side Amber Glow Louvers',
      materialSlot: 'display',
      material: {
        ...createRetroFuturistMaterial('amber-glow'),
        baseColor: statusGlowColor,
        emissiveIntensity: statusEmission,
      },
      mesh: amberGlowMesh,
    });
    if (amberBezelMesh) {
      assembly.addPart({
        partId: 'monitor.amber-bezel',
        parentId: 'monitor.chassis',
        label: 'Side Louver Chrome Trim',
        materialSlot: 'stand',
        material: materials.stand,
        mesh: amberBezelMesh,
      });
    }
  }
  if (steampunkBrassMesh) {
    assembly.addPart({
      partId: 'monitor.steampunk-brass',
      parentId: 'monitor.chassis',
      label: 'Victorian Brass Tubes, Gauge & Clockwork Gears',
      materialSlot: 'bezel',
      material: materials.bezel,
      mesh: steampunkBrassMesh,
    });
  }
  if (steampunkCopperMesh) {
    assembly.addPart({
      partId: 'monitor.steampunk-copper',
      parentId: 'monitor.chassis',
      label: 'Burnished Copper Top Steam Arch',
      materialSlot: 'copper',
      material: createSteampunkMaterial('burnished-copper'),
      mesh: steampunkCopperMesh,
    });
  }
  if (steampunkGlowMesh) {
    assembly.addPart({
      partId: 'monitor.steampunk-edison-glow',
      parentId: 'monitor.chassis',
      label: 'Twin Glowing Edison Vacuum Tubes',
      materialSlot: 'emissive',
      material: createSteampunkMaterial('edison-glow'),
      mesh: steampunkGlowMesh,
    });
  }
  if (steampunkDialMesh) {
    assembly.addPart({
      partId: 'monitor.steampunk-gauge-dial',
      parentId: 'monitor.chassis',
      label: 'Victorian Brass Pressure Gauge Dial',
      materialSlot: 'gauge',
      material: createSteampunkMaterial('gauge-dial'),
      mesh: steampunkDialMesh,
    });
  }

  assembly.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'monitor.chassis',
    socketType: 'surface',
    position: [head.outerWidth * 0.5, headCenterY, -0.05],
    normal: [1, 0, 0],
    compatibleTags: ['light-strip'],
    isRequired: false,
  });
  assembly.addInternalSocket({
    id: 'screen-perimeter',
    ownerPartId: 'monitor.bezel',
    socketType: 'edge',
    position: [0, headCenterY, head.frontScreenZ],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim'],
    isRequired: false,
  });
  assembly.addInternalSocket({
    id: 'front-bezel',
    ownerPartId: 'monitor.chassis',
    socketType: 'surface',
    position: [head.outerWidth * 0.5, headCenterY, 0],
    normal: [1, 0, 0],
    compatibleTags: ['analog-dial'],
    isRequired: false,
  });
  assembly.addInternalSocket({
    id: 'rear-housing',
    ownerPartId: 'monitor.chassis',
    socketType: 'path',
    position: [0, headCenterY + head.outerHeight * 0.5, head.rearMountZ],
    normal: [0, 1, 0],
    compatibleTags: ['tube'],
    isRequired: false,
  });
  assembly.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'monitor.chassis',
    socketType: 'surface',
    position: [-head.outerWidth * 0.5, headCenterY, head.rearMountZ * 0.5],
    normal: [-1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  assembly.addConnector({
    id: 'stand-mount',
    type: 'socket',
    position: stand.hingePivot,
    rotation: [tiltRad, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['monitor-stand', 'vesa-arm'],
    radiusMeters: 0.05,
  });
  assembly.addConnector({
    id: 'vesa-conceptual',
    type: 'socket',
    position: [0, headCenterY, head.rearMountZ],
    rotation: [tiltRad, 0, 0],
    normal: [0, 0, -1],
    compatibleTags: ['vesa-100', 'monitor-arm', 'wall-mount'],
    radiusMeters: 0.05,
  });
  assembly.addConnector({
    id: 'screen-front',
    type: 'surface',
    position: [0, headCenterY, head.frontScreenZ],
    rotation: [tiltRad, 0, 0],
    normal: [0, Math.sin(degreesToRadians(p.tiltDegrees)), Math.cos(degreesToRadians(p.tiltDegrees))],
    compatibleTags: ['screen-view', 'decal-target'],
  });

  if (stand.wallBackZ !== null) {
    assembly.addConnector({
      id: 'wall-back',
      type: 'surface',
      position: [0, headCenterY, stand.wallBackZ],
      rotation: [0, 0, 0],
      normal: [0, 0, -1],
      compatibleTags: ['wall-surface', 'interior-wall'],
    });
  }

  if (stand.baseFootprint.length >= 3) {
    assembly.addSupportSurface({
      id: 'desk-footprint',
      polygon: stand.baseFootprint,
      normal: [0, -1, 0],
      elevationMeters: 0,
    });
  }

  for (const pt of stand.groundContacts) {
    assembly.addGroundContact(pt);
  }

  return assembly.build(recipe, extraDiagnostics, performance.now() - startTime);
}
