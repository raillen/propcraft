import {
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushQuad,
  pushVertex,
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
  KEYBOARD_DEFAULT_PARAMETERS,
  KEYBOARD_GENERATOR_ID,
  KEYBOARD_GENERATOR_VERSION,
  type KeyboardParameters,
} from '../../../model/families/electronics/keyboard';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { buildBoxPanel } from '../monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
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
import {
  buildCableGrommetMesh,
  buildDomedButtonMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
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

function createKeyboardMaterials(recipe: AssetRecipe<KeyboardParameters>): {
  readonly housing: PartMaterialSpec;
  readonly keycaps: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly backlight: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const caseSeed = deriveSubSeedInt(recipe.seed, KEYBOARD_GENERATOR_ID, KEYBOARD_GENERATOR_VERSION, 'case');
  const capSeed = deriveSubSeedInt(recipe.seed, KEYBOARD_GENERATOR_ID, KEYBOARD_GENERATOR_VERSION, 'keycaps');
  const accentSeed = deriveSubSeedInt(recipe.seed, KEYBOARD_GENERATOR_ID, KEYBOARD_GENERATOR_VERSION, 'accent');
  const glowSeed = deriveSubSeedInt(recipe.seed, KEYBOARD_GENERATOR_ID, KEYBOARD_GENERATOR_VERSION, 'backlight');

  const rawCase: PartMaterialSpec = {
    preset: p.caseMaterial,
    baseColor: p.caseColor,
    roughness: p.caseMaterial.startsWith('metal-') ? Math.max(0.22, p.roughness * 0.8) : p.roughness,
    metalness: p.caseMaterial.startsWith('metal-') ? 0.82 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.caseMaterial.startsWith('metal-') ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: caseSeed,
  };

  const rawCaps: PartMaterialSpec = {
    preset: p.keycapMaterial,
    baseColor: p.keycapColor,
    roughness: Math.max(0.24, p.roughness * 0.95),
    metalness: p.keycapMaterial.startsWith('metal-') || p.keycapMaterial === 'fantasy-ornate' ? 0.68 : 0.0,
    textureScale: p.textureScale * 1.3,
    wear: p.wearRatio * 0.6,
    rust: 0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: capSeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'metal-chrome'
        ? 0.14
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? Math.max(0.22, p.roughness * 0.72)
          : p.roughness,
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.85
          : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.5,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.1 : 0.0,
    colorVariation: p.colorVariation * 0.5,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const rawGlow: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isBacklit ? '#22d3ee' : '#1b2028',
    roughness: 0.25,
    metalness: 0.05,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'satin',
    screenPattern: p.isBacklit ? 'phosphor-amber' : 'off',
    emissiveIntensity: p.isBacklit ? 0.9 : 0,
    grainDirection: 'horizontal',
    tintSeed: glowSeed,
  };

  const housing = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawCase, {
      defaultBaseColor: KEYBOARD_DEFAULT_PARAMETERS.caseColor,
      defaultWear: KEYBOARD_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: KEYBOARD_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'case'),
    }),
    {
      defaultBaseColor: KEYBOARD_DEFAULT_PARAMETERS.caseColor,
      defaultWear: KEYBOARD_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: KEYBOARD_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'case') : undefined,
    },
  );

  const keycaps = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawCaps, {
      defaultBaseColor: KEYBOARD_DEFAULT_PARAMETERS.keycapColor,
      defaultWear: KEYBOARD_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: KEYBOARD_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'keycaps'),
    }),
    {
      defaultBaseColor: KEYBOARD_DEFAULT_PARAMETERS.keycapColor,
      defaultWear: KEYBOARD_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: KEYBOARD_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'keycaps') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawAccent, {
      defaultBaseColor: KEYBOARD_DEFAULT_PARAMETERS.accentColor,
      defaultWear: KEYBOARD_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: KEYBOARD_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: KEYBOARD_DEFAULT_PARAMETERS.accentColor,
      defaultWear: KEYBOARD_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: KEYBOARD_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const backlight = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawGlow, {
    defaultBaseColor: p.isBacklit ? '#22d3ee' : '#1b2028',
    defaultWear: 0,
    defaultRoughness: 0.25,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'backlight'),
  });

  return { housing, keycaps, accent, backlight };
}

/**
 * Lightweight closed 12-triangle sculpted trapezoidal keycap frustum (seated at yBottom).
 */
function buildSculptedKeycap(
  cx: number,
  yBottom: number,
  cz: number,
  wBot: number,
  dBot: number,
  height: number,
): MeshData {
  const b = createMeshBuilder();
  const hwb = wBot * 0.5;
  const hdb = dBot * 0.5;
  const taperX = Math.min(wBot * 0.14, 0.0024);
  const taperZ = Math.min(dBot * 0.14, 0.0024);
  const hwt = hwb - taperX;
  const hdt = hdb - taperZ;
  const yTop = yBottom + height;

  // Bottom face (-Y)
  const b0 = pushVertex(b, cx - hwb, yBottom, cz - hdb, 0, -1, 0, 0, 0);
  const b1 = pushVertex(b, cx + hwb, yBottom, cz - hdb, 0, -1, 0, 1, 0);
  const b2 = pushVertex(b, cx + hwb, yBottom, cz + hdb, 0, -1, 0, 1, 1);
  const b3 = pushVertex(b, cx - hwb, yBottom, cz + hdb, 0, -1, 0, 0, 1);
  // (+X) x (+Z) = -Y
  pushQuad(b, b0, b1, b2, b3);

  // Top face (+Y)
  const t0 = pushVertex(b, cx - hwt, yTop, cz - hdt, 0, 1, 0, 0, 0);
  const t1 = pushVertex(b, cx - hwt, yTop, cz + hdt, 0, 1, 0, 0, 1);
  const t2 = pushVertex(b, cx + hwt, yTop, cz + hdt, 0, 1, 0, 1, 1);
  const t3 = pushVertex(b, cx + hwt, yTop, cz - hdt, 0, 1, 0, 1, 0);
  // (+Z) x (+X) = +Y
  pushQuad(b, t0, t1, t2, t3);

  // Front face (+Z)
  const f0 = pushVertex(b, cx - hwb, yBottom, cz + hdb, 0, 0.25, 0.96, 0, 0);
  const f1 = pushVertex(b, cx + hwb, yBottom, cz + hdb, 0, 0.25, 0.96, 1, 0);
  const f2 = pushVertex(b, cx + hwt, yTop, cz + hdt, 0, 0.25, 0.96, 1, 1);
  const f3 = pushVertex(b, cx - hwt, yTop, cz + hdt, 0, 0.25, 0.96, 0, 1);
  pushQuad(b, f0, f1, f2, f3);

  // Back face (-Z)
  const r0 = pushVertex(b, cx + hwb, yBottom, cz - hdb, 0, 0.25, -0.96, 0, 0);
  const r1 = pushVertex(b, cx - hwb, yBottom, cz - hdb, 0, 0.25, -0.96, 1, 0);
  const r2 = pushVertex(b, cx - hwt, yTop, cz - hdt, 0, 0.25, -0.96, 1, 1);
  const r3 = pushVertex(b, cx + hwt, yTop, cz - hdt, 0, 0.25, -0.96, 0, 1);
  pushQuad(b, r0, r1, r2, r3);

  // Left face (-X)
  const l0 = pushVertex(b, cx - hwb, yBottom, cz - hdb, -0.96, 0.25, 0, 0, 0);
  const l1 = pushVertex(b, cx - hwb, yBottom, cz + hdb, -0.96, 0.25, 0, 1, 0);
  const l2 = pushVertex(b, cx - hwt, yTop, cz + hdt, -0.96, 0.25, 0, 1, 1);
  const l3 = pushVertex(b, cx - hwt, yTop, cz - hdt, -0.96, 0.25, 0, 0, 1);
  pushQuad(b, l0, l1, l2, l3);

  // Right face (+X)
  const rg0 = pushVertex(b, cx + hwb, yBottom, cz + hdb, 0.96, 0.25, 0, 0, 0);
  const rg1 = pushVertex(b, cx + hwb, yBottom, cz - hdb, 0.96, 0.25, 0, 1, 0);
  const rg2 = pushVertex(b, cx + hwt, yTop, cz - hdt, 0.96, 0.25, 0, 1, 1);
  const rg3 = pushVertex(b, cx + hwt, yTop, cz + hdt, 0.96, 0.25, 0, 0, 1);
  pushQuad(b, rg0, rg1, rg2, rg3);

  return finalizeMesh(b);
}

interface KeySpan {
  readonly u: number;
  readonly isAccent?: boolean;
}

function pushKeyRow(
  rowSpecs: readonly KeySpan[],
  xStart: number,
  totalRowWidth: number,
  cz: number,
  yPlateTop: number,
  keyDepth: number,
  keyHeight: number,
  gap: number,
  capList: MeshData[],
  accentList: MeshData[],
): void {
  const sumUnits = rowSpecs.reduce((acc, k) => acc + k.u, 0);
  const unitW = totalRowWidth / Math.max(sumUnits, 1);
  let cursor = xStart;
  for (const spec of rowSpecs) {
    const keyW = Math.max(0.005, spec.u * unitW - gap);
    const cx = cursor + spec.u * unitW * 0.5;
    const capMesh = buildSculptedKeycap(cx, yPlateTop - 0.0008, cz, keyW, keyDepth, keyHeight);
    if (spec.isAccent) {
      accentList.push(capMesh);
    } else {
      capList.push(capMesh);
    }
    cursor += spec.u * unitW;
  }
}

export function generateKeyboardAsset(
  recipe: AssetRecipe<KeyboardParameters>,
): AssetResult<KeyboardParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.0025;
  const layout = params.keyboardLayout;
  const isRetroIbm = layout === 'retro-ibm';
  const isFullSize = layout === 'full-size' || isRetroIbm;
  const isCompact60 = layout === 'compact-60';
  const isErgo = layout === 'ergo-split';

  const width = params.widthMeters;
  const depth = params.depthMeters;
  const rearHeight = params.heightMeters;
  const hw = width * 0.5;
  const hd = depth * 0.5;

  const frontFootH = 0.0025;
  const tiltRad = params.hasInclineFeet ? (isRetroIbm ? 0.13 : 0.11) : 0.045;
  const baseBodyThick = Math.max(0.014, Math.min(0.026, rearHeight * 0.58));
  const keyH = isRetroIbm ? 0.011 : 0.0085;
  const bezelPad = isRetroIbm ? 0.018 : 0.01;
  const innerW = Math.max(0.22, width - bezelPad * 2);
  const innerD = Math.max(0.08, depth - bezelPad * (isRetroIbm ? 2.4 : 2.0));
  const builder = createAssemblyBuilder();

  const housingParts: MeshData[] = [];
  const keycapParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const glowParts: MeshData[] = [];

  const deckHousingParts: MeshData[] = [];
  const deckKeycapParts: MeshData[] = [];
  const deckAccentParts: MeshData[] = [];
  const deckGlowParts: MeshData[] = [];

  const materials = createKeyboardMaterials(recipe);
  const accentSeed = deriveSubSeedInt(recipe.seed, KEYBOARD_GENERATOR_ID, KEYBOARD_GENERATOR_VERSION, 'accent');

  // 1. Lower Deck Chassis (built flat in local coordinates [0..baseBodyThick], then pitched around front edge)
  const lowerTrayH = baseBodyThick * 0.62;
  const upperWallH = baseBodyThick - lowerTrayH;

  deckHousingParts.push(
    buildExtrudedPanelMesh({
      widthMeters: width,
      depthMeters: depth,
      thicknessMeters: lowerTrayH,
      shape: 'rounded-rectangle',
      cornerRadiusMeters: lod === 2 ? 0 : 0.006,
      bevelMeters: bevel,
      lod: lod === 2 ? 2 : 1,
      style: lod === 2 ? 'retro-ps1' : style,
      designStyle,
      yBottomMeters: 0,
    }),
  );

  if (lod < 2) {
    // Raised perimeter top bezel around recessed keybed well
    const sideWallW = Math.max(0.006, (width - innerW) * 0.5);
    const frontBackWallD = Math.max(0.008, (depth - innerD) * 0.5);
    const backWallExtra = isRetroIbm ? frontBackWallD * 1.45 : frontBackWallD;
    const frontWallD = isRetroIbm ? frontBackWallD * 0.75 : frontBackWallD;
    const wellCenterZ = (frontBackWallD - backWallExtra) * 0.5;

    // Back wall
    deckHousingParts.push(
      buildBoxPanel(width, upperWallH, backWallExtra, 0, lowerTrayH + upperWallH * 0.5, -hd + backWallExtra * 0.5, 0, 2, 'retro-ps1'),
      // Front lip
      buildBoxPanel(width, upperWallH * 0.85, frontWallD, 0, lowerTrayH + upperWallH * 0.425, hd - frontWallD * 0.5, 0, 2, 'retro-ps1'),
      // Left & Right bezel rails
      buildBoxPanel(sideWallW, upperWallH, depth - backWallExtra - frontWallD, -hw + sideWallW * 0.5, lowerTrayH + upperWallH * 0.5, wellCenterZ, 0, 2, 'retro-ps1'),
      buildBoxPanel(sideWallW, upperWallH, depth - backWallExtra - frontWallD, hw - sideWallW * 0.5, lowerTrayH + upperWallH * 0.5, wellCenterZ, 0, 2, 'retro-ps1'),
    );

    if (isRetroIbm) {
      // Classic 1980s stepped F-row forehead ridge & metallic nameplate badge
      deckHousingParts.push(
        buildBoxPanel(width - 0.006, 0.005, 0.022, 0, baseBodyThick + 0.0025, -hd + 0.015, 0, 2, 'retro-ps1'),
      );
      deckAccentParts.push(
        buildBoxPanel(0.036, 0.003, 0.01, -hw + 0.034, baseBodyThick + 0.001, hd - frontWallD * 0.5, 0, 2, 'retro-ps1'),
      );
    }

    if (isErgo) {
      // Center Alice divider bridge integrated cleanly with upper chassis bezel
      deckHousingParts.push(
        buildBoxPanel(0.016, upperWallH * 0.85, innerD * 0.96, 0, lowerTrayH + upperWallH * 0.425, wellCenterZ + 0.002, 0, 2, 'retro-ps1'),
      );
    }

    // CNC Rotary Volume Knob & machined collar bezel on upper-right bezel shelf
    if (params.hasRotaryEncoder && !isRetroIbm) {
      const knobX = hw - 0.018;
      const knobZ = -hd + backWallExtra * 0.52;
      const collarH = 0.0022;
      const knobH = 0.0072;
      const radialSegs = lod === 0 ? 12 : 8;
      deckAccentParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.0088 },
              { y: collarH, radius: 0.0082 },
            ],
            radialSegments: radialSegs,
            capBottom: true,
            capTop: true,
          }),
          knobX,
          baseBodyThick,
          knobZ,
        ),
        lod === 0 && !isPs1
          ? translateMesh(
              buildTurnedKnobMesh({
                radiusMeters: 0.007,
                lengthMeters: knobH,
                axis: 'y',
                fluted: true,
                lod: 2,
                style,
              }),
              knobX,
              baseBodyThick + collarH,
              knobZ,
            )
          : translateMesh(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: 0.0068 },
                  { y: knobH * 0.78, radius: 0.0068 },
                  { y: knobH, radius: 0.0056 },
                ],
                radialSegments: radialSegs,
                capBottom: true,
                capTop: true,
              }),
              knobX,
              baseBodyThick + collarH,
              knobZ,
            ),
      );
      if (lod === 0) {
        deckKeycapParts.push(
          buildBoxPanel(0.0018, 0.001, 0.0032, knobX, baseBodyThick + collarH + knobH + 0.0004, knobZ - 0.0022, 0, 2, 'retro-ps1'),
        );
      }
    }

    // Exposed chamfered acoustic weight bar along rear skirt + slim side trim strips
    if (params.hasWeightBar) {
      const barW = width * 0.68;
      const barH = Math.max(0.0065, lowerTrayH * 0.72);
      const barD = 0.012;
      deckAccentParts.push(
        buildBoxPanel(barW, barH, barD, 0, barH * 0.5 + 0.0005, -hd - 0.0015, 0, 2, 'retro-ps1'),
        buildBoxPanel(0.0022, lowerTrayH * 0.38, depth * 0.42, -hw - 0.0006, lowerTrayH * 0.42, -depth * 0.16, 0, 2, 'retro-ps1'),
        buildBoxPanel(0.0022, lowerTrayH * 0.38, depth * 0.42, hw + 0.0006, lowerTrayH * 0.42, -depth * 0.16, 0, 2, 'retro-ps1'),
      );
    }
  } else {
    // LOD2 minimalist top housing block
    deckHousingParts.push(
      buildBoxPanel(width, upperWallH, depth, 0, lowerTrayH + upperWallH * 0.5, 0, 0, 2, 'retro-ps1'),
    );
  }

  // Switch Plate / Backlit Glow Bed inside well
  const switchPlateTarget = params.isBacklit ? deckGlowParts : deckAccentParts;
  switchPlateTarget.push(
    buildBoxPanel(innerW, 0.002, innerD, 0, lowerTrayH + 0.001, isRetroIbm ? 0.004 : 0, 0, 2, 'retro-ps1'),
  );

  // 2. Keycaps (LOD0 individual sculpted caps; LOD1 row bars; LOD2 unified slab)
  const wellCenterZ = isRetroIbm ? 0.005 : 0;
  const rowCount = isCompact60 ? 5 : 6;
  const rowGap = 0.0022;
  const keyDepth = Math.max(0.009, (innerD - rowGap * (rowCount + 1)) / rowCount);
  const ergoInnerD = innerD * 0.76;
  const ergoKeyDepth = Math.max(0.0075, (ergoInnerD - rowGap * (rowCount + 1)) / rowCount);
  const plateSurfaceY = lowerTrayH + 0.0015;

  if (lod === 2) {
    deckKeycapParts.push(
      buildBoxPanel(innerW * 0.96, keyH, innerD * 0.92, 0, plateSurfaceY + keyH * 0.5, wellCenterZ, 0, 2, 'retro-ps1'),
    );
  } else if (lod === 1) {
    // Grouped row strips for clean LOD1 silhouette
    for (let r = 0; r < rowCount; r += 1) {
      if (isErgo) {
        const rz = wellCenterZ - ergoInnerD * 0.5 + rowGap + (r + 0.5) * (ergoKeyDepth + rowGap);
        const wingW = innerW * 0.38;
        const wingOffset = wingW * 0.5 + 0.014;
        const leftStrip = rotateMeshEulerXYZ(
          buildBoxPanel(wingW, keyH, ergoKeyDepth, 0, plateSurfaceY + keyH * 0.5, 0, 0, 2, 'retro-ps1'),
          0,
          0.13,
          0,
        );
        const rightStrip = rotateMeshEulerXYZ(
          buildBoxPanel(wingW, keyH, ergoKeyDepth, 0, plateSurfaceY + keyH * 0.5, 0, 0, 2, 'retro-ps1'),
          0,
          -0.13,
          0,
        );
        deckKeycapParts.push(
          translateMesh(leftStrip, -wingOffset, 0, rz),
          translateMesh(rightStrip, wingOffset, 0, rz),
        );
      } else {
        const rz = wellCenterZ - innerD * 0.5 + rowGap + (r + 0.5) * (keyDepth + rowGap);
        const stripW = isFullSize ? innerW * 0.72 : isCompact60 ? innerW * 0.96 : innerW * 0.8;
        const stripX = isCompact60 ? 0 : -innerW * 0.5 + stripW * 0.5;
        deckKeycapParts.push(
          buildBoxPanel(stripW, keyH, keyDepth, stripX, plateSurfaceY + keyH * 0.5, rz, 0, 2, 'retro-ps1'),
        );
        if (!isCompact60) {
          const auxW = isFullSize ? innerW * 0.14 : innerW * 0.17;
          const auxX = stripX + stripW * 0.5 + 0.008 + auxW * 0.5;
          deckAccentParts.push(
            buildBoxPanel(auxW, keyH, keyDepth, auxX, plateSurfaceY + keyH * 0.5, rz, 0, 2, 'retro-ps1'),
          );
          if (isFullSize) {
            const numW = innerW * 0.16;
            const numX = innerW * 0.5 - numW * 0.5;
            deckKeycapParts.push(
              buildBoxPanel(numW, keyH, keyDepth, numX, plateSurfaceY + keyH * 0.5, rz, 0, 2, 'retro-ps1'),
            );
          }
        }
      }
    }
  } else {
    // LOD0: individual sculpted keycaps!
    const keyGap = 0.002;
    const rowZ = (r: number): number =>
      wellCenterZ - innerD * 0.5 + rowGap + (r + 0.5) * (keyDepth + rowGap);

    if (isErgo) {
      // Split ergonomic Alice layout: two angled wings (±7.5 deg) strictly inside bezel rails
      const wingW = innerW * 0.38;
      const wingOffset = wingW * 0.5 + 0.014;
      const ergoRowZ = (r: number): number =>
        wellCenterZ - ergoInnerD * 0.5 + rowGap + (r + 0.5) * (ergoKeyDepth + rowGap);
      const leftRows: readonly (readonly KeySpan[])[] = [
        [{ u: 1, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }],
        [{ u: 1, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }],
        [{ u: 1.4, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }],
        [{ u: 1.6, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }],
        [{ u: 2.0, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }],
        [{ u: 1.25, isAccent: true }, { u: 1.25, isAccent: true }, { u: 2.5, isAccent: true }, { u: 1 }],
      ];
      const rightRows: readonly (readonly KeySpan[])[] = [
        [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1, isAccent: true }],
        [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1.4, isAccent: true }],
        [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1.2, isAccent: true }],
        [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1.6, isAccent: true }],
        [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1.8, isAccent: true }, { u: 1 }],
        [{ u: 2.6, isAccent: true }, { u: 1.2, isAccent: true }, { u: 1, isAccent: true }, { u: 1, isAccent: true }],
      ];
      const leftCaps: MeshData[] = [];
      const leftAcc: MeshData[] = [];
      const rightCaps: MeshData[] = [];
      const rightAcc: MeshData[] = [];
      for (let r = 0; r < rowCount; r += 1) {
        const z = ergoRowZ(r);
        const lSpec = leftRows[r];
        const rSpec = rightRows[r];
        if (lSpec) {
          pushKeyRow(lSpec, -wingW * 0.5, wingW, z, plateSurfaceY, ergoKeyDepth, keyH, keyGap, leftCaps, leftAcc);
        }
        if (rSpec) {
          pushKeyRow(rSpec, -wingW * 0.5, wingW, z, plateSurfaceY, ergoKeyDepth, keyH, keyGap, rightCaps, rightAcc);
        }
      }
      if (leftCaps.length > 0) {
        deckKeycapParts.push(translateMesh(rotateMeshEulerXYZ(mergeMeshes(leftCaps), 0, 0.13, 0), -wingOffset, 0, 0));
      }
      if (leftAcc.length > 0) {
        deckAccentParts.push(translateMesh(rotateMeshEulerXYZ(mergeMeshes(leftAcc), 0, 0.13, 0), -wingOffset, 0, 0));
      }
      if (rightCaps.length > 0) {
        deckKeycapParts.push(translateMesh(rotateMeshEulerXYZ(mergeMeshes(rightCaps), 0, -0.13, 0), wingOffset, 0, 0));
      }
      if (rightAcc.length > 0) {
        deckAccentParts.push(translateMesh(rotateMeshEulerXYZ(mergeMeshes(rightAcc), 0, -0.13, 0), wingOffset, 0, 0));
      }
    } else {
      // Standard rectangular ANSI/ISO keyboard matrices
      const mainWidth = isCompact60 ? innerW : isFullSize ? innerW * 0.65 : innerW * 0.79;
      const mainStart = -innerW * 0.5;
      const mainRows5: readonly (readonly KeySpan[])[] = [
        [{ u: 1, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 2, isAccent: true }],
        [{ u: 1.5, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1.5 }],
        [{ u: 1.75, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 2.25, isAccent: true }],
        [{ u: 2.25, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 2.75, isAccent: true }],
        [{ u: 1.25, isAccent: true }, { u: 1.25, isAccent: true }, { u: 1.25, isAccent: true }, { u: 6.25, isAccent: true }, { u: 1.25, isAccent: true }, { u: 1.25, isAccent: true }, { u: 1.25, isAccent: true }, { u: 1.25, isAccent: true }],
      ];

      const fRow: readonly KeySpan[] = [
        { u: 1, isAccent: true }, { u: 0.7 },
        { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }, { u: 0.4 },
        { u: 1, isAccent: true }, { u: 1, isAccent: true }, { u: 1, isAccent: true }, { u: 1, isAccent: true }, { u: 0.4 },
        { u: 1 }, { u: 1 }, { u: 1 }, { u: 1 },
      ];

      let rowIdx = 0;
      if (!isCompact60) {
        // Render F-row without spacer units by skipping empty gaps via dedicated spacing
        const fBlocks: readonly { u: number; accent: boolean; gapAfter: number }[] = [
          { u: 1, accent: true, gapAfter: 0.5 },
          { u: 1, accent: false, gapAfter: 0 },
          { u: 1, accent: false, gapAfter: 0 },
          { u: 1, accent: false, gapAfter: 0 },
          { u: 1, accent: false, gapAfter: 0.35 },
          { u: 1, accent: true, gapAfter: 0 },
          { u: 1, accent: true, gapAfter: 0 },
          { u: 1, accent: true, gapAfter: 0 },
          { u: 1, accent: true, gapAfter: 0.35 },
          { u: 1, accent: false, gapAfter: 0 },
          { u: 1, accent: false, gapAfter: 0 },
          { u: 1, accent: false, gapAfter: 0 },
          { u: 1, accent: false, gapAfter: 0 },
        ];
        const totalUnits = fBlocks.reduce((acc, k) => acc + k.u + k.gapAfter, 0);
        const unitW = mainWidth / totalUnits;
        let cxCursor = mainStart;
        const fz = rowZ(0);
        for (const blk of fBlocks) {
          const kw = Math.max(0.005, blk.u * unitW - keyGap);
          const cap = buildSculptedKeycap(cxCursor + blk.u * unitW * 0.5, plateSurfaceY - 0.0008, fz, kw, keyDepth, keyH);
          if (blk.accent) {
            deckAccentParts.push(cap);
          } else {
            deckKeycapParts.push(cap);
          }
          cxCursor += (blk.u + blk.gapAfter) * unitW;
        }
        rowIdx = 1;
      }

      void fRow;
      for (let i = 0; i < mainRows5.length; i += 1) {
        const spec = mainRows5[i];
        if (!spec) continue;
        pushKeyRow(spec, mainStart, mainWidth, rowZ(rowIdx + i), plateSurfaceY, keyDepth, keyH, keyGap, deckKeycapParts, deckAccentParts);
      }

      // Navigation & Arrow cluster for TKL / Full-Size
      if (!isCompact60) {
        const navStart = mainStart + mainWidth + 0.007;
        const navW = isFullSize ? innerW * 0.145 : innerW - mainWidth - 0.007;
        const navUnitW = navW / 3;
        const navRows: readonly { row: number; cols: readonly number[]; accent: boolean }[] = [
          { row: 0, cols: [0, 1, 2], accent: false },
          { row: 1, cols: [0, 1, 2], accent: false },
          { row: 2, cols: [0, 1, 2], accent: false },
          { row: 4, cols: [1], accent: true },
          { row: 5, cols: [0, 1, 2], accent: true },
        ];
        for (const nr of navRows) {
          const z = rowZ(nr.row);
          for (const col of nr.cols) {
            const cx = navStart + (col + 0.5) * navUnitW;
            const cap = buildSculptedKeycap(cx, plateSurfaceY - 0.0008, z, Math.max(0.005, navUnitW - keyGap), keyDepth, keyH);
            if (nr.accent) {
              deckAccentParts.push(cap);
            } else {
              deckKeycapParts.push(cap);
            }
          }
        }
        // Top-case bezel blockers over empty row-3 gap and arrow-key flanks
        deckHousingParts.push(
          buildBoxPanel(navW + 0.004, upperWallH, keyDepth + rowGap * 1.4, navStart + navW * 0.5, lowerTrayH + upperWallH * 0.5, rowZ(3), 0, 2, 'retro-ps1'),
          buildBoxPanel(navUnitW, upperWallH, keyDepth + rowGap * 1.2, navStart + 0.5 * navUnitW, lowerTrayH + upperWallH * 0.5, rowZ(4), 0, 2, 'retro-ps1'),
          buildBoxPanel(navUnitW, upperWallH, keyDepth + rowGap * 1.2, navStart + 2.5 * navUnitW, lowerTrayH + upperWallH * 0.5, rowZ(4), 0, 2, 'retro-ps1'),
        );

        // Numpad cluster (4 columns) + 3 status LEDs above numpad for Full-Size & Retro-IBM
        if (isFullSize) {
          const numStart = navStart + navW + 0.007;
          const numW = innerW * 0.5 - numStart;
          const numUnitW = numW / 4;

          // 3 status indicator LEDs in row 0 above numpad
          for (let l = 0; l < 3; l += 1) {
            const lx = numStart + (l + 0.8) * numUnitW;
            deckGlowParts.push(
              !isPs1
                ? translateMesh(
                    buildDomedButtonMesh({
                      radiusMeters: 0.0022,
                      thicknessMeters: 0.0022,
                      axis: 'y',
                      lod: 2,
                      style,
                    }),
                    lx,
                    baseBodyThick - 0.0002,
                    rowZ(0),
                  )
                : buildBoxPanel(0.004, 0.0025, 0.0025, lx, baseBodyThick + 0.0005, rowZ(0), 0, 2, 'retro-ps1'),
            );
          }

          const numRows: readonly { row: number; specs: readonly KeySpan[] }[] = [
            { row: 1, specs: [{ u: 1, isAccent: true }, { u: 1 }, { u: 1 }, { u: 1 }] },
            { row: 2, specs: [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }] },
            { row: 3, specs: [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1, isAccent: true }] },
            { row: 4, specs: [{ u: 1 }, { u: 1 }, { u: 1 }, { u: 1 }] },
            { row: 5, specs: [{ u: 2 }, { u: 1 }, { u: 1, isAccent: true }] },
          ];
          for (const nr of numRows) {
            pushKeyRow(nr.specs, numStart, numW, rowZ(nr.row), plateSurfaceY, keyDepth, keyH, keyGap, deckKeycapParts, deckAccentParts);
          }
        }
      }
    }
  }

  // 3. Pitch the upper deck smoothly around front contact edge (y = frontFootH, z = +hd)
  const pitchPart = (meshes: MeshData[], out: MeshData[]): void => {
    if (meshes.length === 0) return;
    const merged = mergeMeshes(meshes);
    const shifted = translateMesh(merged, 0, 0, -hd);
    const tilted = rotateMeshEulerXYZ(shifted, tiltRad, 0, 0);
    out.push(translateMesh(tilted, 0, frontFootH, hd));
  };

  pitchPart(deckHousingParts, housingParts);
  pitchPart(deckKeycapParts, keycapParts);
  pitchPart(deckAccentParts, accentParts);
  pitchPart(deckGlowParts, glowParts);

  // 4. Front rubber pads & rear flip-out incline feet grounded at Y = 0
  const rearLiftY = frontFootH + depth * Math.sin(tiltRad);
  const footX = hw - 0.032;
  const frontFootZ = hd - 0.016;
  const rearFootZ = -hd + 0.022;

  for (const sx of [-1, 1] as const) {
    // Front low rubber foot
    accentParts.push(
      buildBoxPanel(0.024, frontFootH + 0.002, 0.012, sx * footX, (frontFootH + 0.002) * 0.5, frontFootZ, 0, 2, 'retro-ps1'),
    );
    // Rear incline foot (tall hinged kick leg when deployed, low rubber pad when retracted)
    const rearPadH = rearLiftY + 0.0025;
    if (params.hasInclineFeet && lod < 2) {
      accentParts.push(
        buildBoxPanel(0.016, rearPadH, 0.012, sx * footX, rearPadH * 0.5, rearFootZ, 0, 2, 'retro-ps1'),
      );
    } else {
      accentParts.push(
        buildBoxPanel(0.024, rearPadH, 0.012, sx * footX, rearPadH * 0.5, rearFootZ, 0, 2, 'retro-ps1'),
      );
    }
  }

  // 5. Optional Ergonomic Contoured Wrist Rest grounded at Y = 0 flush in front of keyboard (matches case chassis)
  if (params.hasWristRest) {
    const wrDepth = 0.072;
    const wrZ = hd + 0.008 + wrDepth * 0.5;
    const wrH = Math.min(0.016, frontFootH + baseBodyThick * 0.65);
    if (isErgo && lod < 2) {
      const wingW = width * 0.44;
      const wingShiftX = wingW * 0.5 + 0.012;
      const wingPanel = buildExtrudedPanelMesh({
        widthMeters: wingW,
        depthMeters: wrDepth * 0.96,
        thicknessMeters: wrH,
        shape: 'rounded-rectangle',
        cornerRadiusMeters: 0.006,
        bevelMeters: bevel,
        lod: 1,
        style,
        designStyle,
        yBottomMeters: 0,
      });
      housingParts.push(
        translateMesh(rotateMeshEulerXYZ(wingPanel, 0, 0.13, 0), -wingShiftX, 0, wrZ),
        translateMesh(rotateMeshEulerXYZ(wingPanel, 0, -0.13, 0), wingShiftX, 0, wrZ),
        buildBoxPanel(0.04, wrH * 0.72, wrDepth * 0.55, 0, wrH * 0.36, wrZ - 0.004, 0, 2, 'retro-ps1'),
      );
    } else {
      housingParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: width,
            depthMeters: wrDepth,
            thicknessMeters: wrH,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: lod === 2 ? 0 : 0.006,
            bevelMeters: bevel,
            lod: lod === 2 ? 2 : 1,
            style: lod === 2 ? 'retro-ps1' : style,
            designStyle,
            yBottomMeters: 0,
          }),
          0,
          0,
          wrZ,
        ),
      );
    }
  }

  // 6. Optional Rear Coiled Aviator Cable grounded cleanly on desk plane Y = 0
  if (params.hasCable) {
    const portX = isCompact60 ? -hw * 0.58 : 0;
    const portY = rearLiftY + baseBodyThick * 0.45;
    const portZ = -hd - 0.004;

    // USB-C port collar
    accentParts.push(
      lod < 2 && !isPs1
        ? translateMesh(
            rotateMeshEulerXYZ(
              buildCableGrommetMesh({
                outerRadiusMeters: 0.0052,
                thicknessMeters: 0.011,
                lod: 2,
                style,
              }),
              -Math.PI * 0.5,
              0,
              0,
            ),
            portX,
            portY,
            portZ + 0.004,
          )
        : translateMesh(
            rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: 0.0045 },
                  { y: 0.012, radius: 0.004 },
                ],
                radialSegments: lod === 2 ? 6 : 8,
                capBottom: true,
                capTop: true,
              }),
              -Math.PI * 0.5,
              0,
              0,
            ),
            portX,
            portY,
            portZ + 0.004,
          ),
    );

    if (lod < 2) {
      // Drop from USB port to desk coil & aviator connector
      const coilZ = -hd - 0.036;
      const cordPath = buildFilletedPolyline({
        points: [
          [portX, portY, portZ - 0.004],
          [portX, portY * 0.65, coilZ + 0.016],
          [portX, 0.004, coilZ],
          [portX + 0.04, 0.004, coilZ],
          [portX + 0.08, 0.004, coilZ - 0.024],
        ],
        bendRadiusMeters: 0.008,
        segmentsPerBend: lod === 0 ? 3 : 1,
      });
      accentParts.push(
        buildSweepTubeMesh({
          path: cordPath,
          radiusXMeters: 0.0028,
          crossSection: 'round',
          capEnds: true,
          lod: lod === 0 ? 1 : 2,
          style,
        }),
      );

      // Coiled helical spring section along X when LOD0
      if (lod === 0) {
        const coilCount = 7;
        for (let c = 0; c < coilCount; c += 1) {
          const cx = portX - 0.065 + c * 0.0075;
          accentParts.push(
            translateMesh(
              rotateMeshEulerXYZ(
                buildRevolutionSurfaceMesh({
                  profile: [
                    { y: -0.0028, radius: 0.0085 },
                    { y: 0.0028, radius: 0.0085 },
                  ],
                  radialSegments: 10,
                  capBottom: true,
                  capTop: true,
                }),
                0,
                0,
                Math.PI * 0.5,
              ),
              cx,
              0.0085,
              coilZ,
            ),
          );
        }
        // Machined cylindrical aviator coupler
        accentParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: 0.0065 },
                  { y: 0.026, radius: 0.0065 },
                ],
                radialSegments: 10,
                capBottom: true,
                capTop: true,
              }),
              0,
              0,
              Math.PI * 0.5,
            ),
            portX + 0.012,
            0.0065,
            coilZ,
          ),
        );
      }
    }
  }

  // 7. V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.005, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.007));
    const flatTrim = buildPerimeterTrimComponent({
      widthMeters: width + 0.006,
      spanMeters: depth + 0.006,
      trimThicknessMeters: trimW,
      trimDepthMeters: 0.006,
      cornerRadiusMeters: 0.008,
      orientation: 'xz',
      lod,
      style,
    });
    const pitchedTrim = translateMesh(
      rotateMeshEulerXYZ(translateMesh(flatTrim, 0, 0, -hd), tiltRad, 0, 0),
      0,
      frontFootH + lowerTrayH * 0.65,
      hd,
    );
    accentParts.push(pitchedTrim);
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.01,
      slotWidthMeters: 0.0035,
      slotDepthMeters: 0.0025,
      spacingMeters: 0.005,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const sx = params.hasRotaryEncoder && !isRetroIbm ? hw - 0.068 : hw - 0.045;
    const sy = rearLiftY + baseBodyThick + 0.002;
    const sz = -hd + 0.016;
    builder.addPart({
      partId: 'atompunk-keyboard-pocket',
      parentId: 'keyboard-chassis',
      label: 'Atompunk Keyboard Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, sx, sy, sz),
    });
    builder.addPart({
      partId: 'atompunk-keyboard-lenses',
      parentId: 'keyboard-chassis',
      label: 'Atompunk Keyboard Indicator Lenses',
      materialSlot: 'backlight',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, sx, sy, sz),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, sx, sy, sz));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0) {
      accentParts.push(
        translateMesh(
          buildRivetedCornerBracketsMesh({
            widthMeters: width,
            heightMeters: baseBodyThick,
            depthMeters: depth,
            yBottomMeters: frontFootH,
            bracketLengthMeters: 0.022,
            thicknessMeters: 0.0025,
            includeBottom: false,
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
      const gearR = Math.max(0.012, Math.min(0.018, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.016)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.004,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, hw + 0.003, (frontFootH + rearLiftY) * 0.5 + baseBodyThick * 0.4, 0));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.009, Math.min(0.0105, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018) * 0.6));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.005,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = -hw + 0.044;
      const gy = rearLiftY + baseBodyThick + 0.002;
      const gz = -hd + 0.025;
      accentParts.push(translateMesh(rotateMeshEulerXYZ(gauge.housingMesh, -Math.PI * 0.36, 0, 0), gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-keyboard-gauge-dial',
        parentId: 'keyboard-chassis',
        label: 'Victorian Keystroke Tension Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(rotateMeshEulerXYZ(gauge.dialMesh, -Math.PI * 0.36, 0, 0), gx, gy, gz),
      });
    }
  }

  builder.addPart({
    partId: 'keyboard-chassis',
    parentId: null,
    label: 'Keyboard Chassis',
    materialSlot: 'case',
    material: materials.housing,
    mesh: mergeMeshes(housingParts),
  });

  if (keycapParts.length > 0) {
    builder.addPart({
      partId: 'keyboard-keycaps',
      parentId: 'keyboard-chassis',
      label: 'Sculpted Keycaps',
      materialSlot: 'keycaps',
      material: materials.keycaps,
      mesh: mergeMeshes(keycapParts),
    });
  }

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'keyboard-accents-and-cable',
      parentId: 'keyboard-chassis',
      label: 'Modifier Keys, Feet & Cable',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (glowParts.length > 0) {
    builder.addPart({
      partId: 'keyboard-backlight',
      parentId: 'keyboard-chassis',
      label: 'Switch Plate Backlight & LEDs',
      materialSlot: 'backlight',
      material: materials.backlight,
      mesh: mergeMeshes(glowParts),
    });
  }

  // 8. Internal sockets, support surfaces & connectors
  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'keyboard-chassis',
    socketType: 'surface',
    position: [0, rearLiftY + baseBodyThick, -hd + 0.02],
    normal: [0, 1, 0],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'keyboard-chassis',
    socketType: 'socket',
    position: [hw, (frontFootH + rearLiftY) * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'tube'],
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
