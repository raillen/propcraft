import {
  getStyleDescriptor,
  type ArtisticStyleId,
  type AssetLod,
} from '../../model/assets/contract';
import type { DesignStyleId } from '../../model/design-styles/contract';

export interface BevelProfileSample {
  readonly radialInset: number;
  readonly verticalOffset: number;
  readonly normalRadial: number;
  readonly normalY: number;
}

export interface BevelProfileConfig {
  readonly requestedBevelMeters: number;
  readonly thicknessMeters: number;
  readonly minHalfSpanMeters: number;
  readonly lod: AssetLod;
  readonly style: ArtisticStyleId;
  readonly designStyle?: DesignStyleId;
}

export interface ResolvedBevel {
  readonly bevelMeters: number;
  readonly segments: number;
  readonly ringOffsets: readonly BevelProfileSample[];
}

export function resolveBevelProfile(config: BevelProfileConfig): ResolvedBevel {
  const styleDesc = getStyleDescriptor(config.style);
  const designBevelBoost =
    config.designStyle === 'atompunk' && config.style !== 'retro-ps1'
      ? 1.45
      : config.designStyle === 'steampunk' && config.style !== 'retro-ps1'
        ? 1.05
        : 1.0;
  const styledBevel = config.requestedBevelMeters * styleDesc.bevelMultiplier * designBevelBoost;
  const maxByThickness = Math.max(0, config.thicknessMeters * 0.45);
  const maxBySpan = Math.max(0, config.minHalfSpanMeters * 0.35);
  const bevelMeters = Math.max(0, Math.min(styledBevel, maxByThickness, maxBySpan));

  if (bevelMeters <= 1e-5) {
    return {
      bevelMeters: 0,
      segments: 0,
      ringOffsets: [
        { radialInset: 0, verticalOffset: 0, normalRadial: 1, normalY: 0 },
        { radialInset: 0, verticalOffset: config.thicknessMeters, normalRadial: 1, normalY: 0 },
      ],
    };
  }

  let segments: number;
  if (config.lod === 2) {
    segments = 1;
  } else if (config.lod === 1) {
    segments =
      config.style === 'cartoon-cozy' || config.designStyle === 'atompunk' ? 2 : 1;
  } else {
    segments =
      config.style === 'cartoon-cozy' || config.designStyle === 'atompunk'
        ? 3
        : config.style === 'stylized-hq'
          ? 2
          : 2;
  }

  const samples: BevelProfileSample[] = [];
  // Bottom bevel transition from bottom face (inset = bevel) to full radius (inset = 0, y = bevel).
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * (Math.PI / 2);
    const inset = bevelMeters * (1 - Math.sin(angle));
    const yOffset = bevelMeters * (1 - Math.cos(angle));
    samples.push({
      radialInset: inset,
      verticalOffset: yOffset,
      normalRadial: Math.sin(angle),
      normalY: -Math.cos(angle),
    });
  }

  // Top bevel transition from full radius (y = thickness - bevel) to top face (inset = bevel, y = thickness).
  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * (Math.PI / 2);
    const inset = bevelMeters * (1 - Math.cos(angle));
    const yOffset = config.thicknessMeters - bevelMeters + bevelMeters * Math.sin(angle);
    samples.push({
      radialInset: inset,
      verticalOffset: yOffset,
      normalRadial: Math.cos(angle),
      normalY: Math.sin(angle),
    });
  }

  return {
    bevelMeters,
    segments,
    ringOffsets: samples,
  };
}

export function resolveCurveSegments(
  baseSegments: number,
  lod: AssetLod,
  style: ArtisticStyleId,
  minSegments = 8,
  designStyle?: DesignStyleId,
): number {
  const styleDesc = getStyleDescriptor(style);
  const lodScale = lod === 0 ? 1.0 : lod === 1 ? 0.65 : 0.42;
  const designBoost = designStyle === 'atompunk' && style !== 'retro-ps1' ? 1.18 : 1.0;
  const computed = Math.round(baseSegments * lodScale * styleDesc.segmentMultiplier * designBoost);
  const effectiveMin = style === 'retro-ps1' ? Math.min(minSegments, 6) : minSegments;
  return Math.max(effectiveMin, computed);
}
