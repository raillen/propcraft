import * as THREE from 'three';
import type { AssetPart, AssetResult } from '../../model/assets/contract';
import type { MaterialLibrary } from '../materials/material-library';

export interface BuiltAssetObject {
  readonly root: THREE.Group;
  readonly geometries: readonly THREE.BufferGeometry[];
  readonly meshesByPartId: ReadonlyMap<string, THREE.Mesh>;
  readonly geometrySignature: string;
  readonly dispose: () => void;
}

export function computeAssetGeometrySignature(asset: AssetResult): string {
  const tokens: string[] = [asset.recipe.generatorId];
  for (const part of asset.parts) {
    const pos = part.mesh.positions;
    const midIdx = Math.floor(pos.length / 6) * 3;
    const lastIdx = Math.max(0, pos.length - 3);
    tokens.push(
      [
        part.partId,
        part.parentId ?? '',
        pos.length,
        part.mesh.indices.length,
        part.bounds.min.map((v) => Math.round(v * 1e5)).join(','),
        part.bounds.max.map((v) => Math.round(v * 1e5)).join(','),
        part.pivot.map((v) => Math.round(v * 1e5)).join(','),
        Math.round((pos[0] ?? 0) * 1e5),
        Math.round((pos[1] ?? 0) * 1e5),
        Math.round((pos[2] ?? 0) * 1e5),
        Math.round((pos[midIdx] ?? 0) * 1e5),
        Math.round((pos[midIdx + 1] ?? 0) * 1e5),
        Math.round((pos[midIdx + 2] ?? 0) * 1e5),
        Math.round((pos[lastIdx] ?? 0) * 1e5),
        Math.round((pos[lastIdx + 1] ?? 0) * 1e5),
        Math.round((pos[lastIdx + 2] ?? 0) * 1e5),
      ].join(':'),
    );
  }
  return tokens.join('|');
}

export function createBufferGeometryFromPart(part: AssetPart): THREE.BufferGeometry {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(part.mesh.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(part.mesh.normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(part.mesh.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(part.mesh.indices, 1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export function updateThreeAssetMaterialsInPlace(
  built: BuiltAssetObject,
  asset: AssetResult,
  materials: MaterialLibrary,
  wireframe: boolean,
  selectedPartId: string | null,
): boolean {
  if (
    built.meshesByPartId.size !== asset.parts.length ||
    built.geometrySignature !== computeAssetGeometrySignature(asset)
  ) {
    return false;
  }

  for (const part of asset.parts) {
    const mesh = built.meshesByPartId.get(part.partId);
    if (!mesh) {
      return false;
    }
    const isHighlighted = selectedPartId !== null && part.partId === selectedPartId;
    const isTranslucent = part.material.opacity !== undefined && part.material.opacity < 0.99;
    mesh.material = materials.getMaterial(
      part.material,
      asset.recipe.artisticStyle,
      wireframe,
      isHighlighted,
    );
    mesh.renderOrder = isTranslucent ? 3 : 1;
    mesh.receiveShadow = !isTranslucent;
    mesh.userData = {
      partId: part.partId,
      label: part.label,
      materialSlot: part.materialSlot,
    };
  }

  built.root.name = `${asset.recipe.generatorId}:${asset.recipe.seed}`;
  return true;
}

export function buildThreeAssetGroup(
  asset: AssetResult,
  materials: MaterialLibrary,
  wireframe: boolean,
  selectedPartId: string | null,
): BuiltAssetObject {
  const root = new THREE.Group();
  root.name = `${asset.recipe.generatorId}:${asset.recipe.seed}`;
  const geometries: THREE.BufferGeometry[] = [];
  const meshesByPartId = new Map<string, THREE.Mesh>();

  for (const part of asset.parts) {
    const geometry = createBufferGeometryFromPart(part);
    geometries.push(geometry);

    const isHighlighted = selectedPartId !== null && part.partId === selectedPartId;
    const isTranslucent = part.material.opacity !== undefined && part.material.opacity < 0.99;
    const material = materials.getMaterial(
      part.material,
      asset.recipe.artisticStyle,
      wireframe,
      isHighlighted,
    );
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = part.partId;
    // Opaque interior fill, caps, and exterior labels render first (depthWrite=true),
    // while translucent glass shells render after (depthWrite=false) for clean optical layering.
    mesh.renderOrder = isTranslucent ? 3 : 1;
    mesh.castShadow = true;
    mesh.receiveShadow = !isTranslucent;
    mesh.userData = {
      partId: part.partId,
      label: part.label,
      materialSlot: part.materialSlot,
    };
    meshesByPartId.set(part.partId, mesh);
    root.add(mesh);
  }

  return {
    root,
    geometries,
    meshesByPartId,
    geometrySignature: computeAssetGeometrySignature(asset),
    dispose: () => {
      for (const geo of geometries) {
        geo.dispose();
      }
    },
  };
}

export function disposeObjectHierarchy(object: THREE.Object3D): void {
  object.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line || child instanceof THREE.LineSegments) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        for (const m of child.material) m.dispose();
      } else {
        child.material.dispose();
      }
    }
  });
}

export function buildBoundsOverlay(asset: AssetResult): THREE.Group {
  const group = new THREE.Group();
  group.name = 'overlay-bounds';
  const { min, max } = asset.metadata.bounds;
  const box = new THREE.Box3(
    new THREE.Vector3(min[0], min[1], min[2]),
    new THREE.Vector3(max[0], max[1], max[2]),
  );
  const helper = new THREE.Box3Helper(box, new THREE.Color(0xf59e0b));
  group.add(helper);
  return group;
}

export function buildPivotOverlay(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'overlay-pivot';
  const axes = new THREE.AxesHelper(0.32);
  axes.position.set(0, 0.004, 0);
  group.add(axes);

  const discGeo = new THREE.RingGeometry(0.025, 0.036, 24);
  const discMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    side: THREE.DoubleSide,
  });
  const disc = new THREE.Mesh(discGeo, discMat);
  disc.rotation.x = -Math.PI * 0.5;
  disc.position.y = 0.005;
  group.add(disc);
  return group;
}

export function buildSocketsOverlay(asset: AssetResult): THREE.Group {
  const group = new THREE.Group();
  group.name = 'overlay-sockets';

  for (const connector of asset.metadata.connectors) {
    const color =
      connector.type === 'socket'
        ? 0x38bdf8
        : connector.type === 'stack'
          ? 0x22c55e
          : 0xf59e0b;

    const markerGeo = new THREE.SphereGeometry(0.018, 12, 10);
    const markerMat = new THREE.MeshBasicMaterial({ color });
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.set(connector.position[0], connector.position[1], connector.position[2]);
    group.add(marker);

    const dir = new THREE.Vector3(connector.normal[0], connector.normal[1], connector.normal[2]).normalize();
    const origin = new THREE.Vector3(connector.position[0], connector.position[1], connector.position[2]);
    const arrow = new THREE.ArrowHelper(dir, origin, 0.14, color, 0.036, 0.022);
    group.add(arrow);
  }

  for (const surface of asset.metadata.supportSurfaces) {
    if (surface.polygon.length < 3) continue;
    const pts = surface.polygon.map(
      (pt) => new THREE.Vector3(pt[0], pt[1] + 0.004, pt[2]),
    );
    const first = pts[0];
    if (first) pts.push(first.clone());
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x34d399 });
    group.add(new THREE.Line(lineGeo, lineMat));
  }

  return group;
}

export function renderAssetThumbnailDataUrl(
  asset: AssetResult,
  renderer: THREE.WebGLRenderer,
  environment: THREE.Texture | null,
  materials: MaterialLibrary,
  width = 200,
  height = 150,
): string {
  const thumbScene = new THREE.Scene();
  thumbScene.background = null;
  if (environment) {
    thumbScene.environment = environment;
  }

  const keyLight = new THREE.DirectionalLight(0xfff7ec, 2.2);
  keyLight.position.set(2.6, 4.2, 3.0);
  thumbScene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(0xf4f8ff, 0x7b889c, 1.35);
  thumbScene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0xd4e4ff, 0.85);
  rimLight.position.set(-2.5, 2.4, -2.6);
  thumbScene.add(rimLight);

  const built = buildThreeAssetGroup(asset, materials, false, null);
  thumbScene.add(built.root);

  const { min, max } = asset.metadata.bounds;
  const cx = (min[0] + max[0]) * 0.5;
  const cy = (min[1] + max[1]) * 0.5;
  const cz = (min[2] + max[2]) * 0.5;
  const span = Math.max(0.3, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]));

  const camera = new THREE.PerspectiveCamera(34, width / height, 0.02, 50);
  const dist = span * 1.24;
  camera.position.set(cx + dist * 0.78, cy + dist * 0.54, cz + dist * 0.84);
  camera.lookAt(cx, cy, cz);

  const prevSize = new THREE.Vector2();
  renderer.getSize(prevSize);
  const prevRatio = renderer.getPixelRatio();
  const prevClearColor = new THREE.Color();
  renderer.getClearColor(prevClearColor);
  const prevClearAlpha = renderer.getClearAlpha();

  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.clear(true, true, true);
  renderer.render(thumbScene, camera);
  const dataUrl = renderer.domElement.toDataURL('image/png');

  renderer.setClearColor(prevClearColor, prevClearAlpha);
  renderer.setPixelRatio(prevRatio);
  renderer.setSize(prevSize.x, prevSize.y, false);
  built.dispose();

  return dataUrl;
}
