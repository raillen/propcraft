import {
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
  LAPTOP_DEFAULT_PARAMETERS,
  LAPTOP_GENERATOR_ID,
  LAPTOP_GENERATOR_VERSION,
  computeLaptopScreenDimensions,
  type LaptopParameters,
} from '../../../model/families/electronics/laptop';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import {
  buildBezelFrameRails,
  buildBoxPanel,
  buildFlatScreenPlane,
  buildUprightPanel,
} from '../monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildDomedButtonMesh, buildLevelingGlideMesh } from '../../shared/detail-primitives';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function resolveScreenBaseColor(p: LaptopParameters): string {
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

function resolveScreenEmissive(p: LaptopParameters): number {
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

function createLaptopMaterials(recipe: AssetRecipe<LaptopParameters>): {
  readonly body: PartMaterialSpec;
  readonly keycap: PartMaterialSpec;
  readonly screen: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly backlight: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(recipe.seed, LAPTOP_GENERATOR_ID, LAPTOP_GENERATOR_VERSION, 'body');
  const keySeed = deriveSubSeedInt(recipe.seed, LAPTOP_GENERATOR_ID, LAPTOP_GENERATOR_VERSION, 'keycap');
  const screenSeed = deriveSubSeedInt(recipe.seed, LAPTOP_GENERATOR_ID, LAPTOP_GENERATOR_VERSION, 'screen');
  const accentSeed = deriveSubSeedInt(recipe.seed, LAPTOP_GENERATOR_ID, LAPTOP_GENERATOR_VERSION, 'accent');

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.18, p.roughness * 0.85) : p.roughness,
    metalness:
      p.bodyMaterial === 'metal-chrome'
        ? 0.94
        : p.bodyMaterial.startsWith('metal-')
          ? 0.84
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial.startsWith('metal-') ? p.wearRatio * 0.15 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: bodySeed,
  };

  const rawKeycap: PartMaterialSpec = {
    preset: p.keycapMaterial,
    baseColor: p.keycapColor,
    roughness: Math.max(0.26, p.roughness * 1.05),
    metalness: p.keycapMaterial === 'fantasy-ornate' || p.keycapMaterial.startsWith('metal-') ? 0.78 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.65,
    rust: 0.0,
    colorVariation: p.colorVariation * 0.5,
    finish: 'matte',
    grainDirection: 'horizontal',
    tintSeed: keySeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness: p.accentMaterial === 'metal-chrome' ? 0.14 : Math.max(0.22, p.roughness * 0.78),
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.85
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.5,
    rust: p.wearRatio * 0.12,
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
      defaultBaseColor: LAPTOP_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: LAPTOP_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: LAPTOP_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: LAPTOP_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: LAPTOP_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: LAPTOP_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const keycap = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawKeycap, {
      defaultBaseColor: LAPTOP_DEFAULT_PARAMETERS.keycapColor,
      defaultWear: LAPTOP_DEFAULT_PARAMETERS.wearRatio * 0.65,
      defaultRoughness: LAPTOP_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'keycap'),
    }),
    {
      defaultBaseColor: LAPTOP_DEFAULT_PARAMETERS.keycapColor,
      defaultWear: LAPTOP_DEFAULT_PARAMETERS.wearRatio * 0.65,
      defaultRoughness: LAPTOP_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'keycap') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: LAPTOP_DEFAULT_PARAMETERS.accentColor,
      defaultWear: LAPTOP_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: LAPTOP_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: LAPTOP_DEFAULT_PARAMETERS.accentColor,
      defaultWear: LAPTOP_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: LAPTOP_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const screen = harmonizeRetroFuturistMaterial(designStyle, 'cosmos-screen', rawScreen, {
    defaultBaseColor: resolveScreenBaseColor(p),
    defaultWear: 0,
    defaultRoughness: 0.12,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'screen'),
  });

  const isGaming = p.laptopType === 'gaming';
  const rawBacklight: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: isGaming ? '#0ea5e9' : '#c7d6ef',
    roughness: 0.45,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'matte',
    screenPattern: 'solid-color',
    emissiveIntensity: 0.44,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const backlight = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawBacklight, {
    defaultBaseColor: isGaming ? '#0ea5e9' : '#c7d6ef',
    defaultWear: 0,
    defaultRoughness: 0.45,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
  });

  return { body, keycap, screen, accent, backlight };
}

export function generateLaptopAsset(recipe: AssetRecipe<LaptopParameters>): AssetResult<LaptopParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isGaming = params.laptopType === 'gaming';
  const isRetro90s = params.laptopType === 'retro-chunky';
  const isRugged = params.laptopType === 'rugged-field';
  const isConvertible = params.laptopType === 'convertible-2in1';
  const isSlimWedge = params.laptopType === 'ultrabook' || isConvertible;
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : isRetro90s || isRugged ? 0.0024 : 0.0018;

  const { screenWidthMeters: screenW, screenHeightMeters: screenH } = computeLaptopScreenDimensions(
    params.laptopType,
    params.diagonalInches,
  );

  // Lid framing dimensions around screen aperture
  const sideBezel = isRetro90s ? 0.016 : isRugged ? 0.015 : isGaming ? 0.009 : isConvertible ? 0.0055 : 0.007;
  const topBezel = isRetro90s ? 0.018 : isRugged ? 0.016 : 0.011;
  const botBezel = isRetro90s ? 0.028 : isRugged ? 0.024 : 0.02;

  const lidW = screenW + sideBezel * 2;
  const lidH = screenH + topBezel + botBezel;
  const lidBackT = isRetro90s ? 0.0085 : isRugged ? 0.0095 : isGaming ? 0.0055 : 0.0038;
  const lidBezelT = isRetro90s || isRugged ? 0.0035 : 0.0022;

  // Base chassis footprint
  const gamingRearBustle = isGaming ? 0.028 : 0;
  const deckW = lidW + (isGaming ? 0.008 : isRugged ? 0.012 : 0);
  const deckD = lidH + gamingRearBustle + (isRugged ? 0.01 : 0);
  const halfW = deckW * 0.5;
  const halfD = deckD * 0.5;

  const footH = isRugged ? 0.0035 : 0.0025;
  const baseBotY = footH;
  const baseT = params.baseThicknessMeters;
  const baseTopY = baseBotY + baseT;
  const cornerR = isPs1 || lod === 2 ? 0 : isRetro90s ? 0.007 : isRugged ? 0.01 : 0.013;

  // Hinge pivot line near rear (-Z) of the deck
  const rearDeckZ = -halfD;
  const frontDeckZ = halfD;
  const hingeZ = rearDeckZ + gamingRearBustle + Math.max(0.012, lidBackT + 0.005);
  const hingeY = baseTopY + lidBezelT + 0.0015;

  const builder = createAssemblyBuilder();
  const materials = createLaptopMaterials(recipe);
  const accentSeed = deriveSubSeedInt(recipe.seed, LAPTOP_GENERATOR_ID, LAPTOP_GENERATOR_VERSION, 'accent');

  const bodyParts: MeshData[] = [];
  const keycapParts: MeshData[] = [];
  const accentParts: MeshData[] = [];

  // 1. Lower base chassis deck & 4 rubber resting feet strictly grounded at Y = 0
  if (isSlimWedge && lod < 2) {
    // Stepped tapered unibody skirt + upper palmrest deck
    const upperT = baseT * 0.66;
    const lowerT = baseT - upperT;
    bodyParts.push(
      buildExtrudedPanelMesh({
        shape: 'rounded-rectangle',
        widthMeters: deckW - 0.012,
        depthMeters: deckD - 0.01,
        thicknessMeters: lowerT + 0.001,
        cornerRadiusMeters: Math.max(0.004, cornerR * 0.7),
        bevelMeters: bevel * 0.6,
        lod,
        style,
        yBottomMeters: baseBotY,
      }),
      buildExtrudedPanelMesh({
        shape: 'rounded-rectangle',
        widthMeters: deckW,
        depthMeters: deckD,
        thicknessMeters: upperT,
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel,
        lod,
        style,
        yBottomMeters: baseBotY + lowerT,
      }),
    );
    // Front recessed thumb-opening scoop notch
    keycapParts.push(
      buildBoxPanel(0.058, 0.0032, 0.005, 0, baseTopY - 0.0014, frontDeckZ - 0.001, 0, 2, style),
    );
  } else {
    bodyParts.push(
      buildExtrudedPanelMesh({
        shape: cornerR > 0 ? 'rounded-rectangle' : 'rectangle',
        widthMeters: deckW,
        depthMeters: deckD,
        thicknessMeters: baseT,
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel,
        lod,
        style,
        yBottomMeters: baseBotY,
      }),
    );
  }

  // Front clasp latch (90s retro & rugged field)
  if ((isRetro90s || isRugged) && lod < 2) {
    accentParts.push(
      buildBoxPanel(
        isRugged ? 0.048 : 0.036,
        baseT * 0.44,
        0.006,
        0,
        baseTopY - baseT * 0.28,
        frontDeckZ + 0.0015,
        0,
        2,
        style,
      ),
    );
  }

  // Rugged-field armored bumpers & integrated front carry handle
  if (isRugged) {
    if (lod < 2) {
      const bumperW = 0.026;
      const bumperD = 0.026;
      const bumperH = baseT + 0.003;
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          keycapParts.push(
            buildBoxPanel(
              bumperW,
              bumperH,
              bumperD,
              sx * (halfW - bumperW * 0.36),
              baseBotY + baseT * 0.5,
              sz * (halfD - bumperD * 0.36),
              0.002,
              2,
              style,
            ),
          );
        }
      }
      // Heavy front carry handle brackets & tubular grip
      const handleSpan = deckW * 0.44;
      const handleOut = 0.034;
      const handleY = baseBotY + baseT * 0.5;
      for (const sx of [-1, 1] as const) {
        accentParts.push(
          buildBoxPanel(0.016, baseT * 0.55, 0.012, sx * handleSpan * 0.5, handleY, frontDeckZ + 0.004, 0, 2, style),
        );
      }
      const handlePath = buildFilletedPolyline({
        points: [
          [-handleSpan * 0.5, handleY, frontDeckZ + 0.005],
          [-handleSpan * 0.5, handleY, frontDeckZ + handleOut],
          [handleSpan * 0.5, handleY, frontDeckZ + handleOut],
          [handleSpan * 0.5, handleY, frontDeckZ + 0.005],
        ],
        bendRadiusMeters: 0.01,
        segmentsPerBend: lod === 0 ? 3 : 1,
      });
      accentParts.push(
        buildSweepTubeMesh({
          path: handlePath,
          radiusXMeters: 0.0058,
          crossSection: 'round',
          capEnds: true,
          lod: lod === 0 ? 1 : 2,
          style,
        }),
      );
    } else {
      // Lightweight LOD2 carry handle block
      accentParts.push(
        buildBoxPanel(deckW * 0.42, 0.01, 0.028, 0, baseBotY + baseT * 0.5, frontDeckZ + 0.014, 0, 2, style),
      );
    }
  }

  // 4 resting rubber feet at Y = 0..footH
  const footInsetX = Math.max(0.02, halfW - 0.028);
  const footInsetZ = Math.max(0.02, halfD - 0.026);
  for (const fx of [-footInsetX, footInsetX] as const) {
    for (const fz of [-footInsetZ, footInsetZ] as const) {
      if (lod < 2 && !isPs1) {
        accentParts.push(
          translateMesh(
            buildLevelingGlideMesh({
              radiusMeters: isRugged ? 0.011 : 0.009,
              heightMeters: footH,
              lod: 2,
              style,
            }),
            fx,
            0,
            fz,
          ),
        );
      } else {
        accentParts.push(
          translateMesh(
            buildExtrudedPanelMesh({
              shape: lod === 2 ? 'rectangle' : 'round',
              widthMeters: isRugged ? 0.022 : 0.018,
              depthMeters: isRugged ? 0.022 : 0.018,
              thicknessMeters: footH,
              bevelMeters: 0,
              lod: 2,
              style,
              yBottomMeters: 0,
            }),
            fx,
            0,
            fz,
          ),
        );
      }
    }
  }

  // 2. Gaming rear thermal exhaust vents & retro drive/side I/O ports
  if (isGaming && lod < 2) {
    const finCount = lod === 0 ? 7 : 3;
    const ventGroupW = deckW * 0.34;
    for (const side of [-1, 1] as const) {
      // Outer recessed exhaust cowling frame
      keycapParts.push(
        buildBoxPanel(
          ventGroupW * 0.94,
          baseT * 0.72,
          0.006,
          side * (halfW * 0.42),
          baseBotY + baseT * 0.5,
          rearDeckZ + 0.0015,
          0,
          2,
          style,
        ),
      );
      for (let i = 0; i < finCount; i += 1) {
        const vx = side * (halfW * 0.42) + ((i - (finCount - 1) * 0.5) / finCount) * ventGroupW * 0.85;
        accentParts.push(
          buildBoxPanel(0.0035, baseT * 0.58, 0.009, vx, baseBotY + baseT * 0.5, rearDeckZ - 0.0005, 0, 2, style),
        );
      }
    }
    // Thin center rear accent light bar
    accentParts.push(
      buildBoxPanel(deckW * 0.24, 0.0035, 0.004, 0, baseBotY + baseT * 0.55, rearDeckZ - 0.001, 0, 2, style),
    );
  }

  if (lod === 0) {
    // Differentiated Side I/O: Left (-X) HDMI + twin USB-C/Thunderbolt; Right (+X) USB-A + SD slot / Audio jack
    const leftPorts = [
      { z: hingeZ + 0.042, w: 0.015, h: 0.005 },
      { z: hingeZ + 0.064, w: 0.009, h: 0.0032 },
      { z: hingeZ + 0.082, w: 0.009, h: 0.0032 },
    ] as const;
    for (const lp of leftPorts) {
      accentParts.push(
        buildBoxPanel(0.003, lp.h, lp.w, -halfW - 0.0005, baseBotY + baseT * 0.52, lp.z, 0, 2, style),
      );
    }
    if (isRetro90s) {
      // 3.5" floppy / CD-ROM bezel slot on right flank
      accentParts.push(
        buildBoxPanel(0.0035, baseT * 0.36, 0.088, halfW + 0.0005, baseBotY + baseT * 0.48, hingeZ + 0.1, 0, 2, style),
      );
    } else if (isRugged) {
      // Waterproof sealed rubber port cover flaps on both flanks
      keycapParts.push(
        buildBoxPanel(0.0045, baseT * 0.52, 0.072, -halfW - 0.001, baseBotY + baseT * 0.5, hingeZ + 0.07, 0, 2, style),
        buildBoxPanel(0.0045, baseT * 0.52, 0.056, halfW + 0.001, baseBotY + baseT * 0.5, hingeZ + 0.065, 0, 2, style),
      );
    } else {
      accentParts.push(
        buildBoxPanel(0.003, 0.0045, 0.014, halfW + 0.0005, baseBotY + baseT * 0.52, hingeZ + 0.052, 0, 2, style),
        buildBoxPanel(0.003, 0.0036, 0.004, halfW + 0.0005, baseBotY + baseT * 0.52, hingeZ + 0.074, 0, 2, style),
      );
    }

    // Bottom chassis cooling intake grille louver ribs at LOD0 (strictly at baseBotY = footH > 0)
    if (!isRetro90s) {
      const ventW = deckW * 0.46;
      const ventZ = hingeZ + (frontDeckZ - hingeZ) * 0.28;
      for (let v = 0; v < 4; v += 1) {
        keycapParts.push(
          buildBoxPanel(ventW, 0.0012, 0.004, 0, baseBotY - 0.0003, ventZ + (v - 1.5) * 0.008, 0, 2, style),
        );
      }
    }
  }

  // Optional docked active stylus along right rail
  if (params.hasStylus && !isRetro90s && lod < 2) {
    const penLen = Math.min(0.135, deckD * 0.52);
    const penZ = hingeZ + (frontDeckZ - hingeZ) * 0.52;
    const penX = halfW + 0.0045;
    const penY = baseBotY + baseT * 0.56;
    const penMesh = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -penLen * 0.5, radius: 0.0034 },
          { y: penLen * 0.38, radius: 0.0036 },
          { y: penLen * 0.5, radius: 0.0008 },
        ],
        radialSegments: lod === 0 ? 8 : 6,
        capBottom: true,
        capTop: true,
      }),
      Math.PI * 0.5,
      0,
      0,
    );
    accentParts.push(translateMesh(penMesh, penX, penY, penZ));
    // Twin magnetic cradle clips
    keycapParts.push(
      buildBoxPanel(0.005, 0.008, 0.008, halfW + 0.0015, penY, penZ - penLen * 0.28, 0, 2, style),
      buildBoxPanel(0.005, 0.008, 0.008, halfW + 0.0015, penY, penZ + penLen * 0.24, 0, 2, style),
    );
  }

  // 3. Keyboard deck (recessed well plate + keycaps + speakers + touchpad)
  const usableDeckD = frontDeckZ - hingeZ;
  const hasNumpad = params.keyboardLayout === 'full-numpad';
  const sideSpeakers = params.hasSpeakerGrilles && !hasNumpad && isSlimWedge;
  const kbdMarginX = Math.max(sideSpeakers ? 0.03 : 0.018, deckW * (sideSpeakers ? 0.1 : 0.065));
  const kbdW = deckW - kbdMarginX * 2;
  const kbdD = usableDeckD * (params.hasTouchpad ? 0.51 : 0.7);
  const kbdCenterZ = hingeZ + Math.max(0.024, usableDeckD * 0.11) + kbdD * 0.5;

  // Dark keyboard well tray sitting flush on deck top + recessed backlit keybed strictly beneath keycaps
  keycapParts.push(
    translateMesh(
      buildExtrudedPanelMesh({
        shape: 'rectangle',
        widthMeters: kbdW + 0.006,
        depthMeters: kbdD + 0.006,
        thicknessMeters: 0.0008,
        bevelMeters: 0,
        lod: 2,
        style,
        yBottomMeters: baseTopY + 0.0001,
      }),
      0,
      0,
      kbdCenterZ,
    ),
  );
  if (params.hasKeyboardBacklight && !isRetro90s && lod < 2) {
    builder.addPart({
      partId: 'laptop-keyboard-backlight',
      parentId: 'laptop-keyboard',
      label: 'Keyboard Keybed Backlight Glow',
      materialSlot: 'accent',
      material: materials.backlight,
      mesh: translateMesh(
        buildExtrudedPanelMesh({
          shape: 'rectangle',
          widthMeters: kbdW * 0.99,
          depthMeters: kbdD * 0.98,
          thicknessMeters: 0.0006,
          bevelMeters: 0,
          lod: 2,
          style,
          yBottomMeters: baseTopY + 0.0006,
        }),
        0,
        0,
        kbdCenterZ,
      ),
    });
  }

  // Speaker grilles & deck power button
  if (params.hasSpeakerGrilles && lod < 2) {
    const slotBars = lod === 0 ? 4 : 2;
    if (sideSpeakers) {
      const spkW = Math.max(0.012, kbdMarginX * 0.55);
      for (const sx of [-1, 1] as const) {
        const spkX = sx * (kbdW * 0.5 + 0.006 + spkW * 0.5);
        keycapParts.push(
          buildBoxPanel(spkW, 0.0012, kbdD * 0.9, spkX, baseTopY + 0.0005, kbdCenterZ, 0, 2, style),
        );
        for (let b = 0; b < slotBars; b += 1) {
          const bx = spkX + ((b + 0.5) / slotBars - 0.5) * spkW * 0.72;
          accentParts.push(
            buildBoxPanel(0.0016, 0.0014, kbdD * 0.84, bx, baseTopY + 0.0007, kbdCenterZ, 0, 2, style),
          );
        }
      }
    } else {
      // Top stereo speaker bar above keyboard deck + power button
      const barZ = hingeZ + Math.max(0.012, (kbdCenterZ - kbdD * 0.5 - hingeZ) * 0.5);
      const barW = kbdW * 0.72;
      keycapParts.push(
        buildBoxPanel(barW, 0.0014, 0.01, -kbdW * 0.06, baseTopY + 0.0005, barZ, 0, 2, style),
      );
      for (let b = 0; b < 3; b += 1) {
        accentParts.push(
          buildBoxPanel(barW * 0.94, 0.0016, 0.0018, -kbdW * 0.06, baseTopY + 0.0007, barZ + (b - 1) * 0.0028, 0, 2, style),
        );
      }
      // Power button accent cap to right of speaker bar
      accentParts.push(
        buildBoxPanel(0.012, 0.002, 0.008, kbdW * 0.44, baseTopY + 0.0008, barZ, 0, 2, style),
      );
    }
  }

  const keyHeight = 0.0026;
  const keyBaseY = baseTopY + 0.0011;
  if (lod === 0) {
    const mainW = hasNumpad ? kbdW * 0.77 : kbdW;
    const mainLeftX = -kbdW * 0.5;
    const mainCenterX = mainLeftX + mainW * 0.5;
    const rowCount = 5;
    const colCount = 12;
    const rowGap = 0.0022;
    const colGap = 0.0022;
    const cellD = (kbdD - rowGap * (rowCount - 1)) / rowCount;
    const cellW = (mainW - colGap * (colCount - 1)) / colCount;

    for (let r = 0; r < rowCount; r += 1) {
      const kz = kbdCenterZ - kbdD * 0.5 + cellD * 0.5 + r * (cellD + rowGap);
      if (r === rowCount - 1) {
        // Bottom modifier + wide Spacebar row
        const segments = [
          { wRatio: 1.5, xOff: -mainW * 0.42 },
          { wRatio: 1.2, xOff: -mainW * 0.28 },
          { wRatio: 4.8, xOff: 0.0 },
          { wRatio: 1.2, xOff: mainW * 0.28 },
          { wRatio: 1.5, xOff: mainW * 0.42 },
        ] as const;
        for (const seg of segments) {
          keycapParts.push(
            buildBoxPanel(
              Math.min(mainW * 0.42, cellW * seg.wRatio),
              keyHeight,
              cellD,
              mainCenterX + seg.xOff,
              keyBaseY + keyHeight * 0.5,
              kz,
              0,
              2,
              style,
            ),
          );
        }
      } else {
        for (let c = 0; c < colCount; c += 1) {
          const kx = mainLeftX + cellW * 0.5 + c * (cellW + colGap);
          const isWasdKey =
            isGaming && ((r === 1 && c === 2) || (r === 2 && (c === 1 || c === 2 || c === 3)));
          const targetBucket = isWasdKey ? accentParts : keycapParts;
          targetBucket.push(
            buildBoxPanel(
              cellW,
              keyHeight,
              cellD,
              kx,
              keyBaseY + keyHeight * 0.5,
              kz,
              0,
              2,
              style,
            ),
          );
        }
      }
    }

    // TrackPoint pointing stick on 90s retro and rugged field notebooks
    if (isRetro90s || isRugged) {
      const tpX = mainLeftX + cellW * 6.45;
      const tpZ = kbdCenterZ - kbdD * 0.5 + cellD * 2.5 + 2 * rowGap;
      accentParts.push(
        !isPs1
          ? translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.0036,
                thicknessMeters: 0.0036,
                axis: 'y',
                lod: 2,
                style,
              }),
              tpX,
              keyBaseY + keyHeight - 0.0004,
              tpZ,
            )
          : buildBoxPanel(0.006, 0.0036, 0.006, tpX, keyBaseY + keyHeight + 0.001, tpZ, 0, 2, style),
      );
    }

    if (hasNumpad) {
      const numGap = 0.007;
      const numW = kbdW - mainW - numGap;
      const numLeftX = mainLeftX + mainW + numGap;
      const numCols = 4;
      const numCellW = (numW - colGap * (numCols - 1)) / numCols;
      for (let r = 0; r < rowCount; r += 1) {
        const kz = kbdCenterZ - kbdD * 0.5 + cellD * 0.5 + r * (cellD + rowGap);
        for (let c = 0; c < numCols; c += 1) {
          const kx = numLeftX + numCellW * 0.5 + c * (numCellW + colGap);
          keycapParts.push(
            buildBoxPanel(
              numCellW,
              keyHeight,
              cellD,
              kx,
              keyBaseY + keyHeight * 0.5,
              kz,
              0,
              2,
              style,
            ),
          );
        }
      }
    }
  } else if (lod === 1) {
    // 5 streamlined horizontal keycap strips at LOD1
    const rowCount = 5;
    const rowGap = 0.003;
    const cellD = (kbdD - rowGap * (rowCount - 1)) / rowCount;
    for (let r = 0; r < rowCount; r += 1) {
      const kz = kbdCenterZ - kbdD * 0.5 + cellD * 0.5 + r * (cellD + rowGap);
      keycapParts.push(
        buildBoxPanel(kbdW, keyHeight, cellD, 0, keyBaseY + keyHeight * 0.5, kz, 0, 2, style),
      );
    }
  }

  // Precision Trackpad below spacebar on front palmrest (+ chamfer frame + physical buttons on retro/rugged)
  if (params.hasTouchpad) {
    const kbdFrontZ = kbdCenterZ + kbdD * 0.5;
    const padZoneD = frontDeckZ - kbdFrontZ;
    const padD = Math.max(0.034, padZoneD * 0.64);
    const padW = Math.min(0.128, Math.max(0.068, deckW * 0.34));
    const padZ = kbdFrontZ + padZoneD * 0.52;
    if (lod < 2) {
      keycapParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            shape: 'rectangle',
            widthMeters: padW + 0.004,
            depthMeters: padD + 0.004,
            thicknessMeters: 0.0006,
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: baseTopY + 0.0001,
          }),
          0,
          0,
          padZ,
        ),
      );
    }
    const builtPad = buildExtrudedPanelMesh({
      shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
      widthMeters: padW,
      depthMeters: padD,
      thicknessMeters: 0.0014,
      cornerRadiusMeters: 0.004,
      bevelMeters: 0,
      lod: 2,
      style,
      yBottomMeters: baseTopY + 0.0006,
    });
    accentParts.push(translateMesh(builtPad, 0, 0, padZ));

    if ((isRetro90s || isRugged) && lod < 2) {
      const btnW = padW * 0.46;
      const btnZ = padZ + padD * 0.5 + 0.0055;
      keycapParts.push(
        buildBoxPanel(btnW, 0.0022, 0.008, -padW * 0.25, baseTopY + 0.0008, btnZ, 0, 2, style),
        buildBoxPanel(btnW, 0.0022, 0.008, padW * 0.25, baseTopY + 0.0008, btnZ, 0, 2, style),
      );
    }
  }

  // Biometric fingerprint reader sensor pad on right palmrest (modern laptops, LOD < 2)
  if (!isRetro90s && lod < 2) {
    const fpX = Math.min(halfW - 0.024, deckW * 0.31);
    const fpZ = kbdCenterZ + kbdD * 0.5 + (frontDeckZ - (kbdCenterZ + kbdD * 0.5)) * 0.46;
    accentParts.push(
      buildBoxPanel(0.011, 0.0012, 0.011, fpX, baseTopY + 0.0004, fpZ, 0, 2, style),
    );
  }

  // 4. Twin Machined Rear Hinge Knuckles bridging base deck and lid
  const hingeR = Math.max(0.005, Math.min(0.009, baseT * 0.36));
  if (lod === 2) {
    const hingeW = deckW * 0.62;
    const rawBarrel = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -hingeW * 0.5, radius: hingeR },
          { y: hingeW * 0.5, radius: hingeR },
        ],
        radialSegments: 6,
        capBottom: true,
        capTop: true,
      }),
      0,
      0,
      Math.PI * 0.5,
    );
    accentParts.push(translateMesh(rawBarrel, 0, hingeY - 0.001, hingeZ));
  } else {
    const knuckleW = deckW * (isConvertible ? 0.16 : 0.2);
    const knuckleOffset = deckW * 0.26;
    for (const sx of [-1, 1] as const) {
      const rawKnuckle = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -knuckleW * 0.5, radius: hingeR },
            { y: knuckleW * 0.5, radius: hingeR },
          ],
          radialSegments: isConvertible ? 12 : 10,
          capBottom: true,
          capTop: true,
        }),
        0,
        0,
        Math.PI * 0.5,
      );
      accentParts.push(translateMesh(rawKnuckle, sx * knuckleOffset, hingeY - 0.001, hingeZ));
      if (isConvertible && lod === 0) {
        // Secondary outer clutch ring collar for 360-degree dual-axis articulation
        accentParts.push(
          translateMesh(rawKnuckle, sx * knuckleOffset, hingeY - 0.001, hingeZ - hingeR * 0.65),
        );
      }
    }
    // Dark recessed center hinge spine / rear air gap
    keycapParts.push(
      buildBoxPanel(deckW * 0.34, hingeR * 1.4, hingeR * 1.5, 0, hingeY - 0.001, hingeZ, 0, 2, style),
    );
  }

  // 5. Articulated Lid Assembly (local y in [0, lidH], z in [-lidBackT, +lidBezelT], rotated around hinge)
  const lidAngleRad = (params.lidAngleDegrees * Math.PI) / 180;
  const lidRx = Math.PI * 0.5 - lidAngleRad;
  const placeOnHinge = (mesh: MeshData): MeshData =>
    translateMesh(rotateMeshEulerXYZ(mesh, lidRx, 0, 0), 0, hingeY, hingeZ);

  const screenLocalCenterY = botBezel + screenH * 0.5;
  // Back outer aluminum/polymer lid shell (z in [-lidBackT, 0])
  const localLidShell = buildUprightPanel(
    lidW,
    lidH,
    lidBackT,
    0,
    lidH * 0.5,
    -lidBackT,
    bevel * 0.8,
    lod,
    style,
    cornerR,
  );
  bodyParts.push(placeOnHinge(localLidShell));

  // Outer lid details (centered machined emblem, gaming spine ribs, rugged lid armor + bumpers)
  if (lod < 2) {
    // Centered machined lid emblem/badge
    accentParts.push(
      placeOnHinge(
        buildUprightPanel(
          0.028,
          0.014,
          0.0016,
          0,
          lidH * 0.54,
          -lidBackT - 0.0014,
          0,
          2,
          style,
          0.004,
        ),
      ),
    );

    if (isGaming) {
      // Twin angled lid spine accent ribs
      for (const sx of [-1, 1] as const) {
        accentParts.push(
          placeOnHinge(
            buildBoxPanel(0.005, lidH * 0.68, 0.0024, sx * lidW * 0.24, lidH * 0.52, -lidBackT - 0.001, 0, 2, style),
          ),
        );
      }
    } else if (isRugged) {
      // Armored corrugated ribs across outer lid + 4 lid corner bumpers
      for (let r = -1; r <= 1; r += 1) {
        keycapParts.push(
          placeOnHinge(
            buildBoxPanel(0.014, lidH * 0.72, 0.003, r * lidW * 0.24, lidH * 0.52, -lidBackT - 0.0018, 0, 2, style),
          ),
        );
      }
      const lbW = 0.022;
      const lbH = 0.022;
      for (const sx of [-1, 1] as const) {
        for (const sy of [0, 1] as const) {
          keycapParts.push(
            placeOnHinge(
              buildBoxPanel(
                lbW,
                lbH,
                lidBackT + 0.005,
                sx * (lidW * 0.5 - lbW * 0.35),
                sy === 0 ? lbH * 0.45 : lidH - lbH * 0.45,
                -lidBackT * 0.5,
                0.0015,
                2,
                style,
              ),
            ),
          );
        }
      }
    }
  }

  // Inner bezel rails (z in [0, lidBezelT])
  const localBezel = buildBezelFrameRails(
    screenW,
    screenH,
    sideBezel,
    topBezel,
    botBezel,
    0,
    screenLocalCenterY,
    0,
    lidBezelT,
    0,
    lod,
    style,
  );
  keycapParts.push(placeOnHinge(localBezel));

  // Webcam lens bump, sliding physical privacy shutter & dual microphone pinholes on top bezel (LOD0/1)
  if (lod < 2) {
    accentParts.push(
      placeOnHinge(
        lod === 0 && !isPs1
          ? translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.003,
                thicknessMeters: 0.0018,
                axis: 'z',
                lod: 2,
                style,
              }),
              0,
              lidH - topBezel * 0.5,
              lidBezelT - 0.0002,
            )
          : buildBoxPanel(0.01, 0.0045, 0.002, 0, lidH - topBezel * 0.5, lidBezelT + 0.0005, 0, 2, style),
      ),
    );
    if (!isRetro90s) {
      if (lod === 0) {
        // Twin beamforming microphone pinhole bezel dots flanking webcam at close-up LOD0
        for (const mx of [-0.014, 0.014] as const) {
          accentParts.push(
            placeOnHinge(
              buildBoxPanel(0.0022, 0.0022, 0.0016, mx, lidH - topBezel * 0.5, lidBezelT + 0.0004, 0, 2, style),
            ),
          );
        }
      }
      if (params.hasPrivacyShutter) {
        keycapParts.push(
          placeOnHinge(
            buildBoxPanel(0.007, 0.0052, 0.0028, 0.003, lidH - topBezel * 0.5, lidBezelT + 0.0009, 0, 2, style),
          ),
        );
      }
    }
  }

  // Screen glass recessed inside bezel rails at local z = +0.0012 (facing +Z)
  const localScreen = buildFlatScreenPlane(
    screenW + 0.001,
    screenH + 0.001,
    0,
    screenLocalCenterY,
    Math.min(0.0014, lidBezelT * 0.55),
  );
  const screenMesh = placeOnHinge(localScreen);

  // 6. V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.005, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.007));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: deckW + 0.004,
          spanMeters: deckD + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: Math.max(0.006, baseT * 0.45),
          cornerRadiusMeters: Math.max(0.006, cornerR),
          orientation: 'xz',
          lod,
          style,
        }),
        0,
        baseBotY + baseT * 0.5,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.012,
      slotWidthMeters: 0.004,
      slotDepthMeters: 0.003,
      spacingMeters: 0.006,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripY = baseBotY + baseT * 0.5;
    const stripZ = frontDeckZ + 0.002;
    builder.addPart({
      partId: 'atompunk-laptop-pocket',
      parentId: 'laptop-base',
      label: 'Atompunk Laptop Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-laptop-lenses',
      parentId: 'laptop-base',
      label: 'Atompunk Laptop Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, 0, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0) {
      accentParts.push(
        translateMesh(
          buildRivetedCornerBracketsMesh({
            widthMeters: deckW,
            heightMeters: baseT,
            depthMeters: deckD,
            yBottomMeters: baseBotY,
            bracketLengthMeters: 0.028,
            thicknessMeters: 0.003,
            includeBottom: true,
            includeTop: true,
          }),
          0,
          0,
          0,
        ),
      );
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.014, Math.min(0.032, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.022)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.006,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, halfW + 0.004, hingeY, hingeZ));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.018, Math.min(0.024, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018)));
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.006,
        includeStem: false,
        lod: 1,
        style,
      });
      const gauge = rotateMeshEulerXYZ(dial.housingMesh, -Math.PI * 0.5, 0, 0);
      const gaugeDial = rotateMeshEulerXYZ(dial.dialMesh, -Math.PI * 0.5, 0, 0);
      const gx = -halfW + 0.036;
      const gz = hingeZ + 0.024;
      accentParts.push(translateMesh(gauge, gx, baseTopY + 0.002, gz));
      builder.addPart({
        partId: 'steampunk-laptop-gauge-dial',
        parentId: 'laptop-base',
        label: 'Victorian Boiler Pressure Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gaugeDial, gx, baseTopY + 0.002, gz),
      });
    }
  }

  builder.addPart({
    partId: 'laptop-base',
    parentId: null,
    label: 'Laptop Unibody Base & Lid Shell',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  builder.addPart({
    partId: 'laptop-keyboard',
    parentId: 'laptop-base',
    label: 'Keyboard Keycaps & Display Bezel',
    materialSlot: 'keycap',
    material: materials.keycap,
    mesh: mergeMeshes(keycapParts),
  });

  builder.addPart({
    partId: 'laptop-screen',
    parentId: 'laptop-keyboard',
    label: 'Laptop Display Panel',
    materialSlot: 'screen',
    material: materials.screen,
    mesh: screenMesh,
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'laptop-hinge-and-hardware',
      parentId: 'laptop-base',
      label: 'Hinge Knuckles, Touchpad, Ports, Stylus & Feet',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  // 7. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'hinge-deck',
    ownerPartId: 'laptop-base',
    socketType: 'surface',
    position: [0, baseTopY, hingeZ + 0.015],
    normal: [0, 1, 0],
    compatibleTags: ['light-strip', 'analog-dial', 'perimeter-trim'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'chassis-side',
    ownerPartId: 'laptop-base',
    socketType: 'socket',
    position: [halfW, baseTopY * 0.5, hingeZ],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'tube'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-halfW, 0, -halfD],
      [halfW, 0, -halfD],
      [halfW, 0, halfD],
      [-halfW, 0, halfD],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  builder.addSupportSurface({
    id: params.lidAngleDegrees <= 5 ? 'top-lid' : 'palm-rest',
    polygon: [
      [-halfW * 0.85, baseTopY, hingeZ + 0.04],
      [halfW * 0.85, baseTopY, hingeZ + 0.04],
      [halfW * 0.85, baseTopY, frontDeckZ - 0.01],
      [-halfW * 0.85, baseTopY, frontDeckZ - 0.01],
    ],
    normal: [0, 1, 0],
    elevationMeters: baseTopY + (params.lidAngleDegrees <= 5 ? lidBackT + lidBezelT : 0),
  });

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['desk', 'tabletop', 'interior'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
