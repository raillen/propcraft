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
} from '../../../model/assets/contract';
import {
  STREET_LIGHT_GENERATOR_ID,
  STREET_LIGHT_GENERATOR_VERSION,
  type StreetLightParameters,
} from '../../../model/families/street/street-light';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildExtrudedPanelMesh, buildStrutMesh } from '../../shared/panel';
import {
  buildRevolutionSurfaceMesh,
  buildTubularRingMesh,
  type RadialProfilePoint,
} from '../../shared/revolution';
import {
  buildAmberLightClusterMesh,
  buildSpunTrumpetBaseMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { buildSweepTubeMesh } from '../../shared/sweep';
import type { VectorTuple } from '../../../model/assets/contract';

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
  radialSegs: number,
): {
  readonly headMesh: MeshData;
  readonly diffuserMesh: MeshData;
  readonly emissiveMesh: MeshData;
  readonly heightAboveSocket: number;
} {
  const hw = p.headWidthMeters;
  const bevel = lod === 0 ? 0.006 : lod === 1 ? 0.003 : 0;
  const isRetro = style === 'retro-futurist';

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
        ...(lod < 2
          ? [
              translateMesh(
                buildTubularRingMesh({
                  yCenterMeters: saucerH * 0.14,
                  majorRadiusMeters: saucerR * 1.04,
                  tubeRadiusMeters: Math.max(0.008, hw * 0.036),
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

    // Sleek cobra-head aluminum luminaire housing pointing along +X (rotated by azimuth later)
    const len = hw * 1.9;
    const h = Math.max(0.065, hw * 0.34);
    const housingParts: MeshData[] = [
      // Tapered rear mounting collar
      buildBox(len * 0.28, h * 0.78, hw * 0.56, -len * 0.36, 0, 0, bevel, lod, style),
      // Main aerodynamic head shell
      buildBox(len * 0.76, h, hw, len * 0.1, -h * 0.08, 0, bevel * 1.4, lod, style),
    ];

    // Cooling heat-sink fins on top of LED hood (LOD0–1)
    if (lod <= 1) {
      const finCount = lod === 0 ? 5 : 3;
      const finSpacing = (hw * 0.72) / Math.max(1, finCount - 1);
      for (let f = 0; f < finCount; f += 1) {
        const fz = -hw * 0.36 + f * finSpacing;
        housingParts.push(
          buildBox(len * 0.54, h * 0.24, 0.008, len * 0.12, h * 0.88, fz, 0, lod, style),
        );
      }
    }

    // Downward glowing LED lens panel
    const diffuserMesh = buildBox(
      len * 0.62,
      0.014,
      hw * 0.78,
      len * 0.12,
      -h * 0.16,
      0,
      0.002,
      lod,
      style,
    );
    const emissiveMesh = buildBox(
      len * 0.56,
      0.01,
      hw * 0.7,
      len * 0.12,
      -h * 0.18,
      0,
      0,
      lod,
      style,
    );

    return {
      headMesh: mergeMeshes(housingParts),
      diffuserMesh,
      emissiveMesh,
      heightAboveSocket: h * 1.15,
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
    if (isRetro && lod < 2) {
      // Tilted Saturn planetary orbital ring around the Space-Age globe
      const saturnRing = rotateMeshEulerXYZ(
        buildTubularRingMesh({
          yCenterMeters: 0,
          majorRadiusMeters: r * 1.38,
          tubeRadiusMeters: Math.max(0.008, r * 0.09),
          radialSegments: radialSegs,
          tubeSegments: lod === 0 ? 8 : 6,
        }),
        0.34,
        0,
        0.22,
      );
      headParts.push(translateMesh(saturnRing, 0, sphereCenterY, 0));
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
  const style = recipe.style;
  const builder = createAssemblyBuilder();

  const rng = createComponentRng(
    recipe.seed,
    STREET_LIGHT_GENERATOR_ID,
    STREET_LIGHT_GENERATOR_VERSION,
    'light.main',
  );
  const isRetro = style === 'retro-futurist';
  const basePoleMat = buildMaterialSpec(
    p.poleMaterial,
    p.poleColor,
    p.poleRoughness,
    p.poleMetalness,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const poleMat = harmonizeRetroFuturistMaterial(style, 'cream-shell', basePoleMat);
  const baseMat = isRetro
    ? createRetroFuturistMaterial('chrome-trim', basePoleMat)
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
  const headMat = harmonizeRetroFuturistMaterial(style, 'orange-accent', baseHeadMat);
  const glowNorm = clamp(p.emissionStrength / 2.2, 0, 1.8);
  const baseDiffuserMat = buildMaterialSpec(
    p.headStyle === 'lantern' ? 'glass-clear' : 'plastic-molded',
    p.diffuserColor,
    p.headStyle === 'lantern' ? 0.1 : 0.24,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
    {
      opacity: p.headStyle === 'lantern' ? 0.38 : p.headStyle === 'globe' ? 0.88 : 0.94,
      emissiveIntensity: p.headStyle === 'lantern' ? glowNorm * 0.25 : glowNorm * 0.75,
    },
  );
  const diffuserMat = isRetro
    ? {
        ...baseDiffuserMat,
        preset: p.headStyle === 'lantern' ? ('glass-clear' as const) : ('plastic-molded' as const),
        baseColor: '#ffd48a',
        roughness: 0.16,
        wear: 0,
        finish: 'gloss' as const,
        opacity: p.headStyle === 'lantern' ? 0.56 : 0.92,
        emissiveIntensity: Math.max(0.65, glowNorm * 0.85),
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
    : baseEmissiveMat;

  const radialSegs = resolveCurveSegments(24, lod, style, 8);
  const headGeom = buildHeadGeometry(p, lod, style, radialSegs);

  // Reserve head envelope so the total asset height respects p.heightMeters accurately
  const armDropRise = Math.min(0.45, Math.max(0.14, p.armReachMeters * 0.34));
  const headSocketY = Math.max(0.9, p.heightMeters - headGeom.heightAboveSocket);
  const armAttachY = Math.max(0.65, headSocketY - armDropRise);
  const poleTopY = p.headStyle === 'led' ? armAttachY + 0.12 : headSocketY + 0.08;

  const baseH = Math.min(0.75, Math.max(0.22, p.heightMeters * 0.14));
  const topPoleR = Math.max(0.018, p.poleRadiusMeters * p.taperRatio);

  // 1. Grounded decorative pedestal base (flanged with anchor bolts, embedded plinth, or Space-Age spun-chrome pedestal)
  const baseParts: MeshData[] = [];
  if (isRetro) {
    baseParts.push(
      buildSpunTrumpetBaseMesh({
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

    // Anchor hex bolts around flange plate at LOD0–1
    if (lod <= 1) {
      const boltCount = 4;
      const boltOrbit = (p.baseRadiusMeters + p.baseRadiusMeters * 0.78) * 0.48;
      const boltR = Math.max(0.01, p.baseRadiusMeters * 0.075);
      for (let b = 0; b < boltCount; b += 1) {
        const theta = (b / boltCount) * Math.PI * 2 + Math.PI * 0.25;
        const bx = Math.cos(theta) * boltOrbit;
        const bz = -Math.sin(theta) * boltOrbit;
        baseParts.push(
          buildBox(boltR * 2, 0.018, boltR * 2, bx, plateH, bz, 0.002, lod, style),
        );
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
  }

  builder.addPart({
    partId: 'base',
    parentId: null,
    label: isRetro
      ? 'Space-Age Chrome Pedestal'
      : p.mountStyle === 'flanged'
        ? 'Flanged Pedestal Base'
        : 'Embedded Pedestal Base',
    materialSlot: 'base',
    material: baseMat,
    mesh: mergeMeshes(baseParts),
  });

  // 2. Tapered main pole shaft + capital collar + finial cap
  const poleParts: MeshData[] = [
    buildRevolutionSurfaceMesh({
      profile: [
        { y: baseH - 0.01, radius: p.poleRadiusMeters },
        { y: armAttachY - 0.06, radius: topPoleR * 1.04 },
        { y: armAttachY, radius: topPoleR * 1.24 },
        { y: armAttachY + 0.04, radius: topPoleR * 1.24 },
        { y: armAttachY + 0.06, radius: topPoleR },
        { y: poleTopY, radius: topPoleR * 0.94 },
        { y: poleTopY + 0.05, radius: 0.006 },
      ],
      radialSegments: radialSegs,
      capBottom: false,
      capTop: true,
    }),
  ];

  // Mid-lower maintenance access hatch panel at LOD0 (or non-retro)
  if (!isRetro && lod === 0 && p.heightMeters >= 2.2) {
    const hatchY = baseH + 0.35;
    const hatchH = Math.min(0.28, (armAttachY - baseH) * 0.16);
    const hatchW = p.poleRadiusMeters * 1.15;
    poleParts.push(
      buildBox(hatchW, hatchH, 0.012, 0, hatchY, p.poleRadiusMeters * 0.96, 0.002, lod, style),
    );
  }

  builder.addPart({
    partId: 'pole',
    parentId: 'base',
    label: 'Tapered Pole Shaft',
    materialSlot: 'pole',
    material: poleMat,
    mesh: mergeMeshes(poleParts),
  });

  if (isRetro && lod < 2) {
    const louverY = baseH + Math.min(0.55, (armAttachY - baseH) * 0.35);
    const tFrac = clamp((louverY - baseH) / Math.max(0.2, armAttachY - baseH), 0, 1);
    const localR = p.poleRadiusMeters * (1 - tFrac) + topPoleR * tFrac;
    const slotW = Math.max(0.0045, localR * 0.11);
    const cluster = buildAmberLightClusterMesh({
      orientation: 'vertical',
      slotCount: 3,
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
      material: createRetroFuturistMaterial('amber-glow'),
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

  // 3. Symmetrical radial luminaire arms & heads (azimuths = 2*pi*i / armCount)
  const armTubeR = Math.max(0.014, Math.min(0.032, topPoleR * 0.62, p.armReachMeters * 0.14));
  const armSteps = lod === 0 ? 12 : lod === 1 ? 8 : 5;
  for (let i = 0; i < p.armCount; i += 1) {
    // Orient 1 arm toward +X (profile visible in 3/4 view), 2 arms opposite (-X/+X), 3 arms at 120°
    const azimuth = (i / p.armCount) * Math.PI * 2;
    const armReach = p.armReachMeters;

    const armLocalPts: VectorTuple[] = [];
    const p0x = topPoleR * 0.45;
    const p0y = armAttachY;
    const p3x = armReach;
    const p3y = headSocketY + 0.008;

    if (p.headStyle === 'led') {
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

    const armParts: MeshData[] = [
      buildSweepTubeMesh({
        path: armLocalPts,
        radiusXMeters: armTubeR,
        crossSection: 'round',
        lod,
        style,
      }),
    ];

    // Structural diagonal knee brace under arm (LOD0–1)
    if (lod <= 1 && armReach >= 0.32) {
      const braceDrop = Math.min(0.32, armReach * 0.42);
      armParts.push(
        buildStrutMesh({
          start: [topPoleR * 0.8, Math.max(baseH + 0.1, armAttachY - braceDrop), 0],
          end: [armReach * 0.52, armAttachY + armDropRise * 0.48, 0],
          widthMeters: armTubeR * 0.52 * 2,
          isRound: true,
          lod,
          style,
        }),
      );
    }

    const rotatedArm = rotateMeshEulerXYZ(mergeMeshes(armParts), 0, azimuth, 0);
    builder.addPart({
      partId: `arm-${i}`,
      parentId: 'pole',
      label: `Luminaire Arm ${i + 1}`,
      materialSlot: 'pole',
      material: poleMat,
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
