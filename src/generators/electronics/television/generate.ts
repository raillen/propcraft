import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetLod,
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
  VectorTuple,
} from '../../../model/assets/contract';
import {
  TELEVISION_DEFAULT_PARAMETERS,
  TELEVISION_GENERATOR_ID,
  TELEVISION_GENERATOR_VERSION,
  computeTelevisionScreenDimensions,
  isCrtTelevisionType,
  type TelevisionParameters,
} from '../../../model/families/electronics/television';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPedestalSupportComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import {
  buildBezelFrameRails,
  buildConvexCrtScreenMesh,
  buildFlatScreenPlane,
  buildLoftedCrtShell,
  buildRoundedBezelFrame,
  buildUprightPanel,
} from '../monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
  buildTaperedPostMesh,
} from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function resolveScreenBaseColor(p: TelevisionParameters): string {
  switch (p.screenState) {
    case 'broadcast-bars':
      return '#c4cbd4';
    case 'generic-ui':
      return '#2b4464';
    case 'phosphor-amber':
      return '#f5a028';
    case 'solid-color':
      return p.screenColor;
    case 'off':
    default:
      return p.screenColor || '#141a22';
  }
}

function resolveScreenEmissive(p: TelevisionParameters): number {
  switch (p.screenState) {
    case 'off':
      return 0;
    case 'phosphor-amber':
      return 0.78;
    case 'broadcast-bars':
      return 0.58;
    case 'generic-ui':
      return 0.5;
    case 'solid-color':
      return 0.35;
    default:
      return 0;
  }
}

function createTelevisionMaterials(recipe: AssetRecipe<TelevisionParameters>): {
  readonly body: PartMaterialSpec;
  readonly bezel: PartMaterialSpec;
  readonly screen: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly biasLight: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(recipe.seed, TELEVISION_GENERATOR_ID, TELEVISION_GENERATOR_VERSION, 'body');
  const bezelSeed = deriveSubSeedInt(recipe.seed, TELEVISION_GENERATOR_ID, TELEVISION_GENERATOR_VERSION, 'bezel');
  const screenSeed = deriveSubSeedInt(recipe.seed, TELEVISION_GENERATOR_ID, TELEVISION_GENERATOR_VERSION, 'screen');
  const accentSeed = deriveSubSeedInt(recipe.seed, TELEVISION_GENERATOR_ID, TELEVISION_GENERATOR_VERSION, 'accent');

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.22, p.roughness * 0.75) : p.roughness,
    metalness: p.bodyMaterial.startsWith('metal-') ? 0.8 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial.startsWith('metal-') ? p.wearRatio * 0.2 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: bodySeed,
  };

  const rawBezel: PartMaterialSpec = {
    preset: p.bezelMaterial,
    baseColor: p.bezelColor,
    roughness: p.bezelMaterial === 'metal-chrome' ? 0.14 : Math.max(0.2, p.roughness * 0.8),
    metalness:
      p.bezelMaterial === 'metal-chrome'
        ? 0.94
        : p.bezelMaterial.startsWith('metal-') || p.bezelMaterial === 'fantasy-ornate'
          ? 0.82
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.7,
    rust: p.bezelMaterial.startsWith('metal-') ? p.wearRatio * 0.15 : 0.0,
    colorVariation: p.colorVariation * 0.5,
    finish: p.bezelMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: bezelSeed,
  };

  const accentIsMetal =
    p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate';
  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'metal-chrome'
        ? 0.14
        : accentIsMetal
          ? Math.max(0.2, p.roughness * 0.68)
          : Math.max(0.32, p.roughness),
    metalness: p.accentMaterial === 'metal-chrome' ? 0.95 : accentIsMetal ? 0.88 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.5,
    rust: accentIsMetal ? p.wearRatio * 0.15 : 0.0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const useCosmosScreen = isRetro && (p.screenState === 'off' || p.screenState === 'generic-ui');
  const useClockworkScreen =
    isSteampunk && (p.screenState === 'off' || p.screenState === 'generic-ui');

  const rawScreen: PartMaterialSpec = useCosmosScreen
    ? createRetroFuturistMaterial('cosmos-screen', { tintSeed: screenSeed })
    : useClockworkScreen
      ? createSteampunkMaterial('clockwork-screen', { tintSeed: screenSeed })
      : {
          preset: 'display-glass',
          baseColor: resolveScreenBaseColor(p),
          roughness: 0.12,
          metalness: 0.04,
          textureScale: 1.0,
          wear: p.wearRatio * 0.2,
          rust: 0.0,
          colorVariation: 0.01,
          finish: 'gloss',
          grainDirection: 'horizontal',
          tintSeed: screenSeed,
          screenPattern: p.screenState,
          emissiveIntensity: resolveScreenEmissive(p),
        };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: TELEVISION_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: TELEVISION_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: TELEVISION_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: TELEVISION_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: TELEVISION_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: TELEVISION_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const bezel = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawBezel, {
      defaultBaseColor: TELEVISION_DEFAULT_PARAMETERS.bezelColor,
      defaultWear: TELEVISION_DEFAULT_PARAMETERS.wearRatio * 0.7,
      defaultRoughness: TELEVISION_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'bezel'),
    }),
    {
      defaultBaseColor: TELEVISION_DEFAULT_PARAMETERS.bezelColor,
      defaultWear: TELEVISION_DEFAULT_PARAMETERS.wearRatio * 0.7,
      defaultRoughness: TELEVISION_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'bezel') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: TELEVISION_DEFAULT_PARAMETERS.accentColor,
      defaultWear: TELEVISION_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: TELEVISION_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: TELEVISION_DEFAULT_PARAMETERS.accentColor,
      defaultWear: TELEVISION_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: TELEVISION_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const screen = harmonizeRetroFuturistMaterial(
    designStyle,
    'cosmos-screen',
    rawScreen,
    {
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'screen'),
    },
  );

  const rawBiasLight: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: '#fef3c7',
    roughness: 0.18,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
    screenPattern: 'solid-color',
    emissiveIntensity: 1.15,
  };

  const biasLight = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawBiasLight, {
    defaultBaseColor: '#fef3c7',
    defaultWear: 0,
    defaultRoughness: 0.18,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
  });

  return { body, bezel, screen, accent, biasLight };
}

export function generateTelevisionAsset(
  recipe: AssetRecipe<TelevisionParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<TelevisionParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const lod: AssetLod = recipe.lod;
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    TELEVISION_GENERATOR_ID,
    TELEVISION_GENERATOR_VERSION,
    'accent',
  );
  const materials = createTelevisionMaterials(recipe);
  const builder = createAssemblyBuilder();

  const { screenWidthMeters: screenW, screenHeightMeters: screenH } =
    computeTelevisionScreenDimensions(params.tvType, params.diagonalInches);
  const isCrt = isCrtTelevisionType(params.tvType);
  const isConsole = params.tvType === 'vintage-console';
  const isSpace = params.tvType === 'retro-space';
  const isFlat = params.tvType === 'flat-led';

  const sideBezel = isSpace ? Math.max(params.bezelMeters, 0.032) : params.bezelMeters;
  const topBezel = isSpace ? Math.max(params.bezelMeters, 0.032) : params.bezelMeters;
  const bottomBezel =
    params.tvType === 'crt-box'
      ? Math.max(params.bezelMeters * 1.85, 0.056)
      : isSpace
        ? Math.max(params.bezelMeters * 1.5, 0.048)
        : isConsole
          ? Math.max(params.bezelMeters * 1.35, 0.036)
          : Math.max(params.bezelMeters * 1.35, 0.018);

  const speakerColW = isConsole ? Math.max(0.12, screenW * 0.24) : 0;
  const bezelOuterW = screenW + sideBezel * 2;
  const chassisOuterW = bezelOuterW + speakerColW;
  const chassisOuterH = screenH + topBezel + bottomBezel;
  const halfChassisW = chassisOuterW * 0.5;
  const screenCenterX = isConsole ? -speakerColW * 0.5 : 0;
  const spaceCornerR = Math.min(
    chassisOuterW * 0.22,
    chassisOuterH * 0.22,
    Math.min(sideBezel, topBezel) * 2.85,
  );

  // Base clearance strictly grounded at Y = 0
  const baseClearance =
    params.mountStyle === 'wall-mount'
      ? (isFlat && params.hasSoundbar ? 0.064 : 0)
      : params.mountStyle === 'tripod-easel'
        ? Math.max(0.46, screenH * 0.72)
        : params.mountStyle === 'console-legs'
          ? Math.max(0.15, screenH * 0.36)
          : params.mountStyle === 'pedestal'
            ? Math.max(0.088, screenH * 0.17)
            : Math.max(0.06, screenH * 0.115);

  const chassisBotY = baseClearance;
  const chassisTopY = chassisBotY + chassisOuterH;
  const chassisCenterY = chassisBotY + chassisOuterH * 0.5;
  const screenCenterY = chassisBotY + bottomBezel + screenH * 0.5;

  const bodyParts: MeshData[] = [];
  const bezelParts: MeshData[] = [];
  const accentParts: MeshData[] = [];

  // Z coordinates: bezel sits around Z = 0, chassis housing extends behind backBezelZ (-Z)
  const bezelDepth = isCrt ? 0.024 : Math.min(0.014, params.bodyDepthMeters * 0.35);
  const frontBezelZ = bezelDepth * 0.5;
  const backBezelZ = -bezelDepth * 0.5;
  const bevel = lod === 0 ? 0.004 : lod === 1 ? 0.002 : 0;

  // 1. Bezel aperture frame + backing plate
  if (isConsole) {
    bezelParts.push(
      buildBezelFrameRails(
        screenW,
        screenH,
        sideBezel,
        topBezel,
        bottomBezel,
        screenCenterX,
        screenCenterY,
        backBezelZ,
        bezelDepth,
        lod === 2 ? 0 : Math.min(0.003, params.bezelMeters * 0.25),
        lod,
        style,
      ),
    );
  } else {
    const outerCornerR = isSpace ? spaceCornerR : isCrt ? 0.02 : lod === 2 ? 0.002 : 0.01;
    const innerCornerR = isSpace
      ? Math.max(0.02, spaceCornerR - Math.min(sideBezel, topBezel) * 0.88)
      : isCrt
        ? 0.014
        : 0.002;
    bezelParts.push(
      buildRoundedBezelFrame({
        screenW,
        screenH,
        outerW: bezelOuterW,
        outerH: chassisOuterH,
        cx: screenCenterX,
        screenCenterY,
        outerCenterY: chassisCenterY,
        outerCornerR,
        innerCornerR,
        zBack: backBezelZ,
        depthZ: bezelDepth,
        bevel: lod === 2 ? 0 : Math.min(0.0035, sideBezel * 0.22),
        lod,
        style,
      }),
    );
  }

  if (isFlat || isConsole) {
    bodyParts.push(
      buildUprightPanel(
        screenW + 0.012,
        screenH + 0.012,
        0.012,
        screenCenterX,
        screenCenterY,
        backBezelZ - 0.012,
        0,
        2,
        style,
      ),
    );
  }

  // 2. Screen Surface (Flat LED/OLED vs Convex CRT Glass Dome)
  const screenMesh = isCrt
    ? buildConvexCrtScreenMesh(
        screenW + 0.008,
        screenH + 0.008,
        screenCenterX,
        screenCenterY,
        backBezelZ + 0.002,
        isSpace ? Math.min(0.036, screenW * 0.075) : Math.min(0.028, screenW * 0.058),
        false,
        lod,
        style,
      )
    : buildFlatScreenPlane(
        screenW,
        screenH,
        screenCenterX,
        screenCenterY,
        frontBezelZ - 0.0025,
      );

  // 3. Era-specific Chassis Architecture (-Z behind backBezelZ)
  let rearHousingZ = backBezelZ - params.bodyDepthMeters;

  if (isFlat) {
    const mainD = Math.max(0.014, params.bodyDepthMeters * 0.52);
    const electronicsPodD = Math.max(0.014, params.bodyDepthMeters - mainD);
    const cornerR = lod === 2 ? 0 : 0.01;
    // Ultra-slim outer display blade
    bodyParts.push(
      buildUprightPanel(
        chassisOuterW - 0.004,
        chassisOuterH - 0.004,
        mainD,
        0,
        chassisCenterY,
        backBezelZ - mainD,
        bevel * 0.5,
        lod,
        style,
        cornerR,
      ),
    );
    // Lower sculpted electronics & VESA housing pod
    const podW = chassisOuterW * 0.64;
    const podH = chassisOuterH * 0.5;
    const podCenterY = chassisBotY + podH * 0.5 + 0.036;
    bodyParts.push(
      buildUprightPanel(
        podW,
        podH,
        electronicsPodD,
        0,
        podCenterY,
        backBezelZ - mainD - electronicsPodD,
        bevel * 0.6,
        lod,
        style,
        0.014,
      ),
    );
    rearHousingZ = backBezelZ - mainD - electronicsPodD;

    if (lod < 2) {
      // Rear upper ventilation louver ribs on electronics pod + VESA mounting bosses + recessed side HDMI I/O pocket
      const ventW = podW * 0.55;
      for (let v = 0; v < 4; v += 1) {
        bodyParts.push(
          buildUprightPanel(
            ventW,
            0.003,
            0.004,
            0,
            podCenterY + podH * 0.32 - v * 0.008,
            rearHousingZ - 0.002,
            0,
            2,
            style,
          ),
        );
      }
      // Side recessed HDMI / USB connector bay on pod flank
      accentParts.push(
        buildUprightPanel(
          0.006,
          podH * 0.44,
          Math.max(0.006, electronicsPodD * 0.58),
          podW * 0.495,
          podCenterY - podH * 0.06,
          rearHousingZ + electronicsPodD * 0.16,
          0,
          2,
          style,
        ),
      );
      if (lod === 0) {
        // 4 VESA M6 threaded mounting bosses on rear electronics pod
        const vesaSpan = Math.min(0.2, podW * 0.42, podH * 0.54);
        for (const vx of [-vesaSpan * 0.5, vesaSpan * 0.5] as const) {
          for (const vy of [-vesaSpan * 0.36, vesaSpan * 0.36] as const) {
            accentParts.push(
              buildUprightPanel(0.012, 0.012, 0.004, vx, podCenterY + vy, rearHousingZ - 0.002, 0, 2, style),
            );
          }
        }
      }
      // Subtle lower chin badge & IR power LED pill on front bezel
      accentParts.push(
        buildUprightPanel(0.024, 0.005, 0.003, 0, chassisBotY + bottomBezel * 0.48, frontBezelZ, 0.001, 2, style),
      );
      // Optional ambient bias lighting glow bar behind electronics pod
      if (params.hasBiasLight) {
        builder.addPart({
          partId: 'tv-bias-light',
          parentId: 'tv-chassis',
          label: 'Ambient Rear Bias Glow Strip',
          materialSlot: 'accent',
          material: materials.biasLight,
          mesh: buildUprightPanel(
            Math.max(0.28, chassisOuterW * 0.62),
            0.014,
            0.008,
            0,
            chassisCenterY + chassisOuterH * 0.12,
            backBezelZ - mainD - 0.006,
            0.002,
            2,
            style,
          ),
        });
      }
    }
  } else if (isConsole) {
    // 1960s Mid-Century Furniture Credenza Cabinet:
    // Overhanging wooden crown/skirt boards + side mitered framing cheeks + recessed front fascia + lofted rear tube cowl
    const cabD = params.bodyDepthMeters * 0.66;
    const funnelD = Math.max(0.06, params.bodyDepthMeters - cabD);
    const frameRimT = 0.022;
    const rimOverhangFront = 0.014;

    // Inner recessed core cabinet box
    bodyParts.push(
      buildUprightPanel(
        chassisOuterW - 0.008,
        chassisOuterH - 0.008,
        cabD,
        0,
        chassisCenterY,
        backBezelZ - cabD,
        bevel,
        lod,
        style,
      ),
    );
    // Overhanging sculpted furniture crown (top), skirt apron (bottom), and outer side cheeks
    bodyParts.push(
      // Top crown board overhanging front face cleanly
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: chassisOuterW + 0.02,
          depthMeters: cabD + bevelDepthOrZero(bezelDepth, rimOverhangFront),
          thicknessMeters: frameRimT,
          shape: 'rectangle',
          bevelMeters: bevel,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: chassisTopY - frameRimT * 0.4,
        }),
        0,
        0,
        backBezelZ - cabD * 0.5 + (bezelDepth + rimOverhangFront) * 0.5,
      ),
      // Bottom skirt apron overhanging front face (never dips below Y=0)
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: chassisOuterW + 0.02,
          depthMeters: cabD + bevelDepthOrZero(bezelDepth, rimOverhangFront),
          thicknessMeters: frameRimT,
          shape: 'rectangle',
          bevelMeters: bevel,
          lod: lod === 2 ? 2 : 1,
          style,
          yBottomMeters: Math.max(0, chassisBotY - frameRimT * 0.45),
        }),
        0,
        0,
        backBezelZ - cabD * 0.5 + (bezelDepth + rimOverhangFront) * 0.5,
      ),
    );
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildUprightPanel(
          frameRimT,
          chassisOuterH,
          cabD + bezelDepth + rimOverhangFront * 0.65,
          sx * (halfChassisW + 0.001),
          chassisCenterY,
          backBezelZ - cabD,
          bevel,
          lod,
          style,
        ),
      );
    }

    // Smooth lofted rear CRT gun housing behind the wooden cabinet (centered behind screen)
    const rearCowl = buildLoftedCrtShell(
      [
        { z: backBezelZ - cabD + 0.004, width: bezelOuterW * 0.84, height: chassisOuterH * 0.78, centerY: screenCenterY, cornerR: 0.018 },
        { z: backBezelZ - cabD - funnelD * 0.55, width: bezelOuterW * 0.62, height: chassisOuterH * 0.58, centerY: screenCenterY, cornerR: 0.016 },
        { z: backBezelZ - cabD - funnelD, width: bezelOuterW * 0.44, height: chassisOuterH * 0.44, centerY: screenCenterY, cornerR: 0.012 },
      ],
      lod,
      style,
    );
    bodyParts.push(translateMesh(rearCowl, screenCenterX, 0, 0));

    // Right-hand control & speaker deck column + vertical brass/chrome divider molding
    const dialAreaX = halfChassisW - speakerColW * 0.5;
    bodyParts.push(
      buildUprightPanel(
        speakerColW,
        chassisOuterH,
        bezelDepth,
        dialAreaX,
        chassisCenterY,
        backBezelZ,
        bevel * 0.5,
        lod,
        style,
      ),
    );
    if (lod < 2) {
      // Vertical metallic divider strip separating CRT bezel from control column
      accentParts.push(
        buildUprightPanel(
          0.01,
          chassisOuterH - frameRimT * 0.8,
          0.01,
          halfChassisW - speakerColW,
          chassisCenterY,
          frontBezelZ - 0.002,
          0.002,
          2,
          style,
        ),
      );

      // Framed speaker grille surround + 6 recessed horizontal louver slats
      const grilleW = speakerColW * 0.72;
      const grilleH = chassisOuterH * 0.34;
      const grilleCenterY = chassisBotY + grilleH * 0.5 + 0.028;
      bezelParts.push(
        buildUprightPanel(grilleW + 0.014, grilleH + 0.014, 0.005, dialAreaX, grilleCenterY, frontBezelZ - 0.001, 0.001, 2, style),
      );
      const slatCount = lod === 0 ? 6 : 4;
      for (let s = 0; s < slatCount; s += 1) {
        const sy = grilleCenterY - grilleH * 0.4 + (s / (slatCount - 1)) * (grilleH * 0.8);
        accentParts.push(
          buildUprightPanel(grilleW * 0.92, 0.006, 0.005, dialAreaX, sy, frontBezelZ + 0.002, 0.001, 2, style),
        );
      }

      // Stepped dual-concentric rotary VHF/UHF tuning dials + backlit channel badge
      const dialR = Math.min(0.024, speakerColW * 0.23);
      for (let d = 0; d < 2; d += 1) {
        const dy = chassisTopY - chassisOuterH * (0.22 + d * 0.16);
        const knob = rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: dialR * 1.28 },
              { y: 0.006, radius: dialR * 1.24 },
              { y: 0.007, radius: dialR * 0.92 },
              { y: 0.018, radius: dialR * 0.84 },
              { y: 0.02, radius: dialR * 0.55 },
            ],
            radialSegments: lod === 0 ? 12 : 8,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        );
        accentParts.push(translateMesh(knob, dialAreaX, dy, frontBezelZ));
      }
      // Small backlit channel window at top of control column
      accentParts.push(
        buildUprightPanel(speakerColW * 0.54, 0.02, 0.006, dialAreaX, chassisTopY - chassisOuterH * 0.1, frontBezelZ, 0.001, 2, style),
      );
    }
  } else if (isSpace) {
    // Sculpted 1970s Space-Age / Atomic Capsule Pod (continuous 5-station teardrop loft!)
    const depth = params.bodyDepthMeters;
    const podCorner = spaceCornerR;
    bodyParts.push(
      buildLoftedCrtShell(
        [
          { z: backBezelZ, width: chassisOuterW, height: chassisOuterH, centerY: chassisCenterY, cornerR: podCorner },
          { z: backBezelZ - depth * 0.22, width: chassisOuterW * 1.04, height: chassisOuterH * 1.03, centerY: chassisCenterY + chassisOuterH * 0.016, cornerR: podCorner * 1.08 },
          { z: backBezelZ - depth * 0.56, width: chassisOuterW * 0.82, height: chassisOuterH * 0.82, centerY: chassisCenterY + 0.01, cornerR: podCorner * 1.05 },
          { z: backBezelZ - depth * 0.88, width: chassisOuterW * 0.48, height: chassisOuterH * 0.5, centerY: chassisCenterY + 0.014, cornerR: podCorner * 0.85 },
          { z: backBezelZ - depth, width: chassisOuterW * 0.34, height: chassisOuterH * 0.36, centerY: chassisCenterY + 0.014, cornerR: podCorner * 0.65 },
        ],
        lod,
        style,
      ),
    );
    if (lod < 2) {
      // Chrome wrap-around equatorial trim band flush along pod/bezel seam + twin retro chin dials
      accentParts.push(
        translateMesh(
          buildPerimeterTrimComponent({
            widthMeters: chassisOuterW + 0.004,
            spanMeters: chassisOuterH + 0.004,
            trimThicknessMeters: 0.011,
            trimDepthMeters: bezelDepth + 0.002,
            cornerRadiusMeters: podCorner,
            orientation: 'xy',
            lod,
            style,
          }),
          0,
          chassisCenterY,
          backBezelZ - 0.001,
        ),
      );
      const chinY = chassisBotY + bottomBezel * 0.46;
      for (const sx of [-1, 1] as const) {
        const dial = rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.015 },
              { y: 0.012, radius: 0.012 },
              { y: 0.014, radius: 0.008 },
            ],
            radialSegments: 10,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        );
        accentParts.push(translateMesh(dial, sx * chassisOuterW * 0.24, chinY, frontBezelZ));
      }
      // Sleek top chrome Space-Age crest fin
      if (!params.hasAntenna) {
        accentParts.push(
          buildUprightPanel(0.012, 0.022, depth * 0.28, 0, chassisTopY + 0.008, backBezelZ - depth * 0.36, 0.002, 2, style),
        );
      }
    }
  } else {
    // Classic 90s crt-box: continuous 5-station sculpted CRT enclosure with rear gun tail & vents
    const depth = params.bodyDepthMeters;
    bodyParts.push(
      buildLoftedCrtShell(
        [
          { z: backBezelZ, width: chassisOuterW, height: chassisOuterH, centerY: chassisCenterY, cornerR: 0.02 },
          { z: backBezelZ - depth * 0.22, width: chassisOuterW * 0.96, height: chassisOuterH * 0.95, centerY: chassisCenterY, cornerR: 0.02 },
          { z: backBezelZ - depth * 0.4, width: chassisOuterW * 0.82, height: chassisOuterH * 0.8, centerY: chassisCenterY + 0.008, cornerR: 0.02 },
          { z: backBezelZ - depth * 0.84, width: chassisOuterW * 0.56, height: chassisOuterH * 0.56, centerY: chassisCenterY + 0.014, cornerR: 0.016 },
          { z: backBezelZ - depth, width: chassisOuterW * 0.46, height: chassisOuterH * 0.46, centerY: chassisCenterY + 0.014, cornerR: 0.014 },
        ],
        lod,
        style,
      ),
    );
    if (lod < 2) {
      const btnY = chassisBotY + bottomBezel * 0.42;
      // Front power square button + 4 OSD control micro-buttons + IR sensor window
      accentParts.push(
        buildUprightPanel(0.018, 0.012, 0.007, -chassisOuterW * 0.3, btnY, frontBezelZ, 0.001, 2, style),
      );
      for (let b = -1; b <= 2; b += 1) {
        accentParts.push(
          buildUprightPanel(0.013, 0.008, 0.006, b * 0.024, btnY, frontBezelZ, 0.001, 2, style),
        );
      }
      // Side speaker grilles integrated cleanly into front bevel collar
      for (const sx of [-1, 1] as const) {
        for (let g = 0; g < 3; g += 1) {
          accentParts.push(
            buildUprightPanel(
              0.005,
              screenH * 0.24,
              0.008,
              sx * (halfChassisW - sideBezel * 0.35),
              screenCenterY,
              frontBezelZ - 0.004 + g * 0.001,
              0,
              2,
              style,
            ),
          );
        }
      }
      // Rear upper CRT cooling louvers & AC cord strain-relief gland
      for (let v = 0; v < 4; v += 1) {
        bodyParts.push(
          buildUprightPanel(
            chassisOuterW * 0.32,
            0.005,
            0.006,
            0,
            chassisCenterY + chassisOuterH * 0.14 - v * 0.012,
            backBezelZ - depth - 0.002,
            0,
            2,
            style,
          ),
        );
      }
      accentParts.push(
        buildUprightPanel(0.024, 0.024, 0.016, chassisOuterW * 0.12, chassisBotY + chassisOuterH * 0.32, backBezelZ - depth - 0.012, 0.002, 2, style),
      );
    }
  }

  // 4. Optional Engineered Acoustic Soundbar (flat-led)
  if (isFlat && params.hasSoundbar) {
    const barW = Math.min(chassisOuterW * 0.84, 1.05);
    const barH = 0.048;
    const barD = 0.068;
    const barBotY = Math.max(0.002, chassisBotY - barH - 0.014);
    const barCenterY = barBotY + barH * 0.5;
    const barBackZ = frontBezelZ - barD * 0.55;

    // Soundbar main chassis + metallic end-cap trims + recessed front speaker grille + mounting brackets
    bezelParts.push(
      buildUprightPanel(barW, barH, barD, 0, barCenterY, barBackZ, 0.003, lod, style, 0.008),
    );
    if (lod < 2) {
      // Dark acoustic cloth/mesh front fascia + metallic end-caps + status LED dot
      bodyParts.push(
        buildUprightPanel(barW - 0.028, barH * 0.68, 0.004, 0, barCenterY, barBackZ + barD - 0.001, 0, 2, style),
      );
      for (const sx of [-1, 1] as const) {
        accentParts.push(
          buildUprightPanel(0.012, barH + 0.002, barD + 0.002, sx * (barW * 0.5 - 0.004), barCenterY, barBackZ - 0.001, 0.001, 2, style),
          // Vertical mount straps anchoring soundbar directly into bottom of TV chassis
          buildStrutMesh({
            start: [sx * barW * 0.28, barCenterY + barH * 0.4, barBackZ + 0.01],
            end: [sx * barW * 0.28, chassisBotY + 0.008, backBezelZ - 0.005],
            widthMeters: 0.016,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      }
    }
  }

  // 5. Authentic Telescoping Rabbit-Ear VHF/UHF Antenna (CRT models)
  if (!isFlat && params.hasAntenna) {
    const turretY = chassisTopY + (isConsole ? 0.01 : 0);
    const turretZ = backBezelZ - params.bodyDepthMeters * 0.24;
    // Domed sculpted antenna turntable base
    accentParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -0.002, radius: 0.042 },
            { y: 0.008, radius: 0.038 },
            { y: 0.018, radius: 0.024 },
            { y: 0.022, radius: 0.012 },
          ],
          radialSegments: lod === 2 ? 6 : 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        turretY,
        turretZ,
      ),
    );
    // Central UHF circular wire loop ring at LOD0/1
    if (lod < 2) {
      const uhfLoop = rotateMeshEulerXYZ(
        buildTubularRingMesh({
          yCenterMeters: 0,
          majorRadiusMeters: 0.056,
          tubeRadiusMeters: 0.0032,
          radialSegments: lod === 0 ? 16 : 10,
          tubeSegments: 6,
        }),
        Math.PI * 0.5,
        0,
        0,
      );
      accentParts.push(translateMesh(uhfLoop, 0, turretY + 0.074, turretZ - 0.008));
    }

    const armLen = Math.min(0.44, chassisOuterW * 0.58);
    for (const sx of [-1, 1] as const) {
      const root: VectorTuple = [sx * 0.018, turretY + 0.014, turretZ];
      const mid: VectorTuple = [sx * armLen * 0.34, turretY + armLen * 0.42, turretZ - 0.022];
      const tip: VectorTuple = [sx * armLen * 0.62, turretY + armLen * 0.78, turretZ - 0.042];
      // Base thicker telescoping sleeve + upper thin chrome whip
      accentParts.push(
        buildSweepTubeMesh({
          path: [root, mid],
          radiusXMeters: 0.0052,
          capEnds: true,
          lod: 2,
          style,
        }),
        buildSweepTubeMesh({
          path: [mid, tip],
          radiusXMeters: 0.003,
          capEnds: true,
          lod: 2,
          style,
        }),
      );
      if (lod < 2) {
        // Ball swivel knuckle at base + rounded ball tip at apex
        accentParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -0.007, radius: 0.0075 },
                { y: 0.007, radius: 0.0075 },
              ],
              radialSegments: 6,
              capBottom: true,
              capTop: true,
            }),
            root[0],
            root[1],
            root[2],
          ),
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -0.006, radius: 0.003 },
                { y: 0, radius: 0.0072 },
                { y: 0.006, radius: 0.0025 },
              ],
              radialSegments: 6,
              capBottom: true,
              capTop: true,
            }),
            tip[0],
            tip[1],
            tip[2],
          ),
        );
      }
    }
  }

  // 6. Engineered Stand / Mount Assembly (strictly grounded at Y = 0)
  const centerOfMassZ = backBezelZ - params.bodyDepthMeters * 0.28;
  let footMinX = -halfChassisW * 0.75;
  let footMaxX = halfChassisW * 0.75;
  let footMinZ = centerOfMassZ - 0.14;
  let footMaxZ = 0.12;

  if (params.mountStyle === 'wall-mount') {
    // Articulated VESA scissor wall bracket (wall anchor plate + twin swing arms + VESA TV spider plate)
    const plateW = Math.min(0.42, chassisOuterW * 0.45);
    const plateH = Math.min(0.28, chassisOuterH * 0.45);
    const bracketDepth = 0.056;
    const wallPlateZ = rearHousingZ - bracketDepth;
    accentParts.push(
      // Wall anchor backing plate
      buildUprightPanel(plateW, plateH, 0.014, 0, screenCenterY, wallPlateZ, 0.002, lod, style, 0.008),
      // VESA TV-side spider mounting plate flush against rear housing
      buildUprightPanel(plateW * 0.68, plateH * 0.68, 0.012, 0, screenCenterY, rearHousingZ - 0.01, 0.002, lod, style, 0.008),
    );
    for (const sx of [-1, 1] as const) {
      // Articulated cantilever arm linking wall plate -> VESA spider
      accentParts.push(
        buildStrutMesh({
          start: [sx * plateW * 0.34, screenCenterY, wallPlateZ + 0.012],
          end: [sx * plateW * 0.16, screenCenterY, rearHousingZ - 0.004],
          widthMeters: 0.024,
          isRound: false,
          lod: 2,
          style,
        }),
      );
      if (lod === 0) {
        for (const sy of [-1, 1] as const) {
          accentParts.push(
            buildUprightPanel(
              0.012,
              0.012,
              0.008,
              sx * plateW * 0.38,
              screenCenterY + sy * plateH * 0.36,
              wallPlateZ + 0.012,
              0,
              2,
              style,
            ),
          );
        }
      }
    }
    footMinZ = wallPlateZ;
    footMaxZ = frontBezelZ;
  } else if (params.mountStyle === 'console-legs') {
    const legInsetX = Math.min(0.11, chassisOuterW * 0.14);
    const topX = halfChassisW - legInsetX;
    const botX = halfChassisW - legInsetX * 0.3;
    const frontTopZ = backBezelZ - 0.025;
    const frontBotZ = frontTopZ + 0.038;
    const rearTopZ = backBezelZ - params.bodyDepthMeters * 0.64;
    const rearBotZ = rearTopZ - 0.038;
    footMinX = -botX;
    footMaxX = botX;
    footMinZ = rearBotZ;
    footMaxZ = frontBotZ;

    for (const sx of [-1, 1] as const) {
      const legCoords = [
        [frontBotZ, frontTopZ],
        [rearBotZ, rearTopZ],
      ] as const;
      for (const [bz, tz] of legCoords) {
        accentParts.push(
          buildTaperedPostMesh({
            bottomCenterX: sx * botX,
            bottomCenterZ: bz,
            topCenterX: sx * topX,
            topCenterZ: tz,
            yBottomMeters: 0,
            heightMeters: baseClearance + 0.008,
            bottomWidthMeters: 0.02,
            bottomDepthMeters: 0.02,
            topWidthMeters: 0.036,
            topDepthMeters: 0.036,
            isRound: true,
            lod: lod === 2 ? 2 : 1,
            style,
          }),
        );
        if (lod < 2) {
          // Brass ferrule floor collar at Y = 0 and top leg mounting flange plate
          accentParts.push(
            translateMesh(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: 0.013 },
                  { y: 0.028, radius: 0.015 },
                ],
                radialSegments: 8,
                capBottom: true,
                capTop: true,
              }),
              sx * botX,
              0,
              bz,
            ),
            translateMesh(
              buildExtrudedPanelMesh({
                widthMeters: 0.056,
                depthMeters: 0.056,
                thicknessMeters: 0.01,
                shape: 'rectangle',
                bevelMeters: 0.001,
                lod: 2,
                style,
                yBottomMeters: chassisBotY - 0.01,
              }),
              sx * topX,
              0,
              tz,
            ),
          );
        }
      }
    }
  } else if (params.mountStyle === 'pedestal') {
    const baseW = Math.min(0.54, Math.max(0.28, chassisOuterW * 0.45));
    const baseD = Math.max(0.22, Math.min(0.36, params.bodyDepthMeters * 0.82 + 0.16));
    footMinX = -baseW * 0.5;
    footMaxX = baseW * 0.5;
    footMinZ = centerOfMassZ - baseD * 0.5;
    footMaxZ = centerOfMassZ + baseD * 0.5;

    const useSpunTrumpet =
      (designStyle === 'atompunk' || isSpace) &&
      isComponentInstanceEnabled(recipe, 'pedestal-base', true) &&
      lod < 2;

    if (useSpunTrumpet) {
      accentParts.push(
        translateMesh(
          buildPedestalSupportComponent({
            bottomRadiusMeters: baseW * 0.44,
            waistRadiusMeters: 0.034,
            topRadiusMeters: 0.048,
            heightMeters: baseClearance + 0.012,
            lod,
            style,
          }),
          0,
          0,
          centerOfMassZ,
        ),
      );
    } else {
      const plateT = 0.018;
      accentParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: baseW,
            depthMeters: baseD,
            thicknessMeters: plateT,
            shape: isSpace ? 'round' : 'rounded-rectangle',
            cornerRadiusMeters: 0.025,
            bevelMeters: lod === 2 ? 0 : 0.004,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: 0,
          }),
          0,
          0,
          centerOfMassZ,
        ),
      );
      if (isFlat) {
        // Swept angled aluminum riser neck + rear VESA cradle bracket
        const neckRearZ = centerOfMassZ - baseD * 0.24;
        const neckTopZ = rearHousingZ + 0.01;
        const neckTopY = Math.max(baseClearance + 0.08, screenCenterY - screenH * 0.18);
        accentParts.push(
          buildStrutMesh({
            start: [0, plateT - 0.002, neckRearZ],
            end: [0, neckTopY, neckTopZ],
            widthMeters: 0.075,
            depthMeters: 0.034,
            isRound: false,
            lod: lod === 2 ? 2 : 1,
            style,
          }),
          buildUprightPanel(0.14, 0.1, 0.016, 0, neckTopY, neckTopZ - 0.016, 0.002, 2, style, 0.01),
        );
      } else {
        accentParts.push(
          buildTaperedPostMesh({
            bottomCenterX: 0,
            bottomCenterZ: centerOfMassZ,
            topCenterX: 0,
            topCenterZ: centerOfMassZ,
            yBottomMeters: plateT - 0.002,
            heightMeters: baseClearance - plateT + 0.014,
            bottomWidthMeters: 0.12,
            bottomDepthMeters: 0.11,
            topWidthMeters: 0.095,
            topDepthMeters: 0.085,
            isRound: isSpace,
            lod: lod === 2 ? 2 : 1,
            style,
          }),
        );
      }
    }
  } else if (params.mountStyle === 'tripod-easel') {
    // Architectural Gallery Tripod Studio Easel strictly grounded at Y = 0
    const legSpreadX = Math.max(0.24, Math.min(0.46, chassisOuterW * 0.36));
    const frontLegZ = Math.max(0.18, Math.min(0.3, chassisOuterH * 0.34));
    const rearLegZ = Math.max(0.26, Math.min(0.42, chassisOuterH * 0.48));
    const yokeZ = rearHousingZ - 0.022;
    const yokeY = chassisBotY + screenH * 0.24;
    const hubTopY = baseClearance + 0.036;
    const legTopR = 0.026;
    const legBotR = 0.016;
    const legLod = lod === 2 ? 2 : 1;

    footMinX = -legSpreadX - 0.02;
    footMaxX = legSpreadX + 0.02;
    footMinZ = yokeZ - rearLegZ - 0.02;
    footMaxZ = yokeZ + frontLegZ + 0.02;

    const ptL: readonly [number, number] = [-legSpreadX, yokeZ + frontLegZ];
    const ptR: readonly [number, number] = [legSpreadX, yokeZ + frontLegZ];
    const ptB: readonly [number, number] = [0, yokeZ - rearLegZ];
    const tripodEndpoints = [ptL, ptR, ptB] as const;
    for (const [bx, bz] of tripodEndpoints) {
      accentParts.push(
        buildTaperedPostMesh({
          bottomCenterX: bx,
          bottomCenterZ: bz,
          topCenterX: bx * 0.14,
          topCenterZ: yokeZ + (bz - yokeZ) * 0.08,
          yBottomMeters: 0,
          heightMeters: hubTopY,
          bottomWidthMeters: legBotR,
          bottomDepthMeters: legBotR,
          topWidthMeters: legTopR,
          topDepthMeters: legTopR,
          isRound: true,
          lod: legLod,
          style,
        }),
      );
      if (lod < 2) {
        // Metallic non-slip ferrule tip seated at Y = 0
        bezelParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: legBotR * 0.58 },
                { y: 0.032, radius: legBotR * 0.68 },
              ],
              radialSegments: 8,
              capBottom: true,
              capTop: true,
            }),
            bx,
            0,
            bz,
          ),
        );
      }
    }

    // Upper cast-metal tripod apex collar, central mast & rear VESA cradle bracket
    bezelParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: 0.09,
          depthMeters: 0.082,
          thicknessMeters: 0.034,
          shape: lod === 2 ? 'rectangle' : 'round',
          bevelMeters: lod === 2 ? 0 : 0.002,
          lod: 2,
          style,
          yBottomMeters: hubTopY - 0.018,
        }),
        0,
        0,
        yokeZ,
      ),
      buildStrutMesh({
        start: [0, hubTopY, yokeZ],
        end: [0, yokeY, yokeZ],
        widthMeters: 0.036,
        depthMeters: 0.026,
        isRound: false,
        lod: legLod,
        style,
      }),
      buildUprightPanel(0.16, 0.11, 0.016, 0, yokeY, rearHousingZ - 0.018, 0.002, 2, style, 0.01),
    );

    // Lower triangular steel brace collar & rear leg cable management clip (LOD < 2)
    if (lod < 2) {
      const braceFrac = 0.36;
      const braceY = hubTopY * braceFrac;
      const lerpLeg = (pt: readonly [number, number]): readonly [number, number] => [
        pt[0] * (1 - braceFrac * 0.86),
        yokeZ + (pt[1] - yokeZ) * (1 - braceFrac * 0.92),
      ];
      const pL = lerpLeg(ptL);
      const pR = lerpLeg(ptR);
      const pB = lerpLeg(ptB);
      const bracePairs = [
        [pL, pR],
        [pR, pB],
        [pB, pL],
      ] as const;
      for (const [a, b] of bracePairs) {
        bezelParts.push(
          buildStrutMesh({
            start: [a[0], braceY, a[1]],
            end: [b[0], braceY, b[1]],
            widthMeters: 0.01,
            depthMeters: 0.01,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
      if (lod === 0) {
        bezelParts.push(
          buildUprightPanel(0.02, 0.024, 0.02, 0, braceY * 1.18, yokeZ - rearLegZ * 0.56, 0.001, 2, style),
        );
      }
    }
  } else {
    // 'feet': Sleek tapered cast-metal V-blades ending in horizontal floor foot pads at Y = 0
    const footX = Math.max(0.16, halfChassisW * 0.68);
    const footSpreadZ = Math.max(0.115, Math.min(0.18, params.bodyDepthMeters * 0.38 + 0.095));
    const padH = 0.012;
    footMinX = -footX - 0.025;
    footMaxX = footX + 0.025;
    footMinZ = centerOfMassZ - footSpreadZ - 0.02;
    footMaxZ = centerOfMassZ + footSpreadZ + 0.02;

    for (const sx of [-1, 1] as const) {
      const topAnchorX = sx * footX * 0.9;
      // Front & rear splayed blade legs seated squarely atop foot pads so Y never dips below 0
      accentParts.push(
        buildStrutMesh({
          start: [sx * footX, padH, centerOfMassZ - footSpreadZ],
          end: [topAnchorX, baseClearance + 0.008, centerOfMassZ],
          widthMeters: 0.018,
          isRound: false,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
        buildStrutMesh({
          start: [sx * footX, padH, centerOfMassZ + footSpreadZ],
          end: [topAnchorX, baseClearance + 0.008, centerOfMassZ],
          widthMeters: 0.018,
          isRound: false,
          lod: lod === 2 ? 2 : 1,
          style,
        }),
        // Horizontal resting foot pads strictly at Y = 0
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.034,
            depthMeters: 0.044,
            thicknessMeters: padH,
            shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
            cornerRadiusMeters: 0.006,
            bevelMeters: lod === 2 ? 0 : 0.001,
            lod: 2,
            style,
            yBottomMeters: 0,
          }),
          sx * footX,
          0,
          centerOfMassZ - footSpreadZ,
        ),
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: 0.034,
            depthMeters: 0.044,
            thicknessMeters: padH,
            shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
            cornerRadiusMeters: 0.006,
            bevelMeters: lod === 2 ? 0 : 0.001,
            lod: 2,
            style,
            yBottomMeters: 0,
          }),
          sx * footX,
          0,
          centerOfMassZ + footSpreadZ,
        ),
      );
    }
  }

  // 7. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2 && !isSpace) {
    const trimW = Math.max(0.007, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.009));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: bezelOuterW + 0.008,
          spanMeters: chassisOuterH + 0.008,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.012,
          cornerRadiusMeters: isCrt ? 0.02 : 0.01,
          orientation: 'xy',
          lod,
          style,
        }),
        screenCenterX,
        chassisCenterY,
        frontBezelZ - 0.002,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.018,
      slotWidthMeters: 0.005,
      slotDepthMeters: 0.004,
      spacingMeters: 0.008,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripY = chassisBotY + bottomBezel * 0.48;
    const stripZ = frontBezelZ + 0.002;
    builder.addPart({
      partId: 'atompunk-tv-pocket',
      parentId: 'tv-bezel',
      label: 'Atompunk TV Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, screenCenterX, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-tv-lenses',
      parentId: 'tv-bezel',
      label: 'Atompunk TV Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, screenCenterX, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, screenCenterX, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    // Riveted brass cabinet brackets on wooden vintage-console or crt-box
    if (lod === 0 && (isConsole || params.tvType === 'crt-box')) {
      accentParts.push(
        translateMesh(
          buildRivetedCornerBracketsMesh({
            widthMeters: chassisOuterW,
            heightMeters: chassisOuterH,
            depthMeters: params.bodyDepthMeters * 0.52,
            yBottomMeters: chassisBotY,
            bracketLengthMeters: 0.065,
            thicknessMeters: 0.005,
            includeBottom: true,
            includeTop: true,
          }),
          0,
          0,
          backBezelZ - params.bodyDepthMeters * 0.26,
        ),
      );
    }

    // Caged glowing Edison vacuum tube perched cleanly atop the TV housing
    if (isCrt) {
      const edison = buildEdisonFilamentTubeMesh({
        radiusMeters: 0.016,
        heightMeters: 0.068,
        lod: 1,
        style,
      });
      const tubeX = isConsole ? halfChassisW - speakerColW * 0.5 : halfChassisW * 0.45;
      const tubeY = chassisTopY + (isConsole ? 0.008 : 0);
      const tubeZ = backBezelZ - Math.min(0.08, params.bodyDepthMeters * 0.24);
      accentParts.push(translateMesh(edison.hardwareMesh, tubeX, tubeY, tubeZ));
      builder.addPart({
        partId: 'steampunk-tv-edison-glow',
        parentId: 'tv-chassis',
        label: 'Steampunk Vacuum Tube Filament',
        materialSlot: 'accent',
        material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
        mesh: translateMesh(edison.glowMesh, tubeX, tubeY, tubeZ),
      });
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.03, Math.min(0.06, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.044)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.01,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      const gearX = halfChassisW + 0.012;
      const gearY = screenCenterY;
      const gearZ = backBezelZ - Math.min(0.08, params.bodyDepthMeters * 0.28);
      accentParts.push(
        translateMesh(gear, gearX, gearY, gearZ),
        buildStrutMesh({
          start: [halfChassisW - 0.006, gearY, gearZ],
          end: [gearX + 0.006, gearY, gearZ],
          widthMeters: 0.014,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.016, Math.min(0.032, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.022)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.014,
        includeStem: false,
        lod: 1,
        style,
      });
      const gaugeX = isConsole ? halfChassisW - speakerColW * 0.5 : screenCenterX + screenW * 0.34;
      const gaugeY = isConsole ? chassisBotY + chassisOuterH * 0.42 : chassisBotY + bottomBezel * 0.5;
      const gaugeZ = frontBezelZ + 0.005;
      accentParts.push(translateMesh(gauge.housingMesh, gaugeX, gaugeY, gaugeZ));
      builder.addPart({
        partId: 'steampunk-tv-gauge-dial',
        parentId: 'tv-bezel',
        label: 'Victorian TV Pressure Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugeX, gaugeY, gaugeZ),
      });
    }

    const tubeEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (tubeEnabled) {
      const pipeX = -halfChassisW - 0.01;
      const pipeZ = backBezelZ - Math.min(0.06, params.bodyDepthMeters * 0.35);
      accentParts.push(
        buildTubeComponent({
          points: [
            [pipeX + 0.012, chassisBotY + 0.05, pipeZ],
            [pipeX - 0.02, chassisBotY + 0.05, pipeZ],
            [pipeX - 0.02, chassisTopY - 0.05, pipeZ],
            [pipeX + 0.012, chassisTopY - 0.05, pipeZ],
          ],
          pipeRadiusMeters: 0.008,
          addEndCollars: true,
          lod: 1,
          style,
        }),
      );
    }
  }

  builder.addPart({
    partId: 'tv-chassis',
    parentId: null,
    label: 'Television Chassis & Rear Funnel',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  builder.addPart({
    partId: 'tv-bezel',
    parentId: 'tv-chassis',
    label: 'Screen Bezel Frame',
    materialSlot: 'bezel',
    material: materials.bezel,
    mesh: mergeMeshes(bezelParts),
  });

  builder.addPart({
    partId: 'tv-screen',
    parentId: 'tv-bezel',
    label: 'Television Display Panel',
    materialSlot: 'screen',
    material: materials.screen,
    mesh: screenMesh,
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'tv-stand-and-hardware',
      parentId: 'tv-chassis',
      label: 'Stand, Mount, Antenna & Hardware',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  // 8. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'front-bezel',
    ownerPartId: 'tv-bezel',
    socketType: 'surface',
    position: [screenCenterX, chassisBotY + bottomBezel * 0.5, frontBezelZ],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'tv-chassis',
    socketType: 'socket',
    position: [halfChassisW, screenCenterY, backBezelZ - params.bodyDepthMeters * 0.3],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'tube'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [footMinX, 0, footMinZ],
      [footMaxX, 0, footMinZ],
      [footMaxX, 0, footMaxZ],
      [footMinX, 0, footMaxZ],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  if (isCrt) {
    builder.addSupportSurface({
      id: 'top-housing',
      polygon: [
        [-halfChassisW * 0.85, chassisTopY, backBezelZ - params.bodyDepthMeters * 0.4],
        [halfChassisW * 0.85, chassisTopY, backBezelZ - params.bodyDepthMeters * 0.4],
        [halfChassisW * 0.85, chassisTopY, backBezelZ],
        [-halfChassisW * 0.85, chassisTopY, backBezelZ],
      ],
      normal: [0, 1, 0],
      elevationMeters: chassisTopY,
    });
  }

  if (params.mountStyle === 'wall-mount') {
    builder.addConnector({
      id: 'wall-mount',
      type: 'surface',
      position: [0, screenCenterY, rearHousingZ - 0.056],
      rotation: [0, Math.PI, 0],
      normal: [0, 0, -1],
      compatibleTags: ['wall', 'living-room', 'interior'],
    });
  } else {
    builder.addConnector({
      id: 'floor-mount',
      type: 'surface',
      position: [0, 0, centerOfMassZ],
      rotation: [0, 0, 0],
      normal: [0, -1, 0],
      compatibleTags: ['tabletop', 'console', 'floor', 'living-room', 'interior'],
    });
  }

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}

function bevelDepthOrZero(bezelDepth: number, overhang: number): number {
  return Math.max(0, bezelDepth + overhang);
}
