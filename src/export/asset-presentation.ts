import type { AssetResult } from '../model/assets/contract';

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeJsonForScriptTag(data: unknown): string {
  // Prevent premature </script> termination inside inline script tags.
  return JSON.stringify(data).replaceAll('<', '\\u003c').replaceAll('>', '\\u003e');
}

export function exportAssetToPresentationHtml(asset: AssetResult): string {
  const title = `PropCraft Studio — ${asset.recipe.generatorId}`;
  const dims = asset.metadata.dimensions;
  const serializedParts = asset.parts.map((part) => ({
    partId: part.partId,
    label: part.label,
    color: part.material.baseColor,
    metalness: part.material.metalness,
    roughness: part.material.roughness,
    positions: Array.from(part.mesh.positions, (v) => Number(v.toFixed(4))),
    normals: Array.from(part.mesh.normals, (v) => Number(v.toFixed(4))),
    indices: Array.from(part.mesh.indices),
  }));

  const payload = {
    generatorId: asset.recipe.generatorId,
    seed: asset.recipe.seed,
    designStyle: asset.recipe.designStyle,
    artisticStyle: asset.recipe.artisticStyle,
    structuralArchetype: asset.recipe.structuralArchetype,
    condition: asset.recipe.condition,
    lod: asset.recipe.lod,
    bounds: asset.metadata.bounds,
    parts: serializedParts,
  };

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { background: #101318; color: #e8ebf0; font-family: system-ui, -apple-system, sans-serif; overflow: hidden; height: 100vh; display: flex; flex-direction: column; }
    header { height: 48px; padding: 0 16px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid #262c38; background: #151921; }
    header h1 { font-size: 14px; font-weight: 600; letter-spacing: 0.01em; }
    header .meta { font-size: 12px; color: #9aa4b4; font-family: ui-monospace, SFMono-Regular, monospace; }
    main { position: relative; flex: 1; overflow: hidden; }
    canvas { width: 100%; height: 100%; display: block; cursor: grab; }
    canvas:active { cursor: grabbing; }
    .toolbar { position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%); display: flex; gap: 8px; padding: 8px 10px; background: rgba(21, 25, 33, 0.92); border: 1px solid #2c3342; border-radius: 10px; }
    button { background: #222836; color: #e8ebf0; border: 1px solid #343d50; padding: 6px 12px; border-radius: 6px; font-size: 12px; cursor: pointer; }
    button:hover { background: #2d3546; }
    button.active { background: #d97706; border-color: #f59e0b; color: #101318; font-weight: 600; }
    .info { position: absolute; top: 14px; left: 14px; background: rgba(21, 25, 33, 0.9); border: 1px solid #2c3342; border-radius: 8px; padding: 10px 12px; font-size: 12px; line-height: 1.55; max-width: 260px; }
    .info dt { color: #8c96a8; display: inline; }
    .info dd { display: inline; margin-left: 4px; font-family: ui-monospace, SFMono-Regular, monospace; }
    .row { display: block; }
  </style>
</head>
<body>
  <header>
    <h1>${escapeHtml(title)}</h1>
    <div class="meta">Seed: ${escapeHtml(asset.recipe.seed)} · Design: ${escapeHtml(asset.recipe.designStyle)} · Style: ${escapeHtml(asset.recipe.artisticStyle)} · LOD${asset.recipe.lod}</div>
  </header>
  <main>
    <canvas id="viewer" aria-label="Interactive 3D prop presentation canvas"></canvas>
    <aside class="info" aria-label="Asset specifications">
      <div class="row"><dt>Dimensions:</dt><dd>${dims[0].toFixed(2)} × ${dims[1].toFixed(2)} × ${dims[2].toFixed(2)} m</dd></div>
      <div class="row"><dt>Triangles:</dt><dd>${asset.metrics.triangleCount}</dd></div>
      <div class="row"><dt>Vertices:</dt><dd>${asset.metrics.vertexCount}</dd></div>
      <div class="row"><dt>Parts:</dt><dd>${asset.metrics.partCount}</dd></div>
    </aside>
    <div class="toolbar">
      <button id="btn-reframe" type="button">Reframe</button>
      <button id="btn-rotate" type="button">Auto-Rotate</button>
      <button id="btn-top" type="button">Top</button>
      <button id="btn-front" type="button">Front</button>
      <button id="btn-side" type="button">Side</button>
    </div>
  </main>
  <script>
    const ASSET = ${safeJsonForScriptTag(payload)};
    const canvas = document.getElementById('viewer');
    const gl = canvas.getContext('webgl');
    let yaw = 0.65, pitch = 0.42, distance = 2.4, panX = 0, panY = 0;
    let autoRotate = false, dragging = false, panning = false, lastX = 0, lastY = 0;

    const bounds = ASSET.bounds;
    const cx = (bounds.min[0] + bounds.max[0]) * 0.5;
    const cy = (bounds.min[1] + bounds.max[1]) * 0.5;
    const cz = (bounds.min[2] + bounds.max[2]) * 0.5;
    const radius = Math.max(0.25, Math.hypot(bounds.max[0] - bounds.min[0], bounds.max[1] - bounds.min[1], bounds.max[2] - bounds.min[2]) * 0.55);
    distance = radius * 2.8;

    function hexToRgb(hex) {
      const c = hex.replace('#', '');
      return [parseInt(c.slice(0,2),16)/255, parseInt(c.slice(2,4),16)/255, parseInt(c.slice(4,6),16)/255];
    }

    function mulMat4(a, b) {
      const out = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
          out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        }
      }
      return out;
    }

    function perspective(fov, aspect, near, far) {
      const f = 1 / Math.tan(fov / 2);
      const nf = 1 / (near - far);
      return new Float32Array([f/aspect,0,0,0, 0,f,0,0, 0,0,(far+near)*nf,-1, 0,0,(2*far*near)*nf,0]);
    }

    function lookAt(eye, target) {
      let zx = eye[0]-target[0], zy = eye[1]-target[1], zz = eye[2]-target[2];
      let len = Math.hypot(zx, zy, zz) || 1; zx/=len; zy/=len; zz/=len;
      let xx = zz, xy = 0, xz = -zx;
      len = Math.hypot(xx, xy, xz) || 1; xx/=len; xz/=len;
      let yx = zy*xz - zz*xy, yy = zz*xx - zx*xz, yz = zx*xy - zy*xx;
      return new Float32Array([
        xx, yx, zx, 0,
        xy, yy, zy, 0,
        xz, yz, zz, 0,
        -(xx*eye[0]+xy*eye[1]+xz*eye[2]),
        -(yx*eye[0]+yy*eye[1]+yz*eye[2]),
        -(zx*eye[0]+zy*eye[1]+zz*eye[2]),
        1
      ]);
    }

    if (gl) {
      const vsSrc = 'attribute vec3 aPos; attribute vec3 aNorm; uniform mat4 uMvp; varying vec3 vNorm; void main(){ vNorm = normalize(aNorm); gl_Position = uMvp * vec4(aPos, 1.0); }';
      const fsSrc = 'precision mediump float; varying vec3 vNorm; uniform vec3 uColor; uniform float uMetal; void main(){ vec3 n = normalize(vNorm); vec3 key = normalize(vec3(0.6, 0.9, 0.5)); vec3 rim = normalize(vec3(-0.6, 0.4, -0.7)); float diff = max(dot(n, key), 0.0) * 0.78 + max(dot(n, rim), 0.0) * 0.25; float hemi = n.y * 0.5 + 0.5; vec3 col = uColor * (0.32 + diff + hemi * 0.22); col += vec3(0.18) * pow(max(dot(n, normalize(key + vec3(0.0,0.2,1.0))), 0.0), 16.0) * (0.3 + uMetal * 0.7); gl_FragColor = vec4(col, 1.0); }';
      const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
      const prog = gl.createProgram();
      gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
      gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
      gl.linkProgram(prog);
      gl.useProgram(prog);
      const aPos = gl.getAttribLocation(prog, 'aPos');
      const aNorm = gl.getAttribLocation(prog, 'aNorm');
      const uMvp = gl.getUniformLocation(prog, 'uMvp');
      const uColor = gl.getUniformLocation(prog, 'uColor');
      const uMetal = gl.getUniformLocation(prog, 'uMetal');

      const buffers = ASSET.parts.map(part => {
        const pos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pos); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(part.positions), gl.STATIC_DRAW);
        const norm = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, norm); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(part.normals), gl.STATIC_DRAW);
        const useUint = part.positions.length / 3 > 65535;
        const idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, useUint ? new Uint32Array(part.indices) : new Uint16Array(part.indices), gl.STATIC_DRAW);
        return { pos, norm, idx, count: part.indices.length, color: hexToRgb(part.color), metal: part.metalness || 0, idxType: useUint ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT };
      });
      if (buffers.some(b => b.idxType === gl.UNSIGNED_INT)) gl.getExtension('OES_element_index_uint');

      function draw() {
        const w = canvas.clientWidth, h = canvas.clientHeight;
        if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0.063, 0.075, 0.094, 1);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const eye = [
          cx + panX + Math.sin(yaw) * Math.cos(pitch) * distance,
          cy + panY + Math.sin(pitch) * distance,
          cz + Math.cos(yaw) * Math.cos(pitch) * distance
        ];
        const mvp = mulMat4(perspective(0.75, Math.max(0.2, w / Math.max(1, h)), 0.02, 50), lookAt(eye, [cx + panX, cy + panY, cz]));
        gl.uniformMatrix4fv(uMvp, false, mvp);
        for (const b of buffers) {
          gl.uniform3fv(uColor, b.color);
          gl.uniform1f(uMetal, b.metal);
          gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, b.norm); gl.enableVertexAttribArray(aNorm); gl.vertexAttribPointer(aNorm, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
          gl.drawElements(gl.TRIANGLES, b.count, b.idxType, 0);
        }
        if (autoRotate) { yaw += 0.008; requestAnimationFrame(draw); }
      }

      canvas.addEventListener('pointerdown', e => { dragging = true; panning = e.button === 2 || e.shiftKey; lastX = e.clientX; lastY = e.clientY; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', e => {
        if (!dragging) return;
        const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
        if (panning) { panX -= dx * 0.002 * distance; panY += dy * 0.002 * distance; }
        else { yaw -= dx * 0.007; pitch = Math.max(-1.4, Math.min(1.4, pitch + dy * 0.007)); }
        if (!autoRotate) draw();
      });
      canvas.addEventListener('pointerup', () => { dragging = false; });
      canvas.addEventListener('contextmenu', e => e.preventDefault());
      canvas.addEventListener('wheel', e => { e.preventDefault(); distance = Math.max(radius * 0.9, Math.min(radius * 10, distance * (1 + e.deltaY * 0.001))); if (!autoRotate) draw(); }, { passive: false });
      window.addEventListener('resize', () => { if (!autoRotate) draw(); });

      document.getElementById('btn-reframe').addEventListener('click', () => { yaw = 0.65; pitch = 0.42; panX = 0; panY = 0; distance = radius * 2.8; draw(); });
      document.getElementById('btn-rotate').addEventListener('click', (e) => { autoRotate = !autoRotate; e.currentTarget.classList.toggle('active', autoRotate); if (autoRotate) draw(); });
      document.getElementById('btn-top').addEventListener('click', () => { yaw = 0; pitch = 1.38; draw(); });
      document.getElementById('btn-front').addEventListener('click', () => { yaw = 0; pitch = 0.12; draw(); });
      document.getElementById('btn-side').addEventListener('click', () => { yaw = Math.PI * 0.5; pitch = 0.12; draw(); });
      draw();
    }
  </script>
</body>
</html>`;
}
