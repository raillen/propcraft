import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { createComponentRng } from '../../../core/random/prng';
import {
  getMaterialPresetDescriptor,
  type AssetRecipe,
  type AssetResult,
  type Diagnostic,
  type MeshData,
  type PartMaterialSpec,
  type VectorTuple,
} from '../../../model/assets/contract';
import {
  TABLE_DEFAULT_PARAMETERS,
  TABLE_GENERATOR_ID,
  TABLE_GENERATOR_VERSION,
  type TableParameters,
} from '../../../model/families/furniture/table';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildHollowContourSkirtMesh,
} from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';
import { buildTableBase } from './supports';

function resolveTabletopSupportPolygon(params: TableParameters): readonly VectorTuple[] {
  const halfW = params.widthMeters * 0.5;
  const halfD = params.depthMeters * 0.5;
  const y = params.heightMeters;

  if (params.topShape === 'round' || params.topShape === 'oval') {
    const pts: VectorTuple[] = [];
    const steps = 16;
    for (let i = 0; i < steps; i += 1) {
      const theta = (i / steps) * Math.PI * 2;
      pts.push([Math.cos(theta) * halfW, y, -Math.sin(theta) * halfD]);
    }
    return pts;
  }

  return [
    [-halfW, y, halfD],
    [halfW, y, halfD],
    [halfW, y, -halfD],
    [-halfW, y, -halfD],
  ];
}

export function generateTableAsset(
  recipe: AssetRecipe<TableParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<TableParameters> {
  const startTime = typeof performance !== 'undefined' ? performance.now() : 0;
  const p = recipe.parameters;
  const assembly = createAssemblyBuilder();

  // Independent sub-seeds per component so material/detail changes do not perturb structural topology.
  const topFinishRng = createComponentRng(
    recipe.seed,
    TABLE_GENERATOR_ID,
    TABLE_GENERATOR_VERSION,
    'top.finish',
  );
  const baseFinishRng = createComponentRng(
    recipe.seed,
    TABLE_GENERATOR_ID,
    TABLE_GENERATOR_VERSION,
    'base.finish',
  );
  const hardwareFinishRng = createComponentRng(
    recipe.seed,
    TABLE_GENERATOR_ID,
    TABLE_GENERATOR_VERSION,
    'hardware.finish',
  );

  const topMatPreset = getMaterialPresetDescriptor(p.topMaterial);
  const structureMatPreset = getMaterialPresetDescriptor(p.structureMaterial);
  const hardwareMatPreset = getMaterialPresetDescriptor(p.hardwareMaterial);

  const rawTopMaterial: PartMaterialSpec = {
    preset: p.topMaterial,
    baseColor: p.topColor,
    roughness: p.topRoughness,
    metalness: topMatPreset.category === 'metal' ? topMatPreset.defaultMetalness : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust:
      p.topMaterial === 'metal-oxidized'
        ? Math.max(0.28, p.wearRatio * 0.8)
        : p.topMaterial === 'metal-iron' && p.wearRatio > 0.45
          ? (p.wearRatio - 0.45) * 0.4
          : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: topFinishRng.seedInt,
  };

  const rawStructureMaterial: PartMaterialSpec = {
    preset: p.structureMaterial,
    baseColor: p.structureColor,
    roughness: p.structureRoughness,
    metalness:
      structureMatPreset.category === 'metal'
        ? Math.max(p.structureMetalness, structureMatPreset.defaultMetalness * 0.65)
        : p.structureMetalness,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust:
      p.structureMaterial === 'metal-oxidized'
        ? Math.max(0.25, p.wearRatio)
        : p.structureMaterial === 'metal-iron' && p.wearRatio > 0.45
          ? (p.wearRatio - 0.45) * 0.35
          : 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: baseFinishRng.seedInt,
  };

  const rawHardwareMaterial: PartMaterialSpec = {
    preset: p.hardwareMaterial,
    baseColor: p.hardwareColor,
    roughness: hardwareMatPreset.defaultRoughness,
    metalness: hardwareMatPreset.defaultMetalness,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.7,
    rust: p.hardwareMaterial === 'metal-oxidized' ? Math.max(0.3, p.wearRatio) : p.wearRatio * 0.2,
    colorVariation: p.colorVariation * 0.4,
    finish: p.hardwareMaterial === 'metal-chrome' ? 'gloss' : 'satin',
    grainDirection: 'horizontal',
    tintSeed: hardwareFinishRng.seedInt,
  };

  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isRetroFuturist = designStyle === 'atompunk';
  const isSteampunk = designStyle === 'steampunk';
  const useAquaGlassTop =
    p.topMaterial === 'glass-clear' ||
    p.topShape === 'round' ||
    p.topShape === 'oval' ||
    p.baseStyle === 'pedestal' ||
    p.baseStyle === 'bistro-claw';

  const topOverride = resolveDesignSlotOverride(recipe, 'top');
  const structureOverride = resolveDesignSlotOverride(recipe, 'structure');
  const hardwareOverride = resolveDesignSlotOverride(recipe, 'hardware');

  const topMaterial = harmonizeSteampunkMaterial(
    designStyle,
    topMatPreset.category === 'metal' ? 'burnished-copper' : 'mahogany-wood',
    harmonizeRetroFuturistMaterial(
      designStyle,
      useAquaGlassTop ? 'aqua-glass' : 'cream-shell',
      rawTopMaterial,
      {
        defaultBaseColor: TABLE_DEFAULT_PARAMETERS.topColor,
        defaultWear: TABLE_DEFAULT_PARAMETERS.wearRatio,
        defaultRoughness: TABLE_DEFAULT_PARAMETERS.topRoughness,
        ...(isSteampunk ? {} : { condition, ...(topOverride ? { slotOverride: topOverride } : {}) }),
      },
    ),
    isSteampunk
      ? {
          defaultBaseColor: TABLE_DEFAULT_PARAMETERS.topColor,
          defaultWear: TABLE_DEFAULT_PARAMETERS.wearRatio,
          defaultRoughness: TABLE_DEFAULT_PARAMETERS.topRoughness,
          condition,
          ...(topOverride ? { slotOverride: topOverride } : {}),
        }
      : undefined,
  );
  const structureMaterial = harmonizeSteampunkMaterial(
    designStyle,
    structureMatPreset.category === 'metal' ? 'cast-iron' : 'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawStructureMaterial, {
      defaultBaseColor: TABLE_DEFAULT_PARAMETERS.structureColor,
      defaultWear: TABLE_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: TABLE_DEFAULT_PARAMETERS.structureRoughness,
      ...(isSteampunk ? {} : { condition, ...(structureOverride ? { slotOverride: structureOverride } : {}) }),
    }),
    isSteampunk
      ? {
          defaultBaseColor: TABLE_DEFAULT_PARAMETERS.structureColor,
          defaultWear: TABLE_DEFAULT_PARAMETERS.wearRatio,
          defaultRoughness: TABLE_DEFAULT_PARAMETERS.structureRoughness,
          condition,
          ...(structureOverride ? { slotOverride: structureOverride } : {}),
        }
      : undefined,
  );
  const hardwareMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawHardwareMaterial, {
      defaultBaseColor: TABLE_DEFAULT_PARAMETERS.hardwareColor,
      defaultWear: TABLE_DEFAULT_PARAMETERS.wearRatio * 0.7,
      ...(isSteampunk ? {} : { condition, ...(hardwareOverride ? { slotOverride: hardwareOverride } : {}) }),
    }),
    isSteampunk
      ? {
          defaultBaseColor: TABLE_DEFAULT_PARAMETERS.hardwareColor,
          defaultWear: TABLE_DEFAULT_PARAMETERS.wearRatio * 0.7,
          condition,
          ...(hardwareOverride ? { slotOverride: hardwareOverride } : {}),
        }
      : undefined,
  );

  const legHeightMeters = p.heightMeters - p.topThicknessMeters;

  // Primary tabletop generated via the shared Panel Engine + Bevel Engine.
  const tabletopMesh = buildExtrudedPanelMesh({
    widthMeters: p.widthMeters,
    depthMeters: p.depthMeters,
    thicknessMeters: p.topThicknessMeters,
    shape: p.topShape,
    cornerRadiusMeters: p.topShape === 'rounded-rectangle' ? p.cornerRadiusMeters : 0,
    bevelMeters: p.bevelMeters,
    lod: recipe.lod,
    style,
    designStyle,
    yBottomMeters: legHeightMeters,
  });

  assembly.addPart({
    partId: 'tabletop',
    parentId: null,
    label: 'Tabletop Panel',
    materialSlot: 'top',
    material: topMaterial,
    mesh: tabletopMesh,
    pivot: [0, legHeightMeters, 0],
  });

  // Stamped sheet-metal rolled edge lip on metal folding bar tabletops (LOD0/1)
  if (p.baseStyle === 'folding-x' && topMatPreset.category === 'metal' && recipe.lod < 2) {
    const lipH = Math.min(0.02, Math.max(0.012, p.topThicknessMeters * 0.95));
    const lipMesh = buildHollowContourSkirtMesh({
      widthMeters: Math.max(0.1, p.widthMeters - p.bevelMeters * 0.6),
      depthMeters: Math.max(0.1, p.depthMeters - p.bevelMeters * 0.6),
      heightMeters: lipH,
      wallThicknessMeters: 0.008,
      shape: p.topShape,
      cornerRadiusMeters: p.topShape === 'rounded-rectangle' ? p.cornerRadiusMeters : 0,
      lod: recipe.lod,
      style,
      yBottomMeters: legHeightMeters - lipH,
    });
    assembly.addPart({
      partId: 'tabletop-stamped-lip',
      parentId: 'tabletop',
      label: 'Stamped Sheet-Metal Lip',
      materialSlot: 'top',
      material: topMaterial,
      mesh: lipMesh,
    });
  }

  // Brass or polished-chrome perimeter bezel trim on marble bistro, chrome diner, or retro-futurist tabletops (LOD0/1)
  const needsEdgeBezel =
    !isRetroFuturist &&
    p.hasHardware &&
    recipe.lod < 2 &&
    (p.topMaterial === 'stone-marble' ||
      (p.topMaterial === 'plastic-molded' && p.hardwareMaterial === 'metal-chrome'));
  if (needsEdgeBezel) {
    const bezelHeight = Math.max(0.008, p.topThicknessMeters - p.bevelMeters * 1.1);
    const bezelMesh = buildHollowContourSkirtMesh({
      widthMeters: p.widthMeters + 0.004,
      depthMeters: p.depthMeters + 0.004,
      heightMeters: bezelHeight,
      wallThicknessMeters: 0.004,
      shape: p.topShape,
      cornerRadiusMeters: p.topShape === 'rounded-rectangle' ? p.cornerRadiusMeters + 0.002 : 0,
      lod: recipe.lod,
      style,
      yBottomMeters: legHeightMeters + (p.topThicknessMeters - bezelHeight) * 0.5,
    });
    assembly.addPart({
      partId: 'tabletop-bezel-trim',
      parentId: 'tabletop',
      label: 'Metallic Tabletop Edge Trim',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: bezelMesh,
    });
  }

  assembly.addInternalSocket({
    id: 'body-perimeter',
    ownerPartId: 'tabletop',
    socketType: 'edge',
    position: [0, legHeightMeters + p.topThicknessMeters * 0.5, 0],
    normal: [0, 1, 0],
    tangent: [1, 0, 0],
    usableRadiusMeters: Math.max(p.widthMeters, p.depthMeters) * 0.5,
    compatibleTags: ['perimeter-trim'],
    isRequired: false,
  });

  // Space-Age brushed-chrome perimeter bezel + burnt-orange under-top accent collar & amber indicator louvers
  if (isRetroFuturist && recipe.lod < 2) {
    const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', true);
    const trimWidth = readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.006);
    const trimDepthParam = readComponentParamNumber(recipe, 'perimeter-trim', 'depthMeters', p.topThicknessMeters * 0.72);
    const trimProfile = readComponentParamString(recipe, 'perimeter-trim', 'profile', 'rounded') as 'flat' | 'rounded' | 'beveled';
    const bezelHeight = Math.max(0.008, Math.min(p.topThicknessMeters * 0.95, trimDepthParam));
    const bezelY = legHeightMeters + (p.topThicknessMeters - bezelHeight) * 0.5;
    const isRectLike =
      p.topShape === 'rectangle' ||
      p.topShape === 'square' ||
      p.topShape === 'rounded-rectangle';
    const minSpan = Math.min(p.widthMeters, p.depthMeters);
    const bezelCornerR =
      p.topShape === 'rounded-rectangle'
        ? Math.max(0.014, p.cornerRadiusMeters)
        : Math.min(0.08, minSpan * 0.14);

    if (trimEnabled) {
      const bezelMesh = isRectLike
        ? translateMesh(
            buildPerimeterTrimComponent({
              widthMeters: p.widthMeters + 0.002,
              spanMeters: p.depthMeters + 0.002,
              trimThicknessMeters: Math.max(0.004, Math.min(0.025, trimWidth)),
              trimDepthMeters: bezelHeight,
              cornerRadiusMeters: bezelCornerR,
              profile: trimProfile,
              orientation: 'xz',
              lod: recipe.lod,
              style,
            }),
            0,
            bezelY,
            0,
          )
        : buildHollowContourSkirtMesh({
            widthMeters: p.widthMeters + 0.004,
            depthMeters: p.depthMeters + 0.004,
            heightMeters: bezelHeight,
            wallThicknessMeters: Math.max(0.004, Math.min(0.02, trimWidth)),
            shape: p.topShape,
            cornerRadiusMeters: 0,
            lod: recipe.lod,
            style,
            yBottomMeters: bezelY,
          });

      assembly.addPart({
        partId: 'tabletop-bezel-trim',
        parentId: 'tabletop',
        label: 'Space-Age Chrome Perimeter Bezel',
        materialSlot: 'hardware',
        material: hardwareMaterial,
        mesh: bezelMesh,
      });
    }

    if (p.hasApron || p.baseStyle === 'pedestal' || p.baseStyle === 'bistro-claw') {
      const collarH = Math.min(0.022, legHeightMeters * 0.06);
      const collarMesh = buildHollowContourSkirtMesh({
        widthMeters: Math.max(0.08, p.widthMeters * 0.88),
        depthMeters: Math.max(0.08, p.depthMeters * 0.88),
        heightMeters: collarH,
        wallThicknessMeters: 0.014,
        shape: p.topShape,
        cornerRadiusMeters: bezelCornerR * 0.88,
        lod: recipe.lod,
        style,
        yBottomMeters: legHeightMeters - collarH,
      });
      assembly.addPart({
        partId: 'tabletop-retro-accent',
        parentId: 'tabletop',
        label: 'Retro-Futurist Under-Top Accent Collar',
        materialSlot: 'accent',
        material: createRetroFuturistMaterial('orange-accent'),
        mesh: collarMesh,
      });
    }

    if (
      p.hasHardware &&
      p.hasApron &&
      p.baseStyle === 'four-legs' &&
      isRectLike &&
      p.widthMeters >= 0.55 &&
      p.depthMeters >= 0.45
    ) {
      const apronZ = p.depthMeters * 0.5 - p.legInsetMeters + Math.max(0.018, p.legWidthMeters * 0.36) * 0.5;
      const apronH = Math.min(Math.max(0.045, p.topThicknessMeters * 1.9), legHeightMeters * 0.22);
      const clusterY = legHeightMeters - apronH * 0.5;
      const cluster = buildLightStripComponent({
        orientation: 'vertical',
        slotCount: 3,
        slotLengthMeters: Math.min(0.03, apronH * 0.54),
        slotWidthMeters: 0.008,
        slotDepthMeters: 0.006,
        withChromeSurround: true,
        lod: recipe.lod,
        style,
      });
      const pocketMeshes = [
        translateMesh(cluster.darkPocketMesh, 0, clusterY, apronZ),
        translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI, 0), 0, clusterY, -apronZ),
      ];
      const glowMeshes = [
        translateMesh(cluster.glowLensMesh, 0, clusterY, apronZ),
        translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI, 0), 0, clusterY, -apronZ),
      ];
      assembly.addPart({
        partId: 'tabletop-amber-recess',
        parentId: 'tabletop',
        label: 'Apron Indicator Pocket',
        materialSlot: 'recess',
        material: createRetroFuturistMaterial('dark-recess'),
        mesh: mergeMeshes(pocketMeshes),
      });
      assembly.addPart({
        partId: 'tabletop-amber-lights',
        parentId: 'tabletop',
        label: 'Warm-Amber Indicator Louvers',
        materialSlot: 'amber',
        material: createRetroFuturistMaterial('amber-glow'),
        mesh: mergeMeshes(glowMeshes),
      });
    }
  }

  // Victorian Steampunk riveted brass corner brackets, clockwork apron gears, copper pipe & gauge (LOD0/1)
  if (isSteampunk && recipe.lod < 2) {
    const isRectLike =
      p.topShape === 'rectangle' ||
      p.topShape === 'square' ||
      p.topShape === 'rounded-rectangle';
    const hasSharpCorners =
      p.topShape === 'rectangle' ||
      p.topShape === 'square' ||
      (p.topShape === 'rounded-rectangle' && p.cornerRadiusMeters <= 0.012);
    const trimMeshes: MeshData[] = [];

    if (hasSharpCorners) {
      trimMeshes.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: p.widthMeters,
          heightMeters: p.topThicknessMeters,
          depthMeters: p.depthMeters,
          yBottomMeters: legHeightMeters,
          bracketLengthMeters: Math.min(0.11, Math.min(p.widthMeters, p.depthMeters) * 0.16),
          thicknessMeters: 0.005,
          includeBottom: true,
          includeTop: true,
        }),
      );
    } else {
      const bandH = Math.max(0.01, p.topThicknessMeters * 0.72);
      trimMeshes.push(
        buildHollowContourSkirtMesh({
          widthMeters: p.widthMeters + 0.004,
          depthMeters: p.depthMeters + 0.004,
          heightMeters: bandH,
          wallThicknessMeters: 0.004,
          shape: p.topShape,
          cornerRadiusMeters: p.topShape === 'rounded-rectangle' ? p.cornerRadiusMeters : 0,
          lod: recipe.lod,
          style,
          yBottomMeters: legHeightMeters + (p.topThicknessMeters - bandH) * 0.5,
        }),
      );
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const configuredTeeth = Math.max(6, Math.min(48, Math.round(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10))));
      const configuredGearR = readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', Math.min(0.056, Math.max(0.028, legHeightMeters * 0.085)));
      const gearR = Math.min(0.085, Math.max(0.024, configuredGearR));
      const smallGearR = gearR * 0.64;
      const gearThick = Math.max(0.006, Math.min(0.025, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.009)));
      const gearY = Math.max(gearR + 0.02, legHeightMeters - gearR * 0.78);
      const gearZ = isRectLike
        ? p.depthMeters * 0.5 - Math.min(p.legInsetMeters, p.depthMeters * 0.18) + 0.012
        : p.depthMeters * 0.42;

      const mainGear = buildGearComponent({
        outerRadiusMeters: gearR,
        thicknessMeters: gearThick,
        teethCount: configuredTeeth,
        orientation: 'xy',
        lod: recipe.lod,
        style,
      });
      const mateGear = buildGearComponent({
        outerRadiusMeters: smallGearR,
        thicknessMeters: gearThick * 0.9,
        teethCount: Math.max(6, Math.round(configuredTeeth * 0.7)),
        orientation: 'xy',
        lod: recipe.lod,
        style,
      });
      const mateOffset = (gearR + smallGearR) * 0.88;
      trimMeshes.push(
        translateMesh(mainGear, -mateOffset * 0.45, gearY, gearZ),
        translateMesh(mateGear, mateOffset * 0.55, gearY - gearR * 0.14, gearZ + 0.002),
      );
      if (recipe.lod === 0) {
        trimMeshes.push(
          translateMesh(mainGear, mateOffset * 0.45, gearY, -gearZ),
          translateMesh(mateGear, -mateOffset * 0.55, gearY - gearR * 0.14, -gearZ - 0.002),
        );
      }
    }

    assembly.addPart({
      partId: 'tabletop-steampunk-brass',
      parentId: 'tabletop',
      label: 'Victorian Brass Corner Brackets & Clockwork Gears',
      materialSlot: 'hardware',
      material: hardwareMaterial,
      mesh: mergeMeshes(trimMeshes),
    });

    // Burnished-copper under-apron steam conduit + side brass pressure gauge on larger tables
    if (p.widthMeters >= 0.65 && p.depthMeters >= 0.42) {
      const pipeY = Math.max(0.08, legHeightMeters - 0.045);
      const pipeX = p.widthMeters * 0.5 - Math.min(p.legInsetMeters, 0.12);
      const pipeZ = isRectLike ? p.depthMeters * 0.5 - Math.min(p.legInsetMeters, 0.1) : p.depthMeters * 0.32;
      const pipeMesh = buildTubeComponent({
        points: [
          [-pipeX * 0.72, pipeY, pipeZ],
          [pipeX * 0.72, pipeY, pipeZ],
          [pipeX * 0.72, pipeY, -pipeZ * 0.35],
        ],
        pipeRadiusMeters: 0.009,
        addEndCollars: true,
        lod: recipe.lod,
        style,
      });
      assembly.addPart({
        partId: 'tabletop-steampunk-pipe',
        parentId: 'tabletop',
        label: 'Burnished Copper Apron Steam Pipe',
        materialSlot: 'copper',
        material: createSteampunkMaterial('burnished-copper'),
        mesh: pipeMesh,
      });

      const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
      if (gaugeEnabled) {
        const configuredGaugeR = readComponentParamNumber(
          recipe,
          'pressure-gauge',
          'radiusMeters',
          Math.min(0.036, Math.max(0.022, p.topThicknessMeters * 0.9)),
        );
        const gauge = buildAnalogDialComponent({
          radiusMeters: Math.max(0.018, Math.min(0.06, configuredGaugeR)),
          includeStem: false,
          lod: recipe.lod,
          style,
        });
        const gaugeX = p.widthMeters * 0.5 - Math.min(p.legInsetMeters, 0.1) + 0.004;
        assembly.addPart({
          partId: 'tabletop-steampunk-gauge-housing',
          parentId: 'tabletop',
          label: 'Brass Apron Pressure Gauge Housing',
          materialSlot: 'hardware',
          material: hardwareMaterial,
          mesh: translateMesh(
            rotateMeshEulerXYZ(gauge.housingMesh, 0, Math.PI * 0.5, 0),
            gaugeX,
            pipeY,
            pipeZ * 0.4,
          ),
        });
        assembly.addPart({
          partId: 'tabletop-steampunk-gauge-dial',
          parentId: 'tabletop',
          label: 'Brass Apron Pressure Gauge Dial',
          materialSlot: 'gauge',
          material: createSteampunkMaterial('gauge-dial'),
          mesh: translateMesh(
            rotateMeshEulerXYZ(gauge.dialMesh, 0, Math.PI * 0.5, 0),
            gaugeX,
            pipeY,
            pipeZ * 0.4,
          ),
        });
      }
    }
  }

  // Modular base structure attached to the tabletop underside socket.
  buildTableBase({
    assembly,
    params: p,
    lod: recipe.lod,
    style,
    designStyle,
    seed: recipe.seed,
    legHeightMeters,
    structureMaterial,
    hardwareMaterial,
  });

  // Semantic sockets & support surfaces per docs/props/specs/table.md.
  assembly.addConnector({
    id: 'ground-center',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'ground', 'interior'],
  });

  assembly.addConnector({
    id: 'underside-center',
    type: 'socket',
    position: [0, legHeightMeters, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['table-base', p.baseStyle],
  });

  assembly.addConnector({
    id: 'tabletop-center',
    type: 'surface',
    position: [0, p.heightMeters, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['prop-placement', 'tabletop', 'surface-item'],
  });

  assembly.addSupportSurface({
    id: 'tabletop',
    polygon: resolveTabletopSupportPolygon(p),
    normal: [0, 1, 0],
    elevationMeters: p.heightMeters,
  });

  const endTime = typeof performance !== 'undefined' ? performance.now() : 0;
  const elapsedMs = Math.max(0.01, Math.round((endTime - startTime) * 100) / 100);

  return assembly.build(recipe, extraDiagnostics, elapsedMs);
}
