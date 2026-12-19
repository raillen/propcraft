import {
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushQuad,
  pushTriangle,
  pushVertex,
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
  RADIO_DEFAULT_PARAMETERS,
  RADIO_GENERATOR_ID,
  RADIO_GENERATOR_VERSION,
  type RadioParameters,
} from '../../../model/families/electronics/radio';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { buildBoxPanel, buildUprightPanel } from '../monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildStrutMesh, buildTaperedPostMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
} from '../../shared/detail-primitives';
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

function createRadioMaterials(recipe: AssetRecipe<RadioParameters>): {
  readonly body: PartMaterialSpec;
  readonly grille: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly dial: PartMaterialSpec;
  readonly cassetteGlass: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(recipe.seed, RADIO_GENERATOR_ID, RADIO_GENERATOR_VERSION, 'body');
  const grilleSeed = deriveSubSeedInt(recipe.seed, RADIO_GENERATOR_ID, RADIO_GENERATOR_VERSION, 'grille');
  const accentSeed = deriveSubSeedInt(recipe.seed, RADIO_GENERATOR_ID, RADIO_GENERATOR_VERSION, 'accent');
  const dialSeed = deriveSubSeedInt(recipe.seed, RADIO_GENERATOR_ID, RADIO_GENERATOR_VERSION, 'dial');

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.22, p.roughness * 0.78) : p.roughness,
    metalness: p.bodyMaterial.startsWith('metal-') ? 0.8 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial.startsWith('metal-') ? p.wearRatio * 0.16 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: bodySeed,
  };

  const rawGrille: PartMaterialSpec = {
    preset: p.grilleMaterial,
    baseColor: p.grilleColor,
    roughness: p.grilleMaterial === 'fabric-woven' ? 0.85 : Math.max(0.22, p.roughness * 0.8),
    metalness:
      p.grilleMaterial.startsWith('metal-') || p.grilleMaterial === 'fantasy-ornate' ? 0.82 : 0.0,
    textureScale: p.textureScale * 1.4,
    wear: p.wearRatio * 0.5,
    rust: 0,
    colorVariation: p.colorVariation * 0.6,
    finish: p.grilleMaterial === 'fabric-woven' ? 'matte' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: grilleSeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness: p.accentMaterial === 'metal-chrome' ? 0.14 : Math.max(0.2, p.roughness * 0.7),
    metalness: p.accentMaterial === 'metal-chrome' ? 0.95 : 0.88,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.45,
    rust: p.wearRatio * 0.12,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const rawDial: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isDialLit ? '#f7b955' : '#242b33',
    roughness: 0.14,
    metalness: 0.02,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isDialLit ? 'phosphor-amber' : 'off',
    emissiveIntensity: p.isDialLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: dialSeed,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: RADIO_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: RADIO_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: RADIO_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: RADIO_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: RADIO_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: RADIO_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const grille = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-fabric', rawGrille, {
      defaultBaseColor: RADIO_DEFAULT_PARAMETERS.grilleColor,
      defaultWear: RADIO_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: RADIO_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'grille'),
    }),
    {
      defaultBaseColor: RADIO_DEFAULT_PARAMETERS.grilleColor,
      defaultWear: RADIO_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: RADIO_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'grille') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: RADIO_DEFAULT_PARAMETERS.accentColor,
      defaultWear: RADIO_DEFAULT_PARAMETERS.wearRatio * 0.45,
      defaultRoughness: RADIO_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: RADIO_DEFAULT_PARAMETERS.accentColor,
      defaultWear: RADIO_DEFAULT_PARAMETERS.wearRatio * 0.45,
      defaultRoughness: RADIO_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const dial = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawDial, {
    defaultBaseColor: p.isDialLit ? '#f7b955' : '#242b33',
    defaultWear: 0,
    defaultRoughness: 0.14,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'dial'),
  });

  const rawCassetteGlass: PartMaterialSpec = {
    preset: 'glass-clear',
    baseColor: '#8ea3b8',
    roughness: 0.08,
    metalness: 0.0,
    textureScale: 1.0,
    wear: p.wearRatio * 0.15,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    opacity: 0.34,
    clearcoat: 0.36,
    clearcoatRoughness: 0.08,
    grainDirection: 'horizontal',
    tintSeed: dialSeed,
  };

  const cassetteGlass = harmonizeRetroFuturistMaterial(designStyle, 'aqua-glass', rawCassetteGlass, {
    defaultBaseColor: '#8ea3b8',
    defaultWear: 0,
    defaultRoughness: 0.08,
    condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'glass'),
  });

  return { body, grille, accent, dial, cassetteGlass };
}

/**
 * Builds a seamless flat-bottom extruded 1930s cathedral-arch cabinet in XY extruded along Z
 * from zBack to zFront, peaking cleanly at yTop without vertical wall seams.
 */
function buildCathedralArchCabinet(
  width: number,
  yBot: number,
  yTop: number,
  zBack: number,
  zFront: number,
  lod: AssetLod,
): MeshData {
  const b = createMeshBuilder();
  const hw = width * 0.5;
  const totalH = Math.max(0.06, yTop - yBot);
  const springY = yBot + totalH * 0.36;
  const archRise = Math.max(0.02, yTop - springY);
  const archSegs = lod === 2 ? 4 : lod === 1 ? 10 : 18;

  // CCW XY contour: bottom-left -> bottom-right -> right spring -> arch dome -> left spring
  const pts: { readonly x: number; readonly y: number }[] = [
    { x: -hw, y: yBot },
    { x: hw, y: yBot },
  ];
  for (let i = 0; i <= archSegs; i += 1) {
    const theta = (i / archSegs) * Math.PI;
    const x = hw * Math.cos(theta);
    const y = springY + archRise * Math.pow(Math.sin(theta), 0.78);
    pts.push({ x, y });
  }

  const n = pts.length;
  const invW = 1 / Math.max(width, 0.05);
  const invH = 1 / Math.max(totalH, 0.05);
  const cy = yBot + totalH * 0.42;

  // Front face (+Z)
  const frontCenter = pushVertex(b, 0, cy, zFront, 0, 0, 1, 0.5, 0.5);
  const frontVerts = pts.map((pt) =>
    pushVertex(b, pt.x, pt.y, zFront, 0, 0, 1, pt.x * invW + 0.5, (pt.y - yBot) * invH),
  );
  for (let i = 0; i < n; i += 1) {
    const p0 = frontVerts[i];
    const p1 = frontVerts[(i + 1) % n];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(b, frontCenter, p0, p1);
    }
  }

  // Back face (-Z)
  const backCenter = pushVertex(b, 0, cy, zBack, 0, 0, -1, 0.5, 0.5);
  const backVerts = pts.map((pt) =>
    pushVertex(b, pt.x, pt.y, zBack, 0, 0, -1, 0.5 - pt.x * invW, (pt.y - yBot) * invH),
  );
  for (let i = 0; i < n; i += 1) {
    const p0 = backVerts[i];
    const p1 = backVerts[(i + 1) % n];
    if (p0 !== undefined && p1 !== undefined) {
      pushTriangle(b, backCenter, p1, p0);
    }
  }

  // Side walls bridging zBack -> zFront
  for (let i = 0; i < n; i += 1) {
    const a = pts[i];
    const nextPt = pts[(i + 1) % n];
    if (!a || !nextPt) continue;
    const dx = nextPt.x - a.x;
    const dy = nextPt.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // Outward normal for CCW XY loop: (dy, -dx, 0)
    const nx = dy / len;
    const ny = -dx / len;
    const s0 = pushVertex(b, a.x, a.y, zFront, nx, ny, 0, 0, i / n);
    const s1 = pushVertex(b, a.x, a.y, zBack, nx, ny, 0, 1, i / n);
    const s2 = pushVertex(b, nextPt.x, nextPt.y, zBack, nx, ny, 0, 1, (i + 1) / n);
    const s3 = pushVertex(b, nextPt.x, nextPt.y, zFront, nx, ny, 0, 0, (i + 1) / n);
    pushQuad(b, s0, s1, s2, s3);
  }

  return finalizeMesh(b);
}

function buildRadioKnob(
  cx: number,
  cy: number,
  zFront: number,
  radius: number,
  length: number,
  lod: AssetLod,
  style: ArtisticStyleId,
  concentricCap = false,
): MeshData {
  if (lod === 2) {
    return buildBoxPanel(radius * 1.8, radius * 1.8, length, cx, cy, zFront + length * 0.5, 0, 2, style);
  }
  const profile = concentricCap
    ? [
        { y: 0, radius: radius * 1.2 },
        { y: length * 0.35, radius: radius * 1.15 },
        { y: length * 0.4, radius: radius * 0.72 },
        { y: length * 0.92, radius: radius * 0.68 },
        { y: length, radius: radius * 0.58 },
      ]
    : lod === 1
      ? [
          { y: 0, radius: radius * 1.15 },
          { y: length * 0.25, radius },
          { y: length, radius: radius * 0.82 },
        ]
      : [
          { y: 0, radius: radius * 1.15 },
          { y: length * 0.2, radius: radius * 1.12 },
          { y: length * 0.25, radius },
          { y: length * 0.88, radius: radius * 0.92 },
          { y: length, radius: radius * 0.78 },
        ];
  const knob = rotateMeshEulerXYZ(
    buildRevolutionSurfaceMesh({
      profile,
      radialSegments: lod === 1 ? 8 : style === 'retro-ps1' ? 6 : 10,
      capBottom: true,
      capTop: true,
    }),
    Math.PI * 0.5,
    0,
    0,
  );
  return translateMesh(knob, cx, cy, zFront);
}

function buildSpeakerUnit(
  cx: number,
  cy: number,
  zFront: number,
  radius: number,
  grilleStyle: RadioParameters['grilleStyle'],
  lod: AssetLod,
  style: ArtisticStyleId,
): { readonly clothOrPlate: MeshData; readonly hardwareAndRibs: MeshData } {
  const plateParts: MeshData[] = [];
  const trimParts: MeshData[] = [];

  if (lod < 2) {
    // Sculpted outer bezel trim ring
    trimParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildTubularRingMesh({
            yCenterMeters: 0,
            majorRadiusMeters: radius,
            tubeRadiusMeters: Math.max(0.003, radius * 0.08),
            radialSegments: lod === 1 ? 10 : 16,
            tubeSegments: 6,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront + 0.002,
      ),
    );
  } else {
    // Lightweight bezel backing disc at LOD2
    trimParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: radius * 1.04 },
              { y: 0.003, radius: radius * 1.02 },
            ],
            radialSegments: 6,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront - 0.002,
      ),
    );
  }

  // Conical flared acoustic speaker cone at LOD0/1, compact flat disc at LOD2
  const coneProfile =
    lod === 2
      ? [
          { y: 0, radius: radius * 0.96 },
          { y: 0.004, radius: radius * 0.94 },
        ]
      : [
          { y: -0.004, radius: radius * 0.2 },
          { y: 0.001, radius: radius * 0.65 },
          { y: 0.004, radius: radius * 0.95 },
        ];

  plateParts.push(
    translateMesh(
      rotateMeshEulerXYZ(
        buildRevolutionSurfaceMesh({
          profile: coneProfile,
          radialSegments: lod === 2 ? 6 : lod === 1 ? 10 : 16,
          capBottom: true,
          capTop: true,
        }),
        Math.PI * 0.5,
        0,
        0,
      ),
      cx,
      cy,
      zFront - 0.0005,
    ),
  );

  if (lod < 2) {
    // Convex central speaker dust dome
    trimParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: radius * 0.24 },
              { y: 0.005, radius: radius * 0.16 },
            ],
            radialSegments: lod === 1 ? 8 : 10,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront + 0.001,
      ),
    );

    // Four domed driver mounting screws around perimeter ring at LOD0
    if (lod === 0 && style !== 'retro-ps1') {
      const screwR = Math.max(0.002, Math.min(0.0032, radius * 0.042));
      const boltOrbit = radius * 0.92;
      for (let i = 0; i < 4; i += 1) {
        const ang = (i * 0.5 + 0.25) * Math.PI;
        trimParts.push(
          translateMesh(
            buildDomedButtonMesh({
              radiusMeters: screwR,
              thicknessMeters: 0.0018,
              axis: 'z',
              lod: 2,
              style,
            }),
            cx + Math.cos(ang) * boltOrbit,
            cy + Math.sin(ang) * boltOrbit,
            zFront + 0.0026,
          ),
        );
      }
    }

    if (grilleStyle === 'slatted') {
      const slatCount = lod === 0 ? 6 : 4;
      for (let i = 0; i < slatCount; i += 1) {
        const frac = ((i + 0.5) / slatCount) * 2 - 1;
        const sy = cy + frac * radius * 0.78;
        const chordHalf = Math.sqrt(Math.max(0.04, 1 - frac * frac * 0.78)) * radius * 0.9;
        trimParts.push(
          buildBoxPanel(chordHalf * 2, 0.004, 0.004, cx, sy, zFront + 0.004, 0, 2, style),
        );
      }
    } else if (grilleStyle === 'perforated') {
      const barCount = lod === 0 ? 4 : 2;
      for (let i = 0; i < barCount; i += 1) {
        const frac = ((i + 0.5) / barCount) * 2 - 1;
        const offset = frac * radius * 0.65;
        const chord = Math.sqrt(Math.max(0.06, 1 - frac * frac * 0.55)) * radius * 1.72;
        trimParts.push(
          buildBoxPanel(chord, 0.003, 0.003, cx, cy + offset, zFront + 0.0035, 0, 2, style),
          buildBoxPanel(0.003, chord, 0.003, cx + offset, cy, zFront + 0.0035, 0, 2, style),
        );
      }
    } else if (grilleStyle === 'sunburst') {
      // Art-Deco radial sunburst spokes fanning symmetrically from lower/center hub
      const spokeCount = lod === 0 ? 7 : 5;
      for (let s = 0; s < spokeCount; s += 1) {
        const angle = -Math.PI * 0.42 + (s / (spokeCount - 1)) * (Math.PI * 0.84);
        const endX = cx + Math.sin(angle) * radius * 0.92;
        const endY = cy + Math.cos(angle) * radius * 0.92;
        trimParts.push(
          buildStrutMesh({
            start: [cx, cy, zFront + 0.004],
            end: [endX, endY, zFront + 0.004],
            widthMeters: 0.0035,
            depthMeters: 0.0035,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      }
    }
  }

  return {
    clothOrPlate: mergeMeshes(plateParts),
    hardwareAndRibs: mergeMeshes(trimParts),
  };
}

export function generateRadioAsset(recipe: AssetRecipe<RadioParameters>): AssetResult<RadioParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isCathedral = params.radioStyle === 'vintage-cathedral';
  const isBoombox = params.radioStyle === 'boombox';
  const isMidcentury = params.radioStyle === 'midcentury-tabletop';
  const isShortwave = params.radioStyle === 'shortwave-receiver';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.003;

  const width = params.widthMeters;
  const totalH = params.heightMeters;
  const depth = params.depthMeters;
  const hw = width * 0.5;
  const hd = depth * 0.5;

  const footH = isMidcentury ? Math.min(0.055, totalH * 0.22) : 0.008;
  const bodyBotY = footH;
  const bodyH = Math.max(0.1, totalH - footH);
  const bodyCenterY = bodyBotY + bodyH * 0.5;
  const bodyTopY = bodyBotY + bodyH;

  const builder = createAssemblyBuilder();
  const materials = createRadioMaterials(recipe);
  const accentSeed = deriveSubSeedInt(recipe.seed, RADIO_GENERATOR_ID, RADIO_GENERATOR_VERSION, 'accent');

  const bodyParts: MeshData[] = [];
  const grilleParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const dialParts: MeshData[] = [];
  const glassParts: MeshData[] = [];

  // 1. Resting Feet / Mid-Century Splayed Legs strictly grounded at Y = 0..footH
  const footInsetX = Math.max(0.02, hw - 0.026);
  const footInsetZ = Math.max(0.015, hd - 0.022);
  if (isMidcentury) {
    // 4 splayed tapered wooden/brass-ferrule legs grounded strictly at Y = 0
    const splayX = 0.014;
    const splayZ = 0.008;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        const topX = sx * (footInsetX - 0.012);
        const topZ = sz * (footInsetZ - 0.006);
        const botX = topX + sx * splayX;
        const botZ = topZ + sz * splayZ;
        bodyParts.push(
          buildTaperedPostMesh({
            bottomWidthMeters: 0.011,
            bottomDepthMeters: 0.011,
            topWidthMeters: 0.018,
            topDepthMeters: 0.018,
            heightMeters: footH + 0.004,
            bottomCenterX: botX,
            bottomCenterZ: botZ,
            topCenterX: topX,
            topCenterZ: topZ,
            yBottomMeters: 0,
            isRound: lod < 2,
            lod: lod === 2 ? 2 : 1,
            style,
          }),
        );
        if (lod < 2) {
          // Brass ferrule tip seated at Y = 0
          accentParts.push(
            buildTaperedPostMesh({
              bottomWidthMeters: 0.012,
              bottomDepthMeters: 0.012,
              topWidthMeters: 0.014,
              topDepthMeters: 0.014,
              heightMeters: footH * 0.34,
              bottomCenterX: botX,
              bottomCenterZ: botZ,
              topCenterX: botX - sx * (splayX * 0.34),
              topCenterZ: botZ - sz * (splayZ * 0.34),
              yBottomMeters: 0,
              isRound: true,
              lod: 1,
              style,
            }),
          );
        }
      }
    }
  } else {
    for (const fx of [-footInsetX, footInsetX] as const) {
      for (const fz of [-footInsetZ, footInsetZ] as const) {
        accentParts.push(
          lod === 0 && !isPs1
            ? translateMesh(
                buildLevelingGlideMesh({
                  radiusMeters: 0.011,
                  heightMeters: footH + 0.002,
                  lod: 2,
                  style,
                }),
                fx,
                0,
                fz,
              )
            : buildBoxPanel(0.02, footH + 0.002, 0.02, fx, (footH + 0.002) * 0.5, fz, 0, 2, style),
        );
      }
    }
  }

  // 2. Main Enclosure Silhouette
  if (isCathedral) {
    // Stepped plinth base + single seamless arched cathedral cabinet peaking strictly at bodyTopY
    const plinthH = Math.max(0.016, bodyH * 0.1);
    bodyParts.push(
      buildBoxPanel(width + 0.014, plinthH, depth + 0.01, 0, bodyBotY + plinthH * 0.5, 0, bevel, lod, style, lod === 2 ? 0 : 0.006),
    );
    const upperBotY = bodyBotY + plinthH * 0.85;
    bodyParts.push(buildCathedralArchCabinet(width, upperBotY, bodyTopY, -hd, hd, lod));
  } else if (isBoombox) {
    const cornerR = lod === 2 || isPs1 ? 0 : 0.012;
    bodyParts.push(
      buildUprightPanel(width, bodyH, depth, 0, bodyCenterY, -hd, bevel, lod, style, cornerR),
    );
    if (lod < 2) {
      accentParts.push(
        buildBoxPanel(width * 0.68, 0.008, depth * 0.55, 0, bodyTopY + 0.001, -hd * 0.15, 0, 2, style),
      );
    }
  } else if (isMidcentury) {
    const cornerR = lod === 2 || isPs1 ? 0 : 0.01;
    bodyParts.push(
      buildUprightPanel(width, bodyH, depth, 0, bodyCenterY, -hd, bevel, lod, style, cornerR),
    );
    if (lod < 2) {
      // Recessed front reveal lip bezel around cabinet perimeter
      const lipT = 0.009;
      bodyParts.push(
        buildUprightPanel(width, lipT, 0.008, 0, bodyTopY - lipT * 0.5, hd, 0, 2, style),
        buildUprightPanel(width, lipT, 0.008, 0, bodyBotY + lipT * 0.5, hd, 0, 2, style),
        buildUprightPanel(lipT, bodyH, 0.008, -hw + lipT * 0.5, bodyCenterY, hd, 0, 2, style),
        buildUprightPanel(lipT, bodyH, 0.008, hw - lipT * 0.5, bodyCenterY, hd, 0, 2, style),
      );
    }
  } else if (isShortwave) {
    const cornerR = lod === 2 || isPs1 ? 0 : 0.006;
    bodyParts.push(
      buildUprightPanel(width, bodyH, depth, 0, bodyCenterY, -hd, bevel, lod, style, cornerR),
    );
    if (lod < 2) {
      // Twin vertical U-shaped front rack guard handles on left & right bezel edges
      const guardX = Math.max(0.04, hw - 0.015);
      const guardH = bodyH * 0.78;
      const guardOut = 0.026;
      for (const sx of [-1, 1] as const) {
        const gx = sx * guardX;
        const guardPath = buildFilletedPolyline({
          points: [
            [gx, bodyCenterY - guardH * 0.5, hd - 0.004],
            [gx, bodyCenterY - guardH * 0.5, hd + guardOut],
            [gx, bodyCenterY + guardH * 0.5, hd + guardOut],
            [gx, bodyCenterY + guardH * 0.5, hd - 0.004],
          ],
          bendRadiusMeters: 0.008,
          segmentsPerBend: 2,
        });
        accentParts.push(
          buildSweepTubeMesh({
            path: guardPath,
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
    // 60s Transistor Portable
    const cornerR = lod === 2 || isPs1 ? 0 : Math.min(0.02, bodyH * 0.14);
    bodyParts.push(
      buildUprightPanel(width, bodyH, depth, 0, bodyCenterY, -hd, bevel, lod, style, cornerR),
    );
    if (lod < 2) {
      accentParts.push(
        buildBoxPanel(width + 0.004, 0.005, depth + 0.004, 0, bodyBotY + bodyH * 0.72, 0, 0, 2, style),
      );
    }
  }

  // 3. Speakers, Grilles, Cassette Deck, Dials & Controls
  if (isCathedral) {
    const spkR = Math.min(width * 0.3, bodyH * 0.25);
    const spk = buildSpeakerUnit(0, bodyBotY + bodyH * 0.56, hd, spkR, params.grilleStyle, lod, style);
    grilleParts.push(spk.clothOrPlate);
    accentParts.push(spk.hardwareAndRibs);

    const dialW = Math.min(0.11, width * 0.32);
    const dialH = 0.026;
    const dialY = bodyBotY + bodyH * 0.24;
    accentParts.push(buildBoxPanel(dialW + 0.008, dialH + 0.008, 0.005, 0, dialY, hd + 0.001, 0, 2, style));
    dialParts.push(buildBoxPanel(dialW, dialH, 0.003, 0, dialY, hd + 0.0035, 0, 2, style));
    if (lod < 2) {
      // Physical vertical frequency indicator needle
      accentParts.push(buildBoxPanel(0.003, dialH * 0.85, 0.003, dialW * 0.15, dialY, hd + 0.0055, 0, 2, style));
    }

    for (const sx of [-1, 1] as const) {
      accentParts.push(buildRadioKnob(sx * width * 0.32, dialY, hd, 0.013, 0.016, lod, style));
    }
  } else if (isBoombox) {
    const spkR = Math.min(width * 0.165, bodyH * 0.36);
    const spkX = hw - spkR - 0.028;
    const spkY = bodyBotY + bodyH * 0.46;
    for (const sx of [-1, 1] as const) {
      const spk = buildSpeakerUnit(sx * spkX, spkY, hd, spkR, params.grilleStyle, lod, style);
      grilleParts.push(spk.clothOrPlate);
      accentParts.push(spk.hardwareAndRibs);
    }

    const centerW = Math.max(0.08, (spkX - spkR) * 1.55);
    const dialW = Math.min(centerW, width * 0.26);
    const dialY = bodyTopY - bodyH * 0.145;
    accentParts.push(buildBoxPanel(dialW + 0.008, 0.022, 0.005, 0, dialY, hd + 0.001, 0, 2, style));
    dialParts.push(buildBoxPanel(dialW, 0.016, 0.003, 0, dialY, hd + 0.0035, 0, 2, style));

    // Recessed cassette deck tray + twin spoked tape reels + smoked glass cover + VU meter + piano transport keys
    const deckH = bodyH * 0.29;
    const deckY = bodyBotY + bodyH * 0.4;
    accentParts.push(buildBoxPanel(dialW * 0.92, deckH, 0.006, 0, deckY, hd + 0.001, 0, 2, style));
    if (lod < 2) {
      // Twin tape reels inside cassette deck
      for (const sx of [-1, 1] as const) {
        accentParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildTubularRingMesh({
                yCenterMeters: 0,
                majorRadiusMeters: 0.01,
                tubeRadiusMeters: 0.0024,
                radialSegments: 10,
                tubeSegments: 6,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
            sx * dialW * 0.22,
            deckY,
            hd + 0.0048,
          ),
        );
      }
      // Smoked translucent cassette deck window door
      glassParts.push(
        buildBoxPanel(dialW * 0.84, deckH * 0.84, 0.0025, 0, deckY, hd + 0.0075, 0, 2, style),
      );
      // Illuminated VU meter bar + 5 stepped piano transport levers
      dialParts.push(buildBoxPanel(dialW * 0.56, 0.008, 0.003, 0, bodyBotY + bodyH * 0.6, hd + 0.0035, 0, 2, style));
      for (let k = 0; k < 5; k += 1) {
        const kx = -dialW * 0.36 + k * (dialW * 0.18);
        accentParts.push(
          buildBoxPanel(dialW * 0.13, 0.012, 0.01, kx, bodyBotY + bodyH * 0.175, hd + 0.004, 0, 2, style),
        );
      }
      accentParts.push(buildRadioKnob(hw * 0.34, dialY, hd, 0.012, 0.014, lod, style));
      accentParts.push(buildRadioKnob(-hw * 0.34, dialY, hd, 0.012, 0.014, lod, style));
    }
  } else if (isMidcentury) {
    // Asymmetric wide Mid-Century fascia: speaker on -X, illuminated slide-rule glass & concentric dials on +X
    const spkCount = params.speakerCount;
    if (spkCount === 2) {
      const spkR = Math.min(width * 0.16, bodyH * 0.34);
      for (const sx of [-1, 1] as const) {
        const spk = buildSpeakerUnit(sx * hw * 0.48, bodyCenterY - bodyH * 0.04, hd, spkR, params.grilleStyle, lod, style);
        grilleParts.push(spk.clothOrPlate);
        accentParts.push(spk.hardwareAndRibs);
      }
      const dialW = width * 0.44;
      const dialY = bodyTopY - bodyH * 0.22;
      accentParts.push(buildBoxPanel(dialW + 0.008, 0.026, 0.005, 0, dialY, hd + 0.001, 0, 2, style));
      dialParts.push(buildBoxPanel(dialW, 0.02, 0.003, 0, dialY, hd + 0.0035, 0, 2, style));
      accentParts.push(buildRadioKnob(0, bodyBotY + bodyH * 0.2, hd, 0.015, 0.016, lod, style, true));
    } else {
      const spkR = Math.min(width * 0.2, bodyH * 0.36);
      const spk = buildSpeakerUnit(-hw * 0.44, bodyCenterY, hd, spkR, params.grilleStyle, lod, style);
      grilleParts.push(spk.clothOrPlate);
      accentParts.push(spk.hardwareAndRibs);

      // Right-hand slide-rule dial bar + horizontal pointer needle
      const dialW = width * 0.42;
      const dialH = Math.min(0.036, bodyH * 0.24);
      const dialX = hw * 0.38;
      const dialY = bodyTopY - bodyH * 0.32;
      accentParts.push(buildBoxPanel(dialW + 0.008, dialH + 0.008, 0.005, dialX, dialY, hd + 0.001, 0, 2, style));
      dialParts.push(buildBoxPanel(dialW, dialH, 0.003, dialX, dialY, hd + 0.0035, 0, 2, style));
      if (lod < 2) {
        accentParts.push(buildBoxPanel(0.003, dialH * 0.85, 0.003, dialX - dialW * 0.14, dialY, hd + 0.0055, 0, 2, style));
      }

      // Dual concentric brass/chrome knobs below slide-rule glass
      const knobY = bodyBotY + bodyH * 0.28;
      accentParts.push(buildRadioKnob(dialX - dialW * 0.24, knobY, hd, 0.016, 0.018, lod, style, true));
      accentParts.push(buildRadioKnob(dialX + dialW * 0.24, knobY, hd, 0.014, 0.016, lod, style, true));
    }
  } else if (isShortwave) {
    // Communications Shortwave Receiver: left speaker + dual circular meter/dial discs + flywheel tuning + toggle switches
    const spkR = Math.min(width * 0.2, bodyH * 0.34);
    const spk = buildSpeakerUnit(-hw * 0.44, bodyCenterY + bodyH * 0.06, hd, spkR, params.grilleStyle, lod, style);
    grilleParts.push(spk.clothOrPlate);
    accentParts.push(spk.hardwareAndRibs);

    // Dual circular frequency / S-meter illuminated dials on upper right
    const meterR = Math.min(width * 0.1, bodyH * 0.18);
    const meterY = bodyTopY - bodyH * 0.28;
    for (const mx of [hw * 0.14, hw * 0.56] as const) {
      if (lod < 2) {
        accentParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildTubularRingMesh({
                yCenterMeters: 0,
                majorRadiusMeters: meterR,
                tubeRadiusMeters: 0.0035,
                radialSegments: lod === 1 ? 10 : 14,
                tubeSegments: 6,
              }),
              Math.PI * 0.5,
              0,
              0,
            ),
            mx,
            meterY,
            hd + 0.003,
          ),
        );
      }
      dialParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: meterR * 0.92 },
                { y: 0.004, radius: meterR * 0.9 },
              ],
              radialSegments: lod === 2 ? 6 : 12,
              capBottom: true,
              capTop: true,
            }),
            Math.PI * 0.5,
            0,
            0,
          ),
          mx,
          meterY,
          hd,
        ),
      );
      if (lod === 0) {
        accentParts.push(
          buildStrutMesh({
            start: [mx, meterY - meterR * 0.4, hd + 0.005],
            end: [mx + meterR * 0.45, meterY + meterR * 0.5, hd + 0.005],
            widthMeters: 0.0025,
            depthMeters: 0.0025,
            isRound: false,
            lod: 2,
            style,
          }),
        );
      }
    }

    // Heavy weighted main tuning flywheel knob + secondary bandspread knob
    const mainKnobY = bodyBotY + bodyH * 0.3;
    accentParts.push(buildRadioKnob(hw * 0.2, mainKnobY, hd, 0.023, 0.02, lod, style, true));
    accentParts.push(buildRadioKnob(hw * 0.62, mainKnobY, hd, 0.013, 0.015, lod, style));

    // Row of 4 metal toggle switches along lower left/center bezel
    if (lod < 2) {
      for (let t = 0; t < 4; t += 1) {
        const tx = -hw * 0.64 + t * 0.028;
        const ty = bodyBotY + bodyH * 0.16;
        accentParts.push(
          buildStrutMesh({
            start: [tx, ty, hd],
            end: [tx, ty + 0.005, hd + 0.015],
            widthMeters: 0.0035,
            depthMeters: 0.0035,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
    }
  } else {
    // 60s Transistor Portable
    const spkCount = params.speakerCount;
    const spkAreaY = bodyBotY + bodyH * 0.42;
    if (spkCount === 2) {
      const spkR = Math.min(width * 0.18, bodyH * 0.26);
      const spkX = hw * 0.46;
      for (const sx of [-1, 1] as const) {
        const spk = buildSpeakerUnit(sx * spkX, spkAreaY, hd, spkR, params.grilleStyle, lod, style);
        grilleParts.push(spk.clothOrPlate);
        accentParts.push(spk.hardwareAndRibs);
      }
    } else {
      const spkR = Math.min(width * 0.26, bodyH * 0.28);
      const spk = buildSpeakerUnit(-hw * 0.18, spkAreaY, hd, spkR, params.grilleStyle, lod, style);
      grilleParts.push(spk.clothOrPlate);
      accentParts.push(spk.hardwareAndRibs);
    }

    const dialW = width * 0.72;
    const dialH = Math.min(0.028, bodyH * 0.16);
    const dialY = bodyTopY - bodyH * 0.17;
    accentParts.push(buildBoxPanel(dialW + 0.008, dialH + 0.006, 0.005, 0, dialY, hd + 0.001, 0, 2, style));
    dialParts.push(buildBoxPanel(dialW, dialH, 0.003, 0, dialY, hd + 0.0035, 0, 2, style));
    if (lod < 2) {
      accentParts.push(buildBoxPanel(0.003, dialH * 0.85, 0.003, -dialW * 0.12, dialY, hd + 0.0055, 0, 2, style));
    }

    const knobX = spkCount === 1 ? hw * 0.56 : hw * 0.58;
    const knobY = spkCount === 1 ? spkAreaY : bodyBotY + bodyH * 0.18;
    accentParts.push(buildRadioKnob(knobX, knobY, hd, 0.013, 0.014, lod, style));
    if (spkCount === 2) {
      accentParts.push(buildRadioKnob(-knobX, knobY, hd, 0.013, 0.014, lod, style));
    }
  }

  // Optional 5-Band Graphic Equalizer Slider Bank + Rear Battery/AC Detail
  if (params.hasEqualizer && !isCathedral && lod < 2) {
    const eqSeed = deriveSubSeedInt(recipe.seed, RADIO_GENERATOR_ID, RADIO_GENERATOR_VERSION, 'equalizer');
    const eqX = isBoombox ? 0 : isShortwave ? hw * 0.38 : isMidcentury ? hw * 0.38 : hw * 0.44;
    const eqY = isBoombox
      ? bodyBotY + bodyH * 0.715
      : isShortwave
        ? bodyBotY + bodyH * 0.5
        : bodyBotY + bodyH * 0.16;
    const eqW = Math.min(0.088, width * (isBoombox ? 0.18 : 0.24));
    const eqH = Math.min(0.03, bodyH * 0.12);
    accentParts.push(
      buildBoxPanel(eqW, eqH, 0.004, eqX, eqY, hd + 0.001, 0, 2, style),
    );
    for (let b = 0; b < 5; b += 1) {
      const bx = eqX + ((b - 2) / 4) * eqW * 0.72;
      const hashByte = ((eqSeed >> (b * 5)) & 0x1f) / 31;
      const sliderY = eqY + (hashByte - 0.5) * eqH * 0.56;
      bodyParts.push(
        buildBoxPanel(0.0022, eqH * 0.74, 0.002, bx, eqY, hd + 0.0032, 0, 2, style),
      );
      accentParts.push(
        buildBoxPanel(0.007, 0.0045, 0.006, bx, sliderY, hd + 0.005, 0, 2, style),
      );
    }
  }

  if (!isCathedral && lod < 2) {
    // Rear battery hatch plate & recessed AC figure-8 power socket
    bodyParts.push(
      buildUprightPanel(width * 0.34, bodyH * 0.32, 0.003, -hw * 0.22, bodyBotY + bodyH * 0.36, -hd - 0.0015, 0, 2, style),
    );
    accentParts.push(
      buildUprightPanel(0.022, 0.014, 0.004, hw * 0.32, bodyBotY + bodyH * 0.26, -hd - 0.002, 0, 2, style),
    );
  }

  // 4. Optional Carrying Handle (bail loop on portable / boombox with cast clevis hinge lugs)
  if (params.hasHandle && (params.radioStyle === 'transistor-portable' || isBoombox)) {
    const handleSpan = width * (isBoombox ? 0.68 : 0.74);
    const handleRise = isBoombox ? 0.048 : 0.036;
    const handleZ = -hd * 0.12;
    const armRadius = isBoombox ? 0.0075 : 0.0055;
    if (lod === 2) {
      const armT = armRadius * 2;
      accentParts.push(
        buildBoxPanel(handleSpan + armT, armT, armT, 0, bodyTopY + handleRise, handleZ, 0, 2, style),
      );
    } else {
      // Cast clevis hinge anchor lugs
      for (const sx of [-1, 1] as const) {
        accentParts.push(
          buildBoxPanel(0.016, 0.012, 0.018, sx * handleSpan * 0.5, bodyTopY + 0.004, handleZ, 0, 2, style),
        );
      }
      const handlePath = buildFilletedPolyline({
        points: [
          [-handleSpan * 0.5, bodyTopY - 0.004, handleZ],
          [-handleSpan * 0.5, bodyTopY + handleRise, handleZ],
          [handleSpan * 0.5, bodyTopY + handleRise, handleZ],
          [handleSpan * 0.5, bodyTopY - 0.004, handleZ],
        ],
        bendRadiusMeters: 0.014,
        segmentsPerBend: lod === 0 ? 3 : 1,
      });
      accentParts.push(
        buildSweepTubeMesh({
          path: handlePath,
          radiusXMeters: armRadius,
          crossSection: 'round',
          capEnds: true,
          lod: lod === 0 ? 1 : 2,
          style,
        }),
      );
    }
  }

  // 5. Optional Telescoping Chrome Whip Antenna
  if (params.hasAntenna) {
    const baseAntX = hw * 0.62;
    const baseAntY = isCathedral ? bodyTopY - bodyH * 0.28 : bodyTopY - 0.004;
    const baseAntZ = -hd * 0.42;
    const antLen = params.antennaLengthMeters;
    const tipX = baseAntX + antLen * 0.24;
    const tipY = baseAntY + antLen * 0.97;
    const tipZ = baseAntZ - antLen * 0.06;

    accentParts.push(
      lod === 0 && !isPs1
        ? translateMesh(
            buildLevelingGlideMesh({
              radiusMeters: 0.0068,
              heightMeters: 0.014,
              lod: 2,
              style,
            }),
            baseAntX,
            baseAntY - 0.003,
            baseAntZ,
          )
        : buildBoxPanel(0.012, 0.014, 0.012, baseAntX, baseAntY + 0.004, baseAntZ, 0, 2, style),
    );

    if (lod < 2) {
      // Turned swivel knuckle collar at whip antenna root
      accentParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: -0.006, radius: 0.005 },
                { y: 0.006, radius: 0.005 },
              ],
              radialSegments: 6,
              capBottom: true,
              capTop: true,
            }),
            Math.PI * 0.5,
            0,
            0,
          ),
          baseAntX,
          baseAntY + 0.011,
          baseAntZ,
        ),
      );
    }

    if (lod === 2) {
      accentParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildBoxPanel(0.006, antLen, 0.006, 0, antLen * 0.5, 0, 0, 2, style),
            -0.06,
            0,
            -0.24,
          ),
          baseAntX,
          baseAntY,
          baseAntZ,
        ),
      );
    } else {
      const midX = baseAntX + (tipX - baseAntX) * 0.48;
      const midY = baseAntY + (tipY - baseAntY) * 0.48;
      const midZ = baseAntZ + (tipZ - baseAntZ) * 0.48;
      accentParts.push(
        buildSweepTubeMesh({
          path: [
            [baseAntX, baseAntY, baseAntZ],
            [midX, midY, midZ],
          ],
          radiusXMeters: 0.0038,
          crossSection: 'round',
          capEnds: true,
          lod: lod === 0 ? 1 : 2,
          style,
        }),
        buildSweepTubeMesh({
          path: [
            [midX, midY, midZ],
            [tipX, tipY, tipZ],
          ],
          radiusXMeters: 0.0022,
          crossSection: 'round',
          capEnds: true,
          lod: lod === 0 ? 1 : 2,
          style,
        }),
      );
      if (lod === 0) {
        accentParts.push(
          !isPs1
            ? translateMesh(
                buildRevolutionSurfaceMesh({
                  profile: [
                    { y: -0.0036, radius: 0.002 },
                    { y: 0, radius: 0.0044 },
                    { y: 0.0036, radius: 0.0016 },
                  ],
                  radialSegments: 8,
                  capBottom: true,
                  capTop: true,
                }),
                tipX,
                tipY,
                tipZ,
              )
            : buildBoxPanel(0.007, 0.007, 0.007, tipX, tipY, tipZ, 0, 2, style),
        );
      }
    }
  }

  // 6. V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2 && !isCathedral) {
    const trimW = Math.max(0.006, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.008));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: width + 0.005,
          spanMeters: bodyH + 0.005,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.008,
          cornerRadiusMeters: 0.014,
          orientation: 'xy',
          lod,
          style,
        }),
        0,
        bodyCenterY,
        hd - 0.003,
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
    const stripY = bodyBotY + 0.02;
    const stripZ = hd + 0.002;
    builder.addPart({
      partId: 'atompunk-radio-pocket',
      parentId: 'radio-enclosure',
      label: 'Atompunk Radio Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-radio-lenses',
      parentId: 'radio-enclosure',
      label: 'Atompunk Radio Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, 0, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0 && !isCathedral) {
      accentParts.push(
        translateMesh(
          buildRivetedCornerBracketsMesh({
            widthMeters: width,
            heightMeters: bodyH,
            depthMeters: depth,
            yBottomMeters: bodyBotY,
            bracketLengthMeters: Math.min(0.036, bodyH * 0.25),
            thicknessMeters: 0.0035,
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
      radiusMeters: 0.012,
      heightMeters: 0.048,
      lod: 1,
      style,
    });
    const tubeX = -hw * 0.52;
    const tubeY = isCathedral ? bodyTopY - bodyH * 0.34 : bodyTopY;
    const tubeZ = -hd * 0.2;
    accentParts.push(translateMesh(edison.hardwareMesh, tubeX, tubeY, tubeZ));
    builder.addPart({
      partId: 'steampunk-radio-edison-glow',
      parentId: 'radio-enclosure',
      label: 'Steampunk Radio Amplifier Tube Glow',
      materialSlot: 'dial',
      material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(edison.glowMesh, tubeX, tubeY, tubeZ),
    });

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.02, Math.min(0.048, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.03)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.007,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, hw + 0.006, bodyCenterY, 0));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.014, Math.min(0.028, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.009,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = -hw + 0.04;
      const gy = bodyBotY + bodyH * 0.24;
      const gz = hd + 0.004;
      accentParts.push(translateMesh(gauge.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-radio-gauge-dial',
        parentId: 'radio-enclosure',
        label: 'Victorian Frequency Pressure Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gauge.dialMesh, gx, gy, gz),
      });
    }

    const tubeEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (tubeEnabled) {
      const pipeX = -hw - 0.008;
      accentParts.push(
        buildTubeComponent({
          points: [
            [pipeX + 0.01, bodyBotY + 0.025, 0],
            [pipeX - 0.014, bodyBotY + 0.025, 0],
            [pipeX - 0.014, bodyTopY - 0.045, 0],
            [pipeX + 0.01, bodyTopY - 0.045, 0],
          ],
          pipeRadiusMeters: 0.006,
          addEndCollars: true,
          lod: 1,
          style,
        }),
      );
    }
  }

  builder.addPart({
    partId: 'radio-enclosure',
    parentId: null,
    label: 'Radio Cabinet & Enclosure',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (grilleParts.length > 0) {
    builder.addPart({
      partId: 'radio-grille',
      parentId: 'radio-enclosure',
      label: 'Acoustic Speaker Grille / Cloth',
      materialSlot: 'grille',
      material: materials.grille,
      mesh: mergeMeshes(grilleParts),
    });
  }

  if (dialParts.length > 0) {
    builder.addPart({
      partId: 'radio-tuning-dial',
      parentId: 'radio-enclosure',
      label: 'Tuning Dial Panel',
      materialSlot: 'dial',
      material: materials.dial,
      mesh: mergeMeshes(dialParts),
    });
  }

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'radio-controls-and-hardware',
      parentId: 'radio-enclosure',
      label: 'Knobs, Handle, Antenna, Trim & Feet',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (glassParts.length > 0) {
    builder.addPart({
      partId: 'radio-cassette-glass',
      parentId: 'radio-enclosure',
      label: 'Cassette Deck Smoked Glass Door',
      materialSlot: 'glass',
      material: materials.cassetteGlass,
      mesh: mergeMeshes(glassParts),
    });
  }

  // 7. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'radio-enclosure',
    socketType: 'surface',
    position: [0, bodyBotY + 0.03, hd],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'radio-enclosure',
    socketType: 'socket',
    position: [hw, bodyCenterY, 0],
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

  if (!params.hasHandle && !isCathedral) {
    builder.addSupportSurface({
      id: 'top-housing',
      polygon: [
        [-hw * 0.85, bodyTopY, -hd * 0.85],
        [hw * 0.85, bodyTopY, -hd * 0.85],
        [hw * 0.85, bodyTopY, hd * 0.85],
        [-hw * 0.85, bodyTopY, hd * 0.85],
      ],
      normal: [0, 1, 0],
      elevationMeters: bodyTopY,
    });
  }

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['tabletop', 'shelf', 'desk', 'interior'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
