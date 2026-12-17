import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { ARTISTIC_STYLES, MATERIAL_PRESETS } from '../src/model/assets/contract';
import { PROP_CATALOG } from '../src/model/catalog';

const SRC_ROOT = path.resolve(process.cwd(), 'src');

function collectTsFiles(dir: string): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const result: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      result.push(...collectTsFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.ts')) {
      result.push(fullPath);
    }
  }
  return result;
}

function getLayer(relPath: string): string {
  const normalized = relPath.split(path.sep).join('/');
  const firstSegment = normalized.split('/')[0] ?? '';
  if (firstSegment.endsWith('.ts')) {
    return 'root';
  }
  return firstSegment;
}

function extractImports(source: string): string[] {
  const imports: string[] = [];
  const regex = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null = regex.exec(source);
  while (match !== null) {
    const spec = match[1];
    if (spec) {
      imports.push(spec);
    }
    match = regex.exec(source);
  }
  return imports;
}

describe('Architecture & Clean Code Gates', () => {
  const allFiles = collectTsFiles(SRC_ROOT);

  it('has zero circular dependencies across src/', () => {
    const graph = new Map<string, string[]>();

    for (const file of allFiles) {
      const source = fs.readFileSync(file, 'utf8');
      const specs = extractImports(source);
      const targets: string[] = [];
      for (const spec of specs) {
        if (!spec.startsWith('.')) continue;
        const resolvedBase = path.resolve(path.dirname(file), spec);
        const candidates = [
          `${resolvedBase}.ts`,
          path.join(resolvedBase, 'index.ts'),
        ];
        const hit = candidates.find((c) => fs.existsSync(c));
        if (hit) {
          targets.push(hit);
        }
      }
      graph.set(file, targets);
    }

    const visited = new Set<string>();
    const stack = new Set<string>();
    const cycles: string[] = [];

    const dfs = (node: string, trail: string[]): void => {
      if (stack.has(node)) {
        const startIdx = trail.indexOf(node);
        const cycle = trail.slice(startIdx).concat(node).map((p) => path.relative(SRC_ROOT, p));
        cycles.push(cycle.join(' -> '));
        return;
      }
      if (visited.has(node)) return;
      visited.add(node);
      stack.add(node);
      for (const next of graph.get(node) ?? []) {
        dfs(next, [...trail, node]);
      }
      stack.delete(node);
    };

    for (const file of allFiles) {
      dfs(file, []);
    }

    assert.deepEqual(cycles, [], `Circular imports detected:\n${cycles.join('\n')}`);
  });

  it('enforces strict layer dependency directions per docs/ARCHITECTURE.md', () => {
    const allowedTargetsByLayer: Readonly<Record<string, ReadonlySet<string>>> = {
      model: new Set(['model', 'root']),
      core: new Set(['core', 'model', 'root']),
      generators: new Set(['generators', 'core', 'model', 'root']),
      export: new Set(['export', 'core', 'model', 'root']),
      agent: new Set(['agent', 'export', 'generators', 'core', 'model', 'root']),
      rendering: new Set(['rendering', 'core', 'model', 'root']),
      ui: new Set(['ui', 'rendering', 'agent', 'core', 'model', 'root']),
      root: new Set(['root', 'ui', 'rendering', 'agent', 'export', 'generators', 'core', 'model']),
    };

    const violations: string[] = [];

    for (const file of allFiles) {
      const rel = path.relative(SRC_ROOT, file);
      const fromLayer = getLayer(rel);
      const allowed = allowedTargetsByLayer[fromLayer];
      assert.ok(allowed, `Unclassified layer "${fromLayer}" for ${rel}`);

      const source = fs.readFileSync(file, 'utf8');
      const specs = extractImports(source);

      for (const spec of specs) {
        if (spec === 'three' || spec.startsWith('three/')) {
          if (fromLayer !== 'rendering') {
            violations.push(`${rel} (layer=${fromLayer}) must not import Three.js ("${spec}")`);
          }
          continue;
        }
        if (!spec.startsWith('.')) continue;

        const resolvedBase = path.resolve(path.dirname(file), spec);
        const targetRel = path.relative(SRC_ROOT, `${resolvedBase}.ts`).split(path.sep).join('/');
        const targetLayer = getLayer(targetRel);

        // ui is explicitly permitted to import browser download helper only
        if (fromLayer === 'ui' && targetRel === 'export/download.ts') {
          continue;
        }

        if (!allowed.has(targetLayer)) {
          violations.push(`${rel} (layer=${fromLayer}) imports forbidden layer ${targetLayer} via "${spec}"`);
        }
      }
    }

    assert.deepEqual(violations, [], `Architecture boundary violations:\n${violations.join('\n')}`);
  });

  it('keeps model, core, and generators 100% headless and deterministic (no DOM, Math.random, Date.now)', () => {
    const forbiddenPatterns: readonly { readonly name: string; readonly regex: RegExp }[] = [
      { name: 'Math.random', regex: /\bMath\.random\b/ },
      { name: 'Date.now', regex: /\bDate\.now\b/ },
      { name: 'new Date', regex: /\bnew\s+Date\b/ },
      { name: 'window access', regex: /\bwindow\./ },
      { name: 'document access', regex: /\bdocument\./ },
      { name: 'localStorage', regex: /\blocalStorage\b/ },
    ];

    const violations: string[] = [];
    for (const file of allFiles) {
      const rel = path.relative(SRC_ROOT, file);
      const layer = getLayer(rel);
      if (layer !== 'model' && layer !== 'core' && layer !== 'generators') continue;

      const source = fs.readFileSync(file, 'utf8');
      for (const check of forbiddenPatterns) {
        if (check.regex.test(source)) {
          violations.push(`${rel} contains forbidden headless construct: ${check.name}`);
        }
      }
    }

    assert.deepEqual(violations, [], `Headless violations:\n${violations.join('\n')}`);
  });

  it('enforces clean code rules (no any, @ts-ignore, or non-null assertions) across src/', () => {
    const violations: string[] = [];
    for (const file of allFiles) {
      const rel = path.relative(SRC_ROOT, file);
      const source = fs.readFileSync(file, 'utf8');
      if (/@ts-ignore|@ts-nocheck/.test(source)) {
        violations.push(`${rel} contains @ts-ignore or @ts-nocheck`);
      }
      const codeOnly = source
        .replace(/\/\/.*$/gm, '')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/'(?:\\.|[^'\\])*'/g, "''")
        .replace(/"(?:\\.|[^"\\])*"/g, '""')
        .replace(/`(?:\\.|[^`\\])*`/g, '``');
      if (/:\s*any\b|\bas\s+any\b/.test(codeOnly)) {
        violations.push(`${rel} contains explicit any`);
      }
      if (/[a-zA-Z0-9_)\]]!\s*[.[;,)}]/.test(codeOnly)) {
        violations.push(`${rel} contains non-null assertion (!)`);
      }
    }
    assert.deepEqual(violations, [], `Clean code violations:\n${violations.join('\n')}`);
  });

  it('exposes strictly the 7 pure artistic styles (4 implemented, 3 planned) with zero Voxel, Faceted, or Design styles mixed in', () => {
    assert.equal(ARTISTIC_STYLES.length, 7);
    const implemented = ARTISTIC_STYLES.filter((s) => s.isImplemented).map((s) => s.id);
    const planned = ARTISTIC_STYLES.filter((s) => !s.isImplemented).map((s) => s.id);

    assert.deepEqual(implemented, [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ]);
    assert.deepEqual(planned, ['realistic-low-poly', 'hand-painted', 'toon-fantasy']);

    for (const style of ARTISTIC_STYLES) {
      const styleId: string = style.id;
      assert.ok(!/voxel|faceted/i.test(styleId), `Forbidden style id found: ${styleId}`);
      assert.ok(!/voxel|faceted/i.test(style.label), `Forbidden style label found: ${style.label}`);
      assert.ok(styleId !== 'retro-futurist' && styleId !== 'steampunk', `Design style leaked into artistic styles: ${styleId}`);
    }
  });

  it('defines all 20 shared material presets and honest catalog statuses', () => {
    assert.equal(MATERIAL_PRESETS.length, 20);
    const implementedFamilies = PROP_CATALOG.filter((f) => f.status === 'implemented').map((f) => f.id);
    assert.deepEqual(implementedFamilies, [
      'furniture.table',
      'containers.barrel',
      'furniture.chair',
      'containers.crate',
      'containers.bottle',
      'furniture.shelf',
      'furniture.cabinet',
      'street.park-bench',
      'street.street-bin',
      'street.street-light',
      'appliances.refrigerator',
      'electronics.monitor',
      'furniture.sofa',
      'lighting-decor.desk-lamp',
      'appliances.stove',
      'furniture.bed',
      'furniture.desk',
      'lighting-decor.floor-lamp',
      'furniture.stool',
      'furniture.armchair',
      'furniture.nightstand',
      'furniture.dresser',
      'furniture.ottoman',
      'furniture.counter',
      'furniture.wardrobe-rack',
      'electronics.television',
      'electronics.laptop',
      'electronics.desktop-computer',
      'electronics.radio',
      'electronics.keyboard',
      'electronics.mouse',
      'electronics.speaker',
      'electronics.smartphone',
      'electronics.tablet',
      'electronics.router',
      'electronics.game-console',
      'electronics.remote-control',
      'appliances.microwave',
      'appliances.washing-machine',
      'appliances.toaster',
      'appliances.blender',
    ]);
    const plannedFamilies = PROP_CATALOG.filter((f) => f.status === 'planned');
    assert.ok(plannedFamilies.length >= 3, 'Catalog should clearly list planned future families');
  });
});
