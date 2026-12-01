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
  computeRefrigeratorLayoutMetrics,
  REFRIGERATOR_GENERATOR_ID,
  REFRIGERATOR_GENERATOR_VERSION,
  type RefrigeratorParameters,
} from '../../../model/families/appliances/refrigerator';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildExtrudedPanelMesh } from '../../shared/panel';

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
    bevelMeters: lod === 2 ? 0 : Math.min(bevel, Math.min(w, h, d) * 0.22),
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
  p: RefrigeratorParameters,
  grainDirection: 'horizontal' | 'vertical',
  tintSeed: number,
  extra?: Partial<Pick<PartMaterialSpec, 'opacity' | 'emissiveIntensity'>>,
): PartMaterialSpec {
  const desc = getMaterialPresetDescriptor(preset);
  const isMetal = desc.category === 'metal' || preset === 'fantasy-ornate';
  return {
    preset,
    baseColor,
    roughness: clamp(roughness, 0.06, 0.96),
    metalness: isMetal ? clamp(metalness, 0, 1) : 0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: 0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection,
    tintSeed,
    ...extra,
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

interface DoorSpec {
  readonly partId: string;
  readonly label: string;
  readonly handleId: string;
  readonly xLeft: number;
  readonly width: number;
  readonly yBottom: number;
  readonly height: number;
  readonly hingeOnRight: boolean;
  readonly includeDispenser: boolean;
}

export function generateRefrigeratorAsset(
  recipe: AssetRecipe<RefrigeratorParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<RefrigeratorParameters> {
  const startMs = performance.now();
  const p = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.style;
  const builder = createAssemblyBuilder();
  const layout = computeRefrigeratorLayoutMetrics(p);

  const halfW = p.widthMeters * 0.5;
  const halfD = p.depthMeters * 0.5;
  const wall = p.wallThicknessMeters;
  const footH = layout.baseFootHeightMeters;
  const doorT = layout.doorThicknessMeters;
  const sealT = 0.012;
  const bodyRearZ = -halfD;
  const bodyFrontZ = halfD - doorT - sealT;
  const bodyDepth = bodyFrontZ - bodyRearZ;
  const bodyCenterZ = (bodyRearZ + bodyFrontZ) * 0.5;
  const bevel = lod === 0 ? 0.008 : lod === 1 ? 0.004 : 0;

  const rng = createComponentRng(
    recipe.seed,
    REFRIGERATOR_GENERATOR_ID,
    REFRIGERATOR_GENERATOR_VERSION,
    'fridge.main',
  );
  const enamelMat = buildMaterialSpec(
    p.enamelMaterial,
    p.enamelColor,
    p.enamelRoughness,
    p.enamelMetalness,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const interiorMat = buildMaterialSpec(
    'plastic-molded',
    p.interiorColor,
    0.26,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const sealMat = buildMaterialSpec(
    'plastic-molded',
    p.sealColor,
    0.78,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const metalDesc = getMaterialPresetDescriptor(p.metalMaterial);
  const metalMat = buildMaterialSpec(
    p.metalMaterial,
    p.metalColor,
    metalDesc.defaultRoughness,
    metalDesc.defaultMetalness,
    p,
    'vertical',
    rng.nextInt(1, 9999),
  );
  const glassMat = buildMaterialSpec(
    'glass-clear',
    '#cde7f2',
    0.08,
    0,
    p,
    'horizontal',
    rng.nextInt(1, 9999),
    { opacity: 0.44 },
  );
  const dispenserPanelMat = buildMaterialSpec(
    'display-glass',
    '#1b222c',
    0.16,
    0,
    p,
    'vertical',
    rng.nextInt(1, 9999),
    { emissiveIntensity: 0.22 },
  );

  // 1. Hollow 5-panel insulated outer shell + leveling feet + lower front toe grille touching Y=0
  const shellH = p.heightMeters - footH;
  const innerBottomY = footH + wall;
  const innerTopY = p.heightMeters - wall;
  const innerH = Math.max(0.2, innerTopY - innerBottomY);
  const innerW = layout.innerWidthMeters;
  const innerDepth = Math.max(0.12, bodyDepth - wall);
  const innerRearZ = bodyRearZ + wall;
  const innerCenterZ = innerRearZ + innerDepth * 0.5;

  const shellParts: MeshData[] = [
    // Bottom insulated slab
    buildBox(p.widthMeters, wall, bodyDepth, 0, footH, bodyCenterZ, bevel * 0.6, lod, style),
    // Top crown slab
    buildBox(p.widthMeters, wall, bodyDepth, 0, innerTopY, bodyCenterZ, bevel, lod, style),
    // Left & right insulated side walls
    buildBox(wall, innerH, bodyDepth, -halfW + wall * 0.5, innerBottomY, bodyCenterZ, bevel * 0.5, lod, style),
    buildBox(wall, innerH, bodyDepth, halfW - wall * 0.5, innerBottomY, bodyCenterZ, bevel * 0.5, lod, style),
    // Rear insulated back wall
    buildBox(innerW, innerH, wall, 0, innerBottomY, bodyRearZ + wall * 0.5, 0, lod, style),
  ];

  // Four rubber leveling feet touching Y=0 + lower front compressor ventilation grille
  const footInsetX = Math.min(0.075, p.widthMeters * 0.12);
  const footInsetZ = Math.min(0.075, bodyDepth * 0.14);
  const footParts: MeshData[] = [
    buildBox(0.055, footH, 0.055, -halfW + footInsetX, 0, bodyRearZ + footInsetZ, 0.002, lod, style),
    buildBox(0.055, footH, 0.055, halfW - footInsetX, 0, bodyRearZ + footInsetZ, 0.002, lod, style),
    buildBox(0.055, footH, 0.055, -halfW + footInsetX, 0, bodyFrontZ - footInsetZ, 0.002, lod, style),
    buildBox(0.055, footH, 0.055, halfW - footInsetX, 0, bodyFrontZ - footInsetZ, 0.002, lod, style),
    // Lower front ventilation kick grille
    buildBox(p.widthMeters - 0.03, footH * 0.85, 0.022, 0, 0.004, bodyFrontZ + 0.005, 0.002, lod, style),
  ];

  builder.addPart({
    partId: 'shell',
    parentId: null,
    label: 'Insulated Cabinet Shell',
    materialSlot: 'enamel',
    material: enamelMat,
    mesh: mergeMeshes(shellParts),
  });
  builder.addPart({
    partId: 'base-feet',
    parentId: 'shell',
    label: 'Leveling Feet & Vent Grille',
    materialSlot: 'seal',
    material: sealMat,
    mesh: mergeMeshes(footParts),
  });

  // Top surface support
  builder.addSupportSurface({
    id: 'top',
    polygon: buildRectPoly(-halfW, halfW, bodyRearZ, bodyFrontZ, p.heightMeters),
    normal: [0, 1, 0],
    elevationMeters: p.heightMeters,
  });

  // 2. Sanitary white interior cavity liner (inset 2mm inside outer shell walls)
  const linerT = 0.008;
  const interiorParts: MeshData[] = [
    buildBox(innerW, linerT, innerDepth, 0, innerBottomY, innerCenterZ, 0, lod, style),
    buildBox(innerW, linerT, innerDepth, 0, innerTopY - linerT, innerCenterZ, 0, lod, style),
    buildBox(linerT, innerH - linerT * 2, innerDepth, -innerW * 0.5 + linerT * 0.5, innerBottomY + linerT, innerCenterZ, 0, lod, style),
    buildBox(linerT, innerH - linerT * 2, innerDepth, innerW * 0.5 - linerT * 0.5, innerBottomY + linerT, innerCenterZ, 0, lod, style),
    buildBox(innerW - linerT * 2, innerH - linerT * 2, linerT, 0, innerBottomY + linerT, innerRearZ + linerT * 0.5, 0, lod, style),
  ];

  // Compartment divider & zone bounds
  const dividerT = Math.max(0.028, wall * 0.85);
  let fridgeXMin = -innerW * 0.5 + linerT;
  let fridgeXMax = innerW * 0.5 - linerT;
  let fridgeYBottom = innerBottomY + linerT;
  let fridgeYTop = innerTopY - linerT;
  let duplexSplitY = innerTopY;
  let sbsSplitX = 0;

  if (p.layout === 'duplex') {
    const freezerH = innerH * p.freezerRatio;
    duplexSplitY = innerTopY - freezerH;
    fridgeYTop = duplexSplitY - dividerT * 0.5;
    builder.addPart({
      partId: 'divider',
      parentId: 'shell',
      label: 'Freezer Horizontal Mullion',
      materialSlot: 'enamel',
      material: enamelMat,
      mesh: buildBox(innerW, dividerT, innerDepth + 0.004, 0, duplexSplitY - dividerT * 0.5, innerCenterZ, 0.002, lod, style),
    });
    // One freezer shelf inside top freezer when tall enough
    if (freezerH >= 0.34) {
      interiorParts.push(
        buildBox(innerW - linerT * 2 - 0.008, 0.012, innerDepth - 0.04, 0, duplexSplitY + freezerH * 0.48, innerCenterZ - 0.01, 0, lod, style),
      );
    }
  } else if (p.layout === 'side-by-side') {
    const freezerInnerW = innerW * p.freezerRatio;
    sbsSplitX = -innerW * 0.5 + freezerInnerW;
    fridgeXMin = sbsSplitX + dividerT * 0.5;
    builder.addPart({
      partId: 'divider',
      parentId: 'shell',
      label: 'Vertical Freezer Mullion',
      materialSlot: 'enamel',
      material: enamelMat,
      mesh: buildBox(dividerT, innerH, innerDepth + 0.004, sbsSplitX, innerBottomY, innerCenterZ, 0.002, lod, style),
    });
    // Add 2 freezer shelves in left freezer bay
    const freezerShelfW = Math.max(0.06, freezerInnerW - dividerT * 0.5 - linerT - 0.01);
    const freezerCx = (-innerW * 0.5 + linerT + sbsSplitX - dividerT * 0.5) * 0.5;
    for (let fs = 1; fs <= 2; fs += 1) {
      const fsy = innerBottomY + innerH * (fs / 3);
      interiorParts.push(
        buildBox(freezerShelfW, 0.012, innerDepth - 0.04, freezerCx, fsy, innerCenterZ - 0.01, 0, lod, style),
      );
    }
  }

  // Lower vegetable crisper drawer bin inside refrigerator compartment
  const fridgeZoneW = Math.max(0.1, fridgeXMax - fridgeXMin);
  const fridgeZoneCx = (fridgeXMin + fridgeXMax) * 0.5;
  const fridgeZoneH = Math.max(0.2, fridgeYTop - fridgeYBottom);
  const crisperH = Math.min(0.18, fridgeZoneH * 0.18);
  if (crisperH >= 0.08 && lod <= 1) {
    const cw = fridgeZoneW - 0.016;
    const cd = innerDepth - 0.045;
    const cz = innerRearZ + linerT + cd * 0.5 + 0.01;
    interiorParts.push(
      buildBox(cw, 0.01, cd, fridgeZoneCx, fridgeYBottom + 0.004, cz, 0, lod, style),
      buildBox(cw, crisperH, 0.012, fridgeZoneCx, fridgeYBottom + 0.004, cz + cd * 0.5 - 0.006, 0.002, lod, style),
      buildBox(0.01, crisperH, cd, fridgeZoneCx - cw * 0.5 + 0.005, fridgeYBottom + 0.004, cz, 0, lod, style),
      buildBox(0.01, crisperH, cd, fridgeZoneCx + cw * 0.5 - 0.005, fridgeYBottom + 0.004, cz, 0, lod, style),
    );
  }

  builder.addPart({
    partId: 'interior-liner',
    parentId: 'shell',
    label: 'Sanitary Interior Liner',
    materialSlot: 'interior',
    material: interiorMat,
    mesh: mergeMeshes(interiorParts),
  });

  // 3. Tempered glass refrigerator shelves (shelf-0 .. shelf-(N-1)) + front trim rails
  const shelfStartY = fridgeYBottom + (crisperH >= 0.08 ? crisperH + 0.015 : 0);
  const shelfSpanH = Math.max(0.12, fridgeYTop - shelfStartY);
  const shelfStepY = shelfSpanH / (p.shelfCount + 1);
  const shelfDepth = Math.max(0.1, innerDepth - 0.045);
  const shelfCenterZ = innerRearZ + linerT + shelfDepth * 0.5;

  for (let s = 0; s < p.shelfCount; s += 1) {
    const sy = shelfStartY + shelfStepY * (s + 1);
    const sw = fridgeZoneW - 0.012;
    builder.addPart({
      partId: `shelf-${s}`,
      parentId: 'shell',
      label: `Glass Shelf ${s + 1}`,
      materialSlot: 'glass',
      material: glassMat,
      mesh: buildBox(sw, 0.01, shelfDepth, fridgeZoneCx, sy, shelfCenterZ, 0.001, lod, style),
    });

    builder.addSupportSurface({
      id: `shelf-${s}`,
      polygon: buildRectPoly(
        fridgeZoneCx - sw * 0.5,
        fridgeZoneCx + sw * 0.5,
        shelfCenterZ - shelfDepth * 0.5,
        shelfCenterZ + shelfDepth * 0.5,
        sy + 0.01,
      ),
      normal: [0, 1, 0],
      elevationMeters: sy + 0.01,
    });
  }

  // 4. Articulated doors (single / duplex / side-by-side) with magnetic gaskets, handles, hinges & optional dispenser
  const doorGap = 0.008;
  const doorSpecs: DoorSpec[] = [];

  if (p.layout === 'single') {
    doorSpecs.push({
      partId: 'fridge-door',
      label: 'Main Refrigerator Door',
      handleId: 'handle-0',
      xLeft: -halfW,
      width: p.widthMeters,
      yBottom: footH + 0.004,
      height: shellH - 0.004,
      hingeOnRight: true,
      includeDispenser: false,
    });
  } else if (p.layout === 'duplex') {
    const lowerDoorTop = duplexSplitY - doorGap * 0.5;
    const upperDoorBottom = duplexSplitY + doorGap * 0.5;
    doorSpecs.push(
      {
        partId: 'fridge-door',
        label: 'Lower Refrigerator Door',
        handleId: 'handle-0',
        xLeft: -halfW,
        width: p.widthMeters,
        yBottom: footH + 0.004,
        height: Math.max(0.25, lowerDoorTop - (footH + 0.004)),
        hingeOnRight: true,
        includeDispenser: false,
      },
      {
        partId: 'freezer-door',
        label: 'Upper Freezer Door',
        handleId: 'handle-1',
        xLeft: -halfW,
        width: p.widthMeters,
        yBottom: upperDoorBottom,
        height: Math.max(0.18, p.heightMeters - upperDoorBottom),
        hingeOnRight: true,
        includeDispenser: false,
      },
    );
  } else {
    const freezerW = layout.freezerLeafWidthMeters;
    const fridgeW = p.widthMeters - doorGap - freezerW;
    doorSpecs.push(
      {
        partId: 'freezer-door',
        label: 'Left Freezer Door',
        handleId: 'handle-0',
        xLeft: -halfW,
        width: freezerW,
        yBottom: footH + 0.004,
        height: shellH - 0.004,
        hingeOnRight: false,
        includeDispenser: p.hasDispenser,
      },
      {
        partId: 'fridge-door',
        label: 'Right Refrigerator Door',
        handleId: 'handle-1',
        xLeft: -halfW + freezerW + doorGap,
        width: fridgeW,
        yBottom: footH + 0.004,
        height: shellH - 0.004,
        hingeOnRight: true,
        includeDispenser: false,
      },
    );
  }

  const doorAngleRad = degreesToRadians(p.doorAngleDegrees);

  for (const spec of doorSpecs) {
    const pivotX = spec.hingeOnRight ? spec.xLeft + spec.width : spec.xLeft;
    const pivotZ = bodyFrontZ + sealT;
    const signedAngle = spec.hingeOnRight ? doorAngleRad : -doorAngleRad;
    const localCx = spec.hingeOnRight ? -spec.width * 0.5 : spec.width * 0.5;

    // Insulated beveled front door slab in hinge-local coordinates
    const doorSlab = buildBox(
      spec.width,
      spec.height,
      doorT,
      localCx,
      spec.yBottom,
      doorT * 0.5,
      bevel * 1.25,
      lod,
      style,
    );
    const placedDoor = translateMesh(
      rotateMeshEulerXYZ(doorSlab, 0, signedAngle, 0),
      pivotX,
      0,
      pivotZ,
    );

    builder.addPart({
      partId: spec.partId,
      parentId: 'shell',
      label: spec.label,
      materialSlot: 'enamel',
      material: enamelMat,
      pivot: [pivotX, spec.yBottom + spec.height * 0.5, pivotZ],
      mesh: placedDoor,
    });

    // Magnetic rubber perimeter gasket frame seated on back of door
    const gBorder = 0.018;
    const gInset = 0.012;
    const gw = Math.max(0.06, spec.width - gInset * 2);
    const gh = Math.max(0.06, spec.height - gInset * 2);
    const gasketParts: MeshData[] = [
      buildBox(gw, gBorder, sealT, localCx, spec.yBottom + gInset, -sealT * 0.5, 0, lod, style),
      buildBox(gw, gBorder, sealT, localCx, spec.yBottom + spec.height - gInset - gBorder, -sealT * 0.5, 0, lod, style),
      buildBox(gBorder, gh - gBorder * 2, sealT, localCx - gw * 0.5 + gBorder * 0.5, spec.yBottom + gInset + gBorder, -sealT * 0.5, 0, lod, style),
      buildBox(gBorder, gh - gBorder * 2, sealT, localCx + gw * 0.5 - gBorder * 0.5, spec.yBottom + gInset + gBorder, -sealT * 0.5, 0, lod, style),
    ];
    const placedGasket = translateMesh(
      rotateMeshEulerXYZ(mergeMeshes(gasketParts), 0, signedAngle, 0),
      pivotX,
      0,
      pivotZ,
    );
    builder.addPart({
      partId: `${spec.partId}-seal`,
      parentId: spec.partId,
      label: `${spec.label} Gasket`,
      materialSlot: 'seal',
      material: sealMat,
      mesh: placedGasket,
    });

    // Door handles transformed rigidly with parent door
    const handleEdgeInset = Math.min(0.048, spec.width * 0.14);
    const localHandleX = spec.hingeOnRight
      ? -spec.width + handleEdgeInset
      : spec.width - handleEdgeInset;
    const handleLen = clamp(spec.height * 0.34, 0.16, 0.58);
    const isUpperFreezer = spec.partId === 'freezer-door' && p.layout === 'duplex';
    const handleBaseY = isUpperFreezer
      ? spec.yBottom + 0.04
      : clamp(spec.yBottom + spec.height * 0.55 - handleLen * 0.5, spec.yBottom + 0.06, spec.yBottom + spec.height - handleLen - 0.05);

    const handleParts: MeshData[] = [];
    if (p.handleStyle === 'bar') {
      const barThick = 0.018;
      handleParts.push(
        buildBox(barThick, handleLen, barThick, localHandleX, handleBaseY, doorT + 0.032, 0.003, lod, style),
      );
      if (lod === 0) {
        handleParts.push(
          buildBox(0.014, 0.016, 0.028, localHandleX, handleBaseY + 0.025, doorT + 0.014, 0.001, lod, style),
          buildBox(0.014, 0.016, 0.028, localHandleX, handleBaseY + handleLen - 0.041, doorT + 0.014, 0.001, lod, style),
        );
      }
    } else if (p.handleStyle === 'recessed') {
      handleParts.push(
        buildBox(0.032, handleLen * 0.72, 0.008, localHandleX, handleBaseY + handleLen * 0.14, doorT + 0.003, 0.002, lod, style),
      );
    } else {
      // Integrated sleek edge trim strip along opening edge
      const lipX = spec.hingeOnRight ? -spec.width + 0.014 : spec.width - 0.014;
      handleParts.push(
        buildBox(0.018, spec.height - 0.02, 0.01, lipX, spec.yBottom + 0.01, doorT + 0.004, 0.002, lod, style),
      );
    }

    const placedHandle = translateMesh(
      rotateMeshEulerXYZ(mergeMeshes(handleParts), 0, signedAngle, 0),
      pivotX,
      0,
      pivotZ,
    );
    builder.addPart({
      partId: spec.handleId,
      parentId: spec.partId,
      label: `${spec.label} Handle`,
      materialSlot: 'metal',
      material: metalMat,
      mesh: placedHandle,
    });

    if (lod === 0) {
      const hingeOffsetX = spec.hingeOnRight ? -0.014 : 0.014;
      const hingeMeshes: MeshData[] = [
        buildBox(0.022, 0.026, 0.018, hingeOffsetX, spec.yBottom + 0.015, 0, 0.001, lod, style),
        buildBox(0.022, 0.026, 0.018, hingeOffsetX, spec.yBottom + spec.height - 0.041, 0, 0.001, lod, style),
      ];
      builder.addPart({
        partId: `${spec.partId}-hinges`,
        parentId: spec.partId,
        label: `${spec.label} Hinges`,
        materialSlot: 'metal',
        material: metalMat,
        mesh: translateMesh(
          rotateMeshEulerXYZ(mergeMeshes(hingeMeshes), 0, signedAngle, 0),
          pivotX,
          0,
          pivotZ,
        ),
      });
    }

    // Optional front water/ice dispenser alcove on side-by-side freezer leaf
    if (spec.includeDispenser) {
      const dispW = Math.min(0.24, spec.width * 0.62);
      const dispH = Math.min(0.32, spec.height * 0.22);
      const dispBottomY = clamp(p.heightMeters * 0.56, spec.yBottom + 0.3, spec.yBottom + spec.height - dispH - 0.12);
      const dispParts: MeshData[] = [
        // Outer dark dispenser bezel frame + recessed cavity backing
        buildBox(dispW, dispH, 0.016, localCx, dispBottomY, doorT + 0.006, 0.003, lod, style),
        // Bottom drip tray ledge
        buildBox(dispW * 0.9, 0.016, 0.036, localCx, dispBottomY + 0.01, doorT + 0.016, 0.002, lod, style),
        // Upper dispenser spout hood
        buildBox(dispW * 0.92, 0.048, 0.026, localCx, dispBottomY + dispH - 0.048, doorT + 0.012, 0.002, lod, style),
      ];
      const placedDispenser = translateMesh(
        rotateMeshEulerXYZ(mergeMeshes(dispParts), 0, signedAngle, 0),
        pivotX,
        0,
        pivotZ,
      );
      builder.addPart({
        partId: 'dispenser-alcove',
        parentId: spec.partId,
        label: 'Water & Ice Dispenser',
        materialSlot: 'seal',
        material: sealMat,
        mesh: placedDispenser,
      });

      // Subtle glowing digital control strip above dispenser
      const panelMesh = translateMesh(
        rotateMeshEulerXYZ(
          buildBox(dispW * 0.8, 0.036, 0.008, localCx, dispBottomY + dispH + 0.012, doorT + 0.006, 0.001, lod, style),
          0,
          signedAngle,
          0,
        ),
        pivotX,
        0,
        pivotZ,
      );
      builder.addPart({
        partId: 'dispenser-display',
        parentId: spec.partId,
        label: 'Dispenser LED Display',
        materialSlot: 'glass',
        material: dispenserPanelMat,
        mesh: panelMesh,
      });
    }
  }

  // Rear ventilation clearance connector + floor contacts
  builder.addConnector({
    id: 'wall-back',
    type: 'surface',
    position: [0, p.heightMeters * 0.5, -halfD - 0.05],
    rotation: [0, Math.PI, 0],
    normal: [0, 0, -1],
    compatibleTags: ['appliance-clearance', 'wall-flush'],
  });

  builder.addGroundContact([-halfW + footInsetX, 0, bodyRearZ + footInsetZ]);
  builder.addGroundContact([halfW - footInsetX, 0, bodyRearZ + footInsetZ]);
  builder.addGroundContact([-halfW + footInsetX, 0, bodyFrontZ - footInsetZ]);
  builder.addGroundContact([halfW - footInsetX, 0, bodyFrontZ - footInsetZ]);

  return builder.build(recipe, extraDiagnostics, Math.max(0.1, performance.now() - startMs));
}
