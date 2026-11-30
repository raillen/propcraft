import { inspectPartsGeometry } from '../../core/diagnostics';
import {
  boundsDimensions,
  combineBounds,
  computeMeshBounds,
} from '../../core/geometry/mesh-math';
import type {
  AssetConnector,
  AssetMetadata,
  AssetMetrics,
  AssetPart,
  AssetRecipe,
  AssetResult,
  BoundingBox3D,
  Diagnostic,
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
  addSupportSurface(surface: SupportSurface): void;
  addGroundContact(point: VectorTuple): void;
  addCollisionBound(bound: BoundingBox3D): void;
  build<TParameters extends ParameterRecord>(
    recipe: AssetRecipe<TParameters>,
    extraDiagnostics: readonly Diagnostic[],
    generationTimeMs: number,
  ): AssetResult<TParameters>;
}

export function createAssemblyBuilder(): AssemblyBuilder {
  const parts: AssetPart[] = [];
  const connectors: AssetConnector[] = [];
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
      const combinedBounds = combineBounds(parts.map((part) => part.bounds));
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

      const metadata: AssetMetadata = {
        dimensions,
        pivot: [0, 0, 0],
        bounds: combinedBounds,
        connectors,
        supportSurfaces,
        groundContacts,
        collisionBounds: collisionBounds.length > 0 ? collisionBounds : [combinedBounds],
        materialSlots,
        lodLevels: [0, 1, 2],
        styleTags: [recipe.style],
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
