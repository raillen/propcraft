import {
  GEOMETRY_EPSILON,
  type AssetPart,
  type Diagnostic,
} from '../model/assets/contract';

export function inspectPartsGeometry(parts: readonly AssetPart[]): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const seenIds = new Set<string>();

  for (const part of parts) {
    if (seenIds.has(part.partId)) {
      diagnostics.push({
        code: 'GEOM_DUPLICATE_PART_ID',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Duplicate semantic partId "${part.partId}" detected.`,
      });
    }
    seenIds.add(part.partId);

    const { positions, normals, uvs, indices } = part.mesh;
    const vertexCount = positions.length / 3;

    if (vertexCount === 0 || indices.length === 0) {
      diagnostics.push({
        code: 'GEOM_EMPTY_MESH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" produced an empty mesh.`,
      });
      continue;
    }

    if (normals.length !== positions.length) {
      diagnostics.push({
        code: 'GEOM_NORMAL_LENGTH_MISMATCH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" normals length does not match positions length.`,
      });
    }

    if (uvs.length !== vertexCount * 2) {
      diagnostics.push({
        code: 'GEOM_UV_LENGTH_MISMATCH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" UVs length does not match vertex count.`,
      });
    }

    let nonFiniteFound = false;
    for (let i = 0; i < positions.length; i += 1) {
      if (!Number.isFinite(positions[i])) {
        nonFiniteFound = true;
        break;
      }
    }
    if (!nonFiniteFound) {
      for (let i = 0; i < normals.length; i += 1) {
        if (!Number.isFinite(normals[i])) {
          nonFiniteFound = true;
          break;
        }
      }
    }
    if (!nonFiniteFound) {
      for (let i = 0; i < uvs.length; i += 1) {
        if (!Number.isFinite(uvs[i])) {
          nonFiniteFound = true;
          break;
        }
      }
    }

    if (nonFiniteFound) {
      diagnostics.push({
        code: 'GEOM_NON_FINITE_ATTRIBUTE',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" contains NaN or Infinity vertex attributes.`,
      });
    }

    if (indices.length % 3 !== 0) {
      diagnostics.push({
        code: 'GEOM_INDICES_NOT_TRIANGLES',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" index count is not divisible by 3.`,
      });
      continue;
    }

    let outOfRange = false;
    let degenerateCount = 0;
    let invertedNormalCount = 0;

    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] ?? -1;
      const b = indices[i + 1] ?? -1;
      const c = indices[i + 2] ?? -1;
      if (a < 0 || b < 0 || c < 0 || a >= vertexCount || b >= vertexCount || c >= vertexCount) {
        outOfRange = true;
        break;
      }
      const ax = positions[a * 3] ?? 0;
      const ay = positions[a * 3 + 1] ?? 0;
      const az = positions[a * 3 + 2] ?? 0;
      const bx = positions[b * 3] ?? 0;
      const by = positions[b * 3 + 1] ?? 0;
      const bz = positions[b * 3 + 2] ?? 0;
      const cx = positions[c * 3] ?? 0;
      const cy = positions[c * 3 + 1] ?? 0;
      const cz = positions[c * 3 + 2] ?? 0;

      const abx = bx - ax;
      const aby = by - ay;
      const abz = bz - az;
      const acx = cx - ax;
      const acy = cy - ay;
      const acz = cz - az;
      const fx = aby * acz - abz * acy;
      const fy = abz * acx - abx * acz;
      const fz = abx * acy - aby * acx;
      const areaTwice = Math.hypot(fx, fy, fz);

      if (areaTwice <= 1e-10) {
        degenerateCount += 1;
        continue;
      }

      const avgNx = ((normals[a * 3] ?? 0) + (normals[b * 3] ?? 0) + (normals[c * 3] ?? 0)) / 3;
      const avgNy = ((normals[a * 3 + 1] ?? 0) + (normals[b * 3 + 1] ?? 0) + (normals[c * 3 + 1] ?? 0)) / 3;
      const avgNz = ((normals[a * 3 + 2] ?? 0) + (normals[b * 3 + 2] ?? 0) + (normals[c * 3 + 2] ?? 0)) / 3;
      const windingDot = fx * avgNx + fy * avgNy + fz * avgNz;
      if (windingDot < -GEOMETRY_EPSILON) {
        invertedNormalCount += 1;
      }
    }

    if (outOfRange) {
      diagnostics.push({
        code: 'GEOM_INDEX_OUT_OF_RANGE',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" references vertex indices outside buffer bounds.`,
      });
    }

    if (degenerateCount > 0) {
      diagnostics.push({
        code: 'GEOM_DEGENERATE_TRIANGLES',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" contains ${degenerateCount} degenerate triangle(s).`,
      });
    }

    if (invertedNormalCount > 0) {
      diagnostics.push({
        code: 'GEOM_WINDING_MISMATCH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Part "${part.partId}" has ${invertedNormalCount} triangle(s) whose winding disagrees with vertex normals.`,
      });
    }
  }

  return diagnostics;
}
