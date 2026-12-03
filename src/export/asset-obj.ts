import type { AssetResult } from '../model/assets/contract';

export interface ObjExportBundle {
  readonly obj: string;
  readonly mtl: string;
  readonly mtlFilename: string;
  readonly documentedLosses: readonly string[];
}

function hexToRgbTuple(hex: string): readonly [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return [0.6, 0.6, 0.6];
  }
  return [r, g, b];
}

function fmt(n: number): string {
  return Number.isFinite(n) ? n.toFixed(6) : '0.000000';
}

export function exportAssetToObj(
  asset: AssetResult,
  baseName = 'propcraft-asset',
): ObjExportBundle {
  const mtlFilename = `${baseName}.mtl`;
  const objLines: string[] = [
    '# PropCraft Studio Wavefront OBJ Export',
    `# Generator: ${asset.recipe.generatorId} v${asset.recipe.generatorVersion}`,
    `# Seed: ${asset.recipe.seed} | Design: ${asset.recipe.designStyle} | Style: ${asset.recipe.artisticStyle} | Condition: ${asset.recipe.condition} | LOD: ${asset.recipe.lod}`,
    '# Units: meters, right-handed Y-up',
    `mtllib ${mtlFilename}`,
    '',
  ];

  const mtlLines: string[] = [
    '# PropCraft Studio Wavefront MTL Material Library',
    `# Generator: ${asset.recipe.generatorId} | Seed: ${asset.recipe.seed}`,
    '',
  ];

  const emittedMaterials = new Set<string>();
  let hasTranslucentMaterials = false;
  let vertexOffset = 1;

  for (const part of asset.parts) {
    const opacity =
      part.material.opacity !== undefined
        ? Math.max(0.05, Math.min(1, part.material.opacity))
        : 1;
    if (opacity < 0.99) {
      hasTranslucentMaterials = true;
    }

    const matName = `${part.materialSlot}_${part.material.preset.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    if (!emittedMaterials.has(matName)) {
      emittedMaterials.add(matName);
      const [r, g, b] = hexToRgbTuple(part.material.baseColor);
      const spec = Math.max(0.05, 1 - part.material.roughness);
      const shininess = Math.round(10 + (1 - part.material.roughness) * 240);
      const emissiveScale = Math.max(0, Math.min(2, part.material.emissiveIntensity ?? 0));
      mtlLines.push(
        `newmtl ${matName}`,
        `Kd ${fmt(r)} ${fmt(g)} ${fmt(b)}`,
        `Ks ${fmt(spec)} ${fmt(spec)} ${fmt(spec)}`,
        ...(emissiveScale > 0
          ? [`Ke ${fmt(r * emissiveScale)} ${fmt(g * emissiveScale)} ${fmt(b * emissiveScale)}`]
          : []),
        `Ns ${shininess}`,
        `Pr ${fmt(part.material.roughness)}`,
        `Pm ${fmt(part.material.metalness)}`,
        `d ${fmt(opacity)}`,
        opacity < 0.99 ? 'Ni 1.520000' : 'Ni 1.000000',
        opacity < 0.99 ? 'illum 4' : 'illum 2',
        '',
      );
    }

    objLines.push(`o ${part.partId}`);
    objLines.push(`g ${part.partId}`);
    objLines.push(`usemtl ${matName}`);

    const { positions, normals, uvs, indices } = part.mesh;
    const vertCount = positions.length / 3;

    for (let i = 0; i < vertCount; i += 1) {
      objLines.push(
        `v ${fmt(positions[i * 3] ?? 0)} ${fmt(positions[i * 3 + 1] ?? 0)} ${fmt(positions[i * 3 + 2] ?? 0)}`,
      );
    }
    for (let i = 0; i < vertCount; i += 1) {
      objLines.push(`vt ${fmt(uvs[i * 2] ?? 0)} ${fmt(uvs[i * 2 + 1] ?? 0)}`);
    }
    for (let i = 0; i < vertCount; i += 1) {
      objLines.push(
        `vn ${fmt(normals[i * 3] ?? 0)} ${fmt(normals[i * 3 + 1] ?? 1)} ${fmt(normals[i * 3 + 2] ?? 0)}`,
      );
    }

    for (let i = 0; i < indices.length; i += 3) {
      const a = (indices[i] ?? 0) + vertexOffset;
      const b = (indices[i + 1] ?? 0) + vertexOffset;
      const c = (indices[i + 2] ?? 0) + vertexOffset;
      objLines.push(`f ${a}/${a}/${a} ${b}/${b}/${b} ${c}/${c}/${c}`);
    }

    objLines.push('');
    vertexOffset += vertCount;
  }

  const documentedLosses: string[] = [
    'OBJ is a static mesh format: parent-child transform hierarchy is flattened into object groups.',
    'Procedural PBR textures, sockets, connectors, and support surface metadata are not supported by Wavefront OBJ.',
  ];
  if (hasTranslucentMaterials) {
    documentedLosses.push(
      'Translucent glass materials fall back to Wavefront MTL dissolve (d) and Ni 1.52 without physical clearcoat or volumetric refraction.',
    );
  }

  return {
    obj: objLines.join('\n'),
    mtl: mtlLines.join('\n'),
    mtlFilename,
    documentedLosses,
  };
}
