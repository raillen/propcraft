import { inspectPartsGeometry } from '../../core/diagnostics';
import {
  boundsDimensions,
  combineBounds,
  computeMeshBounds,
} from '../../core/geometry/mesh-math';
import type {
  AssemblyPlan,
  AssetConnector,
  AssetMetadata,
  AssetMetrics,
  AssetPart,
  AssetRecipe,
  AssetResult,
  BoundingBox3D,
  Diagnostic,
  GenerationContext,
  InternalSocket,
  LocalTransform,
  MeshData,
  ParameterRecord,
  PartMaterialSpec,
  SupportSurface,
  VectorTuple,
} from '../../model/assets/contract';

export const IDENTITY_TRANSFORM: LocalTransform = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  scale: [1, 1, 1],
};

export interface AddPartInput {
  readonly partId: string;
  readonly parentId: string | null;
  readonly label: string;
  readonly materialSlot: string;
  readonly material: PartMaterialSpec;
  readonly mesh: MeshData;
  readonly transform?: LocalTransform;
  readonly pivot?: VectorTuple;
}

export interface AssemblyBuilder {
  addPart(input: AddPartInput): AssetPart;
  addConnector(connector: AssetConnector): void;
  addInternalSocket(socket: InternalSocket): void;
  setAssemblyPlan(plan: AssemblyPlan): void;
  addSupportSurface(surface: SupportSurface): void;
  addGroundContact(point: VectorTuple): void;
  addCollisionBound(bound: BoundingBox3D): void;
  build<TParameters extends ParameterRecord>(
    recipe: AssetRecipe<TParameters>,
    extraDiagnostics: readonly Diagnostic[],
    generationTimeMs: number,
  ): AssetResult<TParameters>;
}

function isIdentityTransform(t: LocalTransform): boolean {
  return (
    t.position[0] === 0 &&
    t.position[1] === 0 &&
    t.position[2] === 0 &&
    t.rotation[0] === 0 &&
    t.rotation[1] === 0 &&
    t.rotation[2] === 0 &&
    t.scale[0] === 1 &&
    t.scale[1] === 1 &&
    t.scale[2] === 1
  );
}

function applyLocalTransformToPoint(
  x: number,
  y: number,
  z: number,
  transform: LocalTransform,
): [number, number, number] {
  // 1. Scale
  let px = x * transform.scale[0];
  let py = y * transform.scale[1];
  let pz = z * transform.scale[2];

  // 2. Euler XYZ rotation (matches Three.js default Euler order 'XYZ')
  const [rx, ry, rz] = transform.rotation;
  if (rx !== 0) {
    const cx = Math.cos(rx);
    const sx = Math.sin(rx);
    const ny = py * cx - pz * sx;
    const nz = py * sx + pz * cx;
    py = ny;
    pz = nz;
  }
  if (ry !== 0) {
    const cy = Math.cos(ry);
    const sy = Math.sin(ry);
    const nx = px * cy + pz * sy;
    const nz = -px * sy + pz * cy;
    px = nx;
    pz = nz;
  }
  if (rz !== 0) {
    const cz = Math.cos(rz);
    const sz = Math.sin(rz);
    const nx = px * cz - py * sz;
    const ny = px * sz + py * cz;
    px = nx;
    py = ny;
  }

  // 3. Translation
  return [
    px + transform.position[0],
    py + transform.position[1],
    pz + transform.position[2],
  ];
}

/**
 * Computes the world-space axis-aligned bounding box of a part by walking its full
 * parent-child transform hierarchy (scale -> Euler XYZ rotation -> translation).
 */
export function computeWorldBoundsForPart(
  part: AssetPart,
  partsById: ReadonlyMap<string, AssetPart>,
): BoundingBox3D {
  const chain: LocalTransform[] = [];
  let cursor: AssetPart | undefined = part;
  const visited = new Set<string>();

  while (cursor && !visited.has(cursor.partId)) {
    visited.add(cursor.partId);
    if (!isIdentityTransform(cursor.transform)) {
      chain.push(cursor.transform);
    }
    cursor = cursor.parentId ? partsById.get(cursor.parentId) : undefined;
  }

  if (chain.length === 0) {
    return part.bounds;
  }

  const pos = part.mesh.positions;
  if (pos.length < 3) {
    return part.bounds;
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;

  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i] ?? 0;
    let y = pos[i + 1] ?? 0;
    let z = pos[i + 2] ?? 0;

    for (let tIdx = 0; tIdx < chain.length; tIdx += 1) {
      const t = chain[tIdx];
      if (!t) continue;
      [x, y, z] = applyLocalTransformToPoint(x, y, z, t);
    }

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

export function createAssemblyBuilder(): AssemblyBuilder {
  const parts: AssetPart[] = [];
  const connectors: AssetConnector[] = [];
  const internalSockets: InternalSocket[] = [];
  let assemblyPlan: AssemblyPlan | undefined;
  const supportSurfaces: SupportSurface[] = [];
  const groundContacts: VectorTuple[] = [];
  const collisionBounds: BoundingBox3D[] = [];

  return {
    addPart(input: AddPartInput): AssetPart {
      const bounds = computeMeshBounds(input.mesh);
      const transform = input.transform ?? IDENTITY_TRANSFORM;
      const pivot: VectorTuple = input.pivot ?? [
        (bounds.min[0] + bounds.max[0]) * 0.5,
        bounds.min[1],
        (bounds.min[2] + bounds.max[2]) * 0.5,
      ];

      const part: AssetPart = {
        partId: input.partId,
        parentId: input.parentId,
        label: input.label,
        materialSlot: input.materialSlot,
        material: input.material,
        transform,
        pivot,
        bounds,
        mesh: input.mesh,
      };
      parts.push(part);
      return part;
    },

    addConnector(connector: AssetConnector): void {
      connectors.push(connector);
    },

    addInternalSocket(socket: InternalSocket): void {
      internalSockets.push(socket);
    },

    setAssemblyPlan(plan: AssemblyPlan): void {
      assemblyPlan = plan;
    },

    addSupportSurface(surface: SupportSurface): void {
      supportSurfaces.push(surface);
    },

    addGroundContact(point: VectorTuple): void {
      groundContacts.push(point);
    },

    addCollisionBound(bound: BoundingBox3D): void {
      collisionBounds.push(bound);
    },

    build<TParameters extends ParameterRecord>(
      recipe: AssetRecipe<TParameters>,
      extraDiagnostics: readonly Diagnostic[],
      generationTimeMs: number,
    ): AssetResult<TParameters> {
      const partsById = new Map<string, AssetPart>(parts.map((p) => [p.partId, p]));
      const worldPartBounds = parts.map((part) => computeWorldBoundsForPart(part, partsById));
      const combinedBounds = combineBounds(worldPartBounds);
      const dimensions = boundsDimensions(combinedBounds);
      const materialSlots = Array.from(new Set(parts.map((part) => part.materialSlot)));
      const uniqueMaterials = new Set(
        parts.map((part) =>
          JSON.stringify([
            part.material.preset,
            part.material.baseColor,
            part.material.roughness,
            part.material.metalness,
            part.material.wear,
            part.material.rust,
            part.material.finish,
            part.material.grainDirection,
            part.material.clearcoat ?? 0,
            part.material.emissiveIntensity ?? 0,
            part.material.screenPattern ?? '',
          ]),
        ),
      );

      let triangleCount = 0;
      let vertexCount = 0;
      for (const part of parts) {
        triangleCount += Math.floor(part.mesh.indices.length / 3);
        vertexCount += Math.floor(part.mesh.positions.length / 3);
      }

      const geometryDiagnostics = inspectPartsGeometry(parts);
      const allDiagnostics: Diagnostic[] = [...extraDiagnostics, ...geometryDiagnostics];

      const generationContext: GenerationContext = {
        familyId: recipe.generatorId,
        generatorVersion: recipe.generatorVersion,
        designStyle: recipe.designStyle,
        designStyleVersion: recipe.designStyleVersion,
        artisticStyle: recipe.artisticStyle,
        structuralArchetype: recipe.structuralArchetype,
        condition: recipe.condition,
        lod: recipe.lod,
        seed: recipe.seed,
      };

      const resolvedPlan: AssemblyPlan =
        assemblyPlan ?? {
          context: generationContext,
          parts: parts.map((p) => ({
            id: p.partId,
            parentId: p.parentId,
            componentInstanceId: p.partId,
            role: p.parentId === null ? 'structural' : 'functional',
            materialSlot: p.materialSlot,
            isRequired: p.parentId === null,
            dependencyIds: p.parentId ? [p.parentId] : [],
          })),
          activeComponents: (recipe.componentInstances ?? []).filter((c) => c.enabled),
        };

      const metadata: AssetMetadata = {
        dimensions,
        pivot: [0, 0, 0],
        bounds: combinedBounds,
        connectors,
        internalSockets,
        assemblyPlan: resolvedPlan,
        generationContext,
        supportSurfaces,
        groundContacts,
        collisionBounds: collisionBounds.length > 0 ? collisionBounds : [combinedBounds],
        materialSlots,
        lodLevels: [0, 1, 2],
        styleTags: [recipe.designStyle, recipe.artisticStyle],
        exportSettings: { unitScale: 1 },
      };

      const metrics: AssetMetrics = {
        triangleCount,
        vertexCount,
        partCount: parts.length,
        meshCount: parts.length,
        materialCount: uniqueMaterials.size,
        estimatedDrawCalls: parts.length,
        generationTimeMs,
      };

      return {
        recipe,
        parts,
        metadata,
        diagnostics: allDiagnostics,
        metrics,
      };
    },
  };
}
