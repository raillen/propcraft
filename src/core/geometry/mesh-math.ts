import {
  GEOMETRY_EPSILON,
  type BoundingBox3D,
  type MeshData,
  type VectorTuple,
} from '../../model/assets/contract';

export interface MutableMeshBuilder {
  readonly positions: number[];
  readonly normals: number[];
  readonly uvs: number[];
  readonly indices: number[];
}

export function createMeshBuilder(): MutableMeshBuilder {
  return {
    positions: [],
    normals: [],
    uvs: [],
    indices: [],
  };
}

export function pushVertex(
  builder: MutableMeshBuilder,
  px: number,
  py: number,
  pz: number,
  nx: number,
  ny: number,
  nz: number,
  u: number,
  v: number,
): number {
  const vertexIndex = builder.positions.length / 3;
  const len = Math.hypot(nx, ny, nz);
  const invLen = len > GEOMETRY_EPSILON ? 1 / len : 1;
  builder.positions.push(px, py, pz);
  builder.normals.push(nx * invLen, ny * invLen, nz * invLen);
  builder.uvs.push(u, v);
  return vertexIndex;
}

export function pushTriangle(
  builder: MutableMeshBuilder,
  a: number,
  b: number,
  c: number,
): void {
  const ax = builder.positions[a * 3] ?? 0;
  const ay = builder.positions[a * 3 + 1] ?? 0;
  const az = builder.positions[a * 3 + 2] ?? 0;
  const bx = builder.positions[b * 3] ?? 0;
  const by = builder.positions[b * 3 + 1] ?? 0;
  const bz = builder.positions[b * 3 + 2] ?? 0;
  const cx = builder.positions[c * 3] ?? 0;
  const cy = builder.positions[c * 3 + 1] ?? 0;
  const cz = builder.positions[c * 3 + 2] ?? 0;

  const abx = bx - ax;
  const aby = by - ay;
  const abz = bz - az;
  const acx = cx - ax;
  const acy = cy - ay;
  const acz = cz - az;

  const crossX = aby * acz - abz * acy;
  const crossY = abz * acx - abx * acz;
  const crossZ = abx * acy - aby * acx;
  const areaTwice = Math.hypot(crossX, crossY, crossZ);

  if (areaTwice <= 1e-10) {
    // Reject degenerate zero-area triangles at build time.
    return;
  }

  builder.indices.push(a, b, c);
}

export function pushQuad(
  builder: MutableMeshBuilder,
  a: number,
  b: number,
  c: number,
  d: number,
): void {
  pushTriangle(builder, a, b, c);
  pushTriangle(builder, a, c, d);
}

export function finalizeMesh(builder: MutableMeshBuilder): MeshData {
  return {
    positions: new Float32Array(builder.positions),
    normals: new Float32Array(builder.normals),
    uvs: new Float32Array(builder.uvs),
    indices: new Uint32Array(builder.indices),
  };
}

export function mergeMeshes(meshes: readonly MeshData[]): MeshData {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const mesh of meshes) {
    totalVerts += mesh.positions.length / 3;
    totalIndices += mesh.indices.length;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const indices = new Uint32Array(totalIndices);

  let vertOffset = 0;
  let indexOffset = 0;

  for (const mesh of meshes) {
    positions.set(mesh.positions, vertOffset * 3);
    normals.set(mesh.normals, vertOffset * 3);
    uvs.set(mesh.uvs, vertOffset * 2);
    for (let i = 0; i < mesh.indices.length; i += 1) {
      indices[indexOffset + i] = (mesh.indices[i] ?? 0) + vertOffset;
    }
    vertOffset += mesh.positions.length / 3;
    indexOffset += mesh.indices.length;
  }

  return { positions, normals, uvs, indices };
}

export function translateMesh(mesh: MeshData, dx: number, dy: number, dz: number): MeshData {
  const positions = new Float32Array(mesh.positions.length);
  for (let i = 0; i < mesh.positions.length; i += 3) {
    positions[i] = (mesh.positions[i] ?? 0) + dx;
    positions[i + 1] = (mesh.positions[i + 1] ?? 0) + dy;
    positions[i + 2] = (mesh.positions[i + 2] ?? 0) + dz;
  }
  return {
    positions,
    normals: new Float32Array(mesh.normals),
    uvs: new Float32Array(mesh.uvs),
    indices: new Uint32Array(mesh.indices),
  };
}

export function rotateMeshEulerXYZ(
  mesh: MeshData,
  rx: number,
  ry: number,
  rz: number,
): MeshData {
  const cx = Math.cos(rx);
  const sx = Math.sin(rx);
  const cy = Math.cos(ry);
  const sy = Math.sin(ry);
  const cz = Math.cos(rz);
  const sz = Math.sin(rz);

  const rotateVec = (x: number, y: number, z: number): readonly [number, number, number] => {
    // Rotate X
    const y1 = y * cx - z * sx;
    const z1 = y * sx + z * cx;
    const x1 = x;
    // Rotate Y
    const x2 = x1 * cy + z1 * sy;
    const z2 = -x1 * sy + z1 * cy;
    const y2 = y1;
    // Rotate Z
    const x3 = x2 * cz - y2 * sz;
    const y3 = x2 * sz + y2 * cz;
    return [x3, y3, z2];
  };

  const positions = new Float32Array(mesh.positions.length);
  const normals = new Float32Array(mesh.normals.length);

  for (let i = 0; i < mesh.positions.length; i += 3) {
    const [px, py, pz] = rotateVec(
      mesh.positions[i] ?? 0,
      mesh.positions[i + 1] ?? 0,
      mesh.positions[i + 2] ?? 0,
    );
    positions[i] = px;
    positions[i + 1] = py;
    positions[i + 2] = pz;

    const [nx, ny, nz] = rotateVec(
      mesh.normals[i] ?? 0,
      mesh.normals[i + 1] ?? 1,
      mesh.normals[i + 2] ?? 0,
    );
    const nLen = Math.hypot(nx, ny, nz) || 1;
    normals[i] = nx / nLen;
    normals[i + 1] = ny / nLen;
    normals[i + 2] = nz / nLen;
  }

  return {
    positions,
    normals,
    uvs: new Float32Array(mesh.uvs),
    indices: new Uint32Array(mesh.indices),
  };
}

export function computeMeshBounds(mesh: MeshData): BoundingBox3D {
  if (mesh.positions.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0] };
  }
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i < mesh.positions.length; i += 3) {
    const x = mesh.positions[i] ?? 0;
    const y = mesh.positions[i + 1] ?? 0;
    const z = mesh.positions[i + 2] ?? 0;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  };
}

export function combineBounds(boxes: readonly BoundingBox3D[]): BoundingBox3D {
  if (boxes.length === 0) {
    return { min: [0, 0, 0], max: [0, 0, 0] };
  }
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const box of boxes) {
    if (box.min[0] < minX) minX = box.min[0];
    if (box.min[1] < minY) minY = box.min[1];
    if (box.min[2] < minZ) minZ = box.min[2];
    if (box.max[0] > maxX) maxX = box.max[0];
    if (box.max[1] > maxY) maxY = box.max[1];
    if (box.max[2] > maxZ) maxZ = box.max[2];
  }

  return {
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ],
  };
}

export function boundsDimensions(box: BoundingBox3D): VectorTuple {
  return [
    Math.max(0, box.max[0] - box.min[0]),
    Math.max(0, box.max[1] - box.min[1]),
    Math.max(0, box.max[2] - box.min[2]),
  ];
}

export function degreesToRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

export function roundToPrecision(value: number, step: number): number {
  if (step <= 0) return value;
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)));
  const factor = Math.pow(10, Math.min(decimals, 6));
  return Math.round(Math.round(value / step) * step * factor) / factor;
}

export function flipMeshWinding(mesh: MeshData): MeshData {
  const normals = new Float32Array(mesh.normals.length);
  for (let i = 0; i < mesh.normals.length; i += 1) {
    normals[i] = -(mesh.normals[i] ?? 0);
  }
  const indices = new Uint32Array(mesh.indices.length);
  for (let i = 0; i + 2 < mesh.indices.length; i += 3) {
    indices[i] = mesh.indices[i] ?? 0;
    indices[i + 1] = mesh.indices[i + 2] ?? 0;
    indices[i + 2] = mesh.indices[i + 1] ?? 0;
  }
  return {
    positions: new Float32Array(mesh.positions),
    normals,
    uvs: new Float32Array(mesh.uvs),
    indices,
  };
}

