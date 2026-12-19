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
  VectorTuple,
} from '../../../model/assets/contract';
import {
  COUNTER_DEFAULT_PARAMETERS,
  COUNTER_DRAWER_BANK_HEIGHT_METERS,
  COUNTER_GENERATOR_ID,
  COUNTER_GENERATOR_VERSION,
  COUNTER_RECEPTION_DESK_HEIGHT_METERS,
  COUNTER_WALL_THICKNESS_METERS,
  type CounterFrontStyle,
  type CounterParameters,
} from '../../../model/families/furniture/counter';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import { buildArchPullHandleMesh } from '../../shared/detail-primitives';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildExtrudedPanelMesh,
  buildStrutMesh,
} from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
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
  const raw = buildExtrudedPanelMesh({
    widthMeters: Math.max(0.004, w),
    depthMeters: Math.max(0.004, d),
    thicknessMeters: Math.max(0.004, h),
    shape: 'rectangle',
    bevelMeters: lod === 2 ? 0 : Math.min(bevel, Math.min(w, h, d) * 0.2),
    lod: lod === 2 ? 2 : 1,
    style: lod === 2 ? 'realistic-pbr' : style,
    yBottomMeters: 0,
  });
  return translateMesh(raw, cx, yBottom, cz);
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

/**
 * Builds an architectural front facade treatment spanning `width` centered at X=0,
 * resting from `yBot` to `yBot + height`, protruding cleanly in +Z from `zFace`.
 */
function buildFrontJoinerySpan(
  width: number,
  height: number,
  yBot: number,
  zFace: number,
  frontStyle: CounterFrontStyle,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData[] {
  const parts: MeshData[] = [];
  if (lod === 2 || width < 0.16 || height < 0.18) {
    return parts;
  }

  // Plinth cap molding & upper frieze molding rail across the entire span
  parts.push(
    buildBox(width, 0.016, 0.011, 0, yBot, zFace + 0.0055, 0.002, lod, style),
    buildBox(width, 0.016, 0.011, 0, yBot + height - 0.016, zFace + 0.0055, 0.002, lod, style),
  );

  if (frontStyle === 'smooth') {
    return parts;
  }

  const innerBotY = yBot + 0.022;
  const innerH = Math.max(0.1, height - 0.044);
  const bayCount = width >= 1.85 ? 3 : width >= 1.1 ? 2 : 1;
  const pilasterW = bayCount > 1 ? 0.044 : 0.036;
  const totalPilasters = bayCount + 1;
  const bayW = Math.max(0.12, (width - pilasterW * totalPilasters) / bayCount);

  // Outer and intermediate architectural pilasters with base & capital plinth caps at LOD0
  for (let p = 0; p < totalPilasters; p += 1) {
    const px = -width * 0.5 + pilasterW * 0.5 + p * (bayW + pilasterW);
    parts.push(
      buildBox(pilasterW, innerH, 0.014, px, innerBotY, zFace + 0.007, 0.002, lod, style),
    );
    if (lod === 0) {
      const capH = 0.018;
      parts.push(
        buildBox(pilasterW + 0.01, capH, 0.018, px, innerBotY, zFace + 0.009, 0.002, lod, style),
        buildBox(pilasterW + 0.01, capH, 0.018, px, innerBotY + innerH - capH, zFace + 0.009, 0.002, lod, style),
      );
    }
  }

  for (let b = 0; b < bayCount; b += 1) {
    const bx = -width * 0.5 + pilasterW + bayW * 0.5 + b * (bayW + pilasterW);

    if (frontStyle === 'paneled') {
      // Shaker picture-frame rails + stiles + raised stepped inner molding bead
      const railH = Math.min(0.042, innerH * 0.12);
      const stileW = Math.min(0.042, bayW * 0.16);
      const frameT = 0.013;
      const centerZ = zFace + frameT * 0.5;
      parts.push(
        buildBox(bayW, railH, frameT, bx, innerBotY + innerH - railH, centerZ, 0.002, lod, style),
        buildBox(bayW, railH, frameT, bx, innerBotY, centerZ, 0.002, lod, style),
      );
      const stileH = Math.max(0.04, innerH - railH * 2);
      for (const sx of [-1, 1] as const) {
        parts.push(
          buildBox(
            stileW,
            stileH,
            frameT,
            bx + sx * (bayW * 0.5 - stileW * 0.5),
            innerBotY + railH,
            centerZ,
            0.002,
            lod,
            style,
          ),
        );
      }
      // Subtle raised inner fielded panel inside the shaker frame at LOD0
      if (lod === 0 && bayW > stileW * 2.8 && stileH > 0.12) {
        parts.push(
          buildBox(
            bayW - stileW * 2 - 0.024,
            stileH - 0.024,
            0.007,
            bx,
            innerBotY + railH + 0.012,
            zFace + 0.0035,
            0.003,
            lod,
            style,
          ),
        );
      }
    } else if (frontStyle === 'slatted') {
      // Horizontal perimeter frame rails + crisp spaced bevelled slats
      const capH = 0.024;
      parts.push(
        buildBox(bayW, capH, 0.013, bx, innerBotY + innerH - capH, zFace + 0.0065, 0.002, lod, style),
        buildBox(bayW, capH, 0.013, bx, innerBotY, zFace + 0.0065, 0.002, lod, style),
      );
      const zoneBot = innerBotY + capH + 0.01;
      const zoneH = Math.max(0.06, innerH - capH * 2 - 0.02);
      const slatCount = lod === 0 ? Math.max(4, Math.min(10, Math.round(zoneH / 0.062))) : 4;
      const slatH = Math.min(0.032, (zoneH / slatCount) * 0.62);
      for (let s = 0; s < slatCount; s += 1) {
        const sy = zoneBot + (s + 0.5) * (zoneH / slatCount) - slatH * 0.5;
        parts.push(
          buildBox(bayW - 0.012, slatH, 0.01, bx, sy, zFace + 0.005, 0.002, lod, style),
        );
      }
    } else {
      // 'fluted': Framed bay containing genuine half-round vertical cylindrical reeds
      const capH = 0.026;
      parts.push(
        buildBox(bayW, capH, 0.014, bx, innerBotY + innerH - capH, zFace + 0.007, 0.002, lod, style),
        buildBox(bayW, capH, 0.014, bx, innerBotY, zFace + 0.007, 0.002, lod, style),
      );
      const reedH = Math.max(0.06, innerH - capH * 2);
      const reedBotY = innerBotY + capH;
      const targetCount = lod === 0 ? Math.min(18, Math.max(4, Math.floor(bayW / 0.048))) : Math.min(9, Math.max(3, Math.floor(bayW / 0.09)));
      const pitch = bayW / targetCount;
      const reedDiam = Math.min(0.036, pitch * 0.72);
      for (let f = 0; f < targetCount; f += 1) {
        const fx = bx - bayW * 0.5 + (f + 0.5) * pitch;
        parts.push(
          buildStrutMesh({
            start: [fx, reedBotY, zFace + 0.003],
            end: [fx, reedBotY + reedH, zFace + 0.003],
            widthMeters: reedDiam,
            isRound: true,
            lod: 2,
            style,
          }),
        );
      }
    }
  }

  return parts;
}

/**
 * Builds sculpted cantilevered under-counter corbel gusset supporting overhang ledges.
 */
function buildCorbelBracket(
  x: number,
  yTop: number,
  zWall: number,
  overhang: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const dropH = Math.min(0.16, Math.max(0.08, overhang * 0.72));
  const reachZ = Math.max(0.05, overhang * 0.76);
  const cleatT = 0.022;
  const parts: MeshData[] = [
    // Vertical wall cleat
    buildBox(0.034, dropH, cleatT, x, yTop - dropH, zWall + cleatT * 0.5, 0.002, lod, style),
    // Horizontal top under-counterplate
    buildBox(0.034, 0.02, reachZ, x, yTop - 0.02, zWall + reachZ * 0.5, 0.002, lod, style),
    // Angled diagonal brace strut
    buildStrutMesh({
      start: [x, yTop - dropH + 0.016, zWall + cleatT * 0.6],
      end: [x, yTop - 0.014, zWall + reachZ - 0.012],
      widthMeters: 0.024,
      isRound: false,
      lod: 2,
      style,
    }),
  ];
  return mergeMeshes(parts);
}

/**
 * Builds a turned circular escutcheon flange collar grounded cleanly at local y=0..height.
 */
function buildFlangeCollar(
  baseRadius: number,
  collarRadius: number,
  height: number,
  lod: AssetLod,
): MeshData {
  return buildRevolutionSurfaceMesh({
    profile: [
      { y: 0, radius: baseRadius },
      { y: height * 0.35, radius: baseRadius * 0.92 },
      { y: height * 0.45, radius: collarRadius },
      { y: height, radius: collarRadius * 0.85 },
    ],
    radialSegments: lod === 0 ? 12 : 8,
    capBottom: true,
    capTop: true,
  });
}

export function generateCounterAsset(
  recipe: AssetRecipe<CounterParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<CounterParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const lod = recipe.lod;

  const topSeed = deriveSubSeedInt(recipe.seed, COUNTER_GENERATOR_ID, COUNTER_GENERATOR_VERSION, 'top');
  const bodySeed = deriveSubSeedInt(recipe.seed, COUNTER_GENERATOR_ID, COUNTER_GENERATOR_VERSION, 'body');
  const accentSeed = deriveSubSeedInt(recipe.seed, COUNTER_GENERATOR_ID, COUNTER_GENERATOR_VERSION, 'accent');

  const rawTop: PartMaterialSpec = {
    preset: params.topMaterial,
    baseColor: params.topColor,
    roughness: params.topMaterial === 'stone-marble' ? Math.min(0.32, params.roughness) : params.roughness,
    metalness: params.topMaterial.startsWith('metal-') ? 0.84 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.7,
    rust: params.topMaterial.startsWith('metal-') ? params.wearRatio * 0.15 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'horizontal',
    tintSeed: topSeed,
  };

  const rawBody: PartMaterialSpec = {
    preset: params.bodyMaterial,
    baseColor: params.bodyColor,
    roughness: params.bodyMaterial.startsWith('metal-') ? Math.max(0.28, params.roughness * 0.75) : params.roughness,
    metalness: params.bodyMaterial.startsWith('metal-') ? 0.78 : 0.0,
    textureScale: params.textureScale,
    wear: params.wearRatio,
    rust: params.bodyMaterial.startsWith('metal-') ? params.wearRatio * 0.25 : 0.0,
    colorVariation: params.colorVariation,
    finish: params.finish,
    grainDirection: 'vertical',
    tintSeed: bodySeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: params.accentMaterial,
    baseColor: params.accentColor,
    roughness: params.accentMaterial === 'metal-chrome' ? 0.14 : Math.max(0.22, params.roughness * 0.68),
    metalness: params.accentMaterial === 'metal-chrome' ? 0.95 : 0.88,
    textureScale: params.textureScale,
    wear: params.wearRatio * 0.6,
    rust: params.wearRatio * 0.18,
    colorVariation: params.colorVariation * 0.4,
    finish: params.accentMaterial === 'metal-chrome' ? 'gloss' : params.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const topMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-leather',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawTop, {
      defaultBaseColor: COUNTER_DEFAULT_PARAMETERS.topColor,
      defaultWear: COUNTER_DEFAULT_PARAMETERS.wearRatio * 0.7,
      defaultRoughness: COUNTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'top'),
    }),
    {
      defaultBaseColor: COUNTER_DEFAULT_PARAMETERS.topColor,
      defaultWear: COUNTER_DEFAULT_PARAMETERS.wearRatio * 0.7,
      defaultRoughness: COUNTER_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'top') : undefined,
    },
  );

  const bodyMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'orange-accent', rawBody, {
      defaultBaseColor: COUNTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: COUNTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: COUNTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: COUNTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: COUNTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: COUNTER_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const accentMaterial = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: COUNTER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: COUNTER_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: COUNTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: COUNTER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: COUNTER_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: COUNTER_DEFAULT_PARAMETERS.roughness,
      condition: designStyle === 'steampunk' ? condition : undefined,
      slotOverride: designStyle === 'steampunk' ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const builder = createAssemblyBuilder();

  const totalW = params.widthMeters;
  const totalD = params.depthMeters;
  const totalH = params.heightMeters;
  const topT = params.topThicknessMeters;
  const overhang = params.topOverhangMeters;
  const toeKickH = params.toeKickHeightMeters;
  const wallT = COUNTER_WALL_THICKNESS_METERS;
  const halfW = totalW * 0.5;
  const halfD = totalD * 0.5;
  const isReception = params.counterStyle === 'reception';
  const isLCorner = params.counterStyle === 'l-corner';
  const isWaterfall = params.counterStyle === 'waterfall-island';
  const isAtompunk = designStyle === 'atompunk';

  const bodyD = Math.max(0.24, totalD - overhang);
  const bodyFrontZ = halfD - overhang;
  const bodyCenterZ = (-halfD + bodyFrontZ) * 0.5;
  const workTopY = isReception ? COUNTER_RECEPTION_DESK_HEIGHT_METERS : totalH;
  const carcassTopY = workTopY - topT;
  const carcassH = Math.max(0.2, carcassTopY - toeKickH);
  const bevel = lod === 0 ? 0.004 : lod === 1 ? 0.002 : 0;

  const topParts: MeshData[] = [];
  const bodyParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const glassParts: MeshData[] = [];

  // 1. Recessed toe-kick plinth grounded strictly at Y = 0
  const sideInset = isWaterfall ? topT : 0.015;
  const bodyW = Math.max(0.32, totalW - sideInset * 2);
  const bodyHalfW = bodyW * 0.5;
  const toeInsetSide = isWaterfall ? topT + 0.012 : 0.032;
  const toeInsetFront = 0.04;
  const toeW = Math.max(0.26, totalW - toeInsetSide * 2);
  const toeD = Math.max(0.18, bodyD - toeInsetFront);
  const toeCenterZ = (-halfD + (bodyFrontZ - toeInsetFront)) * 0.5;
  bodyParts.push(
    buildBox(toeW, toeKickH, toeD, 0, 0, toeCenterZ, 0.001, lod, style),
  );

  // Subtle brass/chrome kick-plate molding band on front plinth at LOD0
  if (lod === 0 && (designStyle !== 'neutral' || params.counterStyle === 'bar')) {
    accentParts.push(
      buildBox(
        toeW - 0.02,
        0.024,
        0.004,
        0,
        0.004,
        bodyFrontZ - toeInsetFront + 0.002,
        0.001,
        lod,
        style,
      ),
    );
  }

  // Waterfall Island: full-height mitered countertop stone/slab side cheeks grounded cleanly at Y = 0
  if (isWaterfall) {
    const legRiseH = carcassTopY + 0.002;
    for (const sx of [-1, 1] as const) {
      topParts.push(
        buildBox(
          topT,
          legRiseH,
          totalD,
          sx * (halfW - topT * 0.5),
          0,
          0,
          lod === 2 ? 0 : Math.min(0.006, topT * 0.2),
          lod,
          style,
        ),
      );
      // Subtle floor protective reveal shadow pad under mitered waterfall cheeks (LOD0)
      if (lod === 0) {
        accentParts.push(
          buildBox(topT * 0.65, 0.003, totalD - 0.04, sx * (halfW - topT * 0.5), 0, 0, 0, 2, style),
        );
      }
    }
  }

  // 2. Main open-back carcass (left/right cheeks, bottom floor, front wall, rear upper stretcher, shelves)
  const innerW = bodyW - wallT * 2;
  const innerD = bodyD - wallT;

  // Bottom floor panel above toe-kick
  bodyParts.push(
    buildBox(bodyW, wallT, bodyD, 0, toeKickH, bodyCenterZ, bevel * 0.5, lod, style),
  );
  // Left and right side end panels
  for (const sx of [-1, 1] as const) {
    bodyParts.push(
      buildBox(
        wallT,
        carcassH - wallT,
        bodyD,
        sx * (bodyHalfW - wallT * 0.5),
        toeKickH + wallT,
        bodyCenterZ,
        bevel * 0.5,
        lod,
        style,
      ),
    );
  }
  // Customer-facing front structural wall (+Z)
  bodyParts.push(
    buildBox(
      innerW,
      carcassH - wallT,
      wallT,
      0,
      toeKickH + wallT,
      bodyFrontZ - wallT * 0.5,
      bevel * 0.5,
      lod,
      style,
    ),
  );
  // Top rear stretcher / apron rail directly under countertop
  const innerFloorY = toeKickH + wallT;
  if (lod < 2) {
    bodyParts.push(
      buildBox(
        innerW,
        0.036,
        0.028,
        0,
        carcassTopY - 0.036,
        -halfD + 0.018,
        0.002,
        lod,
        style,
      ),
    );
  }

  // Rear operator storage shelves (open -Z) with optional upper utility drawer bank
  const shelfElevations: number[] = [];
  const drawerReserveH = params.hasDrawerBank ? COUNTER_DRAWER_BANK_HEIGHT_METERS : 0;
  const shelfTopLimitY = carcassTopY - drawerReserveH;
  const availableCavityH = Math.max(0.18, shelfTopLimitY - innerFloorY);
  const shelfT = 0.02;
  const shelfBays = params.shelfCount + 1;
  const shelfSpanD = Math.max(0.14, innerD - 0.02);
  const shelfCenterZ = -halfD + shelfSpanD * 0.5 + 0.004;
  for (let i = 1; i <= params.shelfCount; i += 1) {
    const sy = innerFloorY + (availableCavityH * i) / shelfBays - shelfT * 0.5;
    shelfElevations.push(sy + shelfT);
    bodyParts.push(
      buildBox(innerW - 0.002, shelfT, shelfSpanD, 0, sy, shelfCenterZ, 0.002, lod, style),
    );
    // Raised shelf lip nosing on operator edge
    if (lod === 0) {
      bodyParts.push(
        buildBox(innerW - 0.004, shelfT + 0.008, 0.012, 0, sy - 0.004, -halfD + 0.008, 0.002, lod, style),
      );
    }
  }

  // Rear operator utility drawer bank directly under countertop
  if (params.hasDrawerBank) {
    const deckY = shelfTopLimitY;
    const deckT = 0.02;
    bodyParts.push(
      buildBox(innerW, deckT, innerD - 0.01, 0, deckY, shelfCenterZ, 0.002, lod, style),
    );
    const drawerGap = 0.005;
    const drawerCols = innerW >= 1.55 ? 3 : 2;
    const drawerFaceY = deckY + deckT + drawerGap;
    const drawerFaceH = Math.max(0.06, carcassTopY - drawerFaceY - 0.006);
    const dividerW = 0.018;
    const totalSlotW = innerW - dividerW * (drawerCols - 1) - drawerGap * (drawerCols + 1);
    const drawerFaceW = Math.max(0.18, totalSlotW / drawerCols);
    const drawerFaceZ = -halfD + 0.014;

    for (let d = 1; d < drawerCols; d += 1) {
      const divX = -innerW * 0.5 + d * (innerW / drawerCols);
      bodyParts.push(
        buildBox(dividerW, drawerFaceH + drawerGap, innerD - 0.02, divX, deckY + deckT, shelfCenterZ, 0.001, lod, style),
      );
    }

    for (let c = 0; c < drawerCols; c += 1) {
      const dx = -innerW * 0.5 + drawerGap + drawerFaceW * 0.5 + c * (drawerFaceW + dividerW + drawerGap);
      bodyParts.push(
        buildBox(drawerFaceW, drawerFaceH, 0.02, dx, drawerFaceY, drawerFaceZ, 0.003, lod, style),
      );
      if (lod < 2) {
        const pullW = Math.min(0.16, drawerFaceW * 0.38);
        const pullY = drawerFaceY + drawerFaceH * 0.55;
        const pullZ = drawerFaceZ - 0.01;
        const pull = rotateMeshEulerXYZ(
          buildArchPullHandleMesh({
            spanMeters: pullW,
            projectionMeters: 0.02,
            barRadiusMeters: 0.0048,
            horizontal: true,
            lod: lod === 0 ? 1 : 2,
            style,
          }),
          0,
          Math.PI,
          0,
        );
        accentParts.push(translateMesh(pull, dx, pullY, pullZ));
      }
    }
  }

  // Central vertical cabinet divider for wide counters (>= 1.6 m)
  if (totalW >= 1.6 && lod < 2) {
    bodyParts.push(
      buildBox(
        0.022,
        Math.max(0.16, shelfTopLimitY - innerFloorY),
        innerD - 0.016,
        0,
        innerFloorY,
        shelfCenterZ,
        0.002,
        lod,
        style,
      ),
    );
  }

  // 3. Front architectural joinery (+Z main run; skip the junction portion covered by l-corner wing)
  const wingW = isLCorner ? Math.min(totalD, totalW * 0.55) : 0;
  const frontJoineryW = isLCorner ? Math.max(0.28, bodyW - wingW + sideInset) : bodyW;
  const frontJoineryCenterX = isLCorner ? bodyHalfW - frontJoineryW * 0.5 : 0;
  const mainJoineryParts = buildFrontJoinerySpan(
    frontJoineryW,
    carcassH,
    toeKickH,
    bodyFrontZ,
    params.frontStyle,
    lod,
    style,
  );
  for (const part of mainJoineryParts) {
    bodyParts.push(frontJoineryCenterX === 0 ? part : translateMesh(part, frontJoineryCenterX, 0, 0));
  }

  // 4. Main Countertop Slab + stepped under-lip apron reveal
  const topCornerR = isAtompunk ? Math.min(0.055, totalD * 0.14) : 0;
  topParts.push(
    buildExtrudedPanelMesh({
      widthMeters: totalW,
      depthMeters: totalD,
      thicknessMeters: topT,
      shape: isAtompunk && !isWaterfall && lod < 2 ? 'rounded-rectangle' : 'rectangle',
      cornerRadiusMeters: topCornerR,
      bevelMeters: lod === 2 ? 0 : Math.min(0.007, topT * 0.22),
      lod,
      style,
      designStyle,
      yBottomMeters: carcassTopY,
    }),
  );
  // Subtle recessed under-countertop shadow apron strip
  if (lod < 2) {
    bodyParts.push(
      buildBox(
        isWaterfall ? bodyW : bodyW + 0.008,
        0.016,
        bodyD + Math.min(0.02, overhang * 0.35),
        0,
        carcassTopY - 0.016,
        bodyCenterZ + Math.min(0.01, overhang * 0.17),
        0.002,
        lod,
        style,
      ),
    );
  }

  // Cantilevered under-countertop corbel brackets supporting front overhang (>= 0.08 m)
  if (!isReception && overhang >= 0.08 && lod < 2) {
    const corbelStartX = isLCorner ? -halfW + wingW + 0.14 : -bodyHalfW + (isWaterfall ? 0.12 : 0.16);
    const corbelEndX = bodyHalfW - (isWaterfall ? 0.12 : 0.16);
    if (corbelEndX - corbelStartX >= 0.18) {
      const corbelCount = corbelEndX - corbelStartX >= 1.3 ? 3 : 2;
      for (let c = 0; c < corbelCount; c += 1) {
        const t = c / (corbelCount - 1);
        const cx = corbelStartX + t * (corbelEndX - corbelStartX);
        bodyParts.push(buildCorbelBracket(cx, carcassTopY, bodyFrontZ, overhang, lod, style));
      }
    }
  }

  // 5. Architecture-specific geometry: Reception Riser or genuine Hollow L-Corner Return Wing
  let maxX = halfW;
  const minX = -halfW;
  let maxZ = halfD;

  if (isReception) {
    const riserBotY = workTopY;
    const riserH = Math.max(0.14, totalH - riserBotY);
    const riserTopT = Math.min(0.036, topT);
    const riserWallH = Math.max(0.08, riserH - riserTopT);
    const frontApronT = 0.03;
    const riserDepth = Math.min(0.28, totalD * 0.38);

    // Front modesty riser wall & side privacy cheeks
    bodyParts.push(
      buildBox(
        bodyW,
        riserWallH,
        frontApronT,
        0,
        riserBotY,
        bodyFrontZ - frontApronT * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
    );
    const cheekD = Math.max(0.16, riserDepth - 0.04);
    for (const sx of [-1, 1] as const) {
      bodyParts.push(
        buildBox(
          wallT,
          riserWallH,
          cheekD,
          sx * (bodyHalfW - wallT * 0.5),
          riserBotY,
          bodyFrontZ - frontApronT - cheekD * 0.5,
          bevel * 0.5,
          lod,
          style,
        ),
      );
    }
    // Framed architectural trim & accent reveal strip on front of transaction riser
    if (lod < 2) {
      for (const part of buildFrontJoinerySpan(
        bodyW,
        riserWallH,
        riserBotY,
        bodyFrontZ,
        params.frontStyle === 'fluted' ? 'slatted' : params.frontStyle,
        lod,
        style,
      )) {
        bodyParts.push(part);
      }
      accentParts.push(
        buildBox(
          totalW - 0.02,
          0.008,
          0.012,
          0,
          riserBotY + riserWallH - 0.008,
          halfD - riserDepth + 0.006,
          0.001,
          lod,
          style,
        ),
      );
    }
    // Upper transaction counter ledge
    topParts.push(
      buildBox(
        totalW,
        riserTopT,
        riserDepth,
        0,
        riserBotY + riserWallH,
        halfD - riserDepth * 0.5,
        lod === 2 ? 0 : 0.005,
        lod,
        style,
      ),
    );
  } else if (isLCorner) {
    const wingExtD = Math.max(0.32, params.returnLengthMeters - totalD);
    const wingBodyW = Math.max(0.24, wingW - sideInset - overhang);
    const wingLeftX = -halfW + sideInset;
    const wingRightBodyX = wingLeftX + wingBodyW;
    const wingBodyCenterX = (wingLeftX + wingRightBodyX) * 0.5;
    const wingTopCenterX = -halfW + wingW * 0.5;
    const wingTopCenterZ = halfD + wingExtD * 0.5;
    const wingBodyExtD = wingExtD + overhang;
    const wingBodyEndZ = bodyFrontZ + wingBodyExtD;
    const wingBodyCenterZ = bodyFrontZ + wingBodyExtD * 0.5;
    maxZ = halfD + wingExtD;

    // Wing toe-kick grounded at Y=0
    bodyParts.push(
      buildBox(
        Math.max(0.2, wingBodyW - toeInsetSide * 2),
        toeKickH,
        Math.max(0.18, wingBodyExtD - toeInsetFront),
        wingBodyCenterX,
        0,
        bodyFrontZ + (wingBodyExtD - toeInsetFront) * 0.5,
        0.001,
        lod,
        style,
      ),
    );

    // Genuine hollow L-corner return carcass (floor, outer -X wall, end +Z wall, open inward +X shelves)
    bodyParts.push(
      // Wing floor above toe-kick
      buildBox(wingBodyW, wallT, wingBodyExtD, wingBodyCenterX, toeKickH, wingBodyCenterZ, bevel * 0.5, lod, style),
      // Outer left cheek wall (-X)
      buildBox(wallT, carcassH - wallT, wingBodyExtD, wingLeftX + wallT * 0.5, toeKickH + wallT, wingBodyCenterZ, bevel * 0.5, lod, style),
      // End cap wall (+Z)
      buildBox(wingBodyW - wallT, carcassH - wallT, wallT, wingBodyCenterX + wallT * 0.5, toeKickH + wallT, wingBodyEndZ - wallT * 0.5, bevel * 0.5, lod, style),
    );
    // Open interior shelves inside the L-corner return wing facing inward (+X)
    const wingShelfW = Math.max(0.12, wingBodyW - wallT - 0.015);
    const wingShelfD = Math.max(0.16, wingBodyExtD - wallT - 0.015);
    for (let i = 1; i <= params.shelfCount; i += 1) {
      const sy = innerFloorY + (availableCavityH * i) / shelfBays - shelfT * 0.5;
      bodyParts.push(
        buildBox(
          wingShelfW,
          shelfT,
          wingShelfD,
          wingLeftX + wallT + wingShelfW * 0.5,
          sy,
          bodyFrontZ + wingShelfD * 0.5,
          0.002,
          lod,
          style,
        ),
      );
    }

    // Matching architectural front joinery on the L-corner outer (-X) flank and +Z return end
    for (const part of buildFrontJoinerySpan(
      wingBodyExtD - 0.02,
      carcassH,
      toeKickH,
      0,
      params.frontStyle,
      lod,
      style,
    )) {
      const rotatedOuter = rotateMeshEulerXYZ(part, 0, -Math.PI * 0.5, 0);
      bodyParts.push(translateMesh(rotatedOuter, wingLeftX, 0, wingBodyCenterZ));
    }
    for (const part of buildFrontJoinerySpan(
      wingBodyW,
      carcassH,
      toeKickH,
      wingBodyEndZ,
      params.frontStyle,
      lod,
      style,
    )) {
      bodyParts.push(translateMesh(part, wingBodyCenterX, 0, 0));
    }

    // Wing countertop slab abutting main countertop cleanly
    topParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: wingW,
          depthMeters: wingExtD,
          thicknessMeters: topT,
          shape: 'rectangle',
          bevelMeters: lod === 2 ? 0 : Math.min(0.007, topT * 0.22),
          lod,
          style,
          designStyle,
          yBottomMeters: carcassTopY,
        }),
        wingTopCenterX,
        0,
        wingTopCenterZ,
      ),
    );
  }

  // 6. Engineered Tubular Foot Rail with curved wall returns, floor flange escutcheons & T-collars
  if (params.hasFootRail && !isReception) {
    const railRadius = 0.016;
    const railY = toeKickH + 0.075;
    const railZ = bodyFrontZ + Math.max(0.068, overhang * 0.65);
    const railStartX = isLCorner ? -halfW + wingW + 0.06 : -halfW + 0.08;
    const railEndX = halfW - 0.08;
    if (railEndX - railStartX > 0.25) {
      const returnWallZ = bodyFrontZ - 0.004;
      const railPath = buildFilletedPolyline({
        points: [
          [railStartX, railY, returnWallZ],
          [railStartX, railY, railZ],
          [railEndX, railY, railZ],
          [railEndX, railY, returnWallZ],
        ],
        bendRadiusMeters: Math.min(0.045, (railZ - returnWallZ) * 0.45),
        segmentsPerBend: lod === 0 ? 4 : 2,
      });
      accentParts.push(
        buildSweepTubeMesh({
          path: railPath,
          radiusXMeters: railRadius,
          capEnds: true,
          lod,
          style,
        }),
      );

      // Wall mounting escutcheon collars at both curved returns
      if (lod < 2) {
        for (const rx of [railStartX, railEndX]) {
          const wallFlange = rotateMeshEulerXYZ(
            buildFlangeCollar(0.028, railRadius * 1.25, 0.016, lod),
            Math.PI * 0.5,
            0,
            0,
          );
          accentParts.push(translateMesh(wallFlange, rx, railY, bodyFrontZ - 0.002));
        }
      }

      const bracketCount = railEndX - railStartX >= 1.35 ? 3 : 2;
      for (let b = 0; b < bracketCount; b += 1) {
        const t = b / (bracketCount - 1);
        const bx = railStartX + 0.09 + t * (railEndX - railStartX - 0.18);
        accentParts.push(
          buildStrutMesh({
            start: [bx, railY, bodyFrontZ - 0.004],
            end: [bx, railY, railZ],
            widthMeters: 0.02,
            isRound: true,
            lod: 2,
            style,
          }),
          buildStrutMesh({
            start: [bx, 0, railZ],
            end: [bx, railY, railZ],
            widthMeters: 0.018,
            isRound: true,
            lod: 2,
            style,
          }),
        );
        if (lod < 2) {
          // Turned floor flange plate at Y=0 and machined T-collar at rail junction
          accentParts.push(
            translateMesh(buildFlangeCollar(0.03, 0.014, 0.016, lod), bx, 0, railZ),
            translateMesh(buildFlangeCollar(0.022, 0.02, 0.014, lod), bx, railY - 0.007, railZ),
          );
        }
      }
      maxZ = Math.max(maxZ, railZ + railRadius);
    }
  }

  // 6b. Tempered Glass Sneeze Guard & Pass-Through Display Shelf
  let sneezeShelfTopY: number | undefined;
  let sneezeShelfWidth = 0;
  let sneezeShelfDepth = 0;
  let sneezeShelfCenterZ = 0;
  if (params.hasSneezeGuard && !isReception) {
    const guardStartX = isLCorner ? -halfW + wingW + 0.1 : -halfW + (isWaterfall ? topT + 0.08 : 0.1);
    const guardEndX = halfW - (isWaterfall ? topT + 0.08 : 0.1);
    const guardSpanW = Math.max(0.36, guardEndX - guardStartX);
    const guardCenterX = (guardStartX + guardEndX) * 0.5;
    const postRadius = 0.012;
    const guardH = 0.34;
    const glassT = 0.01;
    const postTopY = workTopY + guardH;
    const shelfD = Math.min(0.24, totalD * 0.38);
    const postZ = halfD - shelfD * 0.72;
    const shelfCenterZGuard = halfD - shelfD * 0.5 - 0.015;
    const shieldBotZ = halfD - 0.03;
    const shieldTopZ = shelfCenterZGuard + shelfD * 0.42;

    const postCount = guardSpanW >= 1.45 ? 3 : 2;
    for (let p = 0; p < postCount; p += 1) {
      const t = p / (postCount - 1);
      const px = guardStartX + 0.08 + t * (guardSpanW - 0.16);
      accentParts.push(
        buildStrutMesh({
          start: [px, workTopY, postZ],
          end: [px, postTopY, postZ],
          widthMeters: postRadius * 2,
          isRound: true,
          lod: 2,
          style,
        }),
      );
      if (lod < 2) {
        accentParts.push(
          translateMesh(buildFlangeCollar(0.024, postRadius * 1.15, 0.014, lod), px, workTopY, postZ),
          buildStrutMesh({
            start: [px, postTopY - 0.008, postZ],
            end: [px, postTopY - 0.008, shieldTopZ],
            widthMeters: 0.016,
            isRound: false,
            lod: 2,
            style,
          }),
        );
        if (lod === 0) {
          // Machined stainless glass clamp boss on top shelf & shield junction
          accentParts.push(
            translateMesh(buildFlangeCollar(0.018, 0.016, 0.016, lod), px, postTopY - 0.006, postZ),
            translateMesh(buildFlangeCollar(0.016, 0.014, 0.014, lod), px, postTopY - 0.006, shieldTopZ),
          );
        }
      }
    }

    // Upper pass-through tempered glass shelf
    glassParts.push(
      translateMesh(
        buildExtrudedPanelMesh({
          widthMeters: guardSpanW,
          depthMeters: shelfD,
          thicknessMeters: glassT,
          shape: 'rectangle',
          bevelMeters: lod === 0 ? 0.002 : 0,
          lod: 2,
          style,
          yBottomMeters: postTopY,
        }),
        guardCenterX,
        0,
        shelfCenterZGuard,
      ),
    );
    sneezeShelfTopY = postTopY + glassT;
    sneezeShelfWidth = guardSpanW;
    sneezeShelfDepth = shelfD;
    sneezeShelfCenterZ = shelfCenterZGuard;

    // Angled customer-facing tempered glass splash/sneeze shield
    const shieldBotY = workTopY + 0.04;
    const shieldTopY = postTopY;
    const dy = shieldTopY - shieldBotY;
    const dz = shieldTopZ - shieldBotZ;
    const shieldH = Math.hypot(dy, dz);
    const tiltX = Math.atan2(dz, dy);
    const rawShield = buildExtrudedPanelMesh({
      widthMeters: guardSpanW,
      depthMeters: glassT,
      thicknessMeters: shieldH,
      shape: 'rectangle',
      bevelMeters: 0,
      lod: 2,
      style,
      yBottomMeters: -shieldH * 0.5,
    });
    glassParts.push(
      translateMesh(
        rotateMeshEulerXYZ(rawShield, -tiltX, 0, 0),
        guardCenterX,
        (shieldBotY + shieldTopY) * 0.5,
        (shieldBotZ + shieldTopZ) * 0.5,
      ),
    );
  }

  // 7. V2 Design Style Modular Components
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', isAtompunk);
  if (isAtompunk && trimEnabled && lod < 2) {
    const trimW = Math.max(0.008, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.011));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: totalW + 0.006,
          spanMeters: totalD + 0.006,
          trimThicknessMeters: trimW,
          trimDepthMeters: 0.012,
          cornerRadiusMeters: Math.max(0.03, topCornerR),
          orientation: 'xz',
          lod: 1,
          style,
        }),
        0,
        carcassTopY + topT * 0.5,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', isAtompunk);
  if (isAtompunk && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.03,
      slotWidthMeters: 0.008,
      slotDepthMeters: 0.005,
      spacingMeters: 0.014,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripX = isLCorner ? frontJoineryCenterX : 0;
    const stripY = carcassTopY - 0.065;
    const stripZ = bodyFrontZ + 0.014;
    builder.addPart({
      partId: 'atompunk-counter-pocket',
      parentId: 'counter-body',
      label: 'Atompunk Counter Indicator Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, stripX, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-counter-lenses',
      parentId: 'counter-body',
      label: 'Atompunk Counter Indicator Lenses',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, stripX, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, stripX, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0 && !isLCorner && !isWaterfall) {
      accentParts.push(
        translateMesh(
          buildRivetedCornerBracketsMesh({
            widthMeters: bodyW,
            heightMeters: carcassH - 0.02,
            depthMeters: bodyD,
            yBottomMeters: toeKickH + 0.01,
            bracketLengthMeters: 0.08,
            thicknessMeters: 0.005,
            includeBottom: true,
            includeTop: true,
          }),
          0,
          0,
          bodyCenterZ,
        ),
      );
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(0.04, Math.min(0.08, readComponentParamNumber(recipe, 'side-gears', 'radiusMeters', 0.062)));
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: 0.014,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      const gearX = bodyHalfW + 0.01;
      const gearY = toeKickH + carcassH * 0.56;
      maxX = Math.max(maxX, gearX + 0.01);
      const flange = rotateMeshEulerXYZ(buildFlangeCollar(0.03, 0.016, 0.018, lod), 0, 0, -Math.PI * 0.5);
      accentParts.push(
        translateMesh(gear, gearX, gearY, bodyCenterZ),
        translateMesh(flange, bodyHalfW - 0.002, gearY, bodyCenterZ),
        buildStrutMesh({
          start: [bodyHalfW - 0.008, gearY, bodyCenterZ],
          end: [gearX + 0.008, gearY, bodyCenterZ],
          widthMeters: 0.018,
          isRound: true,
          lod: 2,
          style,
        }),
      );
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.022, Math.min(0.04, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.032)));
      const gauge = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.016,
        includeStem: false,
        lod: 1,
        style,
      });
      const gaugeX = isLCorner ? frontJoineryCenterX : 0;
      const gaugePos: VectorTuple = [gaugeX, carcassTopY - 0.09, bodyFrontZ + 0.012];
      accentParts.push(translateMesh(gauge.housingMesh, gaugePos[0], gaugePos[1], gaugePos[2]));
      builder.addPart({
        partId: 'steampunk-counter-gauge-dial',
        parentId: 'counter-body',
        label: 'Victorian Counter Pressure Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(gauge.dialMesh, gaugePos[0], gaugePos[1], gaugePos[2]),
      });
    }

    const tubeEnabled = isComponentInstanceEnabled(recipe, 'steam-conduit', true);
    if (tubeEnabled) {
      const pipeX = bodyHalfW + 0.012;
      const pipeZ = bodyCenterZ - bodyD * 0.25;
      const pipe = buildTubeComponent({
        points: [
          [pipeX - 0.01, toeKickH + 0.06, pipeZ],
          [pipeX + 0.028, toeKickH + 0.06, pipeZ],
          [pipeX + 0.028, carcassTopY - 0.06, pipeZ],
          [pipeX - 0.01, carcassTopY - 0.06, pipeZ],
        ],
        pipeRadiusMeters: 0.009,
        addEndCollars: true,
        lod: 1,
        style,
      });
      accentParts.push(pipe);
    }
  }

  builder.addPart({
    partId: 'counter-body',
    parentId: null,
    label: 'Counter Carcass & Front Panels',
    materialSlot: 'body',
    material: bodyMaterial,
    mesh: mergeMeshes(bodyParts),
  });

  builder.addPart({
    partId: 'counter-top',
    parentId: 'counter-body',
    label: 'Countertop Slab',
    materialSlot: 'top',
    material: topMaterial,
    mesh: mergeMeshes(topParts),
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'counter-hardware',
      parentId: 'counter-body',
      label: 'Foot Rail & Hardware',
      materialSlot: 'accent',
      material: accentMaterial,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (glassParts.length > 0) {
    builder.addPart({
      partId: 'counter-sneeze-glass',
      parentId: 'counter-body',
      label: 'Tempered Glass Sneeze Guard',
      materialSlot: 'accent',
      material: {
        preset: 'glass-clear',
        baseColor: '#dcebf2',
        roughness: 0.08,
        metalness: 0.0,
        textureScale: 1.0,
        wear: 0.0,
        rust: 0.0,
        colorVariation: 0.0,
        finish: 'gloss',
        grainDirection: 'horizontal',
        tintSeed: accentSeed,
        opacity: 0.3,
      },
      mesh: mergeMeshes(glassParts),
    });
  }

  // 8. Internal sockets, support surfaces & world connectors
  builder.addInternalSocket({
    id: 'top-perimeter',
    ownerPartId: 'counter-top',
    socketType: 'surface',
    position: [0, carcassTopY + topT * 0.5, bodyFrontZ],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'analog-dial', 'light-strip'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'side-flank',
    ownerPartId: 'counter-body',
    socketType: 'socket',
    position: [bodyHalfW, toeKickH + carcassH * 0.5, bodyCenterZ],
    normal: [1, 0, 0],
    compatibleTags: ['gear', 'tube'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: buildRectPoly(minX, maxX, -halfD, maxZ, 0),
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  builder.addSupportSurface({
    id: 'top',
    polygon: buildRectPoly(-halfW, halfW, -halfD, halfD, totalH),
    normal: [0, 1, 0],
    elevationMeters: totalH,
  });

  if (sneezeShelfTopY !== undefined) {
    const cx = isLCorner ? -halfW + wingW + (halfW - (-halfW + wingW)) * 0.5 : 0;
    builder.addSupportSurface({
      id: 'sneeze-shelf',
      polygon: buildRectPoly(
        cx - sneezeShelfWidth * 0.45,
        cx + sneezeShelfWidth * 0.45,
        sneezeShelfCenterZ - sneezeShelfDepth * 0.45,
        sneezeShelfCenterZ + sneezeShelfDepth * 0.45,
        sneezeShelfTopY,
      ),
      normal: [0, 1, 0],
      elevationMeters: sneezeShelfTopY,
    });
  }

  const firstShelfY = shelfElevations[0];
  if (firstShelfY !== undefined) {
    builder.addSupportSurface({
      id: 'inner-shelf-1',
      polygon: buildRectPoly(-innerW * 0.45, innerW * 0.45, -halfD + 0.02, shelfCenterZ + shelfSpanD * 0.45, firstShelfY),
      normal: [0, 1, 0],
      elevationMeters: firstShelfY,
    });
  }

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['floor', 'kitchen', 'bar', 'commercial', 'interior'],
  });
  builder.addConnector({
    id: 'counter-top',
    type: 'surface',
    position: [0, totalH, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['tabletop', 'appliance', 'decor', 'pos'],
  });
  builder.addConnector({
    id: 'snap-left',
    type: 'linear',
    position: [-halfW, 0, 0],
    rotation: [0, Math.PI * 0.5, 0],
    normal: [-1, 0, 0],
    compatibleTags: ['counter-module', 'cabinet-module'],
  });
  builder.addConnector({
    id: 'snap-right',
    type: 'linear',
    position: [halfW, 0, 0],
    rotation: [0, -Math.PI * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['counter-module', 'cabinet-module'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
