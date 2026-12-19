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
  TABLET_DEFAULT_PARAMETERS,
  TABLET_GENERATOR_ID,
  TABLET_GENERATOR_VERSION,
  computeTabletDimensions,
  type TabletParameters,
} from '../../../model/families/electronics/tablet';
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
import {
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function resolveScreenBaseColor(p: TabletParameters): string {
  switch (p.screenState) {
    case 'broadcast-bars':
      return '#c4cbd4';
    case 'generic-ui':
      return '#264468';
    case 'phosphor-amber':
      return '#e6c278';
    case 'solid-color':
      return p.screenColor;
    case 'off':
    default:
      return p.screenColor || '#151c24';
  }
}

function resolveScreenEmissive(p: TabletParameters): number {
  switch (p.screenState) {
    case 'off':
      return 0;
    case 'phosphor-amber':
      return 0.72;
    case 'broadcast-bars':
      return 0.58;
    case 'generic-ui':
      return 0.52;
    case 'solid-color':
      return 0.34;
    default:
      return 0;
  }
}

function createTabletMaterials(recipe: AssetRecipe<TabletParameters>): {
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
    TABLET_GENERATOR_ID,
    TABLET_GENERATOR_VERSION,
    'body',
  );
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    TABLET_GENERATOR_ID,
    TABLET_GENERATOR_VERSION,
    'accent',
  );
  const bezelSeed = deriveSubSeedInt(
    recipe.seed,
    TABLET_GENERATOR_ID,
    TABLET_GENERATOR_VERSION,
    'bezel',
  );
  const screenSeed = deriveSubSeedInt(
    recipe.seed,
    TABLET_GENERATOR_ID,
    TABLET_GENERATOR_VERSION,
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
          ? 0.84
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial.startsWith('metal-') ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: bodySeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'fabric-woven'
        ? 0.86
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? Math.max(0.2, p.roughness * 0.78)
          : p.roughness,
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.85
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.5,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.12 : 0.0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'fabric-woven' ? 'matte' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const rawBezel: PartMaterialSpec = {
    preset: 'plastic-molded',
    baseColor: '#161a22',
    roughness: 0.24,
    metalness: 0.04,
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
          roughness: p.tabletStyle === 'e-reader' ? 0.45 : 0.12,
          metalness: 0.04,
          textureScale: 1.0,
          wear: p.wearRatio * 0.15,
          rust: 0,
          colorVariation: 0.01,
          finish: p.tabletStyle === 'e-reader' ? 'matte' : 'gloss',
          grainDirection: 'horizontal',
          tintSeed: screenSeed,
          screenPattern: p.screenState,
          emissiveIntensity: resolveScreenEmissive(p),
        };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: TABLET_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: TABLET_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: TABLET_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: TABLET_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: TABLET_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: TABLET_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: TABLET_DEFAULT_PARAMETERS.accentColor,
      defaultWear: TABLET_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: TABLET_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: TABLET_DEFAULT_PARAMETERS.accentColor,
      defaultWear: TABLET_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: TABLET_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const bezel = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'dark-recess', rawBezel, {
      defaultBaseColor: '#161a22',
      defaultWear: 0.02,
      defaultRoughness: 0.24,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'bezel'),
    }),
    {
      defaultBaseColor: '#161a22',
      defaultWear: 0.02,
      defaultRoughness: 0.24,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'bezel') : undefined,
    },
  );

  const screen = harmonizeRetroFuturistMaterial(designStyle, 'cosmos-screen', rawScreen, {
    defaultBaseColor: resolveScreenBaseColor(p),
    defaultWear: 0,
    defaultRoughness: 0.12,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'screen'),
  });

  return { body, accent, bezel, screen };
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

export function generateTabletAsset(
  recipe: AssetRecipe<TabletParameters>,
): AssetResult<TabletParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isEreader = params.tabletStyle === 'e-reader';
  const isDrawing = params.tabletStyle === 'drawing-display';
  const isRugged = params.tabletStyle === 'rugged-field';
  const isVintage = params.tabletStyle === 'vintage-slate';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.0014;

  const dims = computeTabletDimensions(
    params.tabletStyle,
    params.diagonalInches,
    params.orientation,
  );
  const outerW = dims.outerWidthMeters;
  const outerH = dims.outerHeightMeters;
  const screenW = dims.screenWidthMeters;
  const screenH = dims.screenHeightMeters;
  const chassisT = params.thicknessMeters;
  const halfT = chassisT * 0.5;
  const cornerR = isPs1 || lod === 2 ? 0 : isRugged ? 0.012 : 0.01;

  const builder = createAssemblyBuilder();
  const materials = createTabletMaterials(recipe);
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    TABLET_GENERATOR_ID,
    TABLET_GENERATOR_VERSION,
    'accent',
  );

  const localBody: MeshData[] = [];
  const localBezel: MeshData[] = [];
  const localScreen: MeshData[] = [];
  const localAccent: MeshData[] = [];

  const cy = outerH * 0.5;
  const screenCX = (dims.leftBezelMeters - dims.rightBezelMeters) * 0.5;
  const screenCY = cy + (dims.bottomBezelMeters - dims.topBezelMeters) * 0.5;

  // 1. Main slate backplate & perimeter wall (z in [-halfT, +halfT])
  localBody.push(
    buildUprightPanel(outerW, outerH, chassisT, 0, cy, -halfT, bevel, lod, style, cornerR),
  );

  // 2. Front rounded bezel aperture & clean recessed screen plane
  const bezelDepth = 0.0022;
  if (lod < 2) {
    localBezel.push(
      buildRoundedBezelFrame({
        screenW,
        screenH,
        outerW,
        outerH,
        cx: screenCX,
        screenCenterY: screenCY,
        outerCenterY: cy,
        outerCornerR: cornerR,
        innerCornerR: isEreader || isDrawing ? 0.002 : 0.005,
        zBack: halfT,
        depthZ: bezelDepth,
        bevel: 0,
        lod,
        style,
      }),
    );
  } else {
    localBezel.push(buildBoxPanel(outerW, outerH, 0.0014, 0, cy, halfT + 0.0005, 0, 2, style));
  }

  // Screen surface strictly proud of rear face (+halfT + 0.0012 m) and recessed under front bezel rim (+halfT + 0.0022 m)
  const screenZ = halfT + (lod < 2 ? 0.0012 : 0.0016);
  localScreen.push(buildFlatScreenPlane(screenW, screenH, screenCX, screenCY, screenZ));

  // 3. Variant-specific hardware features
  if (lod < 2) {
    const frontFaceZ = halfT + bezelDepth;
    if (isEreader) {
      // Twin tactile page-turn buttons on wide left grip edge
      const gripX = -outerW * 0.5 + dims.leftBezelMeters * 0.48;
      localAccent.push(
        buildBoxPanel(0.0055, 0.022, 0.0022, gripX, cy + 0.018, frontFaceZ + 0.0005, 0, 2, style),
        buildBoxPanel(0.0055, 0.022, 0.0022, gripX, cy - 0.018, frontFaceZ + 0.0005, 0, 2, style),
      );
    } else if (isDrawing) {
      // Express shortcut key bar (6 keys + circular rotary wheel dial) on wide left rail
      const railX = -outerW * 0.5 + dims.leftBezelMeters * 0.48;
      localAccent.push(
        lod === 0 && !isPs1
          ? translateMesh(
              buildTurnedKnobMesh({
                radiusMeters: 0.011,
                lengthMeters: 0.0036,
                axis: 'z',
                fluted: true,
                lod: 2,
                style,
              }),
              railX,
              cy,
              frontFaceZ,
            )
          : translateMesh(
              rotateMeshEulerXYZ(
                buildRevolutionSurfaceMesh({
                  profile: [
                    { y: 0, radius: 0.011 },
                    { y: 0.0028, radius: 0.01 },
                  ],
                  radialSegments: lod === 0 ? 12 : 8,
                  capBottom: true,
                  capTop: true,
                }),
                Math.PI * 0.5,
                0,
                0,
              ),
              railX,
              cy,
              frontFaceZ,
            ),
      );
      for (const dy of [-0.054, -0.038, -0.024, 0.024, 0.038, 0.054] as const) {
        localAccent.push(
          buildBoxPanel(0.012, 0.0085, 0.002, railX, cy + dy, frontFaceZ + 0.0005, 0, 2, style),
        );
      }
    } else if (isRugged) {
      // 4 armored corner bumpers + rear grip rail bars
      const bmp = 0.022;
      const bmpT = chassisT + 0.005;
      for (const sx of [-1, 1] as const) {
        for (const sy of [0, 1] as const) {
          localAccent.push(
            buildBoxPanel(
              bmp,
              bmp,
              bmpT,
              sx * (outerW * 0.5 - bmp * 0.35),
              sy === 0 ? bmp * 0.45 : outerH - bmp * 0.45,
              0,
              0.0015,
              2,
              style,
            ),
          );
        }
      }
    } else if (isVintage) {
      // Early-2000s directional nav pad & ctrl/esc buttons on wide bottom chin
      const chinY = dims.bottomBezelMeters * 0.48;
      localAccent.push(
        buildBoxPanel(0.016, 0.014, 0.0022, 0, chinY, frontFaceZ + 0.0006, 0, 2, style),
        buildBoxPanel(0.012, 0.008, 0.002, -outerW * 0.22, chinY, frontFaceZ + 0.0006, 0, 2, style),
        buildBoxPanel(0.012, 0.008, 0.002, outerW * 0.22, chinY, frontFaceZ + 0.0006, 0, 2, style),
      );
    }

    // Rear camera island & dual speaker slits (except e-reader/drawing-display)
    if (!isEreader && !isDrawing) {
      const camX = -outerW * 0.36;
      const camY = outerH * 0.84;
      localBezel.push(
        buildUprightPanel(0.022, 0.028, 0.0022, camX, camY, -halfT - 0.002, 0, 2, style, 0.005),
      );
      const makeLens = (ly: number, rad: number): MeshData =>
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: rad },
                { y: 0.0018, radius: rad * 0.88 },
              ],
              radialSegments: lod === 0 ? 10 : 6,
              capBottom: true,
              capTop: true,
            }),
            -Math.PI * 0.5,
            0,
            0,
          ),
          camX,
          ly,
          -halfT - 0.002,
        );
      localAccent.push(makeLens(camY + 0.0055, 0.0046));
      if (lod === 0) {
        localAccent.push(
          makeLens(camY - 0.0055, 0.0042),
          !isPs1
            ? translateMesh(
                rotateMeshEulerXYZ(
                  buildDomedButtonMesh({
                    radiusMeters: 0.002,
                    thicknessMeters: 0.0012,
                    axis: 'z',
                    lod: 2,
                    style,
                  }),
                  0,
                  Math.PI,
                  0,
                ),
                camX + 0.006,
                camY,
                -halfT - 0.002,
              )
            : buildBoxPanel(0.003, 0.003, 0.0012, camX + 0.006, camY, -halfT - 0.002, 0, 2, style),
          // Quad-speaker perimeter grilles + USB-C port bezel
          buildBoxPanel(0.0018, 0.022, 0.0022, -outerW * 0.5 - 0.0002, cy + 0.04, 0, 0, 2, style),
          buildBoxPanel(0.0018, 0.022, 0.0022, -outerW * 0.5 - 0.0002, cy - 0.04, 0, 0, 2, style),
          buildBoxPanel(0.0018, 0.012, 0.0024, outerW * 0.5 + 0.0002, cy, 0, 0, 2, style),
        );
      }
    }

    // Edge volume/power buttons on upper-right bezel edge
    localAccent.push(
      buildBoxPanel(0.016, 0.002, 0.0032, outerW * 0.32, outerH + 0.0008, 0, 0, 2, style),
    );
  }

  // 4. Magnetic Active Stylus docked along top rail
  if (params.hasStylus) {
    const penLen = Math.min(0.155, outerW * 0.62);
    const penMesh = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -penLen * 0.5, radius: 0.0042 },
          { y: penLen * 0.38, radius: 0.0042 },
          { y: penLen * 0.5, radius: 0.0009 },
        ],
        radialSegments: lod === 2 ? 6 : 10,
        capBottom: true,
        capTop: true,
      }),
      0,
      0,
      -Math.PI * 0.5,
    );
    localAccent.push(translateMesh(penMesh, 0, outerH + 0.005, 0));
  }

  // 5. Stand pose assembly & grounding
  const bodyParts: MeshData[] = [];
  const bezelParts: MeshData[] = [];
  const screenParts: MeshData[] = [];
  const accentParts: MeshData[] = [];

  if (params.standStyle === 'flat') {
    const layFlat = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, -Math.PI * 0.5, 0, 0), 0, halfT + 0.0035, outerH * 0.5);
    bodyParts.push(...localBody.map(layFlat));
    bezelParts.push(...localBezel.map(layFlat));
    screenParts.push(...localScreen.map(layFlat));
    accentParts.push(...localAccent.map(layFlat));

    // Low-profile desk corner pads under flat slate
    const padX = outerW * 0.42;
    const padZ = outerH * 0.42;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        accentParts.push(
          lod < 2 && !isPs1
            ? translateMesh(
                buildLevelingGlideMesh({
                  radiusMeters: 0.0068,
                  heightMeters: 0.0024,
                  lod: 2,
                  style,
                }),
                sx * padX,
                0,
                sz * padZ,
              )
            : buildBoxPanel(0.012, 0.0022, 0.012, sx * padX, 0.0011, sz * padZ, 0, 2, style),
        );
      }
    }
  } else {
    // Tilted stand pose: tiltAngleDegrees measured from horizontal floor (e.g. 65 deg => tilt back by -(90 - 65) = -25 deg)
    const tiltBackRad = (-(90 - params.tiltAngleDegrees) * Math.PI) / 180;
    const standLiftY = params.standStyle === 'desk-cradle' ? 0.012 : 0.004;

    const placeTilted = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, tiltBackRad, 0, 0), 0, standLiftY, 0);

    bodyParts.push(...localBody.map(placeTilted));
    bezelParts.push(...localBezel.map(placeTilted));
    screenParts.push(...localScreen.map(placeTilted));
    accentParts.push(...localAccent.map(placeTilted));

    if (params.standStyle === 'folio-easel') {
      // Origami magnetic folio backflap + floor base triangle connecting lower front edge back to easel rear foot
      const attachH = outerH * 0.62;
      const attachY = standLiftY + attachH * Math.cos(tiltBackRad);
      const attachZ = attachH * Math.sin(tiltBackRad) - halfT;
      const rearFootZ = attachZ - Math.max(0.075, attachH * 0.42);
      const folioW = outerW * 0.98;

      const folioFrontZ = params.hasKeyboardCover ? 0.016 : 0.018;
      const folioDepth = Math.max(0.08, folioFrontZ - rearFootZ);
      const folioCenterZ = (folioFrontZ + rearFootZ) * 0.5;

      // Floor folio flap (y in [0, 0.004])
      accentParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            shape: 'rounded-rectangle',
            widthMeters: folioW,
            depthMeters: folioDepth,
            thicknessMeters: 0.004,
            cornerRadiusMeters: 0.006,
            bevelMeters: 0,
            lod: 2,
            style,
            yBottomMeters: 0,
          }),
          0,
          0,
          folioCenterZ,
        ),
      );
      // Angled rear origami easel strut plate
      accentParts.push(
        buildStrutMesh({
          start: [0, attachY, attachZ],
          end: [0, 0.004, rearFootZ],
          widthMeters: folioW * 0.94,
          depthMeters: 0.0045,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    } else if (params.standStyle === 'desk-cradle') {
      const baseW = Math.max(0.11, outerW * 0.56);
      const baseD = Math.max(0.095, outerH * 0.48);
      accentParts.push(
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: baseW,
          depthMeters: baseD,
          thicknessMeters: 0.01,
          cornerRadiusMeters: 0.01,
          bevelMeters: bevel,
          lod,
          style,
          yBottomMeters: 0,
        }),
      );
      // Center upright support cradle neck + backrest plate (strictly behind tablet backplate -halfT)
      const neckW = baseW * 0.42;
      const backrestH = outerH * 0.46;
      accentParts.push(
        placeTilted(
          buildBoxPanel(neckW, backrestH, 0.01, 0, backrestH * 0.5, -halfT - 0.006, 0, 2, style),
        ),
        buildBoxPanel(
          neckW,
          standLiftY + 0.016,
          0.022,
          0,
          (standLiftY + 0.016) * 0.5 + 0.002,
          -halfT - 0.014,
          0,
          2,
          style,
        ),
        buildBoxPanel(baseW * 0.65, 0.006, 0.008, 0, standLiftY + 0.002, 0.014, 0, 2, style),
      );
    } else {
      // 'kickstand': hinged rear leg extending from rear center down to Y = 0
      const legStartY = standLiftY + outerH * 0.45 * Math.cos(tiltBackRad);
      const legStartZ = outerH * 0.45 * Math.sin(tiltBackRad) - halfT;
      accentParts.push(
        buildStrutMesh({
          start: [0, legStartY, legStartZ],
          end: [0, 0.002, legStartZ - Math.max(0.06, outerH * 0.32)],
          widthMeters: Math.max(0.04, outerW * 0.42),
          depthMeters: 0.004,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }

    // 5b. Detachable Magnetic Keyboard Folio Cover extending forward along Y = 0
    if (
      params.hasKeyboardCover &&
      params.orientation === 'landscape' &&
      !isEreader &&
      (params.standStyle === 'folio-easel' || params.standStyle === 'kickstand')
    ) {
      const deckW = outerW * 0.99;
      const deckD = Math.max(0.118, outerH * 0.64);
      const deckH = 0.006;
      const deckBackZ = 0.016;
      const deckCenterZ = deckBackZ + deckD * 0.5;
      accentParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
            widthMeters: deckW,
            depthMeters: deckD,
            thicknessMeters: deckH,
            cornerRadiusMeters: 0.006,
            bevelMeters: bevel * 0.5,
            lod: lod === 2 ? 2 : 1,
            style,
            yBottomMeters: 0,
          }),
          0,
          0,
          deckCenterZ,
        ),
      );
      if (lod < 2) {
        // Magnetic pogo hinge bar + scissor key matrix + wide trackpad island
        bezelParts.push(
          buildBoxPanel(deckW * 0.88, 0.004, 0.007, 0, deckH, deckBackZ + 0.003, 0, 2, style),
        );
        const keyZoneW = deckW * 0.88;
        const keyZoneD = deckD * 0.52;
        const keyStartZ = deckBackZ + 0.014;
        const rows = 5;
        const rowGap = 0.0018;
        const keyDepth = (keyZoneD - rowGap * (rows + 1)) / rows;
        if (lod === 0) {
          const cols = 13;
          const colGap = 0.0018;
          const keyW = (keyZoneW - colGap * (cols - 1)) / cols;
          for (let r = 0; r < rows; r += 1) {
            const kz = keyStartZ + rowGap + (r + 0.5) * (keyDepth + rowGap);
            for (let c = 0; c < cols; c += 1) {
              if (r === 4 && c >= 4 && c <= 8) {
                if (c !== 6) continue;
                bezelParts.push(
                  buildBoxPanel(keyW * 5 + colGap * 4, 0.0018, keyDepth, 0, deckH + 0.0009, kz, 0, 2, style),
                );
                continue;
              }
              const kx = -keyZoneW * 0.5 + (c + 0.5) * keyW + c * colGap;
              bezelParts.push(
                buildBoxPanel(keyW, 0.0018, keyDepth, kx, deckH + 0.0009, kz, 0, 2, style),
              );
            }
          }
        } else {
          for (let r = 0; r < rows; r += 1) {
            const kz = keyStartZ + rowGap + (r + 0.5) * (keyDepth + rowGap);
            bezelParts.push(
              buildBoxPanel(keyZoneW, 0.0016, keyDepth, 0, deckH + 0.0008, kz, 0, 2, style),
            );
          }
        }
        // Wide satin trackpad island at front palm deck
        const tpD = deckD * 0.27;
        const tpZ = deckBackZ + deckD - tpD * 0.5 - 0.007;
        bezelParts.push(
          buildBoxPanel(deckW * 0.36, 0.001, tpD, 0, deckH + 0.0005, tpZ, 0, 2, style),
        );
      }
    }
  }

  // Grounding correction so minimum Y sits strictly at Y = 0
  const preMinY = measureMinY([...bodyParts, ...bezelParts, ...screenParts, ...accentParts]);
  if (Math.abs(preMinY) > 1e-5) {
    const shift = (m: MeshData): MeshData => translateMesh(m, 0, -preMinY, 0);
    for (let i = 0; i < bodyParts.length; i += 1) {
      const m = bodyParts[i];
      if (m) bodyParts[i] = shift(m);
    }
    for (let i = 0; i < bezelParts.length; i += 1) {
      const m = bezelParts[i];
      if (m) bezelParts[i] = shift(m);
    }
    for (let i = 0; i < screenParts.length; i += 1) {
      const m = screenParts[i];
      if (m) screenParts[i] = shift(m);
    }
    for (let i = 0; i < accentParts.length; i += 1) {
      const m = accentParts[i];
      if (m) accentParts[i] = shift(m);
    }
  }

  // 6. V2 Design Style Components (Atompunk & Steampunk)
  const footW = outerW;
  const hasKeyboardDeck =
    params.hasKeyboardCover &&
    params.orientation === 'landscape' &&
    !isEreader &&
    (params.standStyle === 'folio-easel' || params.standStyle === 'kickstand');
  const keyboardDeckD = hasKeyboardDeck ? Math.max(0.118, outerH * 0.64) : 0;
  const keyboardFrontZ = hasKeyboardDeck ? 0.016 + keyboardDeckD : 0;
  const baseFootD = params.standStyle === 'flat' ? outerH : Math.max(0.11, outerH * 0.48);
  const v2SpanD = hasKeyboardDeck ? keyboardDeckD : baseFootD;
  const v2CenterZ = hasKeyboardDeck ? 0.016 + keyboardDeckD * 0.5 : 0;
  const v2FrontZ = hasKeyboardDeck ? keyboardFrontZ : baseFootD * 0.5;

  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.005, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.007));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: footW * (hasKeyboardDeck ? 0.99 : 0.8) + 0.004,
          spanMeters: v2SpanD + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.006,
          cornerRadiusMeters: 0.008,
          orientation: 'xz',
          lod,
          style,
        }),
        0,
        0.005,
        v2CenterZ,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.01,
      slotWidthMeters: 0.0038,
      slotDepthMeters: 0.003,
      spacingMeters: 0.005,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripY = hasKeyboardDeck ? 0.005 : 0.008;
    const stripZ = v2FrontZ + 0.001;
    builder.addPart({
      partId: 'atompunk-tablet-pocket',
      parentId: 'tablet-body',
      label: 'Atompunk Tablet Indicator Pocket',
      materialSlot: 'bezel',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-tablet-lenses',
      parentId: 'tablet-body',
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
    const isCradle = params.standStyle === 'desk-cradle';
    const isFlat = params.standStyle === 'flat';
    const spW = isCradle ? Math.max(0.11, outerW * 0.56) : footW;
    const spD = isCradle ? Math.max(0.095, outerH * 0.48) : v2SpanD;
    const spCenterZ = isCradle ? 0 : v2CenterZ;
    const spFrontZ = isCradle ? spD * 0.5 : v2FrontZ;
    const spTopY = isCradle ? 0.01 : isFlat ? chassisT + 0.002 : hasKeyboardDeck ? 0.006 : 0.01;

    if (lod === 0 && (isCradle || isFlat)) {
      accentParts.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: spW - 0.008,
          heightMeters: isCradle ? 0.01 : Math.min(0.014, chassisT),
          depthMeters: spD - 0.008,
          yBottomMeters: isFlat ? 0.002 : 0,
          bracketLengthMeters: 0.018,
          thicknessMeters: 0.0022,
          includeBottom: false,
          includeTop: true,
        }),
      );
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(
        0.014,
        Math.min(0.028, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.025) * 0.76),
      );
      const gearThick = Math.max(
        0.004,
        Math.min(0.009, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.006) * 0.85),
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
      accentParts.push(translateMesh(gear, spW * 0.5 + 0.001, gearR + 0.004, spCenterZ));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.014, Math.min(0.024, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018) * 0.92));
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.005,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = -spW * 0.32;
      const gy = dialR + 0.003;
      const gz = spFrontZ + 0.001;
      accentParts.push(translateMesh(dial.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-tablet-gauge-dial',
        parentId: 'tablet-body',
        label: 'Steampunk Cartography Pressure Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(dial.dialMesh, gx, gy, gz),
      });
    }

    const edisonBulb = buildEdisonFilamentTubeMesh({
      radiusMeters: 0.005,
      heightMeters: 0.018,
      lod: 1,
      style,
    });
    const bulbX = spW * 0.34;
    const bulbY = spTopY - 0.001;
    const bulbZ = spFrontZ - 0.016;
    accentParts.push(translateMesh(edisonBulb.hardwareMesh, bulbX, bulbY, bulbZ));
    builder.addPart({
      partId: 'steampunk-tablet-edison-bulb',
      parentId: 'tablet-body',
      label: 'Steampunk Edison Indicator Lamp',
      materialSlot: 'accent',
      material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(edisonBulb.glowMesh, bulbX, bulbY, bulbZ),
    });
  }

  builder.addPart({
    partId: 'tablet-body',
    parentId: null,
    label: 'Tablet Enclosure Shell',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (bezelParts.length > 0) {
    builder.addPart({
      partId: 'tablet-bezel',
      parentId: 'tablet-body',
      label: 'Display Bezel & Rear Camera Island',
      materialSlot: 'bezel',
      material: materials.bezel,
      mesh: mergeMeshes(bezelParts),
    });
  }

  if (screenParts.length > 0) {
    builder.addPart({
      partId: 'tablet-screen',
      parentId: 'tablet-body',
      label: 'Active Slate Display Glass',
      materialSlot: 'screen',
      material: materials.screen,
      mesh: mergeMeshes(screenParts),
    });
  }

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'tablet-stand-and-stylus',
      parentId: 'tablet-body',
      label: 'Folio Stand, Stylus & Tactile Keys',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'tablet-body',
    socketType: 'surface',
    position: [0, 0.012, v2FrontZ],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'tablet-body',
    socketType: 'socket',
    position: [footW * 0.4, 0.025, v2CenterZ],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  const supportMinZ = -baseFootD * 0.5;
  const supportMaxZ = hasKeyboardDeck ? keyboardFrontZ : baseFootD * 0.5;
  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-footW * 0.5, 0, supportMinZ],
      [footW * 0.5, 0, supportMinZ],
      [footW * 0.5, 0, supportMaxZ],
      [-footW * 0.5, 0, supportMaxZ],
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
