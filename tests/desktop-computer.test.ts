import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateDesktopComputerAsset } from '../src/generators/electronics/desktop-computer/generate';
import { DESKTOP_COMPUTER_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
  DESKTOP_COMPUTER_PRESETS,
  type DesktopCaseFormat,
  type DesktopComputerParameters,
  type DesktopCoolingSystem,
  type DesktopFrontStyle,
  createDefaultDesktopComputerRecipe,
  validateDesktopComputerSemantics,
} from '../src/model/families/electronics/desktop-computer';

function assertHealthyDesktop(
  params: Partial<DesktopComputerParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateDesktopComputerAsset> {
  const base = createDefaultDesktopComputerRecipe(options.lod ?? 0, options.seed ?? 'desktop-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = DESKTOP_COMPUTER_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid desktop recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateDesktopComputerAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for desktop-computer: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected desktop-computer Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'desktop-chassis'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'top-case'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.desktop-computer', () => {
  it('supports all 5 case formats, 3 front styles, both cooling systems, optical bay, and tempered-glass showcase', () => {
    const formats: readonly DesktopCaseFormat[] = [
      'mid-tower',
      'mini-itx',
      'retro-horizontal',
      'panoramic-cube',
      'workstation-pro',
    ];
    const fronts: readonly DesktopFrontStyle[] = ['mesh', 'slatted', 'solid-vented'];
    const coolers: readonly DesktopCoolingSystem[] = ['air-tower', 'liquid-aio'];

    for (const caseFormat of formats) {
      const dims =
        caseFormat === 'retro-horizontal'
          ? { widthMeters: 0.44, heightMeters: 0.16, depthMeters: 0.42, hasGlassPanel: false, fanCount: 0 }
          : caseFormat === 'mini-itx'
            ? { widthMeters: 0.2, heightMeters: 0.31, depthMeters: 0.35, hasGlassPanel: true, fanCount: 2 }
            : caseFormat === 'panoramic-cube'
              ? { widthMeters: 0.29, heightMeters: 0.44, depthMeters: 0.44, hasGlassPanel: true, fanCount: 3 }
              : caseFormat === 'workstation-pro'
                ? { widthMeters: 0.22, heightMeters: 0.5, depthMeters: 0.46, hasGlassPanel: false, fanCount: 3 }
                : { widthMeters: 0.22, heightMeters: 0.47, depthMeters: 0.45, hasGlassPanel: true, fanCount: 3 };

      for (const frontStyle of fronts) {
        const coolingSystem: DesktopCoolingSystem =
          caseFormat === 'retro-horizontal'
            ? 'air-tower'
            : (coolers[fronts.indexOf(frontStyle) % coolers.length] ?? 'air-tower');
        const asset = assertHealthyDesktop({
          caseFormat,
          frontStyle,
          coolingSystem,
          ...dims,
          hasOpticalBay: caseFormat !== 'mini-itx' && caseFormat !== 'panoramic-cube',
        });
        if (dims.hasGlassPanel) {
          assert.ok(asset.parts.some((p) => p.partId === 'desktop-glass-panel'));
        }
      }
    }

    for (const caseFormat of ['mid-tower', 'panoramic-cube'] as const) {
      const horizontal = assertHealthyDesktop({
        caseFormat,
        widthMeters: caseFormat === 'panoramic-cube' ? 0.29 : 0.22,
        heightMeters: 0.46,
        depthMeters: 0.45,
        hasGlassPanel: true,
        hasVerticalGpu: false,
      });
      const vertical = assertHealthyDesktop({
        caseFormat,
        widthMeters: caseFormat === 'panoramic-cube' ? 0.29 : 0.22,
        heightMeters: 0.46,
        depthMeters: 0.45,
        hasGlassPanel: true,
        hasVerticalGpu: true,
      });
      assert.ok(vertical.metrics.triangleCount <= 12000);
      assert.ok(
        vertical.metrics.triangleCount !== horizontal.metrics.triangleCount,
        `Vertical GPU riser on ${caseFormat} must alter internal hardware geometry`,
      );
    }
  });

  it('validates and generates all 10 official desktop presets within medium LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(DESKTOP_COMPUTER_PRESETS.length, 10);
    assert.equal(DESKTOP_COMPUTER_PRESETS[0]?.id, 'base-neutral');

    for (const preset of DESKTOP_COMPUTER_PRESETS) {
      const asset = assertHealthyDesktop(preset.parameters, {
        style: preset.artisticStyle,
        ...(preset.designStyle ? { designStyle: preset.designStyle } : {}),
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 12000,
        `Preset ${preset.id} exceeds medium LOD0 budget (<= 12000): ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);

      if (preset.parameters.hasGlassPanel) {
        const view = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
        const jsonLen = view.getUint32(12, true);
        const gltfJson = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jsonLen))) as {
          materials?: { alphaMode?: string }[];
        };
        assert.ok(
          (gltfJson.materials ?? []).some((m) => m.alphaMode === 'BLEND'),
          `Expected BLEND material in GLB for glass case preset ${preset.id}`,
        );
      }
    }

    const neutral = DESKTOP_COMPUTER_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid desktop configs with didactic Portuguese hints and relatedPaths', () => {
    const retroGlass = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'retro-horizontal',
      widthMeters: 0.44,
      heightMeters: 0.16,
      hasGlassPanel: true,
    });
    const d1 = retroGlass.find((d) => d.code === 'DESKTOP_RETRO_NO_GLASS');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.caseFormat'));

    const retroAio = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'retro-horizontal',
      widthMeters: 0.44,
      heightMeters: 0.16,
      hasGlassPanel: false,
      coolingSystem: 'liquid-aio',
    });
    assert.ok(retroAio.some((d) => d.code === 'DESKTOP_RETRO_NO_LIQUID_AIO'));

    const tallRetro = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'retro-horizontal',
      hasGlassPanel: false,
      heightMeters: 0.42,
    });
    assert.ok(tallRetro.some((d) => d.code === 'DESKTOP_RETRO_TOO_TALL'));

    const shortTower = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'mid-tower',
      heightMeters: 0.24,
    });
    assert.ok(shortTower.some((d) => d.code === 'DESKTOP_TOWER_PROPORTIONS'));

    const giantItx = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'mini-itx',
      heightMeters: 0.48,
      fanCount: 3,
    });
    assert.ok(giantItx.some((d) => d.code === 'DESKTOP_MINI_ITX_OVERSIZED'));

    const badPanoramic = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'panoramic-cube',
      widthMeters: 0.19,
      hasGlassPanel: false,
    });
    assert.ok(badPanoramic.some((d) => d.code === 'DESKTOP_PANORAMIC_CONSTRAINTS'));

    const badWorkstation = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'workstation-pro',
      heightMeters: 0.28,
      widthMeters: 0.36,
    });
    assert.ok(badWorkstation.some((d) => d.code === 'DESKTOP_WORKSTATION_PROPORTIONS'));

    const narrowVerticalGpu = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'mini-itx',
      widthMeters: 0.19,
      heightMeters: 0.32,
      depthMeters: 0.35,
      hasGlassPanel: true,
      hasVerticalGpu: true,
    });
    assert.ok(narrowVerticalGpu.some((d) => d.code === 'DESKTOP_VERTICAL_GPU_INCOMPATIBLE'));

    const retroVerticalGpu = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'retro-horizontal',
      widthMeters: 0.44,
      heightMeters: 0.16,
      hasGlassPanel: false,
      hasVerticalGpu: true,
    });
    assert.ok(retroVerticalGpu.some((d) => d.code === 'DESKTOP_VERTICAL_GPU_INCOMPATIBLE'));

    const solidSideVerticalGpu = validateDesktopComputerSemantics({
      ...DESKTOP_COMPUTER_DEFAULT_PARAMETERS,
      caseFormat: 'mid-tower',
      widthMeters: 0.23,
      hasGlassPanel: false,
      hasVerticalGpu: true,
    });
    assert.ok(solidSideVerticalGpu.some((d) => d.code === 'DESKTOP_VERTICAL_GPU_INCOMPATIBLE'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within medium budgets', () => {
    const styles: readonly ArtisticStyleId[] = ['realistic-pbr', 'stylized-hq', 'cartoon-cozy', 'retro-ps1'];
    for (const style of styles) {
      const params: Partial<DesktopComputerParameters> = {
        caseFormat: 'mid-tower',
        frontStyle: 'slatted',
        hasGlassPanel: true,
        fanCount: 3,
      };
      const lod0 = assertHealthyDesktop(params, { style, lod: 0 });
      const lod1 = assertHealthyDesktop(params, { style, lod: 1 });
      const lod2 = assertHealthyDesktop(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount >= lod1.metrics.triangleCount, `${style}: LOD0 >= LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 12000, `${style}: LOD0 (${lod0.metrics.triangleCount}) <= 12000`);
      assert.ok(lod1.metrics.triangleCount <= 5000, `${style}: LOD1 (${lod1.metrics.triangleCount}) <= 5000`);
      assert.ok(lod2.metrics.triangleCount <= 1500, `${style}: LOD2 (${lod2.metrics.triangleCount}) <= 1500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultDesktopComputerRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = DESKTOP_COMPUTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = DESKTOP_COMPUTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateDesktopComputerAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateDesktopComputerAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['caseFormat', 'frontStyle'],
      parameters: {
        ...baseRecipe.parameters,
        caseFormat: 'mini-itx' as const,
        frontStyle: 'slatted' as const,
        widthMeters: 0.2,
        heightMeters: 0.3,
        depthMeters: 0.34,
        fanCount: 2,
      },
    };
    const lockedOut = DESKTOP_COMPUTER_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-desktop');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.caseFormat, 'mini-itx');
    assert.equal(lockedOut.parameters.frontStyle, 'slatted');

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-desktop-${i}`;
      const outcome = DESKTOP_COMPUTER_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateDesktopComputerAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
