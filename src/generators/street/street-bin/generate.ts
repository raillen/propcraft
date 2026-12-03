import {
  degreesToRadians,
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
  STREET_BIN_DEFAULT_PARAMETERS,
  STREET_BIN_GENERATOR_ID,
  STREET_BIN_GENERATOR_VERSION,
  type StreetBinParameters,
} from '../../../model/families/street/street-bin';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
  buildValveComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh } from '../../shared/panel';
import {
  buildAnnularRimMesh,
  buildContouredBandMesh,
  buildRevolutionSurfaceMesh,
  type RadialProfilePoint,
} from '../../shared/revolution';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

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
  p: StreetBinParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
): PartMaterialSpec {
  const desc = getMaterialPresetDescriptor(preset);
  const isMetal = desc.category === 'metal' || preset === 'fantasy-ornate';
  return {
    preset,
    baseColor,
    roughness: clamp(roughness, 0.12, 0.96),
    metalness: isMetal ? clamp(metalness, 0, 1) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: preset === 'metal-oxidized' ? clamp(p.wearRatio * 0.65, 0, 0.7) : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection,
    tintSeed,
  };
}

const SELECTIVE_ACCENT_COLORS = ['#2364a8', '#2f7a4b', '#d49a2a'] as const;

export function generateStreetBinAsset(
  recipe: AssetRecipe<StreetBinParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<StreetBinParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const builder = createAssemblyBuilder();

  const rng = createComponentRng(
    recipe.seed,
    STREET_BIN_GENERATOR_ID,
    STREET_BIN_GENERATOR_VERSION,
    'bin.main',
  );
  const isRetro = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const shellOverride = resolveDesignSlotOverride(recipe, 'shell');
  const lidOverride = resolveDesignSlotOverride(recipe, 'lid');
  const linerOverride = resolveDesignSlotOverride(recipe, 'liner');
  const metalOverride = resolveDesignSlotOverride(recipe, 'metal');

  const baseShellMat = buildMaterialSpec(
    p.shellMaterial,
    p.shellColor,
    p.shellRoughness,
    p.metalness,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const shellMat = harmonizeSteampunkMaterial(
    designStyle,
    'burnished-copper',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', baseShellMat, {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.shellColor,
      defaultRoughness: STREET_BIN_DEFAULT_PARAMETERS.shellRoughness,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && shellOverride ? { slotOverride: shellOverride } : {}),
    }),
    {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.shellColor,
      defaultRoughness: STREET_BIN_DEFAULT_PARAMETERS.shellRoughness,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && shellOverride ? { slotOverride: shellOverride } : {}),
    },
  );
  const baseLidMat = buildMaterialSpec(
    p.lidMaterial,
    p.lidColor,
    Math.max(0.22, p.shellRoughness - 0.06),
    Math.max(0.4, p.metalness),
    p,
    'horizontal',
    rng.nextInt(1, 9999),
  );
  const lidMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', baseLidMat, {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.lidColor,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && lidOverride ? { slotOverride: lidOverride } : {}),
    }),
    {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.lidColor,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && lidOverride ? { slotOverride: lidOverride } : {}),
    },
  );
  const baseLinerMat = buildMaterialSpec(
    p.linerMaterial,
    p.linerColor,
    0.58,
    p.linerMaterial.startsWith('metal-') ? 0.65 : 0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const linerMat = harmonizeSteampunkMaterial(
    designStyle,
    'cast-iron',
    harmonizeRetroFuturistMaterial(designStyle, 'dark-recess', baseLinerMat, {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.linerColor,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && linerOverride ? { slotOverride: linerOverride } : {}),
    }),
    {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.linerColor,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && linerOverride ? { slotOverride: linerOverride } : {}),
    },
  );
  const baseMetalMat = buildMaterialSpec(
    p.metalMaterial,
    p.metalColor,
    0.34,
    0.85,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const metalMat = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', baseMetalMat, {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.metalColor,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(!isSteampunk ? { condition } : {}),
      ...(!isSteampunk && metalOverride ? { slotOverride: metalOverride } : {}),
    }),
    {
      defaultBaseColor: STREET_BIN_DEFAULT_PARAMETERS.metalColor,
      defaultWear: STREET_BIN_DEFAULT_PARAMETERS.wearRatio,
      ...(isSteampunk ? { condition } : {}),
      ...(isSteampunk && metalOverride ? { slotOverride: metalOverride } : {}),
    },
  );

  const wall = p.wallThicknessMeters;
  const bevel = lod === 0 ? 0.004 : lod === 1 ? 0.002 : 0;
  const radialSegs = resolveCurveSegments(28, lod, style, 10);

  // Reserve vertical height for hood/lid so closed total height matches p.heightMeters
  const lidReserve =
    p.lidStyle === 'swing'
      ? Math.min(0.22, Math.max(0.11, p.heightMeters * 0.22))
      : p.lidStyle === 'hinged'
        ? Math.min(0.05, Math.max(0.024, wall * 1.8))
        : 0.022;

  if (p.variant === 'cylindrical') {
    const outerR = p.widthMeters * 0.5;
    const innerR = Math.max(0.04, outerR - wall);
    const plinthH = 0.032;
    const bodyTopY = Math.max(0.22, p.heightMeters - lidReserve);
    const floorTopY = plinthH + wall;

    // Grounded circular plinth pedestal
    const baseProfile: RadialProfilePoint[] = [
      { y: 0, radius: outerR * 1.03 },
      { y: plinthH * 0.7, radius: outerR * 1.03 },
      { y: plinthH, radius: outerR * 0.94 },
    ];
    const outerProfile: RadialProfilePoint[] = [
      { y: plinthH, radius: outerR * 0.94 },
      { y: plinthH + 0.04, radius: outerR * 0.98 },
      { y: bodyTopY - 0.03, radius: outerR },
      { y: bodyTopY, radius: outerR },
    ];
    const innerProfile: RadialProfilePoint[] = [
      { y: floorTopY, radius: innerR * 0.95 },
      { y: bodyTopY, radius: innerR },
    ];

    const shellMesh = mergeMeshes([
      buildRevolutionSurfaceMesh({
        profile: baseProfile,
        radialSegments: radialSegs,
        capBottom: true,
        capTop: false,
      }),
      buildRevolutionSurfaceMesh({
        profile: outerProfile,
        radialSegments: radialSegs,
        capBottom: false,
        capTop: false,
      }),
      buildRevolutionSurfaceMesh({
        profile: innerProfile,
        radialSegments: radialSegs,
        invertNormals: true,
        capBottom: true,
        capTop: false,
      }),
      buildAnnularRimMesh({
        yMeters: bodyTopY,
        innerRadiusMeters: innerR,
        outerRadiusMeters: outerR,
        radialSegments: radialSegs,
        normalY: 1,
      }),
    ]);

    builder.addPart({
      partId: 'shell',
      parentId: null,
      label: 'Cylindrical Bin Body',
      materialSlot: 'shell',
      material: shellMat,
      mesh: shellMesh,
    });

    // Decorative reinforcing horizontal metal bands at LOD0–1
    if (lod <= 1) {
      const bandMeshes: MeshData[] = [
        buildContouredBandMesh({
          yCenterMeters: plinthH + (bodyTopY - plinthH) * 0.22,
          widthMeters: isRetro ? 0.032 : 0.024,
          thicknessMeters: isRetro ? 0.009 : 0.006,
          radialSegments: radialSegs,
          verticalSamples: 2,
          radiusAtY: () => outerR * 0.99,
          bevelMeters: 0.0025,
        }),
        buildContouredBandMesh({
          yCenterMeters: plinthH + (bodyTopY - plinthH) * 0.78,
          widthMeters: isRetro ? 0.032 : 0.024,
          thicknessMeters: isRetro ? 0.009 : 0.006,
          radialSegments: radialSegs,
          verticalSamples: 2,
          radiusAtY: () => outerR,
          bevelMeters: 0.0025,
        }),
      ];
      if (isRetro || isSteampunk) {
        bandMeshes.push(
          buildContouredBandMesh({
            yCenterMeters: plinthH * 0.52,
            widthMeters: plinthH * 0.75,
            thicknessMeters: 0.008,
            radialSegments: radialSegs,
            verticalSamples: 2,
            radiusAtY: () => outerR * 1.03,
            bevelMeters: 0.002,
          }),
        );
      }
      builder.addPart({
        partId: 'trim-bands',
        parentId: 'shell',
        label: isRetro
          ? 'Space-Age Chrome Trim Rings'
          : isSteampunk
            ? 'Victorian Brass Boiler Bands'
            : 'Reinforcement Bands',
        materialSlot: 'metal',
        material: metalMat,
        mesh: mergeMeshes(bandMeshes),
      });

      if (isRetro && isComponentInstanceEnabled(recipe, 'status-lights', true)) {
        const slotCount = Math.round(
          clamp(readComponentParamNumber(recipe, 'status-lights', 'segmentCount', 3), 1, 6),
        );
        const glowStrength = clamp(
          readComponentParamNumber(recipe, 'status-lights', 'emissionStrength', 1.45),
          0.2,
          2.5,
        );
        const glowColor = readComponentParamString(recipe, 'status-lights', 'glowColor', '#ffb347');
        const cluster = buildLightStripComponent({
          orientation: 'vertical',
          slotCount,
          slotLengthMeters: clamp((bodyTopY - plinthH) * 0.24, 0.065, 0.14),
          slotWidthMeters: 0.011,
          slotDepthMeters: 0.01,
          withChromeSurround: lod === 0,
          lod,
          style,
        });
        const louverY = plinthH + (bodyTopY - plinthH) * 0.5;
        const louverZ = outerR - 0.003;
        builder.addPart({
          partId: 'bin-amber-recess',
          parentId: 'shell',
          label: 'Front Indicator Recess',
          materialSlot: 'liner',
          material: createRetroFuturistMaterial('dark-recess'),
          mesh: translateMesh(cluster.darkPocketMesh, 0, louverY, louverZ),
        });
        builder.addPart({
          partId: 'bin-amber-lights',
          parentId: 'shell',
          label: 'Front Amber Glow Louvers',
          materialSlot: 'emissive',
          material: {
            ...createRetroFuturistMaterial('amber-glow'),
            baseColor: glowColor,
            emissiveIntensity: glowStrength,
          },
          mesh: translateMesh(cluster.glowLensMesh, 0, louverY, louverZ),
        });
        if (cluster.bezelMesh) {
          builder.addPart({
            partId: 'bin-amber-bezel',
            parentId: 'shell',
            label: 'Indicator Chrome Surround',
            materialSlot: 'metal',
            material: metalMat,
            mesh: translateMesh(cluster.bezelMesh, 0, louverY, louverZ),
          });
        }
      }

      if (isSteampunk) {
        const gaugeY = plinthH + (bodyTopY - plinthH) * 0.5;
        if (isComponentInstanceEnabled(recipe, 'pressure-gauge', true)) {
          const defaultGaugeR = clamp(outerR * 0.28, 0.032, 0.068);
          const gaugeR = clamp(
            readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', defaultGaugeR),
            0.02,
            0.085,
          );
          const gauge = buildAnalogDialComponent({
            radiusMeters: gaugeR,
            includeStem: true,
            lod,
            style,
          });
          builder.addPart({
            partId: 'bin-steampunk-gauge-housing',
            parentId: 'shell',
            label: 'Victorian Brass Pneumatic Gauge Housing',
            materialSlot: 'metal',
            material: metalMat,
            mesh: translateMesh(gauge.housingMesh, 0, gaugeY, outerR - 0.004),
          });
          builder.addPart({
            partId: 'bin-steampunk-gauge-dial',
            parentId: 'bin-steampunk-gauge-housing',
            label: 'Victorian Pneumatic Gauge Dial',
            materialSlot: 'gauge',
            material: createSteampunkMaterial('gauge-dial'),
            mesh: translateMesh(gauge.dialMesh, 0, gaugeY, outerR - 0.004),
          });
        }

        const pipeOutX = outerR + 0.024;
        const pipeY0 = plinthH + (bodyTopY - plinthH) * 0.2;
        const pipeY1 = plinthH + (bodyTopY - plinthH) * 0.8;
        builder.addPart({
          partId: 'bin-steampunk-pipe',
          parentId: 'shell',
          label: 'Burnished Copper Pneumatic Bypass Pipe',
          materialSlot: 'shell',
          material: shellMat,
          mesh: buildTubeComponent({
            points: [
              [outerR - 0.004, pipeY0, 0],
              [pipeOutX, pipeY0, 0],
              [pipeOutX, pipeY1, 0],
              [outerR - 0.004, pipeY1, 0],
            ],
            pipeRadiusMeters: 0.01,
            addEndCollars: true,
            lod,
            style,
          }),
        });
        builder.addPart({
          partId: 'bin-steampunk-valve',
          parentId: 'bin-steampunk-pipe',
          label: 'Crimson Pneumatic Release Valve',
          materialSlot: 'valve',
          material: createSteampunkMaterial('valve-crimson'),
          mesh: translateMesh(
            buildValveComponent({
              radiusMeters: clamp(outerR * 0.22, 0.032, 0.056),
              orientation: 'yz',
              lod,
              style,
            }),
            pipeOutX + 0.014,
            gaugeY,
            0,
          ),
        });
      }
    }

    // Rolled top rim collar
    const rimH = 0.024;
    const rimMesh = mergeMeshes([
      buildRevolutionSurfaceMesh({
        profile: [
          { y: bodyTopY - 0.008, radius: outerR + 0.01 },
          { y: bodyTopY + rimH, radius: outerR + 0.01 },
        ],
        radialSegments: radialSegs,
        capBottom: false,
        capTop: false,
      }),
      buildRevolutionSurfaceMesh({
        profile: [
          { y: bodyTopY - 0.008, radius: innerR },
          { y: bodyTopY + rimH, radius: innerR },
        ],
        radialSegments: radialSegs,
        invertNormals: true,
        capBottom: false,
        capTop: false,
      }),
      buildAnnularRimMesh({
        yMeters: bodyTopY + rimH,
        innerRadiusMeters: innerR,
        outerRadiusMeters: outerR + 0.01,
        radialSegments: radialSegs,
        normalY: 1,
      }),
      buildAnnularRimMesh({
        yMeters: bodyTopY - 0.008,
        innerRadiusMeters: outerR,
        outerRadiusMeters: outerR + 0.01,
        radialSegments: radialSegs,
        normalY: -1,
      }),
    ]);

    builder.addPart({
      partId: 'rim',
      parentId: 'shell',
      label: 'Top Collar Rim',
      materialSlot: 'lid',
      material: lidMat,
      mesh: rimMesh,
    });

    // Optional inner liner bag cleanly bounded inside cavity
    if (p.hasLiner) {
      const linerOuterR = Math.max(0.03, innerR - 0.006);
      const linerInnerR = Math.max(0.024, linerOuterR - 0.004);
      const linerTopY = bodyTopY + rimH + 0.004;
      const linerMesh = mergeMeshes([
        buildRevolutionSurfaceMesh({
          profile: [
            { y: floorTopY + 0.004, radius: linerOuterR * 0.9 },
            { y: (floorTopY + linerTopY) * 0.5, radius: linerOuterR * 0.95 },
            { y: linerTopY, radius: linerOuterR },
          ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: false,
        }),
        buildRevolutionSurfaceMesh({
          profile: [
            { y: floorTopY + 0.008, radius: linerInnerR * 0.88 },
            { y: linerTopY, radius: linerInnerR },
          ],
          radialSegments: radialSegs,
          invertNormals: true,
          capBottom: true,
          capTop: false,
        }),
        buildAnnularRimMesh({
          yMeters: linerTopY,
          innerRadiusMeters: linerInnerR,
          outerRadiusMeters: linerOuterR,
          radialSegments: radialSegs,
          normalY: 1,
        }),
      ]);
      builder.addPart({
        partId: 'liner',
        parentId: 'shell',
        label: 'Inner Trash Liner',
        materialSlot: 'liner',
        material: linerMat,
        mesh: linerMesh,
      });
    }

    // Lid options: swing domed canopy hood or hinged flat/crowned lid
    if (p.lidStyle === 'swing') {
      const hoodBottomY = bodyTopY + rimH;
      const domeBaseY = hoodBottomY + lidReserve * 0.55;
      const domeTopY = p.heightMeters;
      const hoodPosts: MeshData[] = [];
      const postW = Math.max(0.026, outerR * 0.16);
      // Side canopy pillars framing the front/rear throw-in opening
      hoodPosts.push(
        buildBox(postW, domeBaseY - hoodBottomY + 0.01, postW * 1.4, -outerR + postW * 0.5, hoodBottomY, 0, bevel * 0.5, lod, style),
        buildBox(postW, domeBaseY - hoodBottomY + 0.01, postW * 1.4, outerR - postW * 0.5, hoodBottomY, 0, bevel * 0.5, lod, style),
      );
      // Domed rain cap
      const domeProfile: RadialProfilePoint[] = [];
      const steps = lod === 2 ? 3 : 6;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const a = t * Math.PI * 0.5;
        domeProfile.push({
          y: domeBaseY + Math.sin(a) * (domeTopY - domeBaseY),
          radius: Math.max(0.008, (outerR + 0.012) * Math.cos(a)),
        });
      }
      hoodPosts.push(
        buildRevolutionSurfaceMesh({
          profile: domeProfile,
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
      );
      // Subtle angled swing flap suspended under dome
      const flap = rotateMeshEulerXYZ(
        buildBox(outerR * 1.15, lidReserve * 0.42, 0.012, 0, -lidReserve * 0.21, 0, 0.002, lod, style),
        degreesToRadians(14),
        0,
        0,
      );
      hoodPosts.push(translateMesh(flap, 0, domeBaseY, 0));

      builder.addPart({
        partId: 'lid',
        parentId: 'shell',
        label: 'Domed Swing Canopy',
        materialSlot: 'lid',
        material: lidMat,
        mesh: mergeMeshes(hoodPosts),
      });
    } else if (p.lidStyle === 'hinged') {
      const hingeY = bodyTopY + rimH;
      const hingeZ = -outerR - 0.005;
      const lidH = Math.max(0.022, lidReserve);
      const rawLid = mergeMeshes([
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: outerR + 0.014 },
            { y: lidH * 0.65, radius: outerR + 0.014 },
            { y: lidH, radius: outerR * 0.88 },
          ],
          radialSegments: radialSegs,
          capBottom: true,
          capTop: true,
        }),
        // Front grab handle lip
        buildBox(0.09, 0.014, 0.028, 0, lidH * 0.45, outerR + 0.018, 0.002, lod, style),
      ]);
      const shifted = translateMesh(rawLid, 0, 0, -hingeZ);
      const rotated = rotateMeshEulerXYZ(shifted, -degreesToRadians(p.lidAngleDegrees), 0, 0);
      const placedLid = translateMesh(rotated, 0, hingeY, hingeZ);

      builder.addPart({
        partId: 'lid',
        parentId: 'shell',
        label: 'Hinged Lid',
        materialSlot: 'lid',
        material: lidMat,
        pivot: [0, hingeY, hingeZ],
        mesh: placedLid,
      });

      // Rear metal hinge knuckle
      builder.addPart({
        partId: 'lid-hinge',
        parentId: 'shell',
        label: 'Rear Lid Hinge',
        materialSlot: 'metal',
        material: metalMat,
        mesh: buildBox(0.07, 0.024, 0.022, 0, hingeY - 0.012, hingeZ, 0.002, lod, style),
      });
    }

    const rSupport = innerR * 0.72;
    builder.addSupportSurface({
      id: 'interior-bottom',
      polygon: [
        [-rSupport, floorTopY, -rSupport],
        [rSupport, floorTopY, -rSupport],
        [rSupport, floorTopY, rSupport],
        [-rSupport, floorTopY, rSupport],
      ],
      normal: [0, 1, 0],
      elevationMeters: floorTopY,
    });
    builder.addGroundContact([-outerR * 0.7, 0, -outerR * 0.7]);
    builder.addGroundContact([outerR * 0.7, 0, -outerR * 0.7]);
    builder.addGroundContact([outerR * 0.7, 0, outerR * 0.7]);
    builder.addGroundContact([-outerR * 0.7, 0, outerR * 0.7]);
  } else {
    // Rectangular or Mounted variant (both share hollow rectangular box construction)
    const isMounted = p.variant === 'mounted';
    const slots = isMounted ? 1 : p.slotCount;
    const baseY = isMounted ? p.mountHeightMeters : 0.032;
    const bodyTopY = Math.max(baseY + 0.16, p.heightMeters - lidReserve);
    const bodyH = bodyTopY - baseY;
    const floorTopY = baseY + wall;
    const halfW = p.widthMeters * 0.5;
    const halfD = p.depthMeters * 0.5;
    const zOffset = isMounted ? 0.055 : 0; // Offset forward from mounting post on mounted variant

    const shellParts: MeshData[] = [
      // Bottom floor slab
      buildBox(p.widthMeters, wall, p.depthMeters, 0, baseY, zOffset, bevel * 0.5, lod, style),
      // Left & Right walls
      buildBox(wall, bodyH - wall, p.depthMeters, -halfW + wall * 0.5, floorTopY, zOffset, bevel * 0.5, lod, style),
      buildBox(wall, bodyH - wall, p.depthMeters, halfW - wall * 0.5, floorTopY, zOffset, bevel * 0.5, lod, style),
      // Front & Back walls
      buildBox(
        p.widthMeters - wall * 2,
        bodyH - wall,
        wall,
        0,
        floorTopY,
        zOffset + halfD - wall * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        p.widthMeters - wall * 2,
        bodyH - wall,
        wall,
        0,
        floorTopY,
        zOffset - halfD + wall * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
    ];

    if (!isMounted) {
      // Recessed plinth pedestal touching Y=0
      shellParts.push(
        buildBox(p.widthMeters - 0.02, baseY, p.depthMeters - 0.02, 0, 0, zOffset, 0.002, lod, style),
      );
    }

    builder.addPart({
      partId: 'shell',
      parentId: null,
      label: isMounted ? 'Mounted Bin Shell' : 'Rectangular Bin Body',
      materialSlot: 'shell',
      material: shellMat,
      mesh: mergeMeshes(shellParts),
    });

    // Compartment dividers for multi-slot selective bins
    const innerTotalW = p.widthMeters - wall * 2;
    const slotInnerW = (innerTotalW - (slots - 1) * wall) / slots;
    for (let s = 1; s < slots; s += 1) {
      const divX = -halfW + wall + s * slotInnerW + (s - 0.5) * wall;
      builder.addPart({
        partId: `divider-${s}`,
        parentId: 'shell',
        label: `Compartment Divider ${s}`,
        materialSlot: 'shell',
        material: shellMat,
        mesh: buildBox(wall, bodyH - wall, p.depthMeters - wall * 2, divX, floorTopY, zOffset, 0, lod, style),
      });
    }

    // Top collar rim frame
    const rimH = 0.024;
    const rimOver = 0.008;
    const rimParts: MeshData[] = [
      buildBox(
        p.widthMeters + rimOver * 2,
        rimH,
        wall + rimOver,
        0,
        bodyTopY,
        zOffset + halfD - (wall - rimOver) * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        p.widthMeters + rimOver * 2,
        rimH,
        wall + rimOver,
        0,
        bodyTopY,
        zOffset - halfD + (wall - rimOver) * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        wall + rimOver,
        rimH,
        p.depthMeters - wall * 2,
        -halfW + (wall - rimOver) * 0.5,
        bodyTopY,
        zOffset,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        wall + rimOver,
        rimH,
        p.depthMeters - wall * 2,
        halfW - (wall - rimOver) * 0.5,
        bodyTopY,
        zOffset,
        bevel * 0.5,
        lod,
        style,
      ),
    ];

    builder.addPart({
      partId: 'rim',
      parentId: 'shell',
      label: 'Top Collar Frame',
      materialSlot: 'lid',
      material: lidMat,
      mesh: mergeMeshes(rimParts),
    });

    if (isRetro && lod < 2) {
      const frontBezel = translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: p.widthMeters + 0.006,
          spanMeters: bodyH + 0.004,
          trimThicknessMeters: 0.013,
          trimDepthMeters: 0.012,
          cornerRadiusMeters: Math.min(p.widthMeters, bodyH) * 0.14,
          orientation: 'xy',
          lod,
          style,
        }),
        0,
        baseY + bodyH * 0.5,
        zOffset + halfD - 0.006,
      );
      builder.addPart({
        partId: 'bin-chrome-bezel',
        parentId: 'shell',
        label: 'Space-Age Chrome Trim',
        materialSlot: 'metal',
        material: metalMat,
        mesh: frontBezel,
      });

      if (isComponentInstanceEnabled(recipe, 'status-lights', true)) {
        const slotCount = Math.round(
          clamp(readComponentParamNumber(recipe, 'status-lights', 'segmentCount', 3), 1, 6),
        );
        const glowStrength = clamp(
          readComponentParamNumber(recipe, 'status-lights', 'emissionStrength', 1.45),
          0.2,
          2.5,
        );
        const glowColor = readComponentParamString(recipe, 'status-lights', 'glowColor', '#ffb347');
        const cluster = buildLightStripComponent({
          orientation: 'vertical',
          slotCount,
          slotLengthMeters: clamp(bodyH * 0.22, 0.055, 0.13),
          slotWidthMeters: 0.01,
          slotDepthMeters: 0.009,
          withChromeSurround: lod === 0,
          lod,
          style,
        });
        const louverY = baseY + bodyH * (slots > 1 ? 0.44 : 0.54);
        const louverZ = zOffset + halfD - 0.002;
        builder.addPart({
          partId: 'bin-amber-recess',
          parentId: 'shell',
          label: 'Front Indicator Recess',
          materialSlot: 'liner',
          material: createRetroFuturistMaterial('dark-recess'),
          mesh: translateMesh(cluster.darkPocketMesh, 0, louverY, louverZ),
        });
        builder.addPart({
          partId: 'bin-amber-lights',
          parentId: 'shell',
          label: 'Front Amber Glow Louvers',
          materialSlot: 'emissive',
          material: {
            ...createRetroFuturistMaterial('amber-glow'),
            baseColor: glowColor,
            emissiveIntensity: glowStrength,
          },
          mesh: translateMesh(cluster.glowLensMesh, 0, louverY, louverZ),
        });
      }
    }

    if (isSteampunk && lod < 2) {
      const brassParts: MeshData[] = [
        translateMesh(
          buildRivetedCornerBracketsMesh({
            widthMeters: p.widthMeters,
            heightMeters: bodyH,
            depthMeters: p.depthMeters,
            yBottomMeters: baseY,
            bracketLengthMeters: clamp(Math.min(p.widthMeters, bodyH) * 0.18, 0.04, 0.1),
            thicknessMeters: 0.005,
          }),
          0,
          0,
          zOffset,
        ),
      ];
      if (isComponentInstanceEnabled(recipe, 'side-gears', true)) {
        const defaultGearR = clamp(Math.min(p.depthMeters * 0.2, bodyH * 0.12), 0.036, 0.068);
        const gearR = clamp(
          readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', defaultGearR),
          0.024,
          0.095,
        );
        const gearT = clamp(
          readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.01),
          0.006,
          0.022,
        );
        const teethCount = Math.round(
          clamp(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10), 6, 36),
        );
        brassParts.push(
          translateMesh(
            buildGearComponent({
              outerRadiusMeters: gearR,
              thicknessMeters: gearT,
              teethCount,
              orientation: 'yz',
              lod,
              style,
            }),
            -halfW - 0.006,
            baseY + bodyH * 0.56,
            zOffset,
          ),
        );
      }
      builder.addPart({
        partId: 'bin-steampunk-brass',
        parentId: 'shell',
        label: 'Victorian Brass Corner Brackets & Gear',
        materialSlot: 'metal',
        material: metalMat,
        mesh: mergeMeshes(brassParts),
      });

      if (isComponentInstanceEnabled(recipe, 'pressure-gauge', true)) {
        const defaultGaugeR = clamp(Math.min(p.widthMeters * 0.14, bodyH * 0.14), 0.028, 0.062);
        const gaugeR = clamp(
          readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', defaultGaugeR),
          0.02,
          0.085,
        );
        const gaugeY = baseY + bodyH * (slots > 1 ? 0.44 : 0.54);
        const gaugeZ = zOffset + halfD - 0.002;
        const gauge = buildAnalogDialComponent({
          radiusMeters: gaugeR,
          includeStem: true,
          lod,
          style,
        });
        builder.addPart({
          partId: 'bin-steampunk-gauge-housing',
          parentId: 'shell',
          label: 'Victorian Brass Pneumatic Gauge Housing',
          materialSlot: 'metal',
          material: metalMat,
          mesh: translateMesh(gauge.housingMesh, 0, gaugeY, gaugeZ),
        });
        builder.addPart({
          partId: 'bin-steampunk-gauge-dial',
          parentId: 'bin-steampunk-gauge-housing',
          label: 'Victorian Pneumatic Gauge Dial',
          materialSlot: 'gauge',
          material: createSteampunkMaterial('gauge-dial'),
          mesh: translateMesh(gauge.dialMesh, 0, gaugeY, gaugeZ),
        });
      }
    }

    // Optional color-coded slot sorting bezels for 2–3 compartment recycling stations
    if (slots > 1) {
      for (let s = 0; s < slots; s += 1) {
        const slotCenterX = -halfW + wall + slotInnerW * 0.5 + s * (slotInnerW + wall);
        const accentColor = SELECTIVE_ACCENT_COLORS[s % SELECTIVE_ACCENT_COLORS.length] ?? '#2364a8';
        const accentMat = buildMaterialSpec(
          'metal-painted',
          accentColor,
          0.36,
          0.25,
          p,
          'horizontal',
          rng.nextInt(1, 9999),
        );
        builder.addPart({
          partId: `slot-badge-${s}`,
          parentId: 'shell',
          label: `Sorting Badge ${s + 1}`,
          materialSlot: 'lid',
          material: accentMat,
          mesh: buildBox(
            slotInnerW * 0.72,
            0.036,
            0.008,
            slotCenterX,
            bodyTopY - 0.08,
            zOffset + halfD + 0.004,
            0.002,
            lod,
            style,
          ),
        });
      }
    }

    // Optional inner liner bags (one per slot, strictly bounded inside each cavity)
    if (p.hasLiner) {
      const linerParts: MeshData[] = [];
      const lt = 0.005;
      const linerD = Math.max(0.04, p.depthMeters - wall * 2 - 0.012);
      const linerH = Math.max(0.08, bodyTopY + rimH - floorTopY - 0.004);
      for (let s = 0; s < slots; s += 1) {
        const cx = -halfW + wall + slotInnerW * 0.5 + s * (slotInnerW + wall);
        const lw = Math.max(0.04, slotInnerW - 0.012);
        linerParts.push(
          buildBox(lw, lt, linerD, cx, floorTopY + 0.002, zOffset, 0, lod, style),
          buildBox(lt, linerH, linerD, cx - lw * 0.5 + lt * 0.5, floorTopY + 0.002, zOffset, 0, lod, style),
          buildBox(lt, linerH, linerD, cx + lw * 0.5 - lt * 0.5, floorTopY + 0.002, zOffset, 0, lod, style),
          buildBox(lw - lt * 2, linerH, lt, cx, floorTopY + 0.002, zOffset + linerD * 0.5 - lt * 0.5, 0, lod, style),
          buildBox(lw - lt * 2, linerH, lt, cx, floorTopY + 0.002, zOffset - linerD * 0.5 + lt * 0.5, 0, lod, style),
        );
      }
      builder.addPart({
        partId: 'liner',
        parentId: 'shell',
        label: 'Inner Trash Liner',
        materialSlot: 'liner',
        material: linerMat,
        mesh: mergeMeshes(linerParts),
      });
    }

    // Mounted steel support post touching Y=0 + dual mounting clamps
    if (isMounted) {
      const postR = 0.032;
      const postZ = zOffset - halfD - postR - 0.016;
      const postH = bodyTopY;
      const flangeR = 0.095;
      const mountParts: MeshData[] = [
        buildRevolutionSurfaceMesh({
          profile: [
            { y: 0, radius: flangeR },
            { y: 0.016, radius: flangeR },
            { y: 0.022, radius: postR * 1.15 },
            { y: postH, radius: postR },
          ],
          radialSegments: resolveCurveSegments(18, lod, style, 8),
          capBottom: true,
          capTop: true,
        }),
      ];
      const postPlaced = translateMesh(mergeMeshes(mountParts), 0, 0, postZ);
      const bracketUpperY = baseY + bodyH * 0.76;
      const bracketLowerY = baseY + bodyH * 0.24;
      const bridgeLen = zOffset - halfD - postZ + 0.01;
      const bracketParts: MeshData[] = [
        postPlaced,
        buildBox(0.06, 0.036, bridgeLen, 0, bracketUpperY, postZ + bridgeLen * 0.5, 0.002, lod, style),
        buildBox(0.06, 0.036, bridgeLen, 0, bracketLowerY, postZ + bridgeLen * 0.5, 0.002, lod, style),
      ];
      builder.addPart({
        partId: 'mount',
        parentId: null,
        label: 'Mounting Post & Brackets',
        materialSlot: 'metal',
        material: metalMat,
        mesh: mergeMeshes(bracketParts),
      });

      builder.addConnector({
        id: 'back-mount',
        type: 'socket',
        position: [0, baseY + bodyH * 0.5, zOffset - halfD],
        rotation: [0, Math.PI, 0],
        normal: [0, 0, -1],
        compatibleTags: ['pole-mount', 'wall-mount', 'street-furniture'],
      });
      builder.addGroundContact([-flangeR * 0.7, 0, postZ - flangeR * 0.7]);
      builder.addGroundContact([flangeR * 0.7, 0, postZ + flangeR * 0.7]);
    } else {
      builder.addGroundContact([-halfW + 0.02, 0, -halfD + 0.02]);
      builder.addGroundContact([halfW - 0.02, 0, -halfD + 0.02]);
      builder.addGroundContact([halfW - 0.02, 0, halfD - 0.02]);
      builder.addGroundContact([-halfW + 0.02, 0, halfD - 0.02]);
    }

    // Rectangular / mounted lid styles
    if (p.lidStyle === 'swing') {
      const hoodBottomY = bodyTopY + rimH;
      const canopyH = Math.max(0.08, p.heightMeters - hoodBottomY);
      const roofThick = 0.024;
      const sideW = Math.max(0.022, wall * 1.4);
      const hoodParts: MeshData[] = [
        // Side cheeks + rear panel leaving open front throw-in slot
        buildBox(sideW, canopyH - roofThick, p.depthMeters + 0.012, -halfW + sideW * 0.5, hoodBottomY, zOffset, bevel * 0.4, lod, style),
        buildBox(sideW, canopyH - roofThick, p.depthMeters + 0.012, halfW - sideW * 0.5, hoodBottomY, zOffset, bevel * 0.4, lod, style),
        buildBox(
          p.widthMeters - sideW * 2,
          canopyH - roofThick,
          wall,
          0,
          hoodBottomY,
          zOffset - halfD + wall * 0.5,
          0,
          lod,
          style,
        ),
        // Overhanging rain canopy roof
        buildBox(
          p.widthMeters + 0.024,
          roofThick,
          p.depthMeters + 0.028,
          0,
          p.heightMeters - roofThick,
          zOffset,
          bevel,
          lod,
          style,
        ),
      ];
      // Swing flap per compartment
      for (let s = 0; s < slots; s += 1) {
        const cx = -halfW + wall + slotInnerW * 0.5 + s * (slotInnerW + wall);
        const rawFlap = buildBox(slotInnerW * 0.84, canopyH * 0.52, 0.012, 0, -canopyH * 0.26, 0, 0.002, lod, style);
        const tilted = rotateMeshEulerXYZ(rawFlap, degreesToRadians(16), 0, 0);
        hoodParts.push(translateMesh(tilted, cx, p.heightMeters - roofThick - 0.008, zOffset + halfD * 0.45));
      }
      builder.addPart({
        partId: 'lid',
        parentId: 'shell',
        label: 'Hooded Swing Canopy',
        materialSlot: 'lid',
        material: lidMat,
        mesh: mergeMeshes(hoodParts),
      });
    } else if (p.lidStyle === 'hinged') {
      const hingeY = bodyTopY + rimH;
      const hingeZ = zOffset - halfD - 0.004;
      const lidH = Math.max(0.022, lidReserve);
      const rawLid = mergeMeshes([
        buildBox(p.widthMeters + 0.02, lidH, p.depthMeters + 0.02, 0, 0, zOffset, bevel, lod, style),
        buildBox(Math.min(0.14, p.widthMeters * 0.35), 0.016, 0.024, 0, lidH * 0.4, zOffset + halfD + 0.018, 0.002, lod, style),
      ]);
      const shifted = translateMesh(rawLid, 0, 0, -hingeZ);
      const rotated = rotateMeshEulerXYZ(shifted, -degreesToRadians(p.lidAngleDegrees), 0, 0);
      const placedLid = translateMesh(rotated, 0, hingeY, hingeZ);

      builder.addPart({
        partId: 'lid',
        parentId: 'shell',
        label: 'Hinged Lid',
        materialSlot: 'lid',
        material: lidMat,
        pivot: [0, hingeY, hingeZ],
        mesh: placedLid,
      });

      builder.addPart({
        partId: 'lid-hinge',
        parentId: 'shell',
        label: 'Rear Lid Hinges',
        materialSlot: 'metal',
        material: metalMat,
        mesh: mergeMeshes([
          buildBox(0.045, 0.022, 0.02, -halfW * 0.55, hingeY - 0.011, hingeZ, 0.002, lod, style),
          buildBox(0.045, 0.022, 0.02, halfW * 0.55, hingeY - 0.011, hingeZ, 0.002, lod, style),
        ]),
      });
    }

    builder.addSupportSurface({
      id: 'interior-bottom',
      polygon: [
        [-halfW + wall, floorTopY, zOffset - halfD + wall],
        [halfW - wall, floorTopY, zOffset - halfD + wall],
        [halfW - wall, floorTopY, zOffset + halfD - wall],
        [-halfW + wall, floorTopY, zOffset + halfD - wall],
      ],
      normal: [0, 1, 0],
      elevationMeters: floorTopY,
    });
  }

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
