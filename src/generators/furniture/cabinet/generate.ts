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
  type VectorTuple,
} from '../../../model/assets/contract';
import {
  CABINET_GENERATOR_ID,
  CABINET_GENERATOR_VERSION,
  computeCabinetLayoutMetrics,
  type CabinetParameters,
} from '../../../model/families/furniture/cabinet';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildExtrudedPanelMesh } from '../../shared/panel';
import {
  buildAmberLightClusterMesh,
  buildChromeBallPullMesh,
  buildChromePerimeterBezelMesh,
  buildTaperedChromeConeFootMesh,
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';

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
  p: CabinetParameters,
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

function buildRectPoly(
  xMin: number,
  xMax: number,
  zMin: number,
  zMax: number,
  y: number,
): readonly VectorTuple[] {
  return [
    [xMin, y, zMin],
    [xMax, y, zMin],
    [xMax, y, zMax],
    [xMin, y, zMax],
  ];
}

export function generateCabinetAsset(
  recipe: AssetRecipe<CabinetParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<CabinetParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.style;
  const builder = createAssemblyBuilder();
  const layout = computeCabinetLayoutMetrics(p);

  const halfW = p.widthMeters * 0.5;
  const halfD = p.depthMeters * 0.5;
  const t = p.panelThicknessMeters;
  const backT = Math.min(0.01, t * 0.45);
  const doorT = Math.min(0.022, t * 0.95);
  const carcassDepth = p.depthMeters - doorT;
  const carcassRearZ = -halfD;
  const carcassFrontZ = halfD - doorT;
  const carcassCenterZ = (carcassRearZ + carcassFrontZ) * 0.5;
  const plinthH = layout.plinthHeightMeters;
  const bevel = lod === 0 ? Math.min(0.004, t * 0.18) : lod === 1 ? 0.002 : 0;

  const mainRng = createComponentRng(
    recipe.seed,
    CABINET_GENERATOR_ID,
    CABINET_GENERATOR_VERSION,
    'cabinet.carcass',
  );
  const isRetroFuturist = style === 'retro-futurist';
  const rawCarcassMat = buildMaterialSpec(
    p.carcassMaterial,
    p.carcassColor,
    p.carcassRoughness,
    p.carcassMaterial.startsWith('metal-') ? 0.65 : 0,
    p,
    'vertical',
    mainRng.nextInt(1, 9999),
  );
  const carcassMat = harmonizeRetroFuturistMaterial(style, 'cream-shell', rawCarcassMat);
  const hwDesc = getMaterialPresetDescriptor(p.hardwareMaterial);
  const rawHardwareMat = buildMaterialSpec(
    p.hardwareMaterial,
    p.hardwareColor,
    hwDesc.defaultRoughness,
    p.hardwareMetalness,
    p,
    'vertical',
    mainRng.nextInt(1, 9999),
  );
  const hardwareMat = harmonizeRetroFuturistMaterial(style, 'chrome-trim', rawHardwareMat);

  // 1. Hollow carcass (side panels, top, bottom, recessed toe-kick plinth or Space-Age splayed chrome cone feet, rear back panel)
  const useRetroConeFeet = isRetroFuturist && plinthH >= 0.04;
  const sideBottomY = useRetroConeFeet ? plinthH : 0;
  const sideHeight = p.heightMeters - sideBottomY;
  const kickInset = Math.min(0.045, carcassDepth * 0.14);
  const carcassParts: MeshData[] = [
    // Left & right carcass sides (above plinth when retro cone feet are used, else flush to Y=0)
    buildBox(t, sideHeight, carcassDepth, -halfW + t * 0.5, sideBottomY, carcassCenterZ, bevel, lod, style),
    buildBox(t, sideHeight, carcassDepth, halfW - t * 0.5, sideBottomY, carcassCenterZ, bevel, lod, style),
    // Bottom floor slab above plinth
    buildBox(layout.innerWidthMeters, t, carcassDepth, 0, plinthH, carcassCenterZ, 0, lod, style),
    // Top roof panel (overhangs door plane cleanly so top surface spans full depth)
    buildBox(p.widthMeters, t, p.depthMeters, 0, p.heightMeters - t, 0, bevel, lod, style),
    // Rear backing panel closing cavity
    buildBox(
      layout.innerWidthMeters + 0.008,
      p.heightMeters - plinthH - t,
      backT,
      0,
      plinthH,
      carcassRearZ + backT * 0.5,
      0,
      lod,
      style,
    ),
  ];

  if (!useRetroConeFeet) {
    carcassParts.push(
      // Recessed front & rear plinth toe-kick touching Y=0
      buildBox(
        layout.innerWidthMeters,
        plinthH,
        t,
        0,
        0,
        carcassFrontZ - kickInset - t * 0.5,
        0,
        lod,
        style,
      ),
      buildBox(
        layout.innerWidthMeters,
        plinthH,
        t,
        0,
        0,
        carcassRearZ + t * 0.5,
        0,
        lod,
        style,
      ),
    );
  }

  // Horizontal divider deck between lower drawer zone and upper door zone
  const innerBottomY = plinthH + t;
  const doorZoneBottomY =
    p.drawerCount > 0 ? innerBottomY + layout.drawerZoneHeightMeters + t : innerBottomY;
  if (p.drawerCount > 0) {
    carcassParts.push(
      buildBox(
        layout.innerWidthMeters,
        t,
        carcassDepth - backT,
        0,
        innerBottomY + layout.drawerZoneHeightMeters,
        carcassCenterZ + backT * 0.5,
        0,
        lod,
        style,
      ),
    );
  }

  builder.addPart({
    partId: 'carcass',
    parentId: null,
    label: 'Cabinet Carcass',
    materialSlot: 'carcass',
    material: carcassMat,
    mesh: mergeMeshes(carcassParts),
  });

  if (useRetroConeFeet) {
    const footTopX = Math.max(0.06, halfW - t * 1.45);
    const footBotX = Math.max(footTopX, halfW - t * 0.75);
    const footFrontZ = carcassFrontZ - Math.max(0.032, t * 1.6);
    const footRearZ = carcassRearZ + Math.max(0.032, t * 1.6);
    const footTopY = plinthH + t * 0.25;
    const footTopR = Math.min(0.024, Math.max(0.013, t * 0.68));
    const footBotR = footTopR * 0.44;
    const feetMeshes: MeshData[] = [
      buildTaperedChromeConeFootMesh({
        topPosition: [-footTopX, footTopY, footFrontZ],
        bottomPosition: [-footBotX, 0, footFrontZ + 0.012],
        topRadiusMeters: footTopR,
        bottomRadiusMeters: footBotR,
        lod,
        style,
      }),
      buildTaperedChromeConeFootMesh({
        topPosition: [footTopX, footTopY, footFrontZ],
        bottomPosition: [footBotX, 0, footFrontZ + 0.012],
        topRadiusMeters: footTopR,
        bottomRadiusMeters: footBotR,
        lod,
        style,
      }),
      buildTaperedChromeConeFootMesh({
        topPosition: [-footTopX, footTopY, footRearZ],
        bottomPosition: [-footBotX, 0, footRearZ - 0.012],
        topRadiusMeters: footTopR,
        bottomRadiusMeters: footBotR,
        lod,
        style,
      }),
      buildTaperedChromeConeFootMesh({
        topPosition: [footTopX, footTopY, footRearZ],
        bottomPosition: [footBotX, 0, footRearZ - 0.012],
        topRadiusMeters: footTopR,
        bottomRadiusMeters: footBotR,
        lod,
        style,
      }),
    ];
    builder.addPart({
      partId: 'cabinet-feet',
      parentId: 'carcass',
      label: 'Space-Age Splayed Chrome Cone Feet',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: mergeMeshes(feetMeshes),
    });
  }

  if (isRetroFuturist && lod < 2) {
    const bodyH = p.heightMeters - sideBottomY;
    const bezelCenterY = sideBottomY + bodyH * 0.5;
    const frontBezel = translateMesh(
      buildChromePerimeterBezelMesh({
        widthMeters: p.widthMeters,
        spanMeters: bodyH,
        trimThicknessMeters: Math.max(0.008, t * 0.36),
        trimDepthMeters: 0.01,
        cornerRadiusMeters: Math.max(0.004, Math.min(0.012, bevel * 2)),
        orientation: 'xy',
        lod,
        style,
      }),
      0,
      bezelCenterY,
      carcassFrontZ - 0.003,
    );
    builder.addPart({
      partId: 'carcass-chrome-bezel',
      parentId: 'carcass',
      label: 'Space-Age Chrome Front Bezel',
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: frontBezel,
    });

    if (carcassDepth >= 0.22 && bodyH >= 0.45) {
      const slotLen = Math.min(0.085, bodyH * 0.14);
      const podY = sideBottomY + bodyH * 0.72;
      const cluster = buildAmberLightClusterMesh({
        orientation: 'vertical',
        slotCount: 3,
        slotLengthMeters: slotLen,
        slotWidthMeters: 0.01,
        slotDepthMeters: 0.007,
        withChromeSurround: true,
        lod,
        style,
      });
      const leftPocket = translateMesh(
        rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, -Math.PI * 0.5, 0),
        -halfW + 0.001,
        podY,
        carcassCenterZ,
      );
      const rightPocket = translateMesh(
        rotateMeshEulerXYZ(cluster.darkPocketMesh, 0, Math.PI * 0.5, 0),
        halfW - 0.001,
        podY,
        carcassCenterZ,
      );
      const leftGlow = translateMesh(
        rotateMeshEulerXYZ(cluster.glowLensMesh, 0, -Math.PI * 0.5, 0),
        -halfW + 0.001,
        podY,
        carcassCenterZ,
      );
      const rightGlow = translateMesh(
        rotateMeshEulerXYZ(cluster.glowLensMesh, 0, Math.PI * 0.5, 0),
        halfW - 0.001,
        podY,
        carcassCenterZ,
      );
      builder.addPart({
        partId: 'carcass-amber-recess',
        parentId: 'carcass',
        label: 'Space-Age Side Louver Pocket',
        materialSlot: 'recess',
        material: createRetroFuturistMaterial('dark-recess'),
        mesh: mergeMeshes([leftPocket, rightPocket]),
      });
      builder.addPart({
        partId: 'carcass-amber-lights',
        parentId: 'carcass',
        label: 'Space-Age Side Amber Glow Louvers',
        materialSlot: 'amber',
        material: createRetroFuturistMaterial('amber-glow'),
        mesh: mergeMeshes([leftGlow, rightGlow]),
      });
    }
  }

  // Top support surface
  builder.addSupportSurface({
    id: 'top',
    polygon: buildRectPoly(-halfW, halfW, -halfD, halfD, p.heightMeters),
    normal: [0, 1, 0],
    elevationMeters: p.heightMeters,
  });

  // 2. Internal shelves inside upper door compartment (shelf-0 .. shelf-(N-1))
  const shelfDepth = Math.max(0.08, carcassDepth - backT - 0.014);
  const shelfCenterZ = carcassRearZ + backT + shelfDepth * 0.5;
  for (let s = 0; s < p.shelfCount; s += 1) {
    const shelfY =
      doorZoneBottomY + layout.shelfGapMeters * (s + 1) + t * s;
    builder.addPart({
      partId: `shelf-${s}`,
      parentId: 'carcass',
      label: `Internal Shelf ${s + 1}`,
      materialSlot: 'carcass',
      material: carcassMat,
      mesh: buildBox(layout.innerWidthMeters - 0.004, t, shelfDepth, 0, shelfY, shelfCenterZ, bevel * 0.5, lod, style),
    });

    builder.addSupportSurface({
      id: `shelf-${s}`,
      polygon: buildRectPoly(
        -halfW + t,
        halfW - t,
        carcassRearZ + backT,
        carcassRearZ + backT + shelfDepth,
        shelfY + t,
      ),
      normal: [0, 1, 0],
      elevationMeters: shelfY + t,
    });
  }

  // 3. Lower sliding drawers (drawer-0 .. drawer-(N-1)) extending smoothly along +Z
  if (p.drawerCount > 0) {
    const maxSlide = Math.max(0.05, (carcassDepth - backT - 0.04) * 0.85);
    const slideZ = clamp(p.drawerExtensionRatio, 0, 0.8) * maxSlide;
    const boxDepth = Math.max(0.1, carcassDepth - backT - 0.032);
    const sideT = 0.014;
    const boxInnerW = Math.max(0.08, layout.innerWidthMeters - 0.024);
    const frontTotalW = p.widthMeters - p.gapMeters * 2;
    const railMeshes: MeshData[] = [];

    for (let d = 0; d < p.drawerCount; d += 1) {
      const drRng = createComponentRng(
        recipe.seed,
        CABINET_GENERATOR_ID,
        CABINET_GENERATOR_VERSION,
        `drawer-${d}`,
      );
      const rawFrontMat = buildMaterialSpec(
        p.frontMaterial,
        p.frontColor,
        p.carcassRoughness,
        p.frontMaterial.startsWith('metal-') ? 0.65 : 0,
        p,
        'horizontal',
        drRng.nextInt(1, 9999),
      );
      const frontMat = harmonizeRetroFuturistMaterial(style, 'orange-accent', rawFrontMat);

      const drawerBottomY =
        innerBottomY + p.gapMeters + d * (layout.singleDrawerHeightMeters + p.gapMeters);
      const faceH = layout.singleDrawerHeightMeters;
      const boxH = Math.max(0.05, faceH - 0.024);
      const frontZ = carcassFrontZ + doorT * 0.5 + slideZ;
      const boxBackZ = carcassFrontZ - boxDepth + slideZ;
      const boxCenterZ = (carcassFrontZ + boxBackZ) * 0.5;

      const drawerMeshes: MeshData[] = [
        // Beveled exterior drawer front face
        buildBox(frontTotalW, faceH, doorT, 0, drawerBottomY, frontZ, bevel, lod, style),
        // Real hollow 4-sided internal drawer box + floor
        buildBox(boxInnerW, 0.012, boxDepth, 0, drawerBottomY + 0.008, boxCenterZ, 0, lod, style),
        buildBox(sideT, boxH, boxDepth, -boxInnerW * 0.5 + sideT * 0.5, drawerBottomY + 0.008, boxCenterZ, 0, lod, style),
        buildBox(sideT, boxH, boxDepth, boxInnerW * 0.5 - sideT * 0.5, drawerBottomY + 0.008, boxCenterZ, 0, lod, style),
        buildBox(boxInnerW - sideT * 2, boxH, sideT, 0, drawerBottomY + 0.008, boxBackZ + sideT * 0.5, 0, lod, style),
      ];

      builder.addPart({
        partId: `drawer-${d}`,
        parentId: 'carcass',
        label: `Lower Drawer ${d + 1}`,
        materialSlot: 'fronts',
        material: frontMat,
        pivot: [0, drawerBottomY, frontZ],
        mesh: mergeMeshes(drawerMeshes),
      });

      // Centered horizontal pull handle (or Space-Age chrome ball pulls) attached to drawer front
      const handleW = Math.min(0.18, frontTotalW * 0.32);
      const handleY = drawerBottomY + faceH * 0.5;
      const handleZ = frontZ + doorT * 0.5;
      const handleMeshes: MeshData[] = isRetroFuturist && lod < 2
        ? (() => {
            const ball = buildChromeBallPullMesh({
              ballRadiusMeters: Math.min(0.014, faceH * 0.14),
              stemLengthMeters: 0.012,
              lod,
              style,
            });
            return frontTotalW >= 0.85
              ? [
                  translateMesh(ball, -frontTotalW * 0.25, handleY, handleZ),
                  translateMesh(ball, frontTotalW * 0.25, handleY, handleZ),
                ]
              : [translateMesh(ball, 0, handleY, handleZ)];
          })()
        : [
            buildBox(handleW, 0.012, 0.012, 0, handleY - 0.006, handleZ + 0.022, 0.002, lod, style),
            buildBox(0.01, 0.01, 0.02, -handleW * 0.38, handleY - 0.005, handleZ + 0.01, 0, lod, style),
            buildBox(0.01, 0.01, 0.02, handleW * 0.38, handleY - 0.005, handleZ + 0.01, 0, lod, style),
          ];
      builder.addPart({
        partId: `handle-drawer-${d}`,
        parentId: `drawer-${d}`,
        label: `Drawer Handle ${d + 1}`,
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(handleMeshes),
      });

      // Metal side slide runner rails at LOD0–1
      if (lod <= 1) {
        const railY = drawerBottomY + boxH * 0.4;
        railMeshes.push(
          buildBox(0.008, 0.022, boxDepth * 0.9, -layout.innerWidthMeters * 0.5 + 0.005, railY, carcassCenterZ, 0, lod, style),
          buildBox(0.008, 0.022, boxDepth * 0.9, layout.innerWidthMeters * 0.5 - 0.005, railY, carcassCenterZ, 0, lod, style),
        );
      }
    }

    if (railMeshes.length > 0) {
      builder.addPart({
        partId: 'drawer-runners',
        parentId: 'carcass',
        label: 'Drawer Runner Rails',
        materialSlot: 'hardware',
        material: hardwareMat,
        mesh: mergeMeshes(railMeshes),
      });
    }
  }

  // 4. Articulated upper hinged doors (door-0 .. door-(N-1)) with side pivots & synchronized handles
  const doorFaceBottomY =
    p.drawerCount > 0 ? doorZoneBottomY - t * 0.5 + p.gapMeters : plinthH + p.gapMeters;
  const doorFaceTopY = p.heightMeters - t - p.gapMeters;
  const doorFaceH = Math.max(0.14, doorFaceTopY - doorFaceBottomY);
  const doorAngleRad = degreesToRadians(p.doorAngleDegrees);
  const leafW = layout.doorLeafWidthMeters;

  for (let i = 0; i < p.doorCount; i += 1) {
    const doorRng = createComponentRng(
      recipe.seed,
      CABINET_GENERATOR_ID,
      CABINET_GENERATOR_VERSION,
      `door-${i}`,
    );
    const rawDoorMat = buildMaterialSpec(
      p.frontMaterial,
      p.frontColor,
      p.carcassRoughness,
      p.frontMaterial.startsWith('metal-') ? 0.65 : 0,
      p,
      'vertical',
      doorRng.nextInt(1, 9999),
    );
    const doorMat = harmonizeRetroFuturistMaterial(style, 'orange-accent', rawDoorMat);

    const leafLeftX = -halfW + p.gapMeters + i * (leafW + p.gapMeters);
    const leafRightX = leafLeftX + leafW;
    // Alternate left/right hinges per pair so double and quad doors open cleanly outward without colliding
    const hingeOnRight = p.doorCount === 1 ? false : i % 2 === 1;
    const pivotX = hingeOnRight ? leafRightX : leafLeftX;
    const pivotZ = carcassFrontZ + doorT * 0.5;
    const signedAngle = hingeOnRight ? doorAngleRad : -doorAngleRad;

    // Build door panel in hinge-local coordinates (hinge at X=0, Z=0)
    const localCenterX = hingeOnRight ? -leafW * 0.5 : leafW * 0.5;
    const doorParts: MeshData[] = [
      buildBox(leafW, doorFaceH, doorT, localCenterX, doorFaceBottomY, 0, bevel, lod, style),
    ];

    // Subtle recessed shaker stile/rail trim on LOD0 for architectural styles (skipped for sleek Space-Age doors)
    if (!isRetroFuturist && lod === 0 && leafW >= 0.22 && doorFaceH >= 0.34) {
      const frameBorder = Math.min(0.048, leafW * 0.16);
      const trimDepth = 0.005;
      const trimZ = doorT * 0.5 + trimDepth * 0.45;
      doorParts.push(
        buildBox(frameBorder, doorFaceH - 0.01, trimDepth, localCenterX - leafW * 0.5 + frameBorder * 0.5 + 0.005, doorFaceBottomY + 0.005, trimZ, 0.001, lod, style),
        buildBox(frameBorder, doorFaceH - 0.01, trimDepth, localCenterX + leafW * 0.5 - frameBorder * 0.5 - 0.005, doorFaceBottomY + 0.005, trimZ, 0.001, lod, style),
        buildBox(leafW - frameBorder * 2 - 0.01, frameBorder, trimDepth, localCenterX, doorFaceBottomY + 0.005, trimZ, 0.001, lod, style),
        buildBox(leafW - frameBorder * 2 - 0.01, frameBorder, trimDepth, localCenterX, doorFaceTopY - frameBorder - 0.005, trimZ, 0.001, lod, style),
      );
    }

    const rotatedDoor = translateMesh(
      rotateMeshEulerXYZ(mergeMeshes(doorParts), 0, signedAngle, 0),
      pivotX,
      0,
      pivotZ,
    );

    builder.addPart({
      partId: `door-${i}`,
      parentId: 'carcass',
      label: `Cabinet Door ${i + 1}`,
      materialSlot: 'fronts',
      material: doorMat,
      pivot: [pivotX, doorFaceBottomY + doorFaceH * 0.5, pivotZ],
      mesh: rotatedDoor,
    });

    // Vertical pull handle (or Space-Age chrome ball pull) on the free-opening edge, rotating identically with its door
    const handleEdgeInset = Math.min(0.042, leafW * 0.18);
    const localHandleX = hingeOnRight ? -leafW + handleEdgeInset : leafW - handleEdgeInset;
    const handleLen = Math.min(0.22, Math.max(0.09, doorFaceH * 0.18));
    const handleBaseY =
      doorFaceBottomY + clamp(doorFaceH * 0.42, 0.06, Math.max(0.06, doorFaceH - handleLen - 0.06));
    const frontFaceZ =
      doorT * 0.5 + (!isRetroFuturist && lod === 0 && leafW >= 0.22 && doorFaceH >= 0.34 ? 0.005 : 0);

    const localHandleParts: MeshData[] = isRetroFuturist && lod < 2
      ? [
          translateMesh(
            buildChromeBallPullMesh({
              ballRadiusMeters: Math.min(0.015, leafW * 0.08),
              stemLengthMeters: 0.013,
              lod,
              style,
            }),
            localHandleX,
            doorFaceBottomY + doorFaceH * 0.5,
            frontFaceZ,
          ),
        ]
      : [
          buildBox(0.012, handleLen, 0.012, localHandleX, handleBaseY, frontFaceZ + 0.022, 0.002, lod, style),
          buildBox(0.01, 0.01, 0.02, localHandleX, handleBaseY + handleLen * 0.14, frontFaceZ + 0.01, 0, lod, style),
          buildBox(0.01, 0.01, 0.02, localHandleX, handleBaseY + handleLen * 0.86 - 0.01, frontFaceZ + 0.01, 0, lod, style),
        ];

    const rotatedHandle = translateMesh(
      rotateMeshEulerXYZ(mergeMeshes(localHandleParts), 0, signedAngle, 0),
      pivotX,
      0,
      pivotZ,
    );

    builder.addPart({
      partId: `handle-${i}`,
      parentId: `door-${i}`,
      label: `Door Handle ${i + 1}`,
      materialSlot: 'hardware',
      material: hardwareMat,
      mesh: rotatedHandle,
    });
  }

  // Modular lateral & wall-back sockets + ground contacts
  builder.addConnector({
    id: 'linear-left',
    type: 'linear',
    position: [-halfW, p.heightMeters * 0.5, 0],
    rotation: [0, -Math.PI * 0.5, 0],
    normal: [-1, 0, 0],
    compatibleTags: ['cabinet-module', 'linear-furniture'],
  });
  builder.addConnector({
    id: 'linear-right',
    type: 'linear',
    position: [halfW, p.heightMeters * 0.5, 0],
    rotation: [0, Math.PI * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['cabinet-module', 'linear-furniture'],
  });
  builder.addConnector({
    id: 'wall-back',
    type: 'surface',
    position: [0, p.heightMeters * 0.5, -halfD],
    rotation: [0, Math.PI, 0],
    normal: [0, 0, -1],
    compatibleTags: ['wall-flush', 'interior-wall'],
  });

  builder.addGroundContact([-halfW + t * 0.5, 0, carcassRearZ + t]);
  builder.addGroundContact([halfW - t * 0.5, 0, carcassRearZ + t]);
  builder.addGroundContact([-halfW + t * 0.5, 0, carcassFrontZ - t]);
  builder.addGroundContact([halfW - t * 0.5, 0, carcassFrontZ - t]);

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
