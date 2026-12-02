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
  BARREL_GENERATOR_ID,
  BARREL_GENERATOR_VERSION,
  sampleBarrelRadius,
  type BarrelParameters,
} from '../../../model/families/containers/barrel';
import { createAssemblyBuilder } from '../../shared/assembly';
import { resolveCurveSegments } from '../../shared/bevel';
import { buildExtrudedPanelMesh } from '../../shared/panel';
import {
  buildAnnularRimMesh,
  buildContouredBandMesh,
  buildCoopedStavesMesh,
  buildRevolutionSurfaceMesh,
  type RadialProfilePoint,
} from '../../shared/revolution';
import {
  buildAmberLightClusterMesh,
  buildChromeBallPullMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';

function buildCirclePolygon(radiusMeters: number, yMeters: number, steps = 16): readonly VectorTuple[] {
  const pts: VectorTuple[] = [];
  for (let i = 0; i < steps; i += 1) {
    const theta = (i / steps) * Math.PI * 2;
    pts.push([Math.cos(theta) * radiusMeters, yMeters, -Math.sin(theta) * radiusMeters]);
  }
  return pts;
}

function computeBandElevations(count: number, heightMeters: number, bandWidthMeters: number): readonly number[] {
  if (count <= 0) return [];
  const margin = Math.max(bandWidthMeters * 0.72, heightMeters * 0.085);
  if (count === 1) {
    return [heightMeters * 0.5];
  }
  if (count === 2) {
    return [heightMeters * 0.32, heightMeters * 0.68];
  }
  if (count === 4) {
    // Traditional coopered placement: two chime hoops near ends + two quarter hoops near the bilge.
    return [
      margin,
      heightMeters * 0.31,
      heightMeters * 0.69,
      heightMeters - margin,
    ];
  }

  const usableSpan = Math.max(0.05, heightMeters - margin * 2);
  const elevations: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    elevations.push(margin + t * usableSpan);
  }
  return elevations;
}

function buildFantasyRivetsForBand(
  yCenter: number,
  radiusAtBand: number,
  bandThickness: number,
  bandWidth: number,
  rivetCount: number,
): MeshData {
  const rivetMeshes: MeshData[] = [];
  const rivetRadius = Math.min(bandWidth * 0.24, Math.max(0.005, bandThickness * 0.95));
  const rivetHeight = Math.max(0.003, bandThickness * 0.55);

  const baseStud = buildRevolutionSurfaceMesh({
    profile: [
      { y: -rivetHeight, radius: rivetRadius * 0.9 },
      { y: -rivetHeight * 0.35, radius: rivetRadius },
      { y: rivetHeight * 0.35, radius: rivetRadius },
      { y: rivetHeight, radius: rivetRadius * 0.55 },
    ],
    radialSegments: 8,
    capBottom: true,
    capTop: true,
    uRepeat: 1,
  });

  for (let i = 0; i < rivetCount; i += 1) {
    const theta = (i / rivetCount) * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const r = radiusAtBand + bandThickness * 0.85;
    const px = r * cosT;
    const pz = -r * sinT;

    rivetMeshes.push(translateMesh(baseStud, px, yCenter, pz));
  }
  return mergeMeshes(rivetMeshes);
}

export function generateBarrelAsset(
  recipe: AssetRecipe<BarrelParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<BarrelParameters> {
  const startTime = typeof performance !== 'undefined' ? performance.now() : 0;
  const p = recipe.parameters;
  const assembly = createAssemblyBuilder();

  // Independent sub-seeds per component so appearance tweaks never change barrel profile or stave layout.
  const stavesRng = createComponentRng(
    recipe.seed,
    BARREL_GENERATOR_ID,
    BARREL_GENERATOR_VERSION,
    'barrel.staves',
  );
  const bodyFinishRng = createComponentRng(
    recipe.seed,
    BARREL_GENERATOR_ID,
    BARREL_GENERATOR_VERSION,
    'materials.body',
  );
  const bandFinishRng = createComponentRng(
    recipe.seed,
    BARREL_GENERATOR_ID,
    BARREL_GENERATOR_VERSION,
    'materials.bands',
  );

  const bodyPreset = getMaterialPresetDescriptor(p.bodyMaterial);
  const bandPreset = getMaterialPresetDescriptor(p.bandMaterial);

  const isRetro = recipe.style === 'retro-futurist';

  const baseBodyMaterial: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyRoughness,
    metalness:
      p.variant === 'metal'
        ? p.bodyMetalness
        : bodyPreset.category === 'metal'
          ? bodyPreset.defaultMetalness
          : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.variant === 'metal' ? p.rustRatio : p.rustRatio * 0.15,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
    tintSeed: bodyFinishRng.seedInt,
  };

  const bodyMaterial: PartMaterialSpec = harmonizeRetroFuturistMaterial(
    recipe.style,
    'cream-shell',
    baseBodyMaterial,
  );
  const lidMaterial: PartMaterialSpec = harmonizeRetroFuturistMaterial(
    recipe.style,
    'orange-accent',
    baseBodyMaterial,
  );

  const interiorMaterial: PartMaterialSpec = harmonizeRetroFuturistMaterial(
    recipe.style,
    'dark-recess',
    {
      ...baseBodyMaterial,
      roughness: Math.min(0.95, baseBodyMaterial.roughness + 0.12),
      wear: Math.min(1, p.wearRatio + 0.2),
      tintSeed: bodyFinishRng.seedInt ^ 0x55aa33,
    },
  );

  const bandMaterial: PartMaterialSpec = harmonizeRetroFuturistMaterial(
    recipe.style,
    'chrome-trim',
    {
      preset: p.bandMaterial,
      baseColor: p.bandColor,
      roughness: p.bandRoughness,
      metalness: p.bandMetalness > 0 ? p.bandMetalness : bandPreset.defaultMetalness,
      textureScale: p.textureScale,
      wear: p.wearRatio,
      rust: p.rustRatio,
      colorVariation: p.colorVariation * 0.35,
      finish: p.variant === 'fantasy' ? 'satin' : p.finish,
      grainDirection: 'horizontal',
      tintSeed: bandFinishRng.seedInt,
    },
  );

  const styleBulgeBoost =
    recipe.style === 'cartoon-cozy' ? 1.04 : recipe.style === 'stylized-hq' ? 1.02 : 1.0;
  const effectiveBulge = Math.min(1.45, p.bulgeRatio * styleBulgeBoost);

  const radiusAtY = (yMeters: number): number =>
    sampleBarrelRadius(yMeters / p.heightMeters, {
      endRadiusMeters: p.endRadiusMeters,
      bulgeRatio: effectiveBulge,
      profileCurve: p.profileCurve,
    });

  const isPs1 = recipe.style === 'retro-ps1';
  const verticalSamples = isPs1
    ? recipe.lod === 0
      ? 6
      : recipe.lod === 1
        ? 4
        : 3
    : recipe.lod === 0
      ? 18
      : recipe.lod === 1
        ? 11
        : 7;
  const radialSegments = isPs1
    ? resolveCurveSegments(p.variant === 'metal' ? 28 : 26, recipe.lod, recipe.style, 8)
    : p.variant === 'metal' || isRetro
      ? resolveCurveSegments(36, recipe.lod, recipe.style, 14)
      : Math.max(
          p.staveCount,
          resolveCurveSegments(Math.max(24, p.staveCount * 2), recipe.lod, recipe.style, 12),
        );

  const outerProfile: RadialProfilePoint[] = [];
  for (let i = 0; i <= verticalSamples; i += 1) {
    const t = i / verticalSamples;
    const y = t * p.heightMeters;
    outerProfile.push({ y, radius: radiusAtY(y) });
  }

  // 1. Primary outer body: 3D coopered staves for wood/fantasy on LOD0/1 (non-PS1, non-retro); smooth revolved shell for metal, retro-futurist, LOD2 & PS1.
  if (p.variant !== 'metal' && recipe.lod < 2 && !isPs1 && !isRetro) {
    const cosmeticJitterScale =
      recipe.style === 'cartoon-cozy'
        ? 0.0042
        : recipe.style === 'stylized-hq'
          ? 0.0028
          : 0.0014;
    const radiusJitterPerStave: number[] = [];
    for (let s = 0; s < p.staveCount; s += 1) {
      radiusJitterPerStave.push((stavesRng.nextFloat() - 0.5) * 2 * cosmeticJitterScale);
    }

    const grooveDepth = Math.min(
      p.wallThicknessMeters * 0.35,
      Math.max(0.0006, p.staveGapMeters * (recipe.style === 'cartoon-cozy' ? 2.1 : 1.4)),
    );

    const stavesMesh = buildCoopedStavesMesh({
      profile: outerProfile,
      staveCount: p.staveCount,
      grooveDepthMeters: grooveDepth,
      grooveWidthRatio: recipe.style === 'cartoon-cozy' ? 0.14 : 0.09,
      radiusJitterPerStave,
    });

    assembly.addPart({
      partId: 'staves',
      parentId: null,
      label: `Coopered Staves (${p.staveCount})`,
      materialSlot: 'shell',
      material: bodyMaterial,
      mesh: stavesMesh,
      pivot: [0, 0, 0],
    });
  } else {
    const shellMesh = buildRevolutionSurfaceMesh({
      profile: outerProfile,
      radialSegments,
      capBottom: false,
      capTop: false,
      uRepeat: p.variant === 'metal' ? 2 : 1,
    });

    assembly.addPart({
      partId: 'shell',
      parentId: null,
      label: isRetro ? 'Space-Age Capsule Shell' : p.variant === 'metal' ? 'Drum Shell' : 'Simplified Barrel Shell',
      materialSlot: 'shell',
      material: bodyMaterial,
      mesh: shellMesh,
      pivot: [0, 0, 0],
    });
  }

  // 2. Bottom base & chime recess sitting flush on Y = 0.
  const bottomRadius = radiusAtY(0);
  const innerBottomRadius = Math.max(0.03, bottomRadius - p.wallThicknessMeters);
  const bottomRecessY = Math.min(p.wallThicknessMeters * 1.1, p.heightMeters * 0.06);

  const bottomOuterRim = buildAnnularRimMesh({
    yMeters: 0,
    innerRadiusMeters: innerBottomRadius,
    outerRadiusMeters: bottomRadius,
    radialSegments,
    normalY: -1,
  });

  const bottomChimeWall = buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: innerBottomRadius },
      { y: bottomRecessY, radius: innerBottomRadius },
    ],
    radialSegments,
    invertNormals: true,
    capTop: true,
    uRepeat: 1,
  });

  assembly.addPart({
    partId: 'bottom',
    parentId: null,
    label: 'Bottom Head & Chime',
    materialSlot: 'shell',
    material: bodyMaterial,
    mesh: mergeMeshes([bottomOuterRim, bottomChimeWall]),
    pivot: [0, 0, 0],
  });

  // 3. Top configuration: closed, open (real interior cavity), or removable (cavity + independent lid).
  const topRadius = radiusAtY(p.heightMeters);
  const innerTopRadius = Math.max(0.03, topRadius - p.wallThicknessMeters);
  const topRimMesh = buildAnnularRimMesh({
    yMeters: p.heightMeters,
    innerRadiusMeters: innerTopRadius,
    outerRadiusMeters: topRadius,
    radialSegments,
    normalY: 1,
  });

  const topRecessDepth = Math.min(p.wallThicknessMeters * 1.4, p.heightMeters * 0.07);
  const innerFloorY = Math.max(bottomRecessY + p.wallThicknessMeters * 0.7, p.wallThicknessMeters * 1.6);

  if (p.topStyle === 'closed') {
    const chimeWall = buildRevolutionSurfaceMesh({
      profile: [
        { y: p.heightMeters - topRecessDepth, radius: innerTopRadius },
        { y: p.heightMeters, radius: innerTopRadius },
      ],
      radialSegments,
      invertNormals: true,
      capBottom: true,
      uRepeat: 1,
    });

    const lidParts: MeshData[] = [topRimMesh, chimeWall];

    // Add bung plug / industrial filler caps on closed barrels (LOD0/1) for authentic silhouette & detail.
    if (recipe.lod < 2) {
      const capY = p.heightMeters - topRecessDepth;
      if (p.variant === 'metal') {
        const largeBung = translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: innerTopRadius * 0.24,
            depthMeters: innerTopRadius * 0.24,
            thicknessMeters: Math.min(0.018, topRecessDepth * 0.85),
            shape: 'round',
            bevelMeters: 0.002,
            lod: recipe.lod,
            style: recipe.style,
            yBottomMeters: capY,
          }),
          innerTopRadius * 0.42,
          0,
          0,
        );
        const ventBung = translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: innerTopRadius * 0.13,
            depthMeters: innerTopRadius * 0.13,
            thicknessMeters: Math.min(0.015, topRecessDepth * 0.75),
            shape: 'round',
            bevelMeters: 0.0015,
            lod: recipe.lod,
            style: recipe.style,
            yBottomMeters: capY,
          }),
          -innerTopRadius * 0.42,
          0,
          0,
        );
        lidParts.push(largeBung, ventBung);
      } else {
        const corkBung = translateMesh(
          buildExtrudedPanelMesh({
            widthMeters: Math.max(0.028, innerTopRadius * 0.2),
            depthMeters: Math.max(0.028, innerTopRadius * 0.2),
            thicknessMeters: Math.min(0.014, topRecessDepth * 0.7),
            shape: 'round',
            bevelMeters: 0.002,
            lod: recipe.lod,
            style: recipe.style,
            yBottomMeters: capY,
          }),
          innerTopRadius * 0.36,
          0,
          innerTopRadius * 0.12,
        );
        lidParts.push(corkBung);
      }
    }

    assembly.addPart({
      partId: 'lid',
      parentId: null,
      label: 'Sealed Top Head',
      materialSlot: 'lid',
      material: lidMaterial,
      mesh: mergeMeshes(lidParts),
      pivot: [0, p.heightMeters, 0],
    });
  } else {
    // Real hollow interior cavity wall following r(y) - wallThicknessMeters down to interior bottom floor!
    const innerProfile: RadialProfilePoint[] = [];
    for (let i = 0; i <= verticalSamples; i += 1) {
      const t = i / verticalSamples;
      const y = innerFloorY + t * (p.heightMeters - innerFloorY);
      const localInnerRadius = Math.max(0.025, radiusAtY(y) - p.wallThicknessMeters);
      innerProfile.push({ y, radius: localInnerRadius });
    }

    const innerCavityMesh = buildRevolutionSurfaceMesh({
      profile: innerProfile,
      radialSegments,
      invertNormals: true,
      capBottom: true,
      capTop: false,
      uRepeat: 1,
    });

    assembly.addPart({
      partId: 'interior',
      parentId: null,
      label: 'Hollow Interior Cavity',
      materialSlot: 'shell',
      material: interiorMaterial,
      mesh: mergeMeshes([topRimMesh, innerCavityMesh]),
      pivot: [0, innerFloorY, 0],
    });

    if (p.topStyle === 'removable') {
      // Independent removable lid resting on the top rim with underside seating lip + cross batten/handle.
      const lidThickness = Math.max(0.016, p.wallThicknessMeters * 0.85);
      const seatDepth = Math.min(0.016, p.wallThicknessMeters * 0.6);
      const lidTopY = p.heightMeters;
      const lidDisc = buildExtrudedPanelMesh({
        widthMeters: topRadius * 2.02,
        depthMeters: topRadius * 2.02,
        thicknessMeters: lidThickness,
        shape: 'round',
        bevelMeters: Math.min(0.004, lidThickness * 0.25),
        lod: recipe.lod,
        style: recipe.style,
        yBottomMeters: lidTopY,
      });

      const lidLip = buildExtrudedPanelMesh({
        widthMeters: (innerTopRadius - 0.002) * 2,
        depthMeters: (innerTopRadius - 0.002) * 2,
        thicknessMeters: seatDepth,
        shape: 'round',
        bevelMeters: 0.002,
        lod: recipe.lod,
        style: recipe.style,
        yBottomMeters: lidTopY - seatDepth,
      });

      const lidMeshes: MeshData[] = [lidDisc, lidLip];
      if (recipe.lod < 2 && !isRetro) {
        const handleWidth = Math.max(0.08, topRadius * 0.72);
        const handleDepth = Math.max(0.026, topRadius * 0.16);
        const handleHeight = Math.max(0.018, lidThickness * 0.9);
        const handleBar = buildExtrudedPanelMesh({
          widthMeters: handleWidth,
          depthMeters: handleDepth,
          thicknessMeters: handleHeight,
          shape: 'rounded-rectangle',
          cornerRadiusMeters: handleDepth * 0.3,
          bevelMeters: 0.002,
          lod: recipe.lod,
          style: recipe.style,
          yBottomMeters: lidTopY + lidThickness,
        });
        lidMeshes.push(handleBar);
      }

      assembly.addPart({
        partId: 'lid',
        parentId: null,
        label: 'Removable Lid',
        materialSlot: 'lid',
        material: lidMaterial,
        mesh: mergeMeshes(lidMeshes),
        pivot: [0, lidTopY, 0],
      });

      if (isRetro && recipe.lod < 2) {
        const knobRaw = buildChromeBallPullMesh({
          ballRadiusMeters: Math.max(0.012, Math.min(0.022, topRadius * 0.095)),
          stemLengthMeters: Math.max(0.01, lidThickness * 0.65),
          lod: recipe.lod,
          style: recipe.style,
        });
        // Rotate -PI/2 around X so knob protrudes upward (+Y) from lid top surface
        const uprightKnob = translateMesh(
          rotateMeshEulerXYZ(knobRaw, -Math.PI * 0.5, 0, 0),
          0,
          lidTopY + lidThickness - 0.001,
          0,
        );
        assembly.addPart({
          partId: 'lid-chrome-pull',
          parentId: 'lid',
          label: 'Space-Age Chrome Lid Knob',
          materialSlot: 'bands',
          material: bandMaterial,
          mesh: uprightKnob,
          pivot: [0, lidTopY + lidThickness, 0],
        });
      }
    }
  }

  // 4. Contoured metal bands/hoops following the exact local barrel curve r(y)!
  const bandElevations = computeBandElevations(p.bandCount, p.heightMeters, p.bandWidthMeters);
  const bandVerticalSamples = isPs1 ? 2 : recipe.lod === 0 ? 4 : recipe.lod === 1 ? 3 : 2;
  const bandStyleBoost = recipe.style === 'cartoon-cozy' ? 1.25 : recipe.style === 'stylized-hq' ? 1.12 : 1.0;

  for (let i = 0; i < bandElevations.length; i += 1) {
    const yCenter = bandElevations[i];
    if (yCenter === undefined) continue;
    const bandIndexStr = String(i + 1).padStart(2, '0');
    const effectiveThickness = p.bandThicknessMeters * bandStyleBoost;
    const bandMesh = buildContouredBandMesh({
      yCenterMeters: yCenter,
      widthMeters: p.bandWidthMeters,
      thicknessMeters: effectiveThickness,
      radialSegments,
      verticalSamples: bandVerticalSamples,
      radiusAtY,
      bevelMeters: isPs1 ? 0 : Math.min(0.003, effectiveThickness * 0.35),
    });

    const bandParts: MeshData[] = [bandMesh];
    if (
      recipe.lod === 0 &&
      !isPs1 &&
      !isRetro &&
      (p.variant === 'fantasy' || (p.variant === 'wood' && recipe.style !== 'realistic-pbr'))
    ) {
      const rivetCount = p.variant === 'fantasy' ? 12 : 8;
      bandParts.push(
        buildFantasyRivetsForBand(
          yCenter,
          radiusAtY(yCenter),
          effectiveThickness,
          p.bandWidthMeters,
          rivetCount,
        ),
      );
    }

    assembly.addPart({
      partId: `band-${bandIndexStr}`,
      parentId: null,
      label: isRetro ? `Chrome Band ${i + 1}` : `Metal Band ${i + 1}`,
      materialSlot: 'bands',
      material: bandMaterial,
      mesh: mergeMeshes(bandParts),
      pivot: [0, yCenter, 0],
    });
  }

  // 4b. Retro-Futurist pressurized 3-slot warm-amber capsule level gauge louvers (LOD0/1)
  if (isRetro && recipe.lod < 2 && p.heightMeters >= 0.32 && bottomRadius >= 0.14) {
    const slotLen = Math.max(0.042, Math.min(0.085, p.heightMeters * 0.12));
    const slotWidth = Math.max(0.007, Math.min(0.011, bottomRadius * 0.042));
    const slotDepth = Math.max(0.008, Math.min(0.012, bottomRadius * 0.046));
    const clearanceHalfY = slotLen * 0.62 + p.bandWidthMeters * 0.65;

    // Pick center height if clear of hoops; otherwise shift cleanly to upper unobstructed quadrant
    let gaugeY = p.heightMeters * 0.5;
    if (bandElevations.some((by) => Math.abs(by - gaugeY) < clearanceHalfY)) {
      gaugeY = p.heightMeters * 0.68;
      if (bandElevations.some((by) => Math.abs(by - gaugeY) < clearanceHalfY)) {
        gaugeY = p.heightMeters * 0.32;
      }
    }

    if (!bandElevations.some((by) => Math.abs(by - gaugeY) < clearanceHalfY * 0.85)) {
      const rGauge = radiusAtY(gaugeY);
      const amber = buildAmberLightClusterMesh({
        orientation: 'vertical',
        slotCount: 3,
        slotLengthMeters: slotLen,
        slotWidthMeters: slotWidth,
        slotDepthMeters: slotDepth,
        spacingMeters: slotWidth * 1.9,
        withChromeSurround: false,
        lod: recipe.lod,
        style: recipe.style,
      });

      const zFront = rGauge - 0.0025;
      const recesses: MeshData[] = [translateMesh(amber.darkPocketMesh, 0, gaugeY, zFront)];
      const glows: MeshData[] = [translateMesh(amber.glowLensMesh, 0, gaugeY, zFront)];
      const bezels: MeshData[] = amber.bezelMesh
        ? [translateMesh(amber.bezelMesh, 0, gaugeY, zFront)]
        : [];

      if (recipe.lod === 0) {
        recesses.push(
          translateMesh(rotateMeshEulerXYZ(amber.darkPocketMesh, 0, Math.PI, 0), 0, gaugeY, -zFront),
        );
        glows.push(
          translateMesh(rotateMeshEulerXYZ(amber.glowLensMesh, 0, Math.PI, 0), 0, gaugeY, -zFront),
        );
        if (amber.bezelMesh) {
          bezels.push(
            translateMesh(rotateMeshEulerXYZ(amber.bezelMesh, 0, Math.PI, 0), 0, gaugeY, -zFront),
          );
        }
      }

      assembly.addPart({
        partId: 'barrel-amber-recess',
        parentId: null,
        label: 'Capsule Level Gauge Recess',
        materialSlot: 'dark-recess',
        material: createRetroFuturistMaterial('dark-recess', {
          tintSeed: bodyFinishRng.seedInt ^ 0x3b1f,
        }),
        mesh: mergeMeshes(recesses),
        pivot: [0, gaugeY, 0],
      });
      assembly.addPart({
        partId: 'barrel-amber-lights',
        parentId: 'barrel-amber-recess',
        label: 'Warm Amber Level Lights',
        materialSlot: 'amber-glow',
        material: createRetroFuturistMaterial('amber-glow', {
          tintSeed: bodyFinishRng.seedInt ^ 0x4c2e,
        }),
        mesh: mergeMeshes(glows),
        pivot: [0, gaugeY, 0],
      });
      if (bezels.length > 0) {
        assembly.addPart({
          partId: 'barrel-amber-bezel',
          parentId: 'barrel-amber-recess',
          label: 'Amber Gauge Chrome Frame',
          materialSlot: 'bands',
          material: bandMaterial,
          mesh: mergeMeshes(bezels),
          pivot: [0, gaugeY, 0],
        });
      }
    }
  }

  // 5. Ground contacts, connectors, and support surfaces per docs/props/specs/barrel.md.
  const contactR = bottomRadius * 0.94;
  assembly.addGroundContact([contactR, 0, 0]);
  assembly.addGroundContact([-contactR, 0, 0]);
  assembly.addGroundContact([0, 0, contactR]);
  assembly.addGroundContact([0, 0, -contactR]);

  assembly.addConnector({
    id: 'stack-bottom',
    type: 'stack',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'barrel-stack', 'pallet'],
    radiusMeters: bottomRadius,
  });

  if (p.topStyle === 'closed') {
    assembly.addConnector({
      id: 'stack-top',
      type: 'stack',
      position: [0, p.heightMeters, 0],
      rotation: [0, 0, 0],
      normal: [0, 1, 0],
      compatibleTags: ['barrel-stack', 'prop-placement'],
      radiusMeters: topRadius,
    });

    assembly.addSupportSurface({
      id: 'lid-top',
      polygon: buildCirclePolygon(innerTopRadius, p.heightMeters - topRecessDepth),
      normal: [0, 1, 0],
      elevationMeters: p.heightMeters - topRecessDepth,
    });
  } else {
    assembly.addConnector({
      id: 'lid-seat',
      type: 'socket',
      position: [0, p.heightMeters, 0],
      rotation: [0, 0, 0],
      normal: [0, 1, 0],
      compatibleTags: ['barrel-lid', 'container-mouth'],
      radiusMeters: innerTopRadius,
    });

    assembly.addSupportSurface({
      id: 'interior-bottom',
      polygon: buildCirclePolygon(Math.max(0.02, radiusAtY(innerFloorY) - p.wallThicknessMeters), innerFloorY),
      normal: [0, 1, 0],
      elevationMeters: innerFloorY,
    });
  }

  const endTime = typeof performance !== 'undefined' ? performance.now() : 0;
  const elapsedMs = Math.max(0.01, Math.round((endTime - startTime) * 100) / 100);

  return assembly.build(recipe, extraDiagnostics, elapsedMs);
}
