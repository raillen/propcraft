import {
  createMeshBuilder,
  finalizeMesh,
  mergeMeshes,
  pushTriangle,
  pushVertex,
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
import type { AssetConditionId } from '../../../model/conditions/contract';
import type { DesignStyleId, MaterialSlotOverride } from '../../../model/design-styles/contract';
import {
  BOTTLE_DEFAULT_PARAMETERS,
  computeBottleCapProtrusionMeters,
  isBottleFillVisible,
  mergeBottleParameters,
  validateBottleSemantics,
  type BottleParameters,
  type BottleProfile,
} from '../../../model/families/containers/bottle';
import {
  buildAnalogDialComponent,
  buildGearComponent,
  buildLightStripComponent,
  buildTubeComponent,
} from '../../components';
import { createAssemblyBuilder } from '../../shared/assembly';
import {
  applyConditionToMaterial,
  applyMaterialSlotOverride,
  isComponentInstanceEnabled,
  mergeDesignRoleWithUserOverrides,
  readComponentParamNumber,
  readComponentParamString,
  resolveDesignSlotOverride,
} from '../../shared/material-resolver';
import {
  buildAnnularRimMesh,
  buildRevolutionSurfaceMesh,
  buildTubularRingMesh,
  type RadialProfilePoint,
} from '../../shared/revolution';
import {
  createRetroFuturistMaterial,
  harmonizeRetroFuturistMaterial,
} from '../../shared/retro-futurist';
import { createSteampunkMaterial } from '../../shared/steampunk';
import { buildSweepTubeMesh } from '../../shared/sweep';

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / Math.max(1e-6, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface BottleProfileMetrics {
  readonly vesselHeight: number;
  readonly bodyRadius: number;
  readonly neckRadius: number;
  readonly heelHeight: number;
  readonly shoulderStartY: number;
  readonly neckStartY: number;
  readonly lipBandStartY: number;
  readonly lipFlareMeters: number;
}

function computeProfileMetrics(p: BottleParameters, vesselHeight: number): BottleProfileMetrics {
  const neckHeight = vesselHeight * p.neckHeightRatio;
  const lipBandHeight = clamp(vesselHeight * 0.032, 0.004, 0.012);
  const lipBandStartY = vesselHeight - lipBandHeight;
  const neckStartY = vesselHeight - neckHeight;

  let shoulderSpanFraction = 0.2;
  if (p.profile === 'wine') shoulderSpanFraction = 0.14;
  else if (p.profile === 'flask') shoulderSpanFraction = 0.24;
  else if (p.profile === 'rounded') shoulderSpanFraction = 0.24;
  else if (p.profile === 'jug') shoulderSpanFraction = 0.22;

  const shoulderSpan = clamp(vesselHeight * shoulderSpanFraction, 0.012, neckStartY * 0.48);
  const shoulderStartY = Math.max(vesselHeight * 0.18, neckStartY - shoulderSpan);
  const heelHeight = clamp(vesselHeight * 0.032, 0.003, 0.012);
  const lipFlareMeters = clamp(
    p.wallThicknessMeters * (p.profile === 'flask' ? 0.95 : 0.65),
    0.001,
    0.0032,
  );

  return {
    vesselHeight,
    bodyRadius: p.bodyRadiusMeters,
    neckRadius: p.neckRadiusMeters,
    heelHeight,
    shoulderStartY,
    neckStartY,
    lipBandStartY,
    lipFlareMeters,
  };
}

/**
 * Continuous outer radius evaluator rOuter(y) in [0, vesselHeight].
 * Peak radius across the body matches bodyRadiusMeters; mouth collar aligns with neckRadiusMeters.
 */
function evaluateOuterRadius(
  y: number,
  profile: BottleProfile,
  m: BottleProfileMetrics,
  isPlastic: boolean,
): number {
  const yClamped = clamp(y, 0, m.vesselHeight);
  const bodyR = m.bodyRadius;
  const neckR = m.neckRadius;

  let r = bodyR;

  if (profile === 'cylindrical') {
    if (yClamped <= m.shoulderStartY) {
      r = bodyR;
    } else if (yClamped < m.neckStartY) {
      const t = smoothstep(m.shoulderStartY, m.neckStartY, yClamped);
      r = lerp(bodyR, neckR, t);
    } else {
      r = neckR;
    }
  } else if (profile === 'wine') {
    // Classic Bordeaux: straight slightly-flared cylinder, high pronounced shoulder, slender neck
    if (yClamped <= m.shoulderStartY) {
      const tBody = yClamped / Math.max(1e-5, m.shoulderStartY);
      r = bodyR * (0.97 + 0.03 * Math.sin(tBody * Math.PI * 0.5));
    } else if (yClamped < m.neckStartY) {
      const t = (yClamped - m.shoulderStartY) / Math.max(1e-5, m.neckStartY - m.shoulderStartY);
      const bend = Math.pow(smoothstep(0, 1, t), 1.35);
      r = lerp(bodyR, neckR, bend);
    } else {
      r = neckR;
    }
  } else if (profile === 'rounded') {
    // Softly curved modern / PET silhouette with subtle ergonomic waist on plastic bottles
    if (yClamped < m.neckStartY) {
      const tAll = yClamped / Math.max(1e-5, m.neckStartY);
      const bellyCurve = 0.88 + 0.12 * Math.sin(clamp(tAll * 1.15, 0, 1) * Math.PI);
      const waistDip = isPlastic ? -0.045 * Math.exp(-Math.pow((tAll - 0.58) / 0.16, 2)) : 0;
      const bodyWithCurve = bodyR * (bellyCurve + waistDip);
      if (yClamped <= m.shoulderStartY) {
        r = bodyWithCurve;
      } else {
        const ts = smoothstep(m.shoulderStartY, m.neckStartY, yClamped);
        r = lerp(bodyWithCurve, neckR, Math.pow(ts, 1.05));
      }
    } else {
      r = neckR;
    }
  } else if (profile === 'flask') {
    // Bulbous alchemy / apothecary flask: tapered base, wide spherical belly, crisp collar into neck
    const bulbEnd = m.neckStartY;
    if (yClamped < bulbEnd) {
      const t = yClamped / Math.max(1e-5, bulbEnd);
      const angle = lerp(-0.56, Math.PI * 0.92, t);
      const sphereWeight = Math.max(0, Math.sin(clamp((t + 0.12) / 1.12, 0, 1) * Math.PI));
      const baseFoot = bodyR * 0.68;
      const rawBulb = lerp(baseFoot, bodyR, Math.pow(sphereWeight, 0.72));
      const shoulderBlend = smoothstep(0.58, 1.0, t);
      const neckTarget = neckR * (1 + 0.08 * Math.cos(angle));
      r = lerp(rawBulb, Math.max(neckR, neckTarget), shoulderBlend);
    } else {
      r = neckR;
    }
  } else {
    // 'jug': stoneware amphora/jug — narrower foot, high fullness at 60%, sweeping shoulder into rolled neck
    if (yClamped <= m.shoulderStartY) {
      const t = yClamped / Math.max(1e-5, m.shoulderStartY);
      const fullness = 0.76 + 0.24 * Math.sin(Math.pow(t, 0.82) * Math.PI * 0.72);
      r = bodyR * fullness;
    } else if (yClamped < m.neckStartY) {
      const t = smoothstep(m.shoulderStartY, m.neckStartY, yClamped);
      const topBodyR = bodyR * (0.76 + 0.24 * Math.sin(Math.PI * 0.72));
      r = lerp(topBodyR, neckR, Math.pow(t, 1.15));
    } else {
      const tNeck = (yClamped - m.neckStartY) / Math.max(1e-5, m.vesselHeight - m.neckStartY);
      r = neckR * (1 + 0.07 * tNeck * tNeck);
    }
  }

  // Subtle bottom heel bevel so base sits flat at Y=0 without knife-sharp edges
  if (yClamped < m.heelHeight) {
    const th = smoothstep(0, m.heelHeight, yClamped);
    r *= lerp(0.92, 1.0, th);
  }

  // Subtle blown-glass neck collar ring on wine & flask silhouettes
  if ((profile === 'wine' || profile === 'flask') && m.vesselHeight > 0.1) {
    const beadHalf = Math.min(0.006, (m.vesselHeight - m.neckStartY) * 0.14);
    const dist = Math.abs(yClamped - m.neckStartY);
    if (beadHalf > 0.001 && dist < beadHalf) {
      const bump = Math.cos((dist / beadHalf) * Math.PI * 0.5);
      r += bump * bump * Math.min(0.0018, neckR * 0.07);
    }
  }

  // Mouth lip collar ring (bague) at top of neck
  if (yClamped >= m.lipBandStartY) {
    const tl = (yClamped - m.lipBandStartY) / Math.max(1e-5, m.vesselHeight - m.lipBandStartY);
    const collarBump = Math.sin(tl * Math.PI) * m.lipFlareMeters;
    const topLipFlare =
      profile === 'flask' ? tl * m.lipFlareMeters * 0.85 : tl * m.lipFlareMeters * 0.25;
    r += collarBump + topLipFlare;
  }

  return Math.max(0.004, r);
}

function resolveRadialSegments(lod: AssetLod, style: ArtisticStyleId): number {
  if (style === 'retro-ps1') {
    if (lod === 0) return 10;
    if (lod === 1) return 8;
    return 6;
  }
  if (lod === 0) return 24;
  if (lod === 1) return 16;
  return 10;
}

function resolveProfileSampleCount(lod: AssetLod, style: ArtisticStyleId): number {
  if (style === 'retro-ps1') {
    return lod === 0 ? 8 : 6;
  }
  if (lod === 0) return 13;
  if (lod === 1) return 9;
  return 7;
}

function buildSampleHeights(
  m: BottleProfileMetrics,
  sampleCount: number,
  minY: number,
  maxY: number,
): readonly number[] {
  const raw: number[] = [];
  for (let i = 0; i <= sampleCount; i += 1) {
    raw.push(lerp(minY, maxY, i / sampleCount));
  }
  const landmarks = [
    minY,
    m.heelHeight,
    m.shoulderStartY,
    lerp(m.shoulderStartY, m.neckStartY, 0.5),
    m.neckStartY,
    m.lipBandStartY,
    lerp(m.lipBandStartY, m.vesselHeight, 0.5),
    maxY,
  ];
  for (const h of landmarks) {
    if (h > minY + 1e-4 && h < maxY - 1e-4) {
      raw.push(h);
    }
  }
  raw.sort((a, b) => a - b);

  const deduped: number[] = [];
  for (const y of raw) {
    const prev = deduped[deduped.length - 1];
    if (prev === undefined || y - prev > 0.0004) {
      deduped.push(y);
    }
  }
  if (deduped.length === 0 || (deduped[deduped.length - 1] ?? 0) < maxY - 1e-5) {
    deduped.push(maxY);
  }
  return deduped;
}

function buildMeniscusCap(
  yEdge: number,
  radius: number,
  meniscusDepth: number,
  radialSegments: number,
): MeshData {
  const segs = Math.max(6, Math.floor(radialSegments));
  const rings = 3;
  const builder = createMeshBuilder();
  const centerY = yEdge - meniscusDepth;
  const centerIdx = pushVertex(builder, 0, centerY, 0, 0, 1, 0, 0.5, 0.5);

  const ringIndices: number[][] = [];
  for (let r = 1; r <= rings; r += 1) {
    const frac = r / rings;
    const rad = radius * frac;
    const y = centerY + meniscusDepth * Math.pow(frac, 2.2);
    const slope = (2.2 * meniscusDepth * Math.pow(frac, 1.2)) / Math.max(1e-5, radius);
    const invLen = 1 / Math.hypot(1, slope);
    const nr = -slope * invLen;
    const ny = invLen;

    const row: number[] = [];
    for (let s = 0; s < segs; s += 1) {
      const theta = (s / segs) * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      row.push(
        pushVertex(
          builder,
          rad * cosT,
          y,
          -rad * sinT,
          nr * cosT,
          ny,
          -nr * sinT,
          cosT * frac * 0.5 + 0.5,
          -sinT * frac * 0.5 + 0.5,
        ),
      );
    }
    ringIndices.push(row);
  }

  const innerRing = ringIndices[0];
  if (innerRing) {
    for (let s = 0; s < segs; s += 1) {
      const a = innerRing[s];
      const b = innerRing[(s + 1) % segs];
      if (a !== undefined && b !== undefined) {
        pushTriangle(builder, centerIdx, a, b);
      }
    }
  }

  for (let r = 0; r < ringIndices.length - 1; r += 1) {
    const curr = ringIndices[r];
    const next = ringIndices[r + 1];
    if (!curr || !next) continue;
    for (let s = 0; s < segs; s += 1) {
      const sNext = (s + 1) % segs;
      const a = curr[s];
      const b = curr[sNext];
      const c = next[sNext];
      const d = next[s];
      if (a !== undefined && b !== undefined && c !== undefined && d !== undefined) {
        pushTriangle(builder, a, d, c);
        pushTriangle(builder, a, c, b);
      }
    }
  }

  return finalizeMesh(builder);
}

function buildCapMesh(
  p: BottleParameters,
  m: BottleProfileMetrics,
  outerMouthRadius: number,
  innerMouthRadius: number,
  radialSegments: number,
  style: ArtisticStyleId,
  lod: AssetLod,
): MeshData | null {
  if (p.capStyle === 'none') return null;

  const yMouth = m.vesselHeight;
  const yTop = p.heightMeters;
  const protrusion = Math.max(0.004, yTop - yMouth);

  if (p.capStyle === 'screw') {
    const skirtDrop = clamp(protrusion * 0.65, 0.006, m.vesselHeight - m.neckStartY);
    const yBottom = Math.max(m.neckStartY + 0.001, yMouth - skirtDrop);
    const capR = outerMouthRadius + clamp(p.wallThicknessMeters * 0.55, 0.0012, 0.0028);
    const collarR = capR * 1.035;
    const bevel = Math.min(0.0022, protrusion * 0.25);

    const screwProfile: RadialProfilePoint[] = [
      { y: yBottom, radius: collarR },
      { y: yBottom + 0.0022, radius: collarR },
      { y: yBottom + 0.003, radius: capR * 0.94 },
      { y: yBottom + 0.004, radius: capR * 1.015 },
      { y: yTop - bevel * 1.4, radius: capR },
      { y: yTop - bevel * 0.45, radius: Math.max(0.003, capR - bevel * 0.45) },
      { y: yTop, radius: Math.max(0.003, capR - bevel) },
    ];
    return buildRevolutionSurfaceMesh({
      profile: screwProfile,
      radialSegments,
      capBottom: true,
      capTop: true,
    });
  }

  if (p.capStyle === 'cork') {
    const insertDepth = clamp(
      Math.min((m.vesselHeight - m.neckStartY) * 0.65, protrusion * 1.15),
      0.008,
      0.032,
    );
    const yInsert = Math.max(m.neckStartY + 0.002, yMouth - insertDepth);
    const bottomPlugR = Math.max(0.0025, innerMouthRadius * 0.92);
    const neckPlugR = Math.max(bottomPlugR + 0.0004, innerMouthRadius * 1.02);
    const topCorkR = Math.min(outerMouthRadius * 1.04, neckPlugR + 0.0018);
    const bevel = Math.min(0.0024, protrusion * 0.24);

    const corkProfile: RadialProfilePoint[] = [
      { y: yInsert, radius: bottomPlugR },
      { y: yMouth - 0.001, radius: neckPlugR },
      { y: yMouth + 0.001, radius: topCorkR * 0.97 },
      { y: yTop - bevel, radius: topCorkR },
      { y: yTop - bevel * 0.35, radius: Math.max(0.003, topCorkR - bevel * 0.45) },
      { y: yTop, radius: Math.max(0.003, topCorkR - bevel * 1.1) },
    ];
    return buildRevolutionSurfaceMesh({
      profile: corkProfile,
      radialSegments,
      capBottom: true,
      capTop: true,
    });
  }

  if (p.capStyle === 'crown') {
    const skirtDrop = clamp(protrusion * 0.85, 0.005, 0.01);
    const ySkirt = Math.max(m.lipBandStartY - 0.001, yMouth - skirtDrop);
    const crownR = outerMouthRadius + 0.0014;
    const flareR = crownR + 0.0018;
    const capSegs = style === 'retro-ps1' || lod === 2 ? radialSegments : Math.max(radialSegments, 24);
    const crownProfile: RadialProfilePoint[] = [
      { y: ySkirt, radius: flareR },
      { y: yMouth + protrusion * 0.15, radius: crownR * 1.02 },
      { y: yTop - protrusion * 0.22, radius: crownR },
      { y: yTop, radius: crownR * 0.88 },
    ];
    return buildRevolutionSurfaceMesh({
      profile: crownProfile,
      radialSegments: capSegs,
      capBottom: true,
      capTop: true,
    });
  }

  // 'stopper': sculpted crystal decanter stopper
  const plugDepth = clamp((m.vesselHeight - m.neckStartY) * 0.55, 0.008, 0.025);
  const yPlug = Math.max(m.neckStartY + 0.002, yMouth - plugDepth);
  const plugBottomR = Math.max(0.0025, innerMouthRadius * 0.88);
  const plugTopR = Math.max(plugBottomR + 0.0005, innerMouthRadius * 0.98);
  const collarR = outerMouthRadius * 1.16;
  const stemR = Math.max(0.004, outerMouthRadius * 0.54);
  const finialCenterY = yMouth + protrusion * 0.62;
  const finialR = Math.min(
    m.bodyRadius * 0.52,
    Math.max(outerMouthRadius * 1.05, protrusion * 0.42),
  );

  const stopperProfile: RadialProfilePoint[] = [
    { y: yPlug, radius: plugBottomR },
    { y: yMouth - 0.0005, radius: plugTopR },
    { y: yMouth + 0.0008, radius: collarR },
    { y: yMouth + protrusion * 0.14, radius: collarR * 0.92 },
    { y: yMouth + protrusion * 0.24, radius: stemR },
    { y: finialCenterY - finialR * 0.65, radius: finialR * 0.66 },
    { y: finialCenterY - finialR * 0.22, radius: finialR * 0.97 },
    { y: finialCenterY + finialR * 0.12, radius: finialR },
    { y: finialCenterY + finialR * 0.55, radius: finialR * 0.78 },
    { y: yTop, radius: Math.max(0.0025, finialR * 0.26) },
  ];

  const stopperSegs = style === 'retro-ps1' ? 8 : lod === 0 ? Math.max(12, radialSegments) : 12;
  return buildRevolutionSurfaceMesh({
    profile: stopperProfile,
    radialSegments: stopperSegs,
    capBottom: true,
    capTop: true,
  });
}

function buildJugEarHandle(
  p: BottleParameters,
  m: BottleProfileMetrics,
  lod: AssetLod,
  style: ArtisticStyleId,
): MeshData {
  // Smooth hand-pulled ceramic ear handle anchored solidly inside neck (top) and upper shoulder (bottom) on +X side
  const yTopAnchor = lerp(m.neckStartY, m.lipBandStartY, 0.56);
  const yBotAnchor = lerp(m.shoulderStartY * 0.72, m.shoulderStartY, 0.7);
  const rTopWall = evaluateOuterRadius(yTopAnchor, p.profile, m, false);
  const rBotWall = evaluateOuterRadius(yBotAnchor, p.profile, m, false);
  const tubeRadius = clamp(m.bodyRadius * 0.115, 0.0038, 0.008);
  const reachX = Math.max(rBotWall + tubeRadius * 2.5, m.bodyRadius * 1.28);
  const embed = Math.min(p.wallThicknessMeters * 0.65, 0.003);

  const p0x = Math.max(0.004, rTopWall - embed);
  const p0y = yTopAnchor;
  const p1x = reachX * 1.06;
  const p1y = yTopAnchor + tubeRadius * 1.3;
  const p2x = reachX * 1.08;
  const p2y = lerp(yBotAnchor, yTopAnchor, 0.35);
  const p3x = Math.max(0.004, rBotWall - embed);
  const p3y = yBotAnchor;

  const steps = style === 'retro-ps1' ? 6 : lod === 0 ? 14 : lod === 1 ? 10 : 7;
  const spine: VectorTuple[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const u = 1 - t;
    const x =
      u * u * u * p0x +
      3 * u * u * t * p1x +
      3 * u * t * t * p2x +
      t * t * t * p3x;
    const y =
      u * u * u * p0y +
      3 * u * u * t * p1y +
      3 * u * t * t * p2y +
      t * t * t * p3y;
    spine.push([x, y, 0]);
  }

  return buildSweepTubeMesh({
    path: spine,
    radiusXMeters: tubeRadius,
    radiusYMeters: tubeRadius * 0.85,
    crossSection: 'round',
    capEnds: true,
    lod,
    style,
  });
}

function buildBodyMaterialSpec(
  p: BottleParameters,
  designStyle: DesignStyleId,
  condition: AssetConditionId,
  seedInt: number,
  slotOverride?: MaterialSlotOverride,
): PartMaterialSpec {
  let rawBase: PartMaterialSpec;
  if (p.material === 'glass') {
    rawBase = {
      preset: 'glass-clear',
      baseColor: p.bodyColor,
      roughness: clamp(p.bodyRoughness, 0.04, 0.35),
      metalness: 0.02,
      finish: p.finish,
      wear: 0,
      rust: 0,
      colorVariation: 0.02,
      grainDirection: 'vertical',
      textureScale: p.textureScale,
      opacity: clamp(p.glassOpacity, 0.22, 0.78),
      tintSeed: seedInt,
    };
  } else if (p.material === 'plastic') {
    rawBase = {
      preset: 'plastic-molded',
      baseColor: p.bodyColor,
      roughness: clamp(p.bodyRoughness, 0.12, 0.65),
      metalness: 0.0,
      finish: p.finish,
      wear: p.wearRatio * 0.5,
      rust: 0,
      colorVariation: 0.03,
      grainDirection: 'vertical',
      textureScale: p.textureScale,
      tintSeed: seedInt,
    };
  } else {
    rawBase = {
      preset: 'ceramic-glazed',
      baseColor: p.bodyColor,
      roughness: clamp(p.bodyRoughness, 0.14, 0.88),
      metalness: 0.0,
      finish: p.finish,
      wear: p.wearRatio,
      rust: 0,
      colorVariation: 0.05,
      grainDirection: 'horizontal',
      textureScale: p.textureScale,
      tintSeed: seedInt,
    };
  }

  const harmonizeOpts = {
    defaultBaseColor: BOTTLE_DEFAULT_PARAMETERS.bodyColor,
    defaultRoughness: BOTTLE_DEFAULT_PARAMETERS.bodyRoughness,
    defaultWear: BOTTLE_DEFAULT_PARAMETERS.wearRatio,
    condition,
    ...(slotOverride ? { slotOverride } : {}),
  };

  if (designStyle === 'atompunk') {
    const roleMat =
      p.material === 'glass'
        ? createRetroFuturistMaterial('aqua-glass', {
            opacity: clamp(p.glassOpacity, 0.34, 0.72),
            tintSeed: seedInt,
          })
        : createRetroFuturistMaterial('cream-shell', { tintSeed: seedInt });
    return mergeDesignRoleWithUserOverrides(roleMat, rawBase, harmonizeOpts);
  }
  if (designStyle === 'steampunk') {
    const roleMat =
      p.material === 'glass'
        ? createSteampunkMaterial('alchemical-glass', {
            opacity: clamp(p.glassOpacity, 0.34, 0.72),
            tintSeed: seedInt,
          })
        : createSteampunkMaterial('burnished-copper', { tintSeed: seedInt });
    return mergeDesignRoleWithUserOverrides(roleMat, rawBase, harmonizeOpts);
  }
  return applyMaterialSlotOverride(applyConditionToMaterial(rawBase, condition), slotOverride);
}

function buildCapMaterialSpec(
  p: BottleParameters,
  designStyle: DesignStyleId,
  condition: AssetConditionId,
  seedInt: number,
  slotOverride?: MaterialSlotOverride,
): PartMaterialSpec {
  let rawBase: PartMaterialSpec;
  if (p.capStyle === 'cork') {
    rawBase = {
      preset: 'cork-natural',
      baseColor: p.capColor,
      roughness: 0.84,
      metalness: 0.0,
      finish: 'matte',
      wear: Math.min(0.4, p.wearRatio + 0.08),
      rust: 0,
      colorVariation: 0.06,
      grainDirection: 'vertical',
      textureScale: 1.5,
      tintSeed: seedInt,
    };
  } else if (p.capStyle === 'crown') {
    rawBase = {
      preset: 'fantasy-ornate',
      baseColor: p.capColor,
      roughness: 0.26,
      metalness: 0.86,
      finish: 'gloss',
      wear: p.wearRatio * 0.6,
      rust: 0,
      colorVariation: 0.04,
      grainDirection: 'horizontal',
      textureScale: 1.2,
      tintSeed: seedInt,
    };
  } else if (p.capStyle === 'stopper') {
    rawBase = {
      preset: 'glass-clear',
      baseColor: p.capColor,
      roughness: 0.06,
      metalness: 0.04,
      finish: 'gloss',
      wear: 0,
      rust: 0,
      colorVariation: 0.02,
      grainDirection: 'vertical',
      textureScale: 1.0,
      opacity: clamp(p.glassOpacity + 0.12, 0.32, 0.82),
      tintSeed: seedInt,
    };
  } else if (p.material === 'plastic') {
    rawBase = {
      preset: 'plastic-molded',
      baseColor: p.capColor,
      roughness: 0.34,
      metalness: 0.0,
      finish: 'satin',
      wear: p.wearRatio * 0.35,
      rust: 0,
      colorVariation: 0.02,
      grainDirection: 'vertical',
      textureScale: 1.2,
      tintSeed: seedInt,
    };
  } else {
    rawBase = {
      preset: 'metal-steel',
      baseColor: p.capColor,
      roughness: 0.3,
      metalness: 0.78,
      finish: 'satin',
      wear: p.wearRatio * 0.45,
      rust: 0,
      colorVariation: 0.03,
      grainDirection: 'horizontal',
      textureScale: 1.2,
      tintSeed: seedInt,
    };
  }

  const harmonizeOpts = {
    defaultBaseColor: BOTTLE_DEFAULT_PARAMETERS.capColor,
    defaultWear: BOTTLE_DEFAULT_PARAMETERS.wearRatio,
    condition,
    ...(slotOverride ? { slotOverride } : {}),
  };

  if (designStyle === 'atompunk') {
    const roleMat =
      p.capStyle === 'stopper'
        ? createRetroFuturistMaterial('aqua-glass', {
            opacity: clamp(p.glassOpacity + 0.12, 0.36, 0.78),
            tintSeed: seedInt,
          })
        : createRetroFuturistMaterial('orange-accent', { tintSeed: seedInt });
    return mergeDesignRoleWithUserOverrides(roleMat, rawBase, harmonizeOpts);
  }
  if (designStyle === 'steampunk') {
    const roleMat = createSteampunkMaterial('aged-brass', { tintSeed: seedInt });
    return mergeDesignRoleWithUserOverrides(roleMat, rawBase, harmonizeOpts);
  }
  return applyMaterialSlotOverride(applyConditionToMaterial(rawBase, condition), slotOverride);
}

export function generateBottleAsset(
  recipe: AssetRecipe<BottleParameters>,
  extraDiagnostics: readonly Diagnostic[] = [],
): AssetResult<BottleParameters> {
  const p = mergeBottleParameters(recipe.parameters);

  const semanticDiagnostics = validateBottleSemantics(p);
  const allDiagnostics = [...extraDiagnostics, ...semanticDiagnostics];

  const style = recipe.artisticStyle;
  const designStyle = recipe.designStyle;
  const condition = recipe.condition;
  const radialSegments = resolveRadialSegments(recipe.lod, style);
  const profileSamples = resolveProfileSampleCount(recipe.lod, style);
  const isPlastic = p.material === 'plastic';

  const capProtrusion = computeBottleCapProtrusionMeters(p.heightMeters, p.capStyle);
  const vesselHeight = Math.max(0.055, p.heightMeters - capProtrusion);
  const metrics = computeProfileMetrics(p, vesselHeight);

  // 1. Build real hollow bottle body: outer shell + inner cavity wall + top annular mouth rim
  const outerHeights = buildSampleHeights(metrics, profileSamples, 0, vesselHeight);
  const outerProfile: RadialProfilePoint[] = outerHeights.map((y) => ({
    y,
    radius: evaluateOuterRadius(y, p.profile, metrics, isPlastic),
  }));

  const innerFloorY = clamp(p.wallThicknessMeters * 1.45, 0.0025, vesselHeight * 0.14);
  const innerHeights = buildSampleHeights(
    metrics,
    Math.max(8, Math.round(profileSamples * 0.8)),
    innerFloorY,
    vesselHeight,
  );
  const innerProfile: RadialProfilePoint[] = innerHeights.map((y) => ({
    y,
    radius: Math.max(
      0.002,
      evaluateOuterRadius(y, p.profile, metrics, isPlastic) - p.wallThicknessMeters,
    ),
  }));

  const outerMouthRadius = outerProfile[outerProfile.length - 1]?.radius ?? p.neckRadiusMeters;
  const innerMouthRadius =
    innerProfile[innerProfile.length - 1]?.radius ??
    Math.max(0.002, p.neckRadiusMeters - p.wallThicknessMeters);

  const outerShell = buildRevolutionSurfaceMesh({
    profile: outerProfile,
    radialSegments,
    invertNormals: false,
    capBottom: true,
    capTop: false,
  });

  const innerShell = buildRevolutionSurfaceMesh({
    profile: innerProfile,
    radialSegments,
    invertNormals: true,
    capBottom: true,
    capTop: false,
  });

  const mouthRim = buildAnnularRimMesh({
    yMeters: vesselHeight,
    innerRadiusMeters: innerMouthRadius,
    outerRadiusMeters: outerMouthRadius,
    radialSegments,
    normalY: 1,
  });

  const bodyPartsToMerge: MeshData[] = [outerShell, innerShell, mouthRim];
  if (p.profile === 'jug') {
    bodyPartsToMerge.push(buildJugEarHandle(p, metrics, recipe.lod, style));
  }
  const bodyMesh = mergeMeshes(bodyPartsToMerge);

  const bodySeed = deriveSubSeedInt(
    recipe.seed,
    recipe.generatorId,
    recipe.generatorVersion,
    'bottle.body',
  );
  const capSeed = deriveSubSeedInt(
    recipe.seed,
    recipe.generatorId,
    recipe.generatorVersion,
    'bottle.cap',
  );
  const fillSeed = deriveSubSeedInt(
    recipe.seed,
    recipe.generatorId,
    recipe.generatorVersion,
    'bottle.fill',
  );
  const labelSeed = deriveSubSeedInt(
    recipe.seed,
    recipe.generatorId,
    recipe.generatorVersion,
    'bottle.label',
  );

  const assembly = createAssemblyBuilder();

  // Part 1: body (required L3 partId)
  const bodyOverride = resolveDesignSlotOverride(recipe, p.material) ?? resolveDesignSlotOverride(recipe, 'body');
  assembly.addPart({
    partId: 'body',
    parentId: null,
    label: 'Bottle Body',
    materialSlot: p.material,
    pivot: [0, 0, 0],
    mesh: bodyMesh,
    material: buildBodyMaterialSpec(p, designStyle, condition, bodySeed, bodyOverride),
  });

  // Part 2: fill (internal liquid volume — omitted when opaque AND capped per L3 spec)
  if (isBottleFillVisible(p.material, p.capStyle, p.fillRatio)) {
    const clearance = 0.0005;
    const yFillBottom = innerFloorY + clearance;
    const yMaxLiquid = vesselHeight - Math.max(0.004, p.wallThicknessMeters * 1.5);
    const yFillTop = lerp(yFillBottom + 0.004, yMaxLiquid, clamp(p.fillRatio, 0.05, 0.9));

    const fillHeights = buildSampleHeights(
      metrics,
      Math.max(6, Math.round(profileSamples * 0.6)),
      yFillBottom,
      yFillTop,
    );
    const fillProfile: RadialProfilePoint[] = fillHeights.map((y) => ({
      y,
      radius: Math.max(
        0.0016,
        evaluateOuterRadius(y, p.profile, metrics, isPlastic) - p.wallThicknessMeters - clearance,
      ),
    }));

    const fillTopRadius = fillProfile[fillProfile.length - 1]?.radius ?? 0.005;
    const meniscusDepth = Math.min(0.0018, fillTopRadius * 0.14);

    const fillWall = buildRevolutionSurfaceMesh({
      profile: fillProfile,
      radialSegments,
      invertNormals: false,
      capBottom: true,
      capTop: false,
    });
    const fillMeniscus = buildMeniscusCap(yFillTop, fillTopRadius, meniscusDepth, radialSegments);
    const fillMesh = mergeMeshes([fillWall, fillMeniscus]);

    assembly.addPart({
      partId: 'fill',
      parentId: 'body',
      label: 'Liquid Fill',
      materialSlot: 'liquid',
      pivot: [0, yFillBottom, 0],
      mesh: fillMesh,
      material: {
        preset: 'glass-clear',
        baseColor: p.liquidColor,
        roughness: 0.08,
        metalness: 0.0,
        finish: 'gloss',
        wear: 0,
        rust: 0,
        colorVariation: 0.02,
        grainDirection: 'vertical',
        textureScale: 1,
        emissiveIntensity: clamp(p.liquidGlow, 0, 0.85),
        tintSeed: fillSeed,
      },
    });
  }

  // Part 3: label (brand-free procedural wrap-around sleeve hugging outer profile)
  if (p.hasLabel) {
    let yLabelBot = Math.max(metrics.heelHeight + 0.004, metrics.shoulderStartY * 0.22);
    let yLabelTop = Math.max(yLabelBot + 0.014, metrics.shoulderStartY * 0.86);

    if (p.profile === 'flask') {
      yLabelBot = metrics.neckStartY * 0.28;
      yLabelTop = metrics.neckStartY * 0.64;
    } else if (p.profile === 'wine') {
      yLabelBot = metrics.shoulderStartY * 0.18;
      yLabelTop = metrics.shoulderStartY * 0.78;
    } else if (p.profile === 'rounded') {
      yLabelBot = metrics.shoulderStartY * 0.24;
      yLabelTop = metrics.shoulderStartY * 0.82;
    }

    const labelOffset = 0.0009;
    const labelSamples = style === 'retro-ps1' ? 3 : recipe.lod === 0 ? 6 : 4;
    const labelProfile: RadialProfilePoint[] = [];
    for (let i = 0; i <= labelSamples; i += 1) {
      const y = lerp(yLabelBot, yLabelTop, i / labelSamples);
      labelProfile.push({
        y,
        radius: evaluateOuterRadius(y, p.profile, metrics, isPlastic) + labelOffset,
      });
    }

    const labelMesh = buildRevolutionSurfaceMesh({
      profile: labelProfile,
      radialSegments,
      invertNormals: false,
      capBottom: false,
      capTop: false,
      uRepeat: 1,
    });

    const labelOverride = resolveDesignSlotOverride(recipe, 'label');
    assembly.addPart({
      partId: 'label',
      parentId: 'body',
      label: 'Bottle Label',
      materialSlot: 'label',
      pivot: [0, (yLabelBot + yLabelTop) * 0.5, 0],
      mesh: labelMesh,
      material: {
        ...harmonizeRetroFuturistMaterial(
          designStyle,
          'orange-accent',
          {
            preset: 'wood-painted',
            baseColor:
              designStyle === 'steampunk' &&
              p.labelColor.toLowerCase() === BOTTLE_DEFAULT_PARAMETERS.labelColor.toLowerCase()
                ? '#e3d0a8'
                : p.labelColor,
            roughness: 0.72,
            metalness: 0.0,
            finish: 'matte',
            wear: designStyle === 'steampunk' ? Math.max(0.2, p.wearRatio * 0.6) : p.wearRatio * 0.4,
            rust: 0,
            colorVariation: 0.03,
            grainDirection: 'horizontal',
            textureScale: 1,
            labelStyle: p.labelStyle,
            tintSeed: labelSeed,
          },
          {
            defaultBaseColor: BOTTLE_DEFAULT_PARAMETERS.labelColor,
            condition,
            ...(labelOverride ? { slotOverride: labelOverride } : {}),
          },
        ),
        labelStyle: p.labelStyle,
      },
    });
  }

  // Part 4: cap (when capStyle !== 'none')
  const capMesh = buildCapMesh(
    p,
    metrics,
    outerMouthRadius,
    innerMouthRadius,
    radialSegments,
    style,
    recipe.lod,
  );
  if (capMesh) {
    const capOverride = resolveDesignSlotOverride(recipe, 'cap');
    assembly.addPart({
      partId: 'cap',
      parentId: 'body',
      label: 'Bottle Cap',
      materialSlot: 'cap',
      pivot: [0, vesselHeight, 0],
      mesh: capMesh,
      material: buildCapMaterialSpec(p, designStyle, condition, capSeed, capOverride),
    });
  }

  // Atompunk Space-Age chrome neck collar ring + optional status lights (LOD0/1)
  if (designStyle === 'atompunk' && recipe.lod < 2) {
    const rNeck = evaluateOuterRadius(metrics.neckStartY, p.profile, metrics, isPlastic);
    const tubeR = clamp(metrics.neckRadius * 0.13, 0.0016, 0.0036);
    const collarSegs = recipe.lod === 0 ? 20 : 12;
    const collarMesh = buildTubularRingMesh({
      yCenterMeters: metrics.neckStartY,
      majorRadiusMeters: rNeck + tubeR * 0.55,
      tubeRadiusMeters: tubeR,
      radialSegments: collarSegs,
      tubeSegments: 6,
    });
    assembly.addPart({
      partId: 'bottle-chrome-collar',
      parentId: 'body',
      label: 'Space-Age Chrome Neck Collar',
      materialSlot: 'chrome-trim',
      pivot: [0, metrics.neckStartY, 0],
      mesh: collarMesh,
      material: applyConditionToMaterial(
        createRetroFuturistMaterial('chrome-trim', { tintSeed: bodySeed ^ 0x19d2 }),
        condition,
      ),
    });

    if (isComponentInstanceEnabled(recipe, 'status-lights', false) && metrics.bodyRadius >= 0.025) {
      const segCount = Math.round(
        clamp(readComponentParamNumber(recipe, 'status-lights', 'segmentCount', 3), 1, 6),
      );
      const glowStrength = clamp(
        readComponentParamNumber(recipe, 'status-lights', 'emissionStrength', 1.45),
        0.2,
        2.5,
      );
      const glowColor = readComponentParamString(recipe, 'status-lights', 'glowColor', '#ffb347');
      const lightY = metrics.shoulderStartY * 0.65;
      const rLight = evaluateOuterRadius(lightY, p.profile, metrics, isPlastic);
      const cluster = buildLightStripComponent({
        orientation: 'vertical',
        slotCount: segCount,
        slotLengthMeters: clamp(metrics.shoulderStartY * 0.28, 0.012, 0.036),
        slotWidthMeters: clamp(metrics.bodyRadius * 0.08, 0.0025, 0.0055),
        slotDepthMeters: 0.0035,
        withChromeSurround: false,
        lod: 2,
        style,
      });
      assembly.addPart({
        partId: 'bottle-status-lights',
        parentId: 'body',
        label: 'Space-Age Status Indicator Strip',
        materialSlot: 'amber-glow',
        pivot: [0, lightY, rLight],
        mesh: mergeMeshes([
          translateMesh(cluster.darkPocketMesh, 0, lightY, rLight - 0.001),
          translateMesh(cluster.glowLensMesh, 0, lightY, rLight - 0.001),
        ]),
        material: {
          ...createRetroFuturistMaterial('amber-glow', { tintSeed: bodySeed ^ 0x24b1 }),
          baseColor: glowColor,
          emissiveIntensity: glowStrength,
        },
      });
    }
  }

  // Victorian Steampunk alchemical brass neck & foot collars + external copper condenser loop + optional gear/gauge (LOD0/1, compact <= 4000 tris)
  if (designStyle === 'steampunk' && recipe.lod < 2) {
    const rNeck = evaluateOuterRadius(metrics.neckStartY, p.profile, metrics, isPlastic);
    const rFoot = evaluateOuterRadius(metrics.heelHeight * 1.4, p.profile, metrics, isPlastic);
    const tubeR = clamp(metrics.neckRadius * 0.14, 0.0018, 0.0038);
    const collarSegs = recipe.lod === 0 ? 16 : 10;
    const brassCollarMeshes: MeshData[] = [
      buildTubularRingMesh({
        yCenterMeters: metrics.neckStartY,
        majorRadiusMeters: rNeck + tubeR * 0.55,
        tubeRadiusMeters: tubeR,
        radialSegments: collarSegs,
        tubeSegments: 6,
      }),
      buildTubularRingMesh({
        yCenterMeters: metrics.heelHeight * 1.4,
        majorRadiusMeters: rFoot + tubeR * 0.45,
        tubeRadiusMeters: tubeR * 0.9,
        radialSegments: collarSegs,
        tubeSegments: 6,
      }),
    ];

    if (isComponentInstanceEnabled(recipe, 'side-gears', false) && metrics.bodyRadius >= 0.025) {
      const requestedTeeth = Math.round(
        clamp(readComponentParamNumber(recipe, 'side-gears', 'toothCount', 10), 6, 36),
      );
      const gearR = clamp(
        readComponentParamNumber(recipe, 'side-gears', 'pitchRadiusMeters', metrics.bodyRadius * 0.34),
        0.008,
        metrics.bodyRadius * 0.48,
      );
      const gearT = clamp(
        readComponentParamNumber(recipe, 'side-gears', 'thicknessMeters', 0.004),
        0.002,
        0.008,
      );
      const gearY = metrics.shoulderStartY * 0.55;
      const rGear = evaluateOuterRadius(gearY, p.profile, metrics, isPlastic);
      brassCollarMeshes.push(
        translateMesh(
          buildGearComponent({
            outerRadiusMeters: gearR,
            thicknessMeters: gearT,
            teethCount: requestedTeeth,
            orientation: 'yz',
            lod: 1,
            style,
          }),
          -(rGear + gearT * 0.45),
          gearY,
          0,
        ),
      );
    }

    assembly.addPart({
      partId: 'bottle-steampunk-collars',
      parentId: 'body',
      label: 'Victorian Brass Neck & Foot Collars',
      materialSlot: 'brass-trim',
      pivot: [0, metrics.neckStartY, 0],
      mesh: mergeMeshes(brassCollarMeshes),
      material: applyConditionToMaterial(
        createSteampunkMaterial('aged-brass', { tintSeed: bodySeed ^ 0x22c }),
        condition,
      ),
    });

    if (isComponentInstanceEnabled(recipe, 'pressure-gauge', false) && metrics.bodyRadius >= 0.028) {
      const gaugeR = clamp(
        readComponentParamNumber(recipe, 'pressure-gauge', 'radiusMeters', metrics.bodyRadius * 0.28),
        0.008,
        metrics.bodyRadius * 0.42,
      );
      const gaugeY = metrics.shoulderStartY * 0.62;
      const rGauge = evaluateOuterRadius(gaugeY, p.profile, metrics, isPlastic);
      const gauge = buildAnalogDialComponent({
        radiusMeters: gaugeR,
        includeStem: false,
        lod: 1,
        style,
      });
      assembly.addPart({
        partId: 'bottle-steampunk-gauge-housing',
        parentId: 'body',
        label: 'Alchemical Micro-Pressure Gauge Housing',
        materialSlot: 'brass-trim',
        pivot: [0, gaugeY, rGauge],
        mesh: translateMesh(gauge.housingMesh, 0, gaugeY, rGauge - 0.001),
        material: applyConditionToMaterial(
          createSteampunkMaterial('aged-brass', { tintSeed: bodySeed ^ 0x51a }),
          condition,
        ),
      });
      assembly.addPart({
        partId: 'bottle-steampunk-gauge-dial',
        parentId: 'bottle-steampunk-gauge-housing',
        label: 'Alchemical Micro-Pressure Gauge Dial',
        materialSlot: 'gauge',
        pivot: [0, gaugeY, rGauge],
        mesh: translateMesh(gauge.dialMesh, 0, gaugeY, rGauge - 0.001),
        material: createSteampunkMaterial('gauge-dial', { tintSeed: bodySeed ^ 0x51b }),
      });
    }

    const pipeR = clamp(metrics.bodyRadius * 0.065, 0.0022, 0.0046);
    const yBot = Math.max(metrics.heelHeight * 2.2, metrics.shoulderStartY * 0.45);
    const yTop = metrics.neckStartY;
    const rBot = evaluateOuterRadius(yBot, p.profile, metrics, isPlastic);
    const outX = Math.max(metrics.bodyRadius, rBot) + pipeR * 3.2;
    const copperPipe = buildTubeComponent({
      points: [
        [rBot - 0.001, yBot, 0],
        [outX, yBot, 0],
        [outX, yTop, 0],
        [rNeck - 0.001, yTop, 0],
      ],
      pipeRadiusMeters: pipeR,
      bendRadiusMeters: Math.max(0.006, pipeR * 2.2),
      addEndCollars: false,
      lod: 1,
      style,
    });
    assembly.addPart({
      partId: 'bottle-steampunk-coil',
      parentId: 'body',
      label: 'Burnished Copper Alchemical Condenser Tube',
      materialSlot: 'copper',
      pivot: [outX, (yBot + yTop) * 0.5, 0],
      mesh: copperPipe,
      material: applyConditionToMaterial(
        createSteampunkMaterial('burnished-copper', { tintSeed: bodySeed ^ 0x33d }),
        condition,
      ),
    });
  }

  // Connectors & Support Surface (per L3 spec: bottom support at Y=0, mouth socket, cap socket if uncapped)
  const baseRadius = outerProfile[0]?.radius ?? p.bodyRadiusMeters * 0.92;
  const footRingSegs = 12;
  const bottomPolygon: VectorTuple[] = [];
  for (let i = 0; i < footRingSegs; i += 1) {
    const theta = (i / footRingSegs) * Math.PI * 2;
    bottomPolygon.push([baseRadius * Math.cos(theta), 0, -baseRadius * Math.sin(theta)]);
  }

  assembly.addSupportSurface({
    id: 'bottom',
    normal: [0, -1, 0],
    elevationMeters: 0,
    polygon: bottomPolygon,
  });

  assembly.addConnector({
    id: 'mouth',
    type: 'socket',
    position: [0, vesselHeight, 0],
    rotation: [0, 0, 0],
    normal: [0, 1, 0],
    compatibleTags: ['bottle-mouth', 'pour', 'liquid'],
    radiusMeters: p.neckRadiusMeters,
  });

  if (p.capStyle === 'none') {
    assembly.addConnector({
      id: 'cap',
      type: 'socket',
      position: [0, vesselHeight, 0],
      rotation: [0, 0, 0],
      normal: [0, 1, 0],
      compatibleTags: ['bottle-cap', 'cork', 'stopper'],
      radiusMeters: p.neckRadiusMeters,
    });
  }

  for (let i = 0; i < 4; i += 1) {
    const theta = (i / 4) * Math.PI * 2;
    assembly.addGroundContact([baseRadius * Math.cos(theta), 0, -baseRadius * Math.sin(theta)]);
  }

  return assembly.build(recipe, allDiagnostics, 0);
}
