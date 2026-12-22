import { ModelBuilder, type Paint } from '../src/lowpoly/builder.ts';
import { backroom, casement, HAB_WINDOW_BUILDS, openingOf, ribbonWindow, SHOP_WINDOW_BUILDS } from '../src/lowpoly/glazing.ts';
import { arcology, cargoLaunch, channelBuoy, coolingTower, dockCrane, freightStack, shoreQuay, tankFarm } from '../src/lowpoly/harbour.ts';
import { slab, slabLook, type Finish } from '../src/lowpoly/hardware.ts';
import type { ModelData } from '../src/lowpoly/model.ts';
import { pedestalModel } from '../src/lowpoly/pedestal.ts';
import { DARK, ENAMEL, GREY, of, SOFT, STEEL, STONE, type Hue } from '../src/lowpoly/scenery.ts';
import { LETTERS } from '../src/lowpoly/signage.ts';
import { DOOR_LOOKS, header, jamb, leaf, soffit, threshold } from '../src/lowpoly/walls/doorway.ts';
import { blockFace, blockTop, fenceArm, fencePost, gatePost, parapetPost, parapetWall, railing, railPost, slabEdge } from '../src/lowpoly/walls/edges.ts';
import { backing, crown, ink, toned } from '../src/lowpoly/walls/face.ts';
import { coded, facilityLookout, facilityPost, MODULE_BUILDS, noticed, NOTICES } from '../src/lowpoly/walls/facility.ts';
import { wallLamp } from '../src/lowpoly/walls/lamp.ts';
import { chimney, gutter, ridge, ROOF_FITTING_BUILDS, ROOF_TRIMS, signBoard, signEnd, signLetter, signPost, solarArray, well } from '../src/lowpoly/walls/rooftop.ts';
import { HOME_BUILDS, homeShell, ROOM_POSTS, SHOP_BUILDS, shopShell } from '../src/lowpoly/walls/rooms.ts';
import { screenArm, screenBlind, screenPost } from '../src/lowpoly/walls/screen.ts';
import { BADGE_BUILDS, BLANK_BUILDS, corporatePost, corporateShell, STREET_POSTS, STREET_SHELLS, tube } from '../src/lowpoly/walls/street.ts';
import { CLINIC_BUILDS, clinicShell, FLOOD_BUILDS, floodShell, worksPost } from '../src/lowpoly/walls/works.ts';
import {
  ALONE, BADGES, BLANKS, CLINIC_FITTINGS, FACE_INSET, FACILITY_CODES, FACILITY_MODULES, FACILITY_NOTICES, FLOOD_FITTINGS, HAB_WINDOWS, HARBOUR_LAUNCHES, HOME_FITTINGS, LONGEST_ROOF_SPAN, PARAPET_STYLES,
  PIECE, RAIL_LIGHTS, RIM_WIDTH, ROOF_FITTINGS, roofPitch, ROOF_STYLES, SCENES, SHOP_FITTINGS, SHOP_WINDOWS, SHORE_TOWERS, SHORE_YARDS, STREET_MATERIALS, TRAY_DROP, WALL_STYLES, WALL_TOP, WINDOW_RUNS,
  type WallStyle,
} from '../src/lowpoly/wallSet.ts';
import { QUEST_MARKERS, questMarker } from './markers.ts';

type Build = (b: ModelBuilder) => void;

const TRAY_AT = WALL_TOP - TRAY_DROP;
const RIM_OUT = 0.08;
const BLIND_TOP = WALL_TOP - 0.14;

const POSTS: Readonly<Record<WallStyle, Build>> = { ...STREET_POSTS, ...ROOM_POSTS, corporate: corporatePost, facility: facilityPost, flood: worksPost(false), clinic: worksPost(true) };

const BACKS: Readonly<Record<WallStyle, Paint>> = {
  cladding: toned('sheeting'),
  blockwork: toned('blocks'),
  brick: toned('brick'),
  corporate: of('graphite'),
  facility: of('graphite'),
  flood: of('graphiteDeep'),
  clinic: of('graphite'),
  home: toned('paintwork'),
  shop: toned('sheeting'),
};

const RIMS: Readonly<Record<WallStyle, Finish>> = { cladding: STEEL, blockwork: STONE, brick: STONE, corporate: SOFT, facility: SOFT, flood: STEEL, clinic: GREY, home: SOFT, shop: SOFT };

const LAUNCH_HUES: Readonly<Record<(typeof HARBOUR_LAUNCHES)[number], readonly [Hue, Hue]>> = { cyan: ['rust', 'hazardDeep'], amber: ['teal', 'plum'], pink: ['navy', 'rust'], green: ['plum', 'teal'] };

const YARDS: Readonly<Record<(typeof SHORE_YARDS)[number], Build>> = {
  'freight 1': freightStack(1),
  'freight 2': freightStack(2),
  'freight 3': freightStack(3),
  crane: dockCrane,
  tanks: tankFarm,
  cooling: coolingTower,
};

const filler = (style: WallStyle): Build => (b) => {
  const [near, far] = [-FACE_INSET, 0];
  b.quad([near, 0, far], [far, 0, near], [far, WALL_TOP, near], [near, WALL_TOP, far], BACKS[style]);
  const reach = RIM_WIDTH - RIM_OUT + FACE_INSET;
  slab(b, [-reach, TRAY_AT, -reach], [0, WALL_TOP, 0], 0, slabLook(RIMS[style], { bottom: null }));
};

const blind: Build = (b) => {
  backing(b, 0, BLIND_TOP, of('graphiteDeep'));
  crown(b, BLIND_TOP, 0.02, DARK);
};

type Named = readonly [name: string, build: Build];

const maybeRuns = [null, ...WINDOW_RUNS] as const;
const awake = [true, false] as const;
const flips = [false, true] as const;

const street = (): Named[] => [
  ...STREET_MATERIALS.flatMap((material): Named[] => [
    ...[null, ALONE].map((window): Named => [PIECE.shell(material, window), (b) => STREET_SHELLS[material](b, window ? openingOf(material === 'cladding' ? 'shop' : 'hab', window) : null)]),
    ...(material === 'cladding' ? [] : HAB_WINDOWS.flatMap((name) => awake.map((lit): Named => [PIECE.habWindow(material, name, lit), (b) => HAB_WINDOW_BUILDS[name](b, material === 'brick' ? DARK : SOFT, lit)]))),
  ]),
  ...SHOP_WINDOWS.flatMap((name) => awake.map((lit): Named => [PIECE.shopWindow(name, lit), (b) => SHOP_WINDOW_BUILDS[name](b, lit)])),
  ...BLANKS.map((name): Named => [PIECE.blank(name), BLANK_BUILDS[name]]),
  ...SCENES.map((name): Named => [PIECE.backroom(name), backroom(name)]),
  [PIECE.backroom('dark'), backroom(null)],
  [PIECE.tube, tube],
  ...maybeRuns.map((window): Named => [PIECE.shell('corporate', window), (b) => corporateShell(b, window ? openingOf('ribbon', window) : null)]),
  ...WINDOW_RUNS.map((window): Named => [PIECE.ribbon(window), ribbonWindow(window, false, DARK, true)]),
  ...BADGES.map((name): Named => [PIECE.badge(name), BADGE_BUILDS[name]]),
];

const indoors = (): Named[] => [
  ...FACILITY_MODULES.map((name): Named => [PIECE.module(name), MODULE_BUILDS[name]]),
  ...Array.from({ length: FACILITY_NOTICES }, (_, index) => flips.map((neon): Named => [PIECE.notice(index, neon), noticed(NOTICES[index]!, neon ? 'red' : null)])).flat(),
  ...FACILITY_CODES.map((code): Named => [PIECE.code(code), coded(code)]),
  ...WINDOW_RUNS.map((window): Named => [PIECE.lookout('facility', window), facilityLookout(window)]),
  ...([['flood', floodShell, STEEL], ['clinic', clinicShell, ENAMEL]] as const).flatMap(([style, shell, look]): Named[] => [
    ...maybeRuns.map((window): Named => [PIECE.shell(style, window), (b) => shell(b, window && openingOf('ribbon', window))]),
    ...WINDOW_RUNS.map((window): Named => [PIECE.lookout(style, window), ribbonWindow(window, true, look, false)]),
  ]),
  ...([...FLOOD_FITTINGS, 'rib'] as const).map((name): Named => [PIECE.fitting('flood', name), FLOOD_BUILDS[name]]),
  ...CLINIC_FITTINGS.map((name): Named => [PIECE.fitting('clinic', name), CLINIC_BUILDS[name]]),
  ...([['home', homeShell], ['shop', shopShell]] as const).flatMap(([style, shell]) =>
    ([null, 'shop', 'hab'] as const).map((opening): Named => [PIECE.roomShell(style, opening), (b) => shell(b, opening && openingOf(opening, ALONE, true))]),
  ),
  ...(['shop', 'hab'] as const).map((opening): Named => [PIECE.casement(opening), casement(opening, SOFT)]),
  ...HOME_FITTINGS.map((name): Named => [PIECE.fitting('home', name), HOME_BUILDS[name]]),
  ...SHOP_FITTINGS.map((name): Named => [PIECE.fitting('shop', name), SHOP_BUILDS[name]]),
];

const structure = (): Named[] => [
  [PIECE.tray, (b) => void b.quad([-0.5, TRAY_AT, 0.5], [0.5, TRAY_AT, 0.5], [0.5, TRAY_AT, -0.5], [-0.5, TRAY_AT, -0.5], of('graphite'))],
  [PIECE.cap, (b) => backing(b, 0, TRAY_AT, ink)],
  [PIECE.blind, blind],
  ...WALL_STYLES.flatMap((style): Named[] => [
    [PIECE.reveal(style), (b) => backing(b, 0, TRAY_AT, BACKS[style])],
    [PIECE.filler(style), filler(style)],
    [PIECE.post(style), POSTS[style]],
    [PIECE.doorHeader(style), header(DOOR_LOOKS[style])],
    [PIECE.doorJamb(style), jamb(DOOR_LOOKS[style])],
  ]),
  [PIECE.soffit, soffit],
  [PIECE.threshold, threshold],
  [PIECE.leaf, leaf],
  [PIECE.screenArm, screenArm],
  [PIECE.screenPost, screenPost],
  [PIECE.screenBlind, screenBlind],
  [PIECE.lamp(true), wallLamp(true)],
  [PIECE.lamp(false), wallLamp(false)],
];

const edges = (): Named[] => [
  [PIECE.railPost, railPost],
  ...RAIL_LIGHTS.map((light): Named => [PIECE.railing(light), railing(light)]),
  [PIECE.fencePost, fencePost],
  [PIECE.fenceArm, fenceArm],
  [PIECE.gatePost, gatePost],
  ...PARAPET_STYLES.flatMap((style): Named[] => [[PIECE.parapetWall(style), parapetWall(style)], [PIECE.parapetPost(style), parapetPost(style)], [PIECE.slabEdge(style), slabEdge(style)]]),
  ...flips.flatMap((south) => flips.flatMap((east) => flips.flatMap((north) => flips.map((west): Named => [PIECE.blockTop([south, east, north, west]), blockTop([south, east, north, west])])))),
  ...flips.flatMap((left) => flips.flatMap((right) => flips.map((lamp): Named => [PIECE.blockFace(left, right, lamp), blockFace(left, right, lamp)]))),
];

const pitches = [...new Set(Array.from({ length: LONGEST_ROOF_SPAN }, (_, span) => roofPitch(span + 1)))];

const roofs = (): Named[] => [
  ...ROOF_STYLES.flatMap((style): Named[] => [[PIECE.coping(style), ROOF_TRIMS[style].parapet], [PIECE.copingCorner(style), ROOF_TRIMS[style].corner]]),
  ...ROOF_FITTINGS.map((name): Named => [PIECE.roofFitting(name), ROOF_FITTING_BUILDS[name]]),
  [PIECE.skylightWell, well],
  [PIECE.ridge, ridge],
  [PIECE.gutter, gutter],
  [PIECE.chimney, chimney],
  ...pitches.map((pitch): Named => [PIECE.solar(pitch), solarArray(pitch)]),
  [PIECE.signPost, signPost],
  [PIECE.signBoard, signBoard],
  [PIECE.signEnd, signEnd],
  ...LETTERS.map((letter): Named => [PIECE.signLetter(letter), signLetter(letter)]),
];

const harbour = (): Named[] => [
  ...(['red', 'green'] as const).map((neon): Named => [PIECE.buoy(neon), channelBuoy(neon)]),
  ...HARBOUR_LAUNCHES.map((neon): Named => [PIECE.launch(neon), cargoLaunch(neon, LAUNCH_HUES[neon])]),
  [PIECE.shoreQuay, shoreQuay],
  ...SHORE_YARDS.map((name): Named => [PIECE.shoreYard(name), YARDS[name]]),
  ...Array.from({ length: SHORE_TOWERS }, (_, index): Named => [PIECE.shoreTower(index), arcology(index)]),
];

const modelled = ([name, build]: Named): readonly [string, () => ModelData] => [name, () => {
  const b = new ModelBuilder();
  build(b);
  return b.build();
}];

export const PIECES: ReadonlyMap<string, () => ModelData> = new Map([
  ...[...street(), ...indoors(), ...structure(), ...edges(), ...roofs(), ...harbour()].map(modelled),
  ...(Object.keys(QUEST_MARKERS) as (keyof typeof QUEST_MARKERS)[]).map((kind) => modelled([PIECE.questMarker(kind), questMarker(kind)])),
  [PIECE.pedestal, pedestalModel],
]);
