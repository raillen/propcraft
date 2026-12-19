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
import { buildDomedButtonMesh } from '../../shared/detail-primitives';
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
  buildCoopedStavesMesh,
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

function buildAshtrayTopMesh(
  width: number,
  depth: number,
  isRound: boolean,
  lod: AssetLod,
  style: ArtisticStyleId,
  radialSegs: number,
): MeshData {
  const trayH = 0.014;
  const parts: MeshData[] = [];
  if (isRound) {
    const r = clamp(width * 0.22, 0.045, 0.095);
    const innerR = r * 0.74;
    parts.push(
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0, radius: r * 0.92 },
          { y: trayH * 0.6, radius: r },
          { y: trayH, radius: r },
        ],
        radialSegments: Math.max(10, Math.floor(radialSegs * 0.65)),
        capBottom: true,
        capTop: false,
      }),
      buildAnnularRimMesh({
        yMeters: trayH,
        innerRadiusMeters: innerR,
        outerRadiusMeters: r,
        radialSegments: Math.max(10, Math.floor(radialSegs * 0.65)),
        normalY: 1,
      }),
      buildRevolutionSurfaceMesh({
        profile: [
          { y: 0.004, radius: innerR },
          { y: trayH, radius: innerR },
        ],
        radialSegments: Math.max(10, Math.floor(radialSegs * 0.65)),
        invertNormals: true,
        capBottom: true,
        capTop: false,
      }),
    );
    const barCount = lod === 0 ? 4 : 2;
    const span = innerR * 1.65;
    for (let i = 0; i < barCount; i += 1) {
      const zOff = (i - (barCount - 1) * 0.5) * (span / Math.max(1, barCount));
      parts.push(buildBox(span * 0.92, 0.004, 0.004, 0, trayH - 0.004, zOff, 0, lod, style));
    }
  } else {
    const tw = clamp(width * 0.34, 0.09, 0.22);
    const td = clamp(depth * 0.34, 0.075, 0.14);
    const rim = 0.01;
    parts.push(
      buildBox(tw, 0.004, td, 0, 0, 0, 0.001, lod, style),
      buildBox(tw, trayH, rim, 0, 0, td * 0.5 - rim * 0.5, 0.001, lod, style),
      buildBox(tw, trayH, rim, 0, 0, -td * 0.5 + rim * 0.5, 0.001, lod, style),
      buildBox(rim, trayH, td - rim * 2, -tw * 0.5 + rim * 0.5, 0, 0, 0.001, lod, style),
      buildBox(rim, trayH, td - rim * 2, tw * 0.5 - rim * 0.5, 0, 0, 0.001, lod, style),
    );
    const barCount = lod === 0 ? 5 : 3;
    for (let i = 0; i < barCount; i += 1) {
      const xOff = (i - (barCount - 1) * 0.5) * ((tw - rim * 2.5) / barCount);
      parts.push(buildBox(0.004, 0.004, td - rim * 2.2, xOff, trayH - 0.005, 0, 0, lod, style));
    }
  }
  return mergeMeshes(parts);
}

function buildServiceDoorMesh(
  doorW: number,
  doorH: number,
  depthBoost: number,
  lod: AssetLod,
  style: ArtisticStyleId,
  cylinderRadiusMeters?: number,
): MeshData {
  const frameT = 0.009;
  const frameD = 0.006 + depthBoost;
  const edgeZ =
    cylinderRadiusMeters !== undefined && cylinderRadiusMeters > doorW * 0.55
      ? Math.sqrt(cylinderRadiusMeters * cylinderRadiusMeters - (doorW * 0.5) * (doorW * 0.5)) -
        cylinderRadiusMeters
      : 0;
  const midZ = edgeZ * 0.45;
  const hingeH = 0.026;
  const parts: MeshData[] = [
    // Solid recessed door leaf backing plate centered vertically around Y=0 (yBottom = -doorH/2 + frameT/2)
    buildBox(doorW - frameT, doorH - frameT, Math.max(0.005, frameD * 0.75 + Math.abs(edgeZ) * 0.8), 0, -doorH * 0.5 + frameT * 0.5, edgeZ * 0.5, 0.001, lod, style),
    // Perimeter reveal frame hugging chord edges (all coordinates in yBottom)
    buildBox(doorW, frameT, frameD, 0, doorH * 0.5 - frameT, midZ + frameD * 0.35, 0.001, lod, style),
    buildBox(doorW, frameT, frameD, 0, -doorH * 0.5, midZ + frameD * 0.35, 0.001, lod, style),
    buildBox(frameT, doorH - frameT * 2, frameD + Math.abs(edgeZ), -doorW * 0.5 + frameT * 0.5, -doorH * 0.5 + frameT, edgeZ * 0.5 + frameD * 0.3, 0.001, lod, style),
    buildBox(frameT, doorH - frameT * 2, frameD + Math.abs(edgeZ), doorW * 0.5 - frameT * 0.5, -doorH * 0.5 + frameT, edgeZ * 0.5 + frameD * 0.3, 0.001, lod, style),
  ];
  // Two barrel hinges flush on left jamb
  if (lod === 0 && style !== 'retro-ps1') {
    const barrel = buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: 0.0052 },
        { y: hingeH * 0.12, radius: 0.0062 },
        { y: hingeH * 0.88, radius: 0.0062 },
        { y: hingeH, radius: 0.0052 },
      ],
      radialSegments: 8,
      capBottom: true,
      capTop: true,
    });
    const hx = -doorW * 0.5 + frameT * 0.35;
    const hz = edgeZ + frameD * 0.55;
    parts.push(
      translateMesh(barrel, hx, doorH * 0.24 - hingeH * 0.5, hz),
      translateMesh(barrel, hx, -doorH * 0.24 - hingeH * 0.5, hz),
    );
  } else {
    parts.push(
      buildBox(0.009, hingeH, 0.012, -doorW * 0.5 + frameT * 0.35, doorH * 0.24 - hingeH * 0.5, edgeZ + frameD * 0.45, 0.002, lod, style),
      buildBox(0.009, hingeH, 0.012, -doorW * 0.5 + frameT * 0.35, -doorH * 0.24 - hingeH * 0.5, edgeZ + frameD * 0.45, 0.002, lod, style),
    );
  }
  // Triangle utility lock escutcheon on right chord face
  const lockX = doorW * 0.3;
  const lockZ =
    cylinderRadiusMeters !== undefined && cylinderRadiusMeters > Math.abs(lockX)
      ? Math.sqrt(cylinderRadiusMeters * cylinderRadiusMeters - lockX * lockX) - cylinderRadiusMeters
      : 0;
  const lockEscutcheon = rotateMeshEulerXYZ(
    buildRevolutionSurfaceMesh({
      profile: [
        { y: 0, radius: 0.014 },
        { y: 0.006, radius: 0.012 },
      ],
      radialSegments: 10,
      capBottom: true,
      capTop: true,
    }),
    Math.PI * 0.5,
    0,
    0,
  );
  parts.push(translateMesh(lockEscutcheon, lockX, 0, lockZ + frameD * 0.5));
  // Keyway slit bar centered at Y=0
  parts.push(buildBox(0.005, 0.012, 0.006, lockX, -0.006, lockZ + frameD * 0.78, 0, lod, style));
  return mergeMeshes(parts);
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
    const useSlatted = p.claddingStyle === 'slatted-wood' && lod < 2;
    const useFluted = p.claddingStyle === 'fluted' && lod < 2;
    const usePerforated = p.claddingStyle === 'perforated' && lod < 2;
    const slatThick = useSlatted ? 0.013 : 0;
    const coreOuterR = Math.max(innerR + 0.004, outerR - slatThick);

    // Grounded circular plinth pedestal
    const baseProfile: RadialProfilePoint[] = [
      { y: 0, radius: outerR * 1.03 },
      { y: plinthH * 0.7, radius: outerR * 1.03 },
      { y: plinthH, radius: coreOuterR * 0.94 },
    ];
    const outerProfile: RadialProfilePoint[] = [
      { y: plinthH, radius: coreOuterR * 0.94 },
      { y: plinthH + 0.04, radius: coreOuterR * 0.98 },
      { y: bodyTopY - 0.03, radius: coreOuterR },
      { y: bodyTopY, radius: coreOuterR },
    ];
    const innerProfile: RadialProfilePoint[] = [
      { y: floorTopY, radius: innerR * 0.95 },
      { y: bodyTopY, radius: innerR },
    ];

    const plinthParts: MeshData[] = [
      buildRevolutionSurfaceMesh({
        profile: baseProfile,
        radialSegments: radialSegs,
        capBottom: true,
        capTop: false,
      }),
    ];
    if (lod === 0 && style !== 'retro-ps1') {
      const anchorBolt = buildDomedButtonMesh({
        radiusMeters: 0.007,
        thicknessMeters: 0.005,
        axis: 'y',
        lod: 2,
        style,
      });
      const boltOrbit = outerR * 0.99;
      const boltY = plinthH * 0.72;
      for (let b = 0; b < 4; b += 1) {
        const theta = (b / 4) * Math.PI * 2 + Math.PI * 0.25;
        plinthParts.push(
          translateMesh(anchorBolt, Math.cos(theta) * boltOrbit, boltY, -Math.sin(theta) * boltOrbit),
        );
      }
    }
    const basePlinthMesh = mergeMeshes(plinthParts);

    const shellParts: MeshData[] = [
      ...(useSlatted ? [] : [basePlinthMesh]),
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
    ];

    if (useSlatted) {
      // Dark steel structural drum + bottom plinth stay behind wooden exterior staves
      builder.addPart({
        partId: 'cladding-core',
        parentId: 'shell',
        label: 'Galvanized Inner Drum & Base Plinth',
        materialSlot: 'metal',
        material: metalMat,
        mesh: mergeMeshes([
          basePlinthMesh,
          buildRevolutionSurfaceMesh({
            profile: outerProfile,
            radialSegments: radialSegs,
            capBottom: false,
            capTop: false,
          }),
        ]),
      });
      // Vertical perimeter timber slats seated on steel retention hoops
      const slatCount = lod === 0 ? 18 : 10;
      const slatH = bodyTopY - plinthH - 0.02;
      const slatW = Math.max(0.018, ((2 * Math.PI * outerR) / slatCount) * 0.66);
      const orbitR = outerR - slatThick * 0.5;
      for (let s = 0; s < slatCount; s += 1) {
        const theta = (s / slatCount) * Math.PI * 2;
        const slatBox = buildBox(slatW, slatH, slatThick, 0, plinthH + 0.01, orbitR, 0.002, lod, style);
        shellParts.push(rotateMeshEulerXYZ(slatBox, 0, theta, 0));
      }
    } else if (useFluted) {
      const flutedProfile: RadialProfilePoint[] = [
        { y: plinthH + 0.025, radius: outerR * 0.96 },
        { y: plinthH + 0.06, radius: outerR },
        { y: bodyTopY - 0.04, radius: outerR },
        { y: bodyTopY - 0.015, radius: outerR * 0.97 },
      ];
      shellParts.push(
        buildRevolutionSurfaceMesh({
          profile: [
            { y: plinthH, radius: outerR * 0.94 },
            { y: plinthH + 0.03, radius: outerR * 0.96 },
          ],
          radialSegments: radialSegs,
          capBottom: false,
          capTop: false,
        }),
        buildCoopedStavesMesh({
          profile: flutedProfile,
          staveCount: lod === 0 ? 18 : 10,
          grooveDepthMeters: 0.009,
          grooveWidthRatio: 0.18,
          radiusJitterPerStave: [],
        }),
        buildRevolutionSurfaceMesh({
          profile: [
            { y: bodyTopY - 0.02, radius: outerR * 0.97 },
            { y: bodyTopY, radius: outerR },
          ],
          radialSegments: radialSegs,
          capBottom: false,
          capTop: false,
        }),
      );
    } else {
      shellParts.push(
        buildRevolutionSurfaceMesh({
          profile: outerProfile,
          radialSegments: radialSegs,
          capBottom: false,
          capTop: false,
        }),
      );
    }

    builder.addPart({
      partId: 'shell',
      parentId: null,
      label: useSlatted
        ? 'Timber-Slatted Cylindrical Body'
        : useFluted
          ? 'Fluted Cylindrical Body'
          : 'Cylindrical Bin Body',
      materialSlot: 'shell',
      material: shellMat,
      mesh: mergeMeshes(shellParts),
    });

    if (usePerforated) {
      // Recessed dark steel punch-band backing + outer perforated grid straps
      const bandY0 = plinthH + (bodyTopY - plinthH) * 0.25;
      const bandY1 = plinthH + (bodyTopY - plinthH) * 0.75;
      const bandH = bandY1 - bandY0;
      const perfBacking = buildContouredBandMesh({
        yCenterMeters: (bandY0 + bandY1) * 0.5,
        widthMeters: bandH,
        thicknessMeters: 0.0025,
        radialSegments: radialSegs,
        verticalSamples: 2,
        radiusAtY: () => outerR - 0.0005,
        bevelMeters: 0.0005,
      });
      builder.addPart({
        partId: 'perforated-backing',
        parentId: 'shell',
        label: 'Perforated Band Cavity Backing',
        materialSlot: 'liner',
        material: linerMat,
        mesh: perfBacking,
      });
      const ribCount = lod === 0 ? 14 : 8;
      const ribParts: MeshData[] = [];
      const rowCount = lod === 0 ? 3 : 2;
      for (let r = 0; r < rowCount; r += 1) {
        const yRow = bandY0 + ((r + 0.5) / rowCount) * bandH;
        ribParts.push(
          buildContouredBandMesh({
            yCenterMeters: yRow,
            widthMeters: bandH * 0.16,
            thicknessMeters: 0.0055,
            radialSegments: radialSegs,
            verticalSamples: 2,
            radiusAtY: () => outerR,
            bevelMeters: 0.001,
          }),
        );
      }
      for (let s = 0; s < ribCount; s += 1) {
        const theta = (s / ribCount) * Math.PI * 2;
        ribParts.push(
          rotateMeshEulerXYZ(
            buildBox(0.012, bandH, 0.006, 0, bandY0, outerR + 0.001, 0.001, lod, style),
            0,
            theta,
            0,
          ),
        );
      }
      builder.addPart({
        partId: 'perforated-grid',
        parentId: 'shell',
        label: 'Perforated Louver Grid',
        materialSlot: 'shell',
        material: shellMat,
        mesh: mergeMeshes(ribParts),
      });
    }

    // Decorative reinforcing horizontal metal bands at LOD0–1
    if (lod <= 1) {
      const bandMeshes: MeshData[] = [
        buildContouredBandMesh({
          yCenterMeters: plinthH + (bodyTopY - plinthH) * 0.22,
          widthMeters: isRetro ? 0.032 : 0.024,
          thicknessMeters: isRetro ? 0.009 : 0.006,
          radialSegments: radialSegs,
          verticalSamples: 2,
          radiusAtY: () => outerR * 0.995,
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

      if (p.hasServiceDoor) {
        const doorH = clamp((bodyTopY - plinthH) * 0.36, 0.14, 0.24);
        const doorW = clamp(outerR * 0.68, 0.11, 0.18);
        const doorMesh = buildServiceDoorMesh(doorW, doorH, useFluted ? 0.006 : 0.004, lod, style, outerR);
        const doorY = plinthH + (bodyTopY - plinthH) * 0.5;
        const doorPlaced =
          isRetro || isSteampunk || usePerforated
            ? translateMesh(rotateMeshEulerXYZ(doorMesh, 0, Math.PI * 0.5, 0), outerR + 0.002, doorY, 0)
            : translateMesh(doorMesh, 0, doorY, outerR + 0.002);
        builder.addPart({
          partId: 'service-door',
          parentId: 'shell',
          label: 'Service Access Door',
          materialSlot: 'metal',
          material: metalMat,
          mesh: doorPlaced,
        });
      }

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

      if (p.hasAshtrayTop && lod < 2) {
        builder.addPart({
          partId: 'ashtray-top',
          parentId: 'lid',
          label: 'Ashtray Snuffer Top',
          materialSlot: 'metal',
          material: metalMat,
          mesh: translateMesh(
            buildAshtrayTopMesh(p.widthMeters, p.depthMeters, true, lod, style, radialSegs),
            0,
            domeTopY - 0.006,
            0,
          ),
        });
      }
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

      if (p.hasAshtrayTop && lod < 2) {
        const rawAsh = translateMesh(
          buildAshtrayTopMesh(p.widthMeters, p.depthMeters, true, lod, style, radialSegs),
          0,
          lidH - 0.002,
          0,
        );
        const ashPlaced = translateMesh(
          rotateMeshEulerXYZ(translateMesh(rawAsh, 0, 0, -hingeZ), -degreesToRadians(p.lidAngleDegrees), 0, 0),
          0,
          hingeY,
          hingeZ,
        );
        builder.addPart({
          partId: 'ashtray-top',
          parentId: 'lid',
          label: 'Ashtray Snuffer Top',
          materialSlot: 'metal',
          material: metalMat,
          pivot: [0, hingeY, hingeZ],
          mesh: ashPlaced,
        });
      }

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

    const useSlatted = p.claddingStyle === 'slatted-wood' && lod < 2;
    const useFluted = p.claddingStyle === 'fluted' && lod < 2;
    const usePerforated = p.claddingStyle === 'perforated' && lod < 2;
    const slatDepth = useSlatted ? 0.011 : 0;
    const outerHalfW = Math.max(wall + 0.02, halfW - slatDepth);
    const outerHalfD = Math.max(wall + 0.02, halfD - slatDepth);
    const coreW = outerHalfW * 2;
    const coreD = outerHalfD * 2;

    const structuralShellParts: MeshData[] = [
      // Bottom floor slab
      buildBox(coreW, wall, coreD, 0, baseY, zOffset, bevel * 0.5, lod, style),
      // Left & Right walls
      buildBox(wall, bodyH - wall, coreD, -outerHalfW + wall * 0.5, floorTopY, zOffset, bevel * 0.5, lod, style),
      buildBox(wall, bodyH - wall, coreD, outerHalfW - wall * 0.5, floorTopY, zOffset, bevel * 0.5, lod, style),
      // Front & Back walls
      buildBox(
        coreW - wall * 2,
        bodyH - wall,
        wall,
        0,
        floorTopY,
        zOffset + outerHalfD - wall * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        coreW - wall * 2,
        bodyH - wall,
        wall,
        0,
        floorTopY,
        zOffset - outerHalfD + wall * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
    ];

    if (!isMounted && !useSlatted) {
      // Recessed plinth pedestal touching Y=0
      structuralShellParts.push(
        buildBox(p.widthMeters - 0.02, baseY, p.depthMeters - 0.02, 0, 0, zOffset, 0.002, lod, style),
      );
    }

    const slatShellParts: MeshData[] = [];
    if (useSlatted) {
      // Grounded plinth + vertical exterior slats on shellMat over metal core
      if (!isMounted) {
        slatShellParts.push(
          buildBox(p.widthMeters - 0.02, baseY, p.depthMeters - 0.02, 0, 0, zOffset, 0.002, lod, style),
        );
      }
      const slatH = Math.max(0.06, bodyH - 0.028);
      const slatBottomY = baseY + 0.014;
      const frontCount = Math.max(4, Math.round(p.widthMeters / (lod === 0 ? 0.055 : 0.095)));
      const frontPitch = (p.widthMeters - 0.02) / frontCount;
      const frontSlatW = frontPitch * 0.68;
      for (let i = 0; i < frontCount; i += 1) {
        const x = -(p.widthMeters - 0.02) * 0.5 + (i + 0.5) * frontPitch;
        slatShellParts.push(
          buildBox(frontSlatW, slatH, slatDepth, x, slatBottomY, zOffset + halfD - slatDepth * 0.5, 0.002, lod, style),
          buildBox(frontSlatW, slatH, slatDepth, x, slatBottomY, zOffset - halfD + slatDepth * 0.5, 0.002, lod, style),
        );
      }
      const sideCount = Math.max(3, Math.round(p.depthMeters / (lod === 0 ? 0.055 : 0.095)));
      const sidePitch = (p.depthMeters - slatDepth * 2 - 0.012) / sideCount;
      const sideSlatD = sidePitch * 0.68;
      for (let i = 0; i < sideCount; i += 1) {
        const z = zOffset - (p.depthMeters - slatDepth * 2 - 0.012) * 0.5 + (i + 0.5) * sidePitch;
        slatShellParts.push(
          buildBox(slatDepth, slatH, sideSlatD, -halfW + slatDepth * 0.5, slatBottomY, z, 0.002, lod, style),
          buildBox(slatDepth, slatH, sideSlatD, halfW - slatDepth * 0.5, slatBottomY, z, 0.002, lod, style),
        );
      }
      builder.addPart({
        partId: 'cladding-core',
        parentId: 'shell',
        label: 'Galvanized Inner Box',
        materialSlot: 'metal',
        material: metalMat,
        mesh: mergeMeshes(structuralShellParts),
      });
      builder.addPart({
        partId: 'shell',
        parentId: null,
        label: isMounted ? 'Timber-Slatted Mounted Bin' : 'Timber-Slatted Rectangular Body',
        materialSlot: 'shell',
        material: shellMat,
        mesh: mergeMeshes(slatShellParts),
      });
    } else {
      if (useFluted) {
        const ribH = Math.max(0.06, bodyH - 0.05);
        const ribY = baseY + 0.025;
        const ribCount = Math.max(4, Math.round(p.widthMeters / (lod === 0 ? 0.058 : 0.09)));
        const ribPitch = (p.widthMeters - 0.04) / ribCount;
        for (let i = 0; i < ribCount; i += 1) {
          const rx = -(p.widthMeters - 0.04) * 0.5 + (i + 0.5) * ribPitch;
          structuralShellParts.push(
            buildBox(ribPitch * 0.44, ribH, 0.006, rx, ribY, zOffset + halfD + 0.002, 0.001, lod, style),
            buildBox(ribPitch * 0.44, ribH, 0.006, rx, ribY, zOffset - halfD - 0.002, 0.001, lod, style),
          );
        }
      }
      builder.addPart({
        partId: 'shell',
        parentId: null,
        label: isMounted ? 'Mounted Bin Shell' : 'Rectangular Bin Body',
        materialSlot: 'shell',
        material: shellMat,
        mesh: mergeMeshes(structuralShellParts),
      });
    }

    if (usePerforated) {
      const bandY0 = baseY + bodyH * 0.24;
      const bandH = bodyH * 0.42;
      const panelW = p.widthMeters * 0.84;
      const backZ = zOffset + halfD + 0.001;
      builder.addPart({
        partId: 'perforated-backing',
        parentId: 'shell',
        label: 'Perforated Front Panel Backing',
        materialSlot: 'liner',
        material: linerMat,
        mesh: buildBox(panelW, bandH, 0.003, 0, bandY0, backZ, 0, lod, style),
      });
      const gridParts: MeshData[] = [];
      const hBars = lod === 0 ? 4 : 2;
      for (let r = 0; r <= hBars; r += 1) {
        gridParts.push(
          buildBox(panelW, 0.01, 0.005, 0, bandY0 + (r / hBars) * (bandH - 0.01), backZ + 0.002, 0.001, lod, style),
        );
      }
      const vBars = Math.max(3, Math.round(panelW / (lod === 0 ? 0.065 : 0.11)));
      for (let c = 0; c <= vBars; c += 1) {
        const vx = -panelW * 0.5 + (c / vBars) * panelW;
        gridParts.push(buildBox(0.01, bandH, 0.005, vx, bandY0, backZ + 0.002, 0.001, lod, style));
      }
      builder.addPart({
        partId: 'perforated-grid',
        parentId: 'shell',
        label: 'Perforated Louver Grid',
        materialSlot: 'shell',
        material: shellMat,
        mesh: mergeMeshes(gridParts),
      });
    }

    // Compartment dividers for multi-slot selective bins
    const innerTotalW = coreW - wall * 2;
    const slotInnerW = (innerTotalW - (slots - 1) * wall) / slots;
    for (let s = 1; s < slots; s += 1) {
      const divX = -outerHalfW + wall + s * slotInnerW + (s - 0.5) * wall;
      builder.addPart({
        partId: `divider-${s}`,
        parentId: 'shell',
        label: `Compartment Divider ${s}`,
        materialSlot: 'shell',
        material: shellMat,
        mesh: buildBox(wall, bodyH - wall, coreD - wall * 2, divX, floorTopY, zOffset, 0, lod, style),
      });
    }

    // Top collar rim frame
    const rimH = 0.024;
    const rimOver = 0.008;
    const rimParts: MeshData[] = [
      buildBox(
        p.widthMeters + rimOver * 2,
        rimH,
        wall + rimOver + slatDepth,
        0,
        bodyTopY,
        zOffset + halfD - (wall - rimOver + slatDepth) * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        p.widthMeters + rimOver * 2,
        rimH,
        wall + rimOver + slatDepth,
        0,
        bodyTopY,
        zOffset - halfD + (wall - rimOver + slatDepth) * 0.5,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        wall + rimOver + slatDepth,
        rimH,
        p.depthMeters - wall * 2,
        -halfW + (wall - rimOver + slatDepth) * 0.5,
        bodyTopY,
        zOffset,
        bevel * 0.5,
        lod,
        style,
      ),
      buildBox(
        wall + rimOver + slatDepth,
        rimH,
        p.depthMeters - wall * 2,
        halfW - (wall - rimOver + slatDepth) * 0.5,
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

    if (p.hasServiceDoor && lod < 2) {
      const sideDoor = isRetro || isSteampunk || slots > 1 || usePerforated;
      const spanW = sideDoor ? p.depthMeters : p.widthMeters;
      const doorW = clamp(spanW * 0.48, 0.14, 0.26);
      const doorH = clamp(bodyH * 0.42, 0.16, 0.3);
      const doorMesh = buildServiceDoorMesh(doorW, doorH, useFluted ? 0.006 : 0.003, lod, style);
      const doorY = baseY + bodyH * 0.46;
      const doorPlaced = sideDoor
        ? translateMesh(rotateMeshEulerXYZ(doorMesh, 0, Math.PI * 0.5, 0), halfW + 0.001, doorY, zOffset)
        : translateMesh(doorMesh, 0, doorY, zOffset + halfD + 0.001);
      builder.addPart({
        partId: 'service-door',
        parentId: 'shell',
        label: 'Service Access Door',
        materialSlot: 'metal',
        material: metalMat,
        mesh: doorPlaced,
      });
    }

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
        const slotCenterX = -outerHalfW + wall + slotInnerW * 0.5 + s * (slotInnerW + wall);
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
            zOffset + halfD + 0.005,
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
      const linerD = Math.max(0.04, coreD - wall * 2 - 0.012);
      const linerH = Math.max(0.08, bodyTopY + rimH - floorTopY - 0.004);
      for (let s = 0; s < slots; s += 1) {
        const cx = -outerHalfW + wall + slotInnerW * 0.5 + s * (slotInnerW + wall);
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
      const bridgeLen = zOffset - outerHalfD - postZ + 0.01;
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
      const roofThick = 0.022;
      const sideW = Math.max(0.022, wall * 1.4);
      const roofY = p.heightMeters - roofThick * 1.35;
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
        // Two-stepped architectural rain canopy roof with crowned cap
        buildBox(
          p.widthMeters + 0.024,
          roofThick,
          p.depthMeters + 0.028,
          0,
          roofY,
          zOffset + 0.004,
          bevel,
          lod,
          style,
        ),
        buildBox(
          p.widthMeters - 0.02,
          roofThick * 0.55,
          p.depthMeters - 0.024,
          0,
          roofY + roofThick,
          zOffset,
          bevel * 0.6,
          lod,
          style,
        ),
      ];
      // Divider chute mullions + swing flap per compartment
      for (let s = 0; s < slots; s += 1) {
        const cx = -outerHalfW + wall + slotInnerW * 0.5 + s * (slotInnerW + wall);
        const rawFlap = buildBox(slotInnerW * 0.84, canopyH * 0.52, 0.012, 0, -canopyH * 0.26, 0, 0.002, lod, style);
        const tilted = rotateMeshEulerXYZ(rawFlap, degreesToRadians(16), 0, 0);
        hoodParts.push(translateMesh(tilted, cx, roofY - 0.006, zOffset + halfD * 0.45));
        if (s > 0) {
          const divX = -outerHalfW + wall + s * slotInnerW + (s - 0.5) * wall;
          hoodParts.push(buildBox(wall, canopyH - roofThick, p.depthMeters * 0.72, divX, hoodBottomY, zOffset, 0, lod, style));
        }
      }
      builder.addPart({
        partId: 'lid',
        parentId: 'shell',
        label: 'Hooded Swing Canopy',
        materialSlot: 'lid',
        material: lidMat,
        mesh: mergeMeshes(hoodParts),
      });

      if (p.hasAshtrayTop && lod < 2) {
        builder.addPart({
          partId: 'ashtray-top',
          parentId: 'lid',
          label: 'Ashtray Snuffer Top',
          materialSlot: 'metal',
          material: metalMat,
          mesh: translateMesh(
            buildAshtrayTopMesh(p.widthMeters, p.depthMeters, false, lod, style, radialSegs),
            0,
            roofY + roofThick * 1.55 - 0.002,
            zOffset,
          ),
        });
      }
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

      if (p.hasAshtrayTop && lod < 2) {
        const rawAsh = translateMesh(
          buildAshtrayTopMesh(p.widthMeters, p.depthMeters, false, lod, style, radialSegs),
          0,
          lidH - 0.002,
          zOffset,
        );
        const ashPlaced = translateMesh(
          rotateMeshEulerXYZ(translateMesh(rawAsh, 0, 0, -hingeZ), -degreesToRadians(p.lidAngleDegrees), 0, 0),
          0,
          hingeY,
          hingeZ,
        );
        builder.addPart({
          partId: 'ashtray-top',
          parentId: 'lid',
          label: 'Ashtray Snuffer Top',
          materialSlot: 'metal',
          material: metalMat,
          pivot: [0, hingeY, hingeZ],
          mesh: ashPlaced,
        });
      }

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
