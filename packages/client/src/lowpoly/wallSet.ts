import { PLAYER_SCALE } from '@containment/shared';

export const WALL_TOP = 3;
export const FACE_INSET = 0.06;
export const RIM_WIDTH = 0.2;
export const TRAY_DROP = 0.07;
export const DOOR_HEAD = 2.25;
export const LAMP_HEIGHT = 1.56;
export const RAIL_TALL = 0.95;
export const FENCE_TALL = PLAYER_SCALE.person + 0.2;
export const BLOCK_TALL = 1.3;
export const PARAPET_TALL = 0.36;
export const PARAPET_OUT = 0.04;
export const SHORE_BAY = 14;
export const SIGN_LETTER = 0.5;
export const SIGN_TALL = 0.86;
export const SIGN_END = 0.08;

export const STREET_MATERIALS = ['cladding', 'blockwork', 'brick'] as const;
export type StreetMaterial = (typeof STREET_MATERIALS)[number];

export const PARAPET_STYLES = [...STREET_MATERIALS, 'corporate'] as const;
export type ParapetStyle = (typeof PARAPET_STYLES)[number];

export const WALL_STYLES = [...PARAPET_STYLES, 'facility', 'flood', 'clinic', 'home', 'shop'] as const;
export type WallStyle = (typeof WALL_STYLES)[number];

export const OPENINGS = ['shop', 'hab', 'ribbon'] as const;
export type OpeningName = (typeof OPENINGS)[number];

export interface WindowRun {
  readonly left: boolean;
  readonly right: boolean;
}

export const ALONE: WindowRun = { left: false, right: false };
export const WINDOW_RUNS: readonly WindowRun[] = [ALONE, { left: true, right: false }, { left: false, right: true }, { left: true, right: true }];

export const ROOM_USES = ['trade', 'home', 'work'] as const;
export type RoomUse = (typeof ROOM_USES)[number];

export const SCENES = ['screens', 'racks', 'pod', 'bar', 'tank', 'lounge', 'bedroom', 'desk'] as const;
export const SHOP_WINDOWS = ['goods', 'hologram', 'advert', 'tubes', 'shutter', 'open'] as const;
export const HAB_WINDOWS = ['plain', 'blind', 'curtain', 'slats', 'hood', 'louvre', 'frost', 'growing', 'cooler', 'caged'] as const;
export type HabWindow = (typeof HAB_WINDOWS)[number];

export const BLANKS = ['cooler', 'conduit', 'vent', 'poster', 'drain', 'number', 'tag', 'column', 'terminal', 'ivy'] as const;
export type Blank = (typeof BLANKS)[number];

export const BLANKS_ON: Readonly<Record<StreetMaterial, readonly Blank[]>> = {
  cladding: ['cooler', 'conduit', 'vent', 'column', 'poster', 'drain', 'terminal', 'number', 'tag'],
  blockwork: ['cooler', 'conduit', 'vent', 'drain', 'column', 'number', 'terminal', 'tag'],
  brick: ['drain', 'cooler', 'vent', 'ivy', 'conduit', 'tag', 'terminal'],
};

export const BLANKS_ALOFT: ReadonlySet<Blank> = new Set(['cooler', 'conduit', 'vent', 'drain', 'column', 'ivy']);

export const BADGES = ['brand', 'louvre', 'ducts', 'tape', 'seal'] as const;
export const FACILITY_MODULES = ['plain', 'split', 'labelled', 'grille', 'cabinet', 'lockers', 'screens', 'hazard'] as const;
export const FACILITY_CODES = ['B1', 'S4', '07', 'A2', 'K9', 'L3'] as const;
export const FACILITY_NOTICES = 4;
export const FLOOD_FITTINGS = ['porthole', 'valve', 'gauges', 'code', 'level'] as const;
export const CLINIC_FITTINGS = ['rail', 'monitor', 'cross', 'cabinet', 'code', 'chart', 'outlet'] as const;
export const HOME_FITTINGS = ['frames', 'shelf', 'switch', 'notices', 'cupboard', 'radiator', 'feed'] as const;
export const SHOP_FITTINGS = ['rack', 'ad', 'feeds', 'pegs', 'menu', 'vents'] as const;

export const RAIL_LIGHTS = ['cyan', 'pink', 'violet'] as const;

export const ROOF_STYLES = ['corporate', 'cladding', 'blockwork'] as const;
export type RoofStyle = (typeof ROOF_STYLES)[number];

export const ROOF_FITTINGS = ['plant', 'vent', 'dish', 'mast', 'cooler', 'water', 'whip', 'skylight', 'hatch', 'flues'] as const;
export type RoofFitting = (typeof ROOF_FITTINGS)[number];

const ROOF_PITCH = { steepest: 0.5, tallest: 2.6 } as const;
export const LONGEST_ROOF_SPAN = 40;
export const roofPitch = (span: number): number => Math.min(ROOF_PITCH.steepest, (ROOF_PITCH.tallest * 2) / span);

export const HARBOUR_LAUNCHES = ['cyan', 'amber', 'pink', 'green'] as const;
export const SHORE_YARDS = ['freight 1', 'crane', 'tanks', 'freight 2', 'cooling', 'freight 3'] as const;
export const SHORE_TOWERS = 7;

const runOf = (window: WindowRun | null): string => (window ? ` ${window.left ? '<' : '['}${window.right ? '>' : ']'}` : '');
const waking = (awake: boolean): string => (awake ? 'lit' : 'dark');

export const PIECE = {
  shell: (style: WallStyle, window: WindowRun | null, use?: RoomUse) => `${style} wall${runOf(window)}${window && use === 'trade' ? ' shopfront' : ''}`,
  roomShell: (style: 'home' | 'shop', opening: OpeningName | null) => `${style} wall${opening ? ` ${opening}` : ''}`,
  shopWindow: (name: string, awake: boolean) => `shop window ${name} ${waking(awake)}`,
  habWindow: (material: StreetMaterial, name: string, awake: boolean) => `hab window ${material} ${name} ${waking(awake)}`,
  ribbon: (window: WindowRun) => `ribbon window${runOf(window)}`,
  lookout: (style: WallStyle, window: WindowRun) => `${style} lookout${runOf(window)}`,
  casement: (opening: OpeningName) => `casement ${opening}`,
  backroom: (scene: string) => `backroom ${scene}`,
  blank: (name: string) => `blank ${name}`,
  badge: (name: string) => `badge ${name}`,
  module: (name: string) => `facility ${name}`,
  notice: (index: number, neon: boolean) => `facility notice ${index} ${waking(neon)}`,
  code: (code: string) => `facility code ${code}`,
  fitting: (style: WallStyle, name: string) => `${style} ${name}`,
  tube: 'roofline tube',
  tray: 'wall tray',
  cap: 'wall cap',
  blind: 'wall blind',
  reveal: (style: WallStyle) => `reveal ${style}`,
  filler: (style: WallStyle) => `filler ${style}`,
  post: (style: WallStyle) => `post ${style}`,
  doorHeader: (style: WallStyle) => `door header ${style}`,
  doorJamb: (style: WallStyle) => `door jamb ${style}`,
  soffit: 'door soffit',
  threshold: 'door threshold',
  leaf: 'door leaf',
  screenArm: 'screen arm',
  screenPost: 'screen post',
  screenBlind: 'screen blind',
  railPost: 'rail post',
  railing: (light: string) => `railing ${light}`,
  fencePost: 'fence post',
  fenceArm: 'fence arm',
  gatePost: 'gate post',
  parapetWall: (style: ParapetStyle) => `parapet wall ${style}`,
  parapetPost: (style: ParapetStyle) => `parapet post ${style}`,
  slabEdge: (style: ParapetStyle) => `slab edge ${style}`,
  blockTop: (open: readonly boolean[]) => `block top ${open.map(Number).join('')}`,
  blockFace: (left: boolean, right: boolean, lamp: boolean) => `block face ${[left, right, lamp].map(Number).join('')}`,
  coping: (style: RoofStyle) => `coping ${style}`,
  copingCorner: (style: RoofStyle) => `coping corner ${style}`,
  roofFitting: (name: RoofFitting) => `roof ${name}`,
  skylightWell: 'skylight well',
  ridge: 'roof ridge',
  gutter: 'roof gutter',
  chimney: 'roof chimney',
  solar: (pitch: number) => `solar ${pitch.toFixed(3)}`,
  signPost: 'sign post',
  signBoard: 'sign board',
  signEnd: 'sign end',
  signLetter: (letter: string) => `sign letter ${letter}`,
  lamp: (failing: boolean) => `wall lamp ${failing ? 'failing' : 'steady'}`,
  buoy: (neon: 'red' | 'green') => `channel buoy ${neon}`,
  launch: (neon: string) => `harbour launch ${neon}`,
  shoreQuay: 'shore quay',
  shoreYard: (name: string) => `shore ${name}`,
  shoreTower: (index: number) => `shore tower ${index}`,
  questMarker: (kind: string) => `quest marker ${kind}`,
  pedestal: 'pedestal',
} as const;
