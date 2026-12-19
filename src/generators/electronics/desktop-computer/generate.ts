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
  DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
  DESKTOP_COMPUTER_GENERATOR_ID,
  DESKTOP_COMPUTER_GENERATOR_VERSION,
  type DesktopComputerParameters,
} from '../../../model/families/electronics/desktop-computer';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPedestalSupportComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { buildBoxPanel, buildUprightPanel } from '../monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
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
import { buildRevolutionSurfaceMesh, buildTubularRingMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildFilletedPolyline, buildSweepTubeMesh } from '../../shared/sweep';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createDesktopMaterials(recipe: AssetRecipe<DesktopComputerParameters>): {
  readonly body: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly glass: PartMaterialSpec;
  readonly led: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    DESKTOP_COMPUTER_GENERATOR_ID,
    DESKTOP_COMPUTER_GENERATOR_VERSION,
    'body',
  );
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    DESKTOP_COMPUTER_GENERATOR_ID,
    DESKTOP_COMPUTER_GENERATOR_VERSION,
    'accent',
  );
  const glassSeed = deriveSubSeedInt(
    recipe.seed,
    DESKTOP_COMPUTER_GENERATOR_ID,
    DESKTOP_COMPUTER_GENERATOR_VERSION,
    'glass',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    DESKTOP_COMPUTER_GENERATOR_ID,
    DESKTOP_COMPUTER_GENERATOR_VERSION,
    'led',
  );

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.2, p.roughness * 0.8) : p.roughness,
    metalness: p.bodyMaterial.startsWith('metal-') ? 0.82 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial.startsWith('metal-') ? p.wearRatio * 0.18 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness: p.accentMaterial === 'metal-chrome' ? 0.14 : Math.max(0.22, p.roughness * 0.72),
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.85
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.6,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation * 0.5,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'vertical',
    tintSeed: accentSeed,
  };

  const rawGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: p.glassColor,
    roughness: 0.08,
    metalness: 0.0,
    textureScale: 1.0,
    wear: p.wearRatio * 0.15,
    rust: 0.0,
    colorVariation: 0.01,
    finish: 'gloss',
    opacity: 0.38,
    clearcoat: 0.35,
    clearcoatRoughness: 0.1,
    grainDirection: 'vertical',
    tintSeed: glassSeed,
  };

  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isPoweredOn ? p.ledColor : '#1f242c',
    roughness: 0.16,
    metalness: 0.0,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: 'solid-color',
    emissiveIntensity: p.isPoweredOn ? 1.35 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const glass = harmonizeRetroFuturistMaterial(designStyle, 'aqua-glass', rawGlass, {
    defaultBaseColor: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.glassColor,
    defaultWear: 0,
    defaultRoughness: 0.08,
    condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'glass'),
  });

  const led = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawLed, {
    defaultBaseColor: DESKTOP_COMPUTER_DEFAULT_PARAMETERS.ledColor,
    defaultWear: 0,
    defaultRoughness: 0.16,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { body, accent, glass, led };
}

/**
 * Builds a centered multi-blade axial PC cooling fan in the XY plane (airflow along Z)
 * with outer shroud ring, twisted fan blades, and turned rotor hub.
 */
function buildCoolingFanMesh(
  radius: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): { readonly hubAndBlades: MeshData; readonly ring: MeshData } {
  const hubAndBladesParts: MeshData[] = [];
  const ringSegs = lod === 0 ? 16 : 10;
  const ring = rotateMeshEulerXYZ(
    buildTubularRingMesh({
      yCenterMeters: 0,
      majorRadiusMeters: radius,
      tubeRadiusMeters: Math.max(0.004, radius * 0.085),
      radialSegments: ringSegs,
      tubeSegments: 6,
    }),
    Math.PI * 0.5,
    0,
    0,
  );

  // Outer square mounting frame corners at LOD0
  if (lod === 0) {
    const cornerOffset = radius * 0.88;
    for (const sx of [-1, 1] as const) {
      for (const sy of [-1, 1] as const) {
        hubAndBladesParts.push(
          buildBoxPanel(0.011, 0.011, 0.014, sx * cornerOffset, sy * cornerOffset, -0.003, 0, 2, style),
        );
      }
    }
  }

  // Turned rotor hub
  hubAndBladesParts.push(
    translateMesh(
      rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: radius * 0.34 },
            { y: 0.014, radius: radius * 0.3 },
          ],
          radialSegments: lod === 0 ? 10 : 8,
          capBottom: true,
          capTop: true,
        }),
        Math.PI * 0.5,
        0,
        0,
      ),
      0,
      0,
      -0.007,
    ),
  );

  // Angled swept impeller blades
  const bladeCount = lod === 0 ? 7 : 4;
  const bladeLen = radius * 0.62;
  const bladeW = Math.max(0.009, radius * 0.24);
  for (let b = 0; b < bladeCount; b += 1) {
    const angle = (b / bladeCount) * Math.PI * 2;
    const rawBlade = buildBoxPanel(bladeLen, bladeW, 0.003, bladeLen * 0.52 + radius * 0.22, 0, 0, 0, 2, style);
    const pitched = rotateMeshEulerXYZ(rawBlade, 0.42, 0, angle);
    hubAndBladesParts.push(pitched);
  }

  return {
    hubAndBlades: mergeMeshes(hubAndBladesParts),
    ring,
  };
}

export function generateDesktopComputerAsset(
  recipe: AssetRecipe<DesktopComputerParameters>,
): AssetResult<DesktopComputerParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isRetroDesktop = params.caseFormat === 'retro-horizontal';
  const isItx = params.caseFormat === 'mini-itx';
  const isPanoramic = params.caseFormat === 'panoramic-cube';
  const isWorkstationPro = params.caseFormat === 'workstation-pro';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.003;

  const width = params.widthMeters;
  const totalH = params.heightMeters;
  const depth = params.depthMeters;
  const hw = width * 0.5;
  const hd = depth * 0.5;

  const footH = isRetroDesktop ? 0.008 : isWorkstationPro ? 0.022 : 0.018;
  const topHandleClearance = isWorkstationPro ? 0.042 : 0;
  const caseBotY = footH;
  const caseH = Math.max(0.08, totalH - footH - topHandleClearance);
  const caseCenterY = caseBotY + caseH * 0.5;
  const caseTopY = caseBotY + caseH;

  const wallT = Math.min(0.014, width * 0.06);
  const hasVisibleInterior = !isRetroDesktop && params.hasGlassPanel && lod < 2;

  const builder = createAssemblyBuilder();
  const materials = createDesktopMaterials(recipe);
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    DESKTOP_COMPUTER_GENERATOR_ID,
    DESKTOP_COMPUTER_GENERATOR_VERSION,
    'accent',
  );

  const bodyParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const ledParts: MeshData[] = [];
  const glassParts: MeshData[] = [];

  // 1. Chassis Grounding Feet / Workstation Skid Rails strictly grounded at Y = 0
  const footInsetX = Math.max(0.02, hw - 0.028);
  const footInsetZ = Math.max(0.03, hd - 0.036);
  const footDiam = isRetroDesktop ? 0.028 : 0.036;
  const useBulletFeet = designStyle === 'atompunk' && lod < 2;

  if (isWorkstationPro) {
    // Forged twin skid rails with ground resting pads strictly seated at Y = 0
    const railX = Math.max(0.03, hw - 0.026);
    const padH = 0.005;
    for (const sx of [-1, 1] as const) {
      const rx = sx * railX;
      for (const fz of [-footInsetZ, footInsetZ] as const) {
        accentParts.push(
          buildBoxPanel(0.024, padH, 0.036, rx, padH * 0.5, fz, 0, 2, style, 0.004),
        );
      }
      if (lod === 2) {
        accentParts.push(
          buildBoxPanel(0.016, footH - padH + 0.002, depth * 0.84, rx, padH + (footH - padH) * 0.5, 0, 0, 2, style),
        );
      } else {
        const skidPath = buildFilletedPolyline({
          points: [
            [rx, caseBotY + 0.004, -footInsetZ - 0.006],
            [rx, padH + 0.007, -footInsetZ + 0.01],
            [rx, padH + 0.007, footInsetZ - 0.01],
            [rx, caseBotY + 0.004, footInsetZ + 0.006],
          ],
          bendRadiusMeters: 0.012,
          segmentsPerBend: lod === 0 ? 3 : 2,
        });
        accentParts.push(
          buildSweepTubeMesh({
            path: skidPath,
            radiusXMeters: 0.008,
            crossSection: 'round',
            capEnds: true,
            lod: lod === 0 ? 1 : 2,
            style,
          }),
        );
      }
    }
  } else {
    for (const fx of [-footInsetX, footInsetX] as const) {
      for (const fz of [-footInsetZ, footInsetZ] as const) {
        if (useBulletFeet) {
          accentParts.push(
            translateMesh(
              buildPedestalSupportComponent({
                bottomRadiusMeters: footDiam * 0.62,
                waistRadiusMeters: footDiam * 0.35,
                topRadiusMeters: footDiam * 0.45,
                heightMeters: footH + 0.002,
                lod: 1,
                style,
              }),
              fx,
              0,
              fz,
            ),
          );
        } else if (lod < 2 && !isPs1) {
          accentParts.push(
            translateMesh(
              buildLevelingGlideMesh({
                radiusMeters: footDiam * 0.5,
                heightMeters: footH + 0.002,
                lod: 1,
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
                widthMeters: footDiam,
                depthMeters: footDiam,
                thicknessMeters: footH + 0.002,
                bevelMeters: lod === 2 ? 0 : 0.0015,
                lod: lod === 2 ? 2 : 1,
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
  }

  // 2. Main Case Shell + Internal Hardware Chamber
  const frontBezelT = isPanoramic ? 0.016 : 0.022;
  const mainBodyD = depth - frontBezelT;
  const mainBodyCenterZ = -frontBezelT * 0.5;
  const frontFaceZ = hd - frontBezelT;
  const panoramicChamberSplitX = Math.min(hw - 0.072, hw * 0.24);

  if (hasVisibleInterior) {
    // Bottom plate, top plate, right (+X) outer wall, rear I/O wall
    bodyParts.push(
      buildBoxPanel(width, wallT, mainBodyD, 0, caseBotY + wallT * 0.5, mainBodyCenterZ, bevel, lod, style),
      buildBoxPanel(width, wallT, mainBodyD, 0, caseTopY - wallT * 0.5, mainBodyCenterZ, bevel, lod, style),
      buildBoxPanel(wallT, caseH, mainBodyD, hw - wallT * 0.5, caseCenterY, mainBodyCenterZ, bevel, lod, style),
      buildUprightPanel(width, caseH, wallT, 0, caseCenterY, -hd, bevel, lod, style),
    );

    if (isPanoramic) {
      // Pillarless dual-chamber layout: inner motherboard spine wall separating right cable/PSU chamber & angled fan column
      const spineD = mainBodyD * 0.72;
      const spineZ = -hd + wallT + spineD * 0.5;
      bodyParts.push(
        buildBoxPanel(wallT, caseH - wallT * 2, spineD, panoramicChamberSplitX, caseCenterY, spineZ, 0, 2, style),
      );
      // Right-front vertical structural strip framing the front right fascia
      const frontRightStripW = hw - panoramicChamberSplitX;
      bodyParts.push(
        buildUprightPanel(
          frontRightStripW,
          caseH,
          frontBezelT,
          panoramicChamberSplitX + frontRightStripW * 0.5,
          caseCenterY,
          frontFaceZ,
          bevel * 0.5,
          lod,
          style,
        ),
      );
      // Wrap-around L-corner tempered glass: left (-X) panel + front (+Z) showcase panel meeting seamlessly
      const glassLeftZSpan = depth - 0.016;
      const glassYSpan = caseH - 0.016;
      const frontGlassW = Math.max(0.08, panoramicChamberSplitX - (-hw + 0.004));
      const frontGlassCenterX = (-hw + 0.004 + panoramicChamberSplitX) * 0.5;
      glassParts.push(
        buildBoxPanel(0.005, glassYSpan, glassLeftZSpan, -hw + 0.0025, caseCenterY, 0, 0.001, 2, style),
        buildBoxPanel(frontGlassW, glassYSpan, 0.005, frontGlassCenterX, caseCenterY, hd - 0.003, 0.001, 2, style),
      );
      // Ceramic black frit trim rails framing top & bottom of panoramic glass
      if (lod === 0) {
        accentParts.push(
          buildBoxPanel(0.006, 0.01, glassLeftZSpan, -hw + 0.003, caseTopY - 0.011, 0, 0, 2, style),
          buildBoxPanel(0.006, 0.01, glassLeftZSpan, -hw + 0.003, caseBotY + 0.011, 0, 0, 2, style),
          buildBoxPanel(frontGlassW, 0.01, 0.006, frontGlassCenterX, caseTopY - 0.011, hd - 0.003, 0, 2, style),
          buildBoxPanel(frontGlassW, 0.01, 0.006, frontGlassCenterX, caseBotY + 0.011, hd - 0.003, 0, 2, style),
        );
      }
    } else {
      // Standard front inner divider bulkhead supporting front fans
      bodyParts.push(
        buildUprightPanel(width, caseH, wallT, 0, caseCenterY, frontFaceZ - wallT, 0, 2, style),
      );

      // Tempered Glass Side Panel (-X) + 4 thumbscrews + ceramic border strips
      const glassZSpan = mainBodyD - 0.016;
      const glassYSpan = caseH - 0.016;
      glassParts.push(
        buildBoxPanel(0.005, glassYSpan, glassZSpan, -hw + 0.0025, caseCenterY, mainBodyCenterZ, 0.001, 2, style),
      );
      if (lod === 0) {
        accentParts.push(
          buildBoxPanel(0.006, 0.01, glassZSpan, -hw + 0.003, caseTopY - 0.011, mainBodyCenterZ, 0, 2, style),
          buildBoxPanel(0.006, 0.01, glassZSpan, -hw + 0.003, caseBotY + 0.011, mainBodyCenterZ, 0, 2, style),
        );
      }

      const thumbscrew =
        lod === 0 && !isPs1
          ? buildTurnedKnobMesh({
              radiusMeters: 0.0065,
              lengthMeters: 0.0085,
              axis: '-x',
              fluted: true,
              lod: 2,
              style,
            })
          : null;
      for (const sy of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          const ty = caseCenterY + sy * (glassYSpan * 0.5 - 0.018);
          const tz = mainBodyCenterZ + sz * (glassZSpan * 0.5 - 0.018);
          accentParts.push(
            thumbscrew
              ? translateMesh(thumbscrew, -hw + 0.0005, ty, tz)
              : buildBoxPanel(0.008, 0.012, 0.012, -hw - 0.002, ty, tz, 0, 2, style),
          );
        }
      }
    }

    // Internal hardware chamber (PSU Shroud / Dual-Chamber, Motherboard, VRM/M.2 Heatsinks, 4x RAM, CPU Cooler, GPU, Braided Cables)
    const innerH = caseH - wallT * 2;
    const innerD = mainBodyD - wallT * 2;
    const psuH = isPanoramic ? Math.min(0.042, innerH * 0.12) : Math.min(0.088, innerH * 0.23);
    const psuTopY = caseBotY + wallT + psuH;

    if (!isPanoramic) {
      accentParts.push(
        buildBoxPanel(
          width - wallT * 1.5,
          psuH,
          innerD,
          0,
          caseBotY + wallT + psuH * 0.5,
          mainBodyCenterZ,
          0.002,
          2,
          style,
        ),
      );
    } else {
      // Clean bottom radiator / intake deck floor
      accentParts.push(
        buildBoxPanel(
          panoramicChamberSplitX + hw - wallT,
          0.014,
          innerD * 0.85,
          (panoramicChamberSplitX - hw) * 0.5,
          caseBotY + wallT + 0.007,
          mainBodyCenterZ,
          0.001,
          2,
          style,
        ),
      );
    }

    // Motherboard PCB + VRM Heatsinks + 4x RAM DIMMs + M.2 Armor
    const moboX = isPanoramic ? panoramicChamberSplitX - 0.012 : hw - wallT - 0.012;
    const moboH = innerH - psuH - (params.coolingSystem === 'liquid-aio' ? 0.068 : 0.025);
    const moboD = innerD * (isPanoramic ? 0.58 : 0.64);
    const moboCenterY = psuTopY + moboH * 0.5 + 0.012;
    const moboCenterZ = -hd + wallT + moboD * 0.5 + 0.02;
    accentParts.push(
      buildBoxPanel(0.008, moboH, moboD, moboX, moboCenterY, moboCenterZ, 0, 2, style),
    );

    if (lod === 0) {
      // L-shaped VRM aluminum heatsinks & rear I/O shroud
      accentParts.push(
        buildBoxPanel(0.018, moboH * 0.36, 0.024, moboX - 0.01, moboCenterY + moboH * 0.16, moboCenterZ - moboD * 0.36, 0.001, 2, style),
        buildBoxPanel(0.016, 0.022, moboD * 0.34, moboX - 0.009, moboCenterY + moboH * 0.38, moboCenterZ - moboD * 0.1, 0.001, 2, style),
      );
      // 4 vertical RAM DIMM sticks (+Z of CPU socket)
      for (let r = 0; r < 4; r += 1) {
        const rz = moboCenterZ + moboD * 0.12 + r * 0.0095;
        const ry = moboCenterY + moboH * 0.16;
        accentParts.push(buildBoxPanel(0.036, 0.088, 0.005, moboX - 0.02, ry, rz, 0, 2, style));
        if (params.isPoweredOn) {
          ledParts.push(buildBoxPanel(0.004, 0.082, 0.004, moboX - 0.038, ry, rz, 0, 2, style));
        }
      }
      // M.2 NVMe shield armor plate below CPU socket
      accentParts.push(
        buildBoxPanel(0.008, 0.022, moboD * 0.34, moboX - 0.007, moboCenterY - moboH * 0.06, moboCenterZ - moboD * 0.05, 0, 2, style),
      );
      // 2 vertical rubberized oval cable routing grommets along motherboard tray edge
      const grommetZ = moboCenterZ + moboD * 0.52;
      for (const gy of [moboCenterY + moboH * 0.22, moboCenterY - moboH * 0.14] as const) {
        accentParts.push(
          buildBoxPanel(0.005, 0.042, 0.022, moboX - 0.001, gy, grommetZ, 0.002, 2, style),
        );
      }
      // Curved 24-pin ATX braided power cable
      const atxStartZ = moboCenterZ + moboD * 0.34;
      const atxEndZ = moboCenterZ + moboD * 0.48;
      if (atxEndZ - atxStartZ >= 0.016) {
        const atxCable = buildFilletedPolyline({
          points: [
            [moboX - 0.01, moboCenterY + moboH * 0.14, atxStartZ],
            [moboX - 0.032, moboCenterY + moboH * 0.1, (atxStartZ + atxEndZ) * 0.5],
            [moboX - 0.004, moboCenterY + moboH * 0.06, atxEndZ],
          ],
          bendRadiusMeters: 0.012,
          segmentsPerBend: 2,
        });
        accentParts.push(
          buildSweepTubeMesh({
            path: atxCable,
            radiusXMeters: 0.0055,
            crossSection: 'round',
            capEnds: true,
            lod: 2,
            style,
          }),
        );
      }
    }

    // CPU Cooling System ('air-tower' or 'liquid-aio')
    const coolerY = moboCenterY + moboH * 0.16;
    const coolerZ = moboCenterZ - moboD * 0.1;
    if (params.coolingSystem === 'liquid-aio') {
      // Machined circular CPU pump block + LED ring
      const pumpR = Math.min(0.034, moboD * 0.16);
      const pumpLen = 0.044;
      accentParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: pumpR },
                { y: pumpLen, radius: pumpR * 0.9 },
              ],
              radialSegments: lod === 0 ? 12 : 8,
              capBottom: true,
              capTop: true,
            }),
            0,
            0,
            Math.PI * 0.5,
          ),
          moboX - 0.004,
          coolerY,
          coolerZ,
        ),
      );
      if (params.isPoweredOn) {
        ledParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildTubularRingMesh({
                yCenterMeters: 0,
                majorRadiusMeters: pumpR * 0.72,
                tubeRadiusMeters: 0.0035,
                radialSegments: 12,
                tubeSegments: 6,
              }),
              0,
              0,
              Math.PI * 0.5,
            ),
            moboX - pumpLen - 0.004,
            coolerY,
            coolerZ,
          ),
        );
      }

      // Top-mounted finned radiator + dual top exhaust fan housings
      const radLen = Math.min(innerD * 0.66, 0.28);
      const radW = Math.min(moboX - (-hw) - 0.025, 0.12);
      const radX = moboX - radW * 0.5 - 0.012;
      const radY = caseTopY - wallT - 0.016;
      const radZ = mainBodyCenterZ - 0.015;
      accentParts.push(
        buildBoxPanel(radW, 0.024, radLen, radX, radY, radZ, 0.002, 2, style),
      );

      if (lod === 0) {
        // Dual top radiator fans facing downward
        for (const fOff of [-radLen * 0.25, radLen * 0.25] as const) {
          const topFan = buildCoolingFanMesh(Math.min(radW * 0.42, 0.052), 1, style);
          const fanRot = rotateMeshEulerXYZ(topFan.hubAndBlades, Math.PI * 0.5, 0, 0);
          const ringRot = rotateMeshEulerXYZ(topFan.ring, Math.PI * 0.5, 0, 0);
          accentParts.push(translateMesh(fanRot, radX, radY - 0.014, radZ + fOff));
          if (params.isPoweredOn) {
            ledParts.push(translateMesh(ringRot, radX, radY - 0.014, radZ + fOff));
          } else {
            accentParts.push(translateMesh(ringRot, radX, radY - 0.014, radZ + fOff));
          }
        }
      }

      // Dual curved braided coolant hoses from pump to top radiator fittings
      const radFittingZ = Math.max(coolerZ + 0.045, radZ + radLen * 0.42);
      const hoseMidX = Math.min(moboX - pumpLen - 0.022, radX);
      for (const hoseOff of [-0.011, 0.011] as const) {
        const startZ = coolerZ + 0.016 + hoseOff;
        const midZ = (startZ + radFittingZ) * 0.5;
        const hosePath = buildFilletedPolyline({
          points: [
            [moboX - pumpLen * 0.72, coolerY + 0.006, startZ],
            [hoseMidX + hoseOff * 0.5, (coolerY + radY) * 0.48, midZ],
            [radX + hoseOff * 0.6, radY - 0.01, radFittingZ],
          ],
          bendRadiusMeters: 0.022,
          segmentsPerBend: lod === 0 ? 3 : 2,
        });
        accentParts.push(
          buildSweepTubeMesh({
            path: hosePath,
            radiusXMeters: 0.0055,
            crossSection: 'round',
            capEnds: true,
            lod: 2,
            style,
          }),
        );
      }
    } else {
      // Multi-plate Air Tower Cooler + Heatpipe end caps + front tower fan
      const coolerSize = Math.min(0.11, moboD * 0.36);
      const coolerExtendX = Math.min(Math.max(0.065, moboX - (-hw) - 0.03), 0.115);
      const coolerW = coolerSize * 0.72;
      const finPlates = lod === 0 ? 5 : 1;
      if (finPlates > 1) {
        for (let fp = 0; fp < finPlates; fp += 1) {
          const fx = moboX - 0.02 - (fp / (finPlates - 1)) * (coolerExtendX - 0.02);
          accentParts.push(buildBoxPanel(0.004, coolerSize, coolerW, fx, coolerY, coolerZ, 0, 2, style));
        }
        // Central copper cold-plate spine + 4 top heatpipe caps
        accentParts.push(
          buildBoxPanel(coolerExtendX * 0.85, coolerSize * 0.32, coolerW * 0.42, moboX - coolerExtendX * 0.48, coolerY, coolerZ, 0, 2, style),
        );
        for (const hx of [-0.02, 0.02] as const) {
          for (const hz of [-0.018, 0.018] as const) {
            accentParts.push(
              buildBoxPanel(0.007, 0.014, 0.007, moboX - coolerExtendX * 0.5 + hx, coolerY + coolerSize * 0.52, coolerZ + hz, 0, 2, style),
            );
          }
        }
      } else {
        accentParts.push(
          buildBoxPanel(coolerExtendX, coolerSize, coolerW, moboX - coolerExtendX * 0.5, coolerY, coolerZ, 0.002, lod, style),
        );
      }
    }

    // Multi-part Dedicated Graphics Card (Horizontal or Vertical Riser Mount with Twin Axial Fans)
    const gpuLenZ = Math.min(innerD * (isPanoramic ? 0.54 : 0.7), moboD * (isPanoramic ? 0.95 : 1.06));
    const gpuW = Math.min(Math.max(0.065, moboX - (-hw) - 0.03), 0.115);
    const gpuY = moboCenterY - moboH * 0.22;
    const gpuZ = -hd + wallT + gpuLenZ * 0.5 + 0.015;
    const useVerticalGpu = params.hasVerticalGpu && width >= 0.21;

    if (useVerticalGpu) {
      const cardThickX = 0.036;
      const cardTallY = Math.min(0.112, Math.max(0.072, innerH * 0.28));
      const cardX = Math.max(-hw + wallT + cardThickX * 0.5 + 0.022, moboX - 0.072);
      const cardCenterY = Math.max(psuTopY + cardTallY * 0.5 + 0.012, gpuY);
      // Vertical steel PCIe riser bracket anchored to PSU deck + main card shroud + backplate
      accentParts.push(
        buildBoxPanel(0.044, cardCenterY - psuTopY + 0.006, gpuLenZ * 0.52, cardX + 0.008, (cardCenterY + psuTopY) * 0.5, gpuZ, 0.001, 2, style),
        buildBoxPanel(0.005, cardTallY, gpuLenZ, cardX + cardThickX * 0.5 + 0.002, cardCenterY, gpuZ, 0, 2, style),
      );
      bodyParts.push(
        buildBoxPanel(cardThickX, cardTallY, gpuLenZ, cardX, cardCenterY, gpuZ, 0.002, 2, style),
      );
      // Twin exposed axial GPU cooler fans facing -X tempered glass
      const gpuFanR = Math.min(cardTallY * 0.4, gpuLenZ * 0.2);
      for (const fzOff of [-gpuLenZ * 0.24, gpuLenZ * 0.24] as const) {
        const gpuFan = buildCoolingFanMesh(gpuFanR, 1, style);
        const fHub = rotateMeshEulerXYZ(gpuFan.hubAndBlades, 0, -Math.PI * 0.5, 0);
        const fRing = rotateMeshEulerXYZ(gpuFan.ring, 0, -Math.PI * 0.5, 0);
        accentParts.push(translateMesh(fHub, cardX - cardThickX * 0.5 - 0.003, cardCenterY, gpuZ + fzOff));
        if (params.isPoweredOn) {
          ledParts.push(translateMesh(fRing, cardX - cardThickX * 0.5 - 0.003, cardCenterY, gpuZ + fzOff));
        } else {
          accentParts.push(translateMesh(fRing, cardX - cardThickX * 0.5 - 0.003, cardCenterY, gpuZ + fzOff));
        }
      }
      if (params.isPoweredOn) {
        ledParts.push(
          buildBoxPanel(0.006, 0.005, gpuLenZ * 0.5, cardX - cardThickX * 0.35, cardCenterY + cardTallY * 0.5 + 0.002, gpuZ, 0, 2, style),
        );
      }
      if (lod === 0) {
        const finCount = 4;
        for (let f = 0; f < finCount; f += 1) {
          const fz = gpuZ - gpuLenZ * 0.38 + (f / (finCount - 1)) * (gpuLenZ * 0.76);
          accentParts.push(
            buildBoxPanel(cardThickX * 0.7, 0.004, 0.004, cardX, cardCenterY + cardTallY * 0.5 + 0.001, fz, 0, 2, style),
          );
        }
      }
    } else {
      // Standard Horizontal GPU shroud + metallic backplate + heatsink fins + LED bar
      bodyParts.push(buildBoxPanel(gpuW, 0.032, gpuLenZ, moboX - gpuW * 0.5, gpuY, gpuZ, 0.002, 2, style));
      accentParts.push(buildBoxPanel(gpuW + 0.002, 0.005, gpuLenZ, moboX - gpuW * 0.5, gpuY + 0.018, gpuZ, 0, 2, style));
      if (lod === 0) {
        const finCount = 4;
        for (let f = 0; f < finCount; f += 1) {
          const fz = gpuZ - gpuLenZ * 0.38 + (f / (finCount - 1)) * (gpuLenZ * 0.76);
          accentParts.push(
            buildBoxPanel(0.004, 0.014, 0.004, moboX - gpuW - 0.001, gpuY - 0.004, fz, 0, 2, style),
          );
        }
      }
      if (params.isPoweredOn) {
        ledParts.push(
          buildBoxPanel(0.004, 0.006, gpuLenZ * 0.42, moboX - gpuW - 0.001, gpuY + 0.004, gpuZ, 0, 2, style),
        );
      }
    }

    if (lod === 0) {
      // Curved PCIe GPU power cable routing down cleanly
      const pcieStartY = useVerticalGpu ? gpuY + 0.025 : gpuY - 0.004;
      const pcieEndY = psuTopY + 0.002;
      if (pcieStartY - pcieEndY >= 0.022) {
        const pcieZ = gpuZ + gpuLenZ * 0.3;
        const pciePath = buildFilletedPolyline({
          points: [
            [moboX - gpuW * 0.76, pcieStartY, pcieZ],
            [moboX - gpuW * 0.86, (pcieStartY + pcieEndY) * 0.5, pcieZ + 0.014],
            [moboX - gpuW * 0.4, pcieEndY, pcieZ + 0.016],
          ],
          bendRadiusMeters: 0.012,
          segmentsPerBend: 2,
        });
        accentParts.push(
          buildSweepTubeMesh({
            path: pciePath,
            radiusXMeters: 0.0045,
            crossSection: 'round',
            capEnds: true,
            lod: 2,
            style,
          }),
        );
      }
    }
  } else {
    // Closed chassis box
    bodyParts.push(
      buildUprightPanel(
        width,
        caseH,
        mainBodyD,
        0,
        caseCenterY,
        -hd,
        bevel,
        lod,
        style,
        lod === 2 || isPs1 ? 0 : isWorkstationPro ? 0.012 : 0.006,
      ),
    );
    if (isWorkstationPro && lod < 2) {
      // Side recessed lock latch & ventilation channel on closed workstation side panel
      accentParts.push(
        buildBoxPanel(0.006, 0.042, 0.024, -hw - 0.001, caseTopY - 0.075, 0, 0, 2, style),
      );
    }
  }

  // 3. Front Fascia Frame & Style Detail (skip main glass region on panoramic-cube)
  const bezelPad = 0.016;
  const frontZoneW = isPanoramic ? Math.max(0.045, hw - panoramicChamberSplitX - 0.012) : width - bezelPad * 2;
  const frontZoneCenterX = isPanoramic ? (panoramicChamberSplitX + hw) * 0.5 : 0;
  const frontZoneH = caseH - bezelPad * 2;

  if (!isPanoramic) {
    if (params.frontStyle === 'solid-vented') {
      bodyParts.push(
        buildUprightPanel(
          width - 0.008,
          caseH - 0.004,
          frontBezelT,
          0,
          caseCenterY,
          frontFaceZ + 0.002,
          bevel,
          lod,
          style,
          lod === 2 ? 0 : isWorkstationPro ? 0.01 : 0.005,
        ),
      );
      if (isWorkstationPro && lod < 2) {
        // Vertical perimeter intake seam accent strip
        accentParts.push(
          buildUprightPanel(width - 0.014, 0.004, 0.004, 0, caseBotY + 0.022, frontFaceZ + frontBezelT + 0.002, 0, 2, style),
        );
      }
    } else {
      const sideW = bezelPad;
      bodyParts.push(
        buildUprightPanel(width, bezelPad, frontBezelT, 0, caseTopY - bezelPad * 0.5, frontFaceZ, bevel * 0.5, lod, style),
        buildUprightPanel(width, bezelPad, frontBezelT, 0, caseBotY + bezelPad * 0.5, frontFaceZ, bevel * 0.5, lod, style),
        buildUprightPanel(sideW, frontZoneH, frontBezelT, -hw + sideW * 0.5, caseCenterY, frontFaceZ, bevel * 0.5, lod, style),
        buildUprightPanel(sideW, frontZoneH, frontBezelT, hw - sideW * 0.5, caseCenterY, frontFaceZ, bevel * 0.5, lod, style),
      );

      accentParts.push(
        buildUprightPanel(frontZoneW, frontZoneH, 0.004, 0, caseCenterY, frontFaceZ + 0.002, 0, 2, style),
      );

      if (lod < 2) {
        if (params.frontStyle === 'slatted') {
          const slatCount = isRetroDesktop ? 8 : lod === 0 ? 7 : 4;
          for (let s = 0; s < slatCount; s += 1) {
            const sx = -frontZoneW * 0.42 + (s / Math.max(1, slatCount - 1)) * (frontZoneW * 0.84);
            bodyParts.push(
              buildUprightPanel(0.008, frontZoneH * 0.94, 0.012, sx, caseCenterY, frontFaceZ + 0.008, 0.001, 2, style),
            );
          }
        } else if (isWorkstationPro) {
          // Machined vertical + horizontal cheesegrater airflow lattice ribs
          const colCount = lod === 0 ? 5 : 3;
          const rowCount = lod === 0 ? 9 : 5;
          for (let c = 0; c < colCount; c += 1) {
            const cx = -frontZoneW * 0.38 + (c / Math.max(1, colCount - 1)) * (frontZoneW * 0.76);
            accentParts.push(
              buildUprightPanel(0.004, frontZoneH * 0.92, 0.006, cx, caseCenterY, frontFaceZ + 0.008, 0, 2, style),
            );
          }
          for (let r = 0; r < rowCount; r += 1) {
            const ry = caseBotY + bezelPad + ((r + 0.5) / rowCount) * frontZoneH;
            accentParts.push(
              buildUprightPanel(frontZoneW * 0.92, 0.004, 0.007, 0, ry, frontFaceZ + 0.009, 0, 2, style),
            );
          }
        } else {
          const ribCount = lod === 0 ? 10 : 5;
          for (let r = 0; r < ribCount; r += 1) {
            const ry = caseBotY + bezelPad + ((r + 0.5) / ribCount) * frontZoneH;
            accentParts.push(
              buildUprightPanel(frontZoneW * 0.92, 0.005, 0.006, 0, ry, frontFaceZ + 0.009, 0, 2, style),
            );
          }
        }
      }
    }
  } else if (lod < 2) {
    // Panoramic cube right-strip front intake slots
    const stripSlotCount = lod === 0 ? 7 : 4;
    for (let s = 0; s < stripSlotCount; s += 1) {
      const sy = caseBotY + bezelPad + ((s + 0.5) / stripSlotCount) * frontZoneH;
      accentParts.push(
        buildBoxPanel(frontZoneW * 0.72, 0.005, 0.006, frontZoneCenterX, sy, hd - 0.001, 0, 2, style),
      );
    }
  }

  // Bladed Intake Fans (front column or panoramic inner right column facing -X) + Rear Exhaust Fan
  if (params.fanCount > 0 && lod < 2 && !isRetroDesktop) {
    const fanZoneH = frontZoneH * (params.hasOpticalBay && !isPanoramic ? 0.72 : 0.9);
    const fanZoneBotY = caseBotY + bezelPad + 0.01;
    const fanR = isPanoramic
      ? Math.min(0.056, fanZoneH / (params.fanCount * 2.15))
      : Math.min(frontZoneW * 0.38, fanZoneH / (params.fanCount * 2.15), 0.062);

    for (let f = 0; f < params.fanCount; f += 1) {
      const fy = fanZoneBotY + ((f + 0.5) / params.fanCount) * fanZoneH;
      const builtFan = buildCoolingFanMesh(fanR, lod, style);
      if (isPanoramic) {
        // Mount inside front-right spine column facing into the glass chamber (-X)
        const fx = panoramicChamberSplitX - 0.006;
        const fz = frontFaceZ - fanR - 0.02;
        const rotHub = rotateMeshEulerXYZ(builtFan.hubAndBlades, 0, -Math.PI * 0.5, 0);
        const rotRing = rotateMeshEulerXYZ(builtFan.ring, 0, -Math.PI * 0.5, 0);
        accentParts.push(translateMesh(rotHub, fx, fy, fz));
        if (params.isPoweredOn) {
          ledParts.push(translateMesh(rotRing, fx, fy, fz));
        } else {
          accentParts.push(translateMesh(rotRing, fx, fy, fz));
        }
      } else {
        const fz = frontFaceZ - (params.frontStyle === 'solid-vented' ? 0.025 : 0.002);
        accentParts.push(translateMesh(builtFan.hubAndBlades, 0, fy, fz));
        if (params.isPoweredOn) {
          ledParts.push(translateMesh(builtFan.ring, 0, fy, fz));
        } else {
          accentParts.push(translateMesh(builtFan.ring, 0, fy, fz));
        }
      }
    }
  }

  // Rear 120mm exhaust fan at upper rear -Z wall (LOD < 2, non-retro)
  if (lod < 2 && !isRetroDesktop) {
    const rearFanR = Math.min(0.048, width * 0.22);
    const rearFan = buildCoolingFanMesh(rearFanR, lod, style);
    const rearFanX = isPanoramic ? (panoramicChamberSplitX - hw) * 0.5 : -hw * 0.14;
    const rearFanY = caseTopY - wallT - rearFanR - 0.022;
    const rearFanZ = -hd + 0.002;
    accentParts.push(translateMesh(rearFan.hubAndBlades, rearFanX, rearFanY, rearFanZ));
    if (params.isPoweredOn) {
      ledParts.push(translateMesh(rearFan.ring, rearFanX, rearFanY, rearFanZ));
    } else {
      accentParts.push(translateMesh(rearFan.ring, rearFanX, rearFanY, rearFanZ));
    }
  }

  // Optional 5.25" Optical / Floppy Drive Bay
  if (params.hasOpticalBay) {
    const bayW = isPanoramic ? frontZoneW * 0.85 : Math.min(0.148, frontZoneW * 0.85);
    const bayH = 0.042;
    const bayX = isRetroDesktop ? hw * 0.38 : isPanoramic ? frontZoneCenterX : 0;
    const bayY = isRetroDesktop ? caseCenterY + caseH * 0.14 : caseTopY - bezelPad - bayH * 0.65;
    const bayZ = hd - 0.001;
    accentParts.push(
      buildUprightPanel(bayW, bayH, 0.008, bayX, bayY, bayZ, 0.001, 2, style),
      buildUprightPanel(bayW * 0.86, 0.007, 0.005, bayX, bayY + 0.004, bayZ + 0.006, 0, 2, style),
    );
    if (isRetroDesktop && lod < 2) {
      accentParts.push(
        buildUprightPanel(bayW * 0.7, 0.026, 0.008, bayX, bayY - 0.04, bayZ, 0.001, 2, style),
      );
    }
  }

  // 4. Workstation Pro Twin Forged Top Carry Handles
  if (isWorkstationPro) {
    const handleX = Math.max(0.03, hw - 0.026);
    const handleZSpan = depth * 0.78;
    const handlePeakY = caseTopY + topHandleClearance - 0.008;
    for (const sx of [-1, 1] as const) {
      const hx = sx * handleX;
      if (lod === 2) {
        accentParts.push(
          buildBoxPanel(0.016, topHandleClearance, 0.016, hx, caseTopY + topHandleClearance * 0.5, -handleZSpan * 0.45, 0, 2, style),
          buildBoxPanel(0.016, topHandleClearance, 0.016, hx, caseTopY + topHandleClearance * 0.5, handleZSpan * 0.45, 0, 2, style),
          buildBoxPanel(0.016, 0.016, handleZSpan, hx, handlePeakY, 0, 0, 2, style),
        );
      } else {
        const handlePath = buildFilletedPolyline({
          points: [
            [hx, caseTopY - 0.006, -handleZSpan * 0.5],
            [hx, handlePeakY, -handleZSpan * 0.44],
            [hx, handlePeakY, handleZSpan * 0.44],
            [hx, caseTopY - 0.006, handleZSpan * 0.5],
          ],
          bendRadiusMeters: 0.02,
          segmentsPerBend: lod === 0 ? 4 : 2,
        });
        accentParts.push(
          buildSweepTubeMesh({
            path: handlePath,
            radiusXMeters: 0.008,
            crossSection: 'round',
            capEnds: true,
            lod: lod === 0 ? 1 : 2,
            style,
          }),
        );
      }
    }
  }

  // 5. Front/Top I/O Power Button & USB Strip + Rear I/O, PCIe Louvers & PSU AC Socket
  const ioX = isRetroDesktop ? -hw * 0.42 : isPanoramic ? frontZoneCenterX : 0;
  const ioY = isRetroDesktop ? caseCenterY : caseTopY + 0.001;
  const ioZ = isRetroDesktop ? hd + 0.001 : hd - 0.042;
  if (isRetroDesktop) {
    ledParts.push(buildBoxPanel(0.018, 0.018, 0.006, ioX, ioY, ioZ, 0, 2, style));
    if (lod < 2) {
      accentParts.push(buildBoxPanel(0.012, 0.012, 0.005, ioX + 0.032, ioY, ioZ, 0, 2, style));
    }
  } else {
    ledParts.push(
      lod === 0 && !isPs1
        ? translateMesh(
            buildDomedButtonMesh({
              radiusMeters: 0.0085,
              thicknessMeters: 0.0038,
              axis: 'y',
              lod: 2,
              style,
            }),
            ioX - 0.018,
            ioY - 0.001,
            ioZ,
          )
        : buildBoxPanel(0.016, 0.004, 0.016, ioX - 0.018, ioY, ioZ, 0, 2, style),
    );
    if (lod < 2) {
      accentParts.push(
        buildBoxPanel(0.012, 0.003, 0.008, ioX + 0.012, ioY, ioZ, 0, 2, style),
        buildBoxPanel(0.012, 0.003, 0.008, ioX + 0.028, ioY, ioZ, 0, 2, style),
      );
    }
  }

  if (lod < 2) {
    const rearPanelX = isPanoramic ? hw * 0.42 : hw * 0.38;
    const psuPlateX = isPanoramic ? panoramicChamberSplitX + 0.042 : 0;
    const psuPlateW = width * 0.44;
    const psuPlateH = Math.min(0.08, caseH * 0.22);
    const psuPlateY = caseBotY + 0.052;
    // Rear motherboard I/O shield + PSU housing plate + C14 AC inlet + rocker switch
    accentParts.push(
      buildUprightPanel(width * 0.22, caseH * 0.34, 0.006, rearPanelX, caseCenterY + caseH * 0.14, -hd - 0.003, 0, 2, style),
      buildUprightPanel(psuPlateW, psuPlateH, 0.008, psuPlateX, psuPlateY, -hd - 0.004, 0, 2, style),
      buildUprightPanel(0.026, 0.018, 0.006, psuPlateX - psuPlateW * 0.22, psuPlateY, -hd - 0.008, 0, 2, style),
      buildUprightPanel(0.012, 0.014, 0.006, psuPlateX + psuPlateW * 0.22, psuPlateY, -hd - 0.008, 0, 2, style),
    );
    // Stacked PCIe rear expansion slot louvers & top magnetic mesh dust filter frame
    if (!isRetroDesktop && lod === 0) {
      for (let pIdx = 0; pIdx < 4; pIdx += 1) {
        accentParts.push(
          buildUprightPanel(
            0.095,
            0.01,
            0.005,
            isPanoramic ? (panoramicChamberSplitX - hw) * 0.45 : -0.015,
            caseCenterY - caseH * 0.06 - pIdx * 0.018,
            -hd - 0.003,
            0,
            2,
            style,
          ),
        );
      }
      if (!isWorkstationPro) {
        accentParts.push(
          buildBoxPanel(width * 0.58, 0.0018, mainBodyD * 0.56, isPanoramic ? -hw * 0.18 : 0, caseTopY + 0.0007, mainBodyCenterZ - 0.015, 0, 2, style),
        );
      }
    }
  }

  // 6. V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2 && !isPanoramic) {
    const trimW = Math.max(0.007, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.009));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: width + 0.006,
          spanMeters: caseH + 0.006,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.01,
          cornerRadiusMeters: isItx ? 0.012 : 0.016,
          orientation: 'xy',
          lod,
          style,
        }),
        0,
        caseCenterY,
        hd - 0.004,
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
    const stripX = isPanoramic ? frontZoneCenterX : 0;
    const stripY = caseTopY - bezelPad * 0.55;
    const stripZ = hd + 0.002;
    builder.addPart({
      partId: 'atompunk-desktop-pocket',
      parentId: 'desktop-chassis',
      label: 'Atompunk PC Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, stripX, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-desktop-lenses',
      parentId: 'desktop-chassis',
      label: 'Atompunk PC Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, stripX, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, stripX, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0) {
      accentParts.push(
        translateMesh(
          buildRivetedCornerBracketsMesh({
            widthMeters: width,
            heightMeters: caseH,
            depthMeters: depth,
            yBottomMeters: caseBotY,
            bracketLengthMeters: Math.min(0.052, caseH * 0.25),
            thicknessMeters: 0.004,
            includeBottom: true,
            includeTop: true,
          }),
          0,
          0,
          0,
        ),
      );
    }

    const edison = buildEdisonFilamentTubeMesh({
      radiusMeters: 0.015,
      heightMeters: 0.064,
      lod: 1,
      style,
    });
    const tubeX = 0;
    const tubeY = caseTopY;
    const tubeZ = -hd + 0.08;
    accentParts.push(translateMesh(edison.hardwareMesh, tubeX, tubeY, tubeZ));
    builder.addPart({
      partId: 'steampunk-desktop-edison-glow',
      parentId: 'desktop-chassis',
      label: 'Steampunk PC Vacuum Tube Filament',
      materialSlot: 'led',
      material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(edison.glowMesh, tubeX, tubeY, tubeZ),
    });

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.028, Math.min(0.06, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.044)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.01,
          teethCount: 12,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, hw + 0.008, caseCenterY, 0));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.018, Math.min(0.036, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.025)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.012,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = isPanoramic ? frontZoneCenterX : 0;
      const gy = caseTopY - Math.min(0.06, caseH * 0.16);
      const gz = hd + 0.004;
      accentParts.push(translateMesh(gauge.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-desktop-gauge-dial',
        parentId: 'desktop-chassis',
        label: 'Victorian Analytical Engine Pressure Gauge',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gauge.dialMesh, gx, gy, gz),
      });
    }

    const tubeEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (tubeEnabled) {
      const pipeX = hw + 0.008;
      accentParts.push(
        buildTubeComponent({
          points: [
            [pipeX - 0.01, caseBotY + 0.04, -hd * 0.45],
            [pipeX + 0.018, caseBotY + 0.04, -hd * 0.45],
            [pipeX + 0.018, caseTopY - 0.04, -hd * 0.45],
            [pipeX - 0.01, caseTopY - 0.04, -hd * 0.45],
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
    partId: 'desktop-chassis',
    parentId: null,
    label: 'Desktop Case Chassis',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (glassParts.length > 0) {
    builder.addPart({
      partId: 'desktop-glass-panel',
      parentId: 'desktop-chassis',
      label: isPanoramic ? 'Panoramic L-Corner Tempered Glass' : 'Tempered Glass Side Panel',
      materialSlot: 'glass',
      material: materials.glass,
      mesh: mergeMeshes(glassParts),
    });
  }

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'desktop-hardware-and-fans',
      parentId: 'desktop-chassis',
      label: 'Internal Hardware, Grille, Feet & Ports',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'desktop-leds',
      parentId: 'desktop-chassis',
      label: 'Power & Fan LED Rings',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  // 7. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'front-bezel',
    ownerPartId: 'desktop-chassis',
    socketType: 'surface',
    position: [0, caseTopY - 0.04, hd],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'desktop-chassis',
    socketType: 'socket',
    position: [hw, caseCenterY, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'tube', 'valve'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-hw, 0, -hd],
      [hw, 0, -hd],
      [hw, 0, hd],
      [-hw, 0, hd],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  const topSupportY = isWorkstationPro ? caseTopY + topHandleClearance : caseTopY;
  builder.addSupportSurface({
    id: 'top-case',
    polygon: [
      [-hw * 0.9, topSupportY, -hd * 0.9],
      [hw * 0.9, topSupportY, -hd * 0.9],
      [hw * 0.9, topSupportY, hd * 0.9],
      [-hw * 0.9, topSupportY, hd * 0.9],
    ],
    normal: [0, 1, 0],
    elevationMeters: topSupportY,
  });

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'desk', 'interior'],
  });
  builder.addConnector({
    id: 'top-monitor-rest',
    type: 'surface',
    position: [0, topSupportY, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['monitor', 'tabletop', 'interior'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
