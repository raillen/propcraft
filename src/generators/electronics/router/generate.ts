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
  ROUTER_DEFAULT_PARAMETERS,
  ROUTER_GENERATOR_ID,
  ROUTER_GENERATOR_VERSION,
  type RouterParameters,
} from '../../../model/families/electronics/router';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildPerimeterTrimComponent,
} from '../../components';
import { buildBoxPanel } from '../monitor/screen-geometry';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  isComponentInstanceEnabled,
  readComponentParamNumber,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import { buildExtrudedPanelMesh } from '../../shared/panel';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import {
  buildCableGrommetMesh,
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
  buildTurnedKnobMesh,
} from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  buildEdisonFilamentTubeMesh,
  buildRivetedCornerBracketsMesh,
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createRouterMaterials(recipe: AssetRecipe<RouterParameters>): {
  readonly body: PartMaterialSpec;
  readonly accent: PartMaterialSpec;
  readonly led: PartMaterialSpec;
} {
  const p = recipe.parameters;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const isSteampunk = designStyle === 'steampunk';

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    ROUTER_GENERATOR_ID,
    ROUTER_GENERATOR_VERSION,
    'body',
  );
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    ROUTER_GENERATOR_ID,
    ROUTER_GENERATOR_VERSION,
    'accent',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    ROUTER_GENERATOR_ID,
    ROUTER_GENERATOR_VERSION,
    'led',
  );

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.22, p.roughness * 0.85) : p.roughness,
    metalness: p.bodyMaterial.startsWith('metal-') ? 0.78 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial.startsWith('metal-') ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'horizontal',
    tintSeed: bodySeed,
  };

  const rawAccent: PartMaterialSpec = {
    preset: p.accentMaterial,
    baseColor: p.accentColor,
    roughness:
      p.accentMaterial === 'metal-chrome'
        ? 0.14
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? Math.max(0.2, p.roughness * 0.75)
          : p.roughness,
    metalness:
      p.accentMaterial === 'metal-chrome'
        ? 0.95
        : p.accentMaterial.startsWith('metal-') || p.accentMaterial === 'fantasy-ornate'
          ? 0.84
          : 0.04,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.5,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.12 : 0.0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const litColor = p.routerStyle === 'gaming-spider' ? '#ef4444' : '#38bdf8';
  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isPoweredLit ? litColor : '#1b2028',
    roughness: 0.18,
    metalness: 0.05,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isPoweredLit ? 'solid-color' : 'off',
    emissiveIntensity: p.isPoweredLit ? 0.95 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: ROUTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: ROUTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: ROUTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: ROUTER_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: ROUTER_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: ROUTER_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: ROUTER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: ROUTER_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: ROUTER_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: ROUTER_DEFAULT_PARAMETERS.accentColor,
      defaultWear: ROUTER_DEFAULT_PARAMETERS.wearRatio * 0.5,
      defaultRoughness: ROUTER_DEFAULT_PARAMETERS.roughness,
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

  return { body, accent, led };
}

function buildAntennaAssembly(
  x: number,
  y: number,
  z: number,
  tiltZRad: number,
  tiltXRad: number,
  isPaddle: boolean,
  lengthMeters: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  const parts: MeshData[] = [];
  const segs = lod === 2 || style === 'retro-ps1' ? 6 : 8;

  // Swivel knuckle base collar
  if (lod < 2) {
    parts.push(
      lod === 0 && style !== 'retro-ps1'
        ? translateMesh(
            buildTurnedKnobMesh({
              radiusMeters: 0.0072,
              lengthMeters: 0.013,
              axis: 'y',
              fluted: true,
              lod: 2,
              style,
            }),
            0,
            -0.002,
            0,
          )
        : buildRevolutionSurfaceMesh({
            profile: [
              { y: -0.002, radius: 0.007 },
              { y: 0.012, radius: 0.0062 },
            ],
            radialSegments: segs,
            capBottom: true,
            capTop: true,
          }),
    );
  }

  if (isPaddle) {
    // Tapered angular blade paddle
    parts.push(
      buildExtrudedPanelMesh({
        shape: 'rectangle',
        widthMeters: 0.016,
        depthMeters: 0.006,
        thicknessMeters: lengthMeters,
        bevelMeters: lod === 2 ? 0 : 0.001,
        lod: 2,
        style,
        yBottomMeters: 0.008,
      }),
    );
  } else {
    parts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0.006, radius: 0.0048 },
          { y: lengthMeters * 0.55, radius: 0.0042 },
          { y: lengthMeters, radius: 0.0028 },
        ],
        radialSegments: segs,
        capBottom: true,
        capTop: true,
      }),
    );
  }

  return translateMesh(rotateMeshEulerXYZ(mergeMeshes(parts), tiltXRad, 0, tiltZRad), x, y, z);
}

function buildPortRow(
  count: number,
  cx: number,
  cy: number,
  zPlane: number,
  spanWidth: number,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData[] {
  const parts: MeshData[] = [];
  const safeCount = Math.max(1, count);
  const gap = Math.min(0.018, spanWidth / (safeCount + 1));
  const startX = cx - ((safeCount - 1) * gap) * 0.5;
  for (let i = 0; i < safeCount; i += 1) {
    const px = startX + i * gap;
    parts.push(buildBoxPanel(0.011, 0.009, 0.004, px, cy, zPlane, 0, lod, style));
  }
  return parts;
}

export function generateRouterAsset(
  recipe: AssetRecipe<RouterParameters>,
): AssetResult<RouterParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isMesh = params.routerStyle === 'mesh-cylinder';
  const isGaming = params.routerStyle === 'gaming-spider';
  const isRack = params.routerStyle === 'rackmount-1u';
  const isRetroModem = params.routerStyle === 'retro-modem';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.0025;

  const w = params.widthMeters;
  const d = params.depthMeters;
  const h = params.heightMeters;
  const halfW = w * 0.5;
  const halfD = d * 0.5;

  const builder = createAssemblyBuilder();
  const materials = createRouterMaterials(recipe);
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    ROUTER_GENERATOR_ID,
    ROUTER_GENERATOR_VERSION,
    'accent',
  );

  const bodyParts: MeshData[] = [];
  const accentParts: MeshData[] = [];
  const ledParts: MeshData[] = [];
  const oledParts: MeshData[] = [];

  const footH = isMesh || isRack ? 0.002 : 0.004;
  const bodyBotY = footH;
  const bodyTopY = bodyBotY + h;

  if (isMesh) {
    // Clean cylindrical vertical tower in revolution
    const rx = Math.max(0.04, Math.min(halfW, halfD));
    const segs = lod === 2 ? 8 : lod === 1 ? 14 : 24;
    bodyParts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: rx * 0.92 },
          { y: 0.005, radius: rx * 0.98 },
          { y: h * 0.82, radius: rx },
          { y: h * 0.96, radius: rx * 0.94 },
          { y: h, radius: rx * 0.88 },
        ],
        radialSegments: segs,
        capBottom: true,
        capTop: true,
      }),
    );

    // Recessed top cooling ring cap & subtle glowing LED collar
    if (lod < 2) {
      accentParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: h - 0.002, radius: rx * 0.65 },
            { y: h + 0.001, radius: rx * 0.65 },
          ],
          radialSegments: segs,
          capBottom: false,
          capTop: true,
        }),
      );
      ledParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: h * 0.94, radius: rx * 0.97 },
            { y: h * 0.965, radius: rx * 0.96 },
          ],
          radialSegments: segs,
          capBottom: false,
          capTop: false,
        }),
      );
      // Rear vertical RJ45/WAN cluster + DC power jack at LOD0
      for (let i = 0; i < Math.min(4, params.portCount); i += 1) {
        accentParts.push(
          buildBoxPanel(0.011, 0.009, 0.004, 0, 0.02 + i * 0.016, -rx * 0.98, 0, 2, style),
        );
      }
      if (lod === 0) {
        accentParts.push(
          !isPs1
            ? translateMesh(
                rotateMeshEulerXYZ(
                  buildCableGrommetMesh({
                    outerRadiusMeters: 0.0054,
                    thicknessMeters: 0.0045,
                    lod: 2,
                    style,
                  }),
                  -Math.PI * 0.5,
                  0,
                  0,
                ),
                0,
                0.02 + Math.min(4, params.portCount) * 0.016 + 0.004,
                -rx * 0.99,
              )
            : translateMesh(
                rotateMeshEulerXYZ(
                  buildRevolutionSurfaceMesh({
                    profile: [
                      { y: 0, radius: 0.005 },
                      { y: 0.004, radius: 0.0045 },
                    ],
                    radialSegments: 8,
                    capBottom: true,
                    capTop: true,
                  }),
                  Math.PI * 0.5,
                  0,
                  0,
                ),
                0,
                0.02 + Math.min(4, params.portCount) * 0.016 + 0.004,
                -rx * 0.99,
              ),
        );
      }
    } else {
      ledParts.push(
        buildBoxPanel(rx * 1.2, 0.004, 0.004, 0, h * 0.92, rx * 0.86, 0, 2, style),
      );
    }

    if (params.hasDisplayScreen) {
      const oledW = Math.min(0.046, rx * 0.72);
      const oledH = Math.min(0.028, h * 0.16);
      const oledY = h * 0.56;
      const oledZ = rx * 0.95;
      accentParts.push(
        buildBoxPanel(oledW + 0.006, oledH + 0.006, 0.008, 0, oledY, oledZ, 0, 2, style),
      );
      oledParts.push(
        buildBoxPanel(oledW, oledH, 0.004, 0, oledY, oledZ + 0.0035, 0, 2, style),
      );
    }
  } else if (isRack) {
    // 19-inch 1U Rackmount Chassis with steel side mounting brackets & front port array
    bodyParts.push(
      buildExtrudedPanelMesh({
        shape: 'rectangle',
        widthMeters: w - 0.028,
        depthMeters: d,
        thicknessMeters: h,
        bevelMeters: bevel * 0.6,
        lod,
        style,
        yBottomMeters: bodyBotY,
      }),
    );
    // Left & right L-ears with mounting holes
    const earW = 0.016;
    const earX = (w - 0.028) * 0.5 + earW * 0.5;
    for (const sx of [-1, 1] as const) {
      accentParts.push(
        buildBoxPanel(earW, h * 0.96, 0.004, sx * earX, bodyBotY + h * 0.48, halfD - 0.003, 0, 2, style),
      );
    }
    // Front RJ45/SFP port row + optional OLED management display + status LED strip
    if (lod < 2) {
      const span = Math.min(w - (params.hasDisplayScreen ? 0.14 : 0.08), params.portCount * 0.018);
      accentParts.push(
        ...buildPortRow(
          params.portCount,
          params.hasDisplayScreen ? -w * 0.09 : -w * 0.04,
          bodyBotY + h * 0.48,
          halfD + 0.001,
          span,
          2,
          style,
        ),
      );
    }
    if (params.hasDisplayScreen) {
      const oledW = 0.056;
      const oledH = Math.min(0.022, h * 0.54);
      const oledX = w * 0.25;
      const oledY = bodyBotY + h * 0.5;
      accentParts.push(
        buildBoxPanel(oledW + 0.006, oledH + 0.006, 0.004, oledX, oledY, halfD + 0.001, 0, 2, style),
      );
      oledParts.push(
        buildBoxPanel(oledW, oledH, 0.004, oledX, oledY, halfD + 0.0024, 0, 2, style),
      );
      ledParts.push(
        buildBoxPanel(0.022, 0.004, 0.003, w * 0.39, bodyBotY + h * 0.54, halfD + 0.001, 0, 2, style),
      );
    } else {
      ledParts.push(
        buildBoxPanel(0.042, 0.004, 0.003, w * 0.32, bodyBotY + h * 0.58, halfD + 0.001, 0, 2, style),
      );
    }
  } else if (isRetroModem) {
    // Upright narrow DSL vertical tower on flared desk cradle pedestal
    const cradleW = Math.max(w * 1.45, 0.11);
    accentParts.push(
      buildExtrudedPanelMesh({
        shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
        widthMeters: cradleW,
        depthMeters: d * 1.08,
        thicknessMeters: 0.012,
        cornerRadiusMeters: 0.01,
        bevelMeters: bevel * 0.6,
        lod,
        style,
        yBottomMeters: 0,
      }),
    );
    bodyParts.push(
      buildExtrudedPanelMesh({
        shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
        widthMeters: w,
        depthMeters: d,
        thicknessMeters: h,
        cornerRadiusMeters: 0.008,
        bevelMeters: bevel,
        lod,
        style,
        yBottomMeters: 0.008,
      }),
    );
    // Front vertical telemetry strip + discrete LED pills
    const stripW = Math.max(0.014, w * 0.25);
    accentParts.push(
      buildBoxPanel(stripW, h * 0.72, 0.003, 0, 0.01 + h * 0.5, halfD + 0.0008, 0, 2, style),
    );
    const ledCount = lod === 0 ? 5 : 2;
    for (let i = 0; i < ledCount; i += 1) {
      ledParts.push(
        lod === 0 && !isPs1
          ? translateMesh(
              buildDomedButtonMesh({
                radiusMeters: Math.min(0.0032, stripW * 0.28),
                thicknessMeters: 0.0024,
                axis: 'z',
                lod: 2,
                style,
              }),
              0,
              0.032 + i * (h * 0.12),
              halfD + 0.0018,
            )
          : buildBoxPanel(
              stripW * 0.65,
              0.0045,
              0.0025,
              0,
              0.032 + i * (h * 0.12),
              halfD + 0.0022,
              0,
              2,
              style,
            ),
      );
    }
    if (lod < 2) {
      // Rear vertical RJ45 stack
      for (let i = 0; i < Math.min(4, params.portCount); i += 1) {
        accentParts.push(
          buildBoxPanel(0.012, 0.011, 0.004, 0, 0.032 + i * 0.018, -halfD - 0.001, 0, 2, style),
        );
      }
    }
  } else {
    // 'consumer-desktop' (wedge) or 'gaming-spider' (faceted octagonal winged enclosure)
    const lowerT = h * 0.56;
    const upperT = h - lowerT;
    const cornerR = isPs1 || lod === 2 ? 0 : isGaming ? 0.02 : 0.014;
    const mainShape = cornerR > 0 ? 'rounded-rectangle' : 'rectangle';

    // Lower skirt slab + stepped top deck
    bodyParts.push(
      buildExtrudedPanelMesh({
        shape: mainShape,
        widthMeters: w * 0.92,
        depthMeters: d * 0.92,
        thicknessMeters: lowerT + 0.002,
        cornerRadiusMeters: cornerR * 0.8,
        bevelMeters: bevel * 0.6,
        lod,
        style,
        yBottomMeters: bodyBotY,
      }),
      buildExtrudedPanelMesh({
        shape: mainShape,
        widthMeters: w,
        depthMeters: d,
        thicknessMeters: upperT,
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel,
        lod,
        style,
        yBottomMeters: bodyBotY + lowerT,
      }),
    );

    // 4 rubber resting feet
    const fx = halfW * 0.72;
    const fz = halfD * 0.68;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        accentParts.push(
          lod < 2 && !isPs1
            ? translateMesh(
                buildLevelingGlideMesh({
                  radiusMeters: 0.009,
                  heightMeters: footH,
                  lod: 2,
                  style,
                }),
                sx * fx,
                0,
                sz * fz,
              )
            : buildBoxPanel(0.016, footH, 0.016, sx * fx, footH * 0.5, sz * fz, 0, 2, style),
        );
      }
    }

    // Top ventilation louvers or CNC anodized heatsink fin array (LOD0/1)
    if (lod < 2) {
      if (params.hasHeatSinkFins) {
        const finCount = lod === 0 ? 7 : 3;
        const finSpan = d * 0.46;
        const finStartZ = -d * 0.34;
        for (let r = 0; r < finCount; r += 1) {
          const rz = finStartZ + (r / Math.max(1, finCount - 1)) * finSpan;
          accentParts.push(
            buildBoxPanel(w * 0.68, 0.0085, 0.0035, 0, bodyTopY + 0.0032, rz, 0, 2, style),
          );
        }
        if (lod === 0) {
          accentParts.push(
            buildBoxPanel(w * 0.72, 0.0022, finSpan + 0.012, 0, bodyTopY + 0.0004, finStartZ + finSpan * 0.5, 0, 2, style),
          );
        }
      } else {
        const ribCount = lod === 0 ? (isGaming ? 6 : 5) : 2;
        const ribSpan = d * 0.52;
        for (let r = 0; r < ribCount; r += 1) {
          const rz = -ribSpan * 0.5 + (r / Math.max(1, ribCount - 1)) * ribSpan;
          accentParts.push(
            buildBoxPanel(w * 0.64, 0.0025, 0.004, 0, bodyTopY + 0.0006, rz, 0, 2, style),
          );
        }
      }
      // Rear RJ45 port row + DC barrel jack in LOD0
      const portSpan = Math.min(w * 0.64, params.portCount * 0.02);
      accentParts.push(
        ...buildPortRow(
          params.portCount,
          lod === 0 ? -0.012 : 0,
          bodyBotY + lowerT * 0.65,
          -halfD * 0.93,
          portSpan,
          2,
          style,
        ),
      );
      if (lod === 0) {
        accentParts.push(
          !isPs1
            ? translateMesh(
                rotateMeshEulerXYZ(
                  buildCableGrommetMesh({
                    outerRadiusMeters: 0.0054,
                    thicknessMeters: 0.005,
                    lod: 2,
                    style,
                  }),
                  -Math.PI * 0.5,
                  0,
                  0,
                ),
                halfW * 0.68,
                bodyBotY + lowerT * 0.65,
                -halfD * 0.94,
              )
            : translateMesh(
                rotateMeshEulerXYZ(
                  buildRevolutionSurfaceMesh({
                    profile: [
                      { y: 0, radius: 0.0052 },
                      { y: 0.005, radius: 0.0046 },
                    ],
                    radialSegments: 8,
                    capBottom: true,
                    capTop: true,
                  }),
                  Math.PI * 0.5,
                  0,
                  0,
                ),
                halfW * 0.68,
                bodyBotY + lowerT * 0.65,
                -halfD * 0.94,
              ),
        );
      }
    }

    if (params.hasDisplayScreen) {
      const oledW = Math.min(0.068, w * 0.34);
      const oledD = Math.min(0.032, d * 0.22);
      const oledZ = halfD * 0.58;
      accentParts.push(
        buildBoxPanel(oledW + 0.006, 0.005, oledD + 0.006, 0, bodyTopY + 0.0016, oledZ, 0, 2, style),
      );
      oledParts.push(
        buildBoxPanel(oledW, 0.003, oledD, 0, bodyTopY + 0.0032, oledZ, 0, 2, style),
      );
    }

    // Front glowing telemetry LED strip (crisp converging V-chevron for gaming, clean bar for desktop)
    if (isGaming && lod < 2) {
      const barY = bodyTopY + 0.0012;
      const wingLen = w * 0.24;
      const halfWing = wingLen * 0.5;
      const ang = 0.36;
      const apexZ = halfD * 0.78;
      const wingCenterX = halfWing * Math.cos(ang);
      const wingCenterZ = apexZ - halfWing * Math.sin(ang);
      ledParts.push(
        translateMesh(
          rotateMeshEulerXYZ(buildBoxPanel(wingLen, 0.003, 0.005, 0, 0, 0, 0, 2, style), 0, -ang, 0),
          -wingCenterX,
          barY,
          wingCenterZ,
        ),
        translateMesh(
          rotateMeshEulerXYZ(buildBoxPanel(wingLen, 0.003, 0.005, 0, 0, 0, 0, 2, style), 0, ang, 0),
          wingCenterX,
          barY,
          wingCenterZ,
        ),
        buildBoxPanel(0.006, 0.003, 0.006, 0, barY, apexZ, 0, 2, style),
      );
    } else {
      ledParts.push(
        buildBoxPanel(w * 0.48, 0.004, 0.003, 0, bodyBotY + h * 0.58, halfD + 0.0005, 0, 2, style),
      );
    }
  }

  // External articulated antennas (consumer-desktop, gaming-spider, rackmount-1u, retro-modem)
  if (!isMesh && params.antennaCount > 0) {
    const count = params.antennaCount;
    const angleRad = (params.antennaAngleDegrees * Math.PI) / 180;
    const antLen = isGaming ? 0.145 : isRack ? 0.095 : 0.125;
    const mountY = isRetroModem ? 0.01 + h * 0.72 : bodyBotY + h * 0.7;

    if (isGaming && count >= 4) {
      // Distribute antennas symmetrically along rear + left/right side flanks like spider legs
      const sidePairs = count >= 6 ? 2 : 1;
      const rearCount = count - sidePairs * 2;
      for (let i = 0; i < sidePairs; i += 1) {
        const zPos = (i === 0 ? -0.15 : 0.25) * halfD;
        for (const sx of [-1, 1] as const) {
          accentParts.push(
            buildAntennaAssembly(
              sx * (halfW - 0.004),
              mountY,
              zPos,
              -sx * Math.max(0.18, angleRad),
              0,
              true,
              antLen,
              lod,
              style,
            ),
          );
        }
      }
      for (let i = 0; i < rearCount; i += 1) {
        const xPos = rearCount === 1 ? 0 : ((i / (rearCount - 1)) * 2 - 1) * (w * 0.28);
        accentParts.push(
          buildAntennaAssembly(
            xPos,
            mountY,
            -halfD + 0.005,
            0,
            -angleRad * 0.65,
            true,
            antLen,
            lod,
            style,
          ),
        );
      }
    } else {
      // Linearly distributed across rear rail (with slight outward splay on outer tips)
      const usableW = Math.max(0.02, w - 0.032);
      for (let i = 0; i < count; i += 1) {
        const frac = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
        const ax = frac * usableW * 0.5;
        const az = -halfD + 0.006;
        const tiltZ = -frac * angleRad;
        accentParts.push(
          buildAntennaAssembly(ax, mountY, az, tiltZ, -angleRad * 0.25, isGaming, antLen, lod, style),
        );
      }
    }
  }

  // V2 Design Style Components (Atompunk & Steampunk)
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.005, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.007));
    accentParts.push(
      translateMesh(
        buildPerimeterTrimComponent({
          widthMeters: w + 0.004,
          spanMeters: d + 0.004,
          trimThicknessMeters: trimW,
          trimDepthMeters: Math.max(0.006, h * 0.35),
          cornerRadiusMeters: 0.012,
          orientation: 'xz',
          lod,
          style,
        }),
        0,
        bodyBotY + h * 0.5,
        0,
      ),
    );
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.01,
      slotWidthMeters: 0.0038,
      slotDepthMeters: 0.003,
      spacingMeters: 0.005,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const stripY = bodyBotY + h * 0.45;
    const stripZ = halfD + 0.0015;
    builder.addPart({
      partId: 'atompunk-router-pocket',
      parentId: 'router-body',
      label: 'Atompunk Relay Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.darkPocketMesh, 0, stripY, stripZ),
    });
    builder.addPart({
      partId: 'atompunk-router-lenses',
      parentId: 'router-body',
      label: 'Atompunk Amber Status Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(cluster.glowLensMesh, 0, stripY, stripZ),
    });
    if (cluster.bezelMesh) {
      accentParts.push(translateMesh(cluster.bezelMesh, 0, stripY, stripZ));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    if (lod === 0 && !isMesh) {
      const hasSteppedLower = !isRack && !isRetroModem;
      accentParts.push(
        buildRivetedCornerBracketsMesh({
          widthMeters: hasSteppedLower ? w - 0.01 : w,
          heightMeters: hasSteppedLower ? h * 0.46 : h,
          depthMeters: hasSteppedLower ? d - 0.01 : d,
          yBottomMeters: hasSteppedLower ? bodyBotY + h * 0.54 : bodyBotY,
          bracketLengthMeters: Math.min(0.022, h * 0.5),
          thicknessMeters: 0.0025,
          includeBottom: !hasSteppedLower,
          includeTop: true,
        }),
      );
    }

    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const gearR = Math.max(
        0.014,
        Math.min(0.026, readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.025) * 0.76),
      );
      const gearThick = Math.max(
        0.004,
        Math.min(0.009, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.006) * 0.85),
      );
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: gearThick,
          teethCount: 10,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      accentParts.push(translateMesh(gear, halfW + 0.003, bodyBotY + h * 0.5, 0));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(0.014, Math.min(0.024, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018) * 0.92));
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.005,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = -halfW * 0.45;
      const gy = bodyBotY + h * 0.52;
      const gz = halfD + 0.002;
      accentParts.push(translateMesh(dial.housingMesh, gx, gy, gz));
      builder.addPart({
        partId: 'steampunk-router-gauge-dial',
        parentId: 'router-body',
        label: 'Steampunk Aether Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(dial.dialMesh, gx, gy, gz),
      });
    }

    const edisonBulb = buildEdisonFilamentTubeMesh({
      radiusMeters: 0.005,
      heightMeters: 0.022,
      lod: 1,
      style,
    });
    const bulbX = halfW * 0.48;
    const bulbY = bodyTopY - 0.001;
    const bulbZ = -halfD * 0.35;
    accentParts.push(translateMesh(edisonBulb.hardwareMesh, bulbX, bulbY, bulbZ));
    builder.addPart({
      partId: 'steampunk-router-edison-bulb',
      parentId: 'router-body',
      label: 'Steampunk Edison Signal Valve',
      materialSlot: 'led',
      material: createSteampunkMaterial('edison-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(edisonBulb.glowMesh, bulbX, bulbY, bulbZ),
    });
  }

  builder.addPart({
    partId: 'router-body',
    parentId: null,
    label: 'Router Main Enclosure',
    materialSlot: 'body',
    material: materials.body,
    mesh: mergeMeshes(bodyParts),
  });

  if (accentParts.length > 0) {
    builder.addPart({
      partId: 'router-antennas-and-hardware',
      parentId: 'router-body',
      label: 'Antennas, RJ45 Ports, Vents & Feet',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(accentParts),
    });
  }

  if (ledParts.length > 0) {
    builder.addPart({
      partId: 'router-status-leds',
      parentId: 'router-body',
      label: 'Telemetry Status LEDs',
      materialSlot: 'led',
      material: materials.led,
      mesh: mergeMeshes(ledParts),
    });
  }

  if (oledParts.length > 0) {
    builder.addPart({
      partId: 'router-oled-screen',
      parentId: 'router-body',
      label: 'Front OLED Telemetry Display',
      materialSlot: 'led',
      material: {
        ...materials.led,
        screenPattern: params.isPoweredLit ? 'generic-ui' : 'off',
      },
      mesh: mergeMeshes(oledParts),
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'router-body',
    socketType: 'surface',
    position: [0, bodyBotY + h * 0.5, halfD],
    normal: [0, 0, 1],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'router-body',
    socketType: 'socket',
    position: [halfW, bodyBotY + h * 0.5, 0],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-halfW, 0, -halfD],
      [halfW, 0, -halfD],
      [halfW, 0, halfD],
      [-halfW, 0, halfD],
    ],
    normal: [0, -1, 0],
    elevationMeters: 0,
  });

  builder.addConnector({
    id: 'floor-mount',
    type: 'surface',
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    normal: [0, -1, 0],
    compatibleTags: ['desk', 'shelf', 'rack', 'interior'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
