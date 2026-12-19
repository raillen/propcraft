import { REFRIGERATOR_GENERATOR_ID, REFRIGERATOR_GENERATOR_VERSION } from './families/appliances/refrigerator';
import { STOVE_GENERATOR_ID, STOVE_GENERATOR_VERSION } from './families/appliances/stove';
import { MICROWAVE_GENERATOR_ID, MICROWAVE_GENERATOR_VERSION } from './families/appliances/microwave';
import {
  WASHING_MACHINE_GENERATOR_ID,
  WASHING_MACHINE_GENERATOR_VERSION,
} from './families/appliances/washing-machine';
import { TOASTER_GENERATOR_ID, TOASTER_GENERATOR_VERSION } from './families/appliances/toaster';
import { BLENDER_GENERATOR_ID, BLENDER_GENERATOR_VERSION } from './families/appliances/blender';
import { BARREL_GENERATOR_ID, BARREL_GENERATOR_VERSION } from './families/containers/barrel';
import { BOTTLE_GENERATOR_ID, BOTTLE_GENERATOR_VERSION } from './families/containers/bottle';
import { CRATE_GENERATOR_ID, CRATE_GENERATOR_VERSION } from './families/containers/crate';
import { MONITOR_GENERATOR_ID, MONITOR_GENERATOR_VERSION } from './families/electronics/monitor';
import { TELEVISION_GENERATOR_ID, TELEVISION_GENERATOR_VERSION } from './families/electronics/television';
import { LAPTOP_GENERATOR_ID, LAPTOP_GENERATOR_VERSION } from './families/electronics/laptop';
import { DESKTOP_COMPUTER_GENERATOR_ID, DESKTOP_COMPUTER_GENERATOR_VERSION } from './families/electronics/desktop-computer';
import { RADIO_GENERATOR_ID, RADIO_GENERATOR_VERSION } from './families/electronics/radio';
import { KEYBOARD_GENERATOR_ID, KEYBOARD_GENERATOR_VERSION } from './families/electronics/keyboard';
import { MOUSE_GENERATOR_ID, MOUSE_GENERATOR_VERSION } from './families/electronics/mouse';
import { SPEAKER_GENERATOR_ID, SPEAKER_GENERATOR_VERSION } from './families/electronics/speaker';
import { SMARTPHONE_GENERATOR_ID, SMARTPHONE_GENERATOR_VERSION } from './families/electronics/smartphone';
import { TABLET_GENERATOR_ID, TABLET_GENERATOR_VERSION } from './families/electronics/tablet';
import { ROUTER_GENERATOR_ID, ROUTER_GENERATOR_VERSION } from './families/electronics/router';
import { GAME_CONSOLE_GENERATOR_ID, GAME_CONSOLE_GENERATOR_VERSION } from './families/electronics/game-console';
import { REMOTE_CONTROL_GENERATOR_ID, REMOTE_CONTROL_GENERATOR_VERSION } from './families/electronics/remote-control';
import { ARMCHAIR_GENERATOR_ID, ARMCHAIR_GENERATOR_VERSION } from './families/furniture/armchair';
import { BED_GENERATOR_ID, BED_GENERATOR_VERSION } from './families/furniture/bed';
import { CABINET_GENERATOR_ID, CABINET_GENERATOR_VERSION } from './families/furniture/cabinet';
import { CHAIR_GENERATOR_ID, CHAIR_GENERATOR_VERSION } from './families/furniture/chair';
import { COUNTER_GENERATOR_ID, COUNTER_GENERATOR_VERSION } from './families/furniture/counter';
import { DESK_GENERATOR_ID, DESK_GENERATOR_VERSION } from './families/furniture/desk';
import { DRESSER_GENERATOR_ID, DRESSER_GENERATOR_VERSION } from './families/furniture/dresser';
import { OTTOMAN_GENERATOR_ID, OTTOMAN_GENERATOR_VERSION } from './families/furniture/ottoman';
import { NIGHTSTAND_GENERATOR_ID, NIGHTSTAND_GENERATOR_VERSION } from './families/furniture/nightstand';
import { SHELF_GENERATOR_ID, SHELF_GENERATOR_VERSION } from './families/furniture/shelf';
import { SOFA_GENERATOR_ID, SOFA_GENERATOR_VERSION } from './families/furniture/sofa';
import { STOOL_GENERATOR_ID, STOOL_GENERATOR_VERSION } from './families/furniture/stool';
import { TABLE_GENERATOR_ID, TABLE_GENERATOR_VERSION } from './families/furniture/table';
import { WARDROBE_RACK_GENERATOR_ID, WARDROBE_RACK_GENERATOR_VERSION } from './families/furniture/wardrobe-rack';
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
    summary: 'Modular storage cabinet with Shaker/flat/glazed-vitrine/louvered doors, 5 base architectures (toe-kick, tapered, bun feet, hairpin, metal frame), crown molding, articulated doors/drawers, and 4 hardware handle profiles.',
    generatorVersion: CABINET_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: PARK_BENCH_GENERATOR_ID,
    categoryId: 'street',
    name: 'Park Bench',
    summary: 'Slatted urban park bench with cast-iron scroll frames, timber A-frames, or concrete piers, lumbar-contoured or arched backrests, scroll/loop/straight arms, optional center anti-lie divider, and automatic center support.',
    generatorVersion: PARK_BENCH_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: STREET_BIN_GENERATOR_ID,
    categoryId: 'street',
    name: 'Street Bin',
    summary: 'Urban waste and selective recycling bin with cylindrical, multi-slot rectangular, and pole-mounted variants, smooth/slatted-wood/perforated/fluted cladding, service door, top ashtray snuffer, swing canopy, and hinged lid.',
    generatorVersion: STREET_BIN_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['revolution', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: STREET_LIGHT_GENERATOR_ID,
    categoryId: 'street',
    name: 'Street Light',
    summary: 'Municipal street lamp post with circular, octagonal, or fluted shaft sections, gusseted flange or embedded plinth, arched/swan-neck/straight/post-top arms, ladder crossbar, and sculpted LED/lantern/globe/acorn luminaires.',
    generatorVersion: STREET_LIGHT_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['revolution', 'sweep', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: REFRIGERATOR_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Refrigerator',
    summary: 'Insulated kitchen refrigerator with single-door, duplex, side-by-side, bottom-freezer, and French door layouts, retro-rounded corners, interior door bottle bins, glass shelves, crisper drawer, and optional dispenser.',
    generatorVersion: REFRIGERATOR_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: MONITOR_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Monitor',
    summary: 'Parametric display generator supporting flat LCD, ultra-thin OLED, curved ultrawide, portrait vertical, classic CRT, retro terminals, optional webcam/light-bar top accessory, rear cable channel, and broadcast PVM monitors.',
    generatorVersion: MONITOR_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: SOFA_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Sofa',
    summary: 'Modular upholstered sofa with 2-4 seats, straight/chaise/L-sectional layouts, track/rolled/sloped/tuxedo/armless arms, individual or continuous bench seats, seam piping trim, loose/tufted/ribbed backs, and lofted cushions.',
    generatorVersion: SOFA_GENERATOR_VERSION,
    budgetClass: 'complex',
    engines: ['loft', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: DESK_LAMP_GENERATOR_ID,
    categoryId: 'lighting-decor',
    name: 'Desk Lamp',
    summary: 'Desk lamp and bedside abajur with articulated architect (optional exposed tension springs), classic shade, mushroom dome, banker, flexible gooseneck, and linear LED task bar silhouettes, tilted head, and pull-chain detail.',
    generatorVersion: DESK_LAMP_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: STOVE_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Stove',
    summary: 'Kitchen range with 4-6 gas, electric-coil, induction, or hybrid gas+induction zones, continuous or spider cast grates, standard/island-trim/pro high-shelf risers, dual oven racks, and articulated hinged oven door.',
    generatorVersion: STOVE_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: BED_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Bed',
    summary: 'Parametric bed supporting single, double/queen, low platform, two-tier bunk, and four-poster canopy layouts with 6 headboard styles (including winged upholstered), optional under-bed storage drawers, lofted mattress and pillows, folded blanket, and grounded bunk ladder.',
    generatorVersion: BED_GENERATOR_VERSION,
    budgetClass: 'complex',
    engines: ['panel', 'loft', 'assembly'],
    status: 'implemented',
  },
  {
    id: DESK_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Desk',
    summary: 'Workstation desk with open four-leg, single/double drawer pedestals (with articulated top drawer), architect trestle, motorized standing sit-stand, and L-shaped corner layouts, optional overhead bookcase hutch, under-desk cable tray, modesty panel, grommets, and monitor riser.',
    generatorVersion: DESK_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: FLOOR_LAMP_GENERATOR_ID,
    categoryId: 'lighting-decor',
    name: 'Floor Lamp',
    summary: 'Standing floor lamp with sweeping arc, classic column, sculptural tripod, uplight torchiere, articulated pharmacy, and 3-arm mid-century tree archetypes, 3 weighted base shapes, 4 shade profiles, and calibrated emissive light core.',
    generatorVersion: FLOOR_LAMP_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: STOOL_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Stool',
    summary: 'Bar, counter, and workshop stool with 4-leg, 3-leg, swivel pedestal, adjustable drafting screw, and cantilever sled bases, round/square/saddle/tractor/cushioned seats, ring/double-ring/stretcher footrests, and optional low backrest.',
    generatorVersion: STOOL_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'panel', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: ARMCHAIR_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Armchair',
    summary: 'Lounge armchair supporting club, tall wingback, molded mid-century shell, curved tub, and organic egg-pod silhouettes over tapered, sled, swivel pedestal, four-star swivel, or bun-foot bases with optional tufting, piping, and matching ottoman.',
    generatorVersion: ARMCHAIR_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['loft', 'panel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: NIGHTSTAND_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Nightstand',
    summary: 'Bedside nightstand with legged drawers, open cubby + drawer, modern recessed plinth, wall-floating, and tubular metal-frame layouts, smooth/shaker/fluted drawer fronts, articulated top drawer box, lower shelf, bedside power hub, and 4 handle profiles.',
    generatorVersion: NIGHTSTAND_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: DRESSER_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Dresser',
    summary: 'Bedroom dresser and credenza with single-column, double-column, triple-column, and split-top drawer grids, smooth/shaker/fluted drawer fronts, articulated top drawer box, tapered legs, bun feet, metal sled, or recessed plinth, optional cornice molding, and twin-stanchion vanity mirror.',
    generatorVersion: DRESSER_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: OTTOMAN_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Ottoman',
    summary: 'Upholstered round pouf, square ottoman, hinged storage chest, and elongated bench with smooth, channel-pleated, or biscuit-tufted cushions, optional serving tray, button tufting, seam piping, and tapered wood, bun, sled, plinth, or X-pedestal bases.',
    generatorVersion: OTTOMAN_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['loft', 'revolution', 'panel', 'assembly'],
    status: 'implemented',
  },
  {
    id: COUNTER_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Counter',
    summary: 'Modular kitchen island, mitered waterfall stone island, bar, reception, and L-corner counter with overhanging countertop, recessed toe-kick plinth, rear storage shelves and utility drawer bank, tempered-glass sneeze guard, optional foot rail, and snap-ready side connectors.',
    generatorVersion: COUNTER_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: WARDROBE_RACK_GENERATOR_ID,
    categoryId: 'furniture',
    name: 'Wardrobe Rack',
    summary: 'Open garment rack with single-rail, staggered double-rail, A-frame, boutique arch, and side 3-tier ladder shelf silhouettes, rolling casters, glides, or plinth base, optional overhead hat shelf, side bag pegs, bottom shelf, and deterministic coat hangers.',
    generatorVersion: WARDROBE_RACK_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'sweep', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: TELEVISION_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Television',
    summary: 'Flat-LED Smart TV, classic CRT box, mid-century walnut console, and Space-Age capsule television with twin V-feet, center pedestal, console legs, studio tripod easel, or VESA wall mount, rabbit-ear antenna, rear bias glow bar, and soundbar.',
    generatorVersion: TELEVISION_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: LAPTOP_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Laptop',
    summary: 'Clamshell laptop with ultrabook, gaming, retro-90s, rugged-field, and 180-deg convertible silhouettes, articulated lid angle, sculpted keyboard deck, optional keybed backlight, webcam privacy shutter, fingerprint sensor, trackpad, ports, and 5 procedural screen states.',
    generatorVersion: LAPTOP_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: DESKTOP_COMPUTER_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Desktop Computer',
    summary: 'ATX Mid-Tower, Mini-ITX, 90s horizontal, panoramic glass cube, and tubular workstation PC case with mesh/slatted/solid fascia, tempered-glass interior chamber, optional vertical GPU riser with twin fans, liquid AIO radiator, and rear PSU I/O.',
    generatorVersion: DESKTOP_COMPUTER_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: RADIO_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Radio / Boombox',
    summary: 'Vintage cathedral wood radio, 60s transistor portable, 80s stereo boombox with smoked cassette deck glass, mid-century tabletop, and shortwave receiver with speaker grilles, 5-band graphic equalizer option, illuminated tuning dial, bail handle, and telescoping whip antenna.',
    generatorVersion: RADIO_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: KEYBOARD_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Keyboard',
    summary: 'Mechanical and retro desktop keyboard with full-size, TKL, 60%, stepped 1980s terminal, and split Alice ergonomic layouts, sculpted keycaps, optional CNC rotary volume encoder, rear acoustic weight bar, split ergonomic wrist rest, incline feet, and coiled aviator cable.',
    generatorVersion: KEYBOARD_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: MOUSE_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Computer Mouse',
    summary: 'Ergonomic sculpted, gaming, ambidextrous, retro 90s ball, and upright 58° vertical mouse with lofted hull, optional ultralight honeycomb cage, magnetic wireless charging dock, knurled scroll wheel, side thumb buttons, PTFE skates, optical sensor ring, and wired/wireless modes.',
    generatorVersion: MOUSE_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['loft', 'revolution', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: SPEAKER_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Speaker',
    summary: 'Studio monitor, walnut/birch bookshelf, 3-way floorstanding tower, portable Bluetooth cylinder, and vintage 70s hi-fi monitor with revolved cones, elliptical waveguides or vintage acoustic horns, acoustic grilles, flared bass port, bi-wire terminals, and isolation stands.',
    generatorVersion: SPEAKER_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'revolution', 'bevel', 'assembly'],
    status: 'implemented',
  },
  {
    id: SMARTPHONE_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Smartphone',
    summary: 'Modern flagship slab, classic 2000s keypad feature phone, articulated flip foldable, armored rugged phone, and retro slider communicator with charging dock, kickstand, 5 camera modules (including circular plateau), magnetic charging ring, integrated stylus pen, and 5 display states.',
    generatorVersion: SMARTPHONE_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: TABLET_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Tablet',
    summary: 'Pro slim aluminum slate, asymmetric grip e-reader, artist pen drawing display with shortcut dial, rugged survey tablet, and 2000s slate with folio origami easel, detachable magnetic keyboard folio cover, desk cradle, kickstand, quad speaker grilles, and docked stylus.',
    generatorVersion: TABLET_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: ROUTER_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Wi-Fi Router',
    summary: 'Dual-band consumer wedge router, vertical cylindrical mesh node, faceted spider gaming router, 19-inch 1U rackmount switch, and vertical retro ADSL modem with articulated antennas, RJ45 port bays, rear power jack, cooling louvers, anodized heatsink fins, front OLED status screen, and status LEDs.',
    generatorVersion: ROUTER_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: GAME_CONSOLE_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Game Console',
    summary: 'Modern finned tower, slim horizontal deck, 1990s cartridge deck with seated cartridge, 2000s disc box, and docked handheld with All-Digital vs optical disc drive option, companion wireless gamepad, rear HDMI/power I/O bay, controller ports, and LED bar.',
    generatorVersion: GAME_CONSOLE_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: REMOTE_CONTROL_GENERATOR_ID,
    categoryId: 'electronics',
    name: 'Remote Control',
    summary: 'Streaming minimal wand, smart TV IR remote, LCD universal pro controller, HVAC climate unit, and 1970s woodgrain clicker with D-pad ring, knurled jog-shuttle wheel, dual volume/channel rockers, recessed photovoltaic solar strip, and charging cradle.',
    generatorVersion: REMOTE_CONTROL_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: MICROWAVE_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Microwave',
    summary: 'Countertop handle, push-button latch, retro 1950s twin-dial, built-in stainless trim, and compact microwave with hollow cavity, turntable drive ring & glass platter, elevated wire grill/convection rack, optional over-the-range exhaust vent brow, and articulated viewing door.',
    generatorVersion: MICROWAVE_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly', 'motion'],
    status: 'implemented',
  },
  {
    id: WASHING_MACHINE_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Washing Machine',
    summary: 'Front-load porthole, top-load glass lid, washer-dryer combo, stacked laundry tower, commercial coin-op inox, twin-tub semi-automatic, and 1950s retro wringer washer with true hollow cutout face, concave optical glass porthole, EPDM bellows gasket, diamond-perforated stainless drum, 3-compartment detergent drawer, drain filter hatch, and rear plumbing.',
    generatorVersion: WASHING_MACHINE_GENERATOR_VERSION,
    budgetClass: 'medium',
    engines: ['panel', 'bevel', 'revolution', 'assembly', 'motion'],
    status: 'implemented',
  },
  {
    id: TOASTER_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Toaster',
    summary: 'Classic 2-slot stainless, wide 4-slot family, long-slot artisan bagel, retro chrome domed, and smart touchscreen toaster with hollow heated bread slots, movable carriage lever, toasted slices, overhead warming rack, and crumb tray.',
    generatorVersion: TOASTER_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly'],
    status: 'implemented',
  },
  {
    id: BLENDER_GENERATOR_ID,
    categoryId: 'appliances',
    name: 'Blender',
    summary: 'Classic glass pitcher, commercial high-power pro, 1950s chrome beehive, personal bullet cup, and quiet-shield café blender with translucent borosilicate/Tritan vessel, cross blades, smoothie fill level, swept handle, lid cap, and optional tamper wand.',
    generatorVersion: BLENDER_GENERATOR_VERSION,
    budgetClass: 'simple',
    engines: ['revolution', 'panel', 'sweep', 'assembly'],
    status: 'implemented',
  },
  {
    id: 'appliances.kettle',
    categoryId: 'appliances',
    name: 'Kettle',
    summary: 'Planned P1: electric gooseneck and stovetop whistle kettle with radial body, pouring spout, hinged lid, and swept handle.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['revolution', 'sweep', 'assembly'],
    status: 'planned',
  },
  {
    id: 'appliances.air-fryer',
    categoryId: 'appliances',
    name: 'Air Fryer',
    summary: 'Planned P1: slide-basket and dual-oven digital air fryer with perforated pull drawer, grip handle, and top louver vent.',
    generatorVersion: 1,
    budgetClass: 'simple',
    engines: ['panel', 'bevel', 'revolution', 'assembly', 'motion'],
    status: 'planned',
  },
  {
    id: 'appliances.coffee-machine',
    categoryId: 'appliances',
    name: 'Coffee Machine',
    summary: 'Planned P2: espresso portafilter, drip carafe, and pod coffee maker with water tank, group head, cup drip tray, and steam wand.',
    generatorVersion: 1,
    budgetClass: 'medium',
    engines: ['panel', 'revolution', 'sweep', 'assembly'],
    status: 'planned',
  },
] as const;
