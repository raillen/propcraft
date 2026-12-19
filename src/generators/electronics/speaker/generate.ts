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
  SPEAKER_DEFAULT_PARAMETERS,
  SPEAKER_GENERATOR_ID,
  SPEAKER_GENERATOR_VERSION,
  type SpeakerParameters,
} from '../../../model/families/electronics/speaker';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { buildBoxPanel } from '../monitor/screen-geometry';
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

function createSpeakerMaterials(recipe: AssetRecipe<SpeakerParameters>): {
  readonly cabinet: PartMaterialSpec;
  readonly baffle: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly led: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const cabSeed = deriveSubSeedInt(recipe.seed, SPEAKER_GENERATOR_ID, SPEAKER_GENERATOR_VERSION, 'cabinet');
  const bafSeed = deriveSubSeedInt(recipe.seed, SPEAKER_GENERATOR_ID, SPEAKER_GENERATOR_VERSION, 'baffle');
  const accSeed = deriveSubSeedInt(recipe.seed, SPEAKER_GENERATOR_ID, SPEAKER_GENERATOR_VERSION, 'accent');
  const ledSeed = deriveSubSeedInt(recipe.seed, SPEAKER_GENERATOR_ID, SPEAKER_GENERATOR_VERSION, 'led');

  const rawCab: PartMaterialSpec = {
    preset: p.cabinetMaterial,
    baseColor: p.cabinetColor,
    roughness: p.cabinetMaterial.startsWith('metal-') ? Math.max(0.22, p.roughness * 0.8) : p.roughness,
    metalness: p.cabinetMaterial.startsWith('metal-') ? 0.78 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.cabinetMaterial.startsWith('metal-') ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: cabSeed,
  };

  const rawBaffle: PartMaterialSpec = {
    preset: p.baffleMaterial,
    baseColor: p.baffleColor,
    roughness: p.baffleMaterial === 'fabric-woven' ? 0.86 : Math.max(0.24, p.roughness * 0.85),
    metalness:
      p.baffleMaterial.startsWith('metal-') || p.baffleMaterial === 'fantasy-ornate' ? 0.82 : 0.0,
    textureScale: p.textureScale * 1.4,
    wear: p.wearRatio * 0.4,
    rust: 0,
    colorVariation: p.colorVariation * 0.5,
    finish: p.baffleMaterial === 'fabric-woven' ? 'matte' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: bafSeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'metal-chrome'
        ? 0.14
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? Math.max(0.2, p.roughness * 0.7)
          : p.roughness,
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.86
          : 0.05,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.45,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.12 : 0.0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accSeed,
  };

  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isPoweredLit ? '#38bdf8' : '#1b2028',
    roughness: 0.18,
    metalness: 0.05,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isPoweredLit ? 'phosphor-amber' : 'off',
    emissiveIntensity: p.isPoweredLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const cabinet = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawCab, {
      defaultBaseColor: SPEAKER_DEFAULT_PARAMETERS.cabinetColor,
      defaultWear: SPEAKER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: SPEAKER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'cabinet'),
    }),
    {
      defaultBaseColor: SPEAKER_DEFAULT_PARAMETERS.cabinetColor,
      defaultWear: SPEAKER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: SPEAKER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'cabinet') : undefined,
    },
  );

  const baffle = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-fabric', rawBaffle, {
      defaultBaseColor: SPEAKER_DEFAULT_PARAMETERS.baffleColor,
      defaultWear: SPEAKER_DEFAULT_PARAMETERS.wearRatio * 0.4,
      defaultRoughness: SPEAKER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'baffle'),
    }),
    {
      defaultBaseColor: SPEAKER_DEFAULT_PARAMETERS.baffleColor,
      defaultWear: SPEAKER_DEFAULT_PARAMETERS.wearRatio * 0.4,
      defaultRoughness: SPEAKER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'baffle') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: SPEAKER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: SPEAKER_DEFAULT_PARAMETERS.wearRatio * 0.45,
      defaultRoughness: SPEAKER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: SPEAKER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: SPEAKER_DEFAULT_PARAMETERS.wearRatio * 0.45,
      defaultRoughness: SPEAKER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const led = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawLed, {
    defaultBaseColor: p.isPoweredLit ? '#38bdf8' : '#1b2028',
    defaultWear: 0,
    defaultRoughness: 0.18,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { cabinet, baffle, accent, led };
}

function buildDriverTransducer(
  cx: number,
  cy: number,
  zFront: number,
  radius: number,
  isTweeter: boolean,
  lod: AssetLod,
  style: ArtisticStyleId,
): { readonly cone: MeshData; readonly trim: MeshData } {
  const coneParts: MeshData[] = [];
  const trimParts: MeshData[] = [];
  const segs = lod === 2 ? 6 : lod === 1 ? 10 : style === 'retro-ps1' ? 8 : 16;

  if (lod < 2) {
    // Solid outer mounting flange / rubber surround roll proud of cabinet front face
    trimParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildTubularRingMesh({
            yCenterMeters: 0,
            majorRadiusMeters: radius * (isTweeter ? 0.88 : 0.92),
            tubeRadiusMeters: Math.max(0.0028, radius * 0.095),
            radialSegments: segs,
            tubeSegments: 6,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront + 0.0065,
      ),
    );
    if (lod === 0 && style !== 'retro-ps1') {
      const boltR = Math.max(0.002, Math.min(0.0034, radius * 0.045));
      const boltOrbit = radius * (isTweeter ? 0.92 : 0.96);
      for (let i = 0; i < 4; i += 1) {
        const ang = (i * 0.5 + 0.25) * Math.PI;
        trimParts.push(
          translateMesh(
            buildDomedButtonMesh({
              radiusMeters: boltR,
              thicknessMeters: 0.0018,
              axis: 'z',
              lod: 2,
              style,
            }),
            cx + Math.cos(ang) * boltOrbit,
            cy + Math.sin(ang) * boltOrbit,
            zFront + 0.0072,
          ),
        );
      }
    }
  } else {
    // Lightweight LOD2 trim ring disc
    trimParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0.0005, radius: radius * 0.98 },
              { y: 0.003, radius: radius * 0.94 },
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
        zFront,
      ),
    );
  }

  // Sculpted front-facing acoustic cone dish or convex tweeter dome (strictly >= zFront + 0.001)
  if (isTweeter || lod === 2) {
    const profile = isTweeter
      ? [
          { y: 0.0015, radius: radius * 0.8 },
          { y: 0.0045, radius: radius * 0.46 },
          { y: 0.0075, radius: radius * 0.12 },
        ]
      : [
          { y: 0.0015, radius: radius * 0.92 },
          { y: 0.0045, radius: radius * 0.88 },
        ];
    coneParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile,
            radialSegments: segs,
            capBottom: false,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront,
      ),
    );
  } else {
    // Concave woofer/midrange cone: inner dish faces +Z (invertNormals + open ends) so zero occlusion occurs
    coneParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0.002, radius: radius * 0.18 },
              { y: 0.0048, radius: radius * 0.54 },
              { y: 0.0082, radius: radius * 0.88 },
            ],
            radialSegments: segs,
            invertNormals: true,
            capBottom: false,
            capTop: false,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront,
      ),
    );

    // Central convex dust cap dome protruding out from the cone apex
    trimParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0.0018, radius: radius * 0.24 },
              { y: 0.0052, radius: radius * 0.16 },
              { y: 0.0072, radius: radius * 0.05 },
            ],
            radialSegments: lod === 1 ? 8 : 10,
            capBottom: false,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront,
      ),
    );
  }

  return {
    cone: mergeMeshes(coneParts),
    trim: mergeMeshes(trimParts),
  };
}

function scaleMeshAxes(mesh: MeshData, sx: number, sy: number, sz: number): MeshData {
  const positions = new Float32Array(mesh.positions.length);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    positions[i] = (mesh.positions[i] ?? 0) * sx;
    positions[i + 1] = (mesh.positions[i + 1] ?? 0) * sy;
    positions[i + 2] = (mesh.positions[i + 2] ?? 0) * sz;
  }
  return {
    positions,
    normals: mesh.normals,
    uvs: mesh.uvs,
    indices: mesh.indices,
  };
}

function buildTweeterWaveguideMesh(
  cx: number,
  cy: number,
  zFront: number,
  tweeterR: number,
  waveguideStyle: SpeakerParameters['waveguideStyle'],
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData | null {
  if (lod === 2 || waveguideStyle === 'flush') {
    return null;
  }
  const segs = lod === 0 ? (style === 'retro-ps1' ? 10 : 16) : 10;
  if (waveguideStyle === 'vintage-horn') {
    const throatParts: MeshData[] = [];
    // Revolved sectoral vintage horn bell flare widened into wide acoustic horn
    const hornBell = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0.001, radius: tweeterR * 1.48 },
          { y: 0.005, radius: tweeterR * 1.15 },
          { y: 0.011, radius: tweeterR * 0.72 },
          { y: 0.015, radius: tweeterR * 0.98 },
        ],
        radialSegments: segs,
        invertNormals: true,
        capBottom: false,
        capTop: false,
      }),
      Math.PI * 0.5,
      0,
      0,
    );
    throatParts.push(translateMesh(scaleMeshAxes(hornBell, 1.38, 0.92, 1), cx, cy, zFront));
    // Outer horn lip ring + central turned acoustic phase plug
    throatParts.push(
      translateMesh(
        rotateMeshEulerXYZ(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0.002, radius: tweeterR * 0.3 },
              { y: 0.012, radius: tweeterR * 0.18 },
              { y: 0.017, radius: tweeterR * 0.04 },
            ],
            radialSegments: lod === 0 ? 10 : 6,
            capBottom: true,
            capTop: true,
          }),
          Math.PI * 0.5,
          0,
          0,
        ),
        cx,
        cy,
        zFront,
      ),
    );
    if (lod === 0) {
      // Sectoral vertical diffraction vanes inside vintage horn mouth
      for (const sx of [-1, 1] as const) {
        throatParts.push(
          buildBoxPanel(0.003, tweeterR * 1.32, 0.012, cx + sx * tweeterR * 0.56, cy, zFront + 0.008, 0, 2, 'retro-ps1'),
        );
      }
    }
    return mergeMeshes(throatParts);
  }

  // Contoured elliptical waveguide dish around tweeter dome
  const dish = rotateMeshEulerXYZ(
    buildRevolutionSurfaceMesh({
      profile: [
        { y: 0.001, radius: tweeterR * 0.88 },
        { y: 0.004, radius: tweeterR * 1.15 },
        { y: 0.007, radius: tweeterR * 1.38 },
        { y: 0.008, radius: tweeterR * 1.46 },
      ],
      radialSegments: segs,
      invertNormals: true,
      capBottom: false,
      capTop: false,
    }),
    Math.PI * 0.5,
    0,
    0,
  );
  return translateMesh(scaleMeshAxes(dish, 1.24, 0.96, 1), cx, cy, zFront);
}

export function generateSpeakerAsset(
  recipe: AssetRecipe<SpeakerParameters>,
): AssetResult<SpeakerParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isTower = params.speakerStyle === 'floorstanding-tower';
  const isPortable = params.speakerStyle === 'portable-cylinder';
  const isStudio = params.speakerStyle === 'studio-monitor';
  const isVintage = params.speakerStyle === 'vintage-hi-fi';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.004;

  const width = params.widthMeters;
  const cabH = params.heightMeters;
  const depth = isPortable ? width : params.depthMeters;
  const hw = width * 0.5;
  const hd = depth * 0.5;

  const standH = !params.hasIsolationStand
    ? 0.004
    : isTower
      ? 0.026
      : isVintage
        ? 0.055
        : isStudio
          ? 0.018
          : isPortable
            ? 0.005
            : 0.008;

  const cabBotY = standH;
  const cabTopY = cabBotY + cabH;
  const cabCenterY = cabBotY + cabH * 0.5;

  const cabinetParts: MeshData[] = [];
  const baffleParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const ledParts: MeshData[] = [];
  const builder = createAssemblyBuilder();

  const materials = createSpeakerMaterials(recipe);
  const accentSeed = deriveSubSeedInt(recipe.seed, SPEAKER_GENERATOR_ID, SPEAKER_GENERATOR_VERSION, 'accent');

  // 1. Isolation Stand / Feet grounded at Y = 0
  if (isTower && params.hasIsolationStand) {
    // Stabilizer outrigger cross-bars + 4 turned brass/steel isolation spikes grounded at Y = 0
    const footOutW = width + 0.05;
    const plinthH = 0.01;
    const spikeH = standH - plinthH;
    for (const sz of [-hd + 0.024, hd - 0.024] as const) {
      accentParts.push(
        buildBoxPanel(footOutW, plinthH, 0.024, 0, spikeH + plinthH * 0.5, sz, 0, 2, 'retro-ps1'),
      );
      for (const sx of [-1, 1] as const) {
        accentParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.0025 },
                { y: spikeH, radius: 0.0085 },
              ],
              radialSegments: lod === 2 ? 5 : 8,
              capBottom: true,
              capTop: true,
            }),
            sx * (footOutW * 0.5 - 0.012),
            0,
            sz,
          ),
        );
      }
    }
  } else if (isVintage && params.hasIsolationStand) {
    // Angled low tubular steel Hi-Fi floor riser stand
    const railX = hw - 0.022;
    for (const sx of [-1, 1] as const) {
      accentParts.push(
        buildBoxPanel(0.014, 0.008, depth * 0.88, sx * railX, 0.004, 0, 0, 2, 'retro-ps1'),
        buildStrutMesh({
          start: [sx * railX, 0.006, hd * 0.36],
          end: [sx * railX, standH + 0.004, hd * 0.3],
          widthMeters: 0.012,
          depthMeters: 0.012,
          isRound: false,
          lod: 2,
          style,
        }),
        buildStrutMesh({
          start: [sx * railX, 0.006, -hd * 0.36],
          end: [sx * railX, standH + 0.004, -hd * 0.3],
          widthMeters: 0.012,
          depthMeters: 0.012,
          isRound: false,
          lod: 2,
          style,
        }),
      );
    }
    accentParts.push(
      buildBoxPanel(width * 0.85, 0.008, 0.012, 0, standH * 0.55, 0, 0, 2, 'retro-ps1'),
    );
  } else if (isStudio && params.hasIsolationStand) {
    // Chamfered dense acoustic isolation foam pad
    accentParts.push(
      buildExtrudedPanelMesh({
        widthMeters: width * 0.92,
        depthMeters: depth * 0.92,
        thicknessMeters: standH,
        shape: 'rectangle',
        bevelMeters: lod === 2 ? 0 : 0.002,
        lod: 2,
        style: 'retro-ps1',
        yBottomMeters: 0,
      }),
    );
  } else {
    // Four isolation rubber/metal feet anchored at Y = 0
    const footW = isPortable ? width * 0.56 : 0.022;
    const footD = isPortable ? depth * 0.56 : 0.022;
    if (isPortable) {
      accentParts.push(
        buildExtrudedPanelMesh({
          widthMeters: footW,
          depthMeters: footD,
          thicknessMeters: standH + 0.002,
          shape: 'round',
          bevelMeters: 0,
          lod: lod === 2 ? 2 : 1,
          style: 'retro-ps1',
          yBottomMeters: 0,
        }),
      );
    } else {
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          accentParts.push(
            lod < 2 && !isPs1
              ? translateMesh(
                  buildLevelingGlideMesh({
                    radiusMeters: 0.012,
                    heightMeters: standH + 0.002,
                    lod: 2,
                    style,
                  }),
                  sx * (hw - 0.022),
                  0,
                  sz * (hd - 0.022),
                )
              : buildBoxPanel(
                  footW,
                  standH + 0.002,
                  footD,
                  sx * (hw - 0.022),
                  (standH + 0.002) * 0.5,
                  sz * (hd - 0.022),
                  0,
                  2,
                  'retro-ps1',
                ),
          );
        }
      }
    }
  }

  // 2. Main Cabinet Body
  if (isPortable) {
    const cylSegs = lod === 2 ? 8 : lod === 1 ? 14 : style === 'retro-ps1' ? 10 : 20;
    const rOuter = hw;
    // Lower & Upper rubberized bumper end caps
    const bumperH = Math.min(0.02, cabH * 0.08);
    cabinetParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: rOuter * 0.92 },
            { y: bumperH * 0.5, radius: rOuter * 1.02 },
            { y: bumperH, radius: rOuter },
            { y: cabH - bumperH, radius: rOuter },
            { y: cabH - bumperH * 0.5, radius: rOuter * 1.02 },
            { y: cabH, radius: rOuter * 0.92 },
          ],
          radialSegments: cylSegs,
          capBottom: true,
          capTop: true,
        }),
        0,
        cabBotY,
        0,
      ),
    );

    // Woven cylindrical fabric acoustic sleeve wrapper
    baffleParts.push(
      translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: bumperH + 0.002, radius: rOuter * 1.015 },
            { y: cabH - bumperH - 0.002, radius: rOuter * 1.015 },
          ],
          radialSegments: cylSegs,
          capBottom: false,
          capTop: false,
        }),
        0,
        cabBotY,
        0,
      ),
    );

    // Top exposed passive radiator / medallion + tactile control bar
    if (lod < 2) {
      accentParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: rOuter * 0.55 },
              { y: 0.004, radius: rOuter * 0.48 },
            ],
            radialSegments: cylSegs,
            capBottom: true,
            capTop: true,
          }),
          0,
          cabTopY - 0.001,
          0,
        ),
      );
      for (const bIdx of [-1, 0, 1] as const) {
        const ang = bIdx * 0.24;
        const bx = Math.sin(ang) * (rOuter * 1.015);
        const bz = Math.cos(ang) * (rOuter * 1.015);
        accentParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildBoxPanel(0.011, 0.004, 0.003, 0, 0, 0, 0, 2, 'retro-ps1'),
              0,
              ang,
              0,
            ),
            bx,
            cabBotY + cabH * 0.8,
            bz,
          ),
        );
      }
      if (params.isPoweredLit) {
        ledParts.push(
          buildBoxPanel(0.014, 0.0028, 0.0028, 0, cabBotY + bumperH * 0.6, rOuter * 1.015, 0, 2, 'retro-ps1'),
        );
      }
    }
  } else {
    // Crisp flat acoustic box cabinet for rectilinear towers/bookshelf/vintage; chamfered rounded shell for studio monitors
    if (isStudio && lod < 2) {
      cabinetParts.push(
        translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: width,
            depthMeters: depth,
            thicknessMeters: cabH,
            shape: 'rounded-rectangle',
            cornerRadiusMeters: 0.014,
            bevelMeters: bevel,
            lod: 1,
            style,
            designStyle,
            yBottomMeters: 0,
          }),
          0,
          cabBotY,
          0,
        ),
      );
      cabinetParts.push(
        buildBoxPanel(width - 0.022, cabH - 0.022, 0.004, 0, cabCenterY, hd - 0.0005, 0, 2, 'retro-ps1'),
      );
    } else {
      cabinetParts.push(
        buildBoxPanel(width, cabH, depth, 0, cabCenterY, 0, 0, 2, 'realistic-pbr'),
      );
    }

    // 3. Acoustic Drivers (Woofer, Midrange, Tweeter) strictly sized inside front baffle
    const baffleW = isVintage ? width - 0.024 : width - 0.014;
    const baffleH = isVintage ? cabH - 0.024 : cabH - 0.014;
    const maxDriverR = Math.min(baffleW * 0.38, cabH * (isTower ? 0.14 : 0.24));
    const driverZ = isStudio && lod < 2 ? hd + 0.0015 : hd + 0.0005;

    if (params.driverConfig === 'full-range') {
      const woofer = buildDriverTransducer(0, cabCenterY + cabH * 0.05, driverZ, maxDriverR, false, lod, style);
      baffleParts.push(woofer.cone);
      accentParts.push(woofer.trim);
    } else if (params.driverConfig === '2-way') {
      const wooferR = maxDriverR;
      const tweeterR = Math.max(0.016, wooferR * 0.44);
      const wooferY = cabBotY + cabH * (isTower ? 0.62 : 0.36);
      const tweeterY = cabTopY - cabH * (isTower ? 0.14 : 0.24);
      const woofer = buildDriverTransducer(0, wooferY, driverZ, wooferR, false, lod, style);
      const tweeter = buildDriverTransducer(0, tweeterY, driverZ, tweeterR, true, lod, style);
      baffleParts.push(woofer.cone, tweeter.cone);
      accentParts.push(woofer.trim, tweeter.trim);

      if (isTower && lod < 2) {
        // Extra dual-woofer symmetry for floorstanding towers
        const lowerWoofer = buildDriverTransducer(
          0,
          cabBotY + cabH * 0.36,
          driverZ,
          wooferR * 0.96,
          false,
          lod,
          style,
        );
        baffleParts.push(lowerWoofer.cone);
        accentParts.push(lowerWoofer.trim);
      }

      const effectiveWaveguide =
        params.waveguideStyle !== 'flush'
          ? params.waveguideStyle
          : isStudio
            ? 'elliptical-waveguide'
            : 'flush';
      const wgMesh = buildTweeterWaveguideMesh(
        0,
        tweeterY,
        driverZ,
        tweeterR,
        effectiveWaveguide,
        lod,
        style,
      );
      if (wgMesh) {
        accentParts.push(wgMesh);
      }
    } else {
      // 3-way: Woofer + Midrange + Tweeter
      const wooferR = Math.min(baffleW * 0.36, cabH * 0.18);
      const midR = wooferR * 0.62;
      const tweeterR = Math.max(0.015, wooferR * 0.38);

      const wooferY = cabBotY + cabH * 0.3;
      const midX = isVintage ? -baffleW * 0.2 : 0;
      const midY = cabBotY + cabH * 0.64;
      const tweetX = isVintage ? baffleW * 0.22 : 0;
      const tweetY = isVintage ? cabBotY + cabH * 0.72 : cabTopY - cabH * 0.14;

      const woofer = buildDriverTransducer(0, wooferY, driverZ, wooferR, false, lod, style);
      const mid = buildDriverTransducer(midX, midY, driverZ, midR, false, lod, style);
      const tweeter = buildDriverTransducer(tweetX, tweetY, driverZ, tweeterR, true, lod, style);
      baffleParts.push(woofer.cone, mid.cone, tweeter.cone);
      accentParts.push(woofer.trim, mid.trim, tweeter.trim);

      const wg3Mesh = buildTweeterWaveguideMesh(
        tweetX,
        tweetY,
        driverZ,
        tweeterR,
        params.waveguideStyle,
        lod,
        style,
      );
      if (wg3Mesh) {
        accentParts.push(wg3Mesh);
      }

      if (isVintage && lod < 2) {
        // Twin vintage L-pad attenuator dials on front face
        for (const dy of [0, -0.036] as const) {
          accentParts.push(
            lod === 0 && !isPs1
              ? translateMesh(
                  buildTurnedKnobMesh({
                    radiusMeters: 0.01,
                    lengthMeters: 0.011,
                    axis: 'z',
                    fluted: true,
                    lod: 2,
                    style,
                  }),
                  baffleW * 0.24,
                  cabBotY + cabH * 0.52 + dy,
                  driverZ,
                )
              : translateMesh(
                  rotateMeshEulerXYZ(
                    buildRevolutionSurfaceMesh({
                      profile: [
                        { y: 0, radius: 0.01 },
                        { y: 0.01, radius: 0.008 },
                      ],
                      radialSegments: 8,
                      capBottom: true,
                      capTop: true,
                    }),
                    Math.PI * 0.5,
                    0,
                    0,
                  ),
                  baffleW * 0.24,
                  cabBotY + cabH * 0.52 + dy,
                  driverZ,
                ),
          );
        }
      }
    }

    // 4. Optional Front Acoustic Grille (Cloth Frame or Metal Mesh)
    if (params.grilleStyle !== 'open') {
      const grilleW = baffleW * 0.94;
      const grilleH = baffleH * 0.94;
      const grilleZ = hd + 0.011;
      if (params.grilleStyle === 'cloth-frame') {
        baffleParts.push(
          buildBoxPanel(grilleW, grilleH, 0.005, 0, cabCenterY, grilleZ, 0, 2, 'retro-ps1'),
        );
      } else if (params.grilleStyle === 'metal-mesh') {
        if (lod === 2) {
          baffleParts.push(
            buildBoxPanel(grilleW, grilleH, 0.004, 0, cabCenterY, grilleZ, 0, 2, 'retro-ps1'),
          );
        } else {
          // Framed perimeter + perforated acoustic louvers
          const frameBar = 0.007;
          accentParts.push(
            buildBoxPanel(grilleW, frameBar, 0.006, 0, cabCenterY + grilleH * 0.5 - frameBar * 0.5, grilleZ, 0, 2, 'retro-ps1'),
            buildBoxPanel(grilleW, frameBar, 0.006, 0, cabCenterY - grilleH * 0.5 + frameBar * 0.5, grilleZ, 0, 2, 'retro-ps1'),
            buildBoxPanel(frameBar, grilleH, 0.006, -grilleW * 0.5 + frameBar * 0.5, cabCenterY, grilleZ, 0, 2, 'retro-ps1'),
            buildBoxPanel(frameBar, grilleH, 0.006, grilleW * 0.5 - frameBar * 0.5, cabCenterY, grilleZ, 0, 2, 'retro-ps1'),
          );
          const slatCount = lod === 0 ? 10 : 5;
          for (let s = 0; s < slatCount; s += 1) {
            const sy = cabCenterY - grilleH * 0.42 + (s / Math.max(1, slatCount - 1)) * grilleH * 0.84;
            baffleParts.push(
              buildBoxPanel(grilleW - frameBar * 2, 0.003, 0.003, 0, sy, grilleZ, 0, 2, 'retro-ps1'),
            );
          }
        }
      }
    }

    // 4b. Subtle corner magnetic grille dowel sockets when grille is removed (LOD0)
    if (params.grilleStyle === 'open' && lod === 0) {
      const gx = baffleW * 0.43;
      const gy = baffleH * 0.43;
      for (const sx of [-1, 1] as const) {
        for (const sy of [-1, 1] as const) {
          accentParts.push(
            buildBoxPanel(0.005, 0.005, 0.002, sx * gx, cabCenterY + sy * gy, driverZ + 0.0004, 0, 2, 'retro-ps1'),
          );
        }
      }
    }

    // 5. Bass-Reflex Port (flared front slot on studio-monitor, revolved bell-mouth rear tube otherwise)
    if (params.hasBassPort && lod < 2) {
      if (isStudio) {
        accentParts.push(
          buildBoxPanel(baffleW * 0.64, 0.014, 0.006, 0, cabBotY + 0.022, hd + 0.001, 0, 2, 'retro-ps1'),
        );
        if (lod === 0) {
          // Central vertical port throat airflow vane divider
          cabinetParts.push(
            buildBoxPanel(0.005, 0.014, 0.007, 0, cabBotY + 0.022, hd + 0.0015, 0, 2, 'retro-ps1'),
          );
        }
      } else {
        const portR = Math.min(0.028, width * 0.14);
        accentParts.push(
          translateMesh(
            rotateMeshEulerXYZ(
              buildRevolutionSurfaceMesh({
                profile: [
                  { y: 0, radius: portR * 0.72 },
                  { y: 0.006, radius: portR * 0.85 },
                  { y: 0.009, radius: portR * 1.18 },
                  { y: 0.011, radius: portR * 1.24 },
                ],
                radialSegments: lod === 0 ? 12 : 8,
                capBottom: true,
                capTop: false,
              }),
              -Math.PI * 0.5,
              0,
              0,
            ),
            0,
            cabTopY - cabH * 0.24,
            -hd + 0.004,
          ),
        );
      }
    }

    // 6. Active Power LED, Amplifier Heatsinks & Rear Bi-Wire Terminal Plate
    if (params.isPoweredLit && lod < 2) {
      ledParts.push(
        buildBoxPanel(0.012, 0.004, 0.003, isStudio ? 0 : hw - 0.028, cabBotY + 0.012, hd + 0.004, 0, 2, 'retro-ps1'),
      );
    }

    if (lod < 2) {
      const plateW = Math.min(0.11, width * 0.56);
      const plateH = Math.min(0.1, cabH * 0.34);
      const plateCenterY = cabBotY + plateH * 0.5 + 0.03;
      accentParts.push(
        buildBoxPanel(plateW, plateH, 0.004, 0, plateCenterY, -hd - 0.002, 0, 2, 'retro-ps1'),
      );
      if (isStudio || params.isPoweredLit) {
        // Active amplifier heatsink vertical fins + XLR/IEC AC socket
        if (lod === 0) {
          const finCount = 5;
          for (let f = 0; f < finCount; f += 1) {
            const fx = ((f / (finCount - 1)) - 0.5) * plateW * 0.76;
            accentParts.push(
              buildBoxPanel(0.003, plateH * 0.48, 0.009, fx, plateCenterY + plateH * 0.16, -hd - 0.005, 0, 2, 'retro-ps1'),
            );
          }
        }
        accentParts.push(
          buildBoxPanel(0.022, 0.014, 0.006, 0, plateCenterY - plateH * 0.26, -hd - 0.006, 0, 2, 'retro-ps1'),
        );
      } else {
        // Passive audiophile bi-wire 4-post terminal array + brass bridge bars
        for (const sx of [-1, 1] as const) {
          for (const sy of [-1, 1] as const) {
            accentParts.push(
              lod === 0 && !isPs1
                ? translateMesh(
                    buildTurnedKnobMesh({
                      radiusMeters: 0.0046,
                      lengthMeters: 0.011,
                      axis: '-z',
                      fluted: true,
                      lod: 2,
                      style,
                    }),
                    sx * plateW * 0.22,
                    plateCenterY + sy * plateH * 0.18,
                    -hd - 0.003,
                  )
                : buildBoxPanel(0.008, 0.008, 0.01, sx * plateW * 0.22, plateCenterY + sy * plateH * 0.18, -hd - 0.007, 0, 2, 'retro-ps1'),
            );
          }
          if (lod === 0) {
            accentParts.push(
              buildBoxPanel(0.0035, plateH * 0.38, 0.004, sx * plateW * 0.22, plateCenterY, -hd - 0.006, 0, 2, 'retro-ps1'),
            );
          }
        }
      }
    }
  }

  // 7. V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2 && !isPortable) {
    const trimW = Math.max(0.006, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.008));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: width + 0.005,
          spanMeters: cabH + 0.005,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.008,
          cornerRadiusMeters: 0.012,
          orientation: 'xy',
          lod,
          style,
        }),
        0,
        cabCenterY,
        hd - 0.002,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.01,
      slotWidthMeters: 0.0035,
      slotDepthMeters: 0.003,
      spacingMeters: 0.005,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const sy = cabBotY + 0.022;
    const sz = hd + (isPortable ? 0.003 : 0.004);
    builder.addPart({
      partId: 'atompunk-speaker-pocket',
      parentId: 'speaker-cabinet',
      label: 'Atompunk Acoustic Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, sy, sz),
    });
    builder.addPart({
      partId: 'atompunk-speaker-lenses',
      parentId: 'speaker-cabinet',
      label: 'Atompunk Acoustic Amber Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, sy, sz),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, 0, sy, sz));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0 && !isPortable) {
      accentParts.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: width,
          heightMeters: cabH,
          depthMeters: depth,
          yBottomMeters: cabBotY,
          bracketLengthMeters: Math.min(0.036, cabH * 0.16),
          thicknessMeters: 0.0035,
          includeBottom: true,
          includeTop: true,
        }),
      );
    }

    const edison = buildEdisonFilamentTubeMesh({
      radiusMeters: 0.012,
      heightMeters: 0.048,
      lod: 1,
      style,
    });
    const tubeX = -hw * 0.45;
    const tubeY = cabTopY;
    const tubeZ = -hd * 0.25;
    accentParts.push(translateMesh(edison.hardwareMesh, tubeX, tubeY, tubeZ));
    builder.addPart({
      partId: 'steampunk-speaker-edison-glow',
      parentId: 'speaker-cabinet',
      label: 'Steampunk Amplifier Valve Glow',
      materialSlot: 'led',
      material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(edison.glowMesh, tubeX, tubeY, tubeZ),
    });

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.02, Math.min(0.048, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.028)));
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
      accentParts.push(translateMesh(gear, hw + 0.005, cabCenterY, 0));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(
        0.012,
        Math.min(isPortable ? 0.015 : 0.016, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018), width * 0.075),
      );
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.007,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = isPortable ? 0 : -hw + 0.056;
      const gy = isPortable ? cabBotY + cabH * 0.34 : cabTopY - 0.056;
      const gz = hd + (isPortable ? 0.004 : 0.005);
      accentParts.push(translateMesh(gauge.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-speaker-gauge-dial',
        parentId: 'speaker-cabinet',
        label: 'Victorian Sound Pressure Gauge',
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
            [pipeX + 0.01, cabBotY + 0.04, 0],
            [pipeX - 0.014, cabBotY + 0.04, 0],
            [pipeX - 0.014, cabTopY - 0.04, 0],
            [pipeX + 0.01, cabTopY - 0.04, 0],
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
    partId: 'speaker-cabinet',
    parentId: null,
    label: 'Acoustic Speaker Cabinet',
    materialSlot: 'cabinet',
    material: materials.cabinet,
    mesh: mergeMeshes(cabinetParts),
  });

  if (baffleParts.length > 0) {
    builder.addPart({
      partId: 'speaker-drivers-and-grille',
      parentId: 'speaker-cabinet',
      label: 'Acoustic Cones & Grille',
      materialSlot: 'baffle',
      material: materials.baffle,
      mesh: mergeMeshes(baffleParts),
    });
  }

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'speaker-hardware-and-stand',
      parentId: 'speaker-cabinet',
      label: 'Trim Rings, Isolation Stand & Terminals',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'speaker-status-led',
      parentId: 'speaker-cabinet',
      label: 'Active Power LED',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'speaker-cabinet',
    socketType: 'surface',
    position: [0, cabBotY + 0.03, hd],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'speaker-cabinet',
    socketType: 'socket',
    position: [hw, cabCenterY, 0],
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

  if (!isPortable) {
    builder.addSupportSurface({
      id: 'top-cabinet',
      polygon: [
        [-hw * 0.9, cabTopY, -hd * 0.9],
        [hw * 0.9, cabTopY, -hd * 0.9],
        [hw * 0.9, cabTopY, hd * 0.9],
        [-hw * 0.9, cabTopY, hd * 0.9],
      ],
      normal: [0, 1, 0],
      elevationMeters: cabTopY,
    });
  }

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['desk', 'floor', 'shelf', 'studio'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
