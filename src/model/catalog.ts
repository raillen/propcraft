import { BARREL_GENERATOR_ID, BARREL_GENERATOR_VERSION } from './families/containers/barrel';
import { BOTTLE_GENERATOR_ID, BOTTLE_GENERATOR_VERSION } from './families/containers/bottle';
import { CRATE_GENERATOR_ID, CRATE_GENERATOR_VERSION } from './families/containers/crate';
import { MONITOR_GENERATOR_ID, MONITOR_GENERATOR_VERSION } from './families/electronics/monitor';
import { CHAIR_GENERATOR_ID, CHAIR_GENERATOR_VERSION } from './families/furniture/chair';
import { TABLE_GENERATOR_ID, TABLE_GENERATOR_VERSION } from './families/furniture/table';

export type PropCategoryId =
  | 'furniture'
  | 'containers'
  | 'electronics'
  | 'street'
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
    description: 'Planned: park benches, urban bins, and street lights.',
    isImplemented: false,
  },
  {
    id: 'lighting-decor',
    label: 'Lighting & Decor',
    description: 'Planned: lamps, planters, and interior decorative props.',
    isImplemented: false,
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
    id: 'furniture.shelf',
    categoryId: 'furniture',
    name: 'Shelf / Bookcase',
    summary: 'Planned P0 vertical slice: modular upright frame with configurable shelves and back panel.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'planned',
  },
  {
    id: 'furniture.cabinet',
    categoryId: 'furniture',
    name: 'Cabinet',
    summary: 'Planned P0 vertical slice: modular storage cabinet with hinged doors, drawers, and handles.',
    generatorVersion: 1,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'planned',
  },
  {
    id: 'street.park-bench',
    categoryId: 'street',
    name: 'Park Bench',
    summary: 'Planned P0 vertical slice: urban slatted timber bench with cast-iron or concrete side frames.',
    generatorVersion: 1,
    budgetClass: 'medium',
    engines: ['panel', 'sweep', 'assembly'],
    status: 'planned',
  },
  {
    id: 'street.street-bin',
    categoryId: 'street',
    name: 'Street Bin',
    summary: 'Planned P0 vertical slice: urban waste bin with hooded opening, liner cavity, and ground anchor.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['revolution', 'panel', 'assembly'],
    status: 'planned',
  },
  {
    id: 'street.street-light',
    categoryId: 'street',
    name: 'Street Light',
    summary: 'Planned P0 vertical slice: urban lamp post with tapered column, curved arm, and luminaire housing.',
    generatorVersion: 1,
    budgetClass: 'medium',
    engines: ['revolution', 'sweep', 'assembly'],
    status: 'planned',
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
] as const;
