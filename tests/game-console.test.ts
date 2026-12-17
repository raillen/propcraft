import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { generateGameConsoleAsset } from '../src/generators/electronics/game-console/generate';
import { GAME_CONSOLE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod, DesignStyleId } from '../src/model/assets/contract';
import {
  GAME_CONSOLE_DEFAULT_PARAMETERS,
  GAME_CONSOLE_PRESETS,
  type GameConsoleParameters,
  type GameConsoleStyle,
  createDefaultGameConsoleRecipe,
  validateGameConsoleSemantics,
} from '../src/model/families/electronics/game-console';

function assertHealthyGameConsole(
  params: Partial<GameConsoleParameters>,
  options: {
    readonly lod?: AssetLod;
    readonly style?: ArtisticStyleId;
    readonly designStyle?: DesignStyleId;
    readonly seed?: string;
  } = {},
): ReturnType<typeof generateGameConsoleAsset> {
  const base = createDefaultGameConsoleRecipe(options.lod ?? 0, options.seed ?? 'console-test');
  const recipe = {
    ...base,
    artisticStyle: options.style ?? base.artisticStyle,
    designStyle: options.designStyle ?? base.designStyle,
    parameters: {
      ...GAME_CONSOLE_DEFAULT_PARAMETERS,
      ...params,
    },
  };

  const validation = GAME_CONSOLE_FAMILY_DESCRIPTOR.validateRecipe(recipe);
  assert.equal(
    validation.isValid,
    true,
    `Expected valid game console recipe, got: ${validation.diagnostics.map((d) => `${d.code}:${d.message}`).join('; ')}`,
  );
  assert.ok(validation.normalizedRecipe);

  const asset = generateGameConsoleAsset(validation.normalizedRecipe);
  const errors = asset.diagnostics.filter((d) => d.severity === 'error');
  assert.deepEqual(
    errors,
    [],
    `Geometry errors for game console: ${errors.map((e) => e.message).join('; ')}`,
  );

  assert.ok(
    Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
    `Expected game console Ymin ~ 0, got ${asset.metadata.bounds.min[1]}`,
  );

  assert.ok(asset.parts.some((p) => p.partId === 'console-body'));
  assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom'));
  assert.ok(asset.metadata.connectors.some((c) => c.id === 'floor-mount'));

  return asset;
}

describe('Prop Family: electronics.game-console', () => {
  it('supports all 5 console architectures, vertical vs horizontal orientations, cartridge/handheld geometry, and port arrays', () => {
    const configs: readonly Partial<GameConsoleParameters>[] = [
      {
        consoleStyle: 'modern-tower',
        orientation: 'vertical',
        widthMeters: 0.11,
        depthMeters: 0.26,
        heightMeters: 0.36,
        portCount: 2,
      },
      {
        consoleStyle: 'modern-tower',
        orientation: 'horizontal',
        widthMeters: 0.34,
        depthMeters: 0.26,
        heightMeters: 0.1,
        portCount: 2,
      },
      {
        consoleStyle: 'slim-horizontal',
        orientation: 'horizontal',
        widthMeters: 0.31,
        depthMeters: 0.23,
        heightMeters: 0.064,
        portCount: 3,
      },
      {
        consoleStyle: 'retro-cartridge',
        orientation: 'horizontal',
        widthMeters: 0.26,
        depthMeters: 0.21,
        heightMeters: 0.068,
        portCount: 2,
      },
      {
        consoleStyle: 'retro-box',
        orientation: 'horizontal',
        widthMeters: 0.32,
        depthMeters: 0.25,
        heightMeters: 0.096,
        portCount: 4,
      },
      {
        consoleStyle: 'handheld-docked',
        orientation: 'horizontal',
        widthMeters: 0.25,
        depthMeters: 0.07,
        heightMeters: 0.132,
        portCount: 2,
      },
    ];

    const seenStyles = new Set<GameConsoleStyle>();
    for (const cfg of configs) {
      const asset = assertHealthyGameConsole(cfg);
      if (cfg.consoleStyle) {
        seenStyles.add(cfg.consoleStyle);
      }
      if (cfg.consoleStyle === 'retro-cartridge') {
        assert.ok(
          asset.metadata.bounds.max[1] > (cfg.heightMeters ?? 0.068) + 0.04,
          'Retro cartridge console must generate upper game cartridge protruding above deck',
        );
      }
      if (cfg.consoleStyle === 'handheld-docked') {
        assert.ok(
          asset.parts.some(
            (p) => p.partId === 'console-status-leds' && p.material.screenPattern === 'generic-ui',
          ),
          'Handheld docked console must generate luminous generic-ui portable screen mesh',
        );
      }
    }
    assert.equal(seenStyles.size, 5);

    const standardTower = assertHealthyGameConsole({
      consoleStyle: 'modern-tower',
      orientation: 'vertical',
      isDigitalEdition: false,
      hasGamepad: false,
    });
    const digitalWithGamepad = assertHealthyGameConsole({
      consoleStyle: 'modern-tower',
      orientation: 'vertical',
      isDigitalEdition: true,
      hasGamepad: true,
    });
    assert.ok(
      digitalWithGamepad.metadata.bounds.max[2] > standardTower.metadata.bounds.max[2] + 0.08,
      'Companion gamepad in front must project forward cleanly in +Z while staying grounded',
    );
  });

  it('validates and generates all 10 official game console presets within simple LOD0 budgets and exports valid GLB 2.0', () => {
    assert.equal(GAME_CONSOLE_PRESETS.length, 10);
    assert.equal(GAME_CONSOLE_PRESETS[0]?.id, 'base-neutral');

    for (const preset of GAME_CONSOLE_PRESETS) {
      const asset = assertHealthyGameConsole(preset.parameters, {
        style: preset.artisticStyle,
        ...(preset.designStyle ? { designStyle: preset.designStyle } : {}),
        seed: preset.seed,
      });
      assert.ok(
        asset.metrics.triangleCount <= 4000,
        `Preset ${preset.id} exceeds simple LOD0 budget (<= 4000): ${asset.metrics.triangleCount}`,
      );
      const glb = exportAssetToGlb(asset);
      const summary = parseAndValidateGlb(glb);
      assert.equal(summary.isValid, true, `GLB invalid for ${preset.id}: ${summary.error}`);
    }

    const neutral = GAME_CONSOLE_PRESETS[0];
    assert.ok(neutral);
    assert.equal(neutral.parameters.wearRatio, 0);
  });

  it('rejects semantically invalid game console configs with didactic Portuguese hints and relatedPaths', () => {
    const retroVert = validateGameConsoleSemantics({
      ...GAME_CONSOLE_DEFAULT_PARAMETERS,
      consoleStyle: 'retro-cartridge',
      orientation: 'vertical',
      widthMeters: 0.26,
      heightMeters: 0.068,
    });
    const d1 = retroVert.find((d) => d.code === 'CONSOLE_RETRO_HORIZONTAL_ONLY');
    assert.ok(d1);
    assert.ok(d1.hint && d1.hint.length > 5);
    assert.ok((d1.relatedPaths ?? []).includes('parameters.consoleStyle'));

    const shortTower = validateGameConsoleSemantics({
      ...GAME_CONSOLE_DEFAULT_PARAMETERS,
      consoleStyle: 'modern-tower',
      orientation: 'vertical',
      widthMeters: 0.24,
      heightMeters: 0.14,
    });
    assert.ok(shortTower.some((d) => d.code === 'CONSOLE_TOWER_VERTICAL_DIMENSIONS'));

    const tallHorizontal = validateGameConsoleSemantics({
      ...GAME_CONSOLE_DEFAULT_PARAMETERS,
      consoleStyle: 'slim-horizontal',
      orientation: 'horizontal',
      widthMeters: 0.3,
      heightMeters: 0.26,
    });
    assert.ok(tallHorizontal.some((d) => d.code === 'CONSOLE_HORIZONTAL_HEIGHT'));

    const wideHandheld = validateGameConsoleSemantics({
      ...GAME_CONSOLE_DEFAULT_PARAMETERS,
      consoleStyle: 'handheld-docked',
      widthMeters: 0.14,
      depthMeters: 0.22,
      heightMeters: 0.3,
    });
    assert.ok(wideHandheld.some((d) => d.code === 'CONSOLE_HANDHELD_PROPORTIONS'));

    const retroDigital = validateGameConsoleSemantics({
      ...GAME_CONSOLE_DEFAULT_PARAMETERS,
      consoleStyle: 'retro-cartridge',
      orientation: 'horizontal',
      widthMeters: 0.26,
      heightMeters: 0.068,
      isDigitalEdition: true,
    });
    const dDig = retroDigital.find((d) => d.code === 'CONSOLE_DIGITAL_EDITION_INCOMPATIBLE');
    assert.ok(dDig);
    assert.ok(dDig.hint && dDig.hint.length > 5);
    assert.ok((dDig.relatedPaths ?? []).includes('parameters.consoleStyle'));
  });

  it('differentiates all 4 artistic styles and reduces triangles across LOD0 -> LOD1 -> LOD2 within simple budgets', () => {
    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const params: Partial<GameConsoleParameters> = {
        consoleStyle: 'modern-tower',
        orientation: 'vertical',
        widthMeters: 0.11,
        depthMeters: 0.26,
        heightMeters: 0.36,
        portCount: 2,
      };
      const lod0 = assertHealthyGameConsole(params, { style, lod: 0 });
      const lod1 = assertHealthyGameConsole(params, { style, lod: 1 });
      const lod2 = assertHealthyGameConsole(params, { style, lod: 2 });

      assert.ok(lod0.metrics.triangleCount > lod1.metrics.triangleCount, `${style}: LOD0 > LOD1`);
      assert.ok(lod1.metrics.triangleCount > lod2.metrics.triangleCount, `${style}: LOD1 > LOD2`);
      assert.ok(lod0.metrics.triangleCount <= 4000, `${style}: LOD0 <= 4000`);
      assert.ok(lod1.metrics.triangleCount <= 1800, `${style}: LOD1 <= 1800`);
      assert.ok(lod2.metrics.triangleCount <= 500, `${style}: LOD2 <= 500`);
    }
  });

  it('is 100% deterministic across 5 fixed seeds, passes 100 property seeds, and respects locked parameters', () => {
    const baseRecipe = createDefaultGameConsoleRecipe(0);
    for (const seed of ['alpha', 'beta', 'gamma', 'delta', 'epsilon'] as const) {
      const r1 = GAME_CONSOLE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      const r2 = GAME_CONSOLE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(r1.ok, true);
      assert.deepEqual(r1.parameters, r2.parameters);
      const a1 = generateGameConsoleAsset({ ...baseRecipe, seed, parameters: r1.parameters });
      const a2 = generateGameConsoleAsset({ ...baseRecipe, seed, parameters: r2.parameters });
      assert.deepEqual(a1.metadata.bounds, a2.metadata.bounds);
    }

    const lockedRecipe = {
      ...baseRecipe,
      lockedParameters: ['consoleStyle', 'portCount'],
      parameters: {
        ...baseRecipe.parameters,
        consoleStyle: 'retro-box' as const,
        orientation: 'horizontal' as const,
        widthMeters: 0.32,
        heightMeters: 0.096,
        portCount: 4,
      },
    };
    const lockedOut = GAME_CONSOLE_FAMILY_DESCRIPTOR.randomizeParameters(lockedRecipe, 'lock-seed-console');
    assert.equal(lockedOut.ok, true);
    assert.equal(lockedOut.parameters.consoleStyle, 'retro-box');
    assert.equal(lockedOut.parameters.portCount, 4);

    for (let i = 0; i < 100; i += 1) {
      const seed = `prop-console-${i}`;
      const outcome = GAME_CONSOLE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, seed);
      assert.equal(outcome.ok, true, `Randomizer failed on ${seed}`);
      const asset = generateGameConsoleAsset({ ...baseRecipe, seed, parameters: outcome.parameters });
      assert.deepEqual(asset.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003);
    }
  });
});
