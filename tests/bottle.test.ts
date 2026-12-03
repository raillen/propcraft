import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { exportAssetToObj } from '../src/export/asset-obj';
import { generateBottleAsset } from '../src/generators/containers/bottle/generate';
import { BOTTLE_FAMILY_DESCRIPTOR } from '../src/generators/registry';
import type { ArtisticStyleId, AssetLod } from '../src/model/assets/contract';
import {
  BOTTLE_DEFAULT_PARAMETERS,
  BOTTLE_GENERATOR_ID,
  BOTTLE_PRESETS,
  createDefaultBottleRecipe,
  mergeBottleParameters,
  validateBottleSemantics,
  type BottleCapStyle,
  type BottleMaterialKind,
  type BottleProfile,
} from '../src/model/families/containers/bottle';

describe('Bottle Prop Family (containers.bottle — L3 Spec)', () => {
  it('places base-neutral at index 0 and validates all 11 official presets with zero errors', () => {
    assert.equal(BOTTLE_PRESETS.length, 12);
    assert.equal(BOTTLE_PRESETS[0]?.id, 'base-neutral');
    assert.equal(BOTTLE_PRESETS[0]?.parameters.capStyle, 'none');
    assert.equal(BOTTLE_PRESETS[0]?.parameters.hasLabel, false);
    assert.equal(BOTTLE_PRESETS[0]?.parameters.fillRatio, 0);

    const agent = createStudioAgent();
    for (const preset of BOTTLE_PRESETS) {
      const res = agent.registry.dispatch('preset.apply', {
        familyId: BOTTLE_GENERATOR_ID,
        presetId: preset.id,
      });
      assert.equal(res.ok, true, `Preset "${preset.id}" failed to apply`);
      const asset = agent.getSnapshot().lastValidResult;
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Preset "${preset.id}" emitted errors`);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) < 0.002, `Preset "${preset.id}" must rest on Y=0`);
      assert.ok(
        asset.metrics.triangleCount <= 4000,
        `Preset "${preset.id}" exceeded simple LOD0 budget (${asset.metrics.triangleCount} tris)`,
      );
    }
  });

  it('enforces L3 semantic constraints for neck radius, wall thickness, and height ratio', () => {
    const wideNeck = validateBottleSemantics({
      ...BOTTLE_DEFAULT_PARAMETERS,
      bodyRadiusMeters: 0.04,
      neckRadiusMeters: 0.032, // >= 0.04 * 0.75 (0.03)
    });
    assert.ok(
      wideNeck.some((d) => d.severity === 'error' && d.code === 'BOTTLE_NECK_TOO_WIDE'),
      'Must reject neckRadiusMeters >= bodyRadiusMeters * 0.75',
    );

    const thickWall = validateBottleSemantics({
      ...BOTTLE_DEFAULT_PARAMETERS,
      neckRadiusMeters: 0.012,
      wallThicknessMeters: 0.0065, // >= 0.012 / 2 (0.006)
    });
    assert.ok(
      thickWall.some((d) => d.severity === 'error' && d.code === 'BOTTLE_WALL_TOO_THICK'),
      'Must reject wallThicknessMeters >= neckRadiusMeters / 2',
    );

    const tooWide = validateBottleSemantics({
      ...BOTTLE_DEFAULT_PARAMETERS,
      heightMeters: 0.12,
      bodyRadiusMeters: 0.08,
    });
    assert.ok(
      tooWide.some((d) => d.severity === 'error' && d.code === 'BOTTLE_TOO_WIDE_FOR_HEIGHT'),
      'Must reject oversized body radius relative to height',
    );
  });

  it('generates extreme valid sizes (0.08 m miniature and 0.55 m large bottle) accurately seated at Y=0', () => {
    const miniRecipe = {
      ...createDefaultBottleRecipe(0, 'bottle-mini'),
      parameters: {
        ...BOTTLE_DEFAULT_PARAMETERS,
        heightMeters: 0.08,
        bodyRadiusMeters: 0.018,
        neckRadiusMeters: 0.006,
        wallThicknessMeters: 0.0015,
        capStyle: 'cork' as const,
        fillRatio: 0.85,
      },
    };
    const mini = generateBottleAsset(miniRecipe);
    assert.equal(mini.diagnostics.filter((d) => d.severity === 'error').length, 0);
    assert.ok(Math.abs(mini.metadata.bounds.min[1]) < 0.001);
    assert.ok(Math.abs(mini.metadata.bounds.max[1] - 0.08) < 0.003);

    const tallRecipe = {
      ...createDefaultBottleRecipe(0, 'bottle-tall'),
      parameters: {
        ...BOTTLE_DEFAULT_PARAMETERS,
        heightMeters: 0.55,
        bodyRadiusMeters: 0.095,
        neckRadiusMeters: 0.024,
        wallThicknessMeters: 0.004,
        profile: 'wine' as const,
        capStyle: 'screw' as const,
        fillRatio: 0.9,
      },
    };
    const tall = generateBottleAsset(tallRecipe);
    assert.equal(tall.diagnostics.filter((d) => d.severity === 'error').length, 0);
    assert.ok(Math.abs(tall.metadata.bounds.min[1]) < 0.001);
    assert.ok(Math.abs(tall.metadata.bounds.max[1] - 0.55) < 0.004);
  });

  it('builds real hollow inner walls, all 5 profiles, all 3 materials, all 5 caps, and exact connectors', () => {
    const profiles: readonly BottleProfile[] = ['cylindrical', 'rounded', 'flask', 'wine', 'jug'];
    const materials: readonly BottleMaterialKind[] = ['glass', 'plastic', 'ceramic'];
    const caps: readonly BottleCapStyle[] = ['none', 'screw', 'cork', 'crown', 'stopper'];

    for (const profile of profiles) {
      const asset = generateBottleAsset({
        ...createDefaultBottleRecipe(0, `prof-${profile}`),
        parameters: {
          ...BOTTLE_DEFAULT_PARAMETERS,
          profile,
          capStyle: 'none',
          fillRatio: 0.5,
          hasLabel: true,
        },
      });
      const bodyPart = asset.parts.find((part) => part.partId === 'body');
      assert.ok(bodyPart, `Missing body part for profile ${profile}`);

      // Verify both outward and inward normals exist in body (proving real hollow cavity wall)
      let hasOutwardRadial = false;
      let hasInwardRadial = false;
      const { positions, normals } = bodyPart.mesh;
      for (let i = 0; i < positions.length; i += 3) {
        const px = positions[i] ?? 0;
        const pz = positions[i + 2] ?? 0;
        const nx = normals[i] ?? 0;
        const nz = normals[i + 2] ?? 0;
        assert.ok(Number.isFinite(px) && Number.isFinite(pz), 'Finite vertex positions required');
        const dot = px * nx + pz * nz;
        if (dot > 0.002) hasOutwardRadial = true;
        if (dot < -0.002) hasInwardRadial = true;
      }
      assert.equal(hasOutwardRadial, true, `${profile} missing outward shell normals`);
      assert.equal(hasInwardRadial, true, `${profile} missing hollow inner cavity normals`);

      // Uncapped bottles expose both mouth and cap sockets + bottom support surface
      assert.ok(asset.metadata.connectors.some((c) => c.id === 'mouth'));
      assert.ok(asset.metadata.connectors.some((c) => c.id === 'cap'));
      assert.ok(asset.metadata.supportSurfaces.some((s) => s.id === 'bottom' && s.elevationMeters === 0));
    }

    for (const material of materials) {
      const asset = generateBottleAsset({
        ...createDefaultBottleRecipe(0, `mat-${material}`),
        parameters: { ...BOTTLE_DEFAULT_PARAMETERS, material, capStyle: 'none', fillRatio: 0.4 },
      });
      const bodyPart = asset.parts.find((part) => part.partId === 'body');
      assert.equal(bodyPart?.materialSlot, material);
    }

    for (const capStyle of caps) {
      const asset = generateBottleAsset({
        ...createDefaultBottleRecipe(0, `cap-${capStyle}`),
        parameters: { ...BOTTLE_DEFAULT_PARAMETERS, capStyle },
      });
      const capPart = asset.parts.find((part) => part.partId === 'cap');
      const hasCapSocket = asset.metadata.connectors.some((c) => c.id === 'cap');
      if (capStyle === 'none') {
        assert.equal(capPart, undefined);
        assert.equal(hasCapSocket, true);
      } else {
        assert.ok(capPart, `Expected cap part for capStyle="${capStyle}"`);
        assert.equal(hasCapSocket, false, `Capped bottle (${capStyle}) should not expose open cap socket`);
      }
    }
  });

  it('handles fillRatio 0%, 90%, and omits hidden liquid on opaque capped vessels while preserving recipe parameter', () => {
    const empty = generateBottleAsset({
      ...createDefaultBottleRecipe(0, 'fill-0'),
      parameters: { ...BOTTLE_DEFAULT_PARAMETERS, material: 'glass', fillRatio: 0 },
    });
    assert.equal(empty.parts.some((p) => p.partId === 'fill'), false);

    const fullGlass = generateBottleAsset({
      ...createDefaultBottleRecipe(0, 'fill-90'),
      parameters: { ...BOTTLE_DEFAULT_PARAMETERS, material: 'glass', fillRatio: 0.9, capStyle: 'screw' },
    });
    const fillPart = fullGlass.parts.find((p) => p.partId === 'fill');
    assert.ok(fillPart, 'Glass bottle at 90% fill must include fill part');
    assert.equal(fillPart.materialSlot, 'liquid');
    assert.ok(
      fillPart.bounds.max[0] < BOTTLE_DEFAULT_PARAMETERS.bodyRadiusMeters - BOTTLE_DEFAULT_PARAMETERS.wallThicknessMeters + 0.0002,
      'Liquid radius must stay strictly inside inner cavity wall',
    );

    const opaqueCapped = generateBottleAsset({
      ...createDefaultBottleRecipe(0, 'fill-opaque-capped'),
      parameters: { ...BOTTLE_DEFAULT_PARAMETERS, material: 'ceramic', capStyle: 'cork', fillRatio: 0.75 },
    });
    assert.equal(opaqueCapped.parts.some((p) => p.partId === 'fill'), false, 'Hidden fill should be omitted on opaque capped bottle');
    assert.equal(opaqueCapped.recipe.parameters.fillRatio, 0.75, 'fillRatio must remain preserved in recipe');
    assert.ok(
      opaqueCapped.diagnostics.some((d) => d.code === 'BOTTLE_FILL_HIDDEN_BY_OPAQUE_CAP'),
      'Expected info diagnostic when fill is hidden by opaque cap',
    );
  });

  it('exports translucent glass with GLB alphaMode BLEND and OBJ/MTL dissolve fallback', () => {
    const potionPreset = BOTTLE_PRESETS.find((p) => p.id === 'health-potion-flask');
    assert.ok(potionPreset);
    const asset = generateBottleAsset({
      ...createDefaultBottleRecipe(0, potionPreset.seed),
      artisticStyle: potionPreset.artisticStyle,
      designStyle: potionPreset.designStyle,
      parameters: mergeBottleParameters(potionPreset.parameters),
    });

    // GLB validation + BLEND alphaMode inspection
    const glb = exportAssetToGlb(asset);
    const summary = parseAndValidateGlb(glb);
    assert.equal(summary.isValid, true, summary.error);
    assert.equal(summary.generatorId, BOTTLE_GENERATOR_ID);
    const view = new DataView(glb.buffer, glb.byteOffset, glb.byteLength);
    const jsonLen = view.getUint32(12, true);
    const gltfJson = JSON.parse(new TextDecoder().decode(glb.subarray(20, 20 + jsonLen))) as {
      materials?: { alphaMode?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
    };
    const hasBlendGlass = (gltfJson.materials ?? []).some(
      (m) => m.alphaMode === 'BLEND' && (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) < 0.9,
    );
    assert.equal(hasBlendGlass, true, 'GLB export must mark translucent glass material with alphaMode BLEND');

    // OBJ/MTL fallback check
    const objBundle = exportAssetToObj(asset, 'potion');
    assert.ok(objBundle.mtl.includes('d 0.'), 'MTL must emit dissolve opacity < 1 for translucent glass');
    assert.ok(objBundle.mtl.includes('Ni 1.520000'), 'MTL must emit glass IOR fallback');
    assert.ok(
      objBundle.documentedLosses.some((line) => /glass|dissolve/i.test(line)),
      'OBJ export must document translucent glass fallback loss',
    );
  });

  it('maintains determinism across 5 fixed seeds, reduces triangles across LOD0-LOD2, and passes 100 randomized seeds', () => {
    const fixedSeeds = ['bot-a', 'bot-b', 'bot-c', 'bot-d', 'bot-e'];
    for (const seed of fixedSeeds) {
      const a = generateBottleAsset(createDefaultBottleRecipe(0, seed));
      const b = generateBottleAsset(createDefaultBottleRecipe(0, seed));
      assert.equal(a.metrics.triangleCount, b.metrics.triangleCount);
      assert.deepEqual(a.metadata.bounds, b.metadata.bounds);
    }

    const styles: readonly ArtisticStyleId[] = [
      'realistic-pbr',
      'stylized-hq',
      'cartoon-cozy',
      'retro-ps1',
    ];
    for (const style of styles) {
      const counts: number[] = [];
      for (const lod of [0, 1, 2] as readonly AssetLod[]) {
        const res = generateBottleAsset({
          ...createDefaultBottleRecipe(lod, `lod-${style}`),
          artisticStyle: style,
          parameters: { ...BOTTLE_DEFAULT_PARAMETERS, capStyle: 'screw', fillRatio: 0.6, hasLabel: true },
        });
        counts.push(res.metrics.triangleCount);
      }
      assert.ok((counts[0] ?? 0) > (counts[1] ?? 0), `Expected LOD0 > LOD1 for ${style}`);
      assert.ok((counts[1] ?? 0) > (counts[2] ?? 0), `Expected LOD1 > LOD2 for ${style}`);
    }

    const baseRecipe = createDefaultBottleRecipe(0, 'prop-test');
    for (let i = 0; i < 100; i += 1) {
      const randOutcome = BOTTLE_FAMILY_DESCRIPTOR.randomizeParameters(baseRecipe, `rand-bottle-${i}`);
      const asset = generateBottleAsset({
        ...baseRecipe,
        seed: `rand-bottle-${i}`,
        parameters: randOutcome.parameters,
      });
      const errors = asset.diagnostics.filter((d) => d.severity === 'error');
      assert.deepEqual(errors, [], `Randomized seed rand-bottle-${i} produced semantic errors`);
      assert.ok(asset.metrics.triangleCount > 0 && asset.metrics.triangleCount <= 4000);
      assert.ok(Math.abs(asset.metadata.bounds.min[1]) < 0.002);
    }
  });
});
