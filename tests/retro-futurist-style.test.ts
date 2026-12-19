import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { exportAssetToGlb, parseAndValidateGlb } from '../src/export/asset-glb';
import { exportAssetToObj } from '../src/export/asset-obj';
import { generateBlenderAsset } from '../src/generators/appliances/blender/generate';
import { generateMicrowaveAsset } from '../src/generators/appliances/microwave/generate';
import { generateRefrigeratorAsset } from '../src/generators/appliances/refrigerator/generate';
import { generateStoveAsset } from '../src/generators/appliances/stove/generate';
import { generateToasterAsset } from '../src/generators/appliances/toaster/generate';
import { generateWashingMachineAsset } from '../src/generators/appliances/washing-machine/generate';
import { generateBarrelAsset } from '../src/generators/containers/barrel/generate';
import { generateBottleAsset } from '../src/generators/containers/bottle/generate';
import { generateCrateAsset } from '../src/generators/containers/crate/generate';
import { generateDesktopComputerAsset } from '../src/generators/electronics/desktop-computer/generate';
import { generateGameConsoleAsset } from '../src/generators/electronics/game-console/generate';
import { generateKeyboardAsset } from '../src/generators/electronics/keyboard/generate';
import { generateLaptopAsset } from '../src/generators/electronics/laptop/generate';
import { generateMonitorAsset } from '../src/generators/electronics/monitor/generate';
import { generateMouseAsset } from '../src/generators/electronics/mouse/generate';
import { generateRadioAsset } from '../src/generators/electronics/radio/generate';
import { generateRemoteControlAsset } from '../src/generators/electronics/remote-control/generate';
import { generateRouterAsset } from '../src/generators/electronics/router/generate';
import { generateSmartphoneAsset } from '../src/generators/electronics/smartphone/generate';
import { generateSpeakerAsset } from '../src/generators/electronics/speaker/generate';
import { generateTabletAsset } from '../src/generators/electronics/tablet/generate';
import { generateTelevisionAsset } from '../src/generators/electronics/television/generate';
import { generateArmchairAsset } from '../src/generators/furniture/armchair/generate';
import { generateBedAsset } from '../src/generators/furniture/bed/generate';
import { generateCabinetAsset } from '../src/generators/furniture/cabinet/generate';
import { generateChairAsset } from '../src/generators/furniture/chair/generate';
import { generateCounterAsset } from '../src/generators/furniture/counter/generate';
import { generateDeskAsset } from '../src/generators/furniture/desk/generate';
import { generateDresserAsset } from '../src/generators/furniture/dresser/generate';
import { generateOttomanAsset } from '../src/generators/furniture/ottoman/generate';
import { generateWardrobeRackAsset } from '../src/generators/furniture/wardrobe-rack/generate';
import { generateNightstandAsset } from '../src/generators/furniture/nightstand/generate';
import { generateShelfAsset } from '../src/generators/furniture/shelf/generate';
import { generateSofaAsset } from '../src/generators/furniture/sofa/generate';
import { generateStoolAsset } from '../src/generators/furniture/stool/generate';
import { generateTableAsset } from '../src/generators/furniture/table/generate';
import { generateDeskLampAsset } from '../src/generators/lighting-decor/desk-lamp/generate';
import { generateFloorLampAsset } from '../src/generators/lighting-decor/floor-lamp/generate';
import {
  ARMCHAIR_FAMILY_DESCRIPTOR,
  BARREL_FAMILY_DESCRIPTOR,
  BED_FAMILY_DESCRIPTOR,
  BOTTLE_FAMILY_DESCRIPTOR,
  CABINET_FAMILY_DESCRIPTOR,
  CHAIR_FAMILY_DESCRIPTOR,
  COUNTER_FAMILY_DESCRIPTOR,
  CRATE_FAMILY_DESCRIPTOR,
  DESK_FAMILY_DESCRIPTOR,
  DESK_LAMP_FAMILY_DESCRIPTOR,
  DESKTOP_COMPUTER_FAMILY_DESCRIPTOR,
  DRESSER_FAMILY_DESCRIPTOR,
  FLOOR_LAMP_FAMILY_DESCRIPTOR,
  GAME_CONSOLE_FAMILY_DESCRIPTOR,
  KEYBOARD_FAMILY_DESCRIPTOR,
  LAPTOP_FAMILY_DESCRIPTOR,
  MICROWAVE_FAMILY_DESCRIPTOR,
  MONITOR_FAMILY_DESCRIPTOR,
  MOUSE_FAMILY_DESCRIPTOR,
  NIGHTSTAND_FAMILY_DESCRIPTOR,
  OTTOMAN_FAMILY_DESCRIPTOR,
  PARK_BENCH_FAMILY_DESCRIPTOR,
  RADIO_FAMILY_DESCRIPTOR,
  REFRIGERATOR_FAMILY_DESCRIPTOR,
  REMOTE_CONTROL_FAMILY_DESCRIPTOR,
  ROUTER_FAMILY_DESCRIPTOR,
  SHELF_FAMILY_DESCRIPTOR,
  SMARTPHONE_FAMILY_DESCRIPTOR,
  SOFA_FAMILY_DESCRIPTOR,
  SPEAKER_FAMILY_DESCRIPTOR,
  STOOL_FAMILY_DESCRIPTOR,
  STOVE_FAMILY_DESCRIPTOR,
  STREET_BIN_FAMILY_DESCRIPTOR,
  STREET_LIGHT_FAMILY_DESCRIPTOR,
  TABLE_FAMILY_DESCRIPTOR,
  TABLET_FAMILY_DESCRIPTOR,
  TELEVISION_FAMILY_DESCRIPTOR,
  WARDROBE_RACK_FAMILY_DESCRIPTOR,
} from '../src/generators/registry';
import { generateParkBenchAsset } from '../src/generators/street/park-bench/generate';
import { generateStreetBinAsset } from '../src/generators/street/street-bin/generate';
import { generateStreetLightAsset } from '../src/generators/street/street-light/generate';
import type { AssetLod, AssetResult, ParameterRecord } from '../src/model/assets/contract';
import { createDefaultBlenderRecipe } from '../src/model/families/appliances/blender';
import { createDefaultMicrowaveRecipe } from '../src/model/families/appliances/microwave';
import { createDefaultRefrigeratorRecipe } from '../src/model/families/appliances/refrigerator';
import { createDefaultStoveRecipe } from '../src/model/families/appliances/stove';
import { createDefaultToasterRecipe } from '../src/model/families/appliances/toaster';
import { createDefaultWashingMachineRecipe } from '../src/model/families/appliances/washing-machine';
import { createDefaultBarrelRecipe } from '../src/model/families/containers/barrel';
import { createDefaultBottleRecipe } from '../src/model/families/containers/bottle';
import { createDefaultCrateRecipe } from '../src/model/families/containers/crate';
import { createDefaultDesktopComputerRecipe } from '../src/model/families/electronics/desktop-computer';
import { createDefaultGameConsoleRecipe } from '../src/model/families/electronics/game-console';
import { createDefaultKeyboardRecipe } from '../src/model/families/electronics/keyboard';
import { createDefaultLaptopRecipe } from '../src/model/families/electronics/laptop';
import { createDefaultMonitorRecipe } from '../src/model/families/electronics/monitor';
import { createDefaultMouseRecipe } from '../src/model/families/electronics/mouse';
import { createDefaultRadioRecipe } from '../src/model/families/electronics/radio';
import { createDefaultRemoteControlRecipe } from '../src/model/families/electronics/remote-control';
import { createDefaultRouterRecipe } from '../src/model/families/electronics/router';
import { createDefaultSmartphoneRecipe } from '../src/model/families/electronics/smartphone';
import { createDefaultSpeakerRecipe } from '../src/model/families/electronics/speaker';
import { createDefaultTabletRecipe } from '../src/model/families/electronics/tablet';
import { createDefaultTelevisionRecipe } from '../src/model/families/electronics/television';
import { createDefaultArmchairRecipe } from '../src/model/families/furniture/armchair';
import { createDefaultBedRecipe } from '../src/model/families/furniture/bed';
import { createDefaultCabinetRecipe } from '../src/model/families/furniture/cabinet';
import { createDefaultChairRecipe } from '../src/model/families/furniture/chair';
import { createDefaultCounterRecipe } from '../src/model/families/furniture/counter';
import { createDefaultDeskRecipe } from '../src/model/families/furniture/desk';
import { createDefaultDresserRecipe } from '../src/model/families/furniture/dresser';
import { createDefaultOttomanRecipe } from '../src/model/families/furniture/ottoman';
import { createDefaultWardrobeRackRecipe } from '../src/model/families/furniture/wardrobe-rack';
import { createDefaultNightstandRecipe } from '../src/model/families/furniture/nightstand';
import { createDefaultShelfRecipe } from '../src/model/families/furniture/shelf';
import { createDefaultSofaRecipe } from '../src/model/families/furniture/sofa';
import { createDefaultStoolRecipe } from '../src/model/families/furniture/stool';
import { createDefaultTableRecipe } from '../src/model/families/furniture/table';
import { createDefaultDeskLampRecipe } from '../src/model/families/lighting-decor/desk-lamp';
import { createDefaultFloorLampRecipe } from '../src/model/families/lighting-decor/floor-lamp';
import { createDefaultParkBenchRecipe } from '../src/model/families/street/park-bench';
import { createDefaultStreetBinRecipe } from '../src/model/families/street/street-bin';
import { createDefaultStreetLightRecipe } from '../src/model/families/street/street-light';
import { PROP_CATALOG } from '../src/model/catalog';
import { ALL_PRESETS, listPresetsForFamily } from '../src/model/presets';

interface RetroFamilyCase {
  readonly id: string;
  readonly generate: (lod: AssetLod, seed?: string) => AssetResult<ParameterRecord>;
  readonly maxLod2Triangles?: number;
  readonly expectAmberGlow?: boolean;
}

const RETRO_FAMILY_CASES: readonly RetroFamilyCase[] = [
  {
    id: 'furniture.table',
    generate: (lod, seed = 'retro-table') => {
      const base = createDefaultTableRecipe(lod, seed);
      return generateTableAsset({ ...base, designStyle: 'atompunk' });
    },
  },
  {
    id: 'furniture.chair',
    generate: (lod, seed = 'retro-chair') => {
      const base = createDefaultChairRecipe(lod, seed);
      return generateChairAsset({
        ...base,
        designStyle: 'atompunk',
        parameters: {
          ...base.parameters,
          baseStyle: 'pedestal',
          backStyle: 'curved-shell',
          upholstery: 'fabric',
          hasArms: true,
        },
      });
    },
    expectAmberGlow: true,
  },
  {
    id: 'furniture.cabinet',
    generate: (lod, seed = 'retro-cabinet') => {
      const base = createDefaultCabinetRecipe(lod, seed);
      return generateCabinetAsset({ ...base, designStyle: 'atompunk' });
    },
    expectAmberGlow: true,
  },
  {
    id: 'furniture.shelf',
    generate: (lod, seed = 'retro-shelf') => {
      const base = createDefaultShelfRecipe(lod, seed);
      return generateShelfAsset({ ...base, designStyle: 'atompunk' });
    },
    expectAmberGlow: true,
  },
  {
    id: 'appliances.refrigerator',
    generate: (lod, seed = 'retro-fridge') => {
      const base = createDefaultRefrigeratorRecipe(lod, seed);
      return generateRefrigeratorAsset({ ...base, designStyle: 'atompunk' });
    },
    expectAmberGlow: true,
  },
  {
    id: 'electronics.monitor',
    generate: (lod, seed = 'retro-monitor') => {
      const base = createDefaultMonitorRecipe(lod, seed);
      return generateMonitorAsset({
        ...base,
        designStyle: 'atompunk',
        parameters: {
          ...base.parameters,
          displayType: 'retro-futurist',
          aspectRatio: '4:3',
          diagonalInches: 17,
          bodyDepthMeters: 0.34,
          bezelMeters: 0.032,
          standStyle: 'pedestal',
        },
      });
    },
    expectAmberGlow: true,
  },
  {
    id: 'street.street-light',
    generate: (lod, seed = 'retro-light') => {
      const base = createDefaultStreetLightRecipe(lod, seed);
      return generateStreetLightAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1600,
    expectAmberGlow: true,
  },
  {
    id: 'street.street-bin',
    generate: (lod, seed = 'retro-bin') => {
      const base = createDefaultStreetBinRecipe(lod, seed);
      return generateStreetBinAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'street.park-bench',
    generate: (lod, seed = 'retro-bench') => {
      const base = createDefaultParkBenchRecipe(lod, seed);
      return generateParkBenchAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1800,
    expectAmberGlow: true,
  },
  {
    id: 'containers.barrel',
    generate: (lod, seed = 'retro-barrel') => {
      const base = createDefaultBarrelRecipe(lod, seed);
      return generateBarrelAsset({ ...base, designStyle: 'atompunk' });
    },
    expectAmberGlow: true,
  },
  {
    id: 'containers.crate',
    generate: (lod, seed = 'retro-crate') => {
      const base = createDefaultCrateRecipe(lod, seed);
      return generateCrateAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 300,
    expectAmberGlow: true,
  },
  {
    id: 'containers.bottle',
    generate: (lod, seed = 'retro-bottle') => {
      const base = createDefaultBottleRecipe(lod, seed);
      return generateBottleAsset({
        ...base,
        designStyle: 'atompunk',
        parameters: {
          ...base.parameters,
          material: 'glass',
          capStyle: 'screw',
          fillRatio: 0.6,
          hasLabel: true,
        },
      });
    },
  },
  {
    id: 'furniture.sofa',
    generate: (lod, seed = 'retro-sofa') => {
      const base = createDefaultSofaRecipe(lod, seed);
      return generateSofaAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 2000,
  },
  {
    id: 'lighting-decor.desk-lamp',
    generate: (lod, seed = 'retro-desk-lamp') => {
      const base = createDefaultDeskLampRecipe(lod, seed);
      return generateDeskLampAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'appliances.stove',
    generate: (lod, seed = 'retro-stove') => {
      const base = createDefaultStoveRecipe(lod, seed);
      return generateStoveAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.bed',
    generate: (lod, seed = 'retro-bed') => {
      const base = createDefaultBedRecipe(lod, seed);
      return generateBedAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 2000,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.desk',
    generate: (lod, seed = 'retro-desk') => {
      const base = createDefaultDeskRecipe(lod, seed);
      return generateDeskAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'lighting-decor.floor-lamp',
    generate: (lod, seed = 'retro-floor-lamp') => {
      const base = createDefaultFloorLampRecipe(lod, seed);
      return generateFloorLampAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.stool',
    generate: (lod, seed = 'retro-stool') => {
      const base = createDefaultStoolRecipe(lod, seed);
      return generateStoolAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.armchair',
    generate: (lod, seed = 'retro-armchair') => {
      const base = createDefaultArmchairRecipe(lod, seed);
      return generateArmchairAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.nightstand',
    generate: (lod, seed = 'retro-nightstand') => {
      const base = createDefaultNightstandRecipe(lod, seed);
      return generateNightstandAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.dresser',
    generate: (lod, seed = 'retro-dresser') => {
      const base = createDefaultDresserRecipe(lod, seed);
      return generateDresserAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.ottoman',
    generate: (lod, seed = 'retro-ottoman') => {
      const base = createDefaultOttomanRecipe(lod, seed);
      return generateOttomanAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.counter',
    generate: (lod, seed = 'retro-counter') => {
      const base = createDefaultCounterRecipe(lod, seed);
      return generateCounterAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'furniture.wardrobe-rack',
    generate: (lod, seed = 'retro-wardrobe-rack') => {
      const base = createDefaultWardrobeRackRecipe(lod, seed);
      return generateWardrobeRackAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.television',
    generate: (lod, seed = 'retro-television') => {
      const base = createDefaultTelevisionRecipe(lod, seed);
      return generateTelevisionAsset({
        ...base,
        designStyle: 'atompunk',
        parameters: {
          ...base.parameters,
          tvType: 'retro-space',
          mountStyle: 'pedestal',
          diagonalInches: 22,
          bodyDepthMeters: 0.34,
          bezelMeters: 0.032,
          screenState: 'off',
        },
      });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.laptop',
    generate: (lod, seed = 'retro-laptop') => {
      const base = createDefaultLaptopRecipe(lod, seed);
      return generateLaptopAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.desktop-computer',
    generate: (lod, seed = 'retro-desktop-computer') => {
      const base = createDefaultDesktopComputerRecipe(lod, seed);
      return generateDesktopComputerAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.radio',
    generate: (lod, seed = 'retro-radio') => {
      const base = createDefaultRadioRecipe(lod, seed);
      return generateRadioAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.keyboard',
    generate: (lod, seed = 'retro-keyboard') => {
      const base = createDefaultKeyboardRecipe(lod, seed);
      return generateKeyboardAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.mouse',
    generate: (lod, seed = 'retro-mouse') => {
      const base = createDefaultMouseRecipe(lod, seed);
      return generateMouseAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.speaker',
    generate: (lod, seed = 'retro-speaker') => {
      const base = createDefaultSpeakerRecipe(lod, seed);
      return generateSpeakerAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.smartphone',
    generate: (lod, seed = 'retro-smartphone') => {
      const base = createDefaultSmartphoneRecipe(lod, seed);
      return generateSmartphoneAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.tablet',
    generate: (lod, seed = 'retro-tablet') => {
      const base = createDefaultTabletRecipe(lod, seed);
      return generateTabletAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.router',
    generate: (lod, seed = 'retro-router') => {
      const base = createDefaultRouterRecipe(lod, seed);
      return generateRouterAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.game-console',
    generate: (lod, seed = 'retro-game-console') => {
      const base = createDefaultGameConsoleRecipe(lod, seed);
      return generateGameConsoleAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'electronics.remote-control',
    generate: (lod, seed = 'retro-remote-control') => {
      const base = createDefaultRemoteControlRecipe(lod, seed);
      return generateRemoteControlAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'appliances.microwave',
    generate: (lod, seed = 'retro-microwave') => {
      const base = createDefaultMicrowaveRecipe(lod, seed);
      return generateMicrowaveAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'appliances.washing-machine',
    generate: (lod, seed = 'retro-washer') => {
      const base = createDefaultWashingMachineRecipe(lod, seed);
      return generateWashingMachineAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 1500,
    expectAmberGlow: true,
  },
  {
    id: 'appliances.toaster',
    generate: (lod, seed = 'retro-toaster') => {
      const base = createDefaultToasterRecipe(lod, seed);
      return generateToasterAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
  {
    id: 'appliances.blender',
    generate: (lod, seed = 'retro-blender') => {
      const base = createDefaultBlenderRecipe(lod, seed);
      return generateBlenderAsset({ ...base, designStyle: 'atompunk' });
    },
    maxLod2Triangles: 500,
    expectAmberGlow: true,
  },
];

describe('Retrofuturista (retro-futurist) Space-Age Artistic Style Pipeline', () => {
  it('generates all 41 implemented families cleanly at LOD0/1/2 with monotonic LOD reduction, grounding, and determinism', () => {
    assert.equal(RETRO_FAMILY_CASES.length, 41);

    for (const entry of RETRO_FAMILY_CASES) {
      const lod0 = entry.generate(0);
      const lod0Repeat = entry.generate(0);
      const lod1 = entry.generate(1);
      const lod2 = entry.generate(2);

      // 1. Determinism & zero errors
      assert.equal(lod0.metrics.triangleCount, lod0Repeat.metrics.triangleCount, `${entry.id}: deterministic tris`);
      assert.deepEqual(lod0.metadata.bounds, lod0Repeat.metadata.bounds, `${entry.id}: deterministic bounds`);
      for (const [idx, asset] of ([lod0, lod1, lod2] as const).entries()) {
        const errors = asset.diagnostics.filter((d) => d.severity === 'error');
        assert.deepEqual(
          errors,
          [],
          `${entry.id} LOD${idx} emitted errors: ${errors.map((e) => e.message).join('; ')}`,
        );
        assert.ok(
          Math.abs(asset.metadata.bounds.min[1]) <= 0.003,
          `${entry.id} LOD${idx} Ymin expected ~0, got ${asset.metadata.bounds.min[1]}`,
        );
        assert.ok(asset.metrics.triangleCount > 0, `${entry.id} LOD${idx} must emit triangles`);
      }

      // 2. Monotonic LOD reduction & explicit LOD2 budgets
      assert.ok(
        lod0.metrics.triangleCount >= lod1.metrics.triangleCount,
        `${entry.id}: expected LOD0 (${lod0.metrics.triangleCount}) >= LOD1 (${lod1.metrics.triangleCount})`,
      );
      assert.ok(
        lod1.metrics.triangleCount > lod2.metrics.triangleCount,
        `${entry.id}: expected LOD1 (${lod1.metrics.triangleCount}) > LOD2 (${lod2.metrics.triangleCount})`,
      );
      if (entry.maxLod2Triangles !== undefined) {
        assert.ok(
          lod2.metrics.triangleCount <= entry.maxLod2Triangles,
          `${entry.id}: LOD2 (${lod2.metrics.triangleCount}) exceeded budget ${entry.maxLod2Triangles}`,
        );
      }

      // 3. Space-Age materials & warm amber accent verification
      if (entry.expectAmberGlow) {
        assert.ok(
          lod0.parts.some(
            (part) => part.materialSlot === 'amber-glow' || (part.material.emissiveIntensity ?? 0) > 0,
          ),
          `${entry.id}: expected emissive warm-amber/cosmos material at LOD0`,
        );
      }
      assert.ok(
        lod0.parts.some(
          (part) =>
            part.material.baseColor.toLowerCase() === '#e6dac4' ||
            part.material.baseColor.toLowerCase() === '#ca4b16' ||
            part.material.baseColor.toLowerCase() === '#ccd3da' ||
            part.material.baseColor.toLowerCase() === '#88c2bd',
        ),
        `${entry.id}: expected Space-Age harmonized palette color`,
      );
    }
  });

  it('passes family validation and bottle BLEND glass export + cosmic/amber emissive MTL export', () => {
    const allDescriptors = [
      TABLE_FAMILY_DESCRIPTOR,
      BARREL_FAMILY_DESCRIPTOR,
      CHAIR_FAMILY_DESCRIPTOR,
      CRATE_FAMILY_DESCRIPTOR,
      BOTTLE_FAMILY_DESCRIPTOR,
      SHELF_FAMILY_DESCRIPTOR,
      CABINET_FAMILY_DESCRIPTOR,
      PARK_BENCH_FAMILY_DESCRIPTOR,
      STREET_BIN_FAMILY_DESCRIPTOR,
      STREET_LIGHT_FAMILY_DESCRIPTOR,
      REFRIGERATOR_FAMILY_DESCRIPTOR,
      MONITOR_FAMILY_DESCRIPTOR,
      SOFA_FAMILY_DESCRIPTOR,
      DESK_LAMP_FAMILY_DESCRIPTOR,
      STOVE_FAMILY_DESCRIPTOR,
      BED_FAMILY_DESCRIPTOR,
      DESK_FAMILY_DESCRIPTOR,
      FLOOR_LAMP_FAMILY_DESCRIPTOR,
      STOOL_FAMILY_DESCRIPTOR,
      ARMCHAIR_FAMILY_DESCRIPTOR,
      NIGHTSTAND_FAMILY_DESCRIPTOR,
      DRESSER_FAMILY_DESCRIPTOR,
      OTTOMAN_FAMILY_DESCRIPTOR,
      COUNTER_FAMILY_DESCRIPTOR,
      WARDROBE_RACK_FAMILY_DESCRIPTOR,
      TELEVISION_FAMILY_DESCRIPTOR,
      LAPTOP_FAMILY_DESCRIPTOR,
      DESKTOP_COMPUTER_FAMILY_DESCRIPTOR,
      RADIO_FAMILY_DESCRIPTOR,
      KEYBOARD_FAMILY_DESCRIPTOR,
      MOUSE_FAMILY_DESCRIPTOR,
      SPEAKER_FAMILY_DESCRIPTOR,
      SMARTPHONE_FAMILY_DESCRIPTOR,
      TABLET_FAMILY_DESCRIPTOR,
      ROUTER_FAMILY_DESCRIPTOR,
      GAME_CONSOLE_FAMILY_DESCRIPTOR,
      REMOTE_CONTROL_FAMILY_DESCRIPTOR,
      MICROWAVE_FAMILY_DESCRIPTOR,
    ];
    for (const desc of allDescriptors) {
      const recipe = { ...desc.createDefaultRecipe(0, `retro-val-${desc.id}`), designStyle: 'atompunk' as const };
      const validation = desc.validateRecipe(recipe);
      assert.equal(validation.isValid, true, `${desc.id} recipe failed validation under atompunk`);
    }

    // Aqua translucent glass bottle GLB export check
    const bottleBase = createDefaultBottleRecipe(0, 'retro-aqua-glb');
    const bottleAsset = generateBottleAsset({
      ...bottleBase,
      designStyle: 'atompunk',
      parameters: { ...bottleBase.parameters, material: 'glass', capStyle: 'screw', fillRatio: 0.5 },
    });
    const bottleGlb = exportAssetToGlb(bottleAsset);
    const glbSummary = parseAndValidateGlb(bottleGlb);
    assert.equal(glbSummary.isValid, true, glbSummary.error);
    const view = new DataView(bottleGlb.buffer, bottleGlb.byteOffset, bottleGlb.byteLength);
    const jsonLen = view.getUint32(12, true);
    const gltfJson = JSON.parse(new TextDecoder().decode(bottleGlb.subarray(20, 20 + jsonLen))) as {
      materials?: { alphaMode?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
    };
    const hasAquaBlend = (gltfJson.materials ?? []).some(
      (m) => m.alphaMode === 'BLEND' && (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) < 0.9,
    );
    assert.equal(hasAquaBlend, true, 'Atompunk glass bottle GLB must preserve BLEND opacity');

    // Refrigerator Saturn porthole + amber glow OBJ/MTL emissive export check
    const fridgeAsset = generateRefrigeratorAsset({
      ...createDefaultRefrigeratorRecipe(0, 'retro-fridge-mtl'),
      designStyle: 'atompunk',
    });
    assert.ok(
      fridgeAsset.parts.some((p) => p.material.screenPattern === 'space-cosmos'),
      'Atompunk refrigerator should include cosmic Saturn porthole display',
    );
    const fridgeObj = exportAssetToObj(fridgeAsset, 'retro-fridge');
    assert.ok(fridgeObj.mtl.includes('Ke '), 'MTL must export Ke emissive channel for atompunk glow');
  });

  it('switches to atompunk via agent command and exports GLB, OBJ, JSON, and HTML cleanly', () => {
    const agent = createStudioAgent();
    const switched = agent.registry.dispatch('recipe.switchDesign', { designStyle: 'atompunk' });
    assert.equal(switched.ok, true);

    const snap = agent.getSnapshot();
    assert.equal(snap.recipe.designStyle, 'atompunk');
    assert.equal(snap.recipe.artisticStyle, 'realistic-pbr');
    assert.equal(snap.lastValidResult.diagnostics.filter((d) => d.severity === 'error').length, 0);

    for (const format of ['glb', 'obj', 'json', 'html'] as const) {
      const exported = agent.registry.dispatch<{
        readonly filename: string;
        readonly content: string | Uint8Array;
      }>('asset.export', { format });
      assert.equal(exported.ok, true, `Expected retro-futurist ${format} export to succeed`);
      const payloadLen =
        exported.data?.content instanceof Uint8Array
          ? exported.data.content.byteLength
          : (exported.data?.content.length ?? 0);
      assert.ok(payloadLen > 100, `Expected non-empty payload for ${format}, got ${payloadLen}`);
    }
  });

  it('ships at least one official retro-futurist preset for every implemented family and applies each cleanly via agent API', () => {
    const implementedFamilies = PROP_CATALOG.filter((entry) => entry.status === 'implemented');
    assert.equal(implementedFamilies.length, 41);
    assert.equal(ALL_PRESETS.length, 443);

    const agent = createStudioAgent();
    for (const family of implementedFamilies) {
      const familyPresets = listPresetsForFamily(family.id);
      const retroPresets = familyPresets.filter((preset) => preset.designStyle === 'atompunk');
      assert.ok(
        retroPresets.length >= 1,
        `Expected at least one official atompunk preset for ${family.id}`,
      );

      for (const preset of retroPresets) {
        const applied = agent.registry.dispatch('preset.apply', {
          familyId: family.id,
          presetId: preset.id,
        });
        assert.equal(
          applied.ok,
          true,
          `Failed applying atompunk preset ${family.id}/${preset.id}: ${JSON.stringify(applied.diagnostics)}`,
        );

        const snap = agent.getSnapshot();
        assert.equal(snap.recipe.generatorId, family.id);
        assert.equal(snap.recipe.presetId, preset.id);
        assert.equal(snap.recipe.designStyle, 'atompunk');

        const errors = snap.lastValidResult.diagnostics.filter((d) => d.severity === 'error');
        assert.deepEqual(
          errors,
          [],
          `Retro-futurist preset ${family.id}/${preset.id} emitted errors: ${errors.map((e) => e.message).join('; ')}`,
        );
        assert.ok(
          Math.abs(snap.lastValidResult.metadata.bounds.min[1]) <= 0.003,
          `Retro-futurist preset ${family.id}/${preset.id} Ymin expected ~0, got ${snap.lastValidResult.metadata.bounds.min[1]}`,
        );
        assert.ok(
          snap.lastValidResult.metrics.triangleCount > 0,
          `Retro-futurist preset ${family.id}/${preset.id} must emit triangles`,
        );
      }
    }
  });
});
