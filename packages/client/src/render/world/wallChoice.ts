import {
  BADGES, CLINIC_FITTINGS, FACILITY_CODES, FACILITY_NOTICES, FLOOD_FITTINGS, HOME_FITTINGS, KANA_STRIPS, PIECE, SCRAWLS, SHOP_FITTINGS, STENCILS, type Blank, type SCENES, type SHOP_WINDOWS,
  type HabWindow, type OpeningName, type RoomUse, type StreetMaterial, type WindowRun,
} from '../../lowpoly/wallSet.ts';

export interface FaceLayer {
  readonly piece: string;
  readonly glow?: number;
  readonly beat?: number;
}

export interface StreetSpot {
  readonly pick: number;
  readonly detail: number;
  readonly window: WindowRun | null;
  readonly hollow: boolean;
  readonly glow: number | null;
  readonly neon: number | null;
  readonly beat?: number;
  readonly aloft?: boolean;
  readonly bare?: boolean;
  readonly use?: RoomUse;
  readonly doorside?: boolean;
}

const COLD_LIGHT = 0x9fe6ff;

const chosen = <T,>(share: number, options: readonly T[]): T => options[Math.min(options.length - 1, Math.floor(share * options.length))]!;
const lit = (piece: string, glow: number | null): FaceLayer => (glow === null ? { piece } : { piece, glow });

type Weighted<T> = readonly (readonly [name: T, share: number])[];

const SHOPFRONTS: Weighted<(typeof SHOP_WINDOWS)[number]> = [['goods', 0.3], ['hologram', 0.18], ['tubes', 0.18], ['advert', 0.15], ['shutter', 0.14]];
const HUNG_OPEN = 0.5;
const HOUSE_WINDOWS: Readonly<Record<Exclude<RoomUse, 'trade'>, Weighted<HabWindow>>> = {
  home: [['plain', 0.26], ['blind', 0.2], ['curtain', 0.2], ['slats', 0.08], ['frost', 0.07], ['hood', 0.06], ['growing', 0.04], ['cooler', 0.05], ['caged', 0.04]],
  work: [['plain', 0.32], ['slats', 0.24], ['blind', 0.12], ['louvre', 0.12], ['frost', 0.08], ['caged', 0.06], ['cooler', 0.06]],
};
const ROOMS_SEEN: Readonly<Record<RoomUse, readonly (typeof SCENES)[number][]>> = { trade: ['bar', 'racks', 'screens'], home: ['lounge', 'bedroom', 'desk', 'bedroom', 'lounge', 'pod'], work: ['desk', 'racks', 'screens', 'desk', 'tank'] };

function weighted<T>(share: number, options: Weighted<T>): T {
  let left = share * options.reduce((sum, [, weight]) => sum + weight, 0);
  for (const [name, weight] of options) if ((left -= weight) < 0) return name;
  return options.at(-1)![0];
}

type BlankKind = Exclude<Blank, (typeof KANA_STRIPS | typeof SCRAWLS | typeof STENCILS)[number]> | 'strip' | 'scrawl' | 'stencil';

const PRINTED = { strip: KANA_STRIPS, scrawl: SCRAWLS, stencil: STENCILS } as const;
const BLANKS_ON: Readonly<Record<StreetMaterial, Weighted<BlankKind>>> = {
  cladding: [['cooler', 0.24], ['vent', 0.2], ['conduit', 0.17], ['drain', 0.17], ['terminal', 0.08], ['poster', 0.05], ['strip', 0.04], ['scrawl', 0.03], ['stencil', 0.02]],
  blockwork: [['cooler', 0.24], ['vent', 0.2], ['conduit', 0.18], ['drain', 0.18], ['terminal', 0.08], ['stencil', 0.05], ['scrawl', 0.04], ['strip', 0.03]],
  brick: [['drain', 0.24], ['cooler', 0.2], ['vent', 0.18], ['ivy', 0.18], ['conduit', 0.12], ['terminal', 0.05], ['scrawl', 0.03]],
};
const OUT_OF_REACH: ReadonlySet<BlankKind> = new Set(['poster', 'scrawl', 'stencil', 'terminal']);

function blankOn(material: StreetMaterial, share: number, turn: number, aloft: boolean): Blank {
  const kind = weighted(share, BLANKS_ON[material].filter(([name]) => !aloft || !OUT_OF_REACH.has(name)));
  return kind === 'strip' || kind === 'scrawl' || kind === 'stencil' ? chosen(turn, PRINTED[kind]) : kind;
}

const STRIP_LIGHTS = [0xff1f79, 0x12deff, 0xff9a1a, 0xa044ff, 0x38f59a] as const;
const isStrip = (name: Blank): boolean => (KANA_STRIPS as readonly Blank[]).includes(name);

const behind = (detail: number, glow: number | null, use: RoomUse): FaceLayer => lit(PIECE.backroom(glow === null ? 'dark' : chosen(detail, ROOMS_SEEN[use])), glow);

export function streetFace(material: StreetMaterial, { pick, detail, window, hollow, glow, neon, beat = 0, aloft = false, bare = false, use = 'home', doorside = false }: StreetSpot): FaceLayer[] {
  const layers: FaceLayer[] = [{ piece: PIECE.shell(material, window, use) }];
  const awake = glow !== null;
  if (window && use === 'trade') layers.push(lit(PIECE.shopWindow(doorside && awake && detail < HUNG_OPEN ? 'open' : weighted(pick, SHOPFRONTS), awake), glow));
  else if (window) layers.push(lit(PIECE.habWindow(material, weighted(pick, HOUSE_WINDOWS[use === 'work' ? 'work' : 'home']), awake), glow));
  else if (pick < 0.62 && !bare) {
    const turn = (pick / 0.62) % 1;
    const blank = blankOn(material, detail, turn, aloft);
    layers.push(isStrip(blank) ? { piece: PIECE.blank(blank), glow: chosen((turn * 7) % 1, STRIP_LIGHTS) } : { piece: PIECE.blank(blank) });
  }
  if (window && hollow) layers.push(behind(detail, glow, use));
  if (neon !== null) layers.push({ piece: PIECE.tube, glow: neon, beat });
  return layers;
}

export function corporateFace({ pick, detail, window, hollow, bare = false }: StreetSpot): FaceLayer[] {
  const layers: FaceLayer[] = [{ piece: PIECE.shell('corporate', window) }];
  if (window) {
    layers.push({ piece: PIECE.ribbon(window), glow: COLD_LIGHT });
    if (hollow) layers.push(behind(detail, COLD_LIGHT, 'work'));
  } else if (pick < 0.55 && !bare) layers.push({ piece: PIECE.badge(chosen(detail, BADGES)) });
  return layers;
}

export interface FacilitySpot {
  readonly pick: number;
  readonly run: number;
  readonly detail: number;
  readonly window: WindowRun | null;
  readonly code: number;
}

const MODULE_SHARES = [[0.4, 'plain'], [0.55, 'split'], [0.65, 'labelled'], [0.74, 'grille'], [0.8, 'cabinet'], [0.85, 'screens'], [0.9, 'hazard']] as const;
const LOCKERS = 0.12;
const NOTICED = 0.94;

export function facilityFace({ pick, run, detail, window, code }: FacilitySpot): FaceLayer[] {
  if (window) return [{ piece: PIECE.lookout('facility', window) }];
  if (run < LOCKERS) return [{ piece: PIECE.module('lockers') }];
  const module = MODULE_SHARES.find(([upTo]) => pick < upTo);
  if (module) return [{ piece: PIECE.module(module[1]) }];
  if (pick >= NOTICED) return [{ piece: PIECE.code(chosen(code, FACILITY_CODES)) }];
  const index = Math.floor(detail * FACILITY_NOTICES * 2);
  return [{ piece: PIECE.notice(index % FACILITY_NOTICES, index >= FACILITY_NOTICES) }];
}

export interface WorksSpot {
  readonly along: number;
  readonly pick: number;
  readonly detail: number;
  readonly accent: number;
  readonly window: WindowRun | null;
}

const RIB_EVERY = 4;

export function worksFace(style: 'flood' | 'clinic', { along, pick, detail, accent, window }: WorksSpot): FaceLayer[] {
  const shell: FaceLayer = { piece: PIECE.shell(style, window), glow: accent };
  if (window) return [shell, { piece: PIECE.lookout(style, window) }];
  if (style === 'flood' && ((along % RIB_EVERY) + RIB_EVERY) % RIB_EVERY === 0) return [shell, { piece: PIECE.fitting('flood', 'rib') }];
  if (pick >= 0.6) return [shell];
  return [shell, { piece: PIECE.fitting(style, chosen<string>(detail, style === 'clinic' ? CLINIC_FITTINGS : FLOOD_FITTINGS)) }];
}

export interface RoomSpot {
  readonly pick: number;
  readonly detail: number;
  readonly opening: OpeningName | null;
}

export function roomFace(style: 'home' | 'shop', { pick, detail, opening }: RoomSpot): FaceLayer[] {
  const shell: FaceLayer = { piece: PIECE.roomShell(style, opening) };
  if (opening) return [shell, { piece: PIECE.casement(opening) }];
  if (pick >= (style === 'home' ? 0.5 : 0.7)) return [shell];
  return [shell, { piece: PIECE.fitting(style, chosen<string>(detail, style === 'home' ? HOME_FITTINGS : SHOP_FITTINGS)) }];
}
