import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { createComponentRng } from '../../../core/random/prng';
import {
  getMaterialPresetDescriptor,
  type ArtisticStyleId,
  type AssetLod,
  type AssetRecipe,
  type AssetResult,
  type Diagnostic,
  type MaterialPresetId,
  type MeshData,
  type PartMaterialSpec,
  type VectorTuple,
} from '../../../model/assets/contract';
import type { DesignStyleId } from '../../../model/design-styles/contract';
import {
  STREET_LIGHT_DEFAULT_PARAMETERS,
  STREET_LIGHT_GENERATOR_ID,
  STREET_LIGHT_GENERATOR_VERSION,
  type StreetLightParameters,
} from '../../../model/families/street/street-light';
import {
  buildAnalogDialComponent,
  buildLightStripComponent,
  buildPedestalSupportComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildDomedButtonMesh } from '../../shared/detail-primitives';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import {
  buildCoopedStavesMesh,
  buildRevolutionSurfaceMesh,
  buildTubularRingMesh,
  type RadialProfilePoint,
} from '../../shared/revolution';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildSweepTubeMesh } from '../../shared/sweep';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function buildBox(
  w: number,
  h: number,
  d: number,
  cx: number,
  yBottom: number,
  cz: number,
  bevel: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const effectiveStyle: ArtisticStyleId = lod === 2 ? 'realistic-pbr' : style;
  const raw = buildExtrudedPanelMesh({
    widthMeters: Math.max(0.002, w),
    depthMeters: Math.max(0.002, d),
    thicknessMeters: Math.max(0.002, h),
    shape: 'rectangle',
    bevelMeters: lod === 2 ? 0 : Math.min(bevel, Math.min(w, h, d) * 0.2),
    lod,
    style: effectiveStyle,
    yBottomMeters: 0,
  });
  return translateMesh(raw, cx, yBottom, cz);
}

function buildMaterialSpec(
  preset: MaterialPresetId,
  baseColor: string,
  roughness: number,
  metalness: number,
  p: StreetLightParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
  extra?: Partial<Pick<PartMaterialSpec, 'emissiveIntensity' | 'opacity'>>,
): PartMaterialSpec {
  const desc = getMaterialPresetDescriptor(preset);
  const isMetal = desc.category === 'metal' || preset === 'fantasy-ornate';
  return {
    preset,
    baseColor,
    roughness: clamp(roughness, 0.08, 0.96),
    metalness: isMetal ? clamp(metalness, 0, 1) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: preset === 'metal-oxidized' ? clamp(p.wearRatio * 0.65, 0, 0.75) : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection,
    tintSeed,
    ...extra,
  };
}

function buildHeadGeometry(
  p: StreetLightParameters,
  lod: AssetLod,
  style: ArtisticStyleId,
  designStyle: DesignStyleId,
  radialSegs: number,
  headTrimEnabled: boolean,
  headTrimWidth: number,
): {
  readonly headMesh: MeshData;
  readonly diffuserMesh: MeshData;
  readonly emissiveMesh: MeshData;
  readonly heightAboveSocket: number;
} {
  const hw = p.headWidthMeters;
  const bevel = lod === 0 ? 0.006 : lod === 1 ? 0.003 : 0;
  const isRetro = designStyle === 'atompunk';

  if (p.headStyle === 'led') {
    if (isRetro) {
      // Space-Age UFO Flying Saucer Luminaire pointed forward along +X
      const saucerR = hw * 0.72;
      const saucerH = Math.max(0.085, hw * 0.44);
      const cx = hw * 0.48;
      const headMesh = mergeMeshes([
        // Rear arm collar sleeve
        buildBox(hw * 0.56, saucerH * 0.42, hw * 0.36, cx - saucerR * 0.75, 0, 0, bevel, lod, style),
        // Turned UFO upper canopy dome
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: saucerR },
              { y: saucerH * 0.16, radius: saucerR * 1.03 },
              { y: saucerH * 0.32, radius: saucerR * 0.88 },
              { y: saucerH * 0.58, radius: saucerR * 0.56 },
              { y: saucerH * 0.84, radius: saucerR * 0.36 },
              { y: saucerH, radius: 0.008 },
            ],
            radialSegments: radialSegs,
            capBottom: true,
            capTop: true,
          }),
          cx,
          0,
          0,
        ),
        ...(lod < 2 && headTrimEnabled
          ? [
              translateMesh(
                buildTubularRingMesh({
                  yCenterMeters: saucerH * 0.14,
                  majorRadiusMeters: saucerR * 1.04,
                  tubeRadiusMeters: Math.max(0.006, headTrimWidth * 0.85),
                  radialSegments: radialSegs,
                  tubeSegments: lod === 0 ? 8 : 6,
                }),
                cx,
                0,
                0,
              ),
            ]
          : []),
      ]);
      const diffuserMesh = translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -saucerH * 0.24, radius: saucerR * 0.22 },
            { y: -saucerH * 0.14, radius: saucerR * 0.64 },
            { y: 0.002, radius: saucerR * 0.84 },
          ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
        cx,
        0,
        0,
      );
      const emissiveMesh = translateMesh(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: -saucerH * 0.26, radius: saucerR * 0.18 },
            { y: -saucerH * 0.12, radius: saucerR * 0.46 },
            { y: 0, radius: saucerR * 0.56 },
          ],
          radialSegments: Math.max(8, Math.floor(radialSegs * 0.7)),
          capBottom: true,
          capTop: true,
        }),
        cx,
        0,
        0,
      );
      return {
        headMesh,
        diffuserMesh,
        emissiveMesh,
        heightAboveSocket: saucerH,
      };
    }

    // Sculpted cobra-head die-cast aluminum luminaire pointing along +X
    const len = hw * 2.05;
    const h = Math.max(0.068, hw * 0.34);
    const neckCollar = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -len * 0.46, radius: Math.max(0.022, hw * 0.13) },
          { y: -len * 0.24, radius: Math.max(0.026, hw * 0.16) },
          { y: -len * 0.14, radius: Math.max(0.034, hw * 0.2) },
        ],
        radialSegments: Math.max(8, Math.floor(radialSegs * 0.65)),
        capBottom: true,
        capTop: true,
      }),
      0,
      0,
      -Math.PI * 0.5,
    );
    const housingParts: MeshData[] = [
      translateMesh(neckCollar, 0, h * 0.36, 0),
      // Rear tapered ballast transition hump
      buildBox(len * 0.3, h * 0.62, hw * 0.64, -len * 0.12, h * 0.04, 0, bevel, lod, style),
      // Main aerodynamic cobra canopy shell + forward brow overhang
      buildBox(len * 0.64, h * 0.78, hw, len * 0.16, 0, 0, bevel * 1.4, lod, style),
      buildBox(len * 0.48, h * 0.42, hw * 0.84, len * 0.16, h * 0.7, 0, bevel, lod, style),
      // Forward rounded nose bumper
      buildBox(len * 0.14, h * 0.52, hw * 0.76, len * 0.46, h * 0.08, 0, bevel * 1.2, lod, style),
    ];

    // Dorsal longitudinal aluminum cooling heat-sink fins (LOD0–1)
    if (lod <= 1) {
      const finCount = lod === 0 ? 5 : 3;
      const finSpacing = (hw * 0.7) / Math.max(1, finCount - 1);
      for (let f = 0; f < finCount; f += 1) {
        const fz = -hw * 0.35 + f * finSpacing;
        housingParts.push(
          buildBox(len * 0.42, h * 0.26, 0.008, len * 0.14, h * 1.06, fz, 0, lod, style),
        );
      }
    }

    // Downward glowing prismatic LED lens panel & SMD array plate
    const diffuserMesh = buildBox(
      len * 0.54,
      0.015,
      hw * 0.78,
      len * 0.17,
      -0.014,
      0,
      0.003,
      lod,
      style,
    );
    const emissiveMesh = buildBox(
      len * 0.46,
      0.01,
      hw * 0.68,
      len * 0.17,
      -0.016,
      0,
      0,
      lod,
      style,
    );

    return {
      headMesh: mergeMeshes(housingParts),
      diffuserMesh,
      emissiveMesh,
      heightAboveSocket: h * 1.32,
    };
  }

  if (p.headStyle === 'acorn') {
    // Classic municipal architectural ribbed acorn post-top / teardrop luminaire
    const maxR = hw * 0.48;
    const baseH = hw * 0.32;
    const glassH = hw * 1.28;
    const capH = hw * 0.32;
    const fitterMesh = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: Math.max(0.028, maxR * 0.34) },
        { y: baseH * 0.42, radius: maxR * 0.48 },
        { y: baseH * 0.8, radius: maxR * 0.78 },
        { y: baseH, radius: maxR * 0.74 },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    const waistCollar = buildTubularRingMesh({
      yCenterMeters: baseH,
      majorRadiusMeters: maxR * 0.78,
      tubeRadiusMeters: Math.max(0.008, hw * 0.032),
      radialSegments: radialSegs,
      tubeSegments: lod === 2 ? 4 : 6,
    });
    const capApexY = baseH + glassH;
    const crownCap = buildRevolutionSurfaceMesh({
      profile: [
        { y: capApexY - capH * 0.18, radius: maxR * 0.44 },
        { y: capApexY, radius: maxR * 0.5 },
        { y: capApexY + capH * 0.32, radius: maxR * 0.24 },
        { y: capApexY + capH * 0.68, radius: maxR * 0.14 },
        { y: capApexY + capH, radius: 0.004 },
      ],
      radialSegments: Math.max(10, Math.floor(radialSegs * 0.75)),
      capBottom: true,
      capTop: true,
    });

    const headParts: MeshData[] = [fitterMesh, waistCollar, crownCap];
    if (lod === 0) {
      // Four slender decorative bronze meridian straps framing the acorn bowl
      for (let s = 0; s < 4; s += 1) {
        const theta = (s / 4) * Math.PI * 2;
        headParts.push(
          buildStrutMesh({
            start: [maxR * 0.74 * Math.cos(theta), baseH, -maxR * 0.74 * Math.sin(theta)],
            end: [maxR * 0.96 * Math.cos(theta), baseH + glassH * 0.46, -maxR * 0.96 * Math.sin(theta)],
            widthMeters: Math.max(0.008, hw * 0.032),
            isRound: true,
            lod,
            style,
          }),
          buildStrutMesh({
            start: [maxR * 0.96 * Math.cos(theta), baseH + glassH * 0.46, -maxR * 0.96 * Math.sin(theta)],
            end: [maxR * 0.42 * Math.cos(theta), capApexY - capH * 0.12, -maxR * 0.42 * Math.sin(theta)],
            widthMeters: Math.max(0.008, hw * 0.032),
            isRound: true,
            lod,
            style,
          }),
        );
      }
    }

    const acornProfile: RadialProfilePoint[] = [
      { y: baseH, radius: maxR * 0.7 },
      { y: baseH + glassH * 0.18, radius: maxR * 0.96 },
      { y: baseH + glassH * 0.44, radius: maxR },
      { y: baseH + glassH * 0.72, radius: maxR * 0.78 },
      { y: capApexY - capH * 0.14, radius: maxR * 0.42 },
    ];
    const diffuserMesh =
      lod < 2
        ? buildCoopedStavesMesh({
            profile: acornProfile,
            staveCount: lod === 0 ? 14 : 8,
            grooveDepthMeters: Math.max(0.004, maxR * 0.05),
            grooveWidthRatio: 0.16,
            radiusJitterPerStave: [],
          })
        : buildRevolutionSurfaceMesh({
            profile: acornProfile,
            radialSegments: radialSegs,
            capBottom: true,
            capTop: true,
          });

    const bulbR = maxR * 0.38;
    const bulbY = baseH + glassH * 0.45;
    const bulbProfile: RadialProfilePoint[] = [];
    for (let i = 0; i <= 5; i += 1) {
      const phi = -Math.PI * 0.42 + (i / 5) * Math.PI * 0.84;
      bulbProfile.push({
        y: bulbY + Math.sin(phi) * bulbR * 1.4,
        radius: Math.max(0.004, Math.cos(phi) * bulbR),
      });
    }
    const emissiveMesh = buildRevolutionSurfaceMesh({
      profile: bulbProfile,
      radialSegments: lod === 2 ? 6 : 10,
      capBottom: true,
      capTop: true,
    });

    return {
      headMesh: mergeMeshes(headParts),
      diffuserMesh,
      emissiveMesh,
      heightAboveSocket: capApexY + capH,
    };
  }

  if (p.headStyle === 'globe') {
    // Architectural opal globe luminaire seated on a flared metallic fitter collar
    const r = hw * 0.5;
    const collarH = Math.max(0.05, r * 0.45);
    const sphereCenterY = collarH + r * 0.88;
    const collarMesh = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: Math.max(0.025, r * 0.34) },
        { y: collarH * 0.5, radius: Math.max(0.032, r * 0.44) },
        { y: collarH, radius: Math.max(0.04, r * 0.58) },
        { y: collarH + 0.012, radius: Math.max(0.038, r * 0.54) },
      ],
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });
    const headParts: MeshData[] = [collarMesh];
    if (isRetro && headTrimEnabled && lod < 2) {
      // Tilted Saturn planetary orbital ring around the Space-Age globe
      const saturnRing = rotateMeshEulerXYZ(
        buildTubularRingMesh({
          yCenterMeters: 0,
          majorRadiusMeters: r * 1.38,
          tubeRadiusMeters: Math.max(0.006, headTrimWidth * 0.9),
          radialSegments: radialSegs,
          tubeSegments: lod === 0 ? 8 : 6,
        }),
        0.34,
        0,
        0.22,
      );
      headParts.push(translateMesh(saturnRing, 0, sphereCenterY, 0));
    } else if (designStyle === 'steampunk' && lod < 2) {
      // Protective Victorian brass cage meridian hoops + equatorial ring around the Edison globe
      const cageR = r * 1.07;
      const cageTube = Math.max(0.006, r * 0.055);
      const cageSegs = Math.max(10, Math.round(radialSegs * 0.75));
      headParts.push(
        buildTubularRingMesh({
          yCenterMeters: sphereCenterY,
          majorRadiusMeters: cageR,
          tubeRadiusMeters: cageTube,
          radialSegments: cageSegs,
          tubeSegments: 6,
        }),
        translateMesh(
          rotateMeshEulerXYZ(
            buildTubularRingMesh({
              yCenterMeters: 0,
              majorRadiusMeters: cageR,
              tubeRadiusMeters: cageTube,
              radialSegments: cageSegs,
              tubeSegments: 6,
            }),
            Math.PI * 0.5,
            0,
            0,
          ),
          0,
          sphereCenterY,
          0,
        ),
        translateMesh(
          rotateMeshEulerXYZ(
            buildTubularRingMesh({
              yCenterMeters: 0,
              majorRadiusMeters: cageR,
              tubeRadiusMeters: cageTube,
              radialSegments: cageSegs,
              tubeSegments: 6,
            }),
            Math.PI * 0.5,
            Math.PI * 0.5,
            0,
          ),
          0,
          sphereCenterY,
          0,
        ),
      );
    }
    const headMesh = mergeMeshes(headParts);

    const rings = lod === 2 ? 4 : lod === 1 ? 10 : 14;
    const globeProfile: RadialProfilePoint[] = [];
    for (let i = 0; i <= rings; i += 1) {
      const t = i / rings;
      const phi = -Math.PI * 0.44 + t * Math.PI * 0.88;
      globeProfile.push({
        y: sphereCenterY + Math.sin(phi) * r,
        radius: Math.max(0.005, Math.cos(phi) * r),
      });
    }
    const diffuserMesh = buildRevolutionSurfaceMesh({
      profile: globeProfile,
      radialSegments: radialSegs,
      capBottom: true,
      capTop: true,
    });

    const coreR = r * 0.48;
    const coreRings = lod === 2 ? 4 : 6;
    const coreProfile: RadialProfilePoint[] = [];
    for (let i = 0; i <= coreRings; i += 1) {
      const phi = -Math.PI * 0.42 + (i / coreRings) * Math.PI * 0.84;
      coreProfile.push({
        y: sphereCenterY + Math.sin(phi) * coreR,
        radius: Math.max(0.004, Math.cos(phi) * coreR),
      });
    }
    const emissiveMesh = buildRevolutionSurfaceMesh({
      profile: coreProfile,
      radialSegments: lod === 2 ? 6 : Math.max(8, Math.floor(radialSegs * 0.7)),
      capBottom: true,
      capTop: true,
    });

    return {
      headMesh,
      diffuserMesh,
      emissiveMesh,
      heightAboveSocket: sphereCenterY + r,
    };
  }

  // Classic hexagonal heritage street lantern
  const sides = 6;
  const rBottom = hw * 0.36;
  const rTop = hw * 0.5;
  const glassH = hw * 1.1;
  const baseH = hw * 0.24;
  const capH = hw * 0.52;
  const spireH = hw * 0.22;

  const headParts: MeshData[] = [
    // Lower pedestal fitter cup
    buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: rBottom * 0.45 },
        { y: baseH * 0.5, radius: rBottom * 0.72 },
        { y: baseH, radius: rBottom * 1.05 },
      ],
      radialSegments: sides,
      capBottom: true,
      capTop: true,
    }),
    // Stepped overhanging hexagonal roof cap + finial spire
    buildRevolutionSurfaceMesh({
      profile: [
        { y: baseH + glassH, radius: rTop * 1.18 },
        { y: baseH + glassH + capH * 0.25, radius: rTop * 1.05 },
        { y: baseH + glassH + capH * 0.75, radius: rTop * 0.32 },
        { y: baseH + glassH + capH, radius: rTop * 0.18 },
        { y: baseH + glassH + capH + spireH, radius: 0.005 },
      ],
      radialSegments: sides,
      capBottom: true,
      capTop: true,
    }),
  ];

  // Hexagonal corner cage mullions connecting base cup to roof cap
  const mullionR = Math.max(0.006, hw * 0.032);
  for (let s = 0; s < sides; s += 1) {
    const theta = (s / sides) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    headParts.push(
      buildStrutMesh({
        start: [rBottom * cosT, baseH, -rBottom * sinT],
        end: [rTop * cosT, baseH + glassH, -rTop * sinT],
        widthMeters: mullionR * 2,
        isRound: true,
        lod,
        style,
      }),
    );
  }

  // Glass lantern panes (hexagonal tapered frustum inset slightly inside cage mullions)
  const diffuserMesh = buildRevolutionSurfaceMesh({
    profile: [
      { y: baseH + 0.006, radius: rBottom * 0.9 },
      { y: baseH + glassH - 0.006, radius: rTop * 0.9 },
    ],
    radialSegments: sides,
    capBottom: false,
    capTop: false,
  });

  // Glowing inner incandescent bulb core
  const bulbCenterY = baseH + glassH * 0.48;
  const bulbR = hw * 0.16;
  const bulbProfile: RadialProfilePoint[] = [];
  for (let i = 0; i <= 6; i += 1) {
    const phi = -Math.PI * 0.44 + (i / 6) * Math.PI * 0.88;
    bulbProfile.push({
      y: bulbCenterY + Math.sin(phi) * bulbR * 1.35,
      radius: Math.max(0.004, Math.cos(phi) * bulbR),
    });
  }
  const emissiveMesh = buildRevolutionSurfaceMesh({
    profile: bulbProfile,
    radialSegments: Math.max(8, Math.floor(radialSegs * 0.6)),
    capBottom: true,
    capTop: true,
  });

  return {
    headMesh: mergeMeshes(headParts),
    diffuserMesh,
    emissiveMesh,
    heightAboveSocket: baseH + glassH + capH + spireH,
  };
}

export function generateStreetLightAsset(
  recipe: AssetRecipe<StreetLightParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<StreetLightParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const builder = createAssemblyBuilder();

  const rng = createComponentRng(
    recipe.seed,
    STREET_LIGHT_GENERATOR_ID,
    STREET_LIGHT_GENERATOR_VERSION,
    'light.main',
  );
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const basePoleMat = buildMaterialSpec(
    p.poleMaterial,
    p.poleColor,
    p.poleRoughness,
    p.poleMetalness,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const poleMat = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', basePoleMat, {
      defaultBaseColor: STREET_LIGHT_DEFAULT_PARAMETERS.poleColor,
      defaultWear: STREET_LIGHT_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: STREET_LIGHT_DEFAULT_PARAMETERS.poleRoughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'pole'),
    }),
    {
      defaultBaseColor: STREET_LIGHT_DEFAULT_PARAMETERS.poleColor,
      defaultWear: STREET_LIGHT_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: STREET_LIGHT_DEFAULT_PARAMETERS.poleRoughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'pole') : undefined,
    },
  );
  const baseMat = isRetro
    ? harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', basePoleMat, {
        defaultBaseColor: STREET_LIGHT_DEFAULT_PARAMETERS.poleColor,
        defaultWear: STREET_LIGHT_DEFAULT_PARAMETERS.wearRatio,
        condition,
        slotOverride: resolveDesignSlotOverride(recipe, 'base'),
      })
    : isSteampunk
      ? harmonizeSteampunkMaterial(designStyle, 'aged-brass', basePoleMat, {
          defaultBaseColor: STREET_LIGHT_DEFAULT_PARAMETERS.poleColor,
          defaultWear: STREET_LIGHT_DEFAULT_PARAMETERS.wearRatio,
          condition,
          slotOverride: resolveDesignSlotOverride(recipe, 'base'),
        })
      : poleMat;
  const baseHeadMat = buildMaterialSpec(
    p.headMaterial,
    p.headColor,
    Math.max(0.18, p.poleRoughness - 0.04),
    Math.max(0.55, p.poleMetalness),
    p,
    'horizontal',
    rng.nextInt(1, 9999),
  );
  const headMat = harmonizeSteampunkMaterial(
    designStyle,
    'burnished-copper',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', baseHeadMat, {
      defaultBaseColor: STREET_LIGHT_DEFAULT_PARAMETERS.headColor,
      defaultWear: STREET_LIGHT_DEFAULT_PARAMETERS.wearRatio,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'head'),
    }),
    {
      defaultBaseColor: STREET_LIGHT_DEFAULT_PARAMETERS.headColor,
      defaultWear: STREET_LIGHT_DEFAULT_PARAMETERS.wearRatio,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'head') : undefined,
    },
  );
  const armMat = isSteampunk ? headMat : poleMat;
  const glowNorm = clamp(p.emissionStrength / 2.2, 0, 1.8);
  const isGlazedClear = p.headStyle === 'lantern' || p.headStyle === 'acorn';
  const baseDiffuserMat = buildMaterialSpec(
    isGlazedClear ? 'glass-clear' : 'plastic-molded',
    p.diffuserColor,
    p.headStyle === 'lantern' ? 0.1 : p.headStyle === 'acorn' ? 0.18 : 0.24,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
    {
      opacity:
        p.headStyle === 'lantern'
          ? 0.38
          : p.headStyle === 'acorn'
            ? 0.62
            : p.headStyle === 'globe'
              ? 0.88
              : 0.94,
      emissiveIntensity:
        p.headStyle === 'lantern'
          ? glowNorm * 0.25
          : p.headStyle === 'acorn'
            ? glowNorm * 0.45
            : glowNorm * 0.75,
    },
  );
  const diffuserMat = isRetro
    ? {
        ...baseDiffuserMat,
        preset: isGlazedClear ? ('glass-clear' as const) : ('plastic-molded' as const),
        baseColor:
          p.diffuserColor.toLowerCase() !== STREET_LIGHT_DEFAULT_PARAMETERS.diffuserColor.toLowerCase()
            ? p.diffuserColor
            : '#ffd48a',
        roughness: 0.16,
        wear: 0,
        finish: 'gloss' as const,
        opacity: p.headStyle === 'lantern' ? 0.56 : p.headStyle === 'acorn' ? 0.72 : 0.92,
        emissiveIntensity: Math.max(0.65, glowNorm * 0.85),
      }
    : isSteampunk
      ? {
          ...baseDiffuserMat,
          preset: isGlazedClear ? ('glass-clear' as const) : ('plastic-molded' as const),
          baseColor:
            p.diffuserColor.toLowerCase() !== STREET_LIGHT_DEFAULT_PARAMETERS.diffuserColor.toLowerCase()
              ? p.diffuserColor
              : '#ffc86e',
          roughness: 0.14,
          wear: 0.04,
          finish: 'gloss' as const,
          opacity: p.headStyle === 'lantern' ? 0.52 : p.headStyle === 'acorn' ? 0.7 : 0.9,
          emissiveIntensity: Math.max(0.7, glowNorm * 0.85),
        }
      : baseDiffuserMat;
  const baseEmissiveMat = buildMaterialSpec(
    'display-glass',
    p.diffuserColor,
    0.16,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
    {
      emissiveIntensity: glowNorm,
    },
  );
  const emissiveMat = isRetro
    ? createRetroFuturistMaterial('amber-glow', {
        emissiveIntensity: Math.max(1.25, glowNorm),
      })
    : isSteampunk
      ? createSteampunkMaterial('edison-glow', {
          emissiveIntensity: Math.max(1.4, glowNorm),
        })
      : baseEmissiveMat;

  const headTrimEnabled = isComponentInstanceEnabled(recipe, 'head-trim', isRetro);
  const headTrimWidth = readComponentParamNumber(recipe, 'head-trim', 'widthMeters', 0.016);
  const radialSegs = resolveCurveSegments(24, lod, style, 8, designStyle);
  const headGeom = buildHeadGeometry(p, lod, style, designStyle, radialSegs, headTrimEnabled, headTrimWidth);

  const isPostTop = p.armProfile === 'post-top';
  const effectiveArmCount = isPostTop ? 1 : p.armCount;
  const effectiveReach = isPostTop ? 0 : p.armReachMeters;

  // Reserve head envelope so the total asset height respects p.heightMeters accurately
  const armDropRise = isPostTop ? 0.08 : Math.min(0.45, Math.max(0.14, effectiveReach * 0.34));
  const headSocketY = Math.max(0.9, p.heightMeters - headGeom.heightAboveSocket);
  const armAttachY = Math.max(0.65, headSocketY - armDropRise);
  const poleTopY = isPostTop
    ? headSocketY - 0.01
    : p.headStyle === 'led'
      ? armAttachY + 0.12
      : headSocketY + 0.08;

  const baseH = Math.min(0.75, Math.max(0.22, p.heightMeters * 0.14));
  const topPoleR = Math.max(0.018, p.poleRadiusMeters * p.taperRatio);

  // 1. Grounded decorative pedestal base (flanged with anchor bolts, embedded plinth, or Space-Age spun-chrome pedestal)
  const baseParts: MeshData[] = [];
  if (isRetro) {
    baseParts.push(
      buildPedestalSupportComponent({
        bottomRadiusMeters: p.baseRadiusMeters,
        waistRadiusMeters: p.poleRadiusMeters * 1.18,
        topRadiusMeters: p.poleRadiusMeters * 1.12,
        heightMeters: baseH,
        lod,
        style,
      }),
    );
    if (lod === 0) {
      baseParts.push(
        buildTubularRingMesh({
          yCenterMeters: baseH * 0.56,
          majorRadiusMeters: p.poleRadiusMeters * 1.24,
          tubeRadiusMeters: Math.max(0.01, p.poleRadiusMeters * 0.14),
          radialSegments: radialSegs,
          tubeSegments: 6,
        }),
      );
    }
  } else if (p.mountStyle === 'flanged') {
    const plateH = 0.026;
    baseParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: p.baseRadiusMeters },
          { y: plateH, radius: p.baseRadiusMeters },
          { y: plateH + 0.015, radius: p.baseRadiusMeters * 0.78 },
          { y: baseH * 0.58, radius: p.baseRadiusMeters * 0.7 },
          { y: baseH * 0.72, radius: p.baseRadiusMeters * 0.56 },
          { y: baseH, radius: p.poleRadiusMeters * 1.06 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );

    // Anchor hex bolts (at 45°) & welded triangular flange gussets (at 0°/90°) at LOD0–1
    if (lod <= 1) {
      const boltCount = 4;
      const boltOrbit = (p.baseRadiusMeters + p.baseRadiusMeters * 0.78) * 0.48;
      const boltR = Math.max(0.01, p.baseRadiusMeters * 0.075);
      const gussetH = Math.max(0.05, baseH * 0.56);
      const gussetRadialSpan = Math.max(0.025, p.baseRadiusMeters * 0.92 - p.baseRadiusMeters * 0.62);
      const gussetCenterR = p.baseRadiusMeters * 0.62 + gussetRadialSpan * 0.45;
      for (let b = 0; b < boltCount; b += 1) {
        const theta = (b / boltCount) * Math.PI * 2 + Math.PI * 0.25;
        const bx = Math.cos(theta) * boltOrbit;
        const bz = -Math.sin(theta) * boltOrbit;
        baseParts.push(
          buildBox(boltR * 2, 0.018, boltR * 2, bx, plateH, bz, 0.002, lod, style),
        );
        if (lod === 0 && style !== 'retro-ps1') {
          baseParts.push(
            translateMesh(
              buildDomedButtonMesh({
                radiusMeters: boltR * 0.78,
                thicknessMeters: 0.007,
                axis: 'y',
                lod: 2,
                style,
              }),
              bx,
              plateH + 0.0175,
              bz,
            ),
          );
        }

        const gussetAngle = (b / boltCount) * Math.PI * 2;
        const rawGusset = mergeMeshes([
          buildBox(gussetRadialSpan, gussetH * 0.55, 0.012, gussetCenterR, plateH, 0, 0.001, lod, style),
          buildBox(gussetRadialSpan * 0.55, gussetH, 0.012, gussetCenterR - gussetRadialSpan * 0.22, plateH, 0, 0.001, lod, style),
        ]);
        baseParts.push(rotateMeshEulerXYZ(rawGusset, 0, gussetAngle, 0));
      }
    }
  } else {
    // Embedded architectural plinth smoothly rising from Y=0
    baseParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: p.baseRadiusMeters * 0.94 },
          { y: baseH * 0.18, radius: p.baseRadiusMeters * 0.92 },
          { y: baseH * 0.72, radius: p.baseRadiusMeters * 0.68 },
          { y: baseH * 0.85, radius: p.poleRadiusMeters * 1.3 },
          { y: baseH, radius: p.poleRadiusMeters * 1.04 },
        ],
        radialSegments: radialSegs,
        capBottom: true,
        capTop: true,
      }),
    );
    // Recessed utility wiring access hatch cover plate with tamper screws at LOD0
    if (lod === 0 && style !== 'retro-ps1' && baseH >= 0.3) {
      const hatchW = Math.min(0.11, p.baseRadiusMeters * 0.72);
      const hatchH = Math.min(0.24, baseH * 0.36);
      const hatchY = baseH * 0.22;
      const hatchZ = p.baseRadiusMeters * 0.82;
      baseParts.push(
        buildBox(hatchW, hatchH, 0.012, 0, hatchY, hatchZ, 0.002, lod, style),
      );
      const screw = buildDomedButtonMesh({
        radiusMeters: 0.0045,
        thicknessMeters: 0.003,
        axis: 'z',
        lod: 2,
        style,
      });
      baseParts.push(
        translateMesh(screw, 0, hatchY + hatchH * 0.16, hatchZ + 0.0055),
        translateMesh(screw, 0, hatchY + hatchH * 0.84, hatchZ + 0.0055),
      );
    }
  }

  builder.addPart({
    partId: 'base',
    parentId: null,
    label: isRetro
      ? 'Space-Age Chrome Pedestal'
      : p.mountStyle === 'flanged'
        ? 'Gusseted Flange Base'
        : 'Embedded Pedestal Base',
    materialSlot: 'base',
    material: baseMat,
    mesh: mergeMeshes(baseParts),
  });

  // 2. Tapered main pole shaft (circular, octagonal, or fluted) + capital collar + finial cap
  const useFlutedShaft = p.poleProfile === 'fluted' && lod < 2 && armAttachY - baseH > 0.3;
  const shaftSegs = p.poleProfile === 'octagonal' ? 8 : radialSegs;
  const lowerAstragalY = baseH + 0.04;
  const upperAstragalY = armAttachY - 0.06;
  const poleParts: MeshData[] = [];

  if (useFlutedShaft) {
    // Lower pedestal sleeve
    poleParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: baseH - 0.01, radius: p.poleRadiusMeters * 1.04 },
          { y: lowerAstragalY + 0.01, radius: p.poleRadiusMeters },
        ],
        radialSegments: radialSegs,
        capBottom: false,
        capTop: false,
      }),
      // Fluted classical column trunk
      buildCoopedStavesMesh({
        profile: [
          { y: lowerAstragalY, radius: p.poleRadiusMeters },
          { y: (lowerAstragalY + upperAstragalY) * 0.5, radius: (p.poleRadiusMeters + topPoleR) * 0.51 },
          { y: upperAstragalY, radius: topPoleR * 1.04 },
        ],
        staveCount: lod === 0 ? 12 : 8,
        grooveDepthMeters: Math.max(0.003, p.poleRadiusMeters * 0.11),
        grooveWidthRatio: 0.18,
        radiusJitterPerStave: [],
      }),
      // Astragal termination rings
      buildTubularRingMesh({
        yCenterMeters: lowerAstragalY,
        majorRadiusMeters: p.poleRadiusMeters * 1.06,
        tubeRadiusMeters: Math.max(0.006, p.poleRadiusMeters * 0.12),
        radialSegments: Math.max(10, Math.floor(radialSegs * 0.7)),
        tubeSegments: 5,
      }),
      buildTubularRingMesh({
        yCenterMeters: upperAstragalY,
        majorRadiusMeters: topPoleR * 1.1,
        tubeRadiusMeters: Math.max(0.006, topPoleR * 0.14),
        radialSegments: Math.max(10, Math.floor(radialSegs * 0.7)),
        tubeSegments: 5,
      }),
      // Capital collar + finial cap above upper astragal
      buildRevolutionSurfaceMesh({
        profile: [
          { y: upperAstragalY, radius: topPoleR * 1.04 },
          { y: armAttachY, radius: topPoleR * 1.24 },
          { y: armAttachY + 0.04, radius: topPoleR * 1.24 },
          { y: armAttachY + 0.06, radius: topPoleR },
          { y: poleTopY, radius: topPoleR * 0.94 },
          ...(isPostTop ? [] : [{ y: poleTopY + 0.05, radius: 0.006 }]),
        ],
        radialSegments: radialSegs,
        capBottom: false,
        capTop: true,
      }),
    );
  } else {
    poleParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: baseH - 0.01, radius: p.poleRadiusMeters },
          { y: upperAstragalY, radius: topPoleR * 1.04 },
        ],
        radialSegments: shaftSegs,
        capBottom: false,
        capTop: false,
      }),
      buildRevolutionSurfaceMesh({
        profile: [
          { y: upperAstragalY, radius: topPoleR * 1.04 },
          { y: armAttachY, radius: topPoleR * 1.24 },
          { y: armAttachY + 0.04, radius: topPoleR * 1.24 },
          { y: armAttachY + 0.06, radius: topPoleR },
          { y: poleTopY, radius: topPoleR * 0.94 },
          ...(isPostTop ? [] : [{ y: poleTopY + 0.05, radius: 0.006 }]),
        ],
        radialSegments: radialSegs,
        capBottom: false,
        capTop: true,
      }),
    );
  }

  // Mid-lower gasketed maintenance access hatch panel at LOD0 (or non-retro)
  if (!isRetro && lod === 0 && p.heightMeters >= 2.2) {
    const hatchY = baseH + 0.35;
    const hatchH = Math.min(0.28, (armAttachY - baseH) * 0.16);
    const hatchW = p.poleRadiusMeters * 1.12;
    const hatchZ = p.poleRadiusMeters * 0.94;
    poleParts.push(
      buildBox(hatchW, hatchH, 0.014, 0, hatchY, hatchZ, 0.003, lod, style),
      buildBox(hatchW * 0.72, hatchH * 0.76, 0.016, 0, hatchY + hatchH * 0.12, hatchZ + 0.002, 0.002, lod, style),
      buildBox(0.014, 0.014, 0.02, 0, hatchY + hatchH * 0.82, hatchZ + 0.003, 0.002, lod, style),
    );
  }

  builder.addPart({
    partId: 'pole',
    parentId: 'base',
    label:
      p.poleProfile === 'octagonal'
        ? 'Octagonal Pole Shaft'
        : p.poleProfile === 'fluted'
          ? 'Fluted Cast-Iron Shaft'
          : 'Tapered Pole Shaft',
    materialSlot: 'pole',
    material: poleMat,
    mesh: mergeMeshes(poleParts),
  });

  // Optional heritage horizontal ladder-rest crossbar cleanly below brace collar
  if (p.hasCrossbar && lod < 2) {
    const braceDropEstimate = isPostTop ? 0.14 : Math.min(0.32, effectiveReach * 0.42);
    const crossY = Math.max(baseH + 0.25, armAttachY - braceDropEstimate - 0.1);
    const barSpan = clamp(p.poleRadiusMeters * 6.5, 0.36, 0.62);
    const halfSpan = barSpan * 0.5;
    const barR = Math.max(0.01, topPoleR * 0.34);
    const crossAxis = rotateMeshEulerXYZ(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: -halfSpan, radius: barR },
          { y: halfSpan, radius: barR },
        ],
        radialSegments: lod === 0 ? 10 : 6,
        capBottom: true,
        capTop: true,
      }),
      Math.PI * 0.5,
      0,
      0,
    );
    const finialSphereR = barR * 1.85;
    const rawFinial = buildRevolutionSurfaceMesh({
      profile: [
        { y: -finialSphereR * 0.9, radius: finialSphereR * 0.45 },
        { y: 0, radius: finialSphereR },
        { y: finialSphereR * 0.9, radius: finialSphereR * 0.45 },
        { y: finialSphereR * 1.35, radius: 0.004 },
      ],
      radialSegments: lod === 0 ? 10 : 6,
      capBottom: true,
      capTop: true,
    });
    const crossbarMesh = mergeMeshes([
      translateMesh(crossAxis, 0, crossY, 0),
      // Central clamp boss collar
      buildRevolutionSurfaceMesh({
        profile: [
          { y: crossY - barR * 1.6, radius: topPoleR * 1.32 },
          { y: crossY + barR * 1.6, radius: topPoleR * 1.32 },
        ],
        radialSegments: Math.max(10, Math.floor(radialSegs * 0.6)),
        capBottom: true,
        capTop: true,
      }),
      translateMesh(rotateMeshEulerXYZ(rawFinial, Math.PI * 0.5, 0, 0), 0, crossY, halfSpan),
      translateMesh(rotateMeshEulerXYZ(rawFinial, -Math.PI * 0.5, 0, 0), 0, crossY, -halfSpan),
    ]);
    builder.addPart({
      partId: 'crossbar',
      parentId: 'pole',
      label: 'Ladder Rest Crossbar',
      materialSlot: 'pole',
      material: poleMat,
      mesh: crossbarMesh,
    });
  }

  const beaconEnabled = isComponentInstanceEnabled(recipe, 'beacon-strip', isRetro);
  if (isRetro && beaconEnabled && lod < 2) {
    const louverY = baseH + Math.min(0.55, (armAttachY - baseH) * 0.35);
    const tFrac = clamp((louverY - baseH) / Math.max(0.2, armAttachY - baseH), 0, 1);
    const localR = p.poleRadiusMeters * (1 - tFrac) + topPoleR * tFrac;
    const slotW = Math.max(0.0045, localR * 0.11);
    const beaconSegments = Math.round(readComponentParamNumber(recipe, 'beacon-strip', 'segmentCount', 3));
    const beaconEmission = readComponentParamNumber(recipe, 'beacon-strip', 'emissionStrength', 1.45);
    const beaconColor = readComponentParamString(recipe, 'beacon-strip', 'glowColor', '#ffb347');
    const cluster = buildLightStripComponent({
      orientation: 'vertical',
      slotCount: beaconSegments,
      slotLengthMeters: clamp(p.heightMeters * 0.085, 0.11, 0.24),
      slotWidthMeters: slotW,
      slotDepthMeters: Math.max(0.014, localR * 0.22),
      spacingMeters: slotW * 1.85,
      withChromeSurround: false,
      lod,
      style,
    });
    const rOffset = localR * 0.92;
    builder.addPart({
      partId: 'pole-amber-recess',
      parentId: 'pole',
      label: 'Shaft Indicator Recess',
      materialSlot: 'base',
      material: createRetroFuturistMaterial('dark-recess'),
      mesh: mergeMeshes([
        translateMesh(cluster.darkPocketMesh, 0, louverY, rOffset),
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI, 0), 0, louverY, -rOffset),
      ]),
    });
    builder.addPart({
      partId: 'pole-amber-lights',
      parentId: 'pole',
      label: 'Shaft Amber Glow Louvers',
      materialSlot: 'emissive',
      material: {
        ...createRetroFuturistMaterial('amber-glow'),
        baseColor: beaconColor,
        emissiveIntensity: beaconEmission,
      },
      mesh: mergeMeshes([
        translateMesh(cluster.glowLensMesh, 0, louverY, rOffset),
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI, 0), 0, louverY, -rOffset),
      ]),
    });
    if (cluster.bezelMesh) {
      builder.addPart({
        partId: 'pole-amber-bezel',
        parentId: 'pole',
        label: 'Shaft Louver Chrome Trim',
        materialSlot: 'base',
        material: baseMat,
        mesh: mergeMeshes([
          translateMesh(cluster.bezelMesh, 0, louverY, rOffset),
          translateMesh(rotateMeshEulerXYZ(cluster.bezelMesh, 0, Math.PI, 0), 0, louverY, -rOffset),
        ]),
      });
    }
  }

  // Victorian Steampunk brass shaft collars, front pressure gauge & burnished-copper gas/steam conduit (LOD0/1)
  if (isSteampunk && lod < 2) {
    const gaugeY = baseH + Math.min(0.65, (armAttachY - baseH) * 0.34);
    const tFrac = clamp((gaugeY - baseH) / Math.max(0.2, armAttachY - baseH), 0, 1);
    const localR = p.poleRadiusMeters * (1 - tFrac) + topPoleR * tFrac;
    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    const conduitEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);

    const brassRing = buildTubularRingMesh({
      yCenterMeters: armAttachY + 0.02,
      majorRadiusMeters: topPoleR * 1.28,
      tubeRadiusMeters: Math.max(0.012, topPoleR * 0.2),
      radialSegments: Math.max(10, Math.round(radialSegs * 0.75)),
      tubeSegments: 6,
    });
    const brassMeshes: MeshData[] = [brassRing];
    let dialMesh: MeshData | null = null;

    if (gaugeEnabled) {
      const requestedGaugeR = readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.048);
      const gaugeR = clamp(requestedGaugeR, 0.024, 0.088);
      const gauge = buildAnalogDialComponent({
        radiusMeters: gaugeR,
        includeStem: true,
        lod,
        style,
      });
      brassMeshes.push(translateMesh(gauge.housingMesh, 0, gaugeY, localR - 0.004));
      dialMesh = translateMesh(gauge.dialMesh, 0, gaugeY, localR - 0.004);
    }

    builder.addPart({
      partId: 'pole-steampunk-brass',
      parentId: 'pole',
      label: 'Victorian Brass Shaft Collar & Gauge Housing',
      materialSlot: 'base',
      material: baseMat,
      mesh: mergeMeshes(brassMeshes),
    });
    if (dialMesh) {
      builder.addPart({
        partId: 'pole-steampunk-gauge-dial',
        parentId: 'pole-steampunk-brass',
        label: 'Victorian Gas-Pressure Gauge Dial',
        materialSlot: 'gauge',
        material: createSteampunkMaterial('gauge-dial'),
        mesh: dialMesh,
      });
    }

    if (conduitEnabled) {
      const pipeOutZ = localR + 0.028;
      const requestedPipeR = readComponentParamNumber(recipe, 'steam-conduit', 'outerRadiusMeters', 0.016);
      const pipeR = clamp(requestedPipeR, 0.008, 0.03);
      builder.addPart({
        partId: 'pole-steampunk-conduit',
        parentId: 'pole',
        label: 'Burnished Copper Steam Conduit',
        materialSlot: 'head',
        material: headMat,
        mesh: buildTubeComponent({
          points: [
            [0, baseH * 0.75, p.poleRadiusMeters * 0.85],
            [0, baseH * 0.75, pipeOutZ],
            [0, armAttachY - 0.04, pipeOutZ],
            [0, armAttachY - 0.04, topPoleR * 0.85],
          ],
          pipeRadiusMeters: pipeR,
          addEndCollars: false,
          lod: lod === 0 ? 1 : lod,
          style,
        }),
      });
    }
  }

  builder.addInternalSocket({
    id: 'head-rim',
    ownerPartId: 'pole',
    socketType: 'edge',
    position: [effectiveReach, headSocketY, 0],
    normal: [0, 1, 0],
    compatibleTags: ['perimeter-trim'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'pole-collar',
    ownerPartId: 'pole',
    socketType: 'surface',
    position: [0, baseH + 0.4, p.poleRadiusMeters],
    normal: [0, 0, 1],
    compatibleTags: ['light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'pole-flank',
    ownerPartId: 'pole',
    socketType: 'path',
    position: [0, baseH, p.poleRadiusMeters],
    normal: [0, 0, 1],
    compatibleTags: ['tube'],
    isRequired: false,
  });

  // 3. Symmetrical radial luminaire arms & heads (or coaxial post-top fitter)
  const armTubeR = Math.max(0.014, Math.min(0.032, topPoleR * 0.62, Math.max(0.3, effectiveReach) * 0.14));
  const armSteps = lod === 0 ? 12 : lod === 1 ? 8 : 5;
  for (let i = 0; i < effectiveArmCount; i += 1) {
    const azimuth = (i / effectiveArmCount) * Math.PI * 2;
    const armReach = effectiveReach;
    const armParts: MeshData[] = [];

    if (isPostTop) {
      // Ornamental turned coaxial post-top fitter sleeve seating the central luminaire onto the column
      armParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: armAttachY, radius: topPoleR * 1.15 },
            { y: armAttachY + armDropRise * 0.55, radius: topPoleR * 1.38 },
            { y: headSocketY + 0.008, radius: topPoleR * 1.25 },
          ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
      );
    } else {
      const armLocalPts: VectorTuple[] = [];
      const p0x = topPoleR * 0.45;
      const p0y = armAttachY;
      const p3x = armReach;
      const p3y = headSocketY + 0.008;

      if (p.armProfile === 'straight') {
        armLocalPts.push([p0x, p0y, 0], [p3x, p3y, 0]);
      } else if (p.armProfile === 'swan-neck') {
        const apexY = Math.max(p3y, p0y) + clamp(armReach * 0.38, 0.14, 0.34);
        const c1x = p0x + (p3x - p0x) * 0.28;
        const c1y = apexY;
        const c2x = p0x + (p3x - p0x) * 0.82;
        const c2y = apexY + 0.06;
        for (let s = 0; s <= armSteps; s += 1) {
          const t = s / armSteps;
          const omt = 1 - t;
          armLocalPts.push([
            omt * omt * omt * p0x + 3 * omt * omt * t * c1x + 3 * omt * t * t * c2x + t * t * t * p3x,
            omt * omt * omt * p0y + 3 * omt * omt * t * c1y + 3 * omt * t * t * c2y + t * t * t * p3y,
            0,
          ]);
        }
      } else if (p.headStyle === 'led') {
        const cx = armReach * 0.38;
        const cy = headSocketY + 0.05;
        for (let s = 0; s <= armSteps; s += 1) {
          const t = s / armSteps;
          const omt = 1 - t;
          armLocalPts.push([
            omt * omt * p0x + 2 * omt * t * cx + t * t * p3x,
            omt * omt * p0y + 2 * omt * t * cy + t * t * p3y,
            0,
          ]);
        }
      } else {
        const c1x = p0x + (p3x - p0x) * 0.68;
        const c1y = p0y + (p3y - p0y) * 0.12;
        const c2x = p3x;
        const c2y = p0y + (p3y - p0y) * 0.48;
        for (let s = 0; s <= armSteps; s += 1) {
          const t = s / armSteps;
          const omt = 1 - t;
          armLocalPts.push([
            omt * omt * omt * p0x + 3 * omt * omt * t * c1x + 3 * omt * t * t * c2x + t * t * t * p3x,
            omt * omt * omt * p0y + 3 * omt * omt * t * c1y + 3 * omt * t * t * c2y + t * t * t * p3y,
            0,
          ]);
        }
      }

      armParts.push(
        buildSweepTubeMesh({
          path: armLocalPts,
          radiusXMeters: armTubeR,
          crossSection: 'round',
          lod,
          style,
        }),
      );

      // Structural diagonal knee brace / heritage scroll strut anchored cleanly onto sampled arm curve
      if (lod <= 1 && armReach >= 0.32 && armLocalPts.length >= 2) {
        const braceDrop = Math.min(0.32, armReach * 0.42);
        const braceStartY = Math.max(baseH + 0.1, armAttachY - braceDrop);
        const midIdx = Math.min(
          armLocalPts.length - 1,
          Math.max(1, Math.floor(armLocalPts.length * (p.armProfile === 'swan-neck' ? 0.42 : 0.52))),
        );
        const targetPt = armLocalPts[midIdx] ?? [armReach * 0.5, armAttachY + armDropRise * 0.5, 0];
        armParts.push(
          buildStrutMesh({
            start: [topPoleR * 0.78, braceStartY, 0],
            end: targetPt,
            widthMeters: armTubeR * 0.52 * 2,
            isRound: true,
            lod,
            style,
          }),
        );
        if (p.armProfile === 'swan-neck' && lod === 0) {
          // Decorative forged-iron clasp ring tucked inside the triangle between pole, arm, and brace
          const ringCenterX = (topPoleR * 0.8 + targetPt[0] * 0.75) * 0.48;
          const ringCenterY = (armAttachY + braceStartY + targetPt[1]) / 3;
          const ringR = clamp(armReach * 0.068, 0.026, 0.052);
          const scrollRing = rotateMeshEulerXYZ(
            buildTubularRingMesh({
              yCenterMeters: 0,
              majorRadiusMeters: ringR,
              tubeRadiusMeters: armTubeR * 0.34,
              radialSegments: 12,
              tubeSegments: 5,
            }),
            Math.PI * 0.5,
            0,
            0,
          );
          armParts.push(translateMesh(scrollRing, ringCenterX, ringCenterY, 0));
        }
      }
    }

    const rotatedArm = rotateMeshEulerXYZ(mergeMeshes(armParts), 0, azimuth, 0);
    builder.addPart({
      partId: `arm-${i}`,
      parentId: 'pole',
      label: isPostTop ? 'Post-Top Coaxial Fitter' : `Luminaire Arm ${i + 1}`,
      materialSlot: isSteampunk ? 'head' : 'pole',
      material: armMat,
      mesh: rotatedArm,
    });

    const placedHead = rotateMeshEulerXYZ(
      translateMesh(headGeom.headMesh, armReach, headSocketY, 0),
      0,
      azimuth,
      0,
    );
    const placedDiffuser = rotateMeshEulerXYZ(
      translateMesh(headGeom.diffuserMesh, armReach, headSocketY, 0),
      0,
      azimuth,
      0,
    );
    const placedEmissive = rotateMeshEulerXYZ(
      translateMesh(headGeom.emissiveMesh, armReach, headSocketY, 0),
      0,
      azimuth,
      0,
    );

    builder.addPart({
      partId: `head-${i}`,
      parentId: `arm-${i}`,
      label: `Luminaire Housing ${i + 1}`,
      materialSlot: 'head',
      material: headMat,
      mesh: placedHead,
    });
    builder.addPart({
      partId: `diffuser-${i}`,
      parentId: `head-${i}`,
      label: `Luminaire Diffuser ${i + 1}`,
      materialSlot: 'diffuser',
      material: diffuserMat,
      mesh: placedDiffuser,
    });
    builder.addPart({
      partId: `emissive-${i}`,
      parentId: `head-${i}`,
      label: `Lamp Core ${i + 1}`,
      materialSlot: 'emissive',
      material: emissiveMat,
      mesh: placedEmissive,
    });

    // Head socket metadata in world space (note rotateMeshEulerXYZ Y: x' = x*cos, z' = -x*sin)
    const sx = armReach * Math.cos(azimuth);
    const sz = -armReach * Math.sin(azimuth);
    builder.addConnector({
      id: `head-socket-${i}`,
      type: 'socket',
      position: [sx, headSocketY, sz],
      rotation: [0, azimuth, 0],
      normal: [0, -1, 0],
      compatibleTags: ['light-source', 'street-luminaire'],
    });
  }

  builder.addConnector({
    id: 'ground-anchor',
    type: 'socket',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['ground-anchor', 'street-furniture'],
    radiusMeters: p.baseRadiusMeters,
  });

  const cR = p.baseRadiusMeters * 0.72;
  builder.addGroundContact([-cR, 0, -cR]);
  builder.addGroundContact([cR, 0, -cR]);
  builder.addGroundContact([cR, 0, cR]);
  builder.addGroundContact([-cR, 0, cR]);

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
