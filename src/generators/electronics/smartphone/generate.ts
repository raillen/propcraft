import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  ArtisticStyleId,
  AssetLod,
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
} from '../../../model/assets/contract';
import {
  SMARTPHONE_DEFAULT_PARAMETERS,
  SMARTPHONE_GENERATOR_ID,
  SMARTPHONE_GENERATOR_VERSION,
  computeSmartphoneDimensions,
  type SmartphoneParameters,
} from '../../../model/families/electronics/smartphone';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import {
  buildBoxPanel,
  buildFlatScreenPlane,
  buildRoundedBezelFrame,
  buildUprightPanel,
} from '../monitor/screen-geometry';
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
import { buildDomedButtonMesh } from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function resolveScreenBaseColor(p: SmartphoneParameters): string {
  switch (p.screenState) {
    case 'broadcast-bars':
      return '#c4cbd4';
    case 'generic-ui':
      return '#264468';
    case 'phosphor-amber':
      return '#f5a028';
    case 'solid-color':
      return p.screenColor;
    case 'off':
    default:
      return p.screenColor || '#141a22';
  }
}

function resolveScreenEmissive(p: SmartphoneParameters): number {
  switch (p.screenState) {
    case 'off':
      return 0;
    case 'phosphor-amber':
      return 0.78;
    case 'broadcast-bars':
      return 0.58;
    case 'generic-ui':
      return 0.54;
    case 'solid-color':
      return 0.35;
    default:
      return 0;
  }
}

function createSmartphoneMaterials(recipe: AssetRecipe<SmartphoneParameters>): {
  readonly body: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly bezel: PartMaterialSpec;
  readonly screen: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    SMARTPHONE_GENERATOR_ID,
    SMARTPHONE_GENERATOR_VERSION,
    'body',
  );
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    SMARTPHONE_GENERATOR_ID,
    SMARTPHONE_GENERATOR_VERSION,
    'accent',
  );
  const bezelSeed = deriveSubSeedInt(
    recipe.seed,
    SMARTPHONE_GENERATOR_ID,
    SMARTPHONE_GENERATOR_VERSION,
    'bezel',
  );
  const screenSeed = deriveSubSeedInt(
    recipe.seed,
    SMARTPHONE_GENERATOR_ID,
    SMARTPHONE_GENERATOR_VERSION,
    'screen',
  );

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.18, p.roughness * 0.85) : p.roughness,
    metalness:
      p.bodyMaterial === 'metal-chrome'
        ? 0.94
        : p.bodyMaterial.startsWith('metal-')
          ? 0.82
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial.startsWith('metal-') ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'metal-chrome'
        ? 0.14
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? Math.max(0.2, p.roughness * 0.78)
          : p.roughness,
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.86
          : 0.04,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.5,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.12 : 0.0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const rawBezel: PartMaterialSpec = {
    preset: 'plastic-molded',
    baseColor: '#151920',
    roughness: 0.24,
    metalness: 0.06,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.3,
    rust: 0,
    colorVariation: 0.01,
    finish: 'satin',
    grainDirection: 'horizontal',
    tintSeed: bezelSeed,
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
          roughness: 0.1,
          metalness: 0.05,
          textureScale: 1.0,
          wear: p.wearRatio * 0.15,
          rust: 0,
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
      defaultBaseColor: SMARTPHONE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: SMARTPHONE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: SMARTPHONE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: SMARTPHONE_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: SMARTPHONE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: SMARTPHONE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: SMARTPHONE_DEFAULT_PARAMETERS.accentColor,
      defaultWear: SMARTPHONE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: SMARTPHONE_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: SMARTPHONE_DEFAULT_PARAMETERS.accentColor,
      defaultWear: SMARTPHONE_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: SMARTPHONE_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const bezel = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'dark-recess', rawBezel, {
      defaultBaseColor: '#151920',
      defaultWear: 0.02,
      defaultRoughness: 0.24,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'bezel'),
    }),
    {
      defaultBaseColor: '#151920',
      defaultWear: 0.02,
      defaultRoughness: 0.24,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'bezel') : undefined,
    },
  );

  const screen = harmonizeRetroFuturistMaterial(designStyle, 'cosmos-screen', rawScreen, {
    defaultBaseColor: resolveScreenBaseColor(p),
    defaultWear: 0,
    defaultRoughness: 0.1,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'screen'),
  });

  return { body, accent, bezel, screen };
}

function buildCameraLensCylinder(
  cx: number,
  cy: number,
  zRearFace: number,
  radius: number,
  protrusion: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const segs = lod === 2 || style === 'retro-ps1' ? 6 : lod === 1 ? 8 : 12;
  const profile =
    lod === 0 && style !== 'retro-ps1'
      ? [
          { y: 0, radius: radius * 1.06 },
          { y: protrusion * 0.72, radius: radius * 1.03 },
          { y: protrusion, radius: radius * 0.9 },
          { y: protrusion * 0.84, radius: radius * 0.72 },
          { y: protrusion * 1.08, radius: radius * 0.34 },
        ]
      : [
          { y: 0, radius: radius * 1.05 },
          { y: protrusion * 0.72, radius: radius * 1.02 },
          { y: protrusion, radius: radius * 0.86 },
        ];
  const raw = buildRevolutionSurfaceMesh({
    profile,
    radialSegments: segs,
    capBottom: true,
    capTop: true,
  });
  // Point along -Z
  return translateMesh(rotateMeshEulerXYZ(raw, -Math.PI * 0.5, 0, 0), cx, cy, zRearFace);
}

function buildRearCameraAssembly(
  p: SmartphoneParameters,
  phoneW: number,
  phoneH: number,
  zBackFace: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): { readonly island: MeshData | null; readonly lenses: MeshData | null } {
  if (lod === 2) {
    // Lightweight single rear bump at LOD2
    const islandW =
      p.cameraLayout === 'visor-bar'
        ? phoneW * 0.82
        : p.cameraLayout === 'circular-island'
          ? phoneW * 0.48
          : phoneW * 0.34;
    const islandH =
      p.cameraLayout === 'visor-bar'
        ? 0.016
        : p.cameraLayout === 'circular-island'
          ? phoneW * 0.48
          : phoneW * 0.32;
    const islandX =
      p.cameraLayout === 'visor-bar' || p.cameraLayout === 'circular-island' ? 0 : -phoneW * 0.22;
    const islandY = phoneH * 0.32;
    return {
      island: buildBoxPanel(islandW, islandH, 0.0022, islandX, islandY, zBackFace - 0.001, 0, 2, style),
      lenses: null,
    };
  }

  const isRugged = p.phoneStyle === 'rugged-armor';
  const lensParts: MeshData[] = [];
  let islandMesh: MeshData | null = null;
  const bumpDepth = isRugged ? 0.003 : 0.0022;

  if (p.cameraLayout === 'visor-bar') {
    const barW = phoneW * 0.86;
    const barH = 0.017;
    const barY = phoneH * 0.28;
    islandMesh = buildUprightPanel(
      barW,
      barH,
      bumpDepth + 0.0012,
      0,
      barY,
      zBackFace - bumpDepth - 0.0012,
      0.0008,
      lod,
      style,
      0.005,
    );
    lensParts.push(
      buildCameraLensCylinder(-barW * 0.26, barY, zBackFace - bumpDepth - 0.001, 0.0052, 0.0014, lod, style),
      buildCameraLensCylinder(-barW * 0.06, barY, zBackFace - bumpDepth - 0.001, 0.0052, 0.0014, lod, style),
      buildCameraLensCylinder(barW * 0.22, barY, zBackFace - bumpDepth - 0.001, 0.0028, 0.0008, lod, style),
    );
  } else if (p.cameraLayout === 'single-lens') {
    const cx = isRugged ? 0 : -phoneW * 0.24;
    const cy = phoneH * 0.32;
    islandMesh = buildUprightPanel(
      isRugged ? 0.024 : 0.018,
      isRugged ? 0.024 : 0.018,
      bumpDepth,
      cx,
      cy,
      zBackFace - bumpDepth,
      0.0008,
      lod,
      style,
      0.005,
    );
    lensParts.push(
      buildCameraLensCylinder(cx, cy, zBackFace - bumpDepth, 0.0056, 0.0016, lod, style),
    );
  } else if (p.cameraLayout === 'dual-vertical') {
    const cx = isRugged ? 0 : -phoneW * 0.24;
    const cy = phoneH * 0.3;
    const islW = 0.018;
    const islH = 0.032;
    islandMesh = buildUprightPanel(
      islW,
      islH,
      bumpDepth,
      cx,
      cy,
      zBackFace - bumpDepth,
      0.0008,
      lod,
      style,
      0.006,
    );
    lensParts.push(
      buildCameraLensCylinder(cx, cy + 0.0072, zBackFace - bumpDepth, 0.005, 0.0015, lod, style),
      buildCameraLensCylinder(cx, cy - 0.0072, zBackFace - bumpDepth, 0.005, 0.0015, lod, style),
    );
  } else if (p.cameraLayout === 'circular-island') {
    const cy = phoneH * 0.28;
    const plateR = Math.min(phoneW * 0.31, 0.022);
    const radialSegs = style === 'retro-ps1' ? 8 : lod === 1 ? 12 : 16;
    const rawPlateau = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: plateR },
        { y: bumpDepth + 0.0008, radius: plateR * 0.94 },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    islandMesh = translateMesh(rotateMeshEulerXYZ(rawPlateau, -Math.PI * 0.5, 0, 0), 0, cy, zBackFace);
    const ringZ = zBackFace - bumpDepth - 0.0008;
    lensParts.push(
      buildCameraLensCylinder(-plateR * 0.38, cy + plateR * 0.24, ringZ, 0.0052, 0.0014, lod, style),
      buildCameraLensCylinder(plateR * 0.38, cy + plateR * 0.24, ringZ, 0.0052, 0.0014, lod, style),
      buildCameraLensCylinder(0, cy - plateR * 0.36, ringZ, 0.0056, 0.0015, lod, style),
      buildCameraLensCylinder(0, cy + plateR * 0.56, ringZ, 0.0022, 0.0006, lod, style),
    );
  } else {
    // triple-matrix pro square plateau
    const cx = -phoneW * 0.21;
    const cy = phoneH * 0.31;
    const islW = 0.028;
    const islH = 0.029;
    islandMesh = buildUprightPanel(
      islW,
      islH,
      bumpDepth,
      cx,
      cy,
      zBackFace - bumpDepth,
      0.0008,
      lod,
      style,
      0.006,
    );
    lensParts.push(
      buildCameraLensCylinder(cx - 0.0058, cy + 0.006, zBackFace - bumpDepth, 0.005, 0.0016, lod, style),
      buildCameraLensCylinder(cx - 0.0058, cy - 0.006, zBackFace - bumpDepth, 0.005, 0.0016, lod, style),
      buildCameraLensCylinder(cx + 0.0062, cy, zBackFace - bumpDepth, 0.005, 0.0016, lod, style),
    );
    if (lod === 0 && style !== 'retro-ps1') {
      // Domed True-Tone LED flash & LiDAR scanner dots
      for (const fy of [cy + 0.0075, cy - 0.0075] as const) {
        lensParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildDomedButtonMesh({
                radiusMeters: 0.0022,
                thicknessMeters: 0.001,
                axis: 'z',
                lod: 2,
                style,
              }),
              0,
              Math.PI,
              0,
            ),
            cx + 0.0062,
            fy,
            zBackFace - bumpDepth,
          ),
        );
      }
    }
  }

  return {
    island: islandMesh,
    lenses: lensParts.length > 0 ? mergeMeshes(lensParts) : null,
  };
}

function buildChargingDockMesh(
  phoneW: number,
  tiltRad: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): { readonly dockBase: MeshData; readonly dockTrim: MeshData; readonly cradleY: number } {
  const baseW = Math.max(0.088, phoneW * 1.18);
  const baseD = 0.082;
  const baseH = 0.011;
  const bevel = lod === 2 || style === 'retro-ps1' ? 0 : 0.002;
  const dockParts: MeshData[] = [
    buildExtrudedPanelMesh({
      shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
      widthMeters: baseW,
      depthMeters: baseD,
      thicknessMeters: baseH,
      cornerRadiusMeters: 0.014,
      bevelMeters: bevel,
      lod,
      style,
      yBottomMeters: 0,
    }),
  ];

  // Angled wireless charging backrest cushion & front lip ledge
  const restW = Math.max(0.056, phoneW * 0.8);
  const restH = 0.072;
  const restT = 0.009;
  const restCenterZ = -0.006;
  const backRest = translateMesh(
    rotateMeshEulerXYZ(
      buildUprightPanel(restW, restH, restT, 0, restH * 0.5, -restT * 0.5, bevel * 0.6, lod, style, 0.008),
      tiltRad,
      0,
      0,
    ),
    0,
    baseH * 0.65,
    restCenterZ,
  );
  dockParts.push(backRest);

  const trimParts: MeshData[] = [];
  if (lod === 0) {
    // Wireless coil ring trim on backrest face + front cradle retention lip
    trimParts.push(
      buildBoxPanel(restW * 0.72, 0.007, 0.006, 0, baseH + 0.0035, 0.02, 0, 2, style),
      buildBoxPanel(restW * 0.36, 0.0022, 0.004, 0, baseH * 0.55, baseD * 0.5 - 0.004, 0, 2, style),
    );
    if (style !== 'retro-ps1') {
      trimParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildTubularRingMesh({
              yCenterMeters: 0,
              majorRadiusMeters: Math.min(0.018, restW * 0.32),
              tubeRadiusMeters: 0.0012,
              radialSegments: 12,
              tubeSegments: 5,
            }),
            Math.PI * 0.5 + tiltRad,
            0,
            0,
          ),
          0,
          baseH * 0.65 + restH * 0.55 * Math.cos(tiltRad),
          restCenterZ + restH * 0.55 * Math.sin(tiltRad) + 0.0015,
        ),
      );
    }
  } else if (lod === 1) {
    trimParts.push(
      buildBoxPanel(restW * 0.72, 0.007, 0.006, 0, baseH + 0.0035, 0.02, 0, 2, style),
    );
  }

  return {
    dockBase: mergeMeshes(dockParts),
    dockTrim: trimParts.length > 0 ? mergeMeshes(trimParts) : buildBoxPanel(restW * 0.5, 0.004, 0.004, 0, baseH + 0.002, 0.016, 0, 2, style),
    cradleY: baseH + 0.005,
  };
}

function measureMinY(meshes: readonly MeshData[]): number {
  let minY = Infinity;
  for (const m of meshes) {
    const pos = m.positions;
    for (let i = 1; i < pos.length; i += 3) {
      const y = pos[i];
      if (y !== undefined && y < minY) {
        minY = y;
      }
    }
  }
  return Number.isFinite(minY) ? minY : 0;
}

export function generateSmartphoneAsset(
  recipe: AssetRecipe<SmartphoneParameters>,
): AssetResult<SmartphoneParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isFeature = params.phoneStyle === 'feature-phone';
  const isFlip = params.phoneStyle === 'flip-foldable';
  const isRugged = params.phoneStyle === 'rugged-armor';
  const isSlider = params.phoneStyle === 'slider-retro';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.0012;

  const dims = computeSmartphoneDimensions(params.phoneStyle, params.screenInches);
  const phoneW = dims.widthMeters;
  const phoneH = dims.heightMeters;
  const screenW = dims.screenWidthMeters;
  const screenH = dims.screenHeightMeters;
  const chassisT = params.thicknessMeters;
  const halfT = chassisT * 0.5;
  const cornerR = isPs1 || lod === 2 ? 0 : isRugged ? 0.01 : isFeature ? 0.008 : 0.009;

  const builder = createAssemblyBuilder();
  const materials = createSmartphoneMaterials(recipe);
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    SMARTPHONE_GENERATOR_ID,
    SMARTPHONE_GENERATOR_VERSION,
    'accent',
  );

  // Build handset assembly in upright local coordinates centered at (0, phoneH/2, 0) unless flip-foldable
  const localBody: MeshData[] = [];
  const localAccent: MeshData[] = [];
  const localBezel: MeshData[] = [];
  const localScreen: MeshData[] = [];

  let localBottomY = 0;

  if (isFlip) {
    // Articulated vertical flip foldable: lower deck rests on XZ plane (hinge at Z=0, extending toward +Z),
    // upper screen lid rotates around (0, hingeY, 0) via rx = (90 - foldAngleDegrees) deg.
    const halfH = phoneH * 0.52;
    const deckT = chassisT;
    const lowerCornerR = isPs1 || lod === 2 ? 0 : 0.008;

    // Lower deck horizontal on XZ (y in [0, deckT], z in [0, halfH])
    localBody.push(
      translateMesh(
        buildExtrudedPanelMesh({
          shape: lowerCornerR > 0 ? 'rounded-rectangle' : 'rectangle',
          widthMeters: phoneW,
          depthMeters: halfH,
          thicknessMeters: deckT,
          cornerRadiusMeters: lowerCornerR,
          bevelMeters: bevel * 0.7,
          lod,
          style,
          yBottomMeters: 0,
        }),
        0,
        0,
        halfH * 0.5,
      ),
    );

    // Hinge cylinder at z = 0, y = deckT * 0.78
    const hingeY = deckT * 0.85;
    const hingeR = Math.max(0.004, deckT * 0.56);
    const hingeRaw = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -phoneW * 0.44, radius: hingeR },
          { y: phoneW * 0.44, radius: hingeR },
        ],
        radialSegments: lod === 2 ? 6 : 10,
        capBottom: true,
        capTop: true,
      }),
      0,
      0,
      Math.PI * 0.5,
    );
    localAccent.push(translateMesh(hingeRaw, 0, hingeY, 0));

    // Upper display lid pivoted around (0, hingeY, 0)
    const upperBack = buildUprightPanel(
      phoneW,
      halfH,
      deckT * 0.78,
      0,
      halfH * 0.5 + 0.003,
      -deckT * 0.78,
      bevel * 0.6,
      lod,
      style,
      lowerCornerR,
    );
    const bezelDepth = 0.0018;
    const upperBezel = buildRoundedBezelFrame({
      screenW: screenW,
      screenH: halfH - 0.008,
      outerW: phoneW,
      outerH: halfH,
      cx: 0,
      screenCenterY: halfH * 0.5 + 0.003,
      outerCenterY: halfH * 0.5 + 0.003,
      outerCornerR: lowerCornerR,
      innerCornerR: 0.005,
      zBack: 0,
      depthZ: bezelDepth,
      bevel: 0,
      lod,
      style,
    });
    const upperScreen = buildFlatScreenPlane(
      screenW + 0.0005,
      halfH - 0.0075,
      0,
      halfH * 0.5 + 0.003,
      0.0011,
    );
    // Lower inner flexible display panel resting face-up (+Y) inside rounded lower bezel frame
    const lowerBezel = rotateMeshEulerXYZ(
      buildRoundedBezelFrame({
        screenW,
        screenH: halfH - 0.01,
        outerW: phoneW * 0.98,
        outerH: halfH * 0.96,
        cx: 0,
        screenCenterY: 0,
        outerCenterY: 0,
        outerCornerR: lowerCornerR,
        innerCornerR: 0.004,
        zBack: 0,
        depthZ: bezelDepth,
        bevel: 0,
        lod,
        style,
      }),
      -Math.PI * 0.5,
      0,
      0,
    );
    const lowerScreen = rotateMeshEulerXYZ(
      buildFlatScreenPlane(screenW, halfH - 0.01, 0, 0, 0),
      -Math.PI * 0.5,
      0,
      0,
    );
    localBezel.push(translateMesh(lowerBezel, 0, deckT, halfH * 0.5));
    localScreen.push(translateMesh(lowerScreen, 0, deckT + 0.0011, halfH * 0.5));

    const foldRx = ((90 - params.foldAngleDegrees) * Math.PI) / 180;
    const placeUpper = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, foldRx, 0, 0), 0, hingeY, 0);

    localBody.push(placeUpper(upperBack));
    localBezel.push(placeUpper(upperBezel));
    localScreen.push(placeUpper(upperScreen));

    // Outer cover notification screen & camera lenses on lid exterior (-Z in local lid frame)
    if (lod < 2) {
      localBezel.push(
        placeUpper(
          buildBoxPanel(phoneW * 0.54, halfH * 0.38, 0.0012, 0.006, halfH * 0.34, -deckT * 0.78 - 0.0005, 0, 2, style),
        ),
      );
      const lensA = buildCameraLensCylinder(-phoneW * 0.26, halfH * 0.36, -deckT * 0.78, 0.0046, 0.0014, lod, style);
      const lensB = buildCameraLensCylinder(-phoneW * 0.26, halfH * 0.22, -deckT * 0.78, 0.0046, 0.0014, lod, style);
      localAccent.push(placeUpper(lensA), placeUpper(lensB));
    }

    if (params.standStyle === 'kickstand') {
      const kickLeg = buildStrutMesh({
        start: [0, hingeY * 0.6, 0.01],
        end: [0, 0, -0.04],
        widthMeters: 0.012,
        depthMeters: 0.0035,
        isRound: false,
        lod: 2,
        style,
      });
      localAccent.push(kickLeg);
    }
    localBottomY = 0;
  } else {
    // Non-foldable handset centered horizontally at X=0, upright in XY centered at Y = phoneH/2
    const cy = phoneH * 0.5;
    const screenCenterY = cy + (dims.bottomBezelMeters - dims.topBezelMeters) * 0.5;

    // 1. Main chassis shell (z in [-halfT, +halfT])
    const sliderDropMeters = 0.036;
    if (isSlider) {
      // Stepped dual-deck slider: lower keypad chassis protrudes below full-height upper display deck
      const lowerH = phoneH * 0.76;
      const lowerCenterY = -sliderDropMeters + lowerH * 0.5;
      localBody.push(
        buildUprightPanel(
          phoneW * 0.96,
          lowerH,
          chassisT * 0.54,
          0,
          lowerCenterY,
          -halfT,
          bevel,
          lod,
          style,
          cornerR,
        ),
        buildUprightPanel(
          phoneW,
          phoneH,
          chassisT * 0.46,
          0,
          cy,
          -halfT + chassisT * 0.54,
          bevel,
          lod,
          style,
          cornerR,
        ),
      );
      localBottomY = -sliderDropMeters;
    } else {
      localBody.push(
        buildUprightPanel(
          phoneW,
          phoneH,
          chassisT,
          0,
          cy,
          -halfT,
          bevel,
          lod,
          style,
          cornerR,
        ),
      );
    }

    // 2. Protective wraparound bumper case & rugged corner guards
    if (params.hasProtectionCase || isRugged) {
      if (lod < 2) {
        const bumperPad = isRugged ? 0.0025 : 0.002;
        const capSize = isRugged ? 0.016 : 0.012;
        const capT = chassisT + bumperPad * 1.4;
        for (const sx of [-1, 1] as const) {
          for (const sy of [0, 1] as const) {
            const bx = sx * (phoneW * 0.5 - capSize * 0.35 + bumperPad * 0.5);
            const by = sy === 0 ? capSize * 0.45 : phoneH - capSize * 0.45;
            localAccent.push(
              buildBoxPanel(capSize, capSize, capT, bx, by, 0, 0.001, 2, style),
            );
          }
        }
      }
      if (params.hasProtectionCase) {
        // Slim grip rail collar around sides
        for (const sx of [-1, 1] as const) {
          localAccent.push(
            buildBoxPanel(
              0.0024,
              phoneH * 0.86,
              chassisT + 0.002,
              sx * (phoneW * 0.5 + 0.001),
              cy,
              0,
              0,
              2,
              style,
            ),
          );
        }
      }
    }

    // 3. Front bezel frame & active screen (z front layer ahead of +halfT)
    const frontZ = halfT;
    const bezelDepth = 0.002;
    const screenLocalCenterY = screenCenterY;
    const outerScreenH = phoneH;
    const outerScreenCenterY = cy;

    if (lod < 2) {
      localBezel.push(
        buildRoundedBezelFrame({
          screenW,
          screenH,
          outerW: phoneW,
          outerH: outerScreenH,
          cx: 0,
          screenCenterY: screenLocalCenterY,
          outerCenterY: outerScreenCenterY,
          outerCornerR: cornerR,
          innerCornerR: isFeature ? 0.002 : 0.005,
          zBack: frontZ,
          depthZ: bezelDepth,
          bevel: 0,
          lod,
          style,
        }),
      );
    } else {
      // Lightweight LOD2 front bezel backing rim
      localBezel.push(
        buildBoxPanel(phoneW, outerScreenH, 0.0014, 0, outerScreenCenterY, frontZ + 0.0005, 0, 2, style),
      );
    }

    // Screen mesh positioned strictly proud of frontZ / LOD2 bezel backing (zero z-fighting)
    const screenZ = frontZ + (lod < 2 ? 0.0012 : 0.0016);
    localScreen.push(buildFlatScreenPlane(screenW, screenH, 0, screenLocalCenterY, screenZ));

    // Dynamic island / earpiece notch on modern-slab & rugged-armor (LOD0)
    if (!isFeature && lod === 0) {
      const topBarY = screenLocalCenterY + screenH * 0.5 - 0.0045;
      localBezel.push(
        buildBoxPanel(0.016, 0.0042, 0.0014, 0, topBarY, screenZ + 0.0008, 0, 2, style),
      );
    }

    // 4. Tactile 3x4 numeric keypad + D-pad on feature-phone & exposed lower deck of slider-retro
    if (isFeature || isSlider) {
      const padTopY = isSlider
        ? -0.002
        : screenLocalCenterY - screenH * 0.5 - 0.005;
      const padBotY = localBottomY + 0.005;
      const padZoneH = Math.max(0.024, padTopY - padBotY);
      const padFrontZ = isSlider ? -halfT + chassisT * 0.54 + 0.001 : frontZ + bezelDepth;

      if (isFeature && lod < 2) {
        // D-pad navigation ring + softkeys
        const navY = padTopY - padZoneH * 0.14;
        localAccent.push(
          buildBoxPanel(0.015, 0.011, 0.0022, 0, navY, padFrontZ, 0, 2, style),
          buildBoxPanel(0.011, 0.005, 0.0018, -phoneW * 0.27, navY, padFrontZ, 0, 2, style),
          buildBoxPanel(0.011, 0.005, 0.0018, phoneW * 0.27, navY, padFrontZ, 0, 2, style),
        );
        // Stubby 2000s external top antenna on feature-phone
        localAccent.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.004 },
                { y: 0.016, radius: 0.003 },
              ],
              radialSegments: 8,
              capBottom: true,
              capTop: true,
            }),
            phoneW * 0.3,
            phoneH - 0.002,
            -halfT * 0.35,
          ),
        );
      }

      if (lod === 0) {
        const gridTopY = isFeature ? padTopY - padZoneH * 0.28 : padTopY - 0.002;
        const gridH = Math.max(0.018, gridTopY - padBotY);
        const rows = 4;
        const cols = 3;
        const gapX = 0.003;
        const gapY = 0.0025;
        const keyW = (phoneW * 0.78 - gapX * (cols - 1)) / cols;
        const keyH = (gridH - gapY * (rows - 1)) / rows;
        for (let r = 0; r < rows; r += 1) {
          for (let c = 0; c < cols; c += 1) {
            const kx = ((c - 1) * (keyW + gapX));
            const ky = gridTopY - keyH * 0.5 - r * (keyH + gapY);
            localAccent.push(
              buildBoxPanel(keyW, keyH, 0.002, kx, ky, padFrontZ + 0.0005, 0, 2, style),
            );
          }
        }
      } else if (lod === 1) {
        localAccent.push(
          buildBoxPanel(phoneW * 0.76, padZoneH * 0.65, 0.0018, 0, padBotY + padZoneH * 0.35, padFrontZ + 0.0005, 0, 2, style),
        );
      }
    }

    // 5. Physical side buttons + USB-C bottom port + optional Stylus Pen
    if (params.hasSideButtons && lod < 2) {
      // Right power button & left volume rocker (move volume rocker onto right rail if stylus docks on left rail)
      localAccent.push(
        buildBoxPanel(0.002, 0.015, 0.0032, phoneW * 0.5 + 0.0008, cy + 0.014, 0, 0, 2, style),
        buildBoxPanel(
          0.002,
          0.024,
          0.0032,
          params.hasStylus ? phoneW * 0.5 + 0.0008 : -phoneW * 0.5 - 0.0008,
          params.hasStylus ? cy - 0.014 : cy + 0.018,
          0,
          0,
          2,
          style,
        ),
      );
      if (lod === 0) {
        // Bottom USB port slot & top speaker grille slot at LOD0
        localBezel.push(
          buildBoxPanel(0.01, 0.0014, 0.0034, 0, localBottomY - 0.0002, 0, 0, 2, style),
        );
      }
    }

    // 5b. Integrated Magnetic Stylus docked cleanly along the left rail
    if (params.hasStylus && (params.phoneStyle === 'modern-slab' || isRugged) && lod < 2) {
      const penLen = Math.min(0.118, phoneH * 0.72);
      const penX = -phoneW * 0.5 - 0.0042 - (params.hasProtectionCase ? 0.002 : 0);
      const penMesh = rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -penLen * 0.5, radius: 0.0008 },
            { y: -penLen * 0.38, radius: 0.0032 },
            { y: penLen * 0.45, radius: 0.0032 },
            { y: penLen * 0.5, radius: 0.0028 },
          ],
          radialSegments: lod === 0 ? 10 : 6,
          capBottom: true,
          capTop: true,
        }),
        Math.PI,
        0,
        0,
      );
      localAccent.push(translateMesh(penMesh, penX, cy + 0.004, 0));
    }

    // 6. Rear camera island & lenses + optional flush Qi2/MagSafe magnetic charging ring
    const cams = buildRearCameraAssembly(params, phoneW, phoneH, -halfT, lod, style);
    if (cams.island) localBezel.push(cams.island);
    if (cams.lenses) localAccent.push(cams.lenses);

    if (params.hasMagRing && params.phoneStyle === 'modern-slab' && lod < 2) {
      const ringR = Math.min(phoneW * 0.31, 0.024);
      const ringMesh = rotateMeshEulerXYZ(
        buildTubularRingMesh({
          yCenterMeters: 0,
          majorRadiusMeters: ringR,
          tubeRadiusMeters: 0.0011,
          radialSegments: lod === 0 ? 16 : 10,
          tubeSegments: lod === 0 ? 5 : 4,
        }),
        -Math.PI * 0.5,
        0,
        0,
      );
      localAccent.push(
        translateMesh(ringMesh, 0, phoneH * 0.45, -halfT - 0.0005),
        buildBoxPanel(0.003, 0.011, 0.001, 0, phoneH * 0.45 - ringR - 0.0085, -halfT - 0.0005, 0, 2, style),
      );
    }
  }

  // Now orient handset according to standStyle ('charging-dock' | 'kickstand' | 'flat') and seat strictly at Y = 0
  const bodyParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const bezelParts: MeshData[] = [];
  const screenParts: MeshData[] = [];

  if (isFlip) {
    bodyParts.push(...localBody);
    accentParts.push(...localAccent);
    bezelParts.push(...localBezel);
    screenParts.push(...localScreen);
  } else if (params.standStyle === 'charging-dock') {
    const tiltRad = (-16 * Math.PI) / 180; // tilt top backward so screen leans upright toward +Z
    const dock = buildChargingDockMesh(phoneW, tiltRad, lod, style);
    const placeInDock = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, tiltRad, 0, 0), 0, dock.cradleY - localBottomY, 0.009);

    bodyParts.push(...localBody.map(placeInDock));
    accentParts.push(dock.dockBase, dock.dockTrim, ...localAccent.map(placeInDock));
    bezelParts.push(...localBezel.map(placeInDock));
    screenParts.push(...localScreen.map(placeInDock));
  } else if (params.standStyle === 'kickstand') {
    const tiltRad = (-20 * Math.PI) / 180;
    const placeOnStand = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, tiltRad, 0, 0), 0, -localBottomY, 0);

    bodyParts.push(...localBody.map(placeOnStand));
    accentParts.push(...localAccent.map(placeOnStand));
    bezelParts.push(...localBezel.map(placeOnStand));
    screenParts.push(...localScreen.map(placeOnStand));

    // Rear hinged kickstand arm reaching strictly from backplate down to Y = 0
    const backMidY = phoneH * 0.45 * Math.cos(tiltRad);
    const backMidZ = phoneH * 0.45 * Math.sin(tiltRad) - halfT;
    const kickW = Math.min(0.018, phoneW * 0.25);
    accentParts.push(
      buildStrutMesh({
        start: [0, backMidY, backMidZ],
        end: [0, 0.002, backMidZ - 0.036],
        widthMeters: kickW,
        depthMeters: 0.0035,
        isRound: false,
        lod: 2,
        style,
      }),
    );
  } else {
    // 'flat': lay face-up (+Z becomes +Y -> rotate around X by -PI/2)
    const layFlat = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, -Math.PI * 0.5, 0, 0), 0, halfT + 0.004, phoneH * 0.5);

    bodyParts.push(...localBody.map(layFlat));
    accentParts.push(...localAccent.map(layFlat));
    bezelParts.push(...localBezel.map(layFlat));
    screenParts.push(...localScreen.map(layFlat));
  }

  // Exact grounding pass so minimum Y across all handset + stand meshes sits cleanly at Y = 0
  const preMinY = measureMinY([...bodyParts, ...accentParts, ...bezelParts, ...screenParts]);
  if (Math.abs(preMinY) > 1e-5) {
    const shift = (m: MeshData): MeshData => translateMesh(m, 0, -preMinY, 0);
    for (let i = 0; i < bodyParts.length; i += 1) {
      const m = bodyParts[i];
      if (m) bodyParts[i] = shift(m);
    }
    for (let i = 0; i < accentParts.length; i += 1) {
      const m = accentParts[i];
      if (m) accentParts[i] = shift(m);
    }
    for (let i = 0; i < bezelParts.length; i += 1) {
      const m = bezelParts[i];
      if (m) bezelParts[i] = shift(m);
    }
    for (let i = 0; i < screenParts.length; i += 1) {
      const m = screenParts[i];
      if (m) screenParts[i] = shift(m);
    }
  }

  // 7. V2 Design Style Components (Atompunk & Steampunk) anchored to grounded assembly
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  const footW = Math.max(0.088, phoneW * 1.16);
  const footD = params.standStyle === 'flat' ? phoneH : 0.082;
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.004, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.006));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: footW + 0.004,
          spanMeters: footD + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.006,
          cornerRadiusMeters: 0.012,
          orientation: 'xz',
          lod,
          style,
        }),
        0,
        0.007,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.008,
      slotWidthMeters: 0.0032,
      slotDepthMeters: 0.0025,
      spacingMeters: 0.004,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripY = params.standStyle === 'charging-dock' ? 0.008 : 0.006;
    const stripZ = footD * 0.5 + 0.001;
    builder.addPart({
      partId: 'atompunk-phone-pocket',
      parentId: 'smartphone-body',
      label: 'Atompunk Telemetry Pocket',
      materialSlot: 'bezel',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-phone-lenses',
      parentId: 'smartphone-body',
      label: 'Atompunk Amber Status Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, 0, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const isDock = params.standStyle === 'charging-dock' && !isFlip;
    const spW = isDock ? Math.max(0.088, phoneW * 1.18) : phoneW;
    const spD = isDock ? 0.082 : params.standStyle === 'flat' ? phoneH : 0.082;
    const spTopY = isDock ? 0.011 : chassisT;

    if (lod === 0 && (isDock || params.standStyle === 'flat')) {
      accentParts.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: spW - 0.01,
          heightMeters: isDock ? 0.011 : Math.min(0.014, chassisT),
          depthMeters: spD - 0.01,
          yBottomMeters: isDock ? 0 : 0.002,
          bracketLengthMeters: 0.014,
          thicknessMeters: 0.002,
          includeBottom: false,
          includeTop: true,
        }),
      );
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(
        0.012,
        Math.min(0.022, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.025) * 0.68),
      );
      const gearThick = Math.max(
        0.004,
        Math.min(0.008, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.006) * 0.75),
      );
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: gearThick,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, spW * 0.5 + 0.001, gearR + 0.003, 0));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.012, Math.min(0.02, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018) * 0.84));
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.005,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = -spW * 0.34;
      const gy = dialR + 0.003;
      const gz = spD * 0.5 + 0.001;
      accentParts.push(translateMesh(dial.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-phone-gauge-dial',
        parentId: 'smartphone-body',
        label: 'Steampunk Micro Pressure Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(dial.dialMesh, gx, gy, gz),
      });
    }

    // Small Edison signal tube glow on right dock/rail
    const edisonBulb = buildEdisonFilamentTubeMesh({
      radiusMeters: 0.0045,
      heightMeters: 0.016,
      lod: 1,
      style,
    });
    const bulbX = spW * 0.34;
    const bulbY = isDock ? spTopY - 0.001 : 0.001;
    const bulbZ = spD * 0.5 - 0.014;
    accentParts.push(translateMesh(edisonBulb.hardwareMesh, bulbX, bulbY, bulbZ));
    builder.addPart({
      partId: 'steampunk-phone-edison-bulb',
      parentId: 'smartphone-body',
      label: 'Steampunk Edison Signal Tube',
      materialSlot: 'accent',
      material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(edisonBulb.glowMesh, bulbX, bulbY, bulbZ),
    });
  }

  builder.addPart({
    partId: 'smartphone-body',
    parentId: null,
    label: 'Handset Chassis Body',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (bezelParts.length > 0) {
    builder.addPart({
      partId: 'smartphone-bezel',
      parentId: 'smartphone-body',
      label: 'Display Bezel & Camera Plateau',
      materialSlot: 'bezel',
      material: materials.bezel,
      mesh: mergeMeshes(bezelParts),
    });
  }

  if (screenParts.length > 0) {
    builder.addPart({
      partId: 'smartphone-screen',
      parentId: 'smartphone-body',
      label: 'OLED / Active Display Panel',
      materialSlot: 'screen',
      material: materials.screen,
      mesh: mergeMeshes(screenParts),
    });
  }

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'smartphone-hardware-and-dock',
      parentId: 'smartphone-body',
      label: 'Stand, Buttons, Camera Rings & Hardware',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'smartphone-body',
    socketType: 'surface',
    position: [0, 0.01, footD * 0.5],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'smartphone-body',
    socketType: 'socket',
    position: [footW * 0.5, 0.02, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-footW * 0.5, 0, -footD * 0.5],
      [footW * 0.5, 0, -footD * 0.5],
      [footW * 0.5, 0, footD * 0.5],
      [-footW * 0.5, 0, footD * 0.5],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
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
