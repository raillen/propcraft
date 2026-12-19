import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AssetResult } from '../../model/assets/contract';
import {
  DEFAULT_VIEWPORT_SETTINGS,
  VIEWPORT_BACKGROUNDS,
  type CameraPresetId,
  type StudioViewportSettings,
} from '../../model/settings';
import {
  buildBoundsOverlay,
  buildPivotOverlay,
  buildSocketsOverlay,
  buildThreeAssetGroup,
  disposeObjectHierarchy,
  renderAssetThumbnailDataUrl,
  updateThreeAssetMaterialsInPlace,
  type BuiltAssetObject,
} from '../adapters/mesh-adapter';
import { createMaterialLibrary, type MaterialLibrary } from '../materials/material-library';

export interface ViewportRenderMetrics {
  readonly drawCalls: number;
  readonly triangles: number;
  readonly isSoftwareGl: boolean;
}

export interface StudioViewportController {
  setAsset(asset: AssetResult, reframe?: boolean): void;
  applySettings(settings: StudioViewportSettings): void;
  setVisible(visible: boolean): void;
  setCameraPreset(preset: CameraPresetId): void;
  zoomIn(): void;
  zoomOut(): void;
  reframe(): void;
  captureThumbnail(asset: AssetResult): string;
  getRenderMetrics(): ViewportRenderMetrics;
  dispose(): void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') ?? probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererStr = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);
  } catch {
    return true;
  }
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.5);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.56)');
    grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createStudioViewport(
  mountElement: HTMLElement,
  onMetricsUpdate?: (metrics: ViewportRenderMetrics) => void,
  onPartClick?: (partId: string | null) => void,
): StudioViewportController {
  const isSoftwareGl = detectSoftwareWebGL();
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: false,
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = 'w-full h-full block outline-none';
  renderer.domElement.setAttribute('data-testid', 'studio-webgl-canvas');
  renderer.domElement.setAttribute('aria-label', 'PropCraft Studio 3D Viewport');

  mountElement.innerHTML = '';
  mountElement.appendChild(renderer.domElement);

  const initialBgPreset =
    VIEWPORT_BACKGROUNDS.find((bg) => bg.id === DEFAULT_VIEWPORT_SETTINGS.background) ??
    VIEWPORT_BACKGROUNDS[0];

  const scene = new THREE.Scene();
  const initBgHex = initialBgPreset ? initialBgPreset.hexColor : '#edf2f7';
  const initFloorHex = initialBgPreset ? initialBgPreset.floorColor : '#e7eef5';
  const initGridMajor = initialBgPreset ? initialBgPreset.gridMajorColor : '#cfd9e5';
  const initGridMinor = initialBgPreset ? initialBgPreset.gridMinorColor : '#dde6f0';
  const initIsLight = initialBgPreset ? initialBgPreset.isLight : true;

  scene.background = new THREE.Color(initBgHex);
  scene.fog = new THREE.Fog(initBgHex, 10, 26);

  // Mandatory studio environment map on every device so metallic materials reflect realistically.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(40, 1, 0.008, 80);
  camera.position.set(1.8, 1.35, 2.0);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.08;
  controls.minDistance = 0.12;
  controls.maxDistance = 12;
  controls.maxPolarAngle = Math.PI * 0.94;
  controls.target.set(0, 0.4, 0);

  // 3-point balanced studio lighting rig (adapts softly between daylight and night modes)
  const keyLight = new THREE.DirectionalLight(0xfff7ec, initIsLight ? 1.85 : 2.1);
  keyLight.position.set(3.4, 5.2, 3.6);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 16;
  keyLight.shadow.camera.left = -2.4;
  keyLight.shadow.camera.right = 2.4;
  keyLight.shadow.camera.top = 2.4;
  keyLight.shadow.camera.bottom = -2.4;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const hemiLight = new THREE.HemisphereLight(
    initIsLight ? 0xf8fbff : 0xd9e6ff,
    initIsLight ? 0x9aa8bc : 0x262a34,
    initIsLight ? 1.3 : 1.05,
  );
  scene.add(hemiLight);

  const rimLight = new THREE.DirectionalLight(0xcbe0ff, initIsLight ? 0.72 : 0.88);
  rimLight.position.set(-3.2, 2.6, -3.4);
  scene.add(rimLight);

  // Ground plane for shadow reception + studio grid + radial contact shadow disc (disjoint Y offsets).
  const floorGeo = new THREE.CircleGeometry(14, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initFloorHex),
    roughness: 0.94,
    metalness: 0.0,
  });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI * 0.5;
  floorMesh.position.y = -0.003;
  floorMesh.receiveShadow = true;
  scene.add(floorMesh);

  let gridHelper = new THREE.GridHelper(
    10,
    40,
    new THREE.Color(initGridMajor),
    new THREE.Color(initGridMinor),
  );
  gridHelper.position.y = -0.001;
  scene.add(gridHelper);

  const shadowTexture = createContactShadowTexture();
  const contactShadowGeo = new THREE.PlaneGeometry(1, 1);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: shadowTexture,
    transparent: true,
    depthWrite: false,
    opacity: initIsLight ? 0.22 : 0.52,
  });
  const contactShadowMesh = new THREE.Mesh(contactShadowGeo, contactShadowMat);
  contactShadowMesh.rotation.x = -Math.PI * 0.5;
  contactShadowMesh.position.y = 0.0015;
  scene.add(contactShadowMesh);

  const materialLibrary: MaterialLibrary = createMaterialLibrary(
    renderer.capabilities.getMaxAnisotropy(),
  );

  let currentBgHex = initBgHex;
  let currentIsLight = initIsLight;
  let isPs1RenderMode = false;

  const syncSceneFog = (): void => {
    const fogNear = isPs1RenderMode ? 3.8 : 10;
    const fogFar = isPs1RenderMode ? 11.5 : 26;
    const fogColor = new THREE.Color(currentBgHex);
    scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
    materialLibrary.setPs1Environment({
      fogColor,
      fogNear,
      fogFar,
      isLight: currentIsLight,
    });
  };
  syncSceneFog();

  let currentAsset: AssetResult | null = null;
  let currentAssetObj: BuiltAssetObject | null = null;
  let overlayGroup: THREE.Group | null = null;
  let currentSettings: StudioViewportSettings = { ...DEFAULT_VIEWPORT_SETTINGS };

  const applyRenderResolution = (width: number, height: number): void => {
    if (isPs1RenderMode) {
      // Authentic PlayStation 1 ~240p/256p vertical raster height with crisp nearest-neighbor CSS upscaling.
      const ps1Ratio = Math.min(0.42, Math.max(0.24, 256 / Math.max(256, height)));
      renderer.setPixelRatio(ps1Ratio);
      renderer.domElement.style.imageRendering = 'pixelated';
    } else {
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.domElement.style.imageRendering = '';
    }
    renderer.setSize(width, height, false);
  };

  let lastDrawCalls = 0;
  let lastTriangles = 0;

  // Pre-allocated camera transition helpers (zero GC in render loop).
  const desiredCamPos = new THREE.Vector3();
  const desiredTarget = new THREE.Vector3();
  let hasCameraTransition = false;
  let lastFrameTimestamp = performance.now();

  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let isDisposed = false;
  let isPaneVisible = true;

  const afterDraw = (callback: () => void): void => {
    const gl = renderer.getContext();
    if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
      const gl2 = gl as WebGL2RenderingContext;
      const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = (): void => {
        if (isDisposed || !isPaneVisible) {
          if (sync) gl2.deleteSync(sync);
          return;
        }
        const status = sync ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
        if (status === gl2.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl2.deleteSync(sync);
          frameId = window.setTimeout(callback, 60);
        }
      };
      frameId = window.setTimeout(poll, 5);
    } else {
      frameId = window.setTimeout(callback, 60);
    }
  };

  const requestRender = (): void => {
    if (isDisposed || !isPaneVisible) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = window.requestAnimationFrame(() => {
      if (isDisposed || !isPaneVisible) {
        renderBusy = false;
        return;
      }
      renderDirty = false;

      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (now - lastFrameTimestamp) / 1000));
      lastFrameTimestamp = now;

      let keepAnimating = false;

      if (hasCameraTransition) {
        if (isSoftwareGl) {
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredTarget);
          hasCameraTransition = false;
        } else {
          const factor = 1 - Math.exp(-9 * dt);
          camera.position.lerp(desiredCamPos, factor);
          controls.target.lerp(desiredTarget, factor);
          if (
            camera.position.distanceToSquared(desiredCamPos) < 1e-4 &&
            controls.target.distanceToSquared(desiredTarget) < 1e-4
          ) {
            camera.position.copy(desiredCamPos);
            controls.target.copy(desiredTarget);
            hasCameraTransition = false;
          } else {
            keepAnimating = true;
          }
        }
      }

      if (currentSettings.autoRotate && !isSoftwareGl) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 1.6;
        keepAnimating = true;
      } else {
        controls.autoRotate = false;
      }

      controls.update();
      renderer.render(scene, camera);

      const calls = renderer.info.render.calls;
      const tris = renderer.info.render.triangles;
      if (calls !== lastDrawCalls || tris !== lastTriangles) {
        lastDrawCalls = calls;
        lastTriangles = tris;
        onMetricsUpdate?.({
          drawCalls: calls,
          triangles: tris,
          isSoftwareGl,
        });
      }

      const finish = (): void => {
        renderBusy = false;
        if (renderDirty || keepAnimating) {
          requestRender();
        }
      };

      if (isSoftwareGl) {
        afterDraw(finish);
      } else {
        finish();
      }
    });
  };

  const rebuildOverlays = (): void => {
    if (overlayGroup) {
      scene.remove(overlayGroup);
      disposeObjectHierarchy(overlayGroup);
      overlayGroup = null;
    }
    if (!currentAsset) return;
    if (!currentSettings.showBounds && !currentSettings.showPivot && !currentSettings.showSockets) {
      return;
    }
    const group = new THREE.Group();
    if (currentSettings.showBounds) group.add(buildBoundsOverlay(currentAsset));
    if (currentSettings.showPivot) group.add(buildPivotOverlay());
    if (currentSettings.showSockets) group.add(buildSocketsOverlay(currentAsset));
    overlayGroup = group;
    scene.add(group);
  };

  const rebuildAssetMesh = (): void => {
    if (!currentAsset) return;

    // Fast path: when geometry signature is identical (e.g. material/color/wear/condition/wireframe edit),
    // swap Three.js materials in place without disposing or rebuilding BufferGeometries.
    if (
      currentAssetObj &&
      updateThreeAssetMaterialsInPlace(
        currentAssetObj,
        currentAsset,
        materialLibrary,
        currentSettings.showWireframe,
        currentSettings.selectedPartId,
      )
    ) {
      requestRender();
      return;
    }

    const previousObj = currentAssetObj;
    const nextObj = buildThreeAssetGroup(
      currentAsset,
      materialLibrary,
      currentSettings.showWireframe,
      currentSettings.selectedPartId,
    );

    scene.add(nextObj.root);
    currentAssetObj = nextObj;

    // Dispose previous geometry only after successful scene swap per ARCHITECTURE.md.
    if (previousObj) {
      scene.remove(previousObj.root);
      previousObj.dispose();
    }

    const { min, max } = currentAsset.metadata.bounds;
    const footW = Math.max(0.08, (max[0] - min[0]) * 1.48);
    const footD = Math.max(0.08, (max[2] - min[2]) * 1.48);
    contactShadowMesh.scale.set(footW, footD, 1);
    contactShadowMesh.position.set((min[0] + max[0]) * 0.5, 0.0015, (min[2] + max[2]) * 0.5);

    rebuildOverlays();
    requestRender();
  };

  const computePresetCamera = (preset: CameraPresetId): void => {
    if (!currentAsset) return;
    const { min, max } = currentAsset.metadata.bounds;
    const cx = (min[0] + max[0]) * 0.5;
    const cy = (min[1] + max[1]) * 0.5;
    const cz = (min[2] + max[2]) * 0.5;
    const radius = Math.max(
      0.06,
      Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) * 0.5,
    );
    const dist = radius * 2.75;
    controls.minDistance = Math.max(0.08, radius * 0.7);

    desiredTarget.set(cx, cy, cz);
    switch (preset) {
      case 'front':
        desiredCamPos.set(cx, cy + radius * 0.16, cz + dist);
        break;
      case 'back':
        desiredCamPos.set(cx, cy + radius * 0.16, cz - dist);
        break;
      case 'side':
        desiredCamPos.set(cx + dist, cy + radius * 0.16, cz);
        break;
      case 'top':
        desiredCamPos.set(cx, cy + dist * 1.15, cz + Math.max(0.004, radius * 0.04));
        break;
      case 'bottom':
        desiredCamPos.set(cx, Math.max(0.02, cy - dist * 0.65), cz + dist * 0.72);
        break;
      case 'three-quarter':
      default:
        desiredCamPos.set(cx + dist * 0.72, cy + dist * 0.5, cz + dist * 0.76);
        break;
    }
    hasCameraTransition = true;
    requestRender();
  };

  const handleResize = (): void => {
    if (!isPaneVisible) return;
    const width = mountElement.clientWidth;
    const height = mountElement.clientHeight;
    if (width < 2 || height < 2) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    applyRenderResolution(width, height);
    requestRender();
  };

  const resizeObserver = new ResizeObserver(() => handleResize());
  resizeObserver.observe(mountElement);

  const onControlsStart = (): void => {
    hasCameraTransition = false;
  };
  const onControlsChange = (): void => {
    requestRender();
  };
  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('change', onControlsChange);
  controls.addEventListener('end', onControlsChange);

  // Lightweight click raycasting onto currentAssetObj parts only (never scene.children recursively).
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDownX = 0;
  let pointerDownY = 0;

  const onPointerDown = (ev: PointerEvent): void => {
    pointerDownX = ev.clientX;
    pointerDownY = ev.clientY;
  };
  const onPointerUp = (ev: PointerEvent): void => {
    if (!currentAssetObj || !onPartClick) return;
    if (Math.hypot(ev.clientX - pointerDownX, ev.clientY - pointerDownY) > 5) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const hits = raycaster.intersectObjects(currentAssetObj.root.children, false);
    const first = hits[0];
    const partId = first && typeof first.object.userData['partId'] === 'string'
      ? (first.object.userData['partId'] as string)
      : null;
    onPartClick(partId);
  };
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);

  const onContextLost = (event: Event): void => {
    event.preventDefault();
    window.cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
  };
  const onContextRestored = (): void => {
    requestRender();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);
  renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

  handleResize();

  return {
    setAsset(asset: AssetResult, reframe = false): void {
      const familyChanged = currentAsset?.recipe.generatorId !== asset.recipe.generatorId;
      const nextPs1Mode = asset.recipe.artisticStyle === 'retro-ps1';
      currentAsset = asset;
      if (nextPs1Mode !== isPs1RenderMode) {
        isPs1RenderMode = nextPs1Mode;
        syncSceneFog();
        const width = Math.max(1, mountElement.clientWidth);
        const height = Math.max(1, mountElement.clientHeight);
        applyRenderResolution(width, height);
      }
      rebuildAssetMesh();
      if (reframe || familyChanged) {
        computePresetCamera('three-quarter');
        if (isSoftwareGl && hasCameraTransition) {
          camera.position.copy(desiredCamPos);
          controls.target.copy(desiredTarget);
          controls.update();
          hasCameraTransition = false;
        }
      }
      if (isSoftwareGl && isPaneVisible) {
        renderer.render(scene, camera);
      }
    },

    setVisible(visible: boolean): void {
      if (isPaneVisible === visible) return;
      isPaneVisible = visible;
      if (!visible) {
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        renderBusy = false;
        renderDirty = false;
        return;
      }
      // Wait one layout tick if needed, plus immediate resize when dimensions are already available.
      const syncAndPaint = (): void => {
        if (isDisposed || !isPaneVisible) return;
        const width = mountElement.clientWidth;
        const height = mountElement.clientHeight;
        if (width >= 2 && height >= 2) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          applyRenderResolution(width, height);
          controls.update();
          if (isSoftwareGl) {
            renderer.render(scene, camera);
          }
          requestRender();
        }
      };
      syncAndPaint();
      window.requestAnimationFrame(syncAndPaint);
    },

    applySettings(settings: StudioViewportSettings): void {
      const needsMeshRebuild =
        settings.showWireframe !== currentSettings.showWireframe ||
        settings.selectedPartId !== currentSettings.selectedPartId;
      const needsOverlayRebuild =
        settings.showBounds !== currentSettings.showBounds ||
        settings.showPivot !== currentSettings.showPivot ||
        settings.showSockets !== currentSettings.showSockets;
      const needsBgRebuild = settings.background !== currentSettings.background;

      currentSettings = settings;
      gridHelper.visible = settings.showGrid;

      if (needsBgRebuild) {
        const preset =
          VIEWPORT_BACKGROUNDS.find((bg) => bg.id === settings.background) ?? VIEWPORT_BACKGROUNDS[0];
        if (preset) {
          currentBgHex = preset.hexColor;
          currentIsLight = preset.isLight;
          const bgColor = new THREE.Color(preset.hexColor);
          scene.background = bgColor;
          floorMat.color.set(preset.floorColor);
          contactShadowMat.opacity = preset.isLight ? 0.22 : 0.52;

          keyLight.intensity = preset.isLight ? 1.85 : 2.1;
          hemiLight.color.set(preset.isLight ? 0xf8fbff : 0xd9e6ff);
          hemiLight.groundColor.set(preset.isLight ? 0x9aa8bc : 0x262a34);
          hemiLight.intensity = preset.isLight ? 1.3 : 1.05;
          rimLight.intensity = preset.isLight ? 0.72 : 0.88;

          syncSceneFog();

          scene.remove(gridHelper);
          gridHelper.geometry.dispose();
          if (Array.isArray(gridHelper.material)) {
            for (const m of gridHelper.material) m.dispose();
          } else {
            gridHelper.material.dispose();
          }
          gridHelper = new THREE.GridHelper(
            10,
            40,
            new THREE.Color(preset.gridMajorColor),
            new THREE.Color(preset.gridMinorColor),
          );
          gridHelper.position.y = -0.001;
          gridHelper.visible = settings.showGrid;
          scene.add(gridHelper);
        }
      }

      if (needsMeshRebuild) {
        rebuildAssetMesh();
      } else if (needsOverlayRebuild) {
        rebuildOverlays();
      }

      requestRender();
    },

    setCameraPreset(preset: CameraPresetId): void {
      computePresetCamera(preset);
    },

    zoomIn(): void {
      const target = hasCameraTransition ? desiredTarget : controls.target;
      const pos = hasCameraTransition ? desiredCamPos : camera.position;
      const offset = pos.clone().sub(target);
      const nextDist = Math.max(controls.minDistance, offset.length() * 0.8);
      offset.setLength(nextDist);
      desiredTarget.copy(target);
      desiredCamPos.copy(target).add(offset);
      hasCameraTransition = true;
      requestRender();
    },

    zoomOut(): void {
      const target = hasCameraTransition ? desiredTarget : controls.target;
      const pos = hasCameraTransition ? desiredCamPos : camera.position;
      const offset = pos.clone().sub(target);
      const nextDist = Math.min(controls.maxDistance, offset.length() * 1.25);
      offset.setLength(nextDist);
      desiredTarget.copy(target);
      desiredCamPos.copy(target).add(offset);
      hasCameraTransition = true;
      requestRender();
    },

    reframe(): void {
      computePresetCamera('three-quarter');
    },

    captureThumbnail(asset: AssetResult): string {
      const url = renderAssetThumbnailDataUrl(asset, renderer, scene.environment, materialLibrary, 200, 150);
      renderer.render(scene, camera);
      requestRender();
      return url;
    },

    getRenderMetrics(): ViewportRenderMetrics {
      return {
        drawCalls: lastDrawCalls,
        triangles: lastTriangles,
        isSoftwareGl,
      };
    },

    dispose(): void {
      isDisposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.removeEventListener('end', onControlsChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();

      if (currentAssetObj) {
        scene.remove(currentAssetObj.root);
        currentAssetObj.dispose();
      }
      if (overlayGroup) {
        scene.remove(overlayGroup);
        disposeObjectHierarchy(overlayGroup);
      }
      floorGeo.dispose();
      floorMat.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      shadowTexture.dispose();
      envTarget.dispose();
      materialLibrary.dispose();
      renderer.dispose();
    },
  };
}
