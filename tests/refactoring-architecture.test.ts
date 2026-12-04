import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { RECIPE_SCHEMA_VERSION } from '../src/app-version';
import { composeEffectiveSchema } from '../src/core/parameters/compose-schema';
import { sortParametersTopologically } from '../src/core/parameters/dependencies';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import {
  CHAIR_FAMILY_DESCRIPTOR,
  createGeneratorRegistry,
  TABLE_FAMILY_DESCRIPTOR,
} from '../src/generators/registry';
import type { AssetRecipe, DesignStyleId } from '../src/model/assets/contract';
import type { ParameterDefinition } from '../src/model/assets/parameter-schema';
import { migrateRecipePayloadToV2 } from '../src/model/assets/recipe-migrations';
import { PROP_CATALOG } from '../src/model/catalog';
import { ASSET_CONDITIONS } from '../src/model/conditions/contract';
import { DESIGN_STYLES } from '../src/model/design-styles/registry';
import { BARREL_GENERATOR_ID } from '../src/model/families/containers/barrel';
import { MONITOR_GENERATOR_ID } from '../src/model/families/electronics/monitor';
import { CHAIR_GENERATOR_ID, createDefaultChairRecipe } from '../src/model/families/furniture/chair';
import { TABLE_GENERATOR_ID, createDefaultTableRecipe } from '../src/model/families/furniture/table';
import { computeAssetGeometrySignature } from '../src/rendering/adapters/mesh-adapter';

const SRC_ROOT = path.resolve(process.cwd(), 'src');

describe('Refactoring Architecture Acceptance Suite (T01–T15)', () => {
  it('T01: migrates Recipe V1 payloads deterministically to V2 without retaining legacy competing style field', () => {
    const baseTableV2 = createDefaultTableRecipe(0, 'v1-mig-table');
    const v1RetroFuturist = {
      schemaVersion: 1,
      generatorId: TABLE_GENERATOR_ID,
      generatorVersion: 1,
      seed: 'v1-mig-table',
      style: 'retro-futurist',
      lod: 0,
      lockedParameters: ['widthMeters'],
      parameters: baseTableV2.parameters,
    };

    const migratedRetro = migrateRecipePayloadToV2(v1RetroFuturist);
    assert.equal(migratedRetro.ok, true);
    assert.equal(migratedRetro.migratedFromVersion, 1);
    assert.ok(migratedRetro.migratedPayload);
    assert.equal(migratedRetro.migratedPayload['schemaVersion'], RECIPE_SCHEMA_VERSION);
    assert.equal(migratedRetro.migratedPayload['designStyle'], 'atompunk');
    assert.equal(migratedRetro.migratedPayload['artisticStyle'], 'realistic-pbr');
    assert.equal('style' in migratedRetro.migratedPayload, false);

    // Steampunk V1 -> steampunk design + realistic-pbr
    const migratedSteam = migrateRecipePayloadToV2({
      ...v1RetroFuturist,
      style: 'steampunk',
    });
    assert.equal(migratedSteam.ok, true);
    assert.equal(migratedSteam.migratedPayload?.['designStyle'], 'steampunk');
    assert.equal(migratedSteam.migratedPayload?.['artisticStyle'], 'realistic-pbr');
    assert.equal('style' in (migratedSteam.migratedPayload ?? {}), false);

    // Neutral pure artistic style V1 -> neutral design + retro-ps1
    const migratedPs1 = migrateRecipePayloadToV2({
      ...v1RetroFuturist,
      style: 'retro-ps1',
    });
    assert.equal(migratedPs1.ok, true);
    assert.equal(migratedPs1.migratedPayload?.['designStyle'], 'neutral');
    assert.equal(migratedPs1.migratedPayload?.['artisticStyle'], 'retro-ps1');

    // Monitor displayType: 'retro-futurist' must be preserved independently of artisticStyle
    const agent = createStudioAgent();
    const importMonitorV1 = agent.registry.dispatch('recipe.import', {
      json: JSON.stringify({
        schemaVersion: 1,
        generatorId: MONITOR_GENERATOR_ID,
        generatorVersion: 1,
        seed: 'v1-monitor-crt',
        style: 'retro-ps1',
        lod: 0,
        lockedParameters: [],
        parameters: {
          displayType: 'retro-futurist',
          aspectRatio: '4:3',
          diagonalInches: 17,
          bodyDepthMeters: 0.34,
          bezelMeters: 0.032,
          standStyle: 'pedestal',
        },
      }),
    });
    assert.equal(importMonitorV1.ok, true, JSON.stringify(importMonitorV1.diagnostics));
    const importedSnap = agent.getSnapshot();
    assert.equal(importedSnap.recipe.schemaVersion, 2);
    assert.equal(importedSnap.recipe.designStyle, 'neutral');
    assert.equal(importedSnap.recipe.artisticStyle, 'retro-ps1');
    assert.equal(importedSnap.recipe.parameters['displayType'], 'retro-futurist');
  });

  it('T02: rejects future or invalid schemaVersion cleanly without mutating the active session', () => {
    const agent = createStudioAgent();
    const beforeSnap = agent.getSnapshot();

    for (const badVersion of [0, 3, 99, '2', null]) {
      const migrated = migrateRecipePayloadToV2({
        ...beforeSnap.recipe,
        schemaVersion: badVersion,
      });
      assert.equal(migrated.ok, false);
      assert.equal(migrated.diagnostics[0]?.code, 'RECIPE_UNSUPPORTED_SCHEMA_VERSION');
      assert.ok((migrated.diagnostics[0]?.hint?.length ?? 0) > 10);

      const imported = agent.registry.dispatch('recipe.import', {
        json: JSON.stringify({ ...beforeSnap.recipe, schemaVersion: badVersion }),
      });
      assert.equal(imported.ok, false);
    }

    assert.equal(agent.getSnapshot().revision, beforeSnap.revision);
    assert.deepEqual(agent.getSnapshot().recipe, beforeSnap.recipe);
  });

  it('T03: enforces honest 35-design catalog (3 implemented, 32 planned/unsupported) and rejects planned designs', () => {
    assert.equal(DESIGN_STYLES.length, 35);
    const implemented = DESIGN_STYLES.filter((d) => d.availability === 'implemented').map((d) => d.id);
    assert.deepEqual(implemented, ['neutral', 'atompunk', 'steampunk']);
    const unimplemented = DESIGN_STYLES.filter((d) => d.availability !== 'implemented');
    assert.equal(unimplemented.length, 32);

    const agent = createStudioAgent();
    const beforeSnap = agent.getSnapshot();

    for (const plannedId of ['cyberpunk', 'clockpunk', 'gothic', 'art-deco']) {
      const switched = agent.registry.dispatch('recipe.switchDesign', { designStyle: plannedId });
      assert.equal(switched.ok, false, `Planned design "${plannedId}" must be rejected`);
      assert.ok(switched.diagnostics.some((d) => d.severity === 'error' && (d.hint?.length ?? 0) > 5));

      const validated = agent.registry.dispatch('recipe.validate', {
        recipe: { ...beforeSnap.recipe, designStyle: plannedId },
      });
      assert.equal(validated.ok, false, `Validating planned design "${plannedId}" must fail`);
    }

    assert.equal(agent.getSnapshot().revision, beforeSnap.revision);
    assert.equal(agent.getSnapshot().recipe.designStyle, 'neutral');
  });

  it('T04: generates orthogonal Design × ArtisticStyle combinations with distinct output, grounding, and valid GLB 2.0', () => {
    const agent = createStudioAgent();
    const combinations = [
      { familyId: CHAIR_GENERATOR_ID, designStyle: 'atompunk', artisticStyle: 'retro-ps1' },
      { familyId: TABLE_GENERATOR_ID, designStyle: 'steampunk', artisticStyle: 'cartoon-cozy' },
      { familyId: BARREL_GENERATOR_ID, designStyle: 'neutral', artisticStyle: 'stylized-hq' },
      { familyId: CHAIR_GENERATOR_ID, designStyle: 'atompunk', artisticStyle: 'realistic-pbr' },
    ] as const;

    const sigs = new Map<string, string>();
    for (const combo of combinations) {
      assert.equal(agent.registry.dispatch('recipe.create', { familyId: combo.familyId, seed: 'ortho-seed' }).ok, true);
      assert.equal(agent.registry.dispatch('recipe.switchDesign', { designStyle: combo.designStyle }).ok, true);
      assert.equal(agent.registry.dispatch('recipe.patch', { artisticStyle: combo.artisticStyle }).ok, true);

      const snap = agent.getSnapshot();
      assert.equal(snap.recipe.designStyle, combo.designStyle);
      assert.equal(snap.recipe.artisticStyle, combo.artisticStyle);
      assert.deepEqual(snap.lastValidResult.diagnostics.filter((d) => d.severity === 'error'), []);
      assert.ok(Math.abs(snap.lastValidResult.metadata.bounds.min[1]) <= 0.003);

      const glb = exportAssetToGlb(snap.lastValidResult);
      const glbCheck = parseAndValidateGlb(glb);
      assert.equal(glbCheck.isValid, true, glbCheck.error);
      sigs.set(`${combo.familyId}:${combo.designStyle}:${combo.artisticStyle}`, computeAssetGeometrySignature(snap.lastValidResult));
    }

    assert.notEqual(
      sigs.get(`${CHAIR_GENERATOR_ID}:atompunk:retro-ps1`),
      sigs.get(`${CHAIR_GENERATOR_ID}:atompunk:realistic-pbr`),
      'Orthogonal retro-ps1 vs realistic-pbr under same atompunk design must alter geometry quantization/tri budget',
    );
  });

  it('T05: executes transactional recipe.switchDesign round-trip with session memory and archetype adaptation', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: CHAIR_GENERATOR_ID, seed: 'roundtrip-chair' }).ok, true);
    assert.equal(
      agent.registry.dispatch('recipe.patch', {
        artisticStyle: 'stylized-hq',
        condition: 'used',
        lockedParameters: ['seatWidthMeters'],
        parameters: { seatWidthMeters: 0.54 },
      }).ok,
      true,
    );

    // Switch neutral -> atompunk and customize design composition & a component parameter
    const toAtom = agent.registry.dispatch('recipe.switchDesign', { designStyle: 'atompunk' });
    assert.equal(toAtom.ok, true);
    assert.equal(agent.getSnapshot().recipe.designStyle, 'atompunk');
    assert.equal(agent.getSnapshot().recipe.artisticStyle, 'stylized-hq');
    assert.equal(agent.getSnapshot().recipe.condition, 'used');
    assert.equal(agent.getSnapshot().recipe.parameters['seatWidthMeters'], 0.54);
    assert.deepEqual(agent.getSnapshot().recipe.lockedParameters, ['seatWidthMeters']);

    assert.equal(
      agent.registry.dispatch('recipe.patch', {
        designParameters: { streamlineProfile: 'teardrop' },
      }).ok,
      true,
    );
    const atomInstances = agent.getSnapshot().recipe.componentInstances ?? [];
    const firstOptional = atomInstances.find((c) => !c.isRequired);
    if (firstOptional) {
      assert.equal(
        agent.registry.dispatch('component.toggle', { instanceId: firstOptional.id, enabled: false }).ok,
        true,
      );
    }

    // Switch atompunk -> steampunk (should adapt incompatible archetype if needed and preserve shared dims/locks)
    const toSteam = agent.registry.dispatch('recipe.switchDesign', { designStyle: 'steampunk' });
    assert.equal(toSteam.ok, true);
    assert.equal(agent.getSnapshot().recipe.designStyle, 'steampunk');
    assert.equal(agent.getSnapshot().recipe.artisticStyle, 'stylized-hq');
    assert.equal(agent.getSnapshot().recipe.condition, 'used');
    assert.equal(agent.getSnapshot().recipe.parameters['seatWidthMeters'], 0.54);
    assert.deepEqual(agent.getSnapshot().recipe.lockedParameters, ['seatWidthMeters']);

    // Switch back steampunk -> atompunk: session memory restores previous atompunk composition & component toggle
    const backToAtom = agent.registry.dispatch('recipe.switchDesign', { designStyle: 'atompunk' });
    assert.equal(backToAtom.ok, true);
    const restoredSnap = agent.getSnapshot();
    assert.equal(restoredSnap.recipe.designStyle, 'atompunk');
    assert.equal(restoredSnap.recipe.designParameters?.['streamlineProfile'], 'teardrop');
    if (firstOptional) {
      const restoredInst = restoredSnap.recipe.componentInstances?.find((c) => c.id === firstOptional.id);
      assert.equal(restoredInst?.enabled, false, 'Session memory should restore previous component toggle state');
    }
  });

  it('T06: preserves explicit user material color and materialOverrides under atompunk and steampunk designs', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID, seed: 'mat-preserve' }).ok, true);
    assert.equal(agent.registry.dispatch('recipe.switchDesign', { designStyle: 'atompunk' }).ok, true);

    const customColor = '#1e7a5a';
    const patched = agent.registry.dispatch('recipe.patch', {
      parameters: { topColor: customColor },
      materialOverrides: {
        top: { baseColor: customColor, roughness: 0.22 },
      },
    });
    assert.equal(patched.ok, true);
    const tabletopPart = agent.getSnapshot().lastValidResult.parts.find((p) => p.partId === 'tabletop');
    assert.ok(tabletopPart);
    assert.equal(
      tabletopPart.material.baseColor.toLowerCase(),
      customColor,
      'User material override baseColor must win over Atompunk design palette',
    );
    assert.ok(
      Math.abs(tabletopPart.material.roughness - 0.22) <= 0.08,
      `Expected overridden roughness near 0.22, got ${tabletopPart.material.roughness}`,
    );

    // Same guarantee under steampunk
    assert.equal(agent.registry.dispatch('recipe.switchDesign', { designStyle: 'steampunk' }).ok, true);
    const steamColor = '#284a8c';
    assert.equal(
      agent.registry.dispatch('recipe.patch', {
        parameters: { topColor: steamColor },
        materialOverrides: {
          top: { baseColor: steamColor, roughness: 0.31 },
        },
      }).ok,
      true,
    );
    const steamTop = agent.getSnapshot().lastValidResult.parts.find((p) => p.partId === 'tabletop');
    assert.ok(steamTop);
    assert.equal(steamTop.material.baseColor.toLowerCase(), steamColor);
  });

  it('T07: composes JSON-serializable effective schemas with topological sorting, cycle detection, and active-only component controls', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID }).ok, true);
    assert.equal(agent.registry.dispatch('recipe.switchDesign', { designStyle: 'atompunk' }).ok, true);

    const snapEnabled = agent.getSnapshot();
    const composedEnabled = composeEffectiveSchema(
      snapEnabled.recipe,
      TABLE_FAMILY_DESCRIPTOR.schema,
      TABLE_FAMILY_DESCRIPTOR.defaultParameters,
    );
    assert.equal(composedEnabled.ok, true);
    assert.ok(composedEnabled.entries.some((e) => e.scope === 'design'), 'Active design should expose composition parameter');
    const compInstance = (snapEnabled.recipe.componentInstances ?? []).find((c) => c.enabled);
    assert.ok(compInstance, 'Atompunk table should have at least one enabled component instance');
    assert.ok(
      composedEnabled.entries.some((e) => e.componentInstanceId === compInstance.id),
      'Enabled component should emit namespaced controls in effective schema',
    );
    // Must be cleanly JSON-serializable (no functions)
    const serialized = JSON.stringify(composedEnabled.entries);
    assert.ok(serialized.length > 200);

    // Disable that component -> its parameters must disappear from effective schema
    const disabledRecipe: AssetRecipe = {
      ...snapEnabled.recipe,
      componentInstances: (snapEnabled.recipe.componentInstances ?? []).map((c) =>
        c.id === compInstance.id ? { ...c, enabled: false } : c,
      ),
    };
    const composedDisabled = composeEffectiveSchema(
      disabledRecipe,
      TABLE_FAMILY_DESCRIPTOR.schema,
      TABLE_FAMILY_DESCRIPTOR.defaultParameters,
    );
    assert.equal(
      composedDisabled.entries.some((e) => e.componentInstanceId === compInstance.id),
      false,
      'Disabled component parameters must be omitted from effective schema',
    );

    // Topological cycle & duplicate key detection
    const cyclicDefs: ParameterDefinition[] = [
      {
        key: 'a',
        type: 'float',
        label: 'A',
        description: 'A',
        defaultValue: 1,
        min: 0,
        max: 2,
        step: 0.1,
        group: 'dimensions',
        affects: 'geometry',
        randomPolicy: 'uniform',
        subSeedComponent: 'a',
        dependencies: ['b'],
      },
      {
        key: 'b',
        type: 'float',
        label: 'B',
        description: 'B',
        defaultValue: 1,
        min: 0,
        max: 2,
        step: 0.1,
        group: 'dimensions',
        affects: 'geometry',
        randomPolicy: 'uniform',
        subSeedComponent: 'b',
        dependencies: ['a'],
      },
    ];
    const cyclicSort = sortParametersTopologically(cyclicDefs);
    assert.equal(cyclicSort.ok, false);
    assert.ok(cyclicSort.diagnostics.some((d) => d.code === 'SCHEMA_DEPENDENCY_CYCLE'));

    const dupSort = sortParametersTopologically([cyclicDefs[0]!, cyclicDefs[0]!].filter(Boolean));
    assert.equal(dupSort.ok, false);
    assert.ok(dupSort.diagnostics.some((d) => d.code === 'SCHEMA_DUPLICATE_KEY'));
  });

  it('T08: supports component.toggle, component.attach, and component.remove with validation and isRequired protection', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID, seed: 'comp-ops' }).ok, true);
    assert.equal(agent.registry.dispatch('recipe.switchDesign', { designStyle: 'steampunk' }).ok, true);

    const initialInstances = agent.getSnapshot().recipe.componentInstances ?? [];
    assert.ok(initialInstances.length > 0);
    const trisBefore = agent.getSnapshot().lastValidResult.metrics.triangleCount;

    // Toggle an optional component off and back on
    const optionalInst = initialInstances.find((c) => !c.isRequired) ?? initialInstances[0];
    assert.ok(optionalInst);
    if (!optionalInst.isRequired) {
      const toggledOff = agent.registry.dispatch('component.toggle', { instanceId: optionalInst.id, enabled: false });
      assert.equal(toggledOff.ok, true);
      assert.notEqual(
        agent.getSnapshot().lastValidResult.metrics.triangleCount,
        trisBefore,
        'Disabling a visual component should alter generated mesh triangles',
      );
      const toggledOn = agent.registry.dispatch('component.toggle', { instanceId: optionalInst.id, enabled: true });
      assert.equal(toggledOn.ok, true);
      assert.equal(agent.getSnapshot().lastValidResult.metrics.triangleCount, trisBefore);
    }

    // Attach a new component instance, reject duplicate ID and unknown type, then remove it
    const attached = agent.registry.dispatch('component.attach', {
      id: 'custom-aux-valve',
      type: 'valve',
      attachmentId: 'apron-front',
      parameters: { wheelRadiusMeters: 0.05, spokeCount: 4 },
    });
    assert.equal(attached.ok, true, JSON.stringify(attached.diagnostics));
    assert.ok(agent.getSnapshot().recipe.componentInstances?.some((c) => c.id === 'custom-aux-valve'));

    const dupAttach = agent.registry.dispatch('component.attach', {
      id: 'custom-aux-valve',
      type: 'valve',
      attachmentId: 'apron-front',
    });
    assert.equal(dupAttach.ok, false);

    const badType = agent.registry.dispatch('component.attach', {
      id: 'unknown-comp',
      type: 'flux-capacitor',
      attachmentId: 'apron-front',
    });
    assert.equal(badType.ok, false);

    const removed = agent.registry.dispatch('component.remove', { instanceId: 'custom-aux-valve' });
    assert.equal(removed.ok, true);
    assert.equal(agent.getSnapshot().recipe.componentInstances?.some((c) => c.id === 'custom-aux-valve'), false);
  });

  it('T09: editing active component parameters measurably alters generated mesh geometry', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID, seed: 'comp-param-live' }).ok, true);
    assert.equal(agent.registry.dispatch('recipe.switchDesign', { designStyle: 'steampunk' }).ok, true);

    const gearInst = (agent.getSnapshot().recipe.componentInstances ?? []).find((c) => c.type === 'gear' && c.enabled);
    assert.ok(gearInst, 'Steampunk table should include an enabled gear component');
    const sigBefore = computeAssetGeometrySignature(agent.getSnapshot().lastValidResult);

    const patched = agent.registry.dispatch('recipe.patch', {
      componentParameters: {
        [gearInst.id]: { toothCount: 16, outerRadiusMeters: 0.068 },
      },
    });
    assert.equal(patched.ok, true, JSON.stringify(patched.diagnostics));
    const sigAfter = computeAssetGeometrySignature(agent.getSnapshot().lastValidResult);
    assert.notEqual(sigAfter, sigBefore, 'Editing active gear component toothCount/radius must alter generated geometry');
  });

  it('T10: applies asset condition progression monotonically on materials without changing geometry and rejects planned conditions', () => {
    assert.equal(ASSET_CONDITIONS.length, 10);
    const implementedConds = ASSET_CONDITIONS.filter((c) => c.isImplemented).map((c) => c.id);
    assert.deepEqual(implementedConds, ['factory-new', 'used', 'worn', 'corroded']);

    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID, seed: 'cond-prog' }).ok, true);

    const roughnessByCond: number[] = [];
    const wearByCond: number[] = [];
    const signatures = new Set<string>();

    for (const cond of implementedConds) {
      const res = agent.registry.dispatch('recipe.patch', { condition: cond });
      assert.equal(res.ok, true, `Failed switching condition to ${cond}`);
      const asset = agent.getSnapshot().lastValidResult;
      signatures.add(computeAssetGeometrySignature(asset));
      const top = asset.parts.find((p) => p.partId === 'tabletop');
      assert.ok(top);
      roughnessByCond.push(top.material.roughness);
      wearByCond.push(top.material.wear ?? 0);
    }

    assert.equal(signatures.size, 1, 'Condition changes must not alter geometry signature');
    assert.ok((wearByCond[0] ?? 0) <= (wearByCond[1] ?? 0));
    assert.ok((wearByCond[1] ?? 0) <= (wearByCond[2] ?? 0));
    assert.ok((wearByCond[2] ?? 0) <= (wearByCond[3] ?? 0));
    assert.ok((wearByCond[3] ?? 0) > (wearByCond[0] ?? 0), 'Corroded wear must exceed factory-new wear');
    assert.ok((roughnessByCond[3] ?? 0) >= (roughnessByCond[0] ?? 0), 'Corroded roughness must not be lower than factory-new');

    // Planned conditions must be rejected
    for (const plannedCond of ['abandoned', 'ruined', 'overgrown']) {
      assert.equal(agent.registry.dispatch('recipe.patch', { condition: plannedCond }).ok, false);
    }
  });

  it('T11: preserves identical geometry signature for material-only edits and changes signature on geometry edits', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('recipe.create', { familyId: TABLE_GENERATOR_ID, seed: 'inc-sig' }).ok, true);
    const sigBase = computeAssetGeometrySignature(agent.getSnapshot().lastValidResult);

    // Material-only edits (color + condition) -> identical geometry signature
    assert.equal(agent.registry.dispatch('recipe.patch', { parameters: { topColor: '#7a4b2c' } }).ok, true);
    assert.equal(computeAssetGeometrySignature(agent.getSnapshot().lastValidResult), sigBase);

    assert.equal(agent.registry.dispatch('recipe.patch', { condition: 'worn' }).ok, true);
    assert.equal(computeAssetGeometrySignature(agent.getSnapshot().lastValidResult), sigBase);

    // Geometry edit (widthMeters) -> different geometry signature
    assert.equal(agent.registry.dispatch('recipe.patch', { parameters: { widthMeters: 1.95 } }).ok, true);
    assert.notEqual(computeAssetGeometrySignature(agent.getSnapshot().lastValidResult), sigBase);
  });

  it('T12: validates all 21 families × 3 implemented designs (neutral, atompunk, steampunk) with grounding, finite verts, and GLB 2.0 round-trip', () => {
    const allFamilies = createGeneratorRegistry().listFamilies();
    assert.equal(allFamilies.length, 21);
    const designs: readonly DesignStyleId[] = ['neutral', 'atompunk', 'steampunk'];
    const agent = createStudioAgent();

    for (const desc of allFamilies) {
      for (const designStyle of designs) {
        assert.equal(agent.registry.dispatch('recipe.create', { familyId: desc.id, seed: `matrix-${desc.id}` }).ok, true);
        const switched = agent.registry.dispatch('recipe.switchDesign', { designStyle });
        assert.equal(switched.ok, true, `${desc.id}/${designStyle} switch failed: ${JSON.stringify(switched.diagnostics)}`);

        const asset = agent.getSnapshot().lastValidResult;
        const errors = asset.diagnostics.filter((d) => d.severity === 'error');
        assert.deepEqual(errors, [], `${desc.id}/${designStyle} emitted errors`);
        assert.ok(Math.abs(asset.metadata.bounds.min[1]) <= 0.003, `${desc.id}/${designStyle} Ymin=${asset.metadata.bounds.min[1]}`);
        assert.ok(asset.metrics.triangleCount > 0);

        for (const part of asset.parts) {
          for (let i = 0; i < part.mesh.positions.length; i += 1) {
            assert.ok(Number.isFinite(part.mesh.positions[i]), `Non-finite vertex in ${desc.id}/${designStyle}/${part.partId}`);
          }
        }

        const glb = exportAssetToGlb(asset);
        const summary = parseAndValidateGlb(glb);
        assert.equal(summary.isValid, true, `${desc.id}/${designStyle} invalid GLB: ${summary.error}`);
      }
    }
  });

  it('T13: guarantees byte-identical deterministic mesh arrays and GLB output for identical V2 recipes', () => {
    const base = createDefaultChairRecipe(0, 'det-v2-seed');
    const recipeV2: AssetRecipe = {
      ...base,
      designStyle: 'atompunk',
      artisticStyle: 'stylized-hq',
      condition: 'used',
    };
    const run1 = CHAIR_FAMILY_DESCRIPTOR.generate(recipeV2 as never);
    const run2 = CHAIR_FAMILY_DESCRIPTOR.generate(recipeV2 as never);

    assert.equal(run1.parts.length, run2.parts.length);
    for (let i = 0; i < run1.parts.length; i += 1) {
      assert.deepEqual(run1.parts[i]?.mesh.positions, run2.parts[i]?.mesh.positions);
      assert.deepEqual(run1.parts[i]?.mesh.indices, run2.parts[i]?.mesh.indices);
    }

    const glb1 = exportAssetToGlb(run1);
    const glb2 = exportAssetToGlb(run2);
    assert.deepEqual(glb1, glb2, 'Deterministic V2 recipes must emit byte-identical GLB');
  });

  it('T14: exercises all new V2 headless Agent API commands on both success and error paths', () => {
    const agent = createStudioAgent();

    // design.list, design.describe, design.compatibility
    const dList = agent.registry.dispatch<{ readonly designs: readonly unknown[] }>('design.list', {});
    assert.equal(dList.ok, true);
    assert.equal(dList.data?.designs.length, 35);

    assert.equal(agent.registry.dispatch('design.describe', { designStyle: 'atompunk' }).ok, true);
    assert.equal(agent.registry.dispatch('design.describe', { designStyle: 'nonexistent-design' }).ok, false);

    assert.equal(
      agent.registry.dispatch('design.compatibility', {
        familyId: TABLE_GENERATOR_ID,
        designStyle: 'steampunk',
      }).ok,
      true,
    );
    assert.equal(
      agent.registry.dispatch('design.compatibility', {
        familyId: 'bad.family',
        designStyle: 'steampunk',
      }).ok,
      false,
    );

    // archetype.list
    assert.equal(agent.registry.dispatch('archetype.list', { familyId: TABLE_GENERATOR_ID }).ok, true);
    assert.equal(agent.registry.dispatch('archetype.list', { familyId: 'bad.family' }).ok, false);

    // component.list, component.describe
    const cList = agent.registry.dispatch<{ readonly catalog: readonly unknown[] }>('component.list', {});
    assert.equal(cList.ok, true);
    assert.ok((cList.data?.catalog.length ?? 0) >= 7);
    assert.equal(agent.registry.dispatch('component.describe', { type: 'gear' }).ok, true);
    assert.equal(agent.registry.dispatch('component.describe', { type: 'no-such-comp' }).ok, false);

    // recipe.resolve & recipe.migrate
    assert.equal(agent.registry.dispatch('recipe.resolve', {}).ok, true);
    assert.equal(
      agent.registry.dispatch('recipe.migrate', {
        recipe: {
          ...agent.getSnapshot().recipe,
          schemaVersion: 1,
          style: 'retro-futurist',
        },
      }).ok,
      true,
    );
    assert.equal(agent.registry.dispatch('recipe.migrate', { recipe: { schemaVersion: 99 } }).ok, false);

    // session.resetParameters scopes (materials, design, group, all)
    assert.equal(agent.registry.dispatch('recipe.switchDesign', { designStyle: 'atompunk' }).ok, true);
    assert.equal(
      agent.registry.dispatch('recipe.patch', {
        materialOverrides: { top: { baseColor: '#123456' } },
        designParameters: { streamlineProfile: 'teardrop' },
      }).ok,
      true,
    );
    assert.equal(agent.registry.dispatch('session.resetParameters', { scope: 'materials' }).ok, true);
    assert.deepEqual(agent.getSnapshot().recipe.materialOverrides, {});
    assert.equal(agent.getSnapshot().recipe.designParameters?.['streamlineProfile'], 'teardrop');

    assert.equal(agent.registry.dispatch('session.resetParameters', { scope: 'design' }).ok, true);
    assert.equal(agent.registry.dispatch('session.resetParameters', { scope: 'group', group: 'dimensions' }).ok, true);
    assert.equal(agent.registry.dispatch('session.resetParameters', { scope: 'all' }).ok, true);

    // asset.inspect includes generationContext, internalSockets, assemblyPlan
    const inspected = agent.registry.dispatch<{
      readonly generationContext?: unknown;
      readonly internalSockets?: readonly unknown[];
      readonly assemblyPlan?: unknown;
    }>('asset.inspect', {});
    assert.equal(inspected.ok, true);
    assert.ok(inspected.data?.generationContext);
    assert.ok(Array.isArray(inspected.data?.internalSockets));

    // family.describe returns effectiveSchema & archetypes
    const described = agent.registry.dispatch<{
      readonly effectiveSchema?: readonly unknown[];
      readonly archetypes?: readonly unknown[];
    }>('family.describe', { familyId: TABLE_GENERATOR_ID });
    assert.equal(described.ok, true);
    assert.ok((described.data?.effectiveSchema?.length ?? 0) > 5);
    assert.ok((described.data?.archetypes?.length ?? 0) >= 1);

    // catalog.list returns implemented families cleanly
    assert.equal(PROP_CATALOG.filter((f) => f.status === 'implemented').length, 21);
    const catList = agent.registry.dispatch('catalog.list', {});
    assert.equal(catList.ok, true);
  });

  it('T15: enforces clean architectural boundaries (no design conditionals in renderer, no table coupling in agent commands)', () => {
    const materialLibrarySrc = fs.readFileSync(
      path.join(SRC_ROOT, 'rendering/materials/material-library.ts'),
      'utf8',
    );
    assert.equal(
      /isRetroFuturistStyle|isSteampunkStyle|'atompunk'|'steampunk'|'retro-futurist'/.test(materialLibrarySrc),
      false,
      'src/rendering/materials/material-library.ts must not branch on specific design styles',
    );

    const agentCommandsSrc = fs.readFileSync(path.join(SRC_ROOT, 'agent/commands.ts'), 'utf8');
    assert.equal(
      /topShape\s*===\s*'round'|depthMeters\s*=\s*.*widthMeters/.test(agentCommandsSrc),
      false,
      'src/agent/commands.ts must delegate family patch normalization instead of hardcoding table coupling',
    );
    assert.equal(
      /normalizePatch/.test(agentCommandsSrc),
      true,
      'src/agent/commands.ts must delegate patch normalization through family.normalizePatch',
    );
  });
});
