import { BARREL_GENERATOR_ID, BARREL_GENERATOR_VERSION } from './families/containers/barrel';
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
    description: 'Planned: monitors, terminals, and workstation devices.',
    isImplemented: false,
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
    id: 'containers.crate',
    categoryId: 'containers',
    name: 'Crate',
    summary: 'Planned P0 vertical slice: slatted wood, cardboard, and plastic stackable crates.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'planned',
  },
  {
    id: 'containers.bottle',
    categoryId: 'containers',
    name: 'Bottle',
    summary: 'Planned P0 vertical slice: revolved vessels with hollow interior, liquid level, and cap.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['revolution', 'assembly'],
    status: 'planned',
  },
  {
    id: 'electronics.monitor',
    categoryId: 'electronics',
    name: 'Monitor',
    summary: 'Planned P0 vertical slice: display chassis, stand, and modular rear sockets.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'planned',
  },
] as const;
