import {
  mergeMeshes,
  rotateMeshEulerXYZ,
  translateMesh,
} from '../../../core/geometry/mesh-math';
import { deriveSubSeedInt } from '../../../core/random/prng';
import type {
  AssetRecipe,
  AssetResult,
  Diagnostic,
  MeshData,
  PartMaterialSpec,
} from '../../../model/assets/contract';
import {
  REMOTE_CONTROL_DEFAULT_PARAMETERS,
  REMOTE_CONTROL_GENERATOR_ID,
  REMOTE_CONTROL_GENERATOR_VERSION,
  type RemoteControlParameters,
} from '../../../model/families/electronics/remote-control';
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
  buildDomedButtonMesh,
  buildLevelingGlideMesh,
} from '../../shared/detail-primitives';
import { buildRevolutionSurfaceMesh } from '../../shared/revolution';
import {
  createSteampunkMaterial,
  harmonizeSteampunkMaterial,
} from '../../shared/steampunk';

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : 0;
}

function createRemoteMaterials(recipe: AssetRecipe<RemoteControlParameters>): {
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
    REMOTE_CONTROL_GENERATOR_ID,
    REMOTE_CONTROL_GENERATOR_VERSION,
    'body',
  );
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    REMOTE_CONTROL_GENERATOR_ID,
    REMOTE_CONTROL_GENERATOR_VERSION,
    'accent',
  );
  const ledSeed = deriveSubSeedInt(
    recipe.seed,
    REMOTE_CONTROL_GENERATOR_ID,
    REMOTE_CONTROL_GENERATOR_VERSION,
    'led',
  );

  const rawBody: PartMaterialSpec = {
    preset: p.bodyMaterial,
    baseColor: p.bodyColor,
    roughness: p.bodyMaterial.startsWith('metal-') ? Math.max(0.2, p.roughness * 0.85) : p.roughness,
    metalness: p.bodyMaterial.startsWith('metal-') ? 0.8 : 0.0,
    textureScale: p.textureScale,
    wear: p.wearRatio,
    rust: p.bodyMaterial === 'metal-iron' ? p.wearRatio * 0.14 : 0.0,
    colorVariation: p.colorVariation,
    finish: p.finish,
    grainDirection: 'vertical',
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
          ? 0.86
          : 0.04,
    textureScale: p.textureScale,
    wear: p.wearRatio * 0.6,
    rust: p.accentMaterial.startsWith('metal-') ? p.wearRatio * 0.12 : 0.0,
    colorVariation: p.colorVariation * 0.4,
    finish: p.accentMaterial === 'metal-chrome' ? 'gloss' : p.finish,
    grainDirection: 'horizontal',
    tintSeed: accentSeed,
  };

  const screenTint = p.remoteStyle === 'ac-climate' ? '#7dd3fc' : '#38bdf8';
  const rawLed: PartMaterialSpec = {
    preset: 'display-glass',
    baseColor: p.isLit ? screenTint : '#1b2028',
    roughness: 0.16,
    metalness: 0.06,
    textureScale: 1.0,
    wear: 0,
    rust: 0,
    colorVariation: 0.01,
    finish: 'gloss',
    screenPattern: p.isLit ? (p.hasScreen ? 'generic-ui' : 'solid-color') : 'off',
    emissiveIntensity: p.isLit ? 0.9 : 0,
    grainDirection: 'horizontal',
    tintSeed: ledSeed,
  };

  const body = harmonizeSteampunkMaterial(
    designStyle,
    'mahogany-wood',
    harmonizeRetroFuturistMaterial(designStyle, 'cream-shell', rawBody, {
      defaultBaseColor: REMOTE_CONTROL_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: REMOTE_CONTROL_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: REMOTE_CONTROL_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'body'),
    }),
    {
      defaultBaseColor: REMOTE_CONTROL_DEFAULT_PARAMETERS.bodyColor,
      defaultWear: REMOTE_CONTROL_DEFAULT_PARAMETERS.wearRatio,
      defaultRoughness: REMOTE_CONTROL_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'body') : undefined,
    },
  );

  const accent = harmonizeSteampunkMaterial(
    designStyle,
    'aged-brass',
    harmonizeRetroFuturistMaterial(designStyle, 'chrome-trim', rawAccent, {
      defaultBaseColor: REMOTE_CONTROL_DEFAULT_PARAMETERS.accentColor,
      defaultWear: REMOTE_CONTROL_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: REMOTE_CONTROL_DEFAULT_PARAMETERS.roughness,
      condition,
      slotOverride: resolveDesignSlotOverride(recipe, 'accent'),
    }),
    {
      defaultBaseColor: REMOTE_CONTROL_DEFAULT_PARAMETERS.accentColor,
      defaultWear: REMOTE_CONTROL_DEFAULT_PARAMETERS.wearRatio * 0.6,
      defaultRoughness: REMOTE_CONTROL_DEFAULT_PARAMETERS.roughness,
      condition: isSteampunk ? condition : undefined,
      slotOverride: isSteampunk ? resolveDesignSlotOverride(recipe, 'accent') : undefined,
    },
  );

  const led = harmonizeRetroFuturistMaterial(designStyle, 'amber-glow', rawLed, {
    defaultBaseColor: p.isLit ? screenTint : '#1b2028',
    defaultWear: 0,
    defaultRoughness: 0.16,
    condition: isSteampunk ? undefined : condition,
    slotOverride: resolveDesignSlotOverride(recipe, 'led'),
  });

  return { body, accent, led };
}

export function generateRemoteControlAsset(
  recipe: AssetRecipe<RemoteControlParameters>,
): AssetResult<RemoteControlParameters> {
  const startTime = nowMs();
  const params = recipe.parameters;
  const lod = recipe.lod;
  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const extraDiagnostics: Diagnostic[] = [];

  const isStreaming = params.remoteStyle === 'streaming-minimal';
  const isAc = params.remoteStyle === 'ac-climate';
  const isRetro = params.remoteStyle === 'retro-clicker';
  const isCradle = params.standStyle === 'cradle';
  const isPs1 = style === 'retro-ps1';
  const bevel = lod === 2 || isPs1 ? 0 : 0.0022;

  const w = params.widthMeters;
  const l = params.lengthMeters;
  const t = params.thicknessMeters;
  const halfW = w * 0.5;
  const halfL = l * 0.5;

  const builder = createAssemblyBuilder();
  const materials = createRemoteMaterials(recipe);
  const accentSeed = deriveSubSeedInt(
    recipe.seed,
    REMOTE_CONTROL_GENERATOR_ID,
    REMOTE_CONTROL_GENERATOR_VERSION,
    'accent',
  );

  // Build remote body in local coordinates centered at XZ=0, bottom face at y=0, top buttons at y=t, tip at z=-halfL
  const localBodyParts: MeshData[] = [];
  const localAccentParts: MeshData[] = [];
  const localLedParts: MeshData[] = [];
  const localSolarParts: MeshData[] = [];

  const cornerR = isPs1 || lod === 2 ? 0 : isRetro ? 0.004 : Math.min(halfW * 0.45, 0.012);
  const hullShape = cornerR > 0 ? 'rounded-rectangle' : 'rectangle';

  if (isRetro) {
    // Boxy 1970s clicker: wood/metal outer sleeve + brushed inner bezel faceplate
    localBodyParts.push(
      buildExtrudedPanelMesh({
        shape: hullShape,
        widthMeters: w,
        depthMeters: l,
        thicknessMeters: t,
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel,
        lod,
        style,
        yBottomMeters: 0,
      }),
    );
    localAccentParts.push(
      buildExtrudedPanelMesh({
        shape: 'rectangle',
        widthMeters: w * 0.78,
        depthMeters: l * 0.86,
        thicknessMeters: 0.003,
        bevelMeters: 0,
        lod: 2,
        style,
        yBottomMeters: t - 0.0005,
      }),
    );
    // 4 mechanical chrome click paddles
    const keyCount = lod === 2 ? 2 : 4;
    const keySpan = l * 0.62;
    for (let k = 0; k < keyCount; k += 1) {
      const kz = -keySpan * 0.5 + (k / Math.max(1, keyCount - 1)) * keySpan;
      localAccentParts.push(buildBoxPanel(w * 0.48, 0.0055, 0.014, 0, t + 0.0025, kz, 0, 2, style));
    }
    localLedParts.push(buildBoxPanel(w * 0.4, 0.004, 0.004, 0, t * 0.55, -halfL - 0.0005, 0, 2, style));
  } else {
    // Sleek ergonomic contour: lower spine + tapered upper face deck
    const lowerT = t * 0.55;
    const upperT = t - lowerT;
    localBodyParts.push(
      buildExtrudedPanelMesh({
        shape: hullShape,
        widthMeters: w * 0.86,
        depthMeters: l * 0.94,
        thicknessMeters: lowerT + 0.001,
        cornerRadiusMeters: cornerR * 0.75,
        bevelMeters: bevel * 0.6,
        lod,
        style,
        yBottomMeters: 0,
      }),
      buildExtrudedPanelMesh({
        shape: hullShape,
        widthMeters: w,
        depthMeters: l,
        thicknessMeters: upperT,
        cornerRadiusMeters: cornerR,
        bevelMeters: bevel,
        lod,
        style,
        yBottomMeters: lowerT,
      }),
    );

    // Front IR transmitter window + lens dome on -Z tip
    localLedParts.push(buildBoxPanel(w * 0.36, 0.005, 0.004, 0, t * 0.6, -halfL - 0.0004, 0, 2, style));
    if (lod === 0) {
      localLedParts.push(
        translateMesh(
          rotateMeshEulerXYZ(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: 0.0038 },
                { y: 0.0032, radius: 0.0022 },
              ],
              radialSegments: 8,
              capBottom: true,
              capTop: true,
            }),
            -Math.PI * 0.5,
            0,
            0,
          ),
          0,
          t * 0.6,
          -halfL - 0.001,
        ),
      );
    }

    // Top cursor / LCD zone layout along Z (front=-halfL to back=+halfL)
    let cursorZ = -halfL + 0.014;

    if (params.hasScreen) {
      const scrW = w * (isAc ? 0.74 : 0.68);
      const scrL = isAc ? l * 0.3 : Math.min(0.044, l * 0.22);
      const scrCenterZ = cursorZ + scrL * 0.5;
      if (lod < 2) {
        localAccentParts.push(
          buildBoxPanel(scrW + 0.005, 0.003, scrL + 0.005, 0, t + 0.0004, scrCenterZ, 0, 2, style),
        );
      }
      localLedParts.push(
        buildBoxPanel(scrW, 0.0025, scrL, 0, t + 0.0012, scrCenterZ, 0, 2, style),
      );
      cursorZ += scrL + 0.012;
    } else if (!isStreaming) {
      // Top power pill button + microphone pinhole boss
      localAccentParts.push(
        lod === 0 && !isPs1
          ? translateMesh(
              buildDomedButtonMesh({
                radiusMeters: 0.0044,
                thicknessMeters: 0.0028,
                axis: 'y',
                lod: 2,
                style,
              }),
              -halfW * 0.45,
              t - 0.0002,
              cursorZ,
            )
          : buildBoxPanel(0.01, 0.003, 0.007, -halfW * 0.45, t + 0.001, cursorZ, 0, 2, style),
      );
      if (lod === 0) {
        localAccentParts.push(
          !isPs1
            ? translateMesh(
                buildDomedButtonMesh({
                  radiusMeters: 0.0028,
                  thicknessMeters: 0.002,
                  axis: 'y',
                  lod: 2,
                  style,
                }),
                halfW * 0.42,
                t - 0.0002,
                cursorZ,
              )
            : buildBoxPanel(0.006, 0.002, 0.006, halfW * 0.42, t + 0.0008, cursorZ, 0, 2, style),
        );
      }
      cursorZ += 0.012;
    }

    // D-pad ring + center OK cap OR Knurled Jog/Shuttle Wheel (omitted on simple AC units)
    if (!isAc) {
      const dpadR = Math.min(halfW * 0.68, 0.015);
      const dpadZ = cursorZ + dpadR + 0.004;
      const segs = lod === 2 ? 6 : lod === 1 ? 10 : 16;

      if (params.hasShuttleWheel && lod < 2) {
        localAccentParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: dpadR * 1.05 },
                { y: 0.0042, radius: dpadR * 1.02 },
                { y: 0.0048, radius: dpadR * 0.72 },
                { y: 0.0032, radius: dpadR * 0.56 },
              ],
              radialSegments: lod === 0 ? 18 : 10,
              capBottom: true,
              capTop: true,
            }),
            0,
            t - 0.0002,
            dpadZ,
          ),
        );
        if (lod === 0) {
          // 8 radial knurl/grip ticks around shuttle rim
          for (let n = 0; n < 8; n += 1) {
            const ang = (n / 8) * Math.PI * 2;
            localBodyParts.push(
              translateMesh(
                rotateMeshEulerXYZ(buildBoxPanel(0.0025, 0.0035, 0.0045, 0, 0, 0, 0, 2, style), 0, -ang, 0),
                Math.sin(ang) * dpadR * 0.9,
                t + 0.0034,
                dpadZ + Math.cos(ang) * dpadR * 0.9,
              ),
            );
          }
        }
      } else {
        localAccentParts.push(
          translateMesh(
            buildRevolutionSurfaceMesh({
              profile: [
                { y: 0, radius: dpadR },
                { y: 0.0028, radius: dpadR * 0.92 },
              ],
              radialSegments: segs,
              capBottom: true,
              capTop: true,
            }),
            0,
            t - 0.0002,
            dpadZ,
          ),
        );
        if (lod < 2) {
          // Inner center OK puck
          localBodyParts.push(
            lod === 0 && !isPs1
              ? translateMesh(
                  buildDomedButtonMesh({
                    radiusMeters: dpadR * 0.44,
                    thicknessMeters: 0.0038,
                    axis: 'y',
                    lod: 2,
                    style,
                  }),
                  0,
                  t,
                  dpadZ,
                )
              : translateMesh(
                  buildRevolutionSurfaceMesh({
                    profile: [
                      { y: 0, radius: dpadR * 0.44 },
                      { y: 0.0035, radius: dpadR * 0.4 },
                    ],
                    radialSegments: segs,
                    capBottom: true,
                    capTop: true,
                  }),
                  0,
                  t,
                  dpadZ,
                ),
          );
        }
      }
      cursorZ = dpadZ + dpadR + 0.011;

      // Dedicated Volume (+/-) and Channel (^/v) rocker bars on tv-standard & universal-pro
      if (!isStreaming && lod < 2) {
        const rockerLen = Math.min(0.024, Math.max(0.016, l * 0.11));
        const rockerZ = cursorZ + rockerLen * 0.45;
        for (const sx of [-1, 1] as const) {
          localAccentParts.push(
            buildBoxPanel(w * 0.2, 0.0036, rockerLen, sx * halfW * 0.56, t + 0.0012, rockerZ, 0, 2, style),
          );
        }
        localAccentParts.push(
          buildBoxPanel(w * 0.18, 0.003, 0.008, 0, t + 0.001, rockerZ, 0, 2, style),
        );
        cursorZ = rockerZ + rockerLen * 0.5 + 0.01;
      }
    }

    // Keypad rows below D-pad / rockers / screen
    const bottomReserve = params.hasSolarStrip ? 0.032 : 0.014;
    const rows = lod === 2 ? Math.min(2, params.buttonRows) : params.buttonRows;
    const availZ = Math.max(0.016, halfL - bottomReserve - cursorZ);
    const rowStep = Math.min(0.014, availZ / Math.max(1, rows));
    const cols = isStreaming || isAc ? 2 : 3;
    const colW = cols === 2 ? w * 0.28 : w * 0.21;
    const colSpan = w * 0.64;

    for (let r = 0; r < rows; r += 1) {
      const rz = cursorZ + r * rowStep;
      if (rz > halfL - bottomReserve + 0.003) break;
      for (let c = 0; c < cols; c += 1) {
        const cx = ((c / (cols - 1)) - 0.5) * colSpan;
        localAccentParts.push(
          buildBoxPanel(colW, 0.0026, 0.006, cx, t + 0.0008, rz, 0, 2, style),
        );
      }
    }

    // Optional photovoltaic solar charging strip at bottom chin
    if (params.hasSolarStrip) {
      const solarW = w * 0.72;
      const solarD = 0.016;
      const solarZ = halfL - 0.014;
      if (lod < 2) {
        localAccentParts.push(
          buildBoxPanel(solarW + 0.004, 0.0025, solarD + 0.004, 0, t + 0.0004, solarZ, 0, 2, style),
        );
      }
      localSolarParts.push(
        buildBoxPanel(solarW, 0.0022, solarD, 0, t + 0.001, solarZ, 0, 2, style),
      );
      if (lod === 0) {
        for (const bx of [-solarW * 0.25, 0, solarW * 0.25] as const) {
          localAccentParts.push(
            buildBoxPanel(0.0012, 0.0025, solarD, bx, t + 0.0012, solarZ, 0, 2, style),
          );
        }
      }
    }
  }

  // Transform remote body depending on standStyle: 'flat' (resting pads Y=0) vs 'cradle' (upright angled in dock)
  const dockParts: MeshData[] = [];
  const padH = 0.0015;
  let bodyMesh: MeshData;
  let accentMesh: MeshData | null;
  let ledMesh: MeshData | null;
  let solarMesh: MeshData | null;
  let effectiveHeight = t + padH;
  let socketPos: readonly [number, number, number] = [0, t * 0.5, 0];
  let sideSocketPos: readonly [number, number, number] = [halfW, t * 0.5, 0];

  if (isCradle) {
    // Tabletop Charging Cradle grounded at Y = 0
    const cradleW = w * 1.45;
    const cradleD = Math.max(0.078, l * 0.44);
    const cradleH = 0.026;
    const segs = lod === 2 ? 8 : lod === 1 ? 12 : 18;
    dockParts.push(
      buildExtrudedPanelMesh({
        shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
        widthMeters: cradleW,
        depthMeters: cradleD,
        thicknessMeters: cradleH * 0.45,
        cornerRadiusMeters: 0.012,
        bevelMeters: bevel * 0.6,
        lod,
        style,
        yBottomMeters: 0,
      }),
      translateMesh(
        buildExtrudedPanelMesh({
          shape: lod === 2 ? 'rectangle' : 'rounded-rectangle',
          widthMeters: cradleW * 0.88,
          depthMeters: cradleD * 0.65,
          thicknessMeters: cradleH * 0.6,
          cornerRadiusMeters: 0.009,
          bevelMeters: bevel * 0.5,
          lod,
          style,
          yBottomMeters: cradleH * 0.4,
        }),
        0,
        0,
        -cradleD * 0.08,
      ),
    );
    if (lod === 0) {
      dockParts.push(
        translateMesh(
          buildRevolutionSurfaceMesh({
            profile: [
              { y: 0, radius: 0.004 },
              { y: 0.008, radius: 0.003 },
            ],
            radialSegments: segs,
            capBottom: true,
            capTop: true,
          }),
          0,
          cradleH * 0.4,
          0,
        ),
      );
    }

    const tiltRad = 1.08; // ~62 deg upright, tip UP/back, buttons facing viewer +Z
    const liftY = halfL * Math.sin(tiltRad) + 0.016;
    const shiftZ = 0.006;
    const orient = (m: MeshData): MeshData =>
      translateMesh(rotateMeshEulerXYZ(m, tiltRad, 0, 0), 0, liftY, shiftZ);

    bodyMesh = orient(mergeMeshes(localBodyParts));
    accentMesh = mergeMeshes([
      ...dockParts,
      orient(mergeMeshes(localAccentParts)),
    ]);
    ledMesh = localLedParts.length > 0 ? orient(mergeMeshes(localLedParts)) : null;
    solarMesh = localSolarParts.length > 0 ? orient(mergeMeshes(localSolarParts)) : null;
    effectiveHeight = liftY + halfL * Math.sin(tiltRad) + t * Math.cos(tiltRad);
    socketPos = [0, liftY, shiftZ + t];
    sideSocketPos = [halfW, liftY, shiftZ];
  } else {
    // Flat resting on desk with discrete elastomer pads at Y = 0
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        dockParts.push(
          lod < 2 && !isPs1
            ? translateMesh(
                buildLevelingGlideMesh({
                  radiusMeters: 0.0048,
                  heightMeters: padH,
                  lod: 2,
                  style,
                }),
                sx * halfW * 0.55,
                0,
                sz * halfL * 0.72,
              )
            : buildBoxPanel(0.008, padH, 0.008, sx * halfW * 0.55, padH * 0.5, sz * halfL * 0.72, 0, 2, style),
        );
      }
    }
    const lift = (m: MeshData): MeshData => translateMesh(m, 0, padH, 0);
    bodyMesh = lift(mergeMeshes(localBodyParts));
    accentMesh = mergeMeshes([
      ...dockParts,
      lift(mergeMeshes(localAccentParts)),
    ]);
    ledMesh = localLedParts.length > 0 ? lift(mergeMeshes(localLedParts)) : null;
    solarMesh = localSolarParts.length > 0 ? lift(mergeMeshes(localSolarParts)) : null;
  }

  // V2 Design Style Components (Atompunk & Steampunk)
  const extraAccent: MeshData[] = [];
  const trimEnabled = isComponentInstanceEnabled(recipe, 'perimeter-trim', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && trimEnabled && lod < 2) {
    const trimW = Math.max(0.004, readComponentParamNumber(recipe, 'perimeter-trim', 'widthMeters', 0.005));
    const trimRaw = buildPerimeterTrimComponent({
      widthMeters: w + 0.003,
      spanMeters: l + 0.003,
      trimThicknessMeters: trimW,
      trimDepthMeters: Math.max(0.004, t * 0.45),
      cornerRadiusMeters: 0.009,
      orientation: 'xz',
      lod,
      style,
    });
    if (isCradle) {
      const tiltRad = 1.08;
      const liftY = halfL * Math.sin(tiltRad) + 0.016;
      extraAccent.push(translateMesh(rotateMeshEulerXYZ(trimRaw, tiltRad, 0, 0), 0, liftY, 0.006));
    } else {
      extraAccent.push(translateMesh(trimRaw, 0, padH + t * 0.5, 0));
    }
  }

  const lightsEnabled = isComponentInstanceEnabled(recipe, 'status-lights', designStyle === 'atompunk');
  if (designStyle === 'atompunk' && lightsEnabled && lod < 2) {
    const cluster = buildLightStripComponent({
      orientation: 'horizontal',
      slotCount: 3,
      slotLengthMeters: 0.006,
      slotWidthMeters: 0.0025,
      slotDepthMeters: 0.002,
      spacingMeters: 0.0035,
      withChromeSurround: lod === 0,
      lod: 1,
      style,
    });
    const ly = isCradle ? 0.012 : padH + t + 0.001;
    const lz = isCradle ? Math.max(0.036, l * 0.21) : -halfL + 0.012;
    const rot = isCradle ? 0 : -Math.PI * 0.5;
    builder.addPart({
      partId: 'atompunk-remote-pocket',
      parentId: 'remote-body',
      label: 'Atompunk Relay Pocket',
      materialSlot: 'accent',
      material: createRetroFuturistMaterial('dark-recess', { tintSeed: accentSeed }),
      mesh: translateMesh(rotateMeshEulerXYZ(cluster.darkPocketMesh, rot, 0, 0), 0, ly, lz),
    });
    builder.addPart({
      partId: 'atompunk-remote-lenses',
      parentId: 'remote-body',
      label: 'Atompunk Amber Status Lenses',
      materialSlot: 'led',
      material: createRetroFuturistMaterial('amber-glow', { tintSeed: accentSeed }),
      mesh: translateMesh(rotateMeshEulerXYZ(cluster.glowLensMesh, rot, 0, 0), 0, ly, lz),
    });
    if (cluster.bezelMesh) {
      extraAccent.push(translateMesh(rotateMeshEulerXYZ(cluster.bezelMesh, rot, 0, 0), 0, ly, lz));
    }
  }

  if (designStyle === 'steampunk' && lod < 2) {
    const gearsEnabled = isComponentInstanceEnabled(recipe, 'side-gears', true);
    if (gearsEnabled) {
      const requestedGearR = readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', 0.025) * 0.56;
      const gearR = isCradle
        ? Math.max(0.011, Math.min(0.018, requestedGearR))
        : Math.max(0.005, Math.min(padH + t * 0.5 - 0.001, 0.01));
      const gearThick = Math.max(
        0.003,
        Math.min(0.007, readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.006) * 0.75),
      );
      const gearY = isCradle ? sideSocketPos[1] : Math.max(padH + t * 0.5, gearR + 0.001);
      const gear = rotateMeshEulerXYZ(
        buildGearComponent({
          outerRadiusMeters: gearR,
          thicknessMeters: gearThick,
          teethCount: 8,
          lod: 1,
          style,
        }),
        0,
        Math.PI * 0.5,
        0,
      );
      extraAccent.push(translateMesh(gear, sideSocketPos[0] + 0.002, gearY, sideSocketPos[2]));
    }

    const gaugeEnabled = isComponentInstanceEnabled(recipe, 'pressure-gauge', true);
    if (gaugeEnabled) {
      const dialR = Math.max(
        0.01,
        Math.min(0.016, readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', 0.018) * 0.65),
      );
      const dial = buildAnalogDialComponent({
        radiusMeters: dialR,
        depthMeters: 0.004,
        includeStem: false,
        lod: 1,
        style,
      });
      const gx = 0;
      const gy = isCradle ? effectiveHeight * 0.55 : padH + t + 0.0015;
      const gz = isCradle ? 0.018 : -halfL * 0.48;
      const dxRot = isCradle ? -0.45 : -Math.PI * 0.5;
      extraAccent.push(
        translateMesh(rotateMeshEulerXYZ(dial.housingMesh, dxRot, 0, 0), gx, gy, gz),
      );
      builder.addPart({
        partId: 'steampunk-remote-gauge-dial',
        parentId: 'remote-body',
        label: 'Steampunk Telegraph Gauge Dial',
        materialSlot: 'accent',
        material: createSteampunkMaterial('gauge-dial', { tintSeed: accentSeed }),
        mesh: translateMesh(rotateMeshEulerXYZ(dial.dialMesh, dxRot, 0, 0), gx, gy, gz),
      });
    }
  }

  builder.addPart({
    partId: 'remote-body',
    parentId: null,
    label: 'Remote Control Body',
    materialSlot: 'body',
    material: materials.body,
    mesh: bodyMesh,
  });

  const finalAccent = [accentMesh, ...extraAccent].filter((m): m is MeshData => m !== null);
  if (finalAccent.length > 0) {
    builder.addPart({
      partId: 'remote-buttons-and-stand',
      parentId: 'remote-body',
      label: 'Keypad, D-Pad Ring & Support',
      materialSlot: 'accent',
      material: materials.accent,
      mesh: mergeMeshes(finalAccent),
    });
  }

  if (ledMesh) {
    builder.addPart({
      partId: 'remote-screen-and-ir',
      parentId: 'remote-body',
      label: 'Display Window & IR Emitter',
      materialSlot: 'led',
      material: materials.led,
      mesh: ledMesh,
    });
  }

  if (solarMesh) {
    builder.addPart({
      partId: 'remote-solar-panel',
      parentId: 'remote-body',
      label: 'Photovoltaic Solar Charging Cell Strip',
      materialSlot: 'accent',
      material: {
        preset: 'display-glass',
        baseColor: '#132138',
        roughness: 0.14,
        metalness: 0.25,
        textureScale: 1.0,
        wear: 0,
        rust: 0,
        colorVariation: 0.01,
        finish: 'gloss',
        grainDirection: 'horizontal',
        tintSeed: accentSeed + 7,
      },
      mesh: solarMesh,
    });
  }

  builder.addInternalSocket({
    id: 'front-panel',
    ownerPartId: 'remote-body',
    socketType: 'surface',
    position: [socketPos[0], socketPos[1], socketPos[2]],
    normal: [0, 1, 0],
    compatibleTags: ['perimeter-trim', 'light-strip', 'analog-dial'],
    isRequired: false,
  });
  builder.addInternalSocket({
    id: 'housing-side',
    ownerPartId: 'remote-body',
    socketType: 'socket',
    position: [sideSocketPos[0], sideSocketPos[1], sideSocketPos[2]],
    normal: [1, 0, 0],
    compatibleTags: ['gear'],
    isRequired: false,
  });

  builder.addSupportSurface({
    id: 'bottom',
    polygon: [
      [-halfW, 0, -halfL],
      [halfW, 0, -halfL],
      [halfW, 0, halfL],
      [-halfW, 0, halfL],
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
    compatibleTags: ['coffee-table', 'desk', 'nightstand', 'interior'],
  });

  const generationTimeMs = Math.max(0.05, nowMs() - startTime);
  return builder.build(recipe, extraDiagnostics, generationTimeMs);
}
