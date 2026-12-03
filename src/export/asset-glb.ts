import type { AssetResult } from '../model/assets/contract';

const GLB_MAGIC = 0x46546c67; // "glTF"
const GLB_VERSION = 2;
const CHUNK_JSON = 0x4e4f534a; // "JSON"
const CHUNK_BIN = 0x004e4942; // "BIN\0"

function srgbChannelToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function hexToLinearRgba(hex: string): readonly [number, number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return [0.6, 0.6, 0.6, 1];
  }
  return [
    srgbChannelToLinear(r),
    srgbChannelToLinear(g),
    srgbChannelToLinear(b),
    1,
  ];
}

function alignTo4(byteLength: number): number {
  return (byteLength + 3) & ~3;
}

export function exportAssetToGlb(asset: AssetResult): Uint8Array {
  const bufferChunks: Uint8Array[] = [];
  let currentByteOffset = 0;

  const bufferViews: Record<string, unknown>[] = [];
  const accessors: Record<string, unknown>[] = [];
  const materials: Record<string, unknown>[] = [];
  const materialIndexByKey = new Map<string, number>();
  const meshes: Record<string, unknown>[] = [];
  const nodes: Record<string, unknown>[] = [];

  const appendTypedArray = (
    typedArray: Float32Array | Uint32Array,
    target: number,
  ): number => {
    const rawBytes = new Uint8Array(
      typedArray.buffer,
      typedArray.byteOffset,
      typedArray.byteLength,
    );
    const paddedLen = alignTo4(rawBytes.byteLength);
    const padded = new Uint8Array(paddedLen);
    padded.set(rawBytes);

    const viewIndex = bufferViews.length;
    bufferViews.push({
      buffer: 0,
      byteOffset: currentByteOffset,
      byteLength: rawBytes.byteLength,
      target,
    });

    bufferChunks.push(padded);
    currentByteOffset += paddedLen;
    return viewIndex;
  };

  // Root node 0 holds asset hierarchy and PropCraft metadata extras.
  const childNodeIndices: number[] = [];
  nodes.push({
    name: `${asset.recipe.generatorId}:${asset.recipe.seed}`,
    children: childNodeIndices,
    extras: {
      generatorId: asset.recipe.generatorId,
      generatorVersion: asset.recipe.generatorVersion,
      schemaVersion: asset.recipe.schemaVersion,
      seed: asset.recipe.seed,
      artisticStyle: asset.recipe.artisticStyle,
      designStyle: asset.recipe.designStyle,
      designStyleVersion: asset.recipe.designStyleVersion,
      structuralArchetype: asset.recipe.structuralArchetype,
      condition: asset.recipe.condition,
      lod: asset.recipe.lod,
      dimensions: asset.metadata.dimensions,
      connectors: asset.metadata.connectors,
      supportSurfaces: asset.metadata.supportSurfaces,
    },
  });

  for (const part of asset.parts) {
    const opacity =
      part.material.opacity !== undefined
        ? Math.max(0.05, Math.min(1, part.material.opacity))
        : 1;
    const isTranslucent = opacity < 0.99;
    const matKey = JSON.stringify([
      part.materialSlot,
      part.material.preset,
      part.material.baseColor,
      part.material.roughness,
      part.material.metalness,
      part.material.screenPattern ?? '',
      part.material.labelStyle ?? '',
      part.material.emissiveIntensity ?? 0,
      opacity,
    ]);
    let materialIndex = materialIndexByKey.get(matKey);
    if (materialIndex === undefined) {
      materialIndex = materials.length;
      materialIndexByKey.set(matKey, materialIndex);
      const baseLinear = hexToLinearRgba(part.material.baseColor);
      const baseColorFactor: readonly [number, number, number, number] = [
        baseLinear[0],
        baseLinear[1],
        baseLinear[2],
        opacity,
      ];
      const emissiveScale = Math.max(0, Math.min(1, part.material.emissiveIntensity ?? 0));
      materials.push({
        name: `${part.materialSlot}_${part.material.preset}`,
        pbrMetallicRoughness: {
          baseColorFactor,
          metallicFactor: Math.max(0, Math.min(1, part.material.metalness)),
          roughnessFactor: Math.max(0.04, Math.min(1, part.material.roughness)),
        },
        ...(isTranslucent ? { alphaMode: 'BLEND' } : {}),
        ...(emissiveScale > 0
          ? {
              emissiveFactor: [
                baseLinear[0] * emissiveScale,
                baseLinear[1] * emissiveScale,
                baseLinear[2] * emissiveScale,
              ],
            }
          : {}),
        extras: {
          preset: part.material.preset,
          finish: part.material.finish,
          wear: part.material.wear,
          rust: part.material.rust,
          ...(isTranslucent ? { opacity } : {}),
          ...(part.material.screenPattern ? { screenPattern: part.material.screenPattern } : {}),
          ...(part.material.labelStyle ? { labelStyle: part.material.labelStyle } : {}),
        },
      });
    }

    const posView = appendTypedArray(part.mesh.positions, 34962); // ARRAY_BUFFER
    const normView = appendTypedArray(part.mesh.normals, 34962);
    const uvView = appendTypedArray(part.mesh.uvs, 34962);
    const idxView = appendTypedArray(part.mesh.indices, 34963); // ELEMENT_ARRAY_BUFFER

    const vertexCount = part.mesh.positions.length / 3;
    const posAccessor = accessors.length;
    accessors.push({
      bufferView: posView,
      componentType: 5126, // FLOAT
      count: vertexCount,
      type: 'VEC3',
      min: [part.bounds.min[0], part.bounds.min[1], part.bounds.min[2]],
      max: [part.bounds.max[0], part.bounds.max[1], part.bounds.max[2]],
    });

    const normAccessor = accessors.length;
    accessors.push({
      bufferView: normView,
      componentType: 5126,
      count: vertexCount,
      type: 'VEC3',
    });

    const uvAccessor = accessors.length;
    accessors.push({
      bufferView: uvView,
      componentType: 5126,
      count: vertexCount,
      type: 'VEC2',
    });

    const idxAccessor = accessors.length;
    accessors.push({
      bufferView: idxView,
      componentType: 5125, // UNSIGNED_INT
      count: part.mesh.indices.length,
      type: 'SCALAR',
    });

    const meshIndex = meshes.length;
    meshes.push({
      name: part.partId,
      primitives: [
        {
          attributes: {
            POSITION: posAccessor,
            NORMAL: normAccessor,
            TEXCOORD_0: uvAccessor,
          },
          indices: idxAccessor,
          material: materialIndex,
        },
      ],
    });

    const nodeIndex = nodes.length;
    nodes.push({
      name: part.partId,
      mesh: meshIndex,
      extras: {
        partId: part.partId,
        parentId: part.parentId,
        label: part.label,
        materialSlot: part.materialSlot,
        pivot: part.pivot,
      },
    });
    childNodeIndices.push(nodeIndex);
  }

  const gltfJson = {
    asset: {
      version: '2.0',
      generator: 'PropCraft Studio 0.1.0',
    },
    scene: 0,
    scenes: [{ name: 'PropCraftAsset', nodes: [0] }],
    nodes,
    meshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: currentByteOffset }],
  };

  const encoder = new TextEncoder();
  const jsonBytesRaw = encoder.encode(JSON.stringify(gltfJson));
  const jsonPaddedLen = alignTo4(jsonBytesRaw.byteLength);
  const jsonChunkData = new Uint8Array(jsonPaddedLen);
  jsonChunkData.fill(0x20); // glTF spec requires space (0x20) padding on JSON chunk
  jsonChunkData.set(jsonBytesRaw);

  const binChunkData = new Uint8Array(currentByteOffset);
  let binWriteOffset = 0;
  for (const chunk of bufferChunks) {
    binChunkData.set(chunk, binWriteOffset);
    binWriteOffset += chunk.byteLength;
  }

  const totalLength = 12 + 8 + jsonChunkData.byteLength + 8 + binChunkData.byteLength;
  const output = new Uint8Array(totalLength);
  const view = new DataView(output.buffer);

  // Header
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, GLB_VERSION, true);
  view.setUint32(8, totalLength, true);

  // JSON chunk header + payload
  let offset = 12;
  view.setUint32(offset, jsonChunkData.byteLength, true);
  view.setUint32(offset + 4, CHUNK_JSON, true);
  output.set(jsonChunkData, offset + 8);
  offset += 8 + jsonChunkData.byteLength;

  // BIN chunk header + payload
  view.setUint32(offset, binChunkData.byteLength, true);
  view.setUint32(offset + 4, CHUNK_BIN, true);
  output.set(binChunkData, offset + 8);

  return output;
}

export interface GlbInspectionSummary {
  readonly isValid: boolean;
  readonly version: number;
  readonly totalBytes: number;
  readonly nodeNames: readonly string[];
  readonly meshCount: number;
  readonly materialCount: number;
  readonly totalTriangles: number;
  readonly totalVertices: number;
  readonly generatorId: string | null;
  readonly error?: string;
}

export function parseAndValidateGlb(bytes: Uint8Array): GlbInspectionSummary {
  if (bytes.byteLength < 20) {
    return {
      isValid: false,
      version: 0,
      totalBytes: bytes.byteLength,
      nodeNames: [],
      meshCount: 0,
      materialCount: 0,
      totalTriangles: 0,
      totalVertices: 0,
      generatorId: null,
      error: 'GLB payload shorter than header size.',
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0, true);
  const version = view.getUint32(4, true);
  const declaredLength = view.getUint32(8, true);

  if (magic !== GLB_MAGIC || version !== GLB_VERSION || declaredLength !== bytes.byteLength) {
    return {
      isValid: false,
      version,
      totalBytes: bytes.byteLength,
      nodeNames: [],
      meshCount: 0,
      materialCount: 0,
      totalTriangles: 0,
      totalVertices: 0,
      generatorId: null,
      error: 'Invalid GLB header magic, version, or declared byte length.',
    };
  }

  const jsonLen = view.getUint32(12, true);
  const jsonType = view.getUint32(16, true);
  if (jsonType !== CHUNK_JSON || 20 + jsonLen > bytes.byteLength) {
    return {
      isValid: false,
      version,
      totalBytes: bytes.byteLength,
      nodeNames: [],
      meshCount: 0,
      materialCount: 0,
      totalTriangles: 0,
      totalVertices: 0,
      generatorId: null,
      error: 'Missing or truncated GLB JSON chunk.',
    };
  }

  const decoder = new TextDecoder();
  const jsonText = decoder.decode(bytes.subarray(20, 20 + jsonLen));
  const parsed: unknown = JSON.parse(jsonText);
  if (typeof parsed !== 'object' || parsed === null) {
    return {
      isValid: false,
      version,
      totalBytes: bytes.byteLength,
      nodeNames: [],
      meshCount: 0,
      materialCount: 0,
      totalTriangles: 0,
      totalVertices: 0,
      generatorId: null,
      error: 'GLB JSON root is not an object.',
    };
  }

  const gltf = parsed as {
    nodes?: { name?: string; extras?: { generatorId?: string } }[];
    meshes?: { primitives?: { attributes?: { POSITION?: number }; indices?: number }[] }[];
    materials?: unknown[];
    accessors?: { count?: number }[];
  };

  const nodeNames = (gltf.nodes ?? [])
    .map((n) => n.name)
    .filter((name): name is string => typeof name === 'string');

  const accessors = gltf.accessors ?? [];
  let totalVertices = 0;
  let totalTriangles = 0;
  for (const mesh of gltf.meshes ?? []) {
    for (const prim of mesh.primitives ?? []) {
      const posIdx = prim.attributes?.POSITION;
      const idxIdx = prim.indices;
      if (posIdx !== undefined) {
        totalVertices += accessors[posIdx]?.count ?? 0;
      }
      if (idxIdx !== undefined) {
        totalTriangles += Math.floor((accessors[idxIdx]?.count ?? 0) / 3);
      }
    }
  }

  const rootExtras = gltf.nodes?.[0]?.extras;
  const generatorId = typeof rootExtras?.generatorId === 'string' ? rootExtras.generatorId : null;

  return {
    isValid: true,
    version,
    totalBytes: bytes.byteLength,
    nodeNames,
    meshCount: gltf.meshes?.length ?? 0,
    materialCount: gltf.materials?.length ?? 0,
    totalTriangles,
    totalVertices,
    generatorId,
  };
}
