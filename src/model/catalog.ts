import { REFRIGERATOR_GENERATOR_ID, REFRIGERATOR_GENERATOR_VERSION } from './families/appliances/refrigerator';
import { STOVE_GENERATOR_ID, STOVE_GENERATOR_VERSION } from './families/appliances/stove';
import { BARREL_GENERATOR_ID, BARREL_GENERATOR_VERSION } from './families/containers/barrel';
import { BOTTLE_GENERATOR_ID, BOTTLE_GENERATOR_VERSION } from './families/containers/bottle';
import { CRATE_GENERATOR_ID, CRATE_GENERATOR_VERSION } from './families/containers/crate';
import { MONITOR_GENERATOR_ID, MONITOR_GENERATOR_VERSION } from './families/electronics/monitor';
import { BED_GENERATOR_ID, BED_GENERATOR_VERSION } from './families/furniture/bed';
import { CABINET_GENERATOR_ID, CABINET_GENERATOR_VERSION } from './families/furniture/cabinet';
import { CHAIR_GENERATOR_ID, CHAIR_GENERATOR_VERSION } from './families/furniture/chair';
import { DESK_GENERATOR_ID, DESK_GENERATOR_VERSION } from './families/furniture/desk';
import { SHELF_GENERATOR_ID, SHELF_GENERATOR_VERSION } from './families/furniture/shelf';
import { SOFA_GENERATOR_ID, SOFA_GENERATOR_VERSION } from './families/furniture/sofa';
import { TABLE_GENERATOR_ID, TABLE_GENERATOR_VERSION } from './families/furniture/table';
import { DESK_LAMP_GENERATOR_ID, DESK_LAMP_GENERATOR_VERSION } from './families/lighting-decor/desk-lamp';
import { FLOOR_LAMP_GENERATOR_ID, FLOOR_LAMP_GENERATOR_VERSION } from './families/lighting-decor/floor-lamp';
import { PARK_BENCH_GENERATOR_ID, PARK_BENCH_GENERATOR_VERSION } from './families/street/park-bench';
import { STREET_BIN_GENERATOR_ID, STREET_BIN_GENERATOR_VERSION } from './families/street/street-bin';
import { STREET_LIGHT_GENERATOR_ID, STREET_LIGHT_GENERATOR_VERSION } from './families/street/street-light';

export type PropCategoryId =
  | 'furniture'
  | 'containers'
  | 'electronics'
  | 'street'
  | 'appliances'
  | 'lighting-decor';

export interface PropCategoryDescriptor {
  readonly id: PropCategoryId;
  readonly label: string;
  readonly description: string;
  readonly isImplemented: boolean;
}

export interface PropFamilyCatalogEntry {
  readonly id: string;
  readonly categoryId: PropCategoryId;
  readonly name: string;
  readonly summary: string;
  readonly generatorVersion: number;
  readonly budgetClass: 'simple' | 'medium' | 'complex';
  readonly engines: readonly string[];
  readonly status: 'implemented' | 'planned';
}

export const PROP_CATEGORIES: readonly PropCategoryDescriptor[] = [
  {
    id: 'furniture',
    label: 'Furniture',
    description: 'Tables, chairs, shelves, cabinets, and modular interior structures.',
    isImplemented: true,
  },
  {
    id: 'containers',
    label: 'Containers',
    description: 'Barrels, crates, bottles, vessels, and logistics storage props.',
    isImplemented: true,
  },
  {
    id: 'electronics',
    label: 'Electronics',
    description: 'Monitors, CRT terminals, retrofuturistic displays, and workstation devices.',
    isImplemented: true,
  },
  {
    id: 'street',
    label: 'Street',
    description: 'Park benches, urban waste bins, and municipal street lights.',
    isImplemented: true,
  },
  {
    id: 'appliances',
    label: 'Appliances',
    description: 'Refrigerators, stoves, and modular household kitchen appliances.',
    isImplemented: true,
  },
  {
    id: 'lighting-decor',
    label: 'Lighting & Decor',
    description: 'Desk lamps, interior lighting fixtures, and decorative studio props.',
    isImplemented: true,
  },
] as const;

export const PROP_CATALOG: readonly PropFamilyCatalogEntry[] = [
  {
    id: TABLE_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Table',
    summary: 'Modular table with 5 tabletop shapes, 7 structural bases (including plastic & iron bar models), aprons, footrests, and real contour validation.',
    generatorVersion: TABLE_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: BARREL_GENERATOR_ID,
    categoryId: 'containers',
    name: 'Barrel',
    summary: 'Parametric radial barrel with wood staves, metal drum and fantasy variants, contoured hoops, and real interior cavity.',
    generatorVersion: BARREL_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: CHAIR_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Chair',
    summary: 'Modular chair with 7 structural bases (four-legs, sled, pedestal, plastic monoblock, folding X, rocking, beach folding), 6 backrest styles (including gaming bucket & beach sling), lofted upholstery, and armrests.',
    generatorVersion: CHAIR_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'sweep', 'loft', 'assembly'],
    status: 'implemented',
  },
  {
    id: CRATE_GENERATOR_ID,
    categoryId: 'containers',
    name: 'Crate',
    summary: 'Stackable modular crate with slatted wood, corrugated cardboard flaps, and ribbed plastic Euro variants, real hollow cavity, and rear-hinged lid articulation.',
    generatorVersion: CRATE_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: BOTTLE_GENERATOR_ID,
    categoryId: 'containers',
    name: 'Bottle',
    summary:
      'Parametric revolved vessel with 5 profiles (cylindrical, rounded, flask, wine, jug), real hollow inner wall, translucent glass/plastic/ceramic materials, 5 closures, internal meniscus liquid fill, and generic wrap-around labels.',
    generatorVersion: BOTTLE_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: SHELF_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Shelf / Bookcase',
    summary: 'Modular shelving unit with solid panel and open industrial steel frame variants, multi-column dividers, rear backing or X-braces, and per-niche support surfaces.',
    generatorVersion: SHELF_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: CABINET_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Cabinet',
    summary: 'Modular storage cabinet with 1-4 articulated hinged doors, 0-4 sliding drawers with real drawer boxes, interior shelves, and brass/steel hardware.',
    generatorVersion: CABINET_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: PARK_BENCH_GENERATOR_ID,
    categoryId: 'street',
    name: 'Park Bench',
    summary: 'Slatted urban park bench with cast-iron scroll frames, timber A-frames, or concrete piers, automatic center support above 1.80 m, tilted backrest, and optional armrests.',
    generatorVersion: PARK_BENCH_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: STREET_BIN_GENERATOR_ID,
    categoryId: 'street',
    name: 'Street Bin',
    summary: 'Urban waste and selective recycling bin with cylindrical, multi-slot rectangular, and pole-mounted variants, real hollow cavity, inner bag liner, swing canopy, and hinged lid.',
    generatorVersion: STREET_BIN_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['revolution', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: STREET_LIGHT_GENERATOR_ID,
    categoryId: 'street',
    name: 'Street Light',
    summary: 'Municipal street lamp post with tapered column, bolted flange or embedded plinth base, 1-3 curved radial arms, LED/lantern/globe luminaires, and calibrated light glow.',
    generatorVersion: STREET_LIGHT_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['revolution', 'sweep', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: REFRIGERATOR_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Refrigerator',
    summary: 'Insulated kitchen refrigerator with single-door, top-freezer duplex, and side-by-side layouts, articulated hinged doors, magnetic gaskets, glass interior shelves, crisper drawer, and optional ice dispenser.',
    generatorVersion: REFRIGERATOR_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: MONITOR_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Monitor',
    summary: 'Parametric display generator supporting flat LCD, ultra-thin OLED, curved ultrawide, portrait vertical, classic CRT, green/amber phosphor terminals, Fallout/Jetsons retrofuturist pods, and broadcast PVM monitors.',
    generatorVersion: MONITOR_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: SOFA_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Sofa',
    summary: 'Modular upholstered sofa with 2-4 seats, straight/chaise/L-sectional layouts, track/rolled/sloped/armless arms, loose/tufted/ribbed backs, and lofted cushions.',
    generatorVersion: SOFA_GENERATOR_VERSION,
    budgetClass: 'complex',
    engines: ['loft', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: DESK_LAMP_GENERATOR_ID,
    categoryId: 'lighting-decor',
    name: 'Desk Lamp',
    summary: 'Desk lamp and bedside abajur with articulated architect, classic shade, mushroom dome, and emerald banker archetypes, tilted head, and calibrated emissive core.',
    generatorVersion: DESK_LAMP_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: STOVE_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Stove',
    summary: 'Kitchen range with 4-6 gas, electric-coil, or induction burners, cast grates, control dials, real oven cavity with wire rack, and articulated hinged oven door.',
    generatorVersion: STOVE_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: BED_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Bed',
    summary: 'Parametric bed supporting single, double/queen, low platform, and two-tier bunk layouts with 5 headboard styles, lofted mattress and pillows, folded blanket, and grounded bunk ladder.',
    generatorVersion: BED_GENERATOR_VERSION,
    budgetClass: 'complex',
    engines: ['panel', 'loft', 'assembly'],
    status: 'implemented',
  },
  {
    id: DESK_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Desk',
    summary: 'Workstation desk with open four-leg, single/double drawer pedestals (with articulated top drawer), architect trestle, and L-shaped corner layouts, modesty panel, grommets, and monitor riser.',
    generatorVersion: DESK_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: FLOOR_LAMP_GENERATOR_ID,
    categoryId: 'lighting-decor',
    name: 'Floor Lamp',
    summary: 'Standing floor lamp with sweeping arc, classic column, sculptural tripod, and uplight torchiere archetypes, 4 shade profiles, counterweight plinth, and calibrated emissive light core.',
    generatorVersion: FLOOR_LAMP_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: 'furniture.stool',
    categoryId: 'furniture',
    name: 'Stool',
    summary: 'Planned P1: bar, counter, and workshop stool with 3-4 legs or swivel pedestal, footrest ring, and round/saddle seat.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['revolution', 'panel', 'assembly'],
    status: 'planned',
  },
  {
    id: 'furniture.armchair',
    categoryId: 'furniture',
    name: 'Armchair',
    summary: 'Planned P1: lounge, wingback, and club armchair with lofted seat/back cushions, sculpted arms, and tapered/bun feet.',
    generatorVersion: 1,
    budgetClass: 'medium',
    engines: ['loft', 'panel', 'assembly'],
    status: 'planned',
  },
  {
    id: 'furniture.nightstand',
    categoryId: 'furniture',
    name: 'Nightstand',
    summary: 'Planned P1: bedside table with 1-3 sliding drawers, open cubby shelf, recessed plinth or legs, and top surface.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'planned',
  },
] as const;
